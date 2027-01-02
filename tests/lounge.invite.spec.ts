import { test, expect } from '@playwright/test';
import { sql } from './helpers/db';
import { cleanupLoungeQueues, createLoungeBots, loungeBotName, loungeBotPattern, serializeLoungeSpec, LOUNGE_BOT_PASSWORD } from './helpers/lounge';
import { BASE_URL } from './helpers/environment';
import { expectNoOverlap } from './helpers/layout';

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
		`SELECT t.code, m.perso FROM mklounge_queue_members m
		 INNER JOIN mklounge_queues q ON q.id = m.queue
		 INNER JOIN mklounge_tiers t ON t.id = q.tier
		 WHERE m.player = ? AND m.dropped_at IS NULL AND q.status = 'open'`,
		[playerId]);
	return rows.map((r: any) => r.code + ':' + r.perso).sort();
}

// The link of an accepted invitation leads to the ranked character screen, whose pick opens the
// lounge with the tier to join. The throwaway site's season multicup has no tracks to show
// that screen, so the lounge is opened as the pick opens it.
async function followToLounge(page, link) {
	await link.click();
	await expect(page).toHaveURL(/online\.php\?mid=\d+&ranked&jointier=\d+$/);
	const tier = new URL(page.url()).searchParams.get('jointier');
	await page.goto(BASE_URL + '/lounge.php?perso=mario&jointier=' + tier);
	return page;
}

test('a ranked invitation takes both players to the character screen, then into the tier queue', async ({ browser }) => {
	test.setTimeout(90000);
	const inviterPage = await loggedIn(browser, 1);
	const inviteePage = await loggedIn(browser, 2);

	const menu = await openInviteMenu(inviterPage, loungeBotName(TAG, 2));
	const rows = menu.locator(':scope > div');
	await expect(rows.nth(0)).toContainText('Ranked');
	await expect(rows.nth(1)).toContainText('Battle');
	await expect(rows.nth(2)).toContainText('Race');
	const ranked = menu.locator('.coranked');
	await expect(ranked.locator(':scope > .copts')).toHaveText('600 MMR');
	await expect(ranked).toHaveClass(/coavailable/);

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
	await expect(invitation).toHaveCount(0);
	const acceptedHere = inviteePage.locator('.comsg', { hasText: 'Invitation accepted! Click here to join the Tier B queue!' });
	await expect(acceptedHere).toBeVisible();
	expect(await queuedTier(invitee)).toEqual([]);

	const accepted = inviterPage.locator('.comsg', { hasText: 'accepted your invitation' });
	await expect(accepted).toBeVisible({ timeout: 15000 });
	await expect(accepted).toContainText('Click here to join the Tier B queue!');

	// the inviter may take their time: the invitation outlives the chat's 30-second cleanup
	await sql(`UPDATE mkinvitations SET connecte = connecte - 25 WHERE demandeur = ?`, [inviter]);
	await inviterPage.waitForTimeout(10000);
	expect(await sql(`SELECT reponse FROM mkinvitations WHERE demandeur = ?`, [inviter])).toEqual([{ reponse: 1 }]);

	const inviteeLounge = await followToLounge(inviteePage, acceptedHere.locator('a[href*="jointier"]'));
	await expect(inviteeLounge.locator('#lounge-queueup')).toBeVisible({ timeout: 15000 });
	expect(await queuedTier(invitee)).toEqual(['B:mario']);

	await followToLounge(inviterPage, accepted.locator('.cojoinranked'));
	await expect.poll(() => queuedTier(inviter)).toEqual(['B:mario']);
	// the link is spent: the accepted message does not come back
	expect(await sql(`SELECT * FROM mkinvitations WHERE demandeur = ?`, [inviter])).toEqual([]);
});

// The rows follow their content, so the menus are checked with the widest values players have.
test('the invite menus stay side by side with 5-digit points', async ({ browser }) => {
	await sql(`UPDATE mkjoueurs SET pts_vs = 40205, pts_battle = 13603 WHERE id IN (?)`, [[inviter, invitee]]);
	await sql(`UPDATE mklounge_players SET mmr = 1234 WHERE player IN (?) AND season = 1`, [[inviter, invitee]]);
	const inviterPage = await loggedIn(browser, 1, '0');
	await loggedIn(browser, 2);
	const menu = await openInviteMenu(inviterPage, loungeBotName(TAG, 2));
	const ranked = menu.locator('.coranked');
	await expect(ranked.locator(':scope > .copts')).toHaveText('1234 MMR');
	await expect(menu).toContainText('40205 pts');
	const firstMenu = inviterPage.locator('.cotxtmenu');
	await expectNoOverlap(firstMenu, menu);
	await ranked.hover();
	const tiers = ranked.locator('.cotiers');
	await expect(tiers).toBeVisible();
	await expectNoOverlap(tiers, menu);
	await expectNoOverlap(tiers, firstMenu);
});

test('an invitation to a tier one of the players cannot queue in is refused by the server', async ({ browser }) => {
	const inviterPage = await loggedIn(browser, 1);
	const [tierA]: any = await sql(`SELECT id FROM mklounge_tiers WHERE code = 'A'`);
	const res = await inviterPage.request.post(BASE_URL + '/api/invitations.php', { form: { j0: String(invitee), tier: String(tierA.id) } });
	expect(await res.text()).toBe('0');
	expect(await sql(`SELECT * FROM mkinvitations WHERE demandeur = ?`, [inviter])).toEqual([]);
});

test('a player who cannot play ranked is greyed out, and an inviter who cannot is shown what they miss', async ({ browser }) => {
	await sql(`INSERT INTO mklounge_settings (name, value) VALUES ('min_vs_points', 5000), ('min_account_age_days', 7)`);
	await sql(`UPDATE mkjoueurs SET pts_vs = 1200 WHERE id = ?`, [invitee]);
	await sql(`UPDATE mkprofiles SET sub_date = NOW() - INTERVAL 2 DAY WHERE id = ?`, [invitee]);
	const inviterPage = await loggedIn(browser, 1);
	const inviteePage = await loggedIn(browser, 2, '0');
	const menu = await openInviteMenu(inviterPage, loungeBotName(TAG, 2));
	const ranked = menu.locator('.coranked');
	await expect(ranked).toHaveAttribute('title', 'This player cannot play ranked.');
	await expect(ranked).toHaveClass(/codisabled/);
	await expect(ranked).not.toHaveClass(/coavailable/);
	await expect(ranked.locator(':scope > .copts')).toHaveText('');
	await ranked.click();
	await expect(ranked.locator('.cotiers')).toBeHidden();

	const menu2 = await openInviteMenu(inviteePage, loungeBotName(TAG, 1));
	const locked = menu2.locator('.coranked');
	await expect(menu2.locator(':scope > div').first()).toContainText('Classé');
	await expect(locked).toHaveClass(/codisabled/);
	const requirements = locked.locator('.coreqs > div');
	await expect(requirements).toHaveText([
		'Le mode classé ne vous est pas encore accessible. Conditions\u00a0:',
		'5000+ pts en mode en ligne VS - vous en avez 1200',
		'un compte d\'au moins 7 jours - le vôtre a 2 jours',
		'Pour plus d\'infos sur le mode classé, cliquez ici.',
	]);
	await expect(locked.locator('.coreqs')).toBeHidden();
	await locked.hover();
	await expect(locked.locator('.coreqs')).toBeVisible();
	// nothing is sent from the greyed row
	await requirements.nth(1).click();
	await expect(menu2).toBeVisible();
});

test('an inviter banned from ranked is told until when', async ({ browser }) => {
	await sql(`UPDATE mklounge_players SET banned_until = '2099-01-01 12:00:00' WHERE player = ? AND season = 1`, [inviter]);
	const inviterPage = await loggedIn(browser, 1);
	await loggedIn(browser, 2);
	const menu = await openInviteMenu(inviterPage, loungeBotName(TAG, 2));
	const ranked = menu.locator('.coranked');
	const requirements = ranked.locator('.coreqs > div');
	await expect(requirements).toHaveText([
		'Ranked mode isn\'t open to you yet.',
		'You are banned from ranked until 2099-01-01 12:00:00',
		'For more info about ranked mode, click here.',
	]);
	// a tap opens and closes it on a touch screen
	await ranked.click();
	await expect(ranked).toHaveClass(/coopen/);
	await ranked.click();
	await expect(ranked).not.toHaveClass(/coopen/);
	await ranked.hover();
	await ranked.locator('.coreqs a').click();
	await expect(inviterPage).toHaveURL(/lounge\.php\?tab=howitworks$/);
	await expect(inviterPage.locator('[data-panel="howitworks"]')).toBeVisible();
});

test('an invited player who has not accepted the lounge rules joins once they have', async ({ browser }) => {
	test.setTimeout(90000);
	await sql(`UPDATE mklounge_players SET rules_accepted_at = NULL WHERE player = ? AND season = 1`, [invitee]);
	const inviterPage = await loggedIn(browser, 1);
	const inviteePage = await loggedIn(browser, 2, '0');
	const [tierB]: any = await sql(`SELECT id FROM mklounge_tiers WHERE code = 'B'`);
	const res = await inviterPage.request.post(BASE_URL + '/api/invitations.php', { form: { j0: String(invitee), tier: String(tierB.id) } });
	expect(await res.text()).toBe('1');
	const invitation = inviteePage.locator('.comsg', { hasText: 'propose de vous affronter sur un mogi classé dans le Tier B' });
	await expect(invitation).toBeVisible({ timeout: 15000 });
	await invitation.locator('input[value="Accepter"]').click();
	const accepted = inviteePage.locator('.comsg', { hasText: 'Demande acceptée ! Cliquez ici pour rejoindre la file du Tier B !' });
	await expect(accepted).toBeVisible();

	const lounge = await followToLounge(inviteePage, accepted.locator('a[href*="jointier"]'));
	await lounge.locator('.lounge-rules-check input').first().check();
	await lounge.locator('.lounge-rules-accept').click();
	await expect.poll(() => queuedTier(invitee)).toEqual(['B:mario']);
});

test('the link of an invitation joins nobody who was not part of it', async ({ browser }) => {
	test.setTimeout(90000);
	const page = await loggedIn(browser, 2);
	const [tierB]: any = await sql(`SELECT id FROM mklounge_tiers WHERE code = 'B'`);
	await page.goto(BASE_URL + '/lounge.php?perso=mario&jointier=' + tierB.id);
	await expect(page.locator('.lounge-tier-join').first()).toBeVisible({ timeout: 15000 });
	await page.waitForTimeout(1000);
	expect(await queuedTier(invitee)).toEqual([]);
});
