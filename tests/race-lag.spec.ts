import { test, expect, Page, APIRequestContext } from '@playwright/test';
import { sql } from './helpers/db';

// Temporary, with startLagTracking() in mk.js: the lag measured in each race on NS2 Rainbow Road.
// The track is not in the CI database, so the races here run on an official track that is given
// its id during the countdown.

const TRACK_ID = 232181;
type Lag = Record<string, any>;

async function openGame(page: Page): Promise<Lag[]> {
	const sent: Lag[] = [];
	await page.route('**/api/browserEvent.php', async (route) => {
		const body = route.request().postDataBuffer()!.toString();
		const fields: Lag = {};
		for (const [, key, value] of body.matchAll(/name="(\w+)"\r\n\r\n(.*)\r\n/g))
			fields[key] = isNaN(Number(value)) ? value : Number(value);
		sent.push(fields);
		await route.fulfill({ body: '1' });
	});
	await page.addInitScript(() => { (window as any).mkDevTimeScale = 0.3; });
	await page.goto('/mariokart.php');
	await waitForEvent(page, 'screen', 'main');
	return sent;
}

async function waitForEvent(page: Page, type: string, name?: string, count = 1) {
	await page.waitForFunction(([type, name, count]) => (window as any).mkDevEvents
		?.filter((e: any) => e.type === type && (!name || e.name === name)).length >= Number(count), [type, name, count] as const, { timeout: 30_000 });
}

async function startRace(page: Page, trackId: number | null, options: Lag = {}) {
	await page.evaluate((options) => (window as any).mkDev.startRace(options), { map: 1, ...options });
	await enterRace(page, trackId, 1);
}

async function enterRace(page: Page, trackId: number | null, count: number) {
	await waitForEvent(page, 'screen', 'countdown', count);
	if (trackId)
		await page.evaluate((id) => (window as any).mkDevEval(`complete = true; oMap.map = ${id};`), trackId);
	await waitForEvent(page, 'raceStart', undefined, count);
	await page.waitForTimeout(500);
}

const block = (page: Page, ms: number) => page.evaluate((ms) => new Promise<void>((resolve) => setTimeout(() => {
	const until = performance.now() + ms;
	while (performance.now() < until);
	resolve();
})), ms);

const finishRace = (page: Page) => page.evaluate(() => (window as any).mkDev.finishRace());

test('a race on the tracked track sends one summary, with its freezes', async ({ page }) => {
	const sent = await openGame(page);
	await startRace(page, TRACK_ID);
	await block(page, 700);
	await page.waitForTimeout(200);
	expect(sent).toHaveLength(0);

	await page.evaluate(() => (window as any).mkDevEval('lagTracking.onZoneChange()'));
	await block(page, 400);
	await page.waitForTimeout(200);
	await finishRace(page);
	await expect.poll(() => sent.length).toBe(1);

	const [lag] = sent;
	expect(lag).toMatchObject({ event: 'race_lag_measured', track: TRACK_ID, mode: 'VS', online: 0, screens: 1, mobile: 0, finished: 1, zone_changes: 1 });
	expect(lag.worst_ms).toBeGreaterThanOrEqual(690);
	expect(lag.freezes).toBeGreaterThanOrEqual(2);
	expect(lag.freeze_ms).toBeGreaterThanOrEqual(1080);
	expect(lag.zone_worst_ms).toBeGreaterThanOrEqual(390);
	expect(lag.zone_worst_ms).toBeLessThan(lag.worst_ms);
	expect(lag.duration_ms).toBeGreaterThan(lag.freeze_ms);

	await page.waitForTimeout(500);
	await page.goto('about:blank');
	expect(sent).toHaveLength(1);
});

test('pauses and hidden tabs are not freezes', async ({ page }) => {
	const sent = await openGame(page);
	await startRace(page, TRACK_ID);

	const setHidden = (hidden: boolean) => page.evaluate((hidden) => {
		Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden });
		document.dispatchEvent(new Event('visibilitychange'));
	}, hidden);
	await setHidden(true);
	await block(page, 2500);
	await setHidden(false);
	await page.waitForTimeout(300);

	await page.evaluate(() => (window as any).mkDevEval('interruptGame()'));
	await page.waitForTimeout(100);
	await block(page, 2500);
	await page.waitForTimeout(100);
	await page.evaluate(() => (window as any).mkDevEval('reprendre(true)'));
	await page.waitForTimeout(300);

	await finishRace(page);
	await expect.poll(() => sent.length).toBe(1);
	expect(sent[0].worst_ms).toBeLessThan(2000);
});

test('each restarted race sends its own summary, and so does leaving the page', async ({ page }) => {
	const sent = await openGame(page);
	await startRace(page, TRACK_ID, { mode: 'CM' });
	await page.evaluate(() => document.getElementById('recommencer')!.click());
	await expect.poll(() => sent.length).toBe(1);
	expect(sent[0]).toMatchObject({ mode: 'CM', finished: 0 });

	await enterRace(page, TRACK_ID, 2);
	await page.goto('about:blank');
	await expect.poll(() => sent.length).toBe(2);
	expect(sent[1]).toMatchObject({ mode: 'CM', finished: 0 });
});

test('a race on another track sends nothing', async ({ page }) => {
	const sent = await openGame(page);
	await startRace(page, null);
	await block(page, 300);
	await finishRace(page);
	await page.waitForTimeout(500);
	await page.goto('about:blank');
	await page.waitForTimeout(300);
	expect(sent).toHaveLength(0);
});

const valid: Lag = {
	event: 'race_lag_measured', track: TRACK_ID, mode: 'VS', online: 0, screens: 1, mobile: 0, webgl: 1, fps: 30, finished: 1,
	duration_ms: 123456, worst_ms: 700, slow_frames: 5, freezes: 2, freeze_ms: 1100,
	zone_changes: 3, zone_worst_ms: 400, zone_slow_frames: 1, zone_freezes: 1, zone_freeze_ms: 400,
};
const post = (request: APIRequestContext, form: Lag) => request.post('/api/browserEvent.php', { form });

test('the server stores the listed fields only, within their bounds, for this event and this track', async ({ request }) => {
	// a duration no real race has, to find this test's rows in a shared database
	const duration = 3_000_000 + Math.floor(Math.random() * 500_000);
	const rows = () => sql(`SELECT id, data FROM mkanalytics WHERE event = 'race_lag_measured' AND JSON_VALUE(data, '$.duration_ms') = ?`, [duration]);
	const form = { ...valid, duration_ms: duration };
	try {
		const { zone_freeze_ms, ...incomplete } = form;
		for (const bad of [{ ...form, event: 'other' }, { ...form, track: 1 }, { ...form, mode: 'x"' }, { ...form, worst_ms: 'abc' }, incomplete])
			expect((await post(request, bad)).status()).toBe(400);
		expect(await rows()).toHaveLength(0);

		expect((await post(request, { ...form, worst_ms: 99999999, freezes: -4, comment: 'junk' })).status()).toBe(200);
		const [row, ...others] = await rows();
		expect(others).toHaveLength(0);
		const { event, ...expected } = form;
		expect(typeof row.data === 'string' ? JSON.parse(row.data) : row.data).toEqual({ ...expected, worst_ms: 10000, freezes: 0 });
	}
	finally {
		await sql(`DELETE FROM mkanalytics WHERE event = 'race_lag_measured' AND JSON_VALUE(data, '$.duration_ms') = ?`, [duration]);
	}
});
