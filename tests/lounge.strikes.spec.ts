import { test, expect, Page } from '@playwright/test';
import { sql } from './helpers/db';
import { LOUNGE_KEY_MIN, createLoungeBots, serializeLoungeSpec, loungeBotName, LOUNGE_BOT_PASSWORD } from './helpers/lounge';

// A strike is told to the player who got it: a short site notification as soon as it is given
// and a line in the lounge, both leading to lounge-strikes.php, until they have seen it. The strikes come from the real tick, on a mogi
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

async function loginAs(page: Page, pseudo: string, english = true, code = LOUNGE_BOT_PASSWORD) {
	const res = await page.request.post('/api/testcode.php', { form: { pseudo, code } });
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

// one object per strike; mmr is undefined on a strike whose mogi's penalty is shown on the row above
async function strikeRows(page: Page) {
	return page.locator('.lounge-strikes-row').evaluateAll(rows => rows.map(row => {
		const cell = (name: string) => row.querySelector('.lounge-strikes-' + name)?.textContent?.trim();
		return { reason: cell('reason'), mogi: cell('mogi'), mmr: cell('mmr'), status: cell('status') };
	}));
}

// read off the database's clock, which is the one the expiry is computed on
async function expiryOf(player: number) {
	const [row]: any = await sql(
		`SELECT DATE_FORMAT(MIN(created_at) + INTERVAL 30 DAY, '%Y-%m-%d') AS day FROM mklounge_strikes WHERE player = ?`, [player]);
	return row.day;
}

test('a strike makes one short notification and lounge line, which lead to its details', async ({ page }) => {
	const players = await stageMissedMogi('strike-one', LOUNGE_KEY_MIN + 950, 4, 3);
	const absentee = players[3];
	await loginAs(page, loungeBotName('strike-one', 4));
	expect((await tiers(page)).strike_notice).toMatchObject({ strikes: 1 });
	expect(await strikeNotifs(absentee)).toBe(1);

	expect(await notifTexts(page)).toContain('⚠️ You received a strike in ranked mode');
	await expect(page.locator('#notifs-list a.notif-container', { hasText: 'in ranked mode' })).toHaveAttribute('href', 'lounge-strikes.php');

	await page.goto('/lounge.php?perso=mario');
	const message = page.locator('.lounge-strike-notice');
	await expect(message).toHaveCount(1);
	await expect(message.locator('p')).toHaveText('⚠️ You received a strike. Strikes give you MMR penalties and can ban you from ranked mode. See details');
	await message.getByRole('link', { name: 'See details' }).click();

	// the character picked for the lounge survives the trip, and a queued player keeps the lounge's mini-player
	await expect(page).toHaveURL(/lounge-strikes\.php\?perso=mario$/);
	await expect(page.locator('.lounge-header a').first()).toHaveAttribute('href', 'lounge.php?perso=mario');
	expect(await page.evaluate(() => typeof (window as any).mkLoungeWidget)).toBe('object');
	const summary = page.locator('.lounge-strikes-summary');
	await expect(summary).toContainText('You received a strike.');
	await expect(summary).toContainText('You have 1/3 active strikes.');
	await expect(summary).toContainText('A strike expires 30 days after it is given. At 3 active strikes, ranked is closed to you for 1 hour, and those strikes are cleared.');
	const expiry = await expiryOf(absentee);
	expect((await strikeRows(page))).toEqual([{ reason: 'Didn\'t join the mogi in time', mogi: expect.stringMatching(/^#\d+$/), mmr: '–', status: `Expires on ${expiry}` }]);
	await expect(page.locator('.lounge-strikes-row.is-new .lounge-strikes-new')).toHaveText('New');

	// opening the details is seeing them: nothing is announced any more
	expect((await tiers(page)).strike_notice).toBeNull();
	expect(await notifTexts(page)).not.toContainEqual(expect.stringContaining('in ranked mode'));
	expect(await strikeNotifs(absentee)).toBe(0);
	await page.goto('/lounge-strikes.php');
	await expect(page.locator('.lounge-strikes-summary')).not.toContainText('You received');
	await expect(page.locator('.lounge-strikes-new')).toHaveCount(0);
	await page.goto('/lounge.php');
	await expect(page.locator('.lounge-tier').first()).toBeVisible();
	await expect(page.locator('.lounge-strike-notice')).toHaveCount(0);
});

test('the two strikes of a voided mogi make one notification and one line, dismissed with OK, in French too', async ({ page }) => {
	const players = await stageMissedMogi('strike-void', LOUNGE_KEY_MIN + 951, 4, 1);
	const absentee = players[3];
	await loginAs(page, loungeBotName('strike-void', 4), false);
	const { strike_notice: notice } = await tiers(page);
	const [match]: any = await sql(`SELECT cancelled_reason FROM mklounge_matches WHERE privgame_key = ?`, [LOUNGE_KEY_MIN + 951]);
	expect(match.cancelled_reason).toBe('no_show');
	expect(notice).toMatchObject({ strikes: 2 });
	expect(await strikeNotifs(absentee)).toBe(1);

	expect((await notifTexts(page)).filter(text => text.includes('strike'))).toEqual(['⚠️ Vous avez reçu 2 strikes en mode classé']);

	await page.goto('/lounge.php');
	const message = page.locator('.lounge-strike-notice');
	await expect(message.locator('p')).toHaveText('⚠️ Vous avez reçu 2 strikes. Les strikes vous font perdre du MMR et peuvent vous bannir du mode classé. Voir le détail');
	await message.getByRole('button', { name: 'OK' }).click();
	await expect(message).toHaveCount(0);
	await expect.poll(async () => (await tiers(page)).strike_notice).toBeNull();
	expect(await notifTexts(page)).not.toContainEqual(expect.stringContaining('strike'));
	expect(await strikeNotifs(absentee)).toBe(0);

	const [y, m, d] = (await expiryOf(absentee)).split('-');
	await page.goto('/lounge-strikes.php');
	await expect(page.locator('.lounge-strikes-summary')).toContainText('Vous êtes actuellement à 2/3 strikes.');
	expect((await strikeRows(page)).map(row => [row.reason, row.mmr, row.status])).toEqual([
		['N\'a pas rejoint le mogi à temps', '-50', `Expire le ${d}/${m}/${y}`],
		['N\'a pas rejoint le mogi à temps', undefined, `Expire le ${d}/${m}/${y}`]
	]);

	// the void's penalty is shown once for its two strikes, and given back when staff refund it
	await sql(`UPDATE mklounge_match_players SET mmr_adjust = -mmr_penalty WHERE player = ? AND mmr_penalty < 0`, [absentee]);
	await page.reload();
	expect((await strikeRows(page))[0].mmr).toBe('-50 (remboursé)');
});

test('strikes that reach the limit show the ban on the details page', async ({ page }) => {
	const players = await stageMissedMogi('strike-ban', LOUNGE_KEY_MIN + 952, 4, 1);
	const absentee = players[3];
	// a strike given before announcements existed: it counts towards the ban, but is never told
	await sql(`INSERT INTO mklounge_strikes (player, season, reason) VALUES (?, 1, 'afk')`, [absentee]);
	await loginAs(page, loungeBotName('strike-ban', 4));
	const { strike_notice: notice, player } = await tiers(page);
	expect(player.banned_until).not.toBeNull();
	expect(notice).toMatchObject({ strikes: 2, warning: 'Strikes give you MMR penalties and can ban you from ranked mode.' });
	expect(await notifTexts(page)).toContain('⚠️ You received 2 strikes in ranked mode');

	await page.goto('/lounge-strikes.php');
	const summary = page.locator('.lounge-strikes-summary');
	await expect(summary).toContainText('You received 2 strikes.');
	await expect(summary.locator('.lounge-strikes-ban')).toHaveText(
		/^You reached the limit of 3 strikes: you are banned from ranked until \d{4}-\d\d-\d\d \d\d:\d\d\.$/);
	await expect(summary).not.toContainText('You have');
	expect((await strikeRows(page)).map(row => [row.reason, row.status])).toEqual([
		['Didn\'t join the mogi in time', 'Cleared by the ban'],
		['Didn\'t join the mogi in time', 'Cleared by the ban'],
		['Inactive in the lineup', 'Cleared by the ban']
	]);
	await expect(page.locator('.lounge-strikes-row.is-new')).toHaveCount(2);
});

test('strikes cleared by a ban already served are not told during a later ban', async ({ page }) => {
	const players = await stageMissedMogi('strike-reban', LOUNGE_KEY_MIN + 955, 4, 1);
	const absentee = players[3];
	await sql(`INSERT INTO mklounge_strikes (player, season, reason) VALUES (?, 1, 'afk')`, [absentee]);
	await loginAs(page, loungeBotName('strike-reban', 4));
	expect((await tiers(page)).strike_notice).toMatchObject({ strikes: 2 });
	// served, unseen, then banned again by a moderator: that ban is not these strikes' doing
	await sql(`UPDATE mklounge_strikes SET cleared_at = cleared_at - INTERVAL 2 DAY WHERE player = ?`, [absentee]);
	await sql(`UPDATE mklounge_players SET banned_until = NOW() + INTERVAL 1 DAY WHERE player = ?`, [absentee]);
	expect((await tiers(page)).strike_notice).toBeNull();
	await page.goto('/lounge-strikes.php');
	await expect(page.locator('.lounge-strikes-ban')).toHaveText(/^You are banned from ranked until \d{4}-\d\d-\d\d \d\d:\d\d\.$/);
	await expect(page.locator('.lounge-strikes-row.is-new')).toHaveCount(0);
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
	expect(await notifTexts(page)).not.toContainEqual(expect.stringContaining('in ranked mode'));
	expect(await strikeNotifs(absentee)).toBe(0);
	await page.goto('/lounge.php');
	await expect(page.locator('.lounge-tier').first()).toBeVisible();
	await expect(page.locator('.lounge-strike-notice')).toHaveCount(0);
	await page.goto('/lounge-strikes.php');
	await expect(page.locator('.lounge-strikes-summary')).not.toContainText('You received');
	expect((await strikeRows(page)).map(row => row.status)).toEqual(expect.arrayContaining(['Lifted by a moderator']));
});

test('with bans off and strikes that never expire, the details give the bare count', async ({ page }) => {
	await setSetting('strikes_before_ban', 0);
	await setSetting('strike_expiry_days', 0);
	await stageMissedMogi('strike-plain', LOUNGE_KEY_MIN + 954, 4, 1);
	await loginAs(page, loungeBotName('strike-plain', 4));
	expect((await tiers(page)).strike_notice).toMatchObject({ strikes: 2, warning: 'Strikes give you MMR penalties.' });

	await page.goto('/lounge-strikes.php');
	const summary = page.locator('.lounge-strikes-summary');
	await expect(summary).toContainText('You have 2 active strikes.');
	await expect(summary.locator('.lounge-strikes-rules')).toHaveText('Strikes do not expire.');
	expect((await strikeRows(page)).map(row => row.status)).toEqual(['Active', 'Active']);
});

test('a moderator picks the reason of the strikes they add, unspecified unless they say', async ({ page }) => {
	const [player] = await createLoungeBots(1, 'strike-staff');
	await sql(`DELETE FROM mknotifs WHERE user = ?`, [player]);
	await sql(`INSERT IGNORE INTO mklounge_players (player, season) VALUES (?, 1)`, [player]);
	const [{ nom }]: any = await sql(`SELECT nom FROM mkjoueurs WHERE id = ?`, [player]);

	await loginAs(page, 'wargor', true, 'aaaa');
	await page.request.post('/admin-lounge.php', { form: { player: nom, action: 'add_strikes', count: '1', reason: 'cheating' } });
	await page.request.post('/admin-lounge.php', { form: { player: nom, action: 'add_strikes', count: '1', reason: 'whatever' } });
	await page.goto('/admin-lounge.php');
	await page.fill('#player', nom);
	await page.locator('form:has(#player) input[type="submit"]').click();
	await expect(page.locator('#strike-reason option')).toHaveCount(8);
	await expect(page.locator('#strike-reason')).toHaveValue('staff');
	await expect(page.locator('#strike-count')).toHaveValue('1');
	await expect(page.locator('.lounge-lift-all-strikes input[type="submit"]')).toHaveValue('Lift the 2 strikes');
	const reasons: any[] = await sql(`SELECT reason FROM mklounge_strikes WHERE player = ? ORDER BY id`, [player]);
	expect(reasons.map(r => r.reason)).toEqual(['cheating', 'staff']);

	await page.context().clearCookies();
	await loginAs(page, nom);
	expect(await notifTexts(page)).toContain('⚠️ You received 2 strikes in ranked mode');
	await page.goto('/lounge-strikes.php');
	expect((await strikeRows(page)).map(row => row.reason)).toEqual(['Not specified', 'Cheating']);
});

test('voided mogis that leave staff nothing to do have no empty action column', async ({ page }) => {
	const [player] = await createLoungeBots(1, 'void-noaction');
	const [{ nom }]: any = await sql(`SELECT nom FROM mkjoueurs WHERE id = ?`, [player]);
	const [tier]: any = await sql(`SELECT id FROM mklounge_tiers WHERE code='all'`);
	const key = LOUNGE_KEY_MIN + 955;
	await sql(`DELETE FROM mklounge_match_players WHERE \`match\` IN (SELECT id FROM mklounge_matches WHERE privgame_key = ?)`, [key]);
	await sql(`DELETE FROM mklounge_matches WHERE privgame_key = ?`, [key]);
	const m: any = await sql(
		`INSERT INTO mklounge_matches (queue, season, tier, privgame_key, mode, ended_at, cancelled_reason)
		 VALUES (?, 1, ?, ?, 'FFA', NOW(), 'abandoned')`, [key, tier.id, key]);
	await sql(`INSERT INTO mklounge_match_players (\`match\`, player) VALUES (?, ?)`, [m.insertId, player]);

	await loginAs(page, 'wargor', true, 'aaaa');
	await page.goto('/admin-lounge.php');
	await page.fill('#player', nom);
	await page.locator('form:has(#player) input[type="submit"]').click();
	await expect(page.locator(`.lounge-voided-table tr[data-match="${m.insertId}"] td`)).toHaveCount(4);
	await expect(page.locator('.lounge-voided-table tr#titres td')).toHaveCount(4);
});
