import { test, expect, Page } from '@playwright/test';
import { sql } from './helpers/db';
import { LOUNGE_KEY_MIN, createLoungeBots, serializeLoungeSpec, loungeBotName, LOUNGE_BOT_PASSWORD } from './helpers/lounge';

// A strike is told to the player who got it: a site notification as soon as it is given, then a
// message in the lounge until they dismiss it. The strikes come from the real tick, on a mogi
// staged past its join window with some of its lineup missing.
test.describe.configure({ mode: 'serial' });
serializeLoungeSpec();

const SETTINGS = ['strikes_before_ban', 'strike_expiry_days'];

test.beforeEach(async () => {
	await sql(`DELETE FROM mklounge_settings WHERE name IN (?)`, [SETTINGS]);
});

test.afterEach(async () => {
	await sql(`DELETE FROM mklounge_settings WHERE name IN (?)`, [SETTINGS]);
});

async function setSetting(name: string, value: number) {
	await sql(`INSERT INTO mklounge_settings (name, value) VALUES (?, ?) ON DUPLICATE KEY UPDATE value = ?`, [name, value, value]);
}

async function loginAs(page: Page, pseudo: string, english = true) {
	const res = await page.request.post('/api/testcode.php', { form: { pseudo, code: LOUNGE_BOT_PASSWORD } });
	expect(Number(await res.text())).toBeGreaterThan(0);
	for (const header of res.headersArray().filter(h => h.name.toLowerCase() === 'set-cookie')) {
		const [name, value] = header.value.split(';')[0].split('=');
		await page.context().addCookies([{ name, value, domain: '127.0.0.1', path: '/' }]);
	}
	await page.context().addCookies([{ name: 'language', value: english ? '1' : '0', domain: '127.0.0.1', path: '/' }]);
}

// A launched mogi past its join window with only `joined` of its `bots` in the room: one
// absentee short of the lineup costs them a no-show strike, more than that voids it for 2 each.
async function stageMissedMogi(tag: string, key: number, bots: number, joined: number) {
	const [tier]: any = await sql(`SELECT id FROM mklounge_tiers WHERE code='all'`);
	const players = await createLoungeBots(bots, tag);
	await sql(`DELETE FROM mknotifs WHERE user IN (?)`, [players]);
	const q: any = await sql(
		`INSERT INTO mklounge_queues (season, tier, status, privgame_key, launched_at)
		 VALUES (1, ?, 'launching', ?, NOW() - INTERVAL 10 MINUTE)`, [tier.id, key]);
	await sql(`INSERT INTO mklounge_matches (queue, season, tier, privgame_key, mode) VALUES (?, 1, ?, ?, 'FFA')`,
		[q.insertId, tier.id, key]);
	const [m]: any = await sql(`SELECT id FROM mklounge_matches WHERE privgame_key = ?`, [key]);
	for (const player of players) {
		await sql(`INSERT INTO mklounge_queue_members (queue, player) VALUES (?, ?)`, [q.insertId, player]);
		await sql(`INSERT INTO mklounge_match_players (\`match\`, player) VALUES (?, ?)`, [m.id, player]);
	}
	await sql(`INSERT INTO mkgameoptions (id, rules, public) VALUES (?, ?, 0)`,
		[key, JSON.stringify({ minPlayers: bots, maxPlayers: bots, raceLimit: 12, lounge: 1 })]);
	const room: any = await sql(`INSERT INTO mariokart (map, time, cup, mode, link) VALUES (-1, ?, 0, 0, ?)`,
		[Math.floor(Date.now() / 1000), key]);
	for (const player of players.slice(0, joined))
		await sql(`INSERT INTO mkplayers (id, course, team, finaltime, finalts) VALUES (?, ?, -1, 0, 0)`,
			[player, room.insertId]);
	await sql(`UPDATE mklounge_queues SET status = 'launched' WHERE privgame_key = ?`, [key]);
	return players;
}

async function tiers(page: Page) {
	const res = await page.request.post('/api/lounge/tiers.php');
	const body = await res.json();
	expect(body.error).toBeUndefined();
	return body;
}

async function strikeNotifs(player: number) {
	const [row]: any = await sql(`SELECT COUNT(*) AS n FROM mknotifs WHERE user = ? AND type = 'lounge_strike'`, [player]);
	return Number(row.n);
}

async function notifTexts(page: Page) {
	await page.goto('/forum.php');
	return page.locator('#notifs-list .notif-value').allInnerTexts();
}

// read off the database's clock, which is the one the expiry is computed on
async function expiryOf(player: number) {
	const [row]: any = await sql(
		`SELECT DATE_FORMAT(MIN(created_at) + INTERVAL 30 DAY, '%Y-%m-%d') AS day FROM mklounge_strikes WHERE player = ?`, [player]);
	return row.day;
}

test('a strike makes one notification and one lounge message, gone once dismissed', async ({ page }) => {
	const players = await stageMissedMogi('strike-one', LOUNGE_KEY_MIN + 950, 4, 3);
	const absentee = players[3];
	await loginAs(page, loungeBotName('strike-one', 4));
	const { strike_notice: notice } = await tiers(page);
	expect(notice).toMatchObject({ strikes: 1, reasons: ['no_show'], total: 1, limit: 3, banned_until: null });
	expect(await strikeNotifs(absentee)).toBe(1);

	const expiry = await expiryOf(absentee);
	expect(await notifTexts(page)).toContain(
		`You received a ranked strike (did not join). You now have 1/3 strikes. It expires on ${expiry}.`);

	await page.goto('/lounge.php');
	const message = page.locator('.lounge-strike-notice');
	await expect(message).toHaveCount(1);
	await expect(message).toContainText(`You received a strike (did not join). You now have 1/3 strikes. It expires on ${expiry}.`);
	await message.getByRole('button', { name: 'OK' }).click();
	await expect(message).toHaveCount(0);
	await expect.poll(async () => (await tiers(page)).strike_notice).toBeNull();

	// once seen in the lounge, the notification has nothing left to say either
	await page.reload();
	await expect(page.locator('.lounge-tier').first()).toBeVisible();
	await expect(page.locator('.lounge-strike-notice')).toHaveCount(0);
	expect(await notifTexts(page)).not.toContainEqual(expect.stringContaining('ranked strike'));
	expect(await strikeNotifs(absentee)).toBe(0);
});

test('the two strikes of a voided mogi make one notification and one message, in French too', async ({ page }) => {
	const players = await stageMissedMogi('strike-void', LOUNGE_KEY_MIN + 951, 4, 1);
	const absentee = players[3];
	await loginAs(page, loungeBotName('strike-void', 4), false);
	const { strike_notice: notice } = await tiers(page);
	const [match]: any = await sql(`SELECT cancelled_reason FROM mklounge_matches WHERE privgame_key = ?`, [LOUNGE_KEY_MIN + 951]);
	expect(match.cancelled_reason).toBe('no_show');
	expect(notice).toMatchObject({ strikes: 2, reasons: ['no_show'], total: 2, limit: 3 });
	expect(await strikeNotifs(absentee)).toBe(1);

	const [y, m, d] = (await expiryOf(absentee)).split('-');
	const notifs = (await notifTexts(page)).filter(text => text.includes('strike'));
	expect(notifs).toEqual([`Vous avez reçu 2 strikes en classé (pas venu). Vous en êtes à 2/3 strikes. Ils expirent le ${d}/${m}/${y}.`]);

	await page.goto('/lounge.php');
	await expect(page.locator('.lounge-strike-notice')).toHaveCount(1);
	await expect(page.locator('.lounge-strike-notice')).toContainText('Vous avez reçu 2 strikes (pas venu). Vous en êtes à 2/3 strikes.');
});

test('a strike that reaches the limit says the ban instead of the count', async ({ page }) => {
	const players = await stageMissedMogi('strike-ban', LOUNGE_KEY_MIN + 952, 4, 1);
	const absentee = players[3];
	// a strike given before announcements existed: it counts towards the ban, but is never told
	await sql(`INSERT INTO mklounge_strikes (player, season, reason) VALUES (?, 1, 'afk')`, [absentee]);
	await loginAs(page, loungeBotName('strike-ban', 4));
	const { strike_notice: notice, player } = await tiers(page);
	expect(player.banned_until).not.toBeNull();
	expect(notice).toMatchObject({ strikes: 2, reasons: ['no_show'], banned_until: player.banned_until });

	expect(await notifTexts(page)).toContainEqual(expect.stringMatching(
		/^You received 2 ranked strikes \(did not join\)\. That reached the limit of 3 strikes: you are banned from ranked until \d{4}-\d\d-\d\d \d\d:\d\d\.$/));
	await page.goto('/lounge.php');
	await expect(page.locator('.lounge-strike-notice')).toContainText(
		'You received 2 strikes (did not join). That reached the limit of 3 strikes: you are banned from ranked until ' + player.banned_until + '.');
	// served, unseen, then banned again by a moderator: that ban is not these strikes' doing
	await sql(`UPDATE mklounge_strikes SET cleared_at = cleared_at - INTERVAL 2 DAY WHERE player = ?`, [absentee]);
	await sql(`UPDATE mklounge_players SET banned_until = NOW() + INTERVAL 1 DAY WHERE player = ?`, [absentee]);
	expect((await tiers(page)).strike_notice).toBeNull();
});

test('a strike lifted before it is seen, or given before announcements existed, says nothing', async ({ page }) => {
	const players = await stageMissedMogi('strike-lift', LOUNGE_KEY_MIN + 953, 4, 3);
	const absentee = players[3];
	await loginAs(page, loungeBotName('strike-lift', 4));
	expect((await tiers(page)).strike_notice).toMatchObject({ strikes: 1 });
	expect(await strikeNotifs(absentee)).toBe(1);

	// what lounge_lift_strike() does from the moderation page
	await sql(`UPDATE mklounge_strikes SET cleared_at = NOW(), cleared_reason = 'staff' WHERE player = ?`, [absentee]);
	await sql(`INSERT INTO mklounge_strikes (player, season, reason) VALUES (?, 1, 'afk')`, [absentee]);
	expect((await tiers(page)).strike_notice).toBeNull();
	expect(await notifTexts(page)).not.toContainEqual(expect.stringContaining('ranked strike'));
	expect(await strikeNotifs(absentee)).toBe(0);
	await page.goto('/lounge.php');
	await expect(page.locator('.lounge-tier').first()).toBeVisible();
	await expect(page.locator('.lounge-strike-notice')).toHaveCount(0);
});

test('with bans off and strikes that never expire, the message gives the bare count', async ({ page }) => {
	await setSetting('strikes_before_ban', 0);
	await setSetting('strike_expiry_days', 0);
	await stageMissedMogi('strike-plain', LOUNGE_KEY_MIN + 954, 4, 1);
	await loginAs(page, loungeBotName('strike-plain', 4));
	expect((await tiers(page)).strike_notice).toMatchObject({ strikes: 2, total: 2, limit: 0, expires_on: null, banned_until: null });

	expect(await notifTexts(page)).toContain('You received 2 ranked strikes (did not join). You now have 2 active strikes.');
	await page.goto('/lounge.php');
	await expect(page.locator('.lounge-strike-notice p')).toHaveText('You received 2 strikes (did not join). You now have 2 active strikes.');
});
