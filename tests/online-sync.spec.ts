import { test, expect, Browser, Page, APIRequestContext } from '@playwright/test';
import { sql } from './helpers/db';
import { loginAs } from './helpers/challenges';
import { LOUNGE_BOT_HASH } from './helpers/lounge';

const BASE_URL = process.env.BASE_URL || 'http://127.0.0.1:8080';
const PASSWORD = 'aaaa';
const SESSION = 0x100000;

// Every test has its own players and its own room, so they can run together.
async function createPlayers(tag: string, count: number, course = 0): Promise<{ id: number, name: string }[]> {
	await deletePlayers(tag);
	const players = [];
	for (let i = 1; i <= count; i++) {
		const name = `e2e-sync-${tag}-${i}`;
		const res: any = await sql(
			`INSERT INTO mkjoueurs (nom, course, code, joueur, choice_map, choice_rand, pts_vs, pts_battle, pts_challenge, online, deleted)
			VALUES (?, ?, ?, 'mario', 0, 0, 5000, 5000, 0, 0, 0)`, [name, course, LOUNGE_BOT_HASH]);
		players.push({ id: res.insertId, name });
	}
	return players;
}
async function deletePlayers(tag: string) {
	const rows: any[] = await sql(`SELECT id FROM mkjoueurs WHERE nom LIKE ?`, [`e2e-sync-${tag}-%`]);
	if (!rows.length) return;
	const ids = rows.map(r => r.id);
	await sql(`DELETE FROM mkplayers WHERE id IN (?)`, [ids]);
	await sql(`DELETE FROM mkmatches WHERE player IN (?)`, [ids]);
	await sql(`DELETE FROM mkgamerank WHERE player IN (?)`, [ids]);
	await sql(`DELETE FROM mkanalytics WHERE player IN (?)`, [ids]);
	await sql(`DELETE FROM mkjoueurs WHERE id IN (?)`, [ids]);
}
async function createLink(key: number, owner: number) {
	await deleteLink(key);
	await sql(`INSERT INTO mkprivgame SET id = ?, player = ?`, [key, owner]);
	await sql(`INSERT INTO mkgameoptions SET id = ?, rules = ?`,
		[key, JSON.stringify({ friendly: 1, localScore: 1, minPlayers: 2, maxPlayers: 2 })]);
}
async function deleteLink(key: number) {
	await sql(`DELETE i FROM items i JOIN mariokart m ON m.id = i.course WHERE m.link = ?`, [key]);
	await sql(`DELETE FROM mariokart WHERE link = ?`, [key]);
	await sql(`DELETE FROM mkgamedata WHERE game = ?`, [key]);
	await sql(`DELETE FROM mkgameoptions WHERE id = ?`, [key]);
	await sql(`DELETE FROM mkprivgame WHERE id = ?`, [key]);
}

// A race in progress, staged in the database, and driven through the API.
async function withRace(browser: Browser, tag: string, key: number, count: number,
	run: (race: { course: number, players: { id: number, send: (payload?: any) => Promise<any> }[] }) => Promise<void>) {
	const players = await createPlayers(tag, count);
	const contexts = [];
	try {
		await createLink(key, players[0].id);
		const { insertId: course }: any = await sql(
			`INSERT INTO mariokart SET map = 0, time = UNIX_TIMESTAMP() + 3600, cup = 0, mode = 0, link = ?`, [key]);
		await sql(`UPDATE mkjoueurs SET course = ? WHERE id IN (?)`, [course, players.map(p => p.id)]);
		const drivers = [];
		for (const player of players) {
			await sql(`INSERT INTO mkplayers SET id = ?, course = ?, tours = 3, finaltime = 0, finalts = 0`, [player.id, course]);
			const context = await browser.newContext({ baseURL: BASE_URL });
			contexts.push(context);
			await loginAs(context.request, player.name, PASSWORD);
			drivers.push({ id: player.id, send: (payload = {}) => sendUpdate(context.request, payload) });
		}
		await run({ course, players: drivers });
	}
	finally {
		for (const context of contexts)
			await context.close();
		await deleteLink(key);
		await deletePlayers(tag);
	}
}
async function sendUpdate(request: APIRequestContext, { x = 0, laps = 3, ...payload }: any) {
	const player = [x, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, '', '', laps, 0, 0, 0, 0, 0, 1];
	const res = await request.post('/api/reload.php', { data: JSON.stringify({ player, lastcon: 1, ...payload }) });
	return JSON.parse(await res.text());
}
const updatedItems = (response: any) => response[1][1].map((row: any) => ({ id: Number(row[0]), data: row[4], key: row[5] }));

test('an older update of a player never replaces a newer one', async ({ browser }) => {
	await withRace(browser, 'order', 889001, 2, async ({ players: [first] }) => {
		const position = async () => (await sql(`SELECT x FROM mkplayers WHERE id = ?`, [first.id]))[0].x;
		await first.send({ seq: 5 * SESSION + 2, x: 20 });
		await first.send({ seq: 5 * SESSION + 1, x: 10 });
		expect(await position()).toBe(20);
		await first.send({ seq: 5 * SESSION + 3, x: 30 });
		expect(await position()).toBe(30);
		// another page load, whose session number happens to be lower
		await first.send({ seq: 2 * SESSION + 1, x: 40 });
		expect(await position()).toBe(40);
		// a page loaded before the update of the site
		await first.send({ x: 50 });
		expect(await position()).toBe(50);
	});
});

test('an item sent twice, or out of order, exists once in its latest state', async ({ browser }) => {
	await withRace(browser, 'items', 889002, 2, async ({ course, players: [first, second] }) => {
		const rows = () => sql(`SELECT id, holder, HEX(data) AS data FROM items WHERE course = ? ORDER BY id`, [course]);
		const seq = (n: number) => 7 * SESSION + n;
		const key = seq(1);

		// the answer to the first update got lost: its items are sent again
		const [, [[id]]] = await first.send({ seq: seq(1), item: [{ key, type: 0, data: '01', holder: first.id }] });
		const [, [[sameId]]] = await first.send({ seq: seq(2), item: [{ key, type: 0, data: '02' }] });
		expect(sameId).toBe(id);
		expect(await rows()).toEqual([{ id: Number(id), holder: 0, data: '02' }]);

		// older updates that get there late
		await first.send({ seq: seq(1), item: [{ key, type: 0, data: '01', holder: first.id }] });
		await first.send({ seq: seq(1), item: [{ id, data: '01', holder: first.id }] });
		expect(await rows()).toEqual([{ id: Number(id), holder: 0, data: '02' }]);

		// someone else removes it: nothing brings it back, and its owner is told which one it was
		await second.send({ seq: 3 * SESSION + 1, item: [{ id, data: '' }] });
		await first.send({ seq: seq(3), item: [{ key, type: 0, data: '03' }] });
		expect(await rows()).toEqual([{ id: Number(id), holder: 0, data: '' }]);
		expect(updatedItems(await first.send({ seq: seq(4) }))).toEqual([{ id: Number(id), data: '', key }]);

		// removed by its owner, with the removal getting there before the creation
		await first.send({ seq: seq(6), item: [{ key: seq(5), type: 0, data: '' }] });
		await first.send({ seq: seq(5), item: [{ key: seq(5), type: 0, data: '05' }] });
		expect((await rows()).map((row: any) => row.data)).toEqual(['', '']);

		// the same update, twice at the same time
		await Promise.all([8, 9].map(n => first.send({ seq: seq(n), item: [{ key: seq(7), type: 0, data: '07' }] })));
		expect((await rows()).map((row: any) => row.data)).toEqual(['', '', '07']);
	});
});

test('overlapping updates at the finish line give one place and end the race once', async ({ browser }) => {
	await withRace(browser, 'finish', 889003, 3, async ({ players }) => {
		const finish = (player: typeof players[0]) =>
			Promise.all([1, 2, 3, 4].map(n => player.send({ seq: 9 * SESSION + n, laps: 4 })));
		const place = async (id: number) => (await sql(`SELECT place FROM mkplayers WHERE id = ?`, [id]))[0].place;
		await finish(players[0]);
		expect(await place(players[0].id)).toBe(1);
		// the race ends with one player left
		await finish(players[1]);
		expect(await place(players[1].id)).toBe(2);

		const response = await players[2].send({ seq: SESSION });
		expect(response[3].map((row: any) => row[0])).toEqual(players.map(p => p.id));
		const [{ races }]: any = await sql(`SELECT COUNT(*) AS races FROM mkmatches WHERE player = ?`, [players[0].id]);
		expect(races).toBe(1);
	});
});

// The adaptive window (scripts/mk/online-sync-window.js) on a simulated connection, with a
// simulated clock. Link options, in ms: ping, jitter, service (time each update takes on a link
// that sends them one by one), stall ([period, length]).
async function simulate(page: Page, link: any, seconds = 60) {
	return page.evaluate(([link, seconds]) => {
		const TICK = 67;
		const syncWindow = (window as any).mkDevEval('createSyncWindow')(TICK);
		let seed = 1;
		const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
		const pending: any[] = [], sentAt: number[] = [], inFlight: number[] = [], roundTrips: number[] = [], answers: any[] = [];
		let linkFreeAt = 0;
		for (let now = 0; now < seconds * 1000; now++) {
			for (const update of pending.filter(u => u.endsAt <= now)) {
				pending.splice(pending.indexOf(update), 1);
				if (link.down && now > link.down[0] && now < link.down[1])
					syncWindow.failed(update.request, now);
				else {
					syncWindow.markOvertaken(update.request, now);
					syncWindow.received(update.request, now);
					roundTrips.push(now - update.request.sentAt);
					answers.push({ sentAt: update.request.sentAt, roundTrip: now - update.request.sentAt });
				}
			}
			if (now % TICK) continue;
			if (syncWindow.canSend(now)) {
				let endsAt = now + link.ping + random() * (link.jitter || 0);
				if (link.service)
					endsAt = linkFreeAt = Math.max(endsAt, linkFreeAt) + link.service;
				if (link.stall && endsAt % link.stall[0] > link.stall[0] - link.stall[1])
					endsAt += link.stall[0] - endsAt % link.stall[0];
				pending.push({ request: syncWindow.sent(now), endsAt });
				sentAt.push(now);
			}
			inFlight.push(pending.length);
		}
		roundTrips.sort((a, b) => a - b);
		return {
			sentAt,
			answers,
			rate: sentAt.length / seconds,
			maxInFlight: Math.max(...inFlight),
			avgInFlight: inFlight.reduce((a, b) => a + b, 0) / inFlight.length,
			medianRoundTrip: roundTrips[roundTrips.length >> 1],
		};
	}, [link, seconds] as const);
}

test('the number of updates in flight adapts to the connection', async ({ page }) => {
	await page.goto('/mariokart.php');
	await page.waitForFunction(() => !!(window as any).mkDevEval);

	// up to two ticks of ping: one update at a time, each one sent at the first tick after the answer
	for (const ping of [30, 60, 100, 130]) {
		const link = await simulate(page, { ping });
		expect(link.maxInFlight).toBe(1);
		const interval = Math.ceil(ping / 67) * 67;
		expect(link.sentAt.slice(0, 50)).toEqual(Array.from({ length: 50 }, (_, i) => i * interval));
	}

	// high but steady: about as many updates as with a low ping, instead of 3 and 2 per second
	expect((await simulate(page, { ping: 300 })).rate).toBeGreaterThan(7);
	expect((await simulate(page, { ping: 500 })).rate).toBeGreaterThan(7);
	expect((await simulate(page, { ping: 250, jitter: 100 })).rate).toBeGreaterThan(6);
	expect((await simulate(page, { ping: 2000 })).maxInFlight).toBe(4);

	// a link that can't take more than an update at a time: they must not queue up
	for (const service of [300, 800]) {
		const slow = await simulate(page, { ping: 60, service }, 180);
		expect(slow.maxInFlight).toBeLessThanOrEqual(2);
		expect(slow.medianRoundTrip).toBe(60 + service);
		// it is tried again from time to time, less and less often
		const lateShare = (from: number) => {
			const answers = slow.answers.filter((a: any) => a.sentAt >= from);
			return answers.filter((a: any) => a.roundTrip > 1.25 * (60 + service)).length / answers.length;
		};
		expect(lateShare(0)).toBeLessThan(0.25);
		expect(lateShare(60000)).toBeLessThan(0.1);
	}

	// nothing more is sent while the connection is stuck, and the rate comes back by itself
	const stalled = await simulate(page, { ping: 300, stall: [20000, 3000] });
	const between = (link: any, from: number, to: number) => link.sentAt.filter((t: number) => t >= from && t < to).length;
	expect(stalled.maxInFlight).toBeLessThanOrEqual(4);
	expect(between(stalled, 17600, 20000)).toBeLessThanOrEqual(1);
	expect(between(stalled, 21500, 26500) / 5).toBeGreaterThan(7);

	// the server can't be reached for ten seconds: retries are spaced out
	const down = await simulate(page, { ping: 300, down: [20000, 30000] });
	expect(between(down, 22000, 30000)).toBeLessThan(12);
	expect(between(down, 33000, 38000) / 5).toBeGreaterThan(7);
});

test('a late answer brings back neither a removed item nor an older state', async ({ page }) => {
	await page.goto('/mariokart.php');
	await page.waitForFunction(() => !!(window as any).mkDevEval);
	const kept = await page.evaluate(() => (window as any).mkDevEval(`(function() {
		var row = function(id, data, key) { return key ? [id, 0, 0, 100, data, key] : [id, 0, 0, 100, data]; };
		var ids = function(rows, seq) { return filterOnlineItems(rows, seq, 200).items.map(function(r) { return r[0]; }); };
		var item = function(props) { props.type = itemTypes[0]; items[props.type].push(props); return props; };
		var res = {};

		res.new = ids([row(1, "AA")], 1);
		res.repeated = ids([row(1, "AA")], 1);
		res.changed = ids([row(1, "BB")], 1);

		markOnlineItemRemoved({id: 2});
		res.removed = ids([row(2, "AA")], 1);

		item({id: 3, syncSeq: 5});
		res.changedSince = ids([row(3, "AA")], 4);
		res.changedBefore = ids([row(3, "AA")], 5);
		res.removedByOther = ids([row(3, "")], 4);
		res.afterRemoval = ids([row(3, "CC")], 9);

		// changed locally, in an update that a later one overtook: the state is asked for again
		var request = {};
		item({id: 5, syncSeq: 1, syncRequest: request});
		res.changePending = ids([row(5, "AA")], 2);
		res.askedFrom = filterOnlineItems([row(5, "AA")], 2, 200).since;
		request.answered = true;
		res.changeAnswered = ids([row(5, "AA")], 2);

		// an item of ours that comes back before the answer that gives its id
		var own = item({});
		ownOnlineItems[77] = own;
		res.own = ids([row(4, "AA", 77)], 1);
		res.ownId = own.id;
		return res;
	})()`));
	expect(kept).toEqual({
		new: [1], repeated: [], changed: [1], removed: [],
		changedSince: [], changedBefore: [3], removedByOther: [3], afterRemoval: [],
		changePending: [], askedFrom: 100, changeAnswered: [5],
		own: [4], ownId: 4,
	});
});

test('a player with a high ping and lost answers shares the same items as the others', async ({ browser }) => {
	test.setTimeout(120_000);
	const KEY = 889004, ONE_WAY = 200;
	const players = await createPlayers('race', 2);
	await createLink(KEY, players[0].id);
	const contexts = [];
	let inFlight = 0, maxInFlight = 0, updates = 0, lostAnswers = 0;
	try {
		const pages: Page[] = [];
		for (const player of players) {
			const context = await browser.newContext({ baseURL: BASE_URL, viewport: { width: 900, height: 600 } });
			contexts.push(context);
			await context.addInitScript(() => { (window as any).mkDevTimeScale = 0.1; });
			await loginAs(context.request, player.name, PASSWORD);
			pages.push(await context.newPage());
		}
		const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
		await pages[1].route('**/api/reload.php', async route => {
			maxInFlight = Math.max(maxInFlight, ++inFlight);
			updates++;
			const isLost = (updates % 12 === 0);
			try {
				await wait(ONE_WAY);
				const response = await route.fetch();
				await wait(ONE_WAY);
				if (isLost) {
					lostAnswers++;
					await route.abort();
				}
				else
					await route.fulfill({ response });
			}
			catch (e) {
				// the page is closed, or gave up on this update
			}
			inFlight--;
		});
		await Promise.all(pages.map(async page => {
			await page.goto('/online.php?key=' + KEY, { waitUntil: 'domcontentloaded' });
			await page.waitForFunction(() => (window as any).mkDevEvents.some((e: any) => e.name === 'characterSelect'));
			// the sprites are animated: they are never "stable" enough for a real click
			await page.locator('img[src*="sprite_mario"]').first().dispatchEvent('click');
			await page.getByRole('button', { name: 'Random', exact: true }).click({ timeout: 60_000 });
			await page.waitForFunction(() => (window as any).mkDevEvents.some((e: any) => e.name === 'race'), null, { timeout: 60_000 });
		}));

		// with the countdown sped up, the race starts before the time the server planned for it, and the
		// first update asks for the changes since that time: wait for its answer
		await Promise.all(pages.map(page => page.waitForFunction(() => (window as any).mkDevEval('lastOnlineSync') > 0)));

		const itemIds = (page: Page): Promise<number[]> => page.evaluate(() =>
			(window as any).mkDevEval('items.banane.concat(items.fauxobjet).map(function(item) { return +item.id; })').sort((a: number, b: number) => a - b));
		// nobody drives: each player leaves items behind, out of reach of the karts
		for (let i = 0; i < 12; i++) {
			await Promise.all(pages.map(page => page.evaluate(i => (window as any).mkDevEval(`(function() {
				var oKart = oPlayers[0];
				addNewItem(oKart, {type: ${i} % 2 ? "banane" : "fauxobjet", team: -1, x: oKart.x + 100 + 10*${i}, y: oKart.y + 100, z: 0, theta: -1, countdown: 0});
			})()`), i)));
			await wait(400);
		}
		// removed right after it was created, before its id is known
		await pages[1].evaluate(() => (window as any).mkDevEval(`(function() {
			var oKart = oPlayers[0], item = {type: "banane", team: -1, x: oKart.x + 300, y: oKart.y + 100, z: 0, theta: -1, countdown: 0};
			addNewItem(oKart, item);
			setTimeout(function() { detruit(item); }, 150);
		})()`));
		await wait(2500);

		const [{ course }]: any = await sql(`SELECT course FROM mkjoueurs WHERE id = ?`, [players[0].id]);
		const inDb = (await sql(`SELECT id FROM items WHERE course = ? AND data != '' ORDER BY id`, [course])).map((r: any) => r.id);
		expect(inDb).toHaveLength(24);
		expect(await itemIds(pages[0])).toEqual(inDb);
		expect(await itemIds(pages[1])).toEqual(inDb);
		expect(maxInFlight).toBeGreaterThan(1);
		expect(maxInFlight).toBeLessThanOrEqual(4);
		expect(lostAnswers).toBeGreaterThan(0);
	}
	finally {
		for (const context of contexts)
			await context.close();
		await deleteLink(KEY);
		await deletePlayers('race');
	}
});
