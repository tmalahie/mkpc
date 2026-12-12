import { test, expect } from '@playwright/test';
import { sql } from './helpers/db';
import { cleanupLoungeQueues, createLoungeBots, loungeBotName, loungeBotPattern, sweepLoungeFixturesOnRetry, recordAlerts, LOUNGE_BOT_PASSWORD, LOUNGE_KEY_MIN } from './helpers/lounge';

const BASE_URL = process.env.BASE_URL || 'http://127.0.0.1:8080';

// The queue's mini-player, on the pages a queued player browses. Serial because every case
// queues the same throwaway player.
test.describe.configure({ mode: 'serial' });
sweepLoungeFixturesOnRetry();

const TAG = 'widget';
let player: number;

test.beforeEach(async ({ page }) => {
	await cleanupLoungeQueues(loungeBotPattern(TAG));
	[player] = await createLoungeBots(1, TAG);
	const res = await page.request.post(BASE_URL + '/api/testcode.php', {
		form: { pseudo: loungeBotName(TAG, 1), code: LOUNGE_BOT_PASSWORD },
	});
	expect(Number(await res.text())).toBeGreaterThan(0);
	await page.context().addCookies([{ name: 'language', value: '1', url: BASE_URL }]);
});

test.afterEach(async () => {
	await cleanupLoungeQueues(loungeBotPattern(TAG));
	await sql(`DELETE FROM mklounge_queues WHERE privgame_key = ?`, [LOUNGE_KEY_MIN + 900]);
});

// A queue of the player's own: staged rather than joined, so a case sharing the database with
// another spec never lands in its lineup.
async function stageQueue(status = 'open', joinedAgo = 60, code = 'all'): Promise<number> {
	const [tier]: any = await sql(`SELECT id FROM mklounge_tiers WHERE code = ?`, [code]);
	const q: any = await sql(`INSERT INTO mklounge_queues (season, tier, status) VALUES (1, ?, ?)`, [tier.id, status]);
	await sql(
		`INSERT INTO mklounge_queue_members (queue, player, joined_at) VALUES (?, ?, NOW() - INTERVAL ? SECOND)`,
		[q.insertId, player, joinedAgo]);
	return q.insertId;
}

async function setStatus(queueId: number, status: string, extra = '') {
	await sql(`UPDATE mklounge_queues SET status = ?${extra} WHERE id = ?`, [status, queueId]);
}

const widgetOf = (page) => page.locator('#lounge-widget');
const notificationsOf = (page) => page.evaluate(() => (window as any).__notifications);

test('a player who is not queued gets no widget and sends no poll', async ({ page }) => {
	const requests: string[] = [];
	page.on('request', request => {
		if (/lounge/.test(request.url())) requests.push(request.url());
	});
	for (const path of ['/index.php', '/mariokart.php', '/draw.php']) {
		await page.goto(BASE_URL + path);
		await page.waitForTimeout(1500);
		await expect(widgetOf(page)).toHaveCount(0);
	}
	expect(requests).toEqual([]);
});

test('the widget follows a queued player around the site and keeps their place', async ({ page }) => {
	const queueId = await stageQueue();
	// nothing on record in this browser yet, the way it is on a second device: the menu says so
	await page.goto(BASE_URL + '/forum.php');
	const widget = widgetOf(page);
	await expect(widget.locator('.lounge-widget-tier')).toContainText('All');
	await expect(widget.locator('.lounge-widget-count')).toHaveText('1/8 players');
	await expect(widget.locator('.lounge-widget-link')).toHaveAttribute('href', 'lounge.php');

	await sql(`UPDATE mklounge_queue_members SET last_heartbeat = NOW() - INTERVAL 2 MINUTE WHERE queue = ?`, [queueId]);
	await expect.poll(async () => Number((await sql(
		`SELECT last_heartbeat > NOW() - INTERVAL 30 SECOND AS fresh FROM mklounge_queue_members WHERE queue = ?`, [queueId]))[0].fresh),
		{ timeout: 15000 }).toBe(1);

	// pages without the menu, where it starts folded so that it covers nothing
	for (const path of ['/mariokart.php', '/online.php', '/draw.php', '/decorEditor.php', '/challenges.php']) {
		await page.goto(BASE_URL + path);
		await expect(widget, path).toBeVisible();
	}
	await page.goto(BASE_URL + '/mariokart.php');
	await expect(widget.locator('.lounge-widget-panel')).toBeHidden();
	await widget.locator('.lounge-widget-pill').click();
	await expect(widget.locator('.lounge-widget-panel')).toBeVisible();
	await expect(widget.locator('.lounge-widget-link')).toHaveAttribute('target', '_blank');

	await page.goto(BASE_URL + '/lounge.php');
	await expect(page.locator('#lounge-queueup')).toBeVisible();
	await expect(widget).toHaveCount(0);
});

test('folding the widget is remembered', async ({ page }) => {
	await stageQueue();
	await page.goto(BASE_URL + '/index.php');
	const widget = widgetOf(page);
	await widget.locator('.lounge-widget-collapse').click();
	await expect(widget.locator('.lounge-widget-pill')).toContainText('1/8');
	await page.goto(BASE_URL + '/forum.php');
	await expect(widget.locator('.lounge-widget-pill')).toBeVisible();
	await expect(widget.locator('.lounge-widget-panel')).toBeHidden();
});

test('dropping from the widget follows the lounge rules', async ({ page }) => {
	const queueId = await stageQueue('open', 0);
	await page.goto(BASE_URL + '/index.php');
	const widget = widgetOf(page);
	const drop = widget.locator('.lounge-widget-drop');
	await expect(drop).toBeDisabled();
	await expect(drop).toHaveText(/^Drop \(\d+s\)$/);

	await sql(`UPDATE mklounge_queue_members SET joined_at = NOW() - INTERVAL 1 MINUTE WHERE queue = ?`, [queueId]);
	await expect(drop).toBeEnabled({ timeout: 10000 });

	// the page has not heard yet that it became too late, so the server has to say it
	await page.route('**/api/lounge/status.php', route => route.abort());
	await setStatus(queueId, 'locked');
	await drop.click();
	await expect(widget.locator('.lounge-widget-error')).toContainText('you can no longer drop');
	await setStatus(queueId, 'open');
	await sql(`UPDATE mklounge_queue_members SET joined_at = NOW() WHERE queue = ?`, [queueId]);
	await drop.click();
	await expect(widget.locator('.lounge-widget-error')).toContainText(/You can drop in \d+s/);
	await page.unroute('**/api/lounge/status.php');

	await sql(`UPDATE mklounge_queue_members SET joined_at = NOW() - INTERVAL 1 MINUTE WHERE queue = ?`, [queueId]);
	await expect(drop).toBeEnabled({ timeout: 20000 });
	await drop.click();
	await expect(widget).toHaveCount(0);
	const [member]: any = await sql(`SELECT dropped_at FROM mklounge_queue_members WHERE queue = ?`, [queueId]);
	expect(member.dropped_at).not.toBeNull();

	// what a sanity check reads in prod: one sign of life per lineup, and the widget's own calls
	const events: any = await sql(
		`SELECT event, data FROM mklounge_events WHERE queue = ? AND player = ? ORDER BY id`, [queueId, player]);
	expect(events.filter(e => e.event === 'widget_polled')).toHaveLength(1);
	const left = events.find(e => e.event === 'queue_left');
	expect(JSON.parse(left.data).from).toBe('widget');
	expect(events.filter(e => e.event === 'leave_refused').every(e => JSON.parse(e.data).from === 'widget')).toBe(true);
});

test('the widget asks whether the player is still there instead of answering for them', async ({ page }) => {
	await recordAlerts(page.context(), { away: true });
	const queueId = await stageQueue();
	await page.goto(BASE_URL + '/index.php');
	const widget = widgetOf(page);
	await expect(widget).toBeVisible();
	await expect(widget.locator('.lounge-widget-confirm')).toBeHidden();

	await sql(`UPDATE mklounge_queue_members SET confirmed_at = NOW() - INTERVAL 620 SECOND WHERE queue = ?`, [queueId]);
	await expect(widget.locator('.lounge-widget-confirm')).toBeVisible({ timeout: 10000 });
	await expect(widget.locator('.lounge-widget-status')).toContainText('Still there?');
	await expect.poll(async () => (await notificationsOf(page)).length).toBe(1);
	// polling on its own must not count as an answer
	await page.waitForTimeout(6000);
	const due = async () => Number((await sql(
		`SELECT confirmed_at < NOW() - INTERVAL 600 SECOND AS due FROM mklounge_queue_members WHERE queue = ?`, [queueId]))[0].due);
	expect(await due()).toBe(1);

	await widget.locator('.lounge-widget-confirm').click();
	await expect(widget.locator('.lounge-widget-confirm')).toBeHidden();
	expect(await due()).toBe(0);
	const [confirmed]: any = await sql(
		`SELECT data FROM mklounge_events WHERE event = 'queue_confirmed' AND queue = ? AND player = ?`, [queueId, player]);
	expect(JSON.parse(confirmed.data).from).toBe('widget');
});

test('with several queues the widget drops one at a time, and asks "still there?" once', async ({ page }) => {
	await recordAlerts(page.context(), { away: true });
	const all = await stageQueue('open', 90);
	const tierB = await stageQueue('open', 60, 'B');
	await page.goto(BASE_URL + '/index.php');
	const widget = widgetOf(page);
	const rows = widget.locator('.lounge-widget-queue');
	await expect(rows).toHaveCount(2);

	await sql(`UPDATE mklounge_queue_members SET confirmed_at = NOW() - INTERVAL 620 SECOND WHERE player = ?`, [player]);
	const confirm = widget.locator('.lounge-widget-confirm:visible');
	await expect(confirm).toHaveCount(1, { timeout: 10000 });
	await expect(widget.locator('.lounge-widget-status').first()).toContainText('dropped from all your queues');
	await expect.poll(async () => (await notificationsOf(page)).length).toBe(1);
	await confirm.click();
	await expect(confirm).toHaveCount(0);
	const [due]: any = await sql(`SELECT COUNT(*) AS n FROM mklounge_queue_members WHERE player = ? AND dropped_at IS NULL
		AND confirmed_at < NOW() - INTERVAL 60 SECOND`, [player]);
	expect(Number(due.n)).toBe(0);
	expect(await notificationsOf(page)).toHaveLength(1);

	await rows.nth(0).locator('.lounge-widget-drop').click();
	await expect(rows).toHaveCount(1);
	await expect(rows.locator('.lounge-widget-tier')).toHaveText('Tier B');
	const left: any = await sql(`SELECT queue FROM mklounge_queue_members WHERE player = ? AND dropped_at IS NULL`, [player]);
	expect(left.map((m: any) => m.queue)).toEqual([tierB]);
	expect(all).not.toBe(tierB);
	// still followed, so the place it kept is not lost to silence
	await sql(`UPDATE mklounge_queue_members SET last_heartbeat = NOW() - INTERVAL 2 MINUTE WHERE queue = ?`, [tierB]);
	await expect.poll(async () => Number((await sql(
		`SELECT last_heartbeat > NOW() - INTERVAL 30 SECOND AS fresh FROM mklounge_queue_members WHERE queue = ?`, [tierB]))[0].fresh),
		{ timeout: 15000 }).toBe(1);
});

test('a player who never answers is dropped, and the widget goes away', async ({ page }) => {
	const queueId = await stageQueue();
	await page.goto(BASE_URL + '/index.php');
	await expect(widgetOf(page)).toBeVisible();
	await sql(`UPDATE mklounge_queue_members SET confirmed_at = NOW() - INTERVAL 1 HOUR WHERE queue = ?`, [queueId]);
	await expect(widgetOf(page)).toHaveCount(0, { timeout: 15000 });
});

test('the mogi starting alerts once across tabs, and redirects nobody', async ({ page }) => {
	const context = page.context();
	await recordAlerts(context, { away: true });
	const queueId = await stageQueue();
	const lounge = await context.newPage();
	await lounge.goto(BASE_URL + '/lounge.php');
	await expect(lounge.locator('#lounge-queueup')).toBeVisible();
	const game = await context.newPage();
	await game.goto(BASE_URL + '/mariokart.php');
	await page.goto(BASE_URL + '/index.php');
	await expect(widgetOf(page)).toBeVisible();
	await expect(widgetOf(game)).toBeVisible();

	await setStatus(queueId, 'voting');
	await expect(widgetOf(page).locator('.lounge-widget-status')).toContainText('Time to vote', { timeout: 10000 });
	await expect(widgetOf(page).locator('.lounge-widget-link')).toHaveText('Vote now');
	await expect(widgetOf(page).locator('.lounge-widget-drop')).toBeHidden();
	await expect(widgetOf(game).locator('.lounge-widget-pill')).toContainText('Time to vote');
	await expect(lounge.locator('.lounge-vote')).toBeVisible();

	const titles = [].concat(...await Promise.all([page, game, lounge].map(notificationsOf))).map((n: any) => n.title);
	expect(titles).toEqual(['CT Lounge — Time to vote!']);

	await lounge.close();
	const key = LOUNGE_KEY_MIN + 900;
	await setStatus(queueId, 'launched', `, launched_at = NOW(), privgame_key = ${key}`);
	const join = widgetOf(page).locator('.lounge-widget-link');
	await expect(join).toHaveText('Join the race', { timeout: 10000 });
	await expect(join).toHaveAttribute('href', new RegExp(`^online\\.php\\?mid=\\d+&ranked&key=${key}$`));
	expect(page.url()).toContain('/index.php');
	expect(game.url()).toContain('/mariokart.php');
});

test('the widget respects the "Match alerts" setting', async ({ page }) => {
	await recordAlerts(page.context(), { away: true });
	await page.addInitScript(() => localStorage.setItem('lounge.alerts', '0'));
	const queueId = await stageQueue();
	await page.goto(BASE_URL + '/index.php');
	await expect(widgetOf(page)).toBeVisible();
	await setStatus(queueId, 'voting');
	await expect(widgetOf(page).locator('.lounge-widget-status')).toContainText('Time to vote', { timeout: 10000 });
	expect(await notificationsOf(page)).toEqual([]);
	expect(await page.evaluate(() => (window as any).__media.filter((m: any) => /ctalert/.test(m.src)))).toEqual([]);
});

test('the widget stands down where the lounge or the ranked room is already open', async ({ page }) => {
	const queueId = await stageQueue();
	// a page with the menu first: the game goes by what this browser has on record
	await page.goto(BASE_URL + '/index.php');
	await expect(widgetOf(page)).toBeVisible();
	await page.goto(BASE_URL + '/mariokart.php');
	await expect(widgetOf(page)).toBeVisible();
	await page.evaluate(() => (window as any).openLoungeOverlay());
	await expect(page.frameLocator('#lounge-overlay iframe').locator('#lounge-queueup')).toBeVisible();
	await expect(widgetOf(page)).toHaveCount(0);

	const key = LOUNGE_KEY_MIN + 900;
	await setStatus(queueId, 'launched', `, launched_at = NOW(), privgame_key = ${key}`);
	await sql(`REPLACE INTO mkprivgame SET id = ?, player = ?`, [key, player]);
	const room = await page.context().newPage();
	let polls = 0;
	room.on('request', request => { if (/status\.php/.test(request.url())) polls++; });
	await room.goto(BASE_URL + `/online.php?ranked&key=${key}`);
	await expect.poll(() => polls).toBe(1);
	await room.waitForTimeout(5000);
	await expect(widgetOf(room)).toHaveCount(0);
	expect(polls).toBe(1);
});

test('the widget survives the game going fullscreen and rewriting the page', async ({ page }) => {
	await stageQueue();
	await page.goto(BASE_URL + '/index.php');
	await expect(widgetOf(page)).toBeVisible();
	await page.goto(BASE_URL + '/mariokart.php');
	await expect(widgetOf(page)).toBeVisible();

	// the way the game's own fullscreen button does it, zooming its screen to fit
	await page.evaluate(() => document.getElementById('mariokartcontainer')!.requestFullscreen()
		.then(() => (window as any).updateCtnFullScreen(true)));
	const pill = page.locator('#mariokartcontainer .lounge-widget-pill');
	await expect(pill).toBeVisible();
	await expect.poll(async () => (await pill.boundingBox())!.width).toBeLessThan(200);
	expect((await pill.boundingBox())!.width).toBeGreaterThan(60);
	await page.evaluate(() => document.exitFullscreen());
	await expect(page.locator('body > #lounge-widget')).toBeVisible();

	// what the Grand Prix podium does
	await page.evaluate(() => {
		document.body.innerHTML = 'podium';
		document.body.innerHTML += '!';
	});
	await expect(widgetOf(page)).toHaveCount(1);
	await page.evaluate(() => { document.body.innerHTML += '!'; });
	await page.waitForTimeout(1500);
	await expect(widgetOf(page)).toHaveCount(1);
	await widgetOf(page).locator('.lounge-widget-drop').click();
	await expect(widgetOf(page)).toHaveCount(0);
});

test('a poll the server could not answer does not end the tracking', async ({ page }) => {
	await stageQueue();
	await page.goto(BASE_URL + '/index.php');
	await expect(widgetOf(page)).toBeVisible();
	let failed = 0;
	await page.route('**/api/lounge/status.php', route => {
		failed++;
		return route.fulfill({ contentType: 'application/json', body: '{"error":"unavailable"}' });
	});
	await expect.poll(() => failed, { timeout: 10000 }).toBeGreaterThan(0);
	await expect(widgetOf(page)).toBeVisible();
	expect(await page.evaluate(() => localStorage.getItem('lounge.queued'))).toBe('1');
});

test('leaving the lounge for the site is free until the vote opens', async ({ page }) => {
	const queueId = await stageQueue();
	const dialogs: string[] = [];
	page.on('dialog', async dialog => {
		dialogs.push(dialog.type());
		await dialog.dismiss();
	});
	await page.goto(BASE_URL + '/lounge.php');
	// Chrome only raises the dialog for a page the player has interacted with
	await page.locator('.lounge-tab[data-tab="queueup"]').click();
	await page.locator('.lounge-browse a').click();
	await expect(page).toHaveURL(/index\.php/);
	await expect(widgetOf(page)).toBeVisible();
	expect(dialogs).toEqual([]);

	await setStatus(queueId, 'voting');
	await widgetOf(page).locator('.lounge-widget-link').click();
	await expect(page.locator('.lounge-vote')).toBeVisible();
	await page.locator('.lounge-tab[data-tab="queueup"]').click();
	await page.evaluate(() => { location.href = 'index.php'; });
	await expect.poll(() => dialogs).toEqual(['beforeunload']);
	await expect(page).toHaveURL(/lounge\.php/);
});

test('on a phone the widget fits the screen, in French', async ({ page }) => {
	await page.context().addCookies([{ name: 'language', value: '0', url: BASE_URL }]);
	await page.setViewportSize({ width: 360, height: 640 });
	await stageQueue();
	await page.goto(BASE_URL + '/index.php');
	const widget = widgetOf(page);
	await expect(widget.locator('.lounge-widget-link')).toHaveText('Retour au lounge');
	await expect(widget.locator('.lounge-widget-drop')).toHaveText('Quitter');
	const box = await widget.boundingBox();
	expect(box!.x).toBeGreaterThanOrEqual(0);
	expect(box!.x + box!.width).toBeLessThanOrEqual(360);
	expect(box!.y + box!.height).toBeLessThanOrEqual(640);
});
