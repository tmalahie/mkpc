import { test, expect } from '@playwright/test';
import { sql, holdLock } from './helpers/db';
import { LOUNGE_KEY_MIN, createLoungeBots, serializeLoungeSpec, loungeBotName, loungeBotPattern, LOUNGE_BOT_PASSWORD } from './helpers/lounge';

// lounge_tick() only runs for a logged-in caller, so the tick that finishes the match has
// to come from a real session.
async function login(page, pseudo = 'wargor', code = 'aaaa') {
	const res = await page.request.post('/api/testcode.php', { form: { pseudo, code } });
	expect(Number(await res.text())).toBeGreaterThan(0);
	for (const header of res.headersArray().filter(h => h.name.toLowerCase() === 'set-cookie')) {
		const [name, value] = header.value.split(';')[0].split('=');
		await page.context().addCookies([{ name, value, domain: '127.0.0.1', path: '/' }]);
	}
}

// A queue is staged as "launching" so lounge_tick(), which sweeps every launched queue
// regardless of who is polling, cannot finish a half-built match. Publishing is the last
// step, once the standings and race count are all in place.
async function publish(key: number) {
	await sql(`UPDATE mklounge_queues SET status = 'launched' WHERE privgame_key = ?`, [key]);
}

async function tick(page) {
	const res = await page.request.post('/api/lounge/tiers.php');
	const body = await res.json();
	expect(body.error).toBeUndefined();
}

// Drives a lounge match to completion and checks the rating pass. The match is staged
// directly in the database because playing 12 real races is not something an e2e test can
// do; everything from lounge_tick() onwards is the real code path.
//
// Serial, and in one file: lounge_tick() processes every launched queue, not just the
// caller's, so a tick fired by one of these tests finishes the others' matches too. Split
// across files they run in parallel workers and finish each other's half-staged matches.
test.describe.configure({ mode: 'serial' });
serializeLoungeSpec();

const PRIVGAME_KEY = LOUNGE_KEY_MIN;
const BOTS = loungeBotPattern('mmr');

test('a finished FFA match rates every player', async ({ page }) => {
	const [tier]: any = await sql(`SELECT id FROM mklounge_tiers WHERE code = 'all'`);
	expect(tier).toBeTruthy();

	// four fresh accounts, so everyone starts on the default rating
	const players = await createLoungeBots(4, 'mmr');

	const queue: any = await sql(
		`INSERT INTO mklounge_queues (season, tier, status, privgame_key, launched_at)
		 VALUES (1, ?, 'launching', ?, NOW())`,
		[tier.id, PRIVGAME_KEY]
	);
	await sql(
		`INSERT INTO mklounge_matches (queue, season, tier, privgame_key, mode)
		 VALUES (?, 1, ?, ?, 'FFA')`,
		[queue.insertId, tier.id, PRIVGAME_KEY]
	);
	const [match]: any = await sql(`SELECT id FROM mklounge_matches WHERE privgame_key = ?`, [PRIVGAME_KEY]);

	// distinct cumulative scores, so the finishing order is unambiguous
	const scores = [120, 90, 60, 30];
	for (let i = 0; i < players.length; i++) {
		await sql(`INSERT INTO mklounge_match_players (\`match\`, player) VALUES (?, ?)`, [match.id, players[i]]);
		await sql(`INSERT INTO mkgamerank (game, player, pts) VALUES (?, ?, ?)`, [PRIVGAME_KEY, players[i], scores[i]]);
	}
	// past any plausible LOUNGE_RACES_PER_MATCH, so the tick finishes the match
	await sql(`INSERT INTO mkgamedata (game, aRaceCount, raceCount) VALUES (?, 999, 999)`, [PRIVGAME_KEY]);
	await publish(PRIVGAME_KEY);

	// lounge_tick() runs on this endpoint; it is what finishes the match and rates it
	await login(page);
	await tick(page);

	const rows: any[] = await sql(
		`SELECT j.nom, mp.final_position, mp.mmr_before, mp.mmr_after, mp.mmr_delta
		 FROM mklounge_match_players mp
		 JOIN mkjoueurs j ON j.id = mp.player
		 WHERE mp.\`match\` = ? ORDER BY mp.final_position`,
		[match.id]
	);
	expect(rows).toHaveLength(4);

	// everyone started level, so the pairwise result is symmetric around the middle
	expect(rows.map(r => r.final_position)).toEqual([1, 2, 3, 4]);
	expect(rows.map(r => Math.round(r.mmr_before))).toEqual([600, 600, 600, 600]);
	expect(rows.map(r => Math.round(r.mmr_delta))).toEqual([41, 14, -14, -41]);
	expect(rows.map(r => Math.round(r.mmr_after))).toEqual([641, 614, 586, 559]);

	// no rating is created or destroyed when nobody is against the floor
	const sum = rows.reduce((acc, r) => acc + Number(r.mmr_delta), 0);
	expect(Math.abs(sum)).toBeLessThan(1e-9);

	// the season record follows the match
	const season: any[] = await sql(
		`SELECT j.nom, p.mmr, p.peak_mmr, p.games, p.wins FROM mklounge_players p
		 JOIN mkjoueurs j ON j.id = p.player WHERE j.nom LIKE ? ORDER BY p.mmr DESC`,
		[BOTS]
	);
	expect(season).toHaveLength(4);
	expect(Math.round(season[0].mmr)).toBe(641);
	expect(Math.round(season[0].peak_mmr)).toBe(641);
	expect(season.map(r => r.games)).toEqual([1, 1, 1, 1]);
	// a win is a mogi the player's rating went up in, as on Lorenzi: second place counts too
	expect(season.map(r => r.wins)).toEqual([1, 1, 0, 0]);

	const [queueRow]: any = await sql(`SELECT status FROM mklounge_queues WHERE privgame_key = ?`, [PRIVGAME_KEY]);
	expect(queueRow.status).toBe('finished');
});

test('rating is idempotent when the tick runs again', async ({ page }) => {
	const before: any[] = await sql(
		`SELECT p.player, p.mmr, p.games FROM mklounge_players p
		 JOIN mkjoueurs j ON j.id = p.player WHERE j.nom LIKE ? ORDER BY p.player`,
		[BOTS]
	);
	expect(before.length).toBe(4);

	await login(page);
	await tick(page);

	const after: any[] = await sql(
		`SELECT p.player, p.mmr, p.games FROM mklounge_players p
		 JOIN mkjoueurs j ON j.id = p.player WHERE j.nom LIKE ? ORDER BY p.player`,
		[BOTS]
	);
	expect(after).toEqual(before);
});

test('the floor stops a rating going negative', async ({ page }) => {
	const [tier]: any = await sql(`SELECT id FROM mklounge_tiers WHERE code = 'all'`);
	const key = PRIVGAME_KEY + 1;

	const ids: any[] = await sql(`SELECT id FROM mkjoueurs WHERE nom LIKE ? ORDER BY id`, [BOTS]);
	const players = ids.map(r => r.id);
	// park the eventual last-placed player just above zero
	await sql(`UPDATE mklounge_players SET mmr = 3 WHERE player = ?`, [players[3]]);

	const queue: any = await sql(
		`INSERT INTO mklounge_queues (season, tier, status, privgame_key, launched_at)
		 VALUES (1, ?, 'launching', ?, NOW())`,
		[tier.id, key]
	);
	await sql(
		`INSERT INTO mklounge_matches (queue, season, tier, privgame_key, mode) VALUES (?, 1, ?, ?, 'FFA')`,
		[queue.insertId, tier.id, key]
	);
	const [match]: any = await sql(`SELECT id FROM mklounge_matches WHERE privgame_key = ?`, [key]);
	const scores = [120, 90, 60, 30];
	for (let i = 0; i < players.length; i++) {
		await sql(`INSERT INTO mklounge_match_players (\`match\`, player) VALUES (?, ?)`, [match.id, players[i]]);
		await sql(`INSERT INTO mkgamerank (game, player, pts) VALUES (?, ?, ?)`, [key, players[i], scores[i]]);
	}
	await sql(`INSERT INTO mkgamedata (game, aRaceCount, raceCount) VALUES (?, 999, 999)`, [key]);
	await publish(key);

	await login(page);
	await tick(page);

	const [last]: any = await sql(
		`SELECT mmr_before, mmr_after, mmr_delta FROM mklounge_match_players
		 WHERE \`match\` = ? AND player = ?`,
		[match.id, players[3]]
	);
	expect(Number(last.mmr_before)).toBeCloseTo(3, 6);
	expect(Number(last.mmr_after)).toBe(0);
	// clamped, so the loss is only what was left rather than the full computed drop
	expect(Number(last.mmr_delta)).toBeCloseTo(-3, 6);

	const [seasonRow]: any = await sql(`SELECT mmr FROM mklounge_players WHERE player = ?`, [players[3]]);
	expect(Number(seasonRow.mmr)).toBe(0);

});

// Stages a launched mogi that is past its join window, with `joined` of its bots actually
// in the room. Returns the queue id, the match id and the full bot list.
async function stageLaunchedMatch(tag: string, key: number, bots: number, joined: number, races: number) {
	const [tier]: any = await sql(`SELECT id FROM mklounge_tiers WHERE code='all'`);
	const players = await createLoungeBots(bots, tag);
	const q: any = await sql(
		`INSERT INTO mklounge_queues (season, tier, status, privgame_key, launched_at)
		 VALUES (1, ?, 'launching', ?, NOW() - INTERVAL 10 MINUTE)`, [tier.id, key]);
	await sql(`INSERT INTO mklounge_matches (queue, season, tier, privgame_key, mode) VALUES (?, 1, ?, ?, 'FFA')`,
		[q.insertId, tier.id, key]);
	for (const player of players)
		await sql(`INSERT INTO mklounge_queue_members (queue, player) VALUES (?, ?)`, [q.insertId, player]);
	const [m]: any = await sql(`SELECT id FROM mklounge_matches WHERE privgame_key = ?`, [key]);
	for (const player of players)
		await sql(`INSERT INTO mklounge_match_players (\`match\`, player) VALUES (?, ?)`, [m.id, player]);
	await sql(`INSERT INTO mkgameoptions (id, rules, public) VALUES (?, ?, 0)`,
		[key, JSON.stringify({ minPlayers: bots, maxPlayers: bots, raceLimit: 12, lounge: 1 })]);
	if (races)
		await sql(`INSERT INTO mkgamedata (game, aRaceCount, raceCount) VALUES (?, ?, ?)`, [key, races, races]);
	// the room only exists while the mogi is alive; `mariokart` is a MEMORY table
	if (joined) {
		const room: any = await sql(`INSERT INTO mariokart (map, time, cup, mode, link) VALUES (-1, ?, 0, 0, ?)`,
			[Math.floor(Date.now() / 1000), key]);
		for (const player of players.slice(0, joined))
			await sql(`INSERT INTO mkplayers (id, course, team, finaltime, finalts) VALUES (?, ?, -1, 0, 0)`,
				[player, room.insertId]);
	}
	await publish(key);
	return { queueId: q.insertId, matchId: m.id, players };
}

async function rulesOf(key: number) {
	const [row]: any = await sql(`SELECT rules FROM mkgameoptions WHERE id = ?`, [key]);
	return JSON.parse(row.rules);
}

// Rule 4da penalises the player who did not turn up, not the rest of the lineup. Before this,
// minPlayers was pinned to the lineup size, so one absentee left everyone else stuck on
// "waiting for players" and the whole mogi was voided.
test('a partial lineup still plays, and only the absentee is struck', async ({ page }) => {
	await login(page);
	const key = LOUNGE_KEY_MIN + 20;
	const { queueId, players } = await stageLaunchedMatch('noshow', key, 4, 3, 0);

	await tick(page);

	const [queue]: any = await sql(`SELECT status FROM mklounge_queues WHERE id = ?`, [queueId]);
	expect(queue.status).toBe('launched');
	// the room now only needs the three who are in it, and a bot stands in for the fourth
	// so the field - and the point distribution built for it - keeps its size
	const rules = await rulesOf(key);
	expect(rules.minPlayers).toBe(3);
	expect(rules.cpu).toBe(1);

	const absentee = players[3];
	const [struck]: any = await sql(`SELECT strikes FROM mklounge_players WHERE player = ?`, [absentee]);
	expect(struck.strikes).toBe(1);
	const active: any = await sql(
		`SELECT player FROM mklounge_queue_members WHERE queue = ? AND dropped_at IS NULL`, [queueId]);
	expect(active.map((r: any) => r.player).sort()).toEqual(players.slice(0, 3).sort());
});

// "si un joueur est déconnecté durant la partie [...] il est remplacé par un bot" - the mogi
// carries on without the player who walked out. Whether that costs a strike depends on how
// many races they end up missing, which is only known once the mogi is over.
test('a player who walks out mid-mogi is replaced, and not struck yet', async ({ page }) => {
	await login(page);
	const key = LOUNGE_KEY_MIN + 23;
	const { queueId, players } = await stageLaunchedMatch('walkout', key, 4, 4, 5);

	// one of them leaves the room five races in
	await sql(`DELETE FROM mkplayers WHERE id = ?`, [players[3]]);
	await tick(page);

	const [queue]: any = await sql(`SELECT status FROM mklounge_queues WHERE id = ?`, [queueId]);
	expect(queue.status).toBe('launched');

	const rules = await rulesOf(key);
	expect(rules.minPlayers).toBe(3);
	expect(rules.cpu).toBe(1);

	const [state]: any = await sql(`SELECT strikes FROM mklounge_players WHERE player = ?`, [players[3]]);
	expect(state?.strikes ?? 0).toBe(0);
	const [row]: any = await sql(
		`SELECT strike_reason FROM mklounge_match_players mp
		 JOIN mklounge_matches m ON m.id = mp.\`match\`
		 WHERE m.privgame_key = ? AND mp.player = ?`, [key, players[3]]);
	expect(row.strike_reason).toBeNull();
});

// "Normalement quand tu drop + de 4 races t'as -25 + 1 strike" and "tu ne peux pas recevoir
// deux strikes non plus": however many times a player leaves and comes back, the mogi ends
// with at most one strike for them, and none unless they missed more than 4 races.
test('leaving and coming back is judged on the races missed once the mogi is over', async ({ page }) => {
	await login(page);
	const key = LOUNGE_KEY_MIN + 140;
	const { matchId, players } = await stageLaunchedMatch('comeback', key, 4, 4, 2);
	const [steady, other, light, heavy] = players;
	const [room]: any = await sql(`SELECT id FROM mariokart WHERE link = ?`, [key]);
	const setRaces = (n: number) => sql(`UPDATE mkgamedata SET aRaceCount = ?, raceCount = ? WHERE game = ?`, [n, n, key]);
	const leave = (player: number) => sql(`DELETE FROM mkplayers WHERE id = ?`, [player]);
	const comeBack = (player: number) => sql(
		`INSERT INTO mkplayers (id, course, team, finaltime, finalts) VALUES (?, ?, -1, 0, 0)`, [player, room.id]);
	const strikesOf = async (player: number) => {
		const [row]: any = await sql(
			`SELECT COUNT(*) AS n FROM mklounge_strikes WHERE player = ? AND \`match\` = ?`, [player, matchId]);
		return Number(row.n);
	};

	// both of them leave twice and come back twice, a race 4 start included
	for (const [out, back] of [[2, 4], [6, 8]]) {
		await setRaces(out);
		await leave(light);
		await leave(heavy);
		await tick(page);
		await setRaces(back);
		await tick(page);
		expect(await strikesOf(light)).toBe(0);
		expect(await strikesOf(heavy)).toBe(0);
		await comeBack(light);
		await comeBack(heavy);
		await tick(page);
	}

	// what the race-end hook counted: 4 races missed for one, 6 for the other
	const attendance = [[steady, 12, 120], [other, 12, 90], [light, 8, 60], [heavy, 6, 30]];
	for (const [player, races, pts] of attendance) {
		await sql(`UPDATE mklounge_match_players SET races_played = ? WHERE \`match\` = ? AND player = ?`, [races, matchId, player]);
		await sql(`INSERT INTO mkgamerank (game, player, pts) VALUES (?, ?, ?)`, [key, player, pts]);
	}
	await setRaces(12);
	await tick(page);

	const rows: any[] = await sql(
		`SELECT mp.player, mp.mmr_penalty, mp.strike_reason, p.strikes FROM mklounge_match_players mp
		 JOIN mklounge_players p ON p.player = mp.player AND p.season = 1
		 WHERE mp.\`match\` = ? ORDER BY mp.final_position`, [matchId]);
	expect(rows.map(r => Math.round(r.mmr_penalty))).toEqual([0, 0, -10, -25]);
	expect(rows.map(r => r.strike_reason)).toEqual([null, null, null, 'disconnect']);
	expect(rows.map(r => r.strikes)).toEqual([0, 0, 0, 1]);
	expect(await strikesOf(heavy)).toBe(1);

	// and the tick that runs again finds nothing left to strike
	await tick(page);
	expect(await strikesOf(heavy)).toBe(1);
	expect(await strikesOf(light)).toBe(0);
});

// Abandoned is not voided by anyone: it rates nobody, so it strikes nobody either.
test('a walkout in a mogi abandoned before its end is not struck', async ({ page }) => {
	await login(page);
	const key = LOUNGE_KEY_MIN + 118;
	const { queueId, matchId, players } = await stageLaunchedMatch('gracewalk', key, 4, 4, 2);

	await sql(`DELETE FROM mkplayers WHERE id = ?`, [players[3]]);
	await tick(page);
	const [queue]: any = await sql(`SELECT status FROM mklounge_queues WHERE id = ?`, [queueId]);
	expect(queue.status).toBe('launched');

	// the room is gone, so the mogi is abandoned
	await sql(`DELETE FROM mkplayers WHERE id IN (?)`, [players]);
	await sql(`DELETE FROM mariokart WHERE link = ?`, [key]);
	await tick(page);

	const [abandoned]: any = await sql(`SELECT status FROM mklounge_queues WHERE id = ?`, [queueId]);
	expect(abandoned.status).toBe('cancelled');
	const [cleared]: any = await sql(
		`SELECT strike_reason FROM mklounge_match_players WHERE \`match\` = ? AND player = ?`, [matchId, players[3]]);
	expect(cleared.strike_reason).toBeNull();
	const struck: any = await sql(`SELECT id FROM mklounge_strikes WHERE player = ?`, [players[3]]);
	expect(struck).toEqual([]);
});

// A race nobody can finish makes the game restart it, which empties the room for everyone at
// once. That is the room being reset, not the whole lineup walking out.
test('a room emptied for everyone at once strikes nobody', async ({ page }) => {
	await login(page);
	const key = LOUNGE_KEY_MIN + 71;
	const { players } = await stageLaunchedMatch('roomreset', key, 4, 4, 3);

	await sql(`DELETE FROM mkplayers WHERE id IN (?)`, [players]);
	await tick(page);

	const struck: any = await sql(
		`SELECT player FROM mklounge_players WHERE player IN (?) AND strikes > 0`, [players]);
	expect(struck).toEqual([]);
	const reasons: any = await sql(
		`SELECT mp.strike_reason FROM mklounge_match_players mp
		 JOIN mklounge_matches m ON m.id = mp.\`match\`
		 WHERE m.privgame_key = ? AND mp.strike_reason IS NOT NULL`, [key]);
	expect(reasons).toEqual([]);
});

// "si tu as rate plus de 4 courses tu prends -25, si tu as joue au moins 8 courses mais rate
// au moins une tu prends -10". The bot races in the absentee's place, so they are rated on the
// result it produced and the absence is charged on top of it - rather than going unrated,
// which would pay better than turning up.
test('an absence is charged on top of the rating the bot earned', async ({ page }) => {
	const [tier]: any = await sql(`SELECT id FROM mklounge_tiers WHERE code = 'all'`);
	const key = LOUNGE_KEY_MIN + 24;
	const players = await createLoungeBots(4, 'absent');

	const queue: any = await sql(
		`INSERT INTO mklounge_queues (season, tier, status, privgame_key, launched_at)
		 VALUES (1, ?, 'launching', ?, NOW())`, [tier.id, key]);
	await sql(`INSERT INTO mklounge_matches (queue, season, tier, privgame_key, mode)
	           VALUES (?, 1, ?, ?, 'FFA')`, [queue.insertId, tier.id, key]);
	const [match]: any = await sql(`SELECT id FROM mklounge_matches WHERE privgame_key = ?`, [key]);

	// same finishing order as the plain FFA match above, so the deltas are the same 41/14/-14/-41
	// and the only difference on the board is what the absences cost
	const scores = [120, 90, 60, 30];
	const attendance = [12, 12, 11, 3];
	for (let i = 0; i < players.length; i++) {
		await sql(`INSERT INTO mklounge_match_players (\`match\`, player, races_played) VALUES (?, ?, ?)`,
			[match.id, players[i], attendance[i]]);
		await sql(`INSERT INTO mkgamerank (game, player, pts) VALUES (?, ?, ?)`, [key, players[i], scores[i]]);
	}
	await sql(`INSERT INTO mkgamedata (game, aRaceCount, raceCount) VALUES (?, 999, 999)`, [key]);
	await publish(key);

	await login(page);
	await tick(page);

	const rows: any[] = await sql(
		`SELECT mp.races_played, mp.mmr_penalty, mp.mmr_delta FROM mklounge_match_players mp
		 WHERE mp.\`match\` = ? ORDER BY mp.final_position`, [match.id]);
	expect(rows.map(r => r.races_played)).toEqual([12, 12, 11, 3]);
	// nothing for the two who raced it all, -10 for one missed race, -25 for missing a third of it
	expect(rows.map(r => r.mmr_penalty === null ? null : Math.round(r.mmr_penalty))).toEqual([0, 0, -10, -25]);
	expect(rows.map(r => Math.round(r.mmr_delta))).toEqual([41, 14, -24, -66]);

	// "tu es censé recevoir un strike à partir du moment où tu prends une pénalité" - the -25
	// one, that is: missing a single race costs MMR and nothing more
	const struck: any[] = await sql(
		`SELECT mp.strike_reason, p.strikes FROM mklounge_match_players mp
		 JOIN mklounge_players p ON p.player = mp.player AND p.season = 1
		 WHERE mp.\`match\` = ? ORDER BY mp.final_position`, [match.id]);
	expect(struck.map(r => r.strike_reason)).toEqual([null, null, null, 'disconnect']);
	expect(struck.map(r => r.strikes)).toEqual([0, 0, 0, 1]);

	// the profile's match list tells the result apart from the penalty, as Lorenzi does
	const mine = async (player: number) => {
		await page.goto('/lounge.php?tab=leaderboard&player=' + player);
		const cell = page.locator('.lounge-match-mine').first();
		await expect(cell).toBeVisible();
		return cell;
	};
	const absent = await mine(players[3]);
	await expect(absent.locator('.lounge-delta')).toHaveText('-41');
	await expect(absent.locator('.lounge-results-penalty')).toHaveText('(-25)');
	const present = await mine(players[0]);
	await expect(present.locator('.lounge-delta')).toHaveText('+41');
	await expect(present.locator('.lounge-results-penalty')).toHaveCount(0);

	// and so do the profile's stats, as Lorenzi counts them: what was charged on top of a
	// mogi neither makes it a loss nor is part of its biggest gain or loss
	const stats = async (player: number) =>
		(await (await page.request.post('/api/lounge/player.php', { form: { player: String(player) } })).json()).player.stats;
	expect(await stats(players[3])).toMatchObject({ max_loss: -41 });
	const editor = (form: Record<string, string>) =>
		page.request.post('/api/lounge/edit-match.php', { form: { match: String(match.id), ...form } }).then(r => r.json());
	const { text } = await editor({ action: 'load' });
	expect((await editor({ action: 'save', text, ['adjust_' + players[0]]: '-60' })).saved).toBe(true);
	const [charged]: any = await sql(
		`SELECT p.wins, mp.mmr_after - mp.mmr_before AS moved FROM mklounge_players p
		 JOIN mklounge_match_players mp ON mp.player = p.player AND mp.\`match\` = ?
		 WHERE p.player = ? AND p.season = 1`, [match.id, players[0]]);
	expect(Number(charged.moved)).toBeLessThan(0);
	expect(charged.wins).toBe(1);
	expect(await stats(players[0])).toMatchObject({ max_gain: 41, max_loss: 0 });
	const adjusted = await mine(players[0]);
	await expect(adjusted.locator('.lounge-delta')).toHaveText('+41');
	await expect(adjusted.locator('.lounge-results-adjust.is-down')).toHaveText('(-60)');
});

// The rule is a flat count - "plus de 4 courses ratees" - not a share of the mogi. Staff
// shorten races_per_match to test, and a third of a two-race mogi is one race: reading the
// threshold as a proportion charged the heavy penalty for missing a single race.
test('a short mogi charges the light penalty for one missed race', async ({ page }) => {
	const [tier]: any = await sql(`SELECT id FROM mklounge_tiers WHERE code = 'all'`);
	const key = LOUNGE_KEY_MIN + 25;
	const players = await createLoungeBots(4, 'shortmogi');
	// restored whatever happens: every other case in this file reads the default mogi length,
	// and a leaked override would rate them against the wrong one
	await sql(`INSERT INTO mklounge_settings (name, value) VALUES ('races_per_match', 2)
	           ON DUPLICATE KEY UPDATE value = VALUES(value)`);
	try {
	const queue: any = await sql(
		`INSERT INTO mklounge_queues (season, tier, status, privgame_key, launched_at)
		 VALUES (1, ?, 'launching', ?, NOW())`, [tier.id, key]);
	await sql(`INSERT INTO mklounge_matches (queue, season, tier, privgame_key, mode)
	           VALUES (?, 1, ?, ?, 'FFA')`, [queue.insertId, tier.id, key]);
	const [match]: any = await sql(`SELECT id FROM mklounge_matches WHERE privgame_key = ?`, [key]);

	const scores = [120, 90, 60, 30];
	const attendance = [2, 2, 1, 0];
	for (let i = 0; i < players.length; i++) {
		await sql(`INSERT INTO mklounge_match_players (\`match\`, player, races_played) VALUES (?, ?, ?)`,
			[match.id, players[i], attendance[i]]);
		await sql(`INSERT INTO mkgamerank (game, player, pts) VALUES (?, ?, ?)`, [key, players[i], scores[i]]);
	}
	await sql(`INSERT INTO mkgamedata (game, aRaceCount, raceCount) VALUES (?, 999, 999)`, [key]);
	await publish(key);

	await login(page);
	await tick(page);

	const rows: any[] = await sql(
		`SELECT mp.races_played, mp.mmr_penalty FROM mklounge_match_players mp
		 WHERE mp.\`match\` = ? ORDER BY mp.final_position`, [match.id]);
	expect(rows.map(r => r.races_played)).toEqual([2, 2, 1, 0]);
	// missing one of two races is still only one missed race, so it is the light penalty;
	// missing both is still under the threshold and stays light too
	expect(rows.map(r => Math.round(r.mmr_penalty))).toEqual([0, 0, -10, -10]);
	}
	finally {
		await sql(`DELETE FROM mklounge_settings WHERE name = 'races_per_match'`);
	}
});

// The room's raceLimit is fixed at launch and its players leave when it is reached, so a
// change of the setting mid-mogi must not leave the match waiting for races nobody will run.
test('a mogi ends at the length it was launched with', async ({ page }) => {
	const [tier]: any = await sql(`SELECT id FROM mklounge_tiers WHERE code = 'all'`);
	const key = LOUNGE_KEY_MIN + 66;
	const players = await createLoungeBots(4, 'launchlen');
	const queue: any = await sql(
		`INSERT INTO mklounge_queues (season, tier, status, privgame_key, launched_at)
		 VALUES (1, ?, 'launching', ?, NOW())`, [tier.id, key]);
	await sql(`INSERT INTO mklounge_matches (queue, season, tier, privgame_key, mode)
	           VALUES (?, 1, ?, ?, 'FFA')`, [queue.insertId, tier.id, key]);
	const [match]: any = await sql(`SELECT id FROM mklounge_matches WHERE privgame_key = ?`, [key]);
	const scores = [120, 90, 60, 30];
	for (let i = 0; i < players.length; i++) {
		await sql(`INSERT INTO mklounge_match_players (\`match\`, player, races_played) VALUES (?, ?, 1)`,
			[match.id, players[i]]);
		await sql(`INSERT INTO mkgamerank (game, player, pts) VALUES (?, ?, ?)`, [key, players[i], scores[i]]);
	}
	await sql(`INSERT INTO mkgameoptions (id, rules, public) VALUES (?, ?, 0)`,
		[key, JSON.stringify({ raceLimit: 1, lounge: 1 })]);
	await sql(`INSERT INTO mkgamedata (game, aRaceCount, raceCount) VALUES (?, 1, 1)`, [key]);
	await publish(key);

	await login(page);
	await tick(page);

	const [ended]: any = await sql(`SELECT ended_at, cancelled_reason FROM mklounge_matches WHERE id = ?`, [match.id]);
	expect(ended.ended_at).not.toBeNull();
	expect(ended.cancelled_reason).toBeNull();
});

// If the race-end hook never ran, every attendance is 0 - which must read as "we do not know
// how long the mogi was", not as "nobody turned up for any of it".
test('a mogi with no attendance recorded penalises nobody', async ({ page }) => {
	const [row]: any = await sql(
		`SELECT mmr_penalty FROM mklounge_match_players WHERE \`match\` =
		 (SELECT id FROM mklounge_matches WHERE privgame_key = ?) LIMIT 1`, [PRIVGAME_KEY]);
	expect(Math.round(row.mmr_penalty)).toBe(0);
});

// Two bots at most: a lineup of four still races with two of them in the room.
test('a lineup two players short still plays', async ({ page }) => {
	await login(page);
	const key = LOUNGE_KEY_MIN + 26;
	const { queueId } = await stageLaunchedMatch('twoshort', key, 4, 2, 0);

	await tick(page);

	const [queue]: any = await sql(`SELECT status FROM mklounge_queues WHERE id = ?`, [queueId]);
	expect(queue.status).toBe('launched');
	expect((await rulesOf(key)).minPlayers).toBe(2);
});

// One more absentee and it is voided - and voiding it costs the absentees more than an
// absence would have, since the rest of the lineup came for nothing. Nobody else is rated.
test('a lineup too small to race is voided instead, at the absentees\' expense', async ({ page }) => {
	await login(page);
	const key = LOUNGE_KEY_MIN + 21;
	const { queueId, matchId, players } = await stageLaunchedMatch('small', key, 4, 1, 0);

	await tick(page);

	const [queue]: any = await sql(`SELECT status FROM mklounge_queues WHERE id = ?`, [queueId]);
	expect(queue.status).toBe('cancelled');
	const [match]: any = await sql(`SELECT cancelled_reason FROM mklounge_matches WHERE queue = ?`, [queueId]);
	expect(match.cancelled_reason).toBe('no_show');

	const rows: any = await sql(
		`SELECT mp.player, mp.mmr_before, mp.mmr_after, mp.mmr_penalty, mp.strike_reason, p.mmr, p.strikes,
			(SELECT COUNT(*) FROM mklounge_strikes s WHERE s.player = mp.player AND s.\`match\` = mp.\`match\`) AS strike_rows
		 FROM mklounge_match_players mp JOIN mklounge_players p ON p.player = mp.player AND p.season = 1
		 WHERE mp.\`match\` = ? ORDER BY mp.player`, [matchId]);
	const present = rows.find((r: any) => r.player === players[0]);
	expect(present.mmr_after).toBeNull();
	expect(Number(present.mmr)).toBe(600);
	expect(present.strikes).toBe(0);
	// "en cas de cancel c'est tjrs -50 + 2 strikes": the no-show strike plus one, not three
	for (const absent of rows.filter((r: any) => r.player !== players[0])) {
		expect(absent.strike_reason).toBe('no_show');
		expect(absent.strikes).toBe(2);
		expect(Number(absent.strike_rows)).toBe(2);
		expect(Number(absent.mmr_penalty)).toBe(-50);
		expect(Number(absent.mmr_after)).toBe(Number(absent.mmr_before) - 50);
		expect(Number(absent.mmr)).toBe(Number(absent.mmr_after));
	}
});

// Staff fix a rating the way Lorenzi lets them: a player's starting rating, or a compensation
// at one mogi - and every mogi played since is rated again from there, the other players'
// moves included.
test('editing a table recalculates every mogi played since', async ({ page }) => {
	const [tier]: any = await sql(`SELECT id FROM mklounge_tiers WHERE code = 'all'`);
	const [newcomer, rival] = await createLoungeBots(2, 'edit');
	const rateMogi = async (key: number, scores: number[]) => {
		const q: any = await sql(
			`INSERT INTO mklounge_queues (season, tier, status, privgame_key, launched_at)
			 VALUES (1, ?, 'launching', ?, NOW())`, [tier.id, key]);
		await sql(`INSERT INTO mklounge_matches (queue, season, tier, privgame_key, mode) VALUES (?, 1, ?, ?, 'FFA')`,
			[q.insertId, tier.id, key]);
		const [m]: any = await sql(`SELECT id FROM mklounge_matches WHERE privgame_key = ?`, [key]);
		for (let i = 0; i < 2; i++) {
			await sql(`INSERT INTO mklounge_match_players (\`match\`, player) VALUES (?, ?)`, [m.id, [newcomer, rival][i]]);
			await sql(`INSERT INTO mkgamerank (game, player, pts) VALUES (?, ?, ?)`, [key, [newcomer, rival][i], scores[i]]);
		}
		await sql(`INSERT INTO mkgamedata (game, aRaceCount, raceCount) VALUES (?, 999, 999)`, [key]);
		await publish(key);
		await tick(page);
		return m.id;
	};
	const row = async (matchId: number, player: number) => {
		const [r]: any = await sql(
			`SELECT mmr_before, mmr_after, mmr_delta, mmr_adjust FROM mklounge_match_players
			 WHERE \`match\` = ? AND player = ?`, [matchId, player]);
		return { before: Number(r.mmr_before), after: Number(r.mmr_after), delta: Number(r.mmr_delta), adjust: r.mmr_adjust };
	};
	const rating = async (player: number) => {
		const [r]: any = await sql(`SELECT mmr FROM mklounge_players WHERE player = ? AND season = 1`, [player]);
		return Number(r.mmr);
	};

	await login(page);
	const first = await rateMogi(LOUNGE_KEY_MIN + 27, [90, 30]);
	const second = await rateMogi(LOUNGE_KEY_MIN + 28, [30, 90]);
	const rivalSecondBefore = await row(second, rival);
	expect((await row(first, newcomer)).before).toBe(600);

	const api = async (request: any, form: Record<string, string>) => (await request.post(
		'/api/lounge/edit-match.php', { form })).json();
	const { text } = await api(page.request, { action: 'load', match: String(first) });
	// the table comes back as the text staff paste on Lorenzi
	expect(text).toBe(loungeBotName('edit', 1) + ' 90\n' + loungeBotName('edit', 2) + ' 30');
	const edit = (form: Record<string, string>, action = 'save') =>
		api(page.request, { action, match: String(first), text, ...form });

	// a preview shows the outcome and writes nothing
	const previewed = await edit({ ['placement_' + newcomer]: '800' }, 'preview');
	expect(previewed.match.players.find((p: any) => p.id === newcomer).mmr_before).toBe(800);
	expect((await row(first, newcomer)).before).toBe(600);

	// placed at 800 rather than the default 600
	expect((await edit({ ['placement_' + newcomer]: '800' })).saved).toBe(true);
	const firstAfter = await row(first, newcomer);
	expect(firstAfter.before).toBe(800);
	const secondAfter = await row(second, newcomer);
	expect(secondAfter.before).toBeCloseTo(firstAfter.after, 6);
	expect(await rating(newcomer)).toBeCloseTo(secondAfter.after, 6);
	// a higher-rated opponent beaten is worth more to the rival in the second mogi
	expect((await row(second, rival)).delta).toBeGreaterThan(rivalSecondBefore.delta);

	// a compensation lands on top of what the mogi gave, and carries on into the next one
	const rivalBefore = await rating(rival);
	await edit({ ['adjust_' + rival]: '20' });
	expect(Number((await row(first, rival)).adjust)).toBe(20);
	expect((await row(second, rival)).before).toBeCloseTo((await row(first, rival)).after, 6);
	expect(await rating(rival)).toBeGreaterThan(rivalBefore);
	// the editor shows it rounded and sends every field back: left as it was, it keeps its
	// exact value
	await sql(`UPDATE mklounge_match_players SET mmr_adjust = 19.678736 WHERE \`match\` = ? AND player = ?`, [first, rival]);
	await edit({ ['adjust_' + rival]: '20' });
	expect(Number((await row(first, rival)).adjust)).toBeCloseTo(19.678736, 6);

	// the scores themselves can be corrected: the rival won the first mogi after all
	await api(page.request, { action: 'save', match: String(first),
		text: loungeBotName('edit', 1) + ' 30\n' + loungeBotName('edit', 2) + ' 40|50' });
	const [fixed]: any = await sql(
		`SELECT final_score, final_position, gp_scores FROM mklounge_match_players WHERE \`match\` = ? AND player = ?`,
		[first, rival]);
	expect(fixed).toEqual({ final_score: 90, final_position: 1, gp_scores: '40|50' });
	expect((await row(first, rival)).delta).toBeGreaterThan(0);
	const wins = async (player: number) =>
		Number((await sql(`SELECT wins FROM mklounge_players WHERE player = ? AND season = 1`, [player]) as any)[0].wins);
	expect(await wins(rival)).toBe(2);
	expect(await wins(newcomer)).toBe(0);

	// a table played elsewhere - a Discord tournament - is added and rated like any other
	const games = async (player: number) =>
		Number((await sql(`SELECT games FROM mklounge_players WHERE player = ? AND season = 1`, [player]) as any)[0].games);
	const beforeTable = await rating(newcomer);
	const created = await api(page.request, { action: 'save', tier: String(tier.id), ['adjust_' + rival]: '15',
		text: 'A\n' + loungeBotName('edit', 1) + ' [fr] 50+12|40\n\nB\n' + loungeBotName('edit', 2) + ' 20|30' });
	expect(created.saved).toBe(true);
	// a compensation reaches players the table has only just added
	expect(created.match.players.find((p: any) => p.id === rival).mmr_adjust).toBe(15);
	expect(created.match.manual).toBe(true);
	expect(created.match.players.find((p: any) => p.id === newcomer).score).toBe(102);
	expect(await games(newcomer)).toBe(3);
	expect(await rating(newcomer)).toBeGreaterThan(beforeTable);

	// Lorenzi's #mult multiplies what the mogi itself gave, and leaves a compensation as typed
	const createdText = 'A\n' + loungeBotName('edit', 1) + ' [fr] 50+12|40\n\nB\n' + loungeBotName('edit', 2) + ' 20|30';
	const raced = async (player: number) => {
		const r = await row(created.match.id, player);
		return r.delta - Number(r.adjust || 0);
	};
	const single = await raced(rival);
	const multiplied = (mult: string) => api(page.request, { action: 'save', match: String(created.match.id),
		['adjust_' + rival]: '15', text: '#mult ' + mult + '\n\n' + createdText });
	expect((await multiplied('2')).match.mmr_mult).toBe(2);
	expect(await raced(rival)).toBeCloseTo(2 * single, 4);
	await multiplied('0');
	expect(await raced(rival)).toBeCloseTo(0, 6);
	expect(await raced(newcomer)).toBeCloseTo(0, 6);
	expect(Number((await row(created.match.id, rival)).adjust)).toBe(15);
	// and it comes back in the text, so the next edit keeps it
	const reloaded = await api(page.request, { action: 'load', match: String(created.match.id) });
	expect(reloaded.text.split('\n')[0]).toBe('#mult 0');
	const badMult = await api(page.request, { action: 'preview', match: String(created.match.id), text: '#mult lots\n\n' + createdText });
	expect(badMult.errors.map((e: any) => e.slice(0, 2))).toEqual([[1, 'bad_mult']]);
	await multiplied('1');

	// and deleting it takes it out of everyone's history
	expect((await api(page.request, { action: 'delete', match: String(created.match.id) })).deleted).toBe(true);
	expect(await games(newcomer)).toBe(2);
	expect(await rating(newcomer)).toBeCloseTo(beforeTable, 6);

	// deleting the first mogi replays the second from the placement, not from a "before" the
	// deleted mogi had already moved; deleting the last one puts both back on their placement
	expect((await api(page.request, { action: 'delete', match: String(first) })).deleted).toBe(true);
	expect((await row(second, newcomer)).before).toBe(800);
	expect((await row(second, rival)).before).toBe(600);
	expect((await api(page.request, { action: 'delete', match: String(second) })).deleted).toBe(true);
	expect(await rating(newcomer)).toBe(800);
	expect(await rating(rival)).toBe(600);
	expect(await games(rival)).toBe(0);
	const [peak]: any = await sql(`SELECT peak_mmr FROM mklounge_players WHERE player = ? AND season = 1`, [rival]);
	expect(Number(peak.peak_mmr)).toBe(600);

	// a table that does not add up is refused, line by line
	const refusedTable = await api(page.request, { action: 'preview', tier: String(tier.id),
		text: 'A\nNobodyCalledThis 10\n' + loungeBotName('edit', 1) + ' 1o\nPenalty -10' });
	expect(refusedTable.errors.map((e: any) => e.slice(0, 2))).toEqual([[2, 'unknown_player'], [3, 'no_score'], [4, 'team_penalty']]);

	// recorded for the other moderators
	for (const log of ['LoungeMatchEdit ' + first, 'LoungeMatchCreate ' + created.match.id, 'LoungeMatchDelete ' + created.match.id,
		'LoungeMatchDelete ' + first, 'LoungeMatchDelete ' + second]) {
		const [logged]: any = await sql(`SELECT id FROM mklogs WHERE log = ?`, [log]);
		expect(logged).toBeTruthy();
		await sql(`DELETE FROM mklogsnapshots WHERE log = ?`, [logged.id]);
		await sql(`DELETE FROM mklogs WHERE id = ?`, [logged.id]);
	}

	// and it is only theirs to do
	await createLoungeBots(1, 'editguest');
	const guest = await page.context().browser()!.newContext();
	const guestPage = await guest.newPage();
	await login(guestPage, loungeBotName('editguest', 1), LOUNGE_BOT_PASSWORD);
	const refused = await api(guestPage.request, { action: 'save', text, ['adjust_' + rival]: '500' });
	expect(refused.error).toBe('forbidden');
	await guest.close();
});

test('a mogi still being played cannot be edited or deleted', async ({ page }) => {
	const [tier]: any = await sql(`SELECT id FROM mklounge_tiers WHERE code = 'all'`);
	const [member, other] = await createLoungeBots(2, 'editlive');
	const key = LOUNGE_KEY_MIN + 29;
	const q: any = await sql(
		`INSERT INTO mklounge_queues (season, tier, status, privgame_key, launched_at) VALUES (1, ?, 'launched', ?, NOW())`,
		[tier.id, key]);
	const m: any = await sql(
		`INSERT INTO mklounge_matches (queue, season, tier, privgame_key, mode, started_at) VALUES (?, 1, ?, ?, 'FFA', NOW())`,
		[q.insertId, tier.id, key]);
	for (const player of [member, other])
		await sql(`INSERT INTO mklounge_match_players (\`match\`, player) VALUES (?, ?)`, [m.insertId, player]);

	await login(page);
	const api = async (form: Record<string, string>) => (await page.request.post(
		'/api/lounge/edit-match.php', { form })).json();
	const text = loungeBotName('editlive', 1) + ' 90\n' + loungeBotName('editlive', 2) + ' 30';
	for (const action of ['delete', 'save']) {
		const res = await api({ action, match: String(m.insertId), text });
		expect(res.errors.map((e: any) => e.slice(0, 2))).toEqual([[0, 'match_running']]);
	}
	const lineup: any = await sql(`SELECT player, final_score FROM mklounge_match_players WHERE \`match\` = ?`, [m.insertId]);
	expect(lineup.map((r: any) => r.final_score)).toEqual([null, null]);
});

test('a profile shows the place the ladder gives', async ({ page }) => {
	const [me]: any = await sql(`SELECT id FROM mkjoueurs WHERE nom = 'wargor'`);
	const [tied, below] = await createLoungeBots(2, 'profileplace');
	// above any rating the other tests leave behind, with a fraction the display rounds away
	const [saved]: any = await sql(`SELECT mmr, games FROM mklounge_players WHERE player = ? AND season = 1`, [me.id]);
	await sql(`INSERT INTO mklounge_players (player, season, mmr, games) VALUES (?, 1, 99999.4, 1), (?, 1, 99999.4, 1), (?, 1, 99990, 1)
		ON DUPLICATE KEY UPDATE mmr = VALUES(mmr), games = VALUES(games)`, [me.id, tied, below]);
	try {
		const league = async (player: number) => {
			const html = await (await page.request.get('/profil.php?id=' + player)).text();
			return html.match(/<div class="player-league"><img src="images\/cups\/cup2.png".*?<\/div>/s)![0];
		};
		// tied with another player, and not behind its own rounded rating
		expect(await league(me.id)).toMatch(/ - 1<sup>/);
		expect(await league(tied)).toMatch(/ - 1<sup>/);
		expect(await league(below)).toMatch(/ - 3<sup>/);
	}
	finally {
		if (saved)
			await sql(`UPDATE mklounge_players SET mmr = ?, games = ? WHERE player = ? AND season = 1`, [saved.mmr, saved.games, me.id]);
		else
			await sql(`DELETE FROM mklounge_players WHERE player = ? AND season = 1`, [me.id]);
	}
});

// Without this a mogi that dies part-way stays "launched" for ever, and every member of the
// lineup is permanently "already queued" with no way out - leave.php refuses anything that
// is not an open queue.
test('an abandoned mogi releases its lineup instead of stranding it', async ({ page }) => {
	await login(page);
	const key = LOUNGE_KEY_MIN + 22;
	// five races in, and the room is gone: nobody is playing this any more
	const { queueId, players } = await stageLaunchedMatch('aband', key, 4, 0, 5);

	await tick(page);

	const [queue]: any = await sql(`SELECT status FROM mklounge_queues WHERE id = ?`, [queueId]);
	expect(queue.status).toBe('cancelled');
	const [match]: any = await sql(`SELECT cancelled_reason FROM mklounge_matches WHERE queue = ?`, [queueId]);
	expect(match.cancelled_reason).toBe('abandoned');

	const stranded: any = await sql(
		`SELECT player FROM mklounge_queue_members WHERE queue = ? AND dropped_at IS NULL`, [queueId]);
	expect(stranded).toHaveLength(0);

	// a voided mogi rates nobody
	const rated: any = await sql(
		`SELECT games FROM mklounge_players WHERE player IN (?) AND games > 0`, [players]);
	expect(rated).toHaveLength(0);
});

// lounge_tick() runs on every poll from every player, so the code that finishes a match
// is genuinely reentrant in production. Without an atomic claim, two ticks both tally the
// standings and both apply the rating change, counting the match twice.

test('concurrent ticks finish a match exactly once', async ({ page, browser }) => {
	const KEY = LOUNGE_KEY_MIN + 10;

	const [tier]: any = await sql(`SELECT id FROM mklounge_tiers WHERE code='all'`);
	const players = await createLoungeBots(4, 'race');
	const q: any = await sql(
		`INSERT INTO mklounge_queues (season, tier, status, privgame_key, launched_at) VALUES (1, ?, 'launching', ?, NOW())`,
		[tier.id, KEY]);
	await sql(`INSERT INTO mklounge_matches (queue, season, tier, privgame_key, mode) VALUES (?, 1, ?, ?, 'FFA')`,
		[q.insertId, tier.id, KEY]);
	const [m]: any = await sql(`SELECT id FROM mklounge_matches WHERE privgame_key = ?`, [KEY]);
	const scores = [120, 90, 60, 30];
	for (let i = 0; i < 4; i++) {
		await sql(`INSERT INTO mklounge_match_players (\`match\`, player) VALUES (?, ?)`, [m.id, players[i]]);
		await sql(`INSERT INTO mkgamerank (game, player, pts) VALUES (?, ?, ?)`, [KEY, players[i], scores[i]]);
	}
	await sql(`INSERT INTO mkgamedata (game, aRaceCount, raceCount) VALUES (?, 999, 999)`, [KEY]);
	await publish(KEY);

	// PHP serialises requests sharing a session, so each tick needs its own session to
	// actually race
	const contexts = await Promise.all(Array.from({ length: 6 }, () => browser.newContext()));
	await Promise.all(contexts.map(c =>
		c.request.post('/api/testcode.php', { form: { pseudo: 'wargor', code: 'aaaa' } })));
	await Promise.all(contexts.map(c =>
		c.request.post('/api/lounge/tiers.php')));
	await Promise.all(contexts.map(c => c.close()));

	const rows: any[] = await sql(
		`SELECT p.games, p.mmr FROM mklounge_players p JOIN mkjoueurs j ON j.id=p.player
		 WHERE j.nom LIKE ? ORDER BY p.mmr DESC`, [loungeBotPattern('race')]);
	expect(rows.map(r => r.games)).toEqual([1, 1, 1, 1]);
	expect(rows.map(r => Math.round(r.mmr))).toEqual([641, 614, 586, 559]);
});

// A season replay rebuilds every counter and rating from the ended mogis, so a mogi being
// finished must not touch either until it holds the ratings lock, and must be marked ended
// before it lets go - otherwise a replay running in between leaves it out.
test('a mogi finishing during a replay waits for it before counting anything', async ({ page }) => {
	const key = LOUNGE_KEY_MIN + 67;
	const [tier]: any = await sql(`SELECT id FROM mklounge_tiers WHERE code='all'`);
	const players = await createLoungeBots(4, 'heldfinish');
	const q: any = await sql(
		`INSERT INTO mklounge_queues (season, tier, status, privgame_key, launched_at) VALUES (1, ?, 'launching', ?, NOW())`,
		[tier.id, key]);
	await sql(`INSERT INTO mklounge_matches (queue, season, tier, privgame_key, mode) VALUES (?, 1, ?, ?, 'FFA')`,
		[q.insertId, tier.id, key]);
	const [m]: any = await sql(`SELECT id FROM mklounge_matches WHERE privgame_key = ?`, [key]);
	const scores = [120, 90, 60, 30];
	for (let i = 0; i < 4; i++) {
		await sql(`INSERT INTO mklounge_match_players (\`match\`, player) VALUES (?, ?)`, [m.id, players[i]]);
		await sql(`INSERT INTO mkgamerank (game, player, pts) VALUES (?, ?, ?)`, [key, players[i], scores[i]]);
	}
	await sql(`INSERT INTO mkgamedata (game, aRaceCount, raceCount) VALUES (?, 999, 999)`, [key]);
	await publish(key);
	await login(page);

	const release = await holdLock('mkpc-lounge-ratings');
	let finishing;
	try {
		finishing = tick(page);
		await page.waitForTimeout(1500);
		const counted: any[] = await sql(
			`SELECT games FROM mklounge_players WHERE player IN (?) AND season = 1`, [players]);
		expect(counted.map(r => r.games)).toEqual([0, 0, 0, 0]);
		const [held]: any = await sql(`SELECT ended_at FROM mklounge_matches WHERE id = ?`, [m.id]);
		expect(held.ended_at).toBeNull();
		// not even claimed, so a lock that never came would leave it to the next tick
		const [unclaimed]: any = await sql(`SELECT status FROM mklounge_queues WHERE id = ?`, [q.insertId]);
		expect(unclaimed.status).toBe('launched');
	}
	finally {
		await release();
	}
	await finishing;

	const counted: any[] = await sql(
		`SELECT games FROM mklounge_players WHERE player IN (?) AND season = 1`, [players]);
	expect(counted.map(r => r.games)).toEqual([1, 1, 1, 1]);
	const [ended]: any = await sql(`SELECT ended_at FROM mklounge_matches WHERE id = ?`, [m.id]);
	expect(ended.ended_at).not.toBeNull();
});

// The same for a voided mogi's penalty: charged while a replay runs, the replay's own write
// of the rating would undo it. The void waits too, taking the lock before it claims the mogi,
// so a lock that never came would leave it to a later tick rather than voided uncharged.
test('a cancellation penalty waits for a running replay', async ({ page }) => {
	await login(page);
	const key = LOUNGE_KEY_MIN + 68;
	const { matchId, players } = await stageLaunchedMatch('heldvoid', key, 4, 1, 0);

	const release = await holdLock('mkpc-lounge-ratings');
	let voiding;
	try {
		voiding = tick(page);
		await page.waitForTimeout(1500);
		const [voided]: any = await sql(`SELECT cancelled_reason FROM mklounge_matches WHERE id = ?`, [matchId]);
		expect(voided.cancelled_reason).toBeNull();
		const charged: any[] = await sql(
			`SELECT mmr_penalty FROM mklounge_match_players WHERE \`match\` = ? AND mmr_penalty IS NOT NULL`, [matchId]);
		expect(charged).toHaveLength(0);
	}
	finally {
		await release();
	}
	await voiding;
	const [voided]: any = await sql(`SELECT cancelled_reason FROM mklounge_matches WHERE id = ?`, [matchId]);
	expect(voided.cancelled_reason).toBe('no_show');

	const rows: any[] = await sql(
		`SELECT mp.player, mp.mmr_after, p.mmr FROM mklounge_match_players mp
		 JOIN mklounge_players p ON p.player = mp.player AND p.season = 1
		 WHERE mp.\`match\` = ? AND mp.player != ?`, [matchId, players[0]]);
	expect(rows).toHaveLength(3);
	for (const absent of rows)
		expect(Number(absent.mmr)).toBe(Number(absent.mmr_after));
	expect(rows.map(r => Number(r.mmr_after))).toEqual([550, 550, 550]);
});

// Who turned up is read once the lock is held: players who arrive while a replay holds it
// count, instead of the mogi being voided on who was there before the wait.
test('players who arrive while the join timeout waits for a replay are counted', async ({ page }) => {
	await login(page);
	const key = LOUNGE_KEY_MIN + 69;
	const { queueId, matchId, players } = await stageLaunchedMatch('heldarrive', key, 4, 1, 0);
	const [room]: any = await sql(`SELECT id FROM mariokart WHERE link = ?`, [key]);

	const release = await holdLock('mkpc-lounge-ratings');
	let handling;
	try {
		handling = tick(page);
		await page.waitForTimeout(1500);
		for (const player of players.slice(1, 3))
			await sql(`INSERT INTO mkplayers (id, course, team, finaltime, finalts) VALUES (?, ?, -1, 0, 0)`, [player, room.id]);
	}
	finally {
		await release();
	}
	await handling;

	const [queue]: any = await sql(`SELECT status FROM mklounge_queues WHERE id = ?`, [queueId]);
	expect(queue.status).toBe('launched');
	const [match]: any = await sql(`SELECT cancelled_reason FROM mklounge_matches WHERE id = ?`, [matchId]);
	expect(match.cancelled_reason).toBeNull();
	const struck: any[] = await sql(
		`SELECT player FROM mklounge_match_players WHERE \`match\` = ? AND strike_reason = 'no_show'`, [matchId]);
	expect(struck.map(r => r.player)).toEqual([players[3]]);
});

// The ladder place either side of a mogi. Absolute places depend on the whole season's
// table, so what is asserted is the relation: the same order the ratings are in, and a move
// in the direction the rating went.
// As on Lorenzi, a player is listed once they have played a rated mogi: one staff have placed
// keeps their rating on their profile, with no place, until then.
test('a placed player joins the ladder with their first mogi', async ({ page }) => {
	const [placed, unplaced] = await createLoungeBots(2, 'placedladder');
	// above any rating the other tests leave behind
	await sql(`INSERT INTO mklounge_players (player, season, mmr, peak_mmr, placement, placed, games) VALUES (?, 1, 999999, 999999, 999999, 1, 0), (?, 1, 600, 600, NULL, 0, 0)
		ON DUPLICATE KEY UPDATE mmr = VALUES(mmr), peak_mmr = VALUES(peak_mmr), placement = VALUES(placement), placed = VALUES(placed), games = VALUES(games)`,
		[placed, unplaced]);
	await login(page);
	const fetchLadder = async () => (await page.request.post('/api/lounge/leaderboard.php', { form: { limit: '500' } })).json();
	const profileLine = async () => {
		const html = await (await page.request.get('/profil.php?id=' + placed)).text();
		return html.match(/<div class="player-league"><img src="images\/cups\/cup2.png".*?<\/div>/s)![0];
	};
	const before = await fetchLadder();
	const ids = before.players.map((p: any) => p.id);
	expect(ids).not.toContain(placed);
	expect(ids).not.toContain(unplaced);
	expect(before.total).toBe(before.players.length);
	expect(await profileLine()).toContain('999999 MMR');
	expect(await profileLine()).not.toMatch(/<sup>/);

	await sql(`UPDATE mklounge_players SET games = 1 WHERE player = ? AND season = 1`, [placed]);
	const after = await fetchLadder();
	expect(after.players[0]).toMatchObject({ id: placed, place: 1, mmr: 999999 });
	expect(after.total).toBe(before.total + 1);
	expect(await profileLine()).toMatch(/ - 1<sup>/);
});

// Every player lands on the results the moment the last race ends, and only one of their
// requests rates the mogi: a page that arrived first shows it unrated, then has to catch up.
test('the results page fills in the ratings once the mogi is rated', async ({ page }) => {
	const [tier]: any = await sql(`SELECT id FROM mklounge_tiers WHERE code = 'all'`);
	const key = LOUNGE_KEY_MIN + 70;
	const players = await createLoungeBots(2, 'resultsearly');
	const queue: any = await sql(
		`INSERT INTO mklounge_queues (season, tier, status, privgame_key, launched_at)
		 VALUES (1, ?, 'launching', ?, NOW())`, [tier.id, key]);
	await sql(`INSERT INTO mklounge_matches (queue, season, tier, privgame_key, mode) VALUES (?, 1, ?, ?, 'FFA')`,
		[queue.insertId, tier.id, key]);
	const [match]: any = await sql(`SELECT id FROM mklounge_matches WHERE privgame_key = ?`, [key]);
	for (let i = 0; i < players.length; i++) {
		await sql(`INSERT INTO mklounge_match_players (\`match\`, player) VALUES (?, ?)`, [match.id, players[i]]);
		await sql(`INSERT INTO mkgamerank (game, player, pts) VALUES (?, ?, ?)`, [key, players[i], 60 - 30 * i]);
	}
	await sql(`INSERT INTO mkgamedata (game, aRaceCount, raceCount) VALUES (?, 999, 999)`, [key]);

	await login(page, loungeBotName('resultsearly', 1), LOUNGE_BOT_PASSWORD);
	await page.goto('/lounge.php?key=' + key);
	await expect(page.locator('#lounge-results .lounge-lb-pending').first()).toBeVisible();

	// the request that rates it comes from somebody else's page
	await publish(key);
	await expect(page.locator('#lounge-results .lounge-lb-pending')).toHaveCount(0, { timeout: 10000 });
	await expect(page.locator('#lounge-results .lounge-delta').first()).toBeVisible();
});

test('a rated mogi records where it left every player on the ladder', async ({ page }) => {
	const [tier]: any = await sql(`SELECT id FROM mklounge_tiers WHERE code = 'all'`);
	const key = LOUNGE_KEY_MIN + 9;
	const players = await createLoungeBots(4, 'places');
	// The top two sit close together on purpose. Every player who beats a higher-rated
	// opponent gains, so in an FFA only the one who comes last can actually fall - and it can
	// only fall past somebody if there is somebody just below it.
	const ratings = [900, 930, 1150, 1160];
	for (let i = 0; i < players.length; i++)
		await sql(
			`INSERT INTO mklounge_players (player, season, mmr, peak_mmr, games) VALUES (?, 1, ?, ?, 4)
			 ON DUPLICATE KEY UPDATE mmr = VALUES(mmr), peak_mmr = VALUES(peak_mmr), games = VALUES(games)`,
			[players[i], ratings[i], ratings[i]]);

	const queue: any = await sql(
		`INSERT INTO mklounge_queues (season, tier, status, privgame_key, launched_at)
		 VALUES (1, ?, 'launching', ?, NOW())`, [tier.id, key]);
	await sql(`INSERT INTO mklounge_matches (queue, season, tier, privgame_key, mode) VALUES (?, 1, ?, ?, 'FFA')`,
		[queue.insertId, tier.id, key]);
	const [match]: any = await sql(`SELECT id FROM mklounge_matches WHERE privgame_key = ?`, [key]);
	// the lowest rated player wins it, which is the biggest climb the table can show
	const scores = [120, 90, 60, 30];
	for (let i = 0; i < players.length; i++) {
		await sql(`INSERT INTO mklounge_match_players (\`match\`, player) VALUES (?, ?)`, [match.id, players[i]]);
		await sql(`INSERT INTO mkgamerank (game, player, pts) VALUES (?, ?, ?)`, [key, players[i], scores[i]]);
	}
	await sql(`INSERT INTO mkgamedata (game, aRaceCount, raceCount) VALUES (?, 999, 999)`, [key]);
	await publish(key);

	await login(page);
	await tick(page);

	const rows: any[] = await sql(
		`SELECT mp.place_before, mp.place_after, mp.mmr_before, mp.mmr_after
		 FROM mklounge_match_players mp WHERE mp.\`match\` = ? ORDER BY mp.mmr_after DESC`,
		[match.id]);
	expect(rows).toHaveLength(4);
	for (const row of rows) {
		expect(row.place_before).toBeGreaterThan(0);
		expect(row.place_after).toBeGreaterThan(0);
	}
	// ordered by rating, the places come out ordered too
	const places = rows.map(r => r.place_after);
	expect(places).toEqual([...places].sort((a, b) => a - b));
	// the player who came last dropped behind the one they started just ahead of, and the
	// winner gave up no ground
	const [last]: any = await sql(
		`SELECT place_before, place_after FROM mklounge_match_players
		 WHERE \`match\` = ? AND player = ?`, [match.id, players[3]]);
	expect(last.place_after).toBeGreaterThan(last.place_before);
	const [winner]: any = await sql(
		`SELECT place_before, place_after FROM mklounge_match_players
		 WHERE \`match\` = ? AND player = ?`, [match.id, players[0]]);
	expect(winner.place_after).toBeLessThanOrEqual(winner.place_before);

	// A replay - any staff edit runs one - keeps those places. A start recorded for a player
	// first rated later must not put them on the ladder of this earlier mogi.
	const [low, later] = await createLoungeBots(2, 'placesreplay');
	const [{ nom: lowName }]: any = await sql(`SELECT nom FROM mkjoueurs WHERE id = ?`, [low]);
	const replay = (placement: string) => page.request.post('/admin-lounge.php',
		{ form: { player: lowName, action: 'placement', placement } });
	const recorded = async () => (await sql(
		`SELECT player, place_before, place_after FROM mklounge_match_players WHERE \`match\` = ? ORDER BY player`,
		[match.id])) as any[];
	await replay('1');
	const before = await recorded();
	await sql(
		`INSERT INTO mklounge_players (player, season, mmr, peak_mmr, placement, placed, games) VALUES (?, 1, 999998, 999998, 999998, 0, 0)
		 ON DUPLICATE KEY UPDATE mmr = VALUES(mmr), peak_mmr = VALUES(peak_mmr), placement = VALUES(placement), placed = 0, games = 0`,
		[later]);
	await replay('2');
	expect(await recorded()).toEqual(before);
	const [{ placed }]: any = await sql(`SELECT placed FROM mklounge_players WHERE player = ? AND season = 1`, [low]);
	expect(placed).toBe(1);
	await sql(`DELETE FROM mklounge_players WHERE player IN (?, ?)`, [low, later]);
});

// The points a single race was worth, which nothing recorded before: `mkmatches` held the
// finishing position and nothing else, so a mogi's score could only ever be read as one
// number. reload.php is the only place that knows them, so the race is driven through it.
test('a finished race records what it was worth, and which game it belonged to', async ({ page }) => {
	const key = LOUNGE_KEY_MIN + 11;
	const players = await createLoungeBots(2, 'racepts');
	// a custom game with a point distribution of its own, the shape a lounge room uses
	await sql(
		`INSERT INTO mkgameoptions (id, rules, public) VALUES (?, ?, 0)`,
		[key, JSON.stringify({
			friendly: 1, localScore: 1, minPlayers: 2, maxPlayers: 2, raceLimit: 12,
			ptDistrib: { value: [10, 4], name: '2p' },
		})]
	);
	// the race counter a game carries, created when it starts and bumped as each race ends
	await sql(`INSERT INTO mkgamedata (game, aRaceCount, raceCount) VALUES (?, 0, 0)`, [key]);
	const room: any = await sql(
		`INSERT INTO mariokart (map, time, cup, mode, link) VALUES (1, ?, 0, 0, ?)`,
		[Math.floor(Date.now() / 1000), key]
	);
	// both karts over the line, so the race is finished and reload.php scores it
	for (let i = 0; i < players.length; i++)
		await sql(
			`INSERT INTO mkplayers (id, course, team, controller, tours, place, aPts, connecte, finaltime, finalts)
			 VALUES (?, ?, -1, 0, 4, ?, ?, 0, 0, 0)`,
			[players[i], room.insertId, i + 1, i === 0 ? 25 : 8]
		);

	// reload.php reads the caller's room off their own account
	await login(page, loungeBotName('racepts', 1), LOUNGE_BOT_PASSWORD);
	await sql(`UPDATE mkjoueurs SET course = ? WHERE id = ?`, [room.insertId, players[0]]);
	const res = await page.request.post('/api/reload.php', {
		data: { laps: 3 },
	});
	expect(res.ok()).toBeTruthy();

	const rows: any[] = await sql(
		`SELECT player, \`rank\`, link, race, pts_before, pts_inc FROM mkmatches
		 WHERE link = ? AND player IN (?) ORDER BY \`rank\``, [key, players]);
	expect(rows).toHaveLength(2);
	// the distribution decided the points, the room's running totals were the before
	expect(rows.map(r => r.pts_inc)).toEqual([10, 4]);
	expect(rows.map(r => r.pts_before)).toEqual([25, 8]);
	expect(rows.map(r => r.player)).toEqual(players);
	// the link, not the room: rooms live in a MEMORY table and this one is already gone
	expect(rows.every(r => r.link === key)).toBeTruthy();
	// and which race of the mogi it was, so the points can be banded without counting rows
	expect(rows.map(r => r.race)).toEqual([1, 1]);

	// and the running total the mogi is scored on moved by exactly that much
	const scores: any[] = await sql(
		`SELECT player, pts FROM mkgamerank WHERE game = ? ORDER BY pts DESC`, [key]);
	expect(scores.map(s => s.pts)).toEqual([35, 12]);

	await sql(`DELETE FROM mkplayers WHERE course = ?`, [room.insertId]);
	await sql(`DELETE FROM mariokart WHERE id = ?`, [room.insertId]);
	await sql(`UPDATE mkjoueurs SET course = 0 WHERE id = ?`, [players[0]]);
});

// The race end is the lounge's only heartbeat during a mogi, and the moment a player is
// counted as having played - so the log records which race it was and who was still there.
test('the end of a lounge race is in the event log, with who was still racing', async ({ page }) => {
	const key = LOUNGE_KEY_MIN + 12;
	const players = await createLoungeBots(2, 'raceend');
	await sql(
		`INSERT INTO mkgameoptions (id, rules, public) VALUES (?, ?, 0)`,
		[key, JSON.stringify({
			friendly: 1, localScore: 1, minPlayers: 2, maxPlayers: 2, raceLimit: 12, lounge: 1,
			ptDistrib: { value: [10, 4], name: '2p' },
		})]
	);
	await sql(`INSERT INTO mkgamedata (game, aRaceCount, raceCount) VALUES (?, 0, 0)`, [key]);
	const room: any = await sql(
		`INSERT INTO mariokart (map, time, cup, mode, link) VALUES (1, ?, 0, 0, ?)`,
		[Math.floor(Date.now() / 1000), key]
	);
	for (let i = 0; i < players.length; i++)
		await sql(
			`INSERT INTO mkplayers (id, course, team, controller, tours, place, aPts, connecte, finaltime, finalts)
			 VALUES (?, ?, -1, 0, 4, ?, 0, 0, 0, 0)`,
			[players[i], room.insertId, i + 1]
		);

	await login(page, loungeBotName('raceend', 1), LOUNGE_BOT_PASSWORD);
	await sql(`UPDATE mkjoueurs SET course = ? WHERE id = ?`, [room.insertId, players[0]]);
	const [{ since }]: any = await sql(`SELECT IFNULL(MAX(id), 0) AS since FROM mklounge_events`);
	const res = await page.request.post('/api/reload.php', { data: { laps: 3 } });
	expect(res.ok()).toBeTruthy();

	const events: any[] = await sql(
		`SELECT source, actor, data FROM mklounge_events
		 WHERE id > ? AND privgame_key = ? AND event = 'race_finished'`, [since, key]);
	expect(events).toHaveLength(1);
	expect(events[0].source).toBe('reload.php');
	expect(events[0].actor).toBe(players[0]);
	const data = JSON.parse(events[0].data);
	expect(data).toMatchObject({ race: 1, course: room.insertId });
	expect([...data.present].sort()).toEqual([...players].sort());

	await sql(`DELETE FROM mkplayers WHERE course = ?`, [room.insertId]);
	await sql(`DELETE FROM mariokart WHERE id = ?`, [room.insertId]);
	await sql(`UPDATE mkjoueurs SET course = 0 WHERE id = ?`, [players[0]]);
});

// The other half of it: a public race, where the points are the player's own VS total rather
// than a room's running score. Same two columns, and no link, because there is no link.
test('a public race records the points it moved, against no game in particular', async ({ page }) => {
	const players = await createLoungeBots(2, 'pubpts');
	const before = [10000, 8000];
	const room: any = await sql(
		`INSERT INTO mariokart (map, time, cup, mode, link) VALUES (1, ?, 0, 0, 0)`,
		[Math.floor(Date.now() / 1000)]
	);
	for (let i = 0; i < players.length; i++) {
		// the optimistic update only lands when the two agree, so they are set together
		await sql(`UPDATE mkjoueurs SET pts_vs = ? WHERE id = ?`, [before[i], players[i]]);
		await sql(
			`INSERT INTO mkplayers (id, course, team, controller, tours, place, aPts, connecte, finaltime, finalts)
			 VALUES (?, ?, -1, 0, 4, ?, ?, 0, 0, 0)`,
			[players[i], room.insertId, i + 1, before[i]]
		);
	}

	await login(page, loungeBotName('pubpts', 1), LOUNGE_BOT_PASSWORD);
	await sql(`UPDATE mkjoueurs SET course = ? WHERE id = ?`, [room.insertId, players[0]]);
	const res = await page.request.post('/api/reload.php', { data: { laps: 3 } });
	expect(res.ok()).toBeTruthy();

	const rows: any[] = await sql(
		`SELECT m.player, m.link, m.pts_before, m.pts_inc, j.pts_vs FROM mkmatches m
		 JOIN mkjoueurs j ON j.id = m.player
		 WHERE m.player IN (?) ORDER BY m.\`rank\``, [players]);
	expect(rows).toHaveLength(2);
	expect(rows.map(r => r.link)).toEqual([0, 0]);
	expect(rows.map(r => r.pts_before)).toEqual(before);
	// the winner gained, the other lost, and the account carries exactly the sum of the two
	expect(rows[0].pts_inc).toBeGreaterThan(0);
	expect(rows[1].pts_inc).toBeLessThan(0);
	for (const row of rows)
		expect(row.pts_vs).toBe(row.pts_before + row.pts_inc);

	await sql(`DELETE FROM mkplayers WHERE course = ?`, [room.insertId]);
	await sql(`DELETE FROM mariokart WHERE id = ?`, [room.insertId]);
	await sql(`UPDATE mkjoueurs SET course = 0 WHERE id = ?`, [players[0]]);
});

// Staff keep Lorenzi's ladder alongside this one, and it drops the fraction of every rating:
// shown the other way, a rating ending in .5 or more is a point higher here than there.
test('ratings are shown with their fraction dropped, as Lorenzi shows them', async ({ page }) => {
	const [tier]: any = await sql(`SELECT id FROM mklounge_tiers WHERE code = 'all'`);
	const key = LOUNGE_KEY_MIN + 72;
	const [winner, loser] = await createLoungeBots(2, 'lorenziview');
	const queue: any = await sql(
		`INSERT INTO mklounge_queues (season, tier, status, privgame_key, launched_at)
		 VALUES (1, ?, 'finished', ?, NOW())`, [tier.id, key]);
	const match: any = await sql(
		`INSERT INTO mklounge_matches (queue, season, tier, privgame_key, mode, ended_at)
		 VALUES (?, 1, ?, ?, 'FFA', NOW())`, [queue.insertId, tier.id, key]);
	await sql(
		`INSERT INTO mklounge_match_players (\`match\`, player, final_score, final_position, races_played, mmr_before, mmr_after, mmr_delta, mmr_penalty)
		 VALUES (?, ?, 90, 1, 12, 812, 820.81, 8.81, 0), (?, ?, 30, 2, 4, 700, 651.73, -48.27, -25)`,
		[match.insertId, winner, match.insertId, loser]);
	await sql(`INSERT INTO mklounge_players (player, season, mmr, peak_mmr, games) VALUES (?, 1, 820.81, 820.81, 1), (?, 1, 651.73, 700, 1)
		ON DUPLICATE KEY UPDATE mmr = VALUES(mmr), peak_mmr = VALUES(peak_mmr), games = VALUES(games)`, [winner, loser]);
	try {
		await login(page);
		const payload = await (await page.request.post('/api/lounge/match.php', { form: { match: String(match.insertId) } })).json();
		const row = (player: number) => payload.match.players.find((p: any) => p.id === player);
		// the change is the difference of the two ratings shown, the penalty a part of it
		expect(row(winner)).toMatchObject({ mmr_before: 812, mmr_after: 820, mmr_delta: 8 });
		expect(row(loser)).toMatchObject({ mmr_before: 700, mmr_after: 651, mmr_delta: -49, mmr_penalty: -25 });

		const ladder = await (await page.request.post('/api/lounge/leaderboard.php', { form: { limit: '500', full: '1' } })).json();
		const entry = (player: number) => ladder.players.find((p: any) => p.id === player);
		expect(entry(winner)).toMatchObject({ mmr: 820, peak_mmr: 820 });
		expect(entry(winner).stats).toMatchObject({ max_mmr: 820, max_gain: 8 });
		expect(entry(loser)).toMatchObject({ mmr: 651 });
		// the biggest loss is the mogi's own result, without the penalty charged on top
		expect(entry(loser).stats).toMatchObject({ min_mmr: 651, max_loss: -24 });

		const profile = await (await page.request.post('/api/lounge/player.php', { form: { player: String(winner) } })).json();
		expect(profile.player).toMatchObject({ mmr: 820, history: [812, 820] });
		expect(profile.player.matches[0].players.find((p: any) => p.id === winner)).toMatchObject({ mmr_after: 820, mmr_delta: 8 });
	}
	finally {
		await sql(`DELETE FROM mklounge_match_players WHERE \`match\` = ?`, [match.insertId]);
		await sql(`DELETE FROM mklounge_matches WHERE id = ?`, [match.insertId]);
		await sql(`DELETE FROM mklounge_queues WHERE id = ?`, [queue.insertId]);
		await sql(`DELETE FROM mklounge_players WHERE player IN (?, ?) AND season = 1`, [winner, loser]);
	}
});

test('a voided mogi takes no number, so the mogis around it are numbered one after the other', async ({ page }) => {
	// a season of its own, so the numbers do not depend on what other specs have staged
	const season = 99;
	const [tier]: any = await sql(`SELECT id FROM mklounge_tiers WHERE code = 'all'`);
	const [player] = await createLoungeBots(1, 'numbering');
	const staged: { queue: number, match: number }[] = [];
	const stage = async (offset: number, minutes: number, cancelled: string | null) => {
		const key = LOUNGE_KEY_MIN + offset;
		const queue: any = await sql(
			`INSERT INTO mklounge_queues (season, tier, status, privgame_key, launched_at)
			 VALUES (?, ?, 'finished', ?, NOW())`, [season, tier.id, key]);
		const match: any = await sql(
			`INSERT INTO mklounge_matches (queue, season, tier, privgame_key, mode, ended_at, cancelled_reason)
			 VALUES (?, ?, ?, ?, 'FFA', NOW() - INTERVAL ? MINUTE, ?)`,
			[queue.insertId, season, tier.id, key, 10 - minutes, cancelled]);
		await sql(`INSERT INTO mklounge_match_players (\`match\`, player, final_score, final_position) VALUES (?, ?, 50, 1)`,
			[match.insertId, player]);
		staged.push({ queue: queue.insertId, match: match.insertId });
		return match.insertId;
	};
	try {
		const first = await stage(73, 1, null);
		const voided = await stage(74, 2, 'abandoned');
		const second = await stage(75, 3, null);

		await login(page);
		const numberOf = async (match: number) =>
			(await (await page.request.post('/api/lounge/match.php', { form: { match: String(match) } })).json()).match.number;
		expect(await numberOf(first)).toBe(1);
		expect(await numberOf(voided)).toBeNull();
		expect(await numberOf(second)).toBe(2);
	}
	finally {
		for (const { queue, match } of staged) {
			await sql(`DELETE FROM mklounge_match_players WHERE \`match\` = ?`, [match]);
			await sql(`DELETE FROM mklounge_matches WHERE id = ?`, [match]);
			await sql(`DELETE FROM mklounge_queues WHERE id = ?`, [queue]);
		}
	}
});

// Staff, 7 Dec 2026: a void had no trace in the ladder's recent mogis, so the list read as if
// nothing had happened. It now sits there in time order, unnumbered, with why it was voided.
test('the recent mogis list a void between the rated ones, without a number', async ({ page }) => {
	const [tier]: any = await sql(`SELECT id FROM mklounge_tiers WHERE code = 'all'`);
	const [player] = await createLoungeBots(1, 'recentvoid');
	const staged: { queue: number, match: number }[] = [];
	// a little ahead of now, so they are the freshest whatever an earlier spec just ended
	const stage = async (offset: number, secondsAhead: number, cancelled: string | null) => {
		const key = LOUNGE_KEY_MIN + offset;
		const queue: any = await sql(
			`INSERT INTO mklounge_queues (season, tier, status, privgame_key, launched_at)
			 VALUES (1, ?, 'finished', ?, NOW())`, [tier.id, key]);
		const match: any = await sql(
			`INSERT INTO mklounge_matches (queue, season, tier, privgame_key, mode, ended_at, cancelled_reason)
			 VALUES (?, 1, ?, ?, 'FFA', NOW() + INTERVAL ? SECOND, ?)`,
			[queue.insertId, tier.id, key, secondsAhead, cancelled]);
		await sql(`INSERT INTO mklounge_match_players (\`match\`, player, final_score, final_position) VALUES (?, ?, 50, 1)`,
			[match.insertId, player]);
		staged.push({ queue: queue.insertId, match: match.insertId });
		return match.insertId;
	};
	try {
		const older = await stage(110, 10, null);
		const voided = await stage(111, 20, 'too_many_bots');
		const newer = await stage(112, 30, null);

		await login(page);
		const listed = (await (await page.request.post('/api/lounge/matches.php', { form: { limit: '10' } })).json()).matches;
		expect(listed.slice(0, 3).map((m: any) => m.id)).toEqual([newer, voided, older]);
		expect(listed[1]).toMatchObject({ number: null, cancelled_reason: 'too_many_bots' });
		expect(listed[0].number).toBe(listed[2].number + 1);

		const rowsOf = (scope: any) => [newer, voided, older].map(id =>
			scope.locator('.lounge-match-row', { has: page.locator(`.lounge-match-link[href$="match=${id}"]`) }));
		const expectRows = async (scope: any) => {
			const [newerRow, voidedRow, olderRow] = rowsOf(scope);
			await expect(voidedRow).toHaveClass(/is-voided/);
			await expect(voidedRow.locator('.lounge-match-id')).toHaveText('Voided');
			await expect(voidedRow.locator('.lounge-matchchip.is-voided')).toHaveText('Too many players left');
			await expect(newerRow.locator('.lounge-match-id')).toHaveText('#' + listed[0].number);
			await expect(olderRow.locator('.lounge-match-id')).toHaveText('#' + listed[2].number);
			const rows = scope.locator('.lounge-match-row');
			const ids = await rows.evaluateAll((lines: Element[]) => lines.map(line => line.getAttribute('data-href')));
			const at = (id: number) => ids.findIndex((href: string | null) => !!href && href.endsWith('match=' + id));
			expect([at(newer), at(voided), at(older)]).toEqual([at(newer), at(newer) + 1, at(newer) + 2]);
		};

		await page.goto('/lounge.php?tab=leaderboard');
		const card = page.locator('.lounge-lb-split .lounge-lb-card').nth(1);
		await expectRows(card);

		await card.locator('.lounge-lb-viewall').click();
		await expect(page).toHaveURL(/view=matches/);
		await expectRows(page.locator('.lounge-matchlist'));

		// a mogi's page steps through the same rows the list shows
		const steps = async (match: number) => {
			const payload = (await (await page.request.post('/api/lounge/match.php', { form: { match: String(match) } })).json()).match;
			return [payload.previous_id, payload.next_id];
		};
		expect(await steps(voided)).toEqual([older, newer]);
		expect((await steps(older))[1]).toBe(voided);
		expect((await steps(newer))[0]).toBe(voided);
	}
	finally {
		for (const { queue, match } of staged) {
			await sql(`DELETE FROM mklounge_match_players WHERE \`match\` = ?`, [match]);
			await sql(`DELETE FROM mklounge_matches WHERE id = ?`, [match]);
			await sql(`DELETE FROM mklounge_queues WHERE id = ?`, [queue]);
		}
	}
});

// Staff, 7 Dec 2026: a player charged for a void saw a −50 on their profile with no mogi to
// read it from, and the only way to give it back was an adjustment on their next mogi -
// the table editor wanted their placement touched first. The void is now in their own list,
// they are told about it on the tier screen, and staff refund it on the void itself.
test('a voided mogi shows in the charged player\'s history, and staff refund it on the void itself', async ({ page }) => {
	await login(page);
	const key = LOUNGE_KEY_MIN + 100;
	const { matchId, players } = await stageLaunchedMatch('refund', key, 4, 1, 0);
	await tick(page);
	const [absentee, rival] = [players[1], players[2]];
	const [{ nom: absenteeName }]: any = await sql(`SELECT nom FROM mkjoueurs WHERE id = ?`, [absentee]);

	// a mogi rated after the void, so the refund has something to carry forward
	await sql(`UPDATE mklounge_matches SET ended_at = NOW() - INTERVAL 5 MINUTE WHERE id = ?`, [matchId]);
	const [tier]: any = await sql(`SELECT id FROM mklounge_tiers WHERE code = 'all'`);
	const laterKey = LOUNGE_KEY_MIN + 101;
	const laterQueue: any = await sql(
		`INSERT INTO mklounge_queues (season, tier, status, privgame_key, launched_at) VALUES (1, ?, 'finished', ?, NOW())`,
		[tier.id, laterKey]);
	const later: any = await sql(
		`INSERT INTO mklounge_matches (queue, season, tier, privgame_key, mode, ended_at) VALUES (?, 1, ?, ?, 'FFA', NOW() - INTERVAL 1 MINUTE)`,
		[laterQueue.insertId, tier.id, laterKey]);
	await sql(`INSERT INTO mklounge_match_players (\`match\`, player, final_score, final_position) VALUES (?, ?, 60, 1), (?, ?, 40, 2)`,
		[later.insertId, absentee, later.insertId, rival]);

	const [charged]: any = await sql(
		`SELECT mp.mmr_before, mp.mmr_after, mp.mmr_penalty, mp.strike_reason, p.placement, p.placed, p.strikes
		 FROM mklounge_match_players mp JOIN mklounge_players p ON p.player = mp.player AND p.season = 1
		 WHERE mp.\`match\` = ? AND mp.player = ?`, [matchId, absentee]);
	expect(Number(charged.mmr_penalty)).toBe(-50);
	expect(charged.strike_reason).toBe('no_show');
	expect(charged.strikes).toBe(2);

	// the player's own list carries the void and what it cost; the ladder's list names it, unnumbered
	const profile = (await (await page.request.post('/api/lounge/player.php', { form: { player: String(absentee) } })).json()).player;
	const listed = profile.matches.find((m: any) => m.id === matchId);
	expect(listed.cancelled_reason).toBe('no_show');
	expect(listed.number).toBeNull();
	const mine = listed.players.find((p: any) => p.id === absentee);
	expect(mine.mmr_delta).toBe(-50);
	expect(mine.charge).toEqual({ penalty: -50, refunded: false, strike: 'no_show', strikes: 2, strike_waived: false });
	const ladder = (await (await page.request.post('/api/lounge/matches.php', { form: { limit: '500' } })).json()).matches;
	expect(ladder.find((m: any) => m.id === matchId)).toMatchObject({ number: null, cancelled_reason: 'no_show' });

	await page.goto('/lounge.php?tab=leaderboard&player=' + absentee);
	await expect(page.locator('.lounge-match-row.is-voided')).toHaveCount(1);
	await expect(page.locator('.lounge-match-row.is-voided .lounge-voided-note')).toHaveText(/strike/);

	// the absentee is told on the tier screen, until they dismiss it
	const absenteePage = await page.context().browser()!.newPage({ baseURL: test.info().project.use.baseURL });
	try {
		await login(absenteePage, absenteeName, LOUNGE_BOT_PASSWORD);
		const tiers = await (await absenteePage.request.post('/api/lounge/tiers.php')).json();
		expect(tiers.voided.id).toBe(matchId);
		expect(tiers.voided.charge.penalty).toBe(-50);
		await absenteePage.goto('/lounge.php');
		const notice = absenteePage.locator('.lounge-void-notice');
		await expect(notice).toContainText('50 MMR');
		await notice.locator('.lounge-void-close').click();
		await absenteePage.reload();
		await expect(absenteePage.locator('.lounge-tier').first()).toBeVisible();
		await expect(absenteePage.locator('.lounge-void-notice')).toHaveCount(0);
	}
	finally {
		await absenteePage.close();
	}

	// staff find the player on the moderation page and refund the void, strike included
	await page.goto('/admin-lounge.php');
	await page.fill('#player', absenteeName);
	await page.locator('form:has(#player) input[type="submit"]').click();
	const voidRow = page.locator(`.lounge-voided-table tr[data-match="${matchId}"]`);
	await expect(voidRow).toContainText('-50');
	await voidRow.locator('form:has(input[value="waive"]) input[type="submit"]').click();
	await expect(page.locator('.lounge-notice')).toContainText('50');

	const rows = async () => sql(
		`SELECT mp.\`match\`, mp.mmr_before, mp.mmr_after, mp.mmr_adjust, mp.strike_reason
		 FROM mklounge_match_players mp WHERE mp.player = ? AND mp.\`match\` IN (?, ?) ORDER BY mp.\`match\` = ?`,
		[absentee, matchId, later.insertId, later.insertId]);
	const [voidRefunded, laterRefunded]: any = await rows();
	expect(Number(voidRefunded.mmr_adjust)).toBe(50);
	expect(Number(voidRefunded.mmr_after)).toBe(Number(voidRefunded.mmr_before));
	expect(voidRefunded.strike_reason).toBe('waived:no_show');
	// every mogi after the void is rated again from the refunded rating
	expect(Number(laterRefunded.mmr_before)).toBe(Number(voidRefunded.mmr_after));
	const [refunded]: any = await sql(
		`SELECT mmr, placement, placed, strikes FROM mklounge_players WHERE player = ? AND season = 1`, [absentee]);
	expect(Number(refunded.mmr)).toBe(Number(laterRefunded.mmr_after));
	expect(Number(refunded.placement)).toBe(Number(charged.placement));
	expect(refunded.placed).toBe(charged.placed);
	expect(refunded.strikes).toBe(0);
	const [log]: any = await sql(
		`SELECT l.log, s.data FROM mklogs l LEFT JOIN mklogsnapshots s ON s.log = l.id
		 WHERE l.log LIKE ? ORDER BY l.id DESC LIMIT 1`, [`LoungeWaive ${absentee} ${matchId} %`]);
	expect(log.log).toBe(`LoungeWaive ${absentee} ${matchId} 50 1`);
	await page.goto("/admin-logs.php?role=lounge");
	await expect(page.locator(`a[href="lounge.php?tab=leaderboard&match=${matchId}"]`).first()).toBeVisible();

	// a second click has nothing left to give back
	const again = await (await page.request.post('/admin-lounge.php', {
		form: { player: absenteeName, action: 'waive', match: String(matchId), waive_strike: '1' }
	})).text();
	expect(again).toMatch(/Nothing left to refund|Plus rien à rembourser/);
	const [unchanged]: any = await sql(`SELECT strikes FROM mklounge_players WHERE player = ? AND season = 1`, [absentee]);
	expect(unchanged.strikes).toBe(0);

	// the history says it was given back
	const refundedProfile = (await (await page.request.post('/api/lounge/player.php', { form: { player: String(absentee) } })).json()).player;
	const refundedMine = refundedProfile.matches.find((m: any) => m.id === matchId).players.find((p: any) => p.id === absentee);
	expect(refundedMine.mmr_delta).toBe(0);
	expect(refundedMine.charge).toEqual({ penalty: -50, refunded: true, strike: 'no_show', strikes: 2, strike_waived: true });

	// and a refund given by mistake can be taken back
	await page.goto('/admin-lounge.php');
	await page.fill('#player', absenteeName);
	await page.locator('form:has(#player) input[type="submit"]').click();
	await voidRow.locator('form:has(input[value="recharge"]) input[type="submit"]').click();
	const [voidRecharged, laterRecharged]: any = await rows();
	expect(voidRecharged.mmr_adjust).toBeNull();
	expect(Number(voidRecharged.mmr_after)).toBe(Number(voidRecharged.mmr_before) - 50);
	expect(Number(laterRecharged.mmr_before)).toBe(Number(voidRecharged.mmr_after));

	await sql(`DELETE FROM mklounge_match_players WHERE \`match\` = ?`, [later.insertId]);
	await sql(`DELETE FROM mklounge_matches WHERE id = ?`, [later.insertId]);
	await sql(`DELETE FROM mklounge_queues WHERE id = ?`, [laterQueue.insertId]);
});

// A ban clears the strikes, so the void's strike no longer counts: lifting it then must not
// take off a strike earned since.
test('lifting a void\'s strike after a ban cleared it leaves newer strikes alone', async ({ page }) => {
	await login(page);
	const key = LOUNGE_KEY_MIN + 103;
	const { matchId, players } = await stageLaunchedMatch('strikereset', key, 4, 1, 0);
	await tick(page);
	const absentee = players[1];
	const [{ nom }]: any = await sql(`SELECT nom FROM mkjoueurs WHERE id = ?`, [absentee]);
	await sql(`UPDATE mklounge_matches SET ended_at = NOW() - INTERVAL 10 MINUTE WHERE id = ?`, [matchId]);
	await sql(`UPDATE mklounge_strikes SET cleared_at = NOW() - INTERVAL 5 MINUTE, cleared_reason = 'ban' WHERE player = ?`, [absentee]);
	// struck again since the reset
	await sql(`INSERT INTO mklounge_strikes (player, season, reason) VALUES (?, 1, 'afk')`, [absentee]);
	await page.request.post('/admin-lounge.php', {
		form: { player: nom, action: 'waive', match: String(matchId), waive_strike: '1' }
	});
	const [row]: any = await sql(`SELECT strike_reason, mmr_adjust FROM mklounge_match_players WHERE \`match\` = ? AND player = ?`, [matchId, absentee]);
	expect(row.strike_reason).toBe('waived:no_show');
	expect(Number(row.mmr_adjust)).toBe(50);
	const [after]: any = await sql(`SELECT strikes FROM mklounge_players WHERE player = ? AND season = 1`, [absentee]);
	expect(after.strikes).toBe(1);
	const [kept]: any = await sql(`SELECT cleared_reason FROM mklounge_strikes WHERE player = ? AND reason = 'no_show'`, [absentee]);
	expect(kept.cleared_reason).toBe('ban');
});

// "un strike doit se lever après 1 mois": a strike older than the expiry neither shows nor
// counts towards a ban, while a ban still clears every strike that does.
test('a strike expires after a month and no longer counts towards a ban', async ({ page }) => {
	const [player] = await createLoungeBots(1, 'expiry');
	const [{ nom }]: any = await sql(`SELECT nom FROM mkjoueurs WHERE id = ?`, [player]);
	await sql(`INSERT IGNORE INTO mklounge_players (player, season) VALUES (?, 1)`, [player]);
	await sql(
		`INSERT INTO mklounge_strikes (player, season, reason, created_at) VALUES
		 (?, 1, 'afk', NOW() - INTERVAL 31 DAY), (?, 1, 'no_show', NOW() - INTERVAL 31 DAY), (?, 1, 'afk', NOW() - INTERVAL 29 DAY)`,
		[player, player, player]);

	await login(page, nom, LOUNGE_BOT_PASSWORD);
	const strikesShown = async () => (await (await page.request.post('/api/lounge/tiers.php')).json()).player.strikes;
	expect(await strikesShown()).toBe(1);

	// a fourth strike would ban at three if the expired ones still counted
	await login(page);
	await page.request.post('/admin-lounge.php', { form: { player: nom, action: 'add_strikes', count: '1' } });
	const [notBanned]: any = await sql(`SELECT banned_until, strikes FROM mklounge_players WHERE player = ? AND season = 1`, [player]);
	expect(notBanned.banned_until).toBeNull();
	expect(notBanned.strikes).toBe(2);

	// the moderation page lists the two that count, with the day each one stops counting
	await page.goto('/admin-lounge.php');
	await page.fill('#player', nom);
	await page.locator('form:has(#player) input[type="submit"]').click();
	await expect(page.locator('.lounge-strikes-table tr[data-strike]')).toHaveCount(2);

	// the third one that counts bans, and clears only the ones that counted
	await page.request.post('/admin-lounge.php', { form: { player: nom, action: 'add_strikes', count: '1' } });
	const [banned]: any = await sql(`SELECT banned_until, strikes FROM mklounge_players WHERE player = ? AND season = 1`, [player]);
	expect(banned.banned_until).not.toBeNull();
	expect(banned.strikes).toBe(0);
	const cleared: any[] = await sql(
		`SELECT cleared_reason FROM mklounge_strikes WHERE player = ? ORDER BY created_at, id`, [player]);
	expect(cleared.map(r => r.cleared_reason)).toEqual([null, null, 'ban', 'ban', 'ban']);

	// a longer expiry set by staff applies to strikes already given
	await sql(`INSERT INTO mklounge_settings (name, value) VALUES ('strike_expiry_days', 60)
	           ON DUPLICATE KEY UPDATE value = VALUES(value)`);
	try {
		await login(page, nom, LOUNGE_BOT_PASSWORD);
		expect(await strikesShown()).toBe(2);
	}
	finally {
		await sql(`DELETE FROM mklounge_settings WHERE name = 'strike_expiry_days'`);
	}
});

// Staff hand strikes out and take them back from the moderation page: set as a count, or one
// strike at a time from the list of those that count.
test('staff add and lift strikes by hand', async ({ page }) => {
	await login(page);
	const [player] = await createLoungeBots(1, 'manualstrike');
	const [{ nom }]: any = await sql(`SELECT nom FROM mkjoueurs WHERE id = ?`, [player]);
	const [me]: any = await sql(`SELECT id FROM mkjoueurs WHERE nom = 'wargor'`);
	const strikes = () => sql(
		`SELECT id, reason, added_by, cleared_reason FROM mklounge_strikes WHERE player = ? ORDER BY id`, [player]);

	await page.request.post('/admin-lounge.php', { form: { player: nom, action: 'add_strikes', count: '2' } });
	const added: any[] = await strikes();
	expect(added.map(r => [r.reason, r.added_by, r.cleared_reason])).toEqual([['staff', me.id, null], ['staff', me.id, null]]);

	await page.goto('/admin-lounge.php');
	await page.fill('#player', nom);
	await page.locator('form:has(#player) input[type="submit"]').click();
	const listed = page.locator('.lounge-strikes-table tr[data-strike]');
	await expect(listed).toHaveCount(2);
	await expect(listed.first()).toContainText(/not specified|non précisée/);
	await page.locator(`.lounge-strikes-table tr[data-strike="${added[0].id}"] input[type="submit"]`).click();
	await expect(listed).toHaveCount(1);
	expect((await strikes()).map((r: any) => r.cleared_reason)).toEqual(['staff', null]);
	const [state]: any = await sql(`SELECT strikes FROM mklounge_players WHERE player = ? AND season = 1`, [player]);
	expect(state.strikes).toBe(1);

	await page.request.post('/admin-lounge.php', { form: { player: nom, action: 'lift_all_strikes' } });
	expect((await strikes()).map((r: any) => r.cleared_reason)).toEqual(['staff', 'staff']);
	const logs: any[] = await sql(`SELECT log FROM mklogs WHERE log LIKE ? ORDER BY id`, [`LoungeStrikes ${player} %`]);
	expect(logs.map(r => r.log)).toEqual([`LoungeStrikes ${player} 2`, `LoungeStrikes ${player} 1`, `LoungeStrikes ${player} 0`]);
	await sql(`DELETE FROM mklogs WHERE log LIKE ?`, [`LoungeStrikes ${player} %`]);
});

// A lineup left waiting in the room for players who never come used to stay on "waiting for
// players" for good: the redirect to the void's page only came from the track choice, which
// a room short of its lineup never reaches.
test('a mogi voided before its first race sends the players waiting in the room to its page', async ({ page }) => {
	await login(page);
	const key = LOUNGE_KEY_MIN + 102;
	await sql(`INSERT IGNORE INTO mkprivgame SET id = ?, player = 0`, [key]);
	const { players } = await stageLaunchedMatch('voidwait', key, 4, 1, 0);
	const [room]: any = await sql(`SELECT id FROM mariokart WHERE link = ?`, [key]);
	await sql(`UPDATE mkjoueurs SET course = ? WHERE id = ?`, [room.id, players[0]]);
	const [{ nom }]: any = await sql(`SELECT nom FROM mkjoueurs WHERE id = ?`, [players[0]]);
	await login(page, nom, LOUNGE_BOT_PASSWORD);

	const waiting = await (await page.request.post('/api/getCourse.php', { form: { key: String(key) } })).json();
	expect(waiting.found).toBe(false);
	expect(waiting.loungeVoided).toBe(1);
	const [match]: any = await sql(`SELECT cancelled_reason FROM mklounge_matches WHERE privgame_key = ?`, [key]);
	expect(match.cancelled_reason).toBe('no_show');

	// and the page it is sent to says it was voided and that it cost this player nothing
	await page.goto('/lounge.php?key=' + key);
	await expect(page.locator('.lounge-voided-mine')).toHaveText(/No impact on your MMR|Aucun impact sur votre MMR/);
	await sql(`UPDATE mkjoueurs SET course = 0 WHERE id = ?`, [players[0]]);
});
