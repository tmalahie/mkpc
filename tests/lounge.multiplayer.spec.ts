import { test, expect } from '@playwright/test';
import { sql } from './helpers/db';
import { cleanupLoungeQueues, createLoungeBots, serializeLoungeSpec, loungeBotName, recordAlerts, LOUNGE_BOT_PASSWORD } from './helpers/lounge';

const BASE_URL = process.env.BASE_URL || 'http://127.0.0.1:8080';

// Real mogis, raced by one browser per member on the official tracks. Nobody drives:
// mkDev.finishLap() (scripts/mk-dev.js) ends each player's laps, and each vote is cast with
// the Random button. The game runs ten times faster (mkDevTimeScale), so the countdown, the
// results screens and the track vote take a few seconds instead of a minute.
test.describe.configure({ mode: 'serial' });
serializeLoungeSpec();

// The browser outlives the file: a page left open would go on racing, and ticking the lounge,
// through every spec that runs after this one.
test.afterEach(async ({ browser }) => {
	for (const context of browser.contexts())
		await context.close();
	await sql(`DELETE FROM mklounge_settings`);
});

async function login(page, pseudo: string, code: string) {
	const res = await page.request.post(BASE_URL + '/api/testcode.php', { form: { pseudo, code } });
	expect(Number(await res.text())).toBeGreaterThan(0);
	for (const header of res.headersArray().filter(h => h.name.toLowerCase() === 'set-cookie')) {
		const [name, value] = header.value.split(';')[0].split('=');
		await page.context().addCookies([{ name, value, domain: new URL(BASE_URL).hostname, path: '/' }]);
	}
}

async function tick(page) {
	await page.request.post(BASE_URL + '/api/lounge/tiers.php');
}

async function newPlayerPage(browser, tag: string, index: number) {
	const context = await browser.newContext({ viewport: { width: 1000, height: 700 } });
	await context.addInitScript(() => { (window as any).mkDevTimeScale = 0.1; });
	const page = await context.newPage();
	await login(page, loungeBotName(tag, index), LOUNGE_BOT_PASSWORD);
	return page;
}

const PERSOS = ['mario', 'luigi', 'peach', 'toad', 'yoshi', 'bowser', 'dk', 'wario'];

// A real FFA lineup, launched the way the lounge launches one, with every member looking at the
// room in a browser of their own. The characters are the ones they queued with, which the room
// preselects.
async function launchLineup(browser, tag: string, size: number, opts: { persos?: string[], beforeOpen?: (pages) => Promise<void>, joining?: number } = {}) {
	const persos = opts.persos || PERSOS;
	const joining = opts.joining ?? size;
	await cleanupLoungeQueues();
	await sql(`DELETE FROM mklounge_settings`);
	await sql(`INSERT INTO mklounge_settings (name, value) VALUES ('races_per_match', 3)`);
	const [tier]: any = await sql(`SELECT id FROM mklounge_tiers WHERE code = 'all'`);
	const players = await createLoungeBots(size, tag);
	const q: any = await sql(
		`INSERT INTO mklounge_queues (season, tier, status, ready_at) VALUES (1, ?, 'voting', NOW() - INTERVAL 1 HOUR)`,
		[tier.id]);
	for (let i = 0; i < size; i++)
		await sql(`INSERT INTO mklounge_queue_members (queue, player, voted_mode, perso) VALUES (?, ?, 'FFA', ?)`,
			[q.insertId, players[i], persos[i]]);

	const pages = [];
	for (let i = 1; i <= size; i++)
		pages.push(await newPlayerPage(browser, tag, i));
	if (opts.beforeOpen)
		await opts.beforeOpen(pages);
	await tick(pages[0]);
	await sql(`UPDATE mklounge_queues SET draft_turn_at = draft_turn_at - INTERVAL 1 MINUTE WHERE id = ?`, [q.insertId]);
	await tick(pages[0]);
	const [queue]: any = await sql(`SELECT status, privgame_key FROM mklounge_queues WHERE id = ?`, [q.insertId]);
	expect(queue.status).toBe('launched');
	const url = `${BASE_URL}/online.php?ranked&key=${queue.privgame_key}`;
	await Promise.all(pages.slice(0, joining).map(p => p.goto(url, { waitUntil: 'domcontentloaded' })));
	return { key: queue.privgame_key, players, pages };
}

async function waitForEvents(page, count: number, type: string, name?: string) {
	await page.waitForFunction(([count, type, name]) => (window as any).mkDevEvents.filter((e: any) =>
		e.type === type && (!name || e.name === name)).length >= count, [count, type, name] as const, { timeout: 60_000 });
}

async function voteRandom(page) {
	// the game sets the button's value as a property, which attribute selectors do not see
	await page.getByRole('button', { name: 'Random', exact: true }).click({ timeout: 60_000 });
}

// The server takes one more lap per update, so the player's kart completes its laps one at a
// time, each one counted before the next.
async function finishRace(page, race: number) {
	await waitForEvents(page, race, 'screen', 'race');
	const laps = await page.evaluate(() => (window as any).mkDevEval('oMap.tours'));
	for (let lap = 1; lap <= laps; lap++) {
		await expect.poll(() => page.evaluate((lap) => {
			if ((window as any).mkDevEval('oPlayers[0].tours') > lap)
				return true;
			try {
				(window as any).mkDev.finishLap();
			}
			catch (e) {
			}
			return false;
		}, lap), { timeout: 30_000, intervals: [500] }).toBe(true);
	}
	await waitForEvents(page, race, 'raceEnd');
}

// Players who walked out keep the next race waiting until the vote's deadline, 35 seconds after
// the last race: once everyone still in the room has voted, bring the deadline forward.
async function closeVote(key: number, voters: number[]) {
	await expect.poll(async () => {
		const [row]: any = await sql(`SELECT COUNT(*) AS n FROM mkjoueurs WHERE id IN (?) AND choice_map != 0`, [voters]);
		return Number(row.n);
	}, { timeout: 30_000 }).toBe(voters.length);
	await sql(`UPDATE mariokart SET time = UNIX_TIMESTAMP() WHERE link = ? AND map = -1`, [key]);
}

async function raceOnce(pages, race: number) {
	await Promise.all(pages.map(voteRandom));
	await Promise.all(pages.map(p => finishRace(p, race)));
}

test('a mogi voided at a race start sends the players still in the room to its results', async ({ browser }) => {
	test.setTimeout(120_000);
	const { key, players, pages } = await launchLineup(browser, 'mpvoid', 5);
	await raceOnce(pages, 1);

	// three of the five walk out, so the second race would need three bots
	for (const page of pages.slice(2))
		await page.context().close();
	const stayed = pages.slice(0, 2);
	// the page is left for the results without a "leave this site?" prompt in the way
	const dialogs: string[] = [];
	for (const page of stayed)
		page.on('dialog', dialog => { dialogs.push(dialog.type()); dialog.accept(); });
	await Promise.all(stayed.map(voteRandom));
	await closeVote(key, players.slice(0, 2));

	for (const page of stayed)
		await page.waitForURL('**/lounge.php?key=' + key, { timeout: 60_000 });
	const [match]: any = await sql(`SELECT cancelled_reason FROM mklounge_matches WHERE privgame_key = ?`, [key]);
	expect(match.cancelled_reason).toBe('too_many_bots');
	await expect(stayed[0].locator('body')).toContainText('too many players left');
	expect(dialogs).toEqual([]);
});

// A member who comes back mid-mogi can watch the race their substitute is driving under their
// own id. That bot must stay on the track for them - not be taken for the spectator's own kart
// and hidden, shifting every name after it by one.
test('a member watching their own substitute sees every kart', async ({ browser }) => {
	test.setTimeout(120_000);
	const { key, players, pages } = await launchLineup(browser, 'mpspec', 4);
	await raceOnce(pages, 1);
	await pages[3].context().close();

	// nobody drives race 2, so it lasts as long as the member needs to walk in on it
	const racers = pages.slice(0, 3);
	await Promise.all(racers.map(voteRandom));
	await closeVote(key, players.slice(0, 3));
	await waitForEvents(pages[0], 2, 'screen', 'race');

	const watcher = await newPlayerPage(browser, 'mpspec', 4);
	await watcher.goto(pages[0].url(), { waitUntil: 'domcontentloaded' });
	// back mid-race, a member waits for the next one - unless they ask to watch this one
	await watcher.getByLabel('Spectator mode').check();
	await waitForEvents(watcher, 1, 'spectatorOn');
	await expect.poll(() => watcher.evaluate(() => (window as any).mkDev.karts().length), { timeout: 30_000 }).toBe(4);
	const karts = await watcher.evaluate(() => (window as any).mkDev.karts());
	expect(karts.map((k: any) => k.id).sort()).toEqual([...players].sort());
	// each tag on its own kart: the substitute keeps its member's name
	for (const kart of karts)
		expect(kart.nick).toBe(loungeBotName('mpspec', players.indexOf(kart.id) + 1));
});

// A lineup that never turns up is voided at the join timeout, before any race. The player who
// did turn up sat on "waiting for players" for good: the redirect to the void's page only came
// with the track vote, which a room short of its lineup never reaches.
test('a mogi voided before its first race sends the player waiting in the room to its page', async ({ browser }) => {
	test.setTimeout(120_000);
	const { key, players, pages } = await launchLineup(browser, 'mpnoshow', 4, { joining: 1 });
	const waiting = pages[0];
	await expect.poll(async () => {
		const [row]: any = await sql(`SELECT course FROM mkjoueurs WHERE id = ?`, [players[0]]);
		return row.course;
	}, { timeout: 60_000 }).toBeGreaterThan(0);
	// the join window runs out while they wait
	await sql(`UPDATE mklounge_queues SET launched_at = NOW() - INTERVAL 1 HOUR WHERE privgame_key = ?`, [key]);
	await waiting.waitForURL('**/lounge.php?key=' + key, { timeout: 60_000 });
	const [match]: any = await sql(`SELECT cancelled_reason FROM mklounge_matches WHERE privgame_key = ?`, [key]);
	expect(match.cancelled_reason).toBe('no_show');
	await expect(waiting.locator('.lounge-results-sub')).toContainText(/never turned up/);
	await expect(waiting.locator('.lounge-voided-mine')).toContainText(/No impact on your MMR or strike count/);
});

// Anyone can retune the stats of a character someone else made, and races it with those
// (mkchisto). The room preselects the character a member queued with, and has to load it with
// their stats too, not its author's - for every race of the mogi, however the page was opened.
test('a member races the character they queued with on the stats they gave it', async ({ browser }) => {
	test.setTimeout(120_000);
	const sprites = 'cp-e2etuned-' + Date.now();
	const res: any = await sql(
		`INSERT INTO mkchars (name, identifiant, identifiant2, identifiant3, identifiant4, sprites, acceleration, speed, handling, mass)
		VALUES ('e2e tuned', 0, 0, 0, 0, ?, 0.5, 0.5, 0.5, 0.5)`, [sprites]);
	const charId = res.insertId;
	try {
		const { pages } = await launchLineup(browser, 'mptuned', 4, {
			persos: [sprites, ...PERSOS.slice(1)],
			// Daisy's stats, on the 0-24 scale of the character page's sliders
			beforeOpen: async (pages) => {
				const tuned = await pages[0].request.post(BASE_URL + '/api/selectPerso.php', {
					form: { id: String(charId), acceleration: '24', speed: '9', handling: '24', mass: '6' }
				});
				expect(await tuned.text()).toBe('1');
			}
		});
		for (let race = 1; race <= 2; race++) {
			await Promise.all(pages.map(voteRandom));
			await waitForEvents(pages[0], race, 'screen', 'race');
			const [perso, stats] = await pages[0].evaluate(() => (window as any).mkDevEval('[strPlayer[0], cp[strPlayer[0]]]'));
			expect(perso).toBe(sprites);
			expect(stats).toEqual([1, 0.375, 1, 0.25]);
			await Promise.all(pages.map(p => finishRace(p, race)));
		}
	}
	finally {
		// selecting it also put it first in the device's recent characters
		await sql(`UPDATE mkpersosel SET perso1 = perso2, perso2 = -1 WHERE perso1 = ?`, [charId]);
		await sql(`UPDATE mkpersosel SET perso2 = -1 WHERE perso2 = ?`, [charId]);
		await sql(`DELETE FROM mkchisto WHERE id = ?`, [charId]);
		await sql(`DELETE FROM mkchars WHERE id = ?`, [charId]);
	}
});

// Players kept missing the first track vote with the game in a background tab, and lost their
// place to a bot. That vote now rings and, when the tab is not in front, shows a notification;
// the later ones, with everyone already at the game, stay quiet.
test('the first track vote of a mogi rings and notifies a player who is looking elsewhere', async ({ browser }) => {
	test.setTimeout(120_000);
	const { pages } = await launchLineup(browser, 'mpalert', 4, {
		beforeOpen: async (pages) => {
			for (const page of pages)
				await recordAlerts(page.context(), { away: true });
		}
	});
	const trackVoteAlerts = (page) => page.evaluate(() => {
		const w = window as any;
		return {
			notifications: w.__notifications.filter((n: any) => n.tag === 'lounge-track-vote').length,
			rings: w.__media.filter((m: any) => m.type === 'play' && /ctalert\.mp3$/.test(m.src)).length
		};
	});

	await waitForEvents(pages[0], 1, 'screen', 'cupSelect');
	await expect.poll(() => trackVoteAlerts(pages[0])).toEqual({ notifications: 1, rings: 1 });

	await raceOnce(pages, 1);
	await waitForEvents(pages[0], 2, 'screen', 'cupSelect');
	expect(await trackVoteAlerts(pages[0])).toEqual({ notifications: 1, rings: 1 });
});

// What the lineup said in its queue opens the room's chat, once each and in order, whatever the
// number of races, and the results page goes on with all of it.
test('the lineup\'s chat follows it from the queue to the results', async ({ browser }) => {
	test.setTimeout(150_000);
	const shots = process.env.CHAT_SHOTS;
	const { key, pages } = await launchLineup(browser, 'mpchat', 4, {
		beforeOpen: async (pages) => {
			await sql(`UPDATE mklounge_settings SET value = 2 WHERE name = 'races_per_match'`);
			const { queue } = await (await pages[0].request.post(BASE_URL + '/api/lounge/poll.php')).json();
			const messages = [[0, 'FFA or 2v2?'], [1, '2v2 for me'], [2, 'FFA!'], [0, 'ok, FFA']] as const;
			for (const [i, msg] of messages)
				await pages[i].request.post(BASE_URL + '/api/lounge/chat.php', { form: { queue: String(queue.id), msg } });
		}
	});
	const queueLines = ['FFA or 2v2?', '2v2 for me', 'FFA!', 'ok, FFA'];
	const chat = (page) => page.locator('.online-chat-message');
	for (const page of pages)
		await expect(chat(page)).toHaveText(queueLines, { timeout: 60_000 });
	await pages[3].locator('.online-chat-answer input[name="rMessage"]').fill('good luck');
	await pages[3].locator('.online-chat-answer input[name="rMessage"]').press('Enter');
	for (const page of pages)
		await expect(chat(page)).toHaveText([...queueLines, 'good luck']);
	if (shots) await pages[0].screenshot({ path: shots + '/room.png' });

	await raceOnce(pages, 1);
	await expect(chat(pages[0])).toHaveText([...queueLines, 'good luck'], { timeout: 30_000 });
	for (const page of pages)
		page.on('dialog', dialog => dialog.accept());
	await raceOnce(pages, 2);
	for (const page of pages)
		await page.waitForURL('**/lounge.php?key=' + key, { timeout: 60_000 });

	// everything was read in the room, so nothing is news here
	await expect(pages[0].locator('.lounge-chat-toggle')).toBeVisible();
	await expect(pages[0].locator('.lounge-chat-unread')).toBeHidden();
	if (shots) await pages[0].screenshot({ path: shots + '/results-folded.png' });
	await pages[0].locator('.lounge-chat-toggle').click();
	await expect(pages[0].locator('.lounge-chat-content')).toHaveText([...queueLines, 'good luck']);
	await pages[0].locator('.lounge-chat-input').fill('gg');
	await pages[0].locator('.lounge-chat-input').press('Enter');
	await expect(pages[1].locator('.lounge-chat-unread')).toHaveText('1', { timeout: 30_000 });
	if (shots) await pages[0].screenshot({ path: shots + '/results-open.png' });
});
