import { test, expect } from '@playwright/test';
import { sql } from './helpers/db';
import { cleanupLoungeQueues, createLoungeBots, loungeBotName, loungeBotPattern, sweepLoungeFixturesOnRetry, LOUNGE_BOT_PASSWORD } from './helpers/lounge';

const BASE_URL = process.env.BASE_URL || 'http://127.0.0.1:8080';

// A player waiting in several tiers at once, until one of the lineups locks. Played on tiers A
// and X, which no other spec queues in, so join.php cannot put anyone into another spec's
// lineup. Serial because every case queues in those two tiers.
test.describe.configure({ mode: 'serial' });
sweepLoungeFixturesOnRetry();

const TAG = 'multiq';
const RATED_MMR = 2200;
let players: number[];
let tierA: number;
let tierX: number;

async function cancelTierQueues() {
	await sql(
		`UPDATE mklounge_queues SET status = 'cancelled'
		 WHERE tier IN (?, ?) AND status IN ('open', 'locked', 'voting', 'drafting')`, [tierA, tierX]);
}

test.beforeEach(async () => {
	await cleanupLoungeQueues(loungeBotPattern(TAG));
	[{ id: tierA }, { id: tierX }] = await sql(`SELECT id FROM mklounge_tiers WHERE code IN ('A', 'X') ORDER BY code`) as any;
	await cancelTierQueues();
	players = await createLoungeBots(8, TAG);
	await rate();
});

// Placed rather than only rated: the rating specs recompute every rating in the season, which
// puts a player with no mogi back on their placement.
async function rate() {
	await sql(`UPDATE mklounge_players SET mmr = ?, placement = ? WHERE player IN (?) AND season = 1`, [RATED_MMR, RATED_MMR, players]);
}

test.afterEach(async () => {
	await cancelTierQueues();
	await cleanupLoungeQueues(loungeBotPattern(TAG));
});

async function session(browser, index: number) {
	const context = await browser.newContext();
	await context.addCookies([{ name: 'language', value: '1', url: BASE_URL }]);
	const page = await context.newPage();
	const res = await page.request.post(BASE_URL + '/api/testcode.php', {
		form: { pseudo: loungeBotName(TAG, index), code: LOUNGE_BOT_PASSWORD },
	});
	expect(Number(await res.text())).toBeGreaterThan(0);
	return page;
}

async function api(page, endpoint: string, form: Record<string, string> = {}) {
	return (await page.request.post(BASE_URL + '/api/lounge/' + endpoint, { form })).json();
}

async function activeQueues(player: number): Promise<number[]> {
	const rows: any = await sql(
		`SELECT queue FROM mklounge_queue_members WHERE player = ? AND dropped_at IS NULL ORDER BY queue`, [player]);
	return rows.map(r => r.queue);
}

async function queueStatus(queueId: number): Promise<string> {
	return (await sql(`SELECT status FROM mklounge_queues WHERE id = ?`, [queueId]) as any)[0].status;
}

// Members added behind join.php's back, the way the rest of a lineup would have arrived.
async function seat(queueId: number, members: number[]) {
	for (const member of members)
		await sql(`INSERT INTO mklounge_queue_members (queue, player) VALUES (?, ?)`, [queueId, member]);
}

test('a player waits in several tiers at once, once per tier, and drops out of each on its own', async ({ browser }) => {
	const page = await session(browser, 1);
	const inA = await api(page, 'join.php', { tier: String(tierA) });
	expect(inA.error).toBeUndefined();
	const inX = await api(page, 'join.php', { tier: String(tierX) });
	expect(inX.error).toBeUndefined();
	expect((await api(page, 'join.php', { tier: String(tierA) })).error).toBe('already_queued');

	// the first lineup joined is the one in focus, and every one of them is listed
	const polled = await api(page, 'poll.php');
	expect(polled.queue.tier).toBe(tierA);
	expect(polled.queues.map(q => q.tier)).toEqual([tierA, tierX]);
	expect(polled.tiers.length).toBeGreaterThan(0);
	const [queueA, queueX] = polled.queues.map(q => q.id);

	// one heartbeat and one "still there?" answer for all of them
	await sql(`UPDATE mklounge_queue_members SET last_heartbeat = NOW() - INTERVAL 2 MINUTE, confirmed_at = NOW() - INTERVAL 11 MINUTE WHERE player = ?`, [players[0]]);
	await api(page, 'poll.php');
	await api(page, 'confirm.php');
	const fresh: any = await sql(
		`SELECT COUNT(*) AS n FROM mklounge_queue_members WHERE player = ? AND dropped_at IS NULL
		 AND last_heartbeat > NOW() - INTERVAL 30 SECOND AND confirmed_at > NOW() - INTERVAL 30 SECOND`, [players[0]]);
	expect(Number(fresh[0].n)).toBe(2);

	await sql(`UPDATE mklounge_queue_members SET joined_at = NOW() - INTERVAL 1 MINUTE WHERE player = ?`, [players[0]]);
	const left = await api(page, 'leave.php', { queue: String(queueX) });
	expect(left.ok).toBe(true);
	expect(left.queue.id).toBe(queueA);
	expect(await activeQueues(players[0])).toEqual([queueA]);
	expect(await queueStatus(queueX)).toBe('cancelled');

	await page.context().close();
});

test('the first lineup to lock takes its players out of their other lineups, without a strike', async ({ browser }) => {
	const page = await session(browser, 1);
	await api(page, 'join.php', { tier: String(tierA) });
	const { queues } = await api(page, 'join.php', { tier: String(tierX) });
	const [queueA, queueX] = queues.map(q => q.id);
	await seat(queueX, players.slice(1, 3));
	await seat(queueA, players.slice(4, 6));

	// the fourth player locks tier X
	const fourth = await session(browser, 4);
	expect((await api(fourth, 'join.php', { tier: String(tierX) })).queue.id).toBe(queueX);
	expect(await queueStatus(queueX)).toBe('locked');
	expect(await activeQueues(players[0])).toEqual([queueX]);
	expect(await queueStatus(queueA)).toBe('open');

	const [drop]: any = await sql(
		`SELECT data FROM mklounge_events WHERE event = 'queue_dropped' AND queue = ? AND player = ?`, [queueA, players[0]]);
	expect(JSON.parse(drop.data)).toEqual({ reason: 'matched_elsewhere', matched_queue: queueX });
	const [state]: any = await sql(`SELECT strikes FROM mklounge_players WHERE player = ? AND season = 1`, [players[0]]);
	expect(state.strikes).toBe(0);

	// committed to that lineup: no other tier until it is over
	expect((await api(page, 'join.php', { tier: String(tierA) })).error).toBe('already_queued');
	const polled = await api(page, 'poll.php');
	expect(polled.queue.id).toBe(queueX);
	expect(polled.queues).toHaveLength(1);
	expect(polled.tiers).toBeUndefined();

	await page.context().close();
	await fourth.context().close();
});

test('two lineups locking at the same moment around one player keep them in only one', async ({ browser }) => {
	const page = await session(browser, 1);
	await api(page, 'join.php', { tier: String(tierA) });
	const { queues } = await api(page, 'join.php', { tier: String(tierX) });
	const [queueA, queueX] = queues.map(q => q.id);
	await seat(queueA, players.slice(1, 3));
	await seat(queueX, players.slice(3, 5));

	const fillA = await session(browser, 6);
	const fillX = await session(browser, 7);
	const [joinedA, joinedX] = await Promise.all([
		api(fillA, 'join.php', { tier: String(tierA) }),
		api(fillX, 'join.php', { tier: String(tierX) }),
	]);
	expect(joinedA.error).toBeUndefined();
	expect(joinedX.error).toBeUndefined();

	const mine = await activeQueues(players[0]);
	expect(mine).toHaveLength(1);
	const statuses = [await queueStatus(queueA), await queueStatus(queueX)];
	expect(statuses.filter(s => s === 'locked')).toHaveLength(1);
	// the one the player is in is the one that locked; the other is a player short
	expect(await queueStatus(mine[0])).toBe('locked');
	const other = (mine[0] === queueA) ? queueX : queueA;
	expect(await queueStatus(other)).toBe('open');

	for (const p of [page, fillA, fillX])
		await p.context().close();
});

test('the lounge page shows every lineup the player waits in, with a drop for each', async ({ browser }) => {
	const page = await session(browser, 1);
	await api(page, 'join.php', { tier: String(tierA) });
	await sql(`UPDATE mklounge_queue_members SET joined_at = NOW() - INTERVAL 1 MINUTE WHERE player = ?`, [players[0]]);
	await page.goto(BASE_URL + '/lounge.php');
	await expect(page.locator('.lounge-waiting-header h2')).toHaveText('Tier A');

	const tierXRow = page.locator(`.lounge-other-tier[data-tier="${tierX}"]`);
	await expect(tierXRow.locator('.lounge-tier-join')).toBeVisible();
	await tierXRow.locator('.lounge-tier-join').click();
	await expect(tierXRow).toHaveClass(/is-self/);
	await expect(tierXRow.locator('.lounge-member-mmr')).toHaveText('1 / 8 players');
	await expect(page.locator('.lounge-waiting-header h2')).toHaveText('Tier A');
	expect(await activeQueues(players[0])).toHaveLength(2);

	// dropping the lineup in focus brings the other one forward
	await page.locator('.lounge-waiting-actions .lounge-drop').click();
	await expect(page.locator('.lounge-waiting-header h2')).toHaveText('Tier X');
	expect(await activeQueues(players[0])).toHaveLength(1);

	await sql(`UPDATE mklounge_queue_members SET joined_at = NOW() - INTERVAL 1 MINUTE WHERE player = ?`, [players[0]]);
	await expect(page.locator('.lounge-waiting-actions .lounge-drop')).toBeEnabled({ timeout: 10000 });
	await page.locator('.lounge-waiting-actions .lounge-drop').click();
	await expect(page.locator('#lounge-tiers')).toBeVisible();
	expect(await activeQueues(players[0])).toHaveLength(0);

	await page.context().close();
});
