import { test, expect, request as apiRequest, APIRequestContext, Page } from '@playwright/test';
import { sql } from './helpers/db';
import {
	cleanupLoungeQueues, createLoungeBots, loungeBotName, loungeBotPattern, serializeLoungeSpec,
	LOUNGE_BOT_PASSWORD, LOUNGE_KEY_MIN
} from './helpers/lounge';

const BASE_URL = process.env.BASE_URL || 'http://127.0.0.1:8080';

// The lineup's chat, from its queue to the results of its mogi.
test.describe.configure({ mode: 'serial' });
serializeLoungeSpec();

const TAG = 'chat';
const BAD_WORD = 'e2eloungebadword';
const TIER: Record<string, number> = {};
let contexts: APIRequestContext[] = [];
let rooms: number[] = [];

test.beforeEach(async () => {
	await cleanupLoungeQueues();
	await sql(`UPDATE mklounge_queues SET status = 'cancelled' WHERE status NOT IN ('cancelled', 'finished')`);
	await sql(`UPDATE mklounge_queue_members SET dropped_at = NOW() WHERE dropped_at IS NULL`);
	for (const tier of await sql(`SELECT id, code FROM mklounge_tiers`))
		TIER[tier.code] = tier.id;
});

test.afterEach(async () => {
	for (const context of contexts) await context.dispose();
	contexts = [];
	if (rooms.length) {
		await sql(`UPDATE mkjoueurs SET course = 0 WHERE course IN (?)`, [rooms]);
		await sql(`DELETE FROM mkspectators WHERE course IN (?)`, [rooms]);
		await sql(`DELETE FROM mariokart WHERE id IN (?)`, [rooms]);
	}
	rooms = [];
	await sql(`DELETE FROM mkbadwords WHERE word = ?`, [BAD_WORD]);
	await cleanupLoungeQueues(loungeBotPattern(TAG));
});

type Player = { id: number, name: string, context: APIRequestContext, post: (endpoint: string, form?: any) => Promise<any>, raw: (endpoint: string, form?: any) => Promise<string> };

async function createPlayers(count: number): Promise<Player[]> {
	const ids = await createLoungeBots(count, TAG);
	return Promise.all(ids.map(async (id, i) => {
		// a machine each: a mute can hold for the address too
		const context = await apiRequest.newContext();
		contexts.push(context);
		const name = loungeBotName(TAG, i + 1);
		await context.post(BASE_URL + '/api/testcode.php', { form: { pseudo: name, code: LOUNGE_BOT_PASSWORD } });
		const raw = async (endpoint: string, form = {}) => (await context.post(BASE_URL + '/api/' + endpoint, { form })).text();
		return { id, name, context, raw, post: async (endpoint, form = {}) => JSON.parse(await raw('lounge/' + endpoint, form)) };
	}));
}

const join = async (player: Player, tier = 'all') => (await player.post('join.php', { tier: String(TIER[tier]) })).queue.id;
const say = (player: Player, queue: number, msg: string) => player.post('chat.php', { queue: String(queue), msg });
const texts = (res: any) => res.chat && res.chat.messages.map((m: any) => m.message);
const read = async (player: Player, queue: number) => texts(await player.post('chat.php', { queue: String(queue) }));

async function readRoom(player: Player, form = {}): Promise<string[][]> {
	const [, messages] = JSON.parse(await player.raw('chat.php', { lastmsg: '0', ...form }));
	return messages.map((m: any) => [m[0], m[1]]);
}

async function openRoom(link: number): Promise<number> {
	const room: any = await sql(`INSERT INTO mariokart (map, time, cup, mode, link) VALUES (-1, UNIX_TIMESTAMP() + 3600, 0, 0, ?)`, [link]);
	rooms.push(room.insertId);
	return room.insertId;
}

const sit = (player: Player, course: number) => sql(`UPDATE mkjoueurs SET course = ? WHERE id = ?`, [course, player.id]);

// The queue's mogi as lounge_launch_match() leaves it, with a room for it.
async function launch(queue: number, players: Player[], key: number) {
	await sql(`UPDATE mklounge_queues SET status = 'launched', launched_at = NOW(), privgame_key = ? WHERE id = ?`, [key, queue]);
	await sql(`REPLACE INTO mkgameoptions (id, rules, public) VALUES (?, '{"lounge":1}', 0)`, [key]);
	const match: any = await sql(`INSERT INTO mklounge_matches (queue, season, tier, privgame_key, mode) VALUES (?, 1, ?, ?, 'FFA')`,
		[queue, TIER.all, key]);
	for (const player of players)
		await sql(`INSERT INTO mklounge_match_players (\`match\`, player) VALUES (?, ?)`, [match.insertId, player.id]);
	const course = await openRoom(key);
	for (const player of players)
		await sit(player, course);
	return { match: match.insertId, course };
}

async function openAs(page: Page, player: Player, path: string, language = '1') {
	const { hostname } = new URL(BASE_URL);
	const { cookies } = await player.context.storageState();
	await page.context().clearCookies();
	await page.context().addCookies([...cookies, { name: 'language', value: language, domain: hostname, path: '/' }]);
	await page.goto(BASE_URL + path);
}

const badge = (page: Page) => page.locator('.lounge-chat-unread');
const lines = (page: Page) => page.locator('.lounge-chat-message .lounge-chat-content');

test('the chat of the other rooms works as before', async () => {
	const [ann, bob] = await createPlayers(2);
	await sql(`INSERT INTO mkbadwords (word, action) VALUES (?, 'block')`, [BAD_WORD]);
	const publicRoom = await openRoom(0);
	await sit(ann, publicRoom);
	await sit(bob, publicRoom);
	expect(+await ann.raw('parler.php', { msg: `<b>"hi"</b> it's me \\ http://example.com/a` })).toBe(1);
	expect(await readRoom(bob)).toEqual([[ann.name, '&lt;b&gt;&quot;hi&quot;&lt;/b&gt; it&#039;s me \\ <a href="http://example.com/a" class="chatLink" target="_blank" rel="noopener noreferrer">http://example.com/a</a>']]);
	expect(+await ann.raw('parler.php', { msg: `so ${BAD_WORD}` })).toBe(-1);
	expect(+await ann.raw('parler.php', { msg: 'a'.repeat(256) })).toBe(-3);
	for (let i = 0; i < 4; i++)
		expect(+await ann.raw('parler.php', { msg: 'm' + i })).toBe(1);
	expect(+await ann.raw('parler.php', { msg: 'one too many' })).toBe(-2);
	const rows = await sql(`SELECT code FROM mkbadmsglog WHERE player = ? AND course = ? ORDER BY id`, [ann.id, publicRoom]);
	expect(rows.map((r: any) => r.code)).toEqual([-1, -3, -2]);

	// a private room has never been filtered
	const privateKey = LOUNGE_KEY_MIN + 80;
	await sql(`REPLACE INTO mkgameoptions (id, rules, public) VALUES (?, '{}', 0)`, [privateKey]);
	const privateRoom = await openRoom(privateKey);
	await sit(ann, privateRoom);
	expect(+await ann.raw('parler.php', { msg: `so ${BAD_WORD}` })).toBe(1);
	await sql(`INSERT INTO mkmuted SET player = ?, end_date = NOW() + INTERVAL 10 MINUTE`, [ann.id]);
	expect(+await ann.raw('parler.php', { msg: 'muted' })).toBe(-4);
});

test('only the lineup reads and writes in its chat, latecomers included and leavers excluded', async () => {
	const [ann, bob, cid, dan] = await createPlayers(4);
	const queue = await join(ann);
	await say(ann, queue, 'anyone?');
	expect(await read(bob, queue)).toBeNull();
	expect((await say(bob, queue, 'let me in')).chat).toBeNull();

	await join(bob);
	expect(await read(bob, queue)).toEqual(['anyone?']);
	await say(bob, queue, 'hello');

	await sql(`UPDATE mklounge_queue_members SET joined_at = joined_at - INTERVAL 1 MINUTE WHERE queue = ?`, [queue]);
	expect((await bob.post('leave.php', { queue: String(queue) })).ok).toBe(true);
	expect(await read(bob, queue)).toBeNull();
	expect((await say(bob, queue, 'bye')).chat).toBeNull();
	expect(await read(ann, queue)).toEqual(['anyone?', 'hello']);

	// another tier is another conversation
	await sql(`UPDATE mklounge_players SET mmr = 100 WHERE player IN (?)`, [[ann.id, cid.id]]);
	const other = await join(cid, 'B');
	expect(other).not.toBe(queue);
	await say(cid, other, 'tier B');
	expect(await read(ann, other)).toBeNull();
	await join(ann, 'B');
	expect(await read(ann, other)).toEqual(['tier B']);
	expect(await read(ann, queue)).toEqual(['anyone?', 'hello']);
	// a queue everybody left takes its chat with it
	await ann.post('leave.php');
	await sql(`UPDATE mklounge_queue_members SET dropped_at = NOW() WHERE dropped_at IS NULL`);
	await sql(`UPDATE mklounge_queues SET status = 'cancelled' WHERE id = ?`, [queue]);
	const next = await join(dan);
	expect(next).not.toBe(queue);
	expect(await read(dan, next)).toEqual([]);
});

test('a poll only carries the messages the page lacks, and none to a page that does not ask', async () => {
	const [ann, bob] = await createPlayers(2);
	const queue = await join(ann);
	await join(bob);
	await say(ann, queue, 'one');
	expect(await bob.post('poll.php')).not.toHaveProperty('chat');
	const first = await bob.post('poll.php', { chat: '0', lastmsg: '0' });
	expect(texts(first)).toEqual(['one']);
	const last = String(first.chat.messages[0].id);
	expect(texts(await bob.post('poll.php', { chat: String(queue), lastmsg: last }))).toEqual([]);
	// the id was read in another lineup's chat
	expect(texts(await bob.post('poll.php', { chat: '1', lastmsg: last }))).toEqual(['one']);
});

test('ignores, mutes, bans, the word filter, the length and the rate limits apply in the queue', async () => {
	const [ann, bob, cid] = await createPlayers(3);
	await sql(`INSERT INTO mkbadwords (word, action) VALUES (?, 'block')`, [BAD_WORD]);
	const queue = await join(ann);
	await join(bob);
	await join(cid);
	expect((await say(ann, queue, `so ${BAD_WORD}`)).sent).toBe(-1);
	expect((await say(ann, queue, 'a'.repeat(256))).sent).toBe(-3);
	expect(await sql(`SELECT code FROM mkbadmsglog WHERE player = ? AND course = ? ORDER BY id`, [ann.id, -queue])).toEqual([{ code: -1 }, { code: -3 }]);
	for (let i = 0; i < 5; i++)
		expect((await say(ann, queue, 'm' + i)).sent).toBe(1);
	expect((await say(ann, queue, 'one too many')).sent).toBe(-2);

	await bob.raw('ignore.php', { member: String(ann.id) });
	expect(await read(bob, queue)).toEqual([]);
	expect((await read(cid, queue)).length).toBe(5);
	const { players } = await bob.post('chat.php', { queue: String(queue), players: '1' });
	expect(players).toEqual([{ id: ann.id, name: ann.name, ignored: true }, { id: cid.id, name: cid.name, ignored: false }]);

	await sql(`INSERT INTO mkmuted SET player = ?, end_date = NOW() + INTERVAL 10 MINUTE`, [bob.id]);
	expect((await say(bob, queue, 'muted')).sent).toBe(-4);
	expect(await read(cid, queue)).not.toContain('muted');
	await sql(`UPDATE mkmuted SET end_date = NOW() - INTERVAL 1 MINUTE WHERE player = ?`, [bob.id]);
	expect((await say(bob, queue, 'back')).sent).toBe(1);

	await sql(`UPDATE mkjoueurs SET banned = 1 WHERE id = ?`, [ann.id]);
	expect(await read(cid, queue)).toEqual(['back']);
	expect(await say(ann, queue, 'banned')).not.toHaveProperty('sent');
});

test('the conversation goes on in the room, then on the results until half an hour after the end', async () => {
	const [ann, bob, cid, eve] = await createPlayers(4);
	const queue = await join(ann);
	await join(bob);
	await join(cid);
	await say(ann, queue, 'FFA?');
	await say(bob, queue, '2v2!');
	await sql(`UPDATE mkchat SET date = date - INTERVAL 1 MINUTE WHERE course = ?`, [-queue]);
	const key = LOUNGE_KEY_MIN + 81;
	const { match, course } = await launch(queue, [ann, bob, cid], key);

	const said = [[ann.name, 'FFA?'], [bob.name, '2v2!']];
	expect(await readRoom(cid)).toEqual(said);
	expect(await readRoom(cid)).toEqual(said);
	expect(+await cid.raw('parler.php', { msg: 'good luck' })).toBe(1);
	expect(await readRoom(ann)).toEqual([...said, [cid.name, 'good luck']]);
	await bob.raw('ignore.php', { member: String(ann.id) });
	expect(await readRoom(bob)).toEqual([[bob.name, '2v2!'], [cid.name, 'good luck']]);

	// whoever watches the mogi was not in its queue
	await sql(`UPDATE mkchat SET date = NOW() + INTERVAL 2 SECOND WHERE course = ? AND message = 'good luck'`, [-queue]);
	const seat: any = await sql(`INSERT INTO mkspectators (course, player, state) VALUES (?, ?, 'joined')`, [course, eve.id]);
	expect(await readRoom(eve, { spectator: String(seat.insertId) })).toEqual([[cid.name, 'good luck']]);

	const form = { key: String(key) };
	await sql(`UPDATE mklounge_queue_members SET dropped_at = NOW() WHERE queue = ?`, [queue]);
	await sql(`UPDATE mklounge_queues SET status = 'finished' WHERE id = ?`, [queue]);
	await sql(`UPDATE mklounge_matches SET ended_at = NOW() WHERE id = ?`, [match]);
	expect(texts(await ann.post('chat.php', { ...form, msg: 'gg' }))).toEqual(['FFA?', '2v2!', 'good luck', 'gg']);
	expect(texts(await bob.post('chat.php', form))).toEqual(['2v2!', 'good luck']);
	expect((await eve.post('chat.php', { ...form, msg: 'hi' })).chat).toBeNull();
	await sql(`UPDATE mklounge_matches SET ended_at = NOW() - INTERVAL 31 MINUTE WHERE id = ?`, [match]);
	expect((await ann.post('chat.php', { ...form, msg: 'still there?' })).chat).toBeNull();
});

test('the staff read the lineup\'s chat in the chat logs, around a blocked message too', async () => {
	const [ann, bob] = await createPlayers(2);
	await sql(`INSERT INTO mkbadwords (word, action) VALUES (?, 'block')`, [BAD_WORD]);
	const queue = await join(ann);
	await join(bob);
	await say(ann, queue, 'first of the queue');
	await say(bob, queue, `so ${BAD_WORD}`);
	await say(bob, queue, 'second of the queue');

	const staff = await apiRequest.newContext();
	contexts.push(staff);
	await staff.post(BASE_URL + '/api/testcode.php', { form: { pseudo: 'Wargor', code: LOUNGE_BOT_PASSWORD } });
	const [log]: any = await sql(`SELECT id FROM mkbadmsglog WHERE player = ?`, [bob.id]);
	// the page finds a player by their profile, which the lounge test players lack
	await sql(`INSERT INTO mkprofiles (id, identifiant, identifiant2, identifiant3, identifiant4, avatar, nick_color, nbmessages, email, country, description)
		VALUES (?, 1, 0, 0, 0, '', '', 0, '', 0, '')`, [ann.id]);
	for (const query of ['all', 'pseudo=' + ann.name, 'blacklist=' + log.id]) {
		const html = await (await staff.get(BASE_URL + '/chat-logs.php?' + query)).text();
		expect(html, query).toContain('first of the queue');
		expect(html.indexOf('second of the queue'), query).toBeGreaterThan(html.indexOf('first of the queue'));
		if (query.startsWith('blacklist')) expect(html).toContain(BAD_WORD);
	}
});

test('the chat is folded under the queue, counts what is unread and remembers being opened', async ({ page }) => {
	const [ann, bob] = await createPlayers(2);
	const queue = await join(ann);
	await join(bob);
	await openAs(page, ann, '/lounge.php');
	const toggle = page.locator('.lounge-chat-toggle');
	await expect(toggle).toBeVisible();
	await expect(page.locator('.lounge-chat-body')).toBeHidden();
	await expect(badge(page)).toBeHidden();

	await say(bob, queue, '<img src=x onerror=alert(1)>');
	await say(bob, queue, 'hello');
	await expect(badge(page)).toHaveText('2');
	// away and back: still unread, whatever page was read meanwhile
	await page.goto(BASE_URL + '/index.php');
	await say(bob, queue, 'you there?');
	await page.goto(BASE_URL + '/lounge.php');
	await expect(badge(page)).toHaveText('3');

	await toggle.click();
	await expect(badge(page)).toBeHidden();
	await expect(lines(page)).toHaveText(['<img src=x onerror=alert(1)>', 'hello', 'you there?']);
	// the queue is redrawn at every poll, the message being typed is not
	const input = page.locator('.lounge-chat-input');
	await input.fill('yes');
	await page.waitForResponse(/lounge\/poll\.php/);
	await page.waitForResponse(/lounge\/poll\.php/);
	await expect(input).toHaveValue('yes');
	await expect(input).toBeFocused();
	await input.press('Enter');
	await expect(lines(page)).toHaveText(['<img src=x onerror=alert(1)>', 'hello', 'you there?', 'yes']);
	await page.waitForResponse(/lounge\/poll\.php/);
	await expect(lines(page)).toHaveCount(4);

	await page.reload();
	await expect(page.locator('.lounge-chat-body')).toBeVisible();
	await expect(lines(page)).toHaveCount(4);

	await page.locator('.lounge-chat-ignore').click();
	await page.getByLabel(bob.name).check();
	await expect(lines(page)).toHaveText(['yes']);
	await page.getByLabel(bob.name).uncheck();
	await expect(lines(page)).toHaveCount(4);
	await lines(page).first().click();
	await expect(page.getByLabel(bob.name)).toBeHidden();

	await toggle.click();
	await page.reload();
	await expect(toggle).toBeVisible();
	await expect(page.locator('.lounge-chat-body')).toBeHidden();
	await expect(badge(page)).toBeHidden();
	await sql(`UPDATE mklounge_queue_members SET dropped_at = NOW() WHERE queue = ? AND player = ?`, [queue, ann.id]);
	await expect(toggle).toBeHidden();
});

test('on a phone, in French, the chat fits and the end of the queue scrolls clear of it', async ({ page }) => {
	await page.setViewportSize({ width: 375, height: 667 });
	const [ann, bob] = await createPlayers(2);
	const queue = await join(ann);
	await join(bob);
	await say(bob, queue, 'x'.repeat(200));
	await openAs(page, ann, '/lounge.php', '0');
	await page.locator('.lounge-chat-toggle').click();
	await expect(page.locator('.lounge-chat-send')).toHaveText('Envoyer');
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
	await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
	const last = await page.locator('.lounge-browse').boundingBox();
	const chat = await page.locator('.lounge-chat-toggle').boundingBox();
	expect(last!.y + last!.height).toBeLessThanOrEqual(chat!.y);
});

test('the results page carries on the conversation until it closes', async ({ page }) => {
	const [ann, bob] = await createPlayers(2);
	const queue = await join(ann);
	await join(bob);
	await say(bob, queue, 'gl');
	const key = LOUNGE_KEY_MIN + 82;
	const { match } = await launch(queue, [ann, bob], key);
	await sql(`UPDATE mklounge_queues SET status = 'finished' WHERE id = ?`, [queue]);
	await sql(`UPDATE mklounge_matches SET ended_at = NOW() WHERE id = ?`, [match]);
	// read in the room of another mogi, then in this one's
	const [{ id: last }]: any = await sql(`SELECT MAX(id) AS id FROM mkchat WHERE course = ?`, [-queue]);
	const readRoomUntil = (roomKey: number) => page.evaluate(([k, id]) =>
		localStorage.setItem('lounge.chat.roomSeen', JSON.stringify({ key: k, lastMsg: id })), [roomKey, last]);
	await openAs(page, ann, '/lounge.php?key=' + key);
	await readRoomUntil(key + 1);
	await page.reload();
	await expect(badge(page)).toHaveText('1');
	await readRoomUntil(key);
	await page.reload();
	await expect(page.locator('.lounge-chat-toggle')).toBeVisible();
	await expect(badge(page)).toBeHidden();
	await expect(page.locator('#lounge-results')).toBeVisible();
	await page.locator('.lounge-chat-toggle').click();
	await expect(lines(page)).toHaveText(['gl']);
	await bob.post('chat.php', { key: String(key), msg: 'gg' });
	await expect(lines(page)).toHaveText(['gl', 'gg'], { timeout: 10_000 });
	await page.locator('.lounge-chat-input').fill('wp');
	await page.locator('.lounge-chat-send').click();
	await expect(lines(page)).toHaveText(['gl', 'gg', 'wp']);
	await sql(`UPDATE mklounge_matches SET ended_at = NOW() - INTERVAL 31 MINUTE WHERE id = ?`, [match]);
	await expect(page.locator('.lounge-chat-notice')).toHaveText('This chat is now closed.', { timeout: 10_000 });
	await expect(page.locator('.lounge-chat-input')).toBeDisabled();
	await page.reload();
	await expect(page.locator('#lounge-results')).toBeVisible();
	await expect(page.locator('.lounge-chat-toggle')).toBeHidden();
});
