import { test, expect, request as playwrightRequest } from '@playwright/test';
import { sql } from './helpers/db';
import { createLoungeBots, loungeBotName, LOUNGE_BOT_PASSWORD } from './helpers/lounge';

// Once everyone has voted, a getMap.php poll waits 100 ms for the race to be published and
// reads the room again. A poll that began just before the race started used to read the new
// track but keep the vote deadline, a timestamp in seconds, as the start time: the countdown
// was then set billions of milliseconds in the past, which setTimeout wraps to days, and that
// client was left on the starting grid until it reloaded the page.

const TAG = 'racestart';

async function loggedIn(baseURL: string, index: number) {
	const ctx = await playwrightRequest.newContext({ baseURL });
	const res = await ctx.post('/api/testcode.php', { form: { pseudo: loungeBotName(TAG, index), code: LOUNGE_BOT_PASSWORD } });
	expect(Number(await res.text())).toBeGreaterThan(0);
	return ctx;
}

function parseChoice(body: string) {
	const m = body.match(/\],(-?\d+),(-?\d+),(-?\d+),\{/);
	expect(m, body).not.toBeNull();
	return { map: Number(m![1]), startIn: Number(m![2]), connect: Number(m![3]) };
}

test('a poll caught by the race start is told when the race starts', async ({ baseURL }) => {
	test.setTimeout(60_000);
	const [first, second, watcher] = await createLoungeBots(3, TAG);
	const players = [await loggedIn(baseURL!, 1), await loggedIn(baseURL!, 2)];
	const spectator = await loggedIn(baseURL!, 3);

	for (let attempt = 0; attempt < 5; attempt++) {
		const room: any = await sql(`INSERT INTO mariokart (map, time, cup, mode, link) VALUES (-1, UNIX_TIMESTAMP() + 30, 0, 0, 0)`);
		const course = room.insertId;
		try {
			await sql(`UPDATE mkjoueurs SET course = ?, choice_map = 1, choice_rand = 0 WHERE id IN (?, ?)`, [course, first, second]);
			const spectatorRow: any = await sql(`INSERT INTO mkspectators (course, player, state) VALUES (?, ?, 'joined')`, [course, watcher]);

			const watching = spectator.post('/api/getMap.php', { form: { spectator: String(spectatorRow.insertId) } });
			await new Promise(resolve => setTimeout(resolve, 30));
			const starting = players[0].post('/api/getMap.php');
			const [watched, started] = await Promise.all([watching, starting]);

			const startedChoice = parseChoice(await started.text());
			expect(startedChoice.map).toBeGreaterThanOrEqual(0);
			const watchedChoice = parseChoice(await watched.text());
			if (watchedChoice.map < 0)
				continue;
			expect(Math.abs(watchedChoice.startIn - startedChoice.startIn)).toBeLessThan(5000);
			expect(watchedChoice.connect).toBe(startedChoice.connect);
			return;
		}
		finally {
			await sql(`UPDATE mkjoueurs SET course = 0, choice_map = 0 WHERE id IN (?, ?, ?)`, [first, second, watcher]);
			await sql(`DELETE FROM mkplayers WHERE course = ?`, [course]);
			await sql(`DELETE FROM mkspectators WHERE course = ?`, [course]);
			await sql(`DELETE FROM mariokart WHERE id = ?`, [course]);
		}
	}
	throw new Error('the spectator\'s poll never overlapped the race start');
});
