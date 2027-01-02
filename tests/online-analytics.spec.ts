import { test, expect, Browser } from '@playwright/test';
import { sql } from './helpers/db';
import { loginAs } from './helpers/challenges';
import { createLoungeBots, loungeBotName, serializeLoungeSpec, LOUNGE_BOT_PASSWORD } from './helpers/lounge';

const BASE_URL = process.env.BASE_URL || 'http://127.0.0.1:8080';
// tracks no other test searches on, so these rooms only ever hold this spec's players
const SEARCH_TRACK = '990777';
const RACE_TRACK = '990778';

test.describe.configure({ mode: 'serial' });
// its players are lounge bots, which a lounge spec's cleanup deletes
serializeLoungeSpec();

async function events(players: number[]) {
	const rows: any[] = await sql(`SELECT event, player, data FROM mkanalytics WHERE player IN (?) ORDER BY id`, [players]);
	return rows.map(r => ({ event: r.event, player: r.player, data: typeof r.data === "string" ? JSON.parse(r.data) : r.data }));
}

async function playerContext(browser: Browser, name: string) {
	const context = await browser.newContext({ baseURL: BASE_URL });
	await loginAs(context.request, name, LOUNGE_BOT_PASSWORD);
	return context;
}

async function cleanup(players: number[]) {
	await sql(`DELETE FROM mkanalytics WHERE player IN (?)`, [players]);
	const rooms: any[] = await sql(`SELECT id FROM mariokart WHERE cup IN (?, ?)`, [SEARCH_TRACK, RACE_TRACK]);
	if (rooms.length) {
		const roomIds = rooms.map(r => r.id);
		await sql(`DELETE FROM mkplayers WHERE course IN (?)`, [roomIds]);
		await sql(`DELETE FROM mariokart WHERE id IN (?)`, [roomIds]);
	}
	await sql(`UPDATE mkjoueurs SET course = 0, choice_map = 0 WHERE id IN (?)`, [players]);
}

// Worldwide search: one event when a player starts waiting, whatever the number of polls, and one
// when matchmaking seats them, with how long it took. A start without its found is a player who
// gave up.
test('a search for a worldwide room is tracked from its start until a room is found', async ({ browser }) => {
	const players = await createLoungeBots(2, 'usage-search');
	await cleanup(players);
	const first = await playerContext(browser, loungeBotName('usage-search', 1));
	const second = await playerContext(browser, loungeBotName('usage-search', 2));
	try {
		const search = (context: typeof first) =>
			context.request.post('/api/getCourse.php', { form: { i: SEARCH_TRACK } }).then(r => r.json());
		const params = { cup: Number(SEARCH_TRACK), mode: 0, link: 0 };

		expect((await search(first)).found).toBe(false);
		expect((await search(first)).found).toBe(false);
		expect(await events(players)).toEqual([{ event: 'online_search_started', player: players[0], data: params }]);

		expect((await search(second)).found).toBe(true);
		expect((await search(first)).found).toBe(true);
		const [room]: any = await sql(`SELECT id FROM mariokart WHERE cup = ?`, [SEARCH_TRACK]);
		const tracked = await events(players);
		expect(tracked.map(e => [e.event, e.player])).toEqual([
			['online_search_started', players[0]],
			['online_search_started', players[1]],
			['online_search_found', players[1]],
			['online_search_found', players[0]],
		]);
		expect(tracked[3].data).toMatchObject({ ...params, polls: 3, course: room.id, spectator: 0 });
		expect(tracked[3].data.wait_ms).toBeGreaterThanOrEqual(0);
		expect(tracked[2].data).toMatchObject({ polls: 1, course: room.id });

		const [identified]: any = await sql(`SELECT COUNT(*) AS n FROM mkanalytics WHERE player IN (?) AND identifiant IS NOT NULL`, [players]);
		expect(identified.n).toBe(4);
	}
	finally {
		await first.close();
		await second.close();
		await cleanup(players);
	}
});

// A player matched into a race already running waits for the next one as a spectator: the search
// still ends in that room.
test('a search that joins a race already running is tracked with its room', async ({ browser }) => {
	const players = await createLoungeBots(2, 'usage-running');
	await cleanup(players);
	const context = await playerContext(browser, loungeBotName('usage-running', 1));
	try {
		const now = Math.floor(Date.now() / 1000);
		const room: any = await sql(`INSERT INTO mariokart (map, time, cup, mode, link) VALUES (0, ?, ?, 0, 0)`, [now, SEARCH_TRACK]);
		await sql(`UPDATE mkjoueurs SET course = ? WHERE id = ?`, [room.insertId, players[1]]);
		await sql(`INSERT INTO mkplayers (id, course, connecte, team, finaltime, finalts) VALUES (?, ?, ?, -1, 0, 0)
		           ON DUPLICATE KEY UPDATE course = VALUES(course), connecte = VALUES(connecte)`,
			[players[1], room.insertId, Math.floor(now * 1000 / 67) + 100]);

		const res = await context.request.post('/api/getCourse.php', { form: { i: SEARCH_TRACK } }).then(r => r.json());
		expect(res).toMatchObject({ found: true, spectator: expect.any(Number) });
		const found = (await events([players[0]])).find(e => e.event === 'online_search_found');
		expect(found?.data).toMatchObject({ course: room.insertId, spectator: 1 });
	}
	finally {
		await context.close();
		await sql(`DELETE FROM mkspectators WHERE player IN (?)`, [players]);
		await cleanup(players);
	}
});

// The per-player history of online races: one event per player who raced, once per race whoever's
// request starts it.
test('every race started online is tracked for each player who raced in it', async ({ browser }) => {
	const players = await createLoungeBots(2, 'usage-race');
	await cleanup(players);
	const context = await playerContext(browser, loungeBotName('usage-race', 1));
	try {
		const room: any = await sql(
			`INSERT INTO mariokart (map, time, cup, mode, link) VALUES (-1, ?, ?, 0, 0)`,
			[Math.floor(Date.now() / 1000) + 3600, RACE_TRACK]);
		await sql(`UPDATE mkjoueurs SET course = ?, choice_map = 3, choice_rand = 0 WHERE id IN (?)`, [room.insertId, players]);

		// a start called off for want of players is no race
		await sql(`UPDATE mkjoueurs SET course = ?, choice_map = 3, choice_rand = 0 WHERE id = ?`, [room.insertId, players[0]]);
		await sql(`UPDATE mkjoueurs SET course = 0 WHERE id = ?`, [players[1]]);
		await context.request.post('/api/getMap.php', { form: { i: RACE_TRACK } });
		expect(await events(players)).toEqual([]);

		await sql(`UPDATE mariokart SET map = -1, time = ? WHERE id = ?`, [Math.floor(Date.now() / 1000) + 3600, room.insertId]);
		await sql(`UPDATE mkjoueurs SET course = ?, choice_map = 3, choice_rand = 0 WHERE id IN (?)`, [room.insertId, players]);
		await context.request.post('/api/getMap.php', { form: { i: RACE_TRACK } });
		await context.request.post('/api/getMap.php', { form: { i: RACE_TRACK } });

		const tracked = await events(players);
		expect(tracked.map(e => [e.event, e.player]).sort()).toEqual(
			players.map(p => ['online_race_played', p]).sort());
		for (const e of tracked)
			expect(e.data).toMatchObject({ course: room.insertId, cup: Number(RACE_TRACK), mode: 0, link: 0, players: 2 });
		expect(tracked[0].data.race_time).toBe(tracked[1].data.race_time);
	}
	finally {
		await context.close();
		await cleanup(players);
	}
});
