import { test, expect, Page } from '@playwright/test';
import { holdLock } from './helpers/db';

// The arrow that sets the height of a jump, in the complete editors draw.php (race) and course.php (battle)

const EDITORS = {
	race: { upload: '/uploadCircuit.php', page: '/draw.php', remove: '/api/suppr.php' },
	battle: { upload: '/uploadCircuit.php?battle', page: '/course.php', remove: '/api/clear.php' },
};
const IMAGE = { w: 600, h: 400 };
// Length of the arrow, in pixels, for a height of 1
const ARROW_FACTOR = 32.4;
// Both shapes have their center in (230,170)
const CENTER = [230, 170];
const SHAPES = {
	polygon: { clicks: [[200, 150], [260, 150], [230, 210], [200, 150]], saved: [[[200, 150], [260, 150], [230, 210]]] },
	rectangle: { clicks: [[200, 150], [260, 190]], saved: [200, 150, 60, 40] },
};

async function at(page: Page, x: number, y: number): Promise<[number, number]> {
	return page.evaluate(([x, y]) => {
		const w = window as any;
		return [w.offsetX + x * w.zoomLevel - window.scrollX, w.offsetY + y * w.zoomLevel - window.scrollY] as [number, number];
	}, [x, y]);
}
async function click(page: Page, [x, y]: number[]) {
	await page.mouse.click(...await at(page, x, y));
}
async function menu(page: Page, [x, y]: number[], item: string) {
	await page.mouse.click(...await at(page, x, y), { button: 'right' });
	await page.locator('#contextmenu').getByText(item, { exact: true }).click();
}
const savedJumps = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).circuitData.sauts);

// Coordinates of the shaft of the arrow
async function expectArrow(page: Page, [x2, y2]: number[]) {
	await expect.poll(() => page.locator('#editor > line').evaluateAll(lines => lines.map(line =>
		['x1', 'y1', 'x2', 'y2'].map(name => Math.round(Number(line.getAttribute(name)))).join()
	))).toContain([...CENTER, x2, y2].join());
}

for (const mode of ['race', 'battle'] as const) {
	for (const shape of ['polygon', 'rectangle'] as const) {
		test(`the height arrow of a ${shape} jump can be moved in the ${mode} editor`, async ({ page, baseURL }) => {
			const errors: string[] = [];
			page.on('pageerror', e => errors.push(String(e)));
			page.on('console', m => { if (m.type() === 'error' && m.text().includes('NaN')) errors.push(m.text()); });
			await page.context().addCookies([{ name: 'language', value: '1', url: baseURL! }]);

			const { upload, page: editor, remove } = EDITORS[mode];
			const image = await page.evaluate(({ w, h }) => {
				const canvas = document.createElement('canvas');
				canvas.width = w;
				canvas.height = h;
				canvas.getContext('2d')!.fillRect(0, 0, w, h);
				return canvas.toDataURL('image/png').split(',')[1];
			}, IMAGE);
			// Two uploads of the same owner cannot run at the same time
			const release = await holdLock('e2e_complete_editor_upload', 30);
			const res = await page.request.post(upload, {
				multipart: { image: { name: 'track.png', mimeType: 'image/png', buffer: Buffer.from(image, 'base64') } },
			}).finally(release);
			const id = new URL(res.url()).searchParams.get('i')!;
			expect(id, 'upload landed on ' + res.url()).toBeTruthy();

			try {
				const open = async () => {
					await page.goto(editor + '?i=' + id);
					await page.waitForFunction(w => (window as any).imgSize.w === w, IMAGE.w);
					await page.locator('#mode').selectOption('jumps');
				};
				await open();
				await page.locator(`#jumps-shape button[value=${shape}]`).click();
				for (const point of SHAPES[shape].clicks) await click(page, point);

				await menu(page, CENTER, 'Jump height...');
				await click(page, [330, 170]);
				await expectArrow(page, [330, 170]);

				// Outside of the shape, so that this is the menu of the arrow
				await menu(page, [310, 170], 'Move');
				await page.mouse.move(...await at(page, 230, 250));
				await expectArrow(page, [230, 250]);
				await click(page, [230, 270]);
				await expectArrow(page, [230, 270]);
				await page.locator('#save-buttons button').click();
				await expect(page.locator('.save-success')).toBeVisible();

				await open();
				await expectArrow(page, [230, 270]);
				const [jump] = await savedJumps(page);
				expect(jump.slice(0, -2)).toEqual(SHAPES[shape].saved);
				expect(jump.at(-2)).toBeCloseTo(100 / ARROW_FACTOR);
				expect(jump.at(-1)).toBeCloseTo(Math.PI / 2);
				expect(errors).toEqual([]);
			}
			finally {
				const token = (await (await page.request.get('/draw.php')).text()).match(/var csrf = "(\w+)"/)![1];
				await page.request.get(remove, { params: { i: id, token } });
			}
		});
	}
}
