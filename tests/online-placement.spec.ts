import { test, expect, APIRequestContext } from '@playwright/test';
import { sql } from './helpers/db';
import { loginAs } from './helpers/challenges';
import { createLoungeBots, loungeBotName, serializeLoungeSpec, LOUNGE_BOT_PASSWORD, LOUNGE_KEY_MIN } from './helpers/lounge';

const BASE_URL = process.env.BASE_URL || 'http://127.0.0.1:8080';
// tracks no other test searches on, so these rooms only ever hold this spec's players
const SEARCH_TRACK = 990781;
const PREVIOUS_TRACK = 990782;

test.describe.configure({ mode: 'default' });
// its players are lounge bots, which a lounge spec's cleanup deletes
serializeLoungeSpec();

const createdRooms: number[] = [];
let request: APIRequestContext;

test.beforeEach(async ({ playwright }) => {
	request = await playwright.request.newContext({ baseURL: BASE_URL });
});
test.afterEach(async () => {
	await request.dispose();
	const rooms: any[] = await sql(`SELECT id FROM mariokart WHERE cup IN (?)`, [[SEARCH_TRACK, PREVIOUS_TRACK]]);
	const ids = [0, ...createdRooms, ...rooms.map(r => r.id)];
	await sql(`DELETE FROM mkplayers WHERE course IN (?) AND course != 0`, [ids]);
	await sql(`DELETE FROM mkgamecpu WHERE course IN (?) AND course != 0`, [ids]);
	await sql(`DELETE FROM mariokart WHERE id IN (?)`, [ids]);
	createdRooms.length = 0;
});

async function createPlayers(tag: string, count: number) {
	const players = await createLoungeBots(count, tag);
	await loginAs(request, loungeBotName(tag, 1), LOUNGE_BOT_PASSWORD);
	return players;
}
// a room whose players are picking their next track
async function createRoom({ cup = 0, link = 0 }): Promise<number> {
	const { insertId }: any = await sql(
		`INSERT INTO mariokart (map, time, cup, mode, link) VALUES (-1, UNIX_TIMESTAMP() + 600, ?, 0, ?)`, [cup, link]);
	createdRooms.push(insertId);
	return insertId;
}
async function createLink(key: number, rules: any) {
	await sql(`INSERT IGNORE INTO mkprivgame SET id = ?, player = 0`, [key]);
	await sql(`INSERT INTO mkgameoptions (id, rules, public) VALUES (?, ?, 0)`, [key, JSON.stringify(rules)]);
}
const seat = (player: number, course: number) =>
	sql(`UPDATE mkjoueurs SET course = ? WHERE id = ?`, [course, player]);
const createKart = (player: number, course: number, place: number, controller = 0) =>
	sql(`INSERT INTO mkplayers (id, course, controller, place, finaltime, finalts) VALUES (?, ?, ?, ?, 0, 0)
	     ON DUPLICATE KEY UPDATE course = VALUES(course), controller = VALUES(controller), place = VALUES(place)`,
		[player, course, controller, place]);
async function kart(player: number) {
	const [row]: any = await sql(`SELECT course, place FROM mkplayers WHERE id = ?`, [player]);
	return row;
}
const joinRoom = (form: any) => request.post('/api/getCourse.php', { form }).then(r => r.json());

// everyone in the room picks a track, which starts the race: player id => place on the grid
async function startRace(course: number, form: any): Promise<Record<number, number>> {
	await sql(`UPDATE mkjoueurs SET choice_map = 3, choice_rand = 0 WHERE course = ?`, [course]);
	await request.post('/api/getMap.php', { form });
	const rows: any[] = await sql(`SELECT id, place FROM mkplayers WHERE course = ?`, [course]);
	return Object.fromEntries(rows.map(r => [r.id, r.place]));
}

const link = LOUNGE_KEY_MIN + 881;
const rooms = [
	{ name: 'a worldwide room', tag: 'place-public', cup: SEARCH_TRACK, form: { i: String(SEARCH_TRACK) } },
	{ name: 'a private room', tag: 'place-private', link, form: { key: String(link) } },
];
for (const { name, tag, form, ...room } of rooms) {
	const stage = async () => {
		const [player, second, third] = await createPlayers(tag, 3);
		if (room.link) {
			await sql(`DELETE FROM mkgameoptions WHERE id = ?`, [room.link]);
			await createLink(room.link, { friendly: 1, minPlayers: 2, maxPlayers: 4 });
		}
		const course = await createRoom(room);
		await seat(second, course);
		await seat(third, course);
		return { player, second, third, course };
	};

	test(`${name}: a place earned in another room is not carried over`, async () => {
		const { player, second, third, course } = await stage();
		await createKart(second, course, 2);
		await createKart(third, course, 3);
		await createKart(player, await createRoom({ cup: PREVIOUS_TRACK }), 1);

		expect((await joinRoom(form)).found).toBe(true);
		expect(await kart(player)).toEqual({ course, place: 0 });
		expect(await startRace(course, form)).toEqual({ [second]: 1, [third]: 2, [player]: 3 });
	});

	// a player who drops out loses their seat, but their kart waits for them in the room
	for (const seated of [true, false]) {
		test(`${name}: coming back ${seated ? 'with' : 'without'} a seat keeps the place`, async () => {
			const { player, second, third, course } = await stage();
			await createKart(player, course, 2);
			await createKart(second, course, 1);
			await createKart(third, course, 3);
			await seat(player, seated ? course : 0);

			expect((await joinRoom(form)).found).toBe(true);
			expect((await joinRoom(form)).found).toBe(true);
			expect(await kart(player)).toEqual({ course, place: 2 });
			expect(await startRace(course, form)).toEqual({ [second]: 1, [player]: 2, [third]: 3 });
		});
	}
}

test('a player who opens a new room does not bring their place along', async () => {
	const [player] = await createPlayers('place-new', 1);
	const previous = await createRoom({ cup: PREVIOUS_TRACK });
	await createKart(player, previous, 1);

	expect((await joinRoom({ i: String(SEARCH_TRACK) })).found).toBe(false);
	const { course, place } = await kart(player);
	expect(course).not.toBe(previous);
	expect(place).toBe(0);
});

test('CPUs keep their places when a player arrives from another room', async () => {
	const [player, second] = await createPlayers('place-cpu', 2);
	const key = LOUNGE_KEY_MIN + 882;
	const form = { key: String(key) };
	await createLink(key, { friendly: 1, minPlayers: 2, maxPlayers: 4, cpu: 1, cpuCount: 4 });
	const course = await createRoom({ link: key });
	await seat(player, course);
	await seat(second, course);
	const cpus = Object.keys(await startRace(course, form)).map(Number).filter(id => ![player, second].includes(id));
	expect(cpus).toHaveLength(2);

	await sql(`UPDATE mariokart SET map = -1, time = UNIX_TIMESTAMP() + 600 WHERE id = ?`, [course]);
	await createKart(cpus[0], course, 2, second);
	await createKart(cpus[1], course, 1, second);
	await createKart(second, course, 3);
	await sql(`UPDATE mkplayers SET connecte = 0 WHERE course = ?`, [course]);
	await createKart(player, await createRoom({ cup: PREVIOUS_TRACK }), 1);
	await seat(player, 0);

	expect((await joinRoom(form)).found).toBe(true);
	expect(await startRace(course, form)).toEqual({ [cpus[1]]: 1, [cpus[0]]: 2, [second]: 3, [player]: 4 });
});

test('a ranked member takes their kart back from their substitute with its place', async () => {
	const [player, second, third] = await createPlayers('place-ranked', 3);
	const key = LOUNGE_KEY_MIN + 883;
	const form = { key: String(key) };
	await createLink(key, { friendly: 1, localScore: 1, minPlayers: 2, maxPlayers: 3, cpu: 1, cpuLevel: -1, lounge: 1 });
	const [tier]: any = await sql(`SELECT id FROM mklounge_tiers WHERE code = 'all'`);
	const queue: any = await sql(
		`INSERT INTO mklounge_queues (season, tier, status, privgame_key, launched_at) VALUES (1, ?, 'launched', ?, NOW())`,
		[tier.id, key]);
	const match: any = await sql(
		`INSERT INTO mklounge_matches (queue, season, tier, privgame_key, mode) VALUES (?, 1, ?, ?, 'FFA')`,
		[queue.insertId, tier.id, key]);
	for (const member of [player, second, third])
		await sql(`INSERT INTO mklounge_match_players (\`match\`, player) VALUES (?, ?)`, [match.insertId, member]);
	const course = await createRoom({ link: key });
	await seat(second, course);
	await seat(third, course);
	await createKart(player, course, 2, second);
	await createKart(second, course, 1);
	await createKart(third, course, 3);

	expect((await joinRoom(form)).found).toBe(true);
	expect(await kart(player)).toEqual({ course, place: 2 });
	expect(await startRace(course, form)).toEqual({ [second]: 1, [player]: 2, [third]: 3 });
	const [{ controller }]: any = await sql(`SELECT controller FROM mkplayers WHERE id = ?`, [player]);
	expect(controller).toBe(0);
});
