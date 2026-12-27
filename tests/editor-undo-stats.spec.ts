import { test, expect, Page, Request } from '@playwright/test';
import { sql } from './helpers/db';
import { loginAs } from './helpers/challenges';

// The editor_undo_measured event of the complete editors (scripts/editor-undo-stats.js): what one
// page of draw.php (race) or course.php (battle) reports about its undos, with real gestures.

type Mode = 'race' | 'battle';

const EDITORS = {
	race: { upload: '/uploadCircuit.php', page: '/draw.php', save: '/api/saveMap.php', remove: '/api/suppr.php', table: 'circuits' },
	battle: { upload: '/uploadCircuit.php?battle', page: '/course.php', save: '/api/saveCourse.php', remove: '/api/clear.php', table: 'arenes' },
};
// A member per worker: two uploads of the same owner cannot run at the same time
const WORKER = Number(process.env.TEST_PARALLEL_INDEX);
const MEMBER = { name: 'e2e-undo-stats-' + WORKER, password: 'e2e-password', identifiant: 4000000100 + WORKER };
const PASSWORD_HASH = '$2y$12$Ik5XDTjWPh/EBGo2KDPzDuMw9stPtSHorM0lINUwdOKLG1DYIOtvO';
const IMAGE = { w: 600, h: 400 };
const ENDPOINT = '/api/browserEvent.php';
const NOTHING = {
	exposed: 0, edited: 0,
	inherited_undo: 0, inherited_first: 0, inherited_steps: 0, inherited_rebuilt: 0,
	edited_after: 0, saved_after: 0, redone: 0,
	own_undo: 0, own_steps: 0, own_rebuilt: 0,
};
const A = { type: 'rectangle', x: 100, y: 100, w: 50, h: 30 };
const B = { type: 'rectangle', x: 200, y: 200, w: 40, h: 20 };
const C = { type: 'rectangle', x: 300, y: 100, w: 30, h: 30 };

let memberId: number;

async function removeMember() {
	const [member]: any = await sql('SELECT id FROM mkjoueurs WHERE nom=?', [MEMBER.name]);
	if (member) {
		await sql('DELETE FROM mkanalytics WHERE player=?', [member.id]);
		await sql('DELETE FROM mkprofiles WHERE id=?', [member.id]);
		await sql('DELETE FROM mkjoueurs WHERE id=?', [member.id]);
	}
	await sql('DELETE FROM mkidentifiants WHERE identifiant=?', [MEMBER.identifiant]);
}

test.beforeAll(async () => {
	await removeMember();
	const { insertId } = await sql(
		`INSERT INTO mkjoueurs (course, nom, code, joueur, choice_map, choice_rand, pts_vs, pts_battle, pts_challenge, online, banned, deleted)
		 VALUES (0, ?, ?, '', 0, 0, 5000, 5000, 0, 0, 0, 0)`, [MEMBER.name, PASSWORD_HASH]);
	memberId = insertId;
	await sql(
		`INSERT INTO mkprofiles (id, identifiant, identifiant2, identifiant3, identifiant4, avatar, nick_color, nbmessages, email, country, description)
		 VALUES (?, ?, 0, 0, 0, '', ?, 0, '', 0, '')`, [memberId, MEMBER.identifiant, MEMBER.name]);
	await sql('INSERT INTO mkidentifiants SET identifiant=?, disable_cooldown=1', [MEMBER.identifiant]);
});
test.afterAll(removeMember);

async function events(): Promise<any[]> {
	const rows: any[] = await sql('SELECT event, data FROM mkanalytics WHERE player=? ORDER BY id', [memberId]);
	return rows.map(r => ({ event: r.event, data: typeof r.data === 'string' ? JSON.parse(r.data) : r.data }));
}

class Editor {
	readonly beacons: Request[] = [];
	readonly errors: string[] = [];

	constructor(readonly page: Page, readonly mode: Mode, public id = 0) {
		page.on('request', r => { if (r.url().includes(ENDPOINT)) this.beacons.push(r); });
		page.on('pageerror', e => this.errors.push(String(e)));
	}

	async create() {
		const image = await this.page.evaluate(({ w, h }) => {
			const canvas = document.createElement('canvas');
			canvas.width = w;
			canvas.height = h;
			canvas.getContext('2d')!.fillRect(0, 0, w, h);
			return canvas.toDataURL('image/png').split(',')[1];
		}, IMAGE);
		const res = await this.page.request.post(EDITORS[this.mode].upload, {
			multipart: { import: '1', image: { name: 'track.png', mimeType: 'image/png', buffer: Buffer.from(image, 'base64') } },
		});
		this.id = Number(new URL(res.url()).searchParams.get('i'));
		expect(this.id, 'upload landed on ' + res.url()).toBeGreaterThan(0);
	}
	async remove() {
		const token = (await (await this.page.request.get('/draw.php')).text()).match(/var csrf = "(\w+)"/)?.[1];
		await this.page.request.get(EDITORS[this.mode].remove, { params: { i: String(this.id), token: token! } });
		expect(await sql('SELECT id FROM `' + EDITORS[this.mode].table + '` WHERE id=?', [this.id])).toEqual([]);
	}
	async open() {
		await this.page.goto(EDITORS[this.mode].page + '?i=' + this.id);
		await this.page.waitForFunction(w => (window as any).imgSize.w === w, IMAGE.w);
	}
	// Leaves the page, and returns the counts it reported for each tool
	async leave(): Promise<any> {
		await sql('DELETE FROM mkanalytics WHERE player=?', [memberId]);
		const sent = this.beacons.length;
		await this.page.goto('/credits.php');
		await expect.poll(async () => (await events()).length).toBe(1);
		expect(this.beacons).toHaveLength(sent + 1);
		const [{ event, data }] = await events();
		expect(event).toBe('editor_undo_measured');
		expect(data.editor).toBe(this.mode);
		return data;
	}

	async tool(name: string, shape?: string) {
		await this.page.locator('#mode').selectOption(name);
		if (shape) await this.page.locator(`#${name}-shape button[value=${shape}]`).click();
	}
	data(tool = 'walls'): Promise<any> {
		return this.page.evaluate(tool => JSON.parse(JSON.stringify((window as any).editorTools[tool].data)), tool);
	}
	private at(x: number, y: number) {
		return this.page.evaluate(([x, y]) => {
			const w = window as any;
			return [w.offsetX + x * w.zoomLevel - window.scrollX, w.offsetY + y * w.zoomLevel - window.scrollY];
		}, [x, y]);
	}
	async click(x: number, y: number, button: 'left' | 'right' = 'left') {
		const [pageX, pageY] = await this.at(x, y);
		await this.page.mouse.click(pageX, pageY, { button });
	}
	async draw({ x, y, w, h }: typeof A) {
		await this.click(x, y);
		await this.click(x + w, y + h);
	}
	async menu(x: number, y: number, item: string) {
		await this.click(x, y, 'right');
		await this.page.locator('#contextmenu').getByText(item, { exact: true }).click();
	}
	async undo(times = 1) {
		for (let i = 0; i < times; i++) await this.page.keyboard.press('Control+z');
	}
	async redo(times = 1) {
		for (let i = 0; i < times; i++) await this.page.keyboard.press('Control+y');
	}
	async save() {
		await this.page.locator('#save-buttons button').click();
		await this.page.locator('.save-success button', { hasText: /^Ok$/ }).click();
	}
}

async function collectGarbage(page: Page) {
	const session = await page.context().newCDPSession(page);
	await session.send('HeapProfiler.collectGarbage');
	await session.detach();
}

async function login(page: Page, baseURL: string) {
	await page.context().addCookies([{ name: 'language', value: '1', url: baseURL }]);
	await loginAs(page.request, MEMBER.name, MEMBER.password);
}

for (const mode of ['race', 'battle'] as Mode[]) {
	test.describe(`${mode} editor`, () => {
		let editor: Editor;

		// A track saved with the walls A and B, open on the walls
		test.beforeEach(async ({ page, baseURL }) => {
			await login(page, baseURL!);
			editor = new Editor(page, mode);
			await editor.create();
			await editor.open();
			await editor.tool('walls', 'rectangle');
			await editor.draw(A);
			await editor.draw(B);
			await editor.save();
			// Nothing was there before the member drew it: there is nothing to report
			await page.goto('/credits.php');
			expect(editor.beacons).toEqual([]);
			await editor.open();
			await editor.tool('walls', 'rectangle');
		});
		test.afterEach(async ({ page }) => {
			expect(editor.errors).toEqual([]);
			await page.goto('/credits.php');
			await editor.remove();
		});

		test('reports the tools opened with an inherited history, without any undo', async () => {
			await editor.tool('items');
			await editor.tool('walls');
			await editor.draw(C);
			expect(await editor.leave()).toEqual({
				editor: mode, unsaved: 1, tools: { walls: { ...NOTHING, exposed: 2, edited: 1 } },
			});
		});

		test('tells the undo of an own edit from the undo of a saved shape', async () => {
			await editor.draw(C);
			await editor.undo();
			expect(await editor.data()).toEqual([A, B]);
			expect((await editor.leave()).tools.walls).toEqual({ ...NOTHING, exposed: 1, edited: 1, own_undo: 1, own_steps: 1 });
		});

		test('reports an undo that goes past the own edits', async () => {
			await editor.draw(C);
			await editor.undo(3);
			expect(await editor.data()).toEqual([]);
			expect((await editor.leave()).tools.walls).toEqual({
				...NOTHING, exposed: 1, edited: 1, own_undo: 1, own_steps: 1, inherited_undo: 1, inherited_steps: 2,
			});
		});

		test('reports inherited undos that are redone, and does not take them for openings', async () => {
			await editor.undo(2);
			await editor.redo(2);
			expect(await editor.data()).toEqual([A, B]);
			// The same steps again are still inherited
			await editor.undo();
			await editor.redo();
			expect((await editor.leave()).tools.walls).toEqual({
				...NOTHING, exposed: 1, inherited_undo: 1, inherited_first: 1, inherited_steps: 3, redone: 1,
			});
		});

		test('reports a saved shape removed by undo, then edits and a save', async () => {
			await editor.undo();
			await editor.draw(C);
			await editor.tool('items');
			await editor.save();
			const report = await editor.leave();
			expect(report.unsaved).toBe(0);
			expect(report.tools.walls).toEqual({
				...NOTHING, exposed: 1, edited: 1,
				inherited_undo: 1, inherited_first: 1, inherited_steps: 1, edited_after: 1, saved_after: 1,
			});
		});

		test('does not take a failed save for a save', async ({ page }) => {
			await editor.undo();
			await page.route('**' + EDITORS[mode].save, route => route.fulfill({ status: 500, body: '' }));
			await page.locator('#save-buttons button').click();
			await page.locator('.save-failure button', { hasText: 'Undo' }).click();
			// What saveMap.php answers when it stored nothing, which the editor shows as a success
			await page.unroute('**' + EDITORS[mode].save);
			await page.route('**' + EDITORS[mode].save, route => route.fulfill({ body: '1' }));
			await editor.save();
			// Playwright loses the requests of a page being left while it intercepts any
			await page.unroute('**' + EDITORS[mode].save);
			const report = await editor.leave();
			expect(report.unsaved).toBe(1);
			expect(report.tools.walls).toMatchObject({ inherited_undo: 1, saved_after: 0, redone: 0 });
		});

		test('a paste rebuilds the history, but undoing it is an own undo', async ({ page }) => {
			await editor.menu(110, 110, 'Copy');
			await editor.click(400, 300, 'right');
			await page.locator('#contextmenu').getByText('Paste', { exact: true }).click();
			await expect(page.locator('.editor-mask:not(#contextmenu)')).toHaveCount(1);
			await editor.click(420, 320);
			await expect(page.locator('.editor-mask')).toHaveCount(0);
			expect(await editor.data()).toHaveLength(3);
			await editor.undo();
			expect(await editor.data()).toEqual([A, B]);
			await editor.undo();
			expect(await editor.data()).toEqual([A]);
			expect((await editor.leave()).tools.walls).toEqual({
				...NOTHING, exposed: 1, edited: 1, own_undo: 1, own_steps: 1, own_rebuilt: 1,
				inherited_undo: 1, inherited_steps: 1, inherited_rebuilt: 1,
			});
		});

		test('undoing more edits than the history holds still tells own edits from saved shapes', async () => {
			// 10 steps are kept: the last undo of the 10 has the editor fill the history again
			for (let i = 0; i < 11; i++) await editor.draw({ ...C, x: 60 + 40 * i, y: 300 });
			await editor.undo(12);
			expect(await editor.data()).toEqual([A]);
			expect((await editor.leave()).tools.walls).toEqual({
				...NOTHING, exposed: 1, edited: 1, own_undo: 1, own_steps: 11, inherited_undo: 1, inherited_steps: 1,
			});
		});

		test('a change of off-road type is not an opening', async ({ page }) => {
			await editor.tool('offroad', 'rectangle');
			await editor.draw(A);
			await page.locator('#offroad-type').selectOption('1');
			await editor.draw(B);
			await page.locator('#offroad-type').selectOption('0');
			await editor.undo();
			await editor.tool('walls');
			await editor.tool('offroad');
			const { tools } = await editor.leave();
			expect(tools.walls.exposed).toBe(2);
			// The first opening had nothing to inherit, until the types were switched
			expect(tools.offroad.exposed).toBe(1);
		});

		test('each override is an opening of its own', async ({ page }) => {
			await page.evaluate(() => {
				(window as any).selectLapOverride(-1, { time: 3000 });
				(window as any).lapOverrides[1].modesData.walls.isSet = true;
				(window as any).selectMode('walls');
			});
			await editor.draw(C);
			await editor.undo();
			await page.evaluate(() => (window as any).selectLapOverride(0));
			await editor.undo();
			expect(await editor.data()).toEqual([A]);
			await page.evaluate(() => (window as any).selectLapOverride(1));
			// Only the default walls were inherited; the override was empty both times
			expect((await editor.leave()).tools.walls).toEqual({
				...NOTHING, exposed: 2, inherited_undo: 1, inherited_first: 1, inherited_steps: 1,
			});
		});

		test('lets go of the states of the tools left, and still counts a later save', async ({ page }) => {
			await editor.undo();
			await editor.draw(C);
			await page.evaluate(() => {
				const w = window as any;
				w.leftState = new WeakRef(w.historyData[w.historyData.length - 1]);
			});
			await editor.tool('items');
			await collectGarbage(page);
			expect(await page.evaluate(() => (window as any).leftState.deref() === undefined)).toBe(true);
			await editor.save();
			const report = await editor.leave();
			expect(report.tools.walls).toMatchObject({ exposed: 1, edited: 1, inherited_undo: 1, saved_after: 1, redone: 0 });
		});

		test('lets go of a removed override, and still counts a later save', async ({ page }) => {
			await page.evaluate(() => {
				const w = window as any;
				w.selectLapOverride(-1, { time: 3000 });
				w.lapOverrides[1].modesData.walls.isSet = true;
				w.selectMode('walls');
				w.leftOverride = new WeakRef(w.lapOverrides[1].modesData);
				w.selectLapOverride(0);
			});
			await editor.undo();
			await page.evaluate(() => {
				const w = window as any;
				w.selectLapOverride(1);
				w.selectLapOverride(0);
				w.lapOverrides.splice(1, 1);
			});
			await collectGarbage(page);
			expect(await page.evaluate(() => (window as any).leftOverride.deref() === undefined)).toBe(true);
			await editor.save();
			const report = await editor.leave();
			expect(report.tools.walls).toMatchObject({ inherited_undo: 1, saved_after: 1, redone: 0 });
		});

		test('leaves the editor and its saves alone when the event cannot be sent', async ({ page }) => {
			await page.evaluate(() => { (navigator as any).sendBeacon = () => { throw new Error('blocked'); }; });
			await editor.undo();
			await editor.draw(C);
			await editor.save();
			await page.goto('/credits.php');
			await editor.open();
			await editor.tool('walls');
			expect(await editor.data()).toEqual([A, C]);
		});

		test('leaves the editor alone when the script does not load', async ({ page }) => {
			const history = () => page.evaluate(() => (window as any).historyData);
			const watched = await history();
			await page.route('**/editor-undo-stats.js*', route => route.abort());
			await editor.open();
			await editor.tool('walls', 'rectangle');
			expect(await history()).toEqual(watched);
			await editor.undo();
			expect(await editor.data()).toEqual([A]);
			const sent = editor.beacons.length;
			await page.goto('/credits.php');
			expect(editor.beacons).toHaveLength(sent);
		});
	});
}

test('the points added to a CPU route stay own edits once the route is shown again', async ({ page, baseURL }) => {
	await login(page, baseURL!);
	const editor = new Editor(page, 'race');
	await editor.create();
	try {
		await editor.open();
		await editor.tool('aipoints');
		await editor.click(100, 100);
		await editor.click(200, 100);
		await editor.save();
		await editor.open();
		await editor.tool('aipoints');
		await editor.click(200, 200);
		await page.locator('#traject').dispatchEvent('change');
		await editor.undo(2);
		expect((await editor.leave()).tools.aipoints).toEqual({
			...NOTHING, exposed: 1, edited: 1, own_undo: 1, own_steps: 1, own_rebuilt: 1,
			inherited_undo: 1, inherited_steps: 1, inherited_rebuilt: 1,
		});
	}
	finally {
		await page.goto('/credits.php');
		await editor.remove();
	}
});

test('visitors who are not logged in are not measured', async ({ page }) => {
	const editor = new Editor(page, 'race');
	await editor.create();
	try {
		await editor.open();
		expect(await page.content()).not.toContain('editor-undo-stats.js?reload=1');
	}
	finally {
		await editor.remove();
	}
});

test('the endpoint only takes complete, bounded events from a member on the site', async ({ page, baseURL }) => {
	const sameOrigin = { 'Sec-Fetch-Site': 'same-origin' };
	const valid: Record<string, string> = { event: 'editor_undo_measured', editor: 'race', unsaved: '0' };
	for (const [key, count] of Object.entries(NOTHING)) valid[`tools[walls][${key}]`] = String(count);
	const post = async (form: Record<string, string>, headers: Record<string, string> = sameOrigin) =>
		(await page.request.post(ENDPOINT, { form, headers })).status();
	const without = (key: string) => Object.fromEntries(Object.entries(valid).filter(([k]) => k !== key));

	const ofGuests = () => sql('SELECT id FROM mkanalytics WHERE event="editor_undo_measured" AND player IS NULL');
	const before = await ofGuests();
	expect(await post(valid), 'logged out').toBe(403);
	expect(await ofGuests()).toEqual(before);
	await login(page, baseURL!);
	await sql('DELETE FROM mkanalytics WHERE player=?', [memberId]);

	expect(await post(valid, { 'Sec-Fetch-Site': 'cross-site' })).toBe(403);
	expect(await post(valid, { 'Sec-Fetch-Site': 'same-site' })).toBe(403);
	expect(await post(valid, { Origin: 'https://example.com' })).toBe(403);
	expect(await post(valid, {})).toBe(403);
	const invalid: Record<string, string>[] = [
		{},
		{ ...valid, event: 'race_lag_measured' },
		{ ...valid, editor: 'cup' },
		{ ...valid, unsaved: '2' },
		{ ...valid, track: '12' },
		{ ...valid, 'tools[walls][note]': 'hello' },
		{ ...valid, 'tools[castle][exposed]': '1' },
		{ ...valid, 'tools[walls][exposed]': '1001' },
		{ ...valid, 'tools[walls][exposed]': '-1' },
		{ ...valid, 'tools[walls][exposed]': '1e2' },
		{ ...without('tools[walls][exposed]'), 'tools[walls][exposed][]': '1' },
		without('tools[walls][exposed]'),
		without('unsaved'),
		{ event: valid.event, editor: 'race', unsaved: '0' },
		{ event: valid.event, editor: 'race', unsaved: '0', tools: 'walls' },
	];
	for (const form of invalid)
		expect(await post(form), JSON.stringify(form)).toBe(400);
	expect((await page.request.get(ENDPOINT, { headers: sameOrigin })).status()).toBe(400);
	expect(await events()).toEqual([]);

	expect(await post(valid)).toBe(200);
	expect(await post(valid, { Origin: baseURL! })).toBe(200);
	expect((await events()).map(e => e.data)).toEqual(Array(2).fill({ editor: 'race', unsaved: 0, tools: { walls: NOTHING } }));
});
