import { test, expect, Browser } from '@playwright/test';
import { sql } from './helpers/db';
import { loginAs } from './helpers/challenges';
import { createLoungeBots, loungeBotName, LOUNGE_BOT_PASSWORD } from './helpers/lounge';

const BASE_URL = process.env.BASE_URL || 'http://127.0.0.1:8080';
// tracks no other test searches on, so these rooms only ever hold this spec's players
const SEARCH_TRACK = '990777';
const RACE_TRACK = '990778';

test.describe.configure({ mode: 'serial' });

async function playerContext(browser: Browser, name: string) {
	const context = await browser.newContext({ baseURL: BASE_URL });
	await loginAs(context.request, name, LOUNGE_BOT_PASSWORD);
	return context;
}

async function cleanup(players: number[]) {
	await sql(`DELETE FROM mkonlinesearches WHERE player IN (?)`, [players]);
	const rooms: any[] = await sql(`SELECT id FROM mariokart WHERE cup IN (?, ?)`, [SEARCH_TRACK, RACE_TRACK]);
	if (rooms.length) {
		const roomIds = rooms.map(r => r.id);
		await sql(`DELETE rp FROM mkonlineraceplayers rp INNER JOIN mkonlineraces r ON r.id = rp.race WHERE r.course IN (?)`, [roomIds]);
		await sql(`DELETE FROM mkonlineraces WHERE course IN (?)`, [roomIds]);
		await sql(`DELETE FROM mkplayers WHERE course IN (?)`, [roomIds]);
		await sql(`DELETE FROM mariokart WHERE id IN (?)`, [roomIds]);
	}
	await sql(`UPDATE mkjoueurs SET course = 0, choice_map = 0 WHERE id IN (?)`, [players]);
}

// Worldwide search: every poll of one wait lands on the same row, and the row is closed with the
// room once matchmaking seats the player.
test('a search for a worldwide room is logged from the first poll until a room is found', async ({ browser }) => {
	const players = await createLoungeBots(2, 'usage-search');
	await cleanup(players);
	const first = await playerContext(browser, loungeBotName('usage-search', 1));
	const second = await playerContext(browser, loungeBotName('usage-search', 2));
	try {
		const search = (context: typeof first) =>
			context.request.post('/api/getCourse.php', { form: { i: SEARCH_TRACK } }).then(r => r.json());

		expect((await search(first)).found).toBe(false);
		expect((await search(first)).found).toBe(false);
		let rows: any[] = await sql(`SELECT player, polls, found_at, link, cup FROM mkonlinesearches WHERE player IN (?)`, [players]);
		expect(rows).toEqual([{ player: players[0], polls: 2, found_at: null, link: 0, cup: Number(SEARCH_TRACK) }]);

		expect((await search(second)).found).toBe(true);
		expect((await search(first)).found).toBe(true);
		rows = await sql(`SELECT player, course, spectator, found_at IS NOT NULL AS found FROM mkonlinesearches WHERE player IN (?) ORDER BY id`, [players]);
		expect(rows).toHaveLength(2);
		const [room]: any = await sql(`SELECT id FROM mariokart WHERE cup = ?`, [SEARCH_TRACK]);
		expect(rows).toEqual([
			{ player: players[0], course: room.id, spectator: 0, found: 1 },
			{ player: players[1], course: room.id, spectator: 0, found: 1 },
		]);
	}
	finally {
		await first.close();
		await second.close();
		await cleanup(players);
	}
});

// The race log is the per-player history of online races: one row per race started, whoever's
// request starts it, and one row per player who raced in it.
test('every race started online is logged with the players who raced in it', async ({ browser }) => {
	const players = await createLoungeBots(2, 'usage-race');
	await cleanup(players);
	const context = await playerContext(browser, loungeBotName('usage-race', 1));
	try {
		const room: any = await sql(
			`INSERT INTO mariokart (map, time, cup, mode, link) VALUES (-1, ?, ?, 0, 0)`,
			[Math.floor(Date.now() / 1000) + 3600, RACE_TRACK]);
		await sql(`UPDATE mkjoueurs SET course = ?, choice_map = 3, choice_rand = 0 WHERE id IN (?)`, [room.insertId, players]);

		await context.request.post('/api/getMap.php', { form: { i: RACE_TRACK } });
		await context.request.post('/api/getMap.php', { form: { i: RACE_TRACK } });

		const races: any[] = await sql(`SELECT id, cup, mode, link, players FROM mkonlineraces WHERE course = ?`, [room.insertId]);
		expect(races).toEqual([{ id: races[0]?.id, cup: Number(RACE_TRACK), mode: 0, link: 0, players: 2 }]);
		const racers: any[] = await sql(`SELECT player FROM mkonlineraceplayers WHERE race = ? ORDER BY player`, [races[0].id]);
		expect(racers.map(r => r.player)).toEqual([...players].sort((a, b) => a - b));
	}
	finally {
		await context.close();
		await cleanup(players);
	}
});
