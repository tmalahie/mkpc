import { test, expect } from '@playwright/test';
import { sql } from './helpers/db';
import { cleanupLoungeQueues, createLoungeBots, loungeBotName, loungeBotPattern, serializeLoungeSpec, LOUNGE_BOT_PASSWORD } from './helpers/lounge';
import { BASE_URL } from './helpers/environment';

// Inviting a member to a ranked queue from the online chat's "Invite online" menu. Serial
// because the two players join real tier queues, which every lounge spec shares.
test.describe.configure({ mode: 'serial' });
serializeLoungeSpec();

const TAG = 'invite';
let inviter: number, invitee: number;

test.beforeEach(async () => {
	await cleanupLoungeQueues(loungeBotPattern(TAG));
	[inviter, invitee] = await createLoungeBots(2, TAG);
	// in the members list: a profile, connected, and old enough for ranked
	for (const id of [inviter, invitee]) {
		await sql(
			`INSERT INTO mkprofiles SET id=?, identifiant=0, identifiant2=0, identifiant3=0, identifiant4=0,
			 avatar='', nick_color='', nbmessages=0, email='', country=76, description='', sub_date=NOW() - INTERVAL 1 YEAR`,
			[id]);
	}
	await sql(`UPDATE mkjoueurs SET online = 2 WHERE id IN (?)`, [[inviter, invitee]]);
	await sql(`DELETE FROM mkinvitations WHERE demandeur IN (?) OR receveur IN (?)`, [[inviter, invitee], [inviter, invitee]]);
});

async function loggedIn(browser, index: number, language = '1') {
	const context = await browser.newContext();
	const page = await context.newPage();
	const res = await page.request.post(BASE_URL + '/api/testcode.php', {
		form: { pseudo: loungeBotName(TAG, index), code: LOUNGE_BOT_PASSWORD },
	});
	expect(Number(await res.text())).toBeGreaterThan(0);
	await context.addCookies([{ name: 'language', value: language, url: BASE_URL }]);
	await page.goto(BASE_URL + '/forum.php');
	await expect(page.locator('#statutco')).toBeVisible();
	return page;
}

async function openInviteMenu(page, memberName: string) {
	await page.evaluate(() => (window as any).o_invitesb());
	await page.locator('#cotable .coselectable', { hasText: memberName }).click();
	await page.locator('.cotxtmenu > div', { hasText: /^Invite online$|^Inviter en online$/ }).click();
	return page.locator('.cotxtmenu2');
}

async function queuedTier(playerId: number) {
	const rows: any = await sql(
		`SELECT t.code FROM mklounge_queue_members m
		 INNER JOIN mklounge_queues q ON q.id = m.queue
		 INNER JOIN mklounge_tiers t ON t.id = q.tier
		 WHERE m.player = ? AND m.dropped_at IS NULL AND q.status = 'open'`,
		[playerId]);
	return rows.map((r: any) => r.code).sort();
}

test('a ranked invitation takes the invited player into the tier queue, and the inviter after them', async ({ browser }) => {
	const inviterPage = await loggedIn(browser, 1);
	const inviteePage = await loggedIn(browser, 2);

	const menu = await openInviteMenu(inviterPage, loungeBotName(TAG, 2));
	const rows = menu.locator(':scope > div');
	await expect(rows.nth(0)).toContainText('Ranked');
	await expect(rows.nth(1)).toContainText('Battle');
	await expect(rows.nth(2)).toContainText('Race');
	const ranked = menu.locator('.coranked');
	await expect(ranked.locator(':scope > .copts')).toHaveText('600 MMR');

	await ranked.hover();
	const tiers = ranked.locator('.cotiers > div');
	await expect(tiers).toHaveText(['Tier All', 'Tier BRecommended', 'Tier A', 'Tier X']);
	await expect(tiers.nth(0)).not.toHaveClass(/codisabled/);
	await expect(tiers.nth(1)).not.toHaveClass(/codisabled/);
	await expect(tiers.nth(2)).toHaveClass(/codisabled/);
	await expect(tiers.nth(3)).toHaveClass(/codisabled/);
	// a tier closed to one of the players sends nothing
	await tiers.nth(2).click();
	await expect(menu).toBeVisible();
	await tiers.nth(1).click();
	await expect(menu).toHaveCount(0);
	await expect(inviterPage.locator('.comsg', { hasText: 'Invitation sent' })).toBeVisible();

	const invitation = inviteePage.locator('.comsg', { hasText: 'wants to play a ranked mogi with you in Tier B' });
	await expect(invitation).toBeVisible({ timeout: 15000 });
	await expect(invitation).toContainText(loungeBotName(TAG, 1) + ' (600 MMR)');
	await invitation.locator('input[value="Accept"]').click();
	await expect(inviteePage.locator('.comsg', { hasText: 'You joined the Tier B queue.' })).toBeVisible();
	await expect(invitation).toHaveCount(0);
	expect(await queuedTier(invitee)).toEqual(['B']);
	// the mini-player keeps their place from here
	await expect(inviteePage.locator('#lounge-widget')).toBeVisible({ timeout: 15000 });

	const accepted = inviterPage.locator('.comsg', { hasText: 'accepted your invitation' });
	await expect(accepted).toBeVisible({ timeout: 15000 });
	await expect(accepted).toContainText('Click here to join the Tier B queue!');
	expect(await queuedTier(inviter)).toEqual([]);
	await accepted.locator('.cojoinranked').click();
	await expect(inviterPage.locator('.comsg', { hasText: 'You joined the Tier B queue.' })).toBeVisible();
	expect(await queuedTier(inviter)).toEqual(['B']);
	await expect(accepted).toHaveCount(0);
});

test('an invitation to a tier one of the players cannot queue in is refused by the server', async ({ browser }) => {
	const inviterPage = await loggedIn(browser, 1);
	const [tierA]: any = await sql(`SELECT id FROM mklounge_tiers WHERE code = 'A'`);
	const res = await inviterPage.request.post(BASE_URL + '/api/invitations.php', { form: { j0: String(invitee), tier: String(tierA.id) } });
	expect(await res.text()).toBe('0');
	expect(await sql(`SELECT * FROM mkinvitations WHERE demandeur = ?`, [inviter])).toEqual([]);
});

test('a player who cannot play ranked is greyed out, and an inviter who cannot is offered no ranked', async ({ browser }) => {
	await sql(`UPDATE mkjoueurs SET pts_vs = 0 WHERE id = ?`, [invitee]);
	const inviterPage = await loggedIn(browser, 1);
	const inviteePage = await loggedIn(browser, 2, '0');
	const menu = await openInviteMenu(inviterPage, loungeBotName(TAG, 2));
	const ranked = menu.locator('.coranked');
	await expect(ranked).toHaveAttribute('title', 'This player cannot play ranked.');
	await expect(ranked).toHaveClass(/codisabled/);
	await expect(ranked.locator(':scope > .copts')).toHaveText('');
	await ranked.click();
	await expect(ranked.locator('.cotiers')).toBeHidden();

	const menu2 = await openInviteMenu(inviteePage, loungeBotName(TAG, 1));
	await expect(menu2.locator(':scope > div').first()).toContainText('Bataille');
	await expect(menu2.locator('.coranked')).toHaveCount(0);
});

test('an invited player who lost access in the meantime is told and stays out of the queue', async ({ browser }) => {
	const inviterPage = await loggedIn(browser, 1);
	const inviteePage = await loggedIn(browser, 2, '0');
	const [tierB]: any = await sql(`SELECT id FROM mklounge_tiers WHERE code = 'B'`);
	const res = await inviterPage.request.post(BASE_URL + '/api/invitations.php', { form: { j0: String(invitee), tier: String(tierB.id) } });
	expect(await res.text()).toBe('1');
	const invitation = inviteePage.locator('.comsg', { hasText: 'propose de vous affronter sur un mogi classé dans le Tier B' });
	await expect(invitation).toBeVisible({ timeout: 15000 });

	await sql(`UPDATE mklounge_players SET mmr = 1500 WHERE player = ? AND season = 1`, [invitee]);
	await invitation.locator('input[value="Accepter"]').click();
	await expect(inviteePage.locator('.comsg', { hasText: 'Votre MMR n\'est pas dans la plage de ce tier.' })).toBeVisible();
	await expect(invitation).toBeVisible();
	expect(await queuedTier(invitee)).toEqual([]);

	await sql(`UPDATE mklounge_players SET mmr = 600, rules_accepted_at = NULL WHERE player = ? AND season = 1`, [invitee]);
	await invitation.locator('input[value="Accepter"]').click();
	await expect(inviteePage.locator('.comsg', { hasText: 'Acceptez d\'abord les règles du lounge, puis réessayez.' })).toBeVisible();
	expect(await queuedTier(invitee)).toEqual([]);
});
