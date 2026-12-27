import { test, expect, request as apiRequest, APIRequestContext } from '@playwright/test';
import { sql, holdLock } from './helpers/db';
import { cleanupLoungeQueues, createLoungeBots, loungeBotName, loungeBotPattern, serializeLoungeSpec, LOUNGE_BOT_PASSWORD } from './helpers/lounge';

const BASE_URL = process.env.BASE_URL || 'http://127.0.0.1:8080';

// Waiting in several tiers at once, until one of them gathers. Serial because the cases share the
// tiers' open queues.
test.describe.configure({ mode: 'serial' });
serializeLoungeSpec();

const TAG = 'multi';
const TIER: Record<string, number> = {};
let contexts: APIRequestContext[] = [];

test.beforeEach(async () => {
	await cleanupLoungeQueues(loungeBotPattern(TAG));
	await sql(`UPDATE mklounge_queues SET status = 'cancelled' WHERE status NOT IN ('cancelled', 'finished')`);
	await sql(`UPDATE mklounge_queue_members SET dropped_at = NOW() WHERE dropped_at IS NULL`);
	for (const tier of await sql(`SELECT id, code FROM mklounge_tiers`))
		TIER[tier.code] = tier.id;
});

test.afterEach(async () => {
	for (const context of contexts) await context.dispose();
	contexts = [];
	await cleanupLoungeQueues(loungeBotPattern(TAG));
});

type Player = { id: number, name: string, post: (endpoint: string, form?: any) => Promise<any> };

// A session each: PHP runs requests that share one after another.
async function createPlayers(count: number): Promise<Player[]> {
	const ids = await createLoungeBots(count, TAG);
	return Promise.all(ids.map(async (id, i) => {
		const context = await apiRequest.newContext();
		contexts.push(context);
		const name = loungeBotName(TAG, i + 1);
		await context.post(BASE_URL + '/api/testcode.php', { form: { pseudo: name, code: LOUNGE_BOT_PASSWORD } });
		return {
			id, name,
			post: async (endpoint, form = {}) => {
				const res = await context.post(BASE_URL + '/api/lounge/' + endpoint, { form });
				expect(res.status(), endpoint).toBe(200);
				const body = await res.text();
				try { return JSON.parse(body); }
				catch (e) { throw new Error(endpoint + ' answered: ' + body.slice(0, 500)); }
			},
		};
	}));
}

const join = (player: Player, tier: string, extra = {}) => player.post('join.php', { tier: String(TIER[tier]), ...extra });

async function tiersOf(player: Player): Promise<string[]> {
	const rows = await sql(
		`SELECT t.code FROM mklounge_queue_members m JOIN mklounge_queues q ON q.id = m.queue JOIN mklounge_tiers t ON t.id = q.tier
		 WHERE m.player = ? AND m.dropped_at IS NULL ORDER BY t.ordering`, [player.id]);
	return rows.map((r: any) => r.code);
}

async function strikesOf(player: Player): Promise<number> {
	const [row] = await sql(`SELECT strikes FROM mklounge_players WHERE player = ? AND season = 1`, [player.id]);
	return row.strikes;
}

const age = (player: Player, column: string, seconds: number) => sql(
	`UPDATE mklounge_queue_members SET ${column} = NOW() - INTERVAL ? SECOND WHERE player = ? AND dropped_at IS NULL`,
	[seconds, player.id]);

// What must hold whatever happened at the same time: past "open", a member is in no other lineup.
async function expectNobodyInTwoLineups() {
	expect(await sql(
		`SELECT m.player, COUNT(*) AS n FROM mklounge_queue_members m
		 JOIN mklounge_queues q ON q.id = m.queue AND q.status NOT IN ('finished', 'cancelled')
		 WHERE m.dropped_at IS NULL GROUP BY m.player HAVING n > 1 AND SUM(q.status != 'open') > 0`)).toEqual([]);
	expect(await sql(
		`SELECT q.id, q.status, COUNT(m.player) AS n FROM mklounge_queues q JOIN mklounge_tiers t ON t.id = q.tier
		 LEFT JOIN mklounge_queue_members m ON m.queue = q.id AND m.dropped_at IS NULL
		 WHERE q.status IN ('open', 'locked') GROUP BY q.id
		 HAVING (q.status = 'locked') != (n >= MAX(t.min_players)) OR n = 0`)).toEqual([]);
}

test('a player waits in several tiers and drops out of one at a time', async () => {
	const [player] = await createPlayers(1);
	const first = await join(player, 'all', { perso: 'mario' });
	const second = await join(player, 'B');
	expect(second.queue.tier).toBe(TIER.B);
	expect(second.queues.map((q: any) => q.id)).toEqual([first.queue.id, second.queue.id]);
	expect(await tiersOf(player)).toEqual(['all', 'B']);

	// one membership per tier, and the character picked for the first queue follows
	expect((await join(player, 'B')).error).toBe('already_queued');
	expect(await sql(`SELECT DISTINCT perso FROM mklounge_queue_members WHERE player = ?`, [player.id])).toEqual([{ perso: 'mario' }]);

	// the 15 seconds run per queue
	await sql(`UPDATE mklounge_queue_members SET joined_at = NOW() - INTERVAL 1 MINUTE WHERE queue = ?`, [first.queue.id]);
	expect((await player.post('leave.php', { queue: second.queue.id })).error).toBe('drop_too_soon');
	const left = await player.post('leave.php', { queue: first.queue.id });
	expect(left.ok).toBe(true);
	expect(left.queue.id).toBe(second.queue.id);
	expect(await tiersOf(player)).toEqual(['B']);
});

test('a page that only knows of one queue leaves all of them, or none', async () => {
	const [player] = await createPlayers(1);
	const first = await join(player, 'all');
	await join(player, 'B');
	await sql(`UPDATE mklounge_queue_members SET joined_at = NOW() - INTERVAL 1 MINUTE WHERE queue = ?`, [first.queue.id]);
	expect((await player.post('leave.php')).error).toBe('drop_too_soon');
	expect(await tiersOf(player)).toEqual(['all', 'B']);
	await age(player, 'joined_at', 60);
	expect(await player.post('leave.php')).toMatchObject({ ok: true, queue: null, queues: [] });
	expect(await tiersOf(player)).toEqual([]);
});

test('the lineup that gathers takes its players out of the other tiers, free of charge, and tells their tier channels why', async () => {
	const players = await createPlayers(5);
	const [shared, other] = players;
	await join(shared, 'B');
	await join(other, 'B');
	await join(shared, 'all');
	for (const player of players.slice(2, 4)) await join(player, 'all');
	await expectNobodyInTwoLineups();

	await sql(`INSERT INTO mklounge_settings (name, value) VALUES ('discord_enabled', 1), ('discord_dry_run', 1) ON DUPLICATE KEY UPDATE value = 1`);
	await sql(`DELETE FROM mklounge_discord_log`);
	const gathered = await join(players[4], 'all');
	expect(gathered.queue.status).toBe('locked');
	expect(await tiersOf(shared)).toEqual(['all']);
	expect(await tiersOf(other)).toEqual(['B']);
	expect(await strikesOf(shared)).toBe(0);
	await expectNobodyInTwoLineups();

	const posts = await sql(`SELECT channel, content FROM mklounge_discord_log WHERE content LIKE '%Mogi List%' ORDER BY id`);
	expect(posts).toHaveLength(2);
	const joinedPost = posts.find((p: any) => p.content.includes('has joined the mogi'));
	const releasedPost = posts.find((p: any) => p.content.includes('has been removed'));
	expect(joinedPost.content).toContain('has joined the mogi -- 4 players');
	expect(releasedPost.channel).not.toBe(joinedPost.channel);
	expect(releasedPost.content).toContain(shared.name + ' has been removed from the mogi (joined another mogi) -- 1 player');
	expect(releasedPost.content).toContain(other.name + ']');
	expect(releasedPost.content).not.toContain(shared.name + ']');
	expect(releasedPost.content).not.toContain('@here');

	const released = await sql(`SELECT q.tier, e.data FROM mklounge_events e JOIN mklounge_queues q ON q.id = e.queue
		WHERE e.player = ? AND e.event = 'queue_released'`, [shared.id]);
	expect(released).toHaveLength(1);
	expect(released[0].tier).toBe(TIER.B);
	expect(JSON.parse(released[0].data)).toMatchObject({ reason: 'mogi_gathered', for_queue: gathered.queue.id });

	const state = await shared.post('poll.php');
	expect(state.queue.id).toBe(gathered.queue.id);
	expect(state.queue.released).toEqual(['Tier B']);
	expect(state.tiers).toBeUndefined();

	// held from here on
	expect(await join(shared, 'B')).toMatchObject({ error: 'already_queued', queue: { id: gathered.queue.id } });
	expect((await shared.post('leave.php')).error).toBe('queue_locked');
	await sql(`UPDATE mklounge_queues SET status = 'voting', ready_at = NOW() WHERE id = ?`, [gathered.queue.id]);
	expect((await join(shared, 'B')).error).toBe('already_queued');
	expect((await shared.post('vote.php', { mode: 'FFA' })).queue.my_vote).toBe('FFA');
});

test('joining a lineup that has already gathered commits the player at once', async () => {
	const players = await createPlayers(5);
	const late = players[4];
	await join(late, 'B');
	for (const player of players.slice(0, 4)) await join(player, 'all');
	expect(await tiersOf(late)).toEqual(['B']);

	await sql(`INSERT INTO mklounge_settings (name, value) VALUES ('discord_enabled', 1), ('discord_dry_run', 1) ON DUPLICATE KEY UPDATE value = 1`);
	await sql(`DELETE FROM mklounge_discord_log`);
	const joined = await join(late, 'all');
	expect(joined.queue.status).toBe('locked');
	expect(joined.queue.released).toEqual(['Tier B']);
	expect(joined.queues).toHaveLength(1);
	expect(await tiersOf(late)).toEqual(['all']);
	// nobody is left in the other one
	const [tierB] = await sql(`SELECT status FROM mklounge_queues WHERE tier = ? ORDER BY id DESC LIMIT 1`, [TIER.B]);
	expect(tierB.status).toBe('cancelled');
	// told once, even though the queue it left is gone with it
	const released = await sql(`SELECT content FROM mklounge_discord_log WHERE content LIKE '%has been removed%'`);
	expect(released).toHaveLength(1);
	expect(released[0].content).toContain(late.name + ' has been removed from the mogi (joined another mogi) -- 0 players');
	await sql(`DELETE FROM mklounge_settings WHERE name IN ('discord_enabled', 'discord_dry_run')`);
});

test('the tier channel is told once that a mogi has started, whether it votes or skips the vote', async () => {
	const players = await createPlayers(5);
	await sql(`INSERT INTO mklounge_settings (name, value) VALUES ('discord_enabled', 1), ('discord_dry_run', 1) ON DUPLICATE KEY UPDATE value = 1`);
	const started = () => sql(`SELECT content FROM mklounge_discord_log WHERE content LIKE '%has started%' ORDER BY id`);
	const startAfterCountdown = async (lineup: Player[]) => {
		for (const player of lineup) await join(player, 'all');
		await sql(`DELETE FROM mklounge_discord_log`);
		await sql(`UPDATE mklounge_queues SET locked_at = NOW() - INTERVAL 1 HOUR WHERE status = 'locked'`);
		await lineup[0].post('tiers.php');
		await lineup[0].post('tiers.php');
		return started();
	};
	try {
		let posts = await startAfterCountdown(players.slice(0, 4));
		expect(posts).toHaveLength(1);
		expect(posts[0].content).toContain('**This mogi has started** -- 4 players');
		expect(posts[0].content).toContain('`Mogi List`');
		for (const player of players.slice(0, 4)) expect(posts[0].content).toContain(player.name + ']');
		expect(posts[0].content).toContain('Voting ends');
		expect(posts[0].content).not.toContain('@here');

		await sql(`UPDATE mklounge_queues SET status = 'cancelled' WHERE status NOT IN ('cancelled', 'finished')`);
		await sql(`UPDATE mklounge_queue_members SET dropped_at = NOW() WHERE dropped_at IS NULL`);
		// five players can only race FFA, so there is no vote to wait for
		posts = await startAfterCountdown(players);
		expect(posts).toHaveLength(1);
		expect(posts[0].content).toContain('**This mogi has started** -- 5 players');
		expect(posts[0].content).not.toContain('Voting ends');
	}
	finally {
		await sql(`DELETE FROM mklounge_settings WHERE name IN ('discord_enabled', 'discord_dry_run')`);
	}
});

test('two lineups that share players and fill up together: one gathers, the other goes on waiting', async () => {
	test.setTimeout(120_000);
	const [shared1, shared2, all1, all2, b1, b2] = await createPlayers(6);
	for (let round = 0; round < 6; round++) {
		await sql(`UPDATE mklounge_queues SET status = 'cancelled' WHERE status NOT IN ('cancelled', 'finished')`);
		await sql(`UPDATE mklounge_queue_members SET dropped_at = NOW() WHERE dropped_at IS NULL`);
		for (const player of [shared1, shared2]) {
			await join(player, 'all');
			await join(player, 'B');
		}
		await join(all1, 'all');
		await join(b1, 'B');

		// half of the rounds start from the same line, the others as they come
		const release = (round % 2) ? null : await holdLock('mkpc-lounge-lineups');
		const requests = [
			join(all2, 'all'), join(b2, 'B'),
			...[shared1, shared2, all1, b1].flatMap(p => [p.post('poll.php'), p.post('status.php')]),
		];
		if (release) {
			await new Promise(resolve => setTimeout(resolve, 700));
			expect(await tiersOf(all2)).toEqual([]);
			await release();
		}
		const [inAll, inB] = await Promise.all(requests);
		expect(inAll.error).toBeUndefined();
		expect(inB.error).toBeUndefined();

		await expectNobodyInTwoLineups();
		const queues = await sql(
			`SELECT q.status, COUNT(*) AS n FROM mklounge_queues q JOIN mklounge_queue_members m ON m.queue = q.id AND m.dropped_at IS NULL
			 WHERE q.status IN ('open', 'locked') GROUP BY q.id ORDER BY n`);
		expect(queues.map((q: any) => [q.status, Number(q.n)])).toEqual([['open', 2], ['locked', 4]]);
		expect((await tiersOf(shared1))).toEqual(await tiersOf(shared2));
	}
	for (const player of [shared1, shared2]) expect(await strikesOf(player)).toBe(0);
});

test('players joining, leaving, answering and polling all at once never end up in two lineups', async () => {
	test.setTimeout(120_000);
	const players = await createPlayers(7);
	await sql(`INSERT INTO mklounge_settings (name, value) VALUES ('drop_delay_seconds', 0) ON DUPLICATE KEY UPDATE value = 0`);
	for (let round = 0; round < 5; round++) {
		await Promise.all(players.flatMap((player, i) => [
			(async () => {
				await join(player, (i + round) % 2 ? 'all' : 'B');
				if (i % 3 === 0) await player.post('leave.php');
				await join(player, (i + round) % 2 ? 'B' : 'all');
			})(),
			player.post('status.php'), player.post('poll.php'), player.post('confirm.php'),
		]));
		await expectNobodyInTwoLineups();
		await sql(`UPDATE mklounge_queues SET status = 'cancelled' WHERE status NOT IN ('cancelled', 'finished')`);
		await sql(`UPDATE mklounge_queue_members SET dropped_at = NOW() WHERE dropped_at IS NULL`);
	}
	for (const player of players) expect(await strikesOf(player)).toBe(0);
});

test('silence in three queues that have not gathered removes the player from all of them, free of charge, and a sign of life in one counts for all', async () => {
	const [player, witness, second] = await createPlayers(3);
	await sql(`UPDATE mklounge_players SET mmr = 1100 WHERE player = ?`, [player.id]);
	for (const tier of ['all', 'B', 'A']) await join(player, tier);
	expect(await tiersOf(player)).toEqual(['all', 'B', 'A']);

	await age(player, 'last_heartbeat', 3600);
	await sql(`UPDATE mklounge_queue_members SET last_heartbeat = NOW() WHERE player = ? AND dropped_at IS NULL LIMIT 1`, [player.id]);
	await witness.post('tiers.php');
	expect(await tiersOf(player)).toEqual(['all', 'B', 'A']);

	// either page's poll answers for all of them
	for (const endpoint of ['poll.php', 'status.php']) {
		await age(player, 'last_heartbeat', 60);
		await player.post(endpoint);
		const [stale] = await sql(`SELECT COUNT(*) AS n FROM mklounge_queue_members WHERE player = ? AND dropped_at IS NULL
			AND last_heartbeat < NOW() - INTERVAL 30 SECOND`, [player.id]);
		expect(Number(stale.n), endpoint).toBe(0);
	}

	await age(player, 'last_heartbeat', 3600);
	await Promise.all([witness.post('tiers.php'), second.post('tiers.php')]);
	expect(await tiersOf(player)).toEqual([]);
	expect(await strikesOf(player)).toBe(0);
	const events = await sql(`SELECT event, data FROM mklounge_events WHERE player = ? AND event IN ('strike', 'queue_dropped', 'banned') ORDER BY id`, [player.id]);
	expect(events.map((e: any) => e.event)).toEqual(['queue_dropped', 'queue_dropped', 'queue_dropped']);
	for (const event of events) expect(JSON.parse(event.data)).toMatchObject({ reason: 'afk', status: 'open' });
});

test('silence in a lineup that has gathered costs a strike', async () => {
	const players = await createPlayers(5);
	const [silent, witness] = players;
	for (const player of players.slice(0, 4)) await join(player, 'all');
	const gathered = await join(players[4], 'all');
	expect(gathered.queue.status).toBe('locked');

	await age(silent, 'last_heartbeat', 3600);
	await witness.post('tiers.php');
	expect(await tiersOf(silent)).toEqual([]);
	expect(await strikesOf(silent)).toBe(1);
	const events = await sql(`SELECT event, queue, data FROM mklounge_events WHERE player = ? AND event IN ('strike', 'queue_dropped') ORDER BY id`, [silent.id]);
	expect(events.map((e: any) => [e.event, e.queue])).toEqual([['queue_dropped', gathered.queue.id], ['strike', gathered.queue.id]]);
	expect(JSON.parse(events[0].data)).toMatchObject({ reason: 'afk', status: 'locked' });
	expect(JSON.parse(events[1].data)).toMatchObject({ reason: 'afk' });
	for (const player of players.slice(1)) expect(await strikesOf(player)).toBe(0);
});

test('"still there?" is asked and answered once for every queue', async () => {
	const [player, witness] = await createPlayers(2);
	await join(player, 'all');
	await age(player, 'confirmed_at', 650);
	// picking another tier is an answer
	const joined = await join(player, 'B');
	expect(joined.queues.map((q: any) => q.confirm_due)).toEqual([false, false]);

	await age(player, 'confirmed_at', 650);
	const confirmed = await player.post('confirm.php');
	expect(confirmed.queues.map((q: any) => q.confirm_due)).toEqual([false, false]);

	await age(player, 'confirmed_at', 3600);
	await witness.post('tiers.php');
	expect(await tiersOf(player)).toEqual([]);
	expect(await strikesOf(player)).toBe(0);
});

test('the half-hourly Discord reminder calls for a player once, not once per tier', async () => {
	const [player, other] = await createPlayers(2);
	await join(player, 'all');
	await join(player, 'B');
	await sql(`INSERT INTO mklounge_settings (name, value) VALUES ('discord_enabled', 1), ('discord_dry_run', 1) ON DUPLICATE KEY UPDATE value = 1`);
	const pings = async () => {
		await sql(`UPDATE mklounge_queues SET opened_at = NOW() - INTERVAL 1 HOUR, discord_here_at = NULL WHERE status = 'open'`);
		await sql(`DELETE FROM mklounge_discord_log`);
		await other.post('tiers.php');
		return (await sql(`SELECT id FROM mklounge_discord_log WHERE content LIKE '%@here%'`)).length;
	};
	expect(await pings()).toBe(1);
	await join(other, 'B');
	expect(await pings()).toBe(2);
});

async function openLounge(page, player: Player, english: boolean) {
	await page.request.post(BASE_URL + '/api/testcode.php', { form: { pseudo: player.name, code: LOUNGE_BOT_PASSWORD } });
	await page.context().addCookies([{ name: 'language', value: english ? '1' : '0', url: BASE_URL }]);
	await page.goto(BASE_URL + '/lounge.php');
}

test('the waiting screen shows every queue, lets the player join another and drop one', async ({ page }) => {
	const [player, ...others] = await createPlayers(5);
	await openLounge(page, player, true);
	await page.locator('#lounge-tiers .lounge-tier-join').first().click();
	const waiting = page.locator('#lounge-queueup');
	const mine = waiting.locator('.lounge-myqueue');
	const otherTiers = page.locator('#lounge-othertiers .lounge-tier');
	await expect(waiting.locator('h2')).toHaveText('Tier All');
	await expect(mine).toHaveCount(0);
	await expect(otherTiers).toHaveCount(1);
	await otherTiers.locator('.lounge-tier-join').click();

	await expect(mine).toHaveCount(2);
	await expect(waiting.locator('h2')).toHaveText('Tier B');
	await expect(otherTiers).toHaveCount(0);
	await age(player, 'joined_at', 60);
	await mine.filter({ hasText: 'Tier All' }).click();
	await expect(waiting.locator('h2')).toHaveText('Tier All');
	// and the choice outlives the next polls
	await page.waitForTimeout(4000);
	await expect(waiting.locator('h2')).toHaveText('Tier All');
	await expect(waiting.locator('.lounge-drop')).toHaveText('Drop Tier All');
	await waiting.locator('.lounge-drop').click();
	await expect(waiting.locator('h2')).toHaveText('Tier B');
	await expect(mine).toHaveCount(0);
	expect(await tiersOf(player)).toEqual(['B']);

	await page.locator('#lounge-othertiers .lounge-tier-join').click();
	await expect(mine).toHaveCount(2);
	for (const other of others.slice(0, 3)) await join(other, 'B');
	await expect(waiting.locator('.lounge-released')).toContainText('you are playing: Tier B', { timeout: 10000 });
	await expect(waiting.locator('.lounge-released')).toContainText('no longer queued in Tier All, with no penalty');
	await expect(waiting.locator('h2')).toHaveText('Tier B');
	await expect(mine).toHaveCount(0);
	await expect(otherTiers).toHaveCount(0);
	await expect(waiting.locator('.lounge-drop')).toHaveCount(0);
});

test('on a phone, in French, the waiting screen fits with several queues', async ({ page }) => {
	const [player] = await createPlayers(1);
	await sql(`UPDATE mklounge_players SET mmr = 1100 WHERE player = ?`, [player.id]);
	await join(player, 'all');
	await join(player, 'B');
	await page.setViewportSize({ width: 360, height: 640 });
	await openLounge(page, player, false);
	await expect(page.locator('.lounge-myqueue')).toHaveCount(2);
	await expect(page.locator('.lounge-othertiers-title')).toHaveText('S\'inscrire aussi dans un autre tier');
	await expect(page.locator('#lounge-othertiers .lounge-tier')).toHaveCount(1);
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});
