import { test, expect, Page } from '@playwright/test';
import { createCircuit } from './helpers/mkpc';
import { sql } from './helpers/db';
import { CHALLENGER, ensureChallenger, newMember, loginAs } from './helpers/challenges';

// A challenge with a time limit turns the in-game chrono into a countdown of the
// time left, which stops at zero and turns red ("Survive more than X": green).
// Time trial keeps the normal chrono, and the end of a race shows the real time.

const TIME_LIMIT = 2;

test.beforeAll(async () => {
  await ensureChallenger();
});

async function addActiveChallenge(circuitId: number, data: object): Promise<number> {
  await sql(
    'INSERT IGNORE INTO mkclrace SET type = "mkcircuits", circuit = ?, identifiant = ?, identifiant2 = 0, identifiant3 = 0, identifiant4 = 0',
    [circuitId, CHALLENGER.identifiant]
  );
  const [{ id: clist }]: any = await sql('SELECT id FROM mkclrace WHERE type = "mkcircuits" AND circuit = ?', [circuitId]);
  const res: any = await sql(
    'INSERT INTO mkchallenges SET clist = ?, name = "", difficulty = 0, data = ?, status = "active"',
    [clist, JSON.stringify(data)]
  );
  return res.insertId;
}

function timerMS(text: string): number {
  const [, min, sec, ms] = text.match(/(\d+)'(\d+)"(\d+)/)!;
  return (+min * 60 + +sec) * 1000 + +ms;
}

async function startChallengeRace(page: Page, url: string, mode: string, challenge: number) {
  await page.goto(url);
  await page.waitForFunction(() => (window as any).mkDevEvents.some((e: any) => e.type === 'screen'));
  await page.evaluate(([mode, challenge]) => (window as any).mkDev.startRace({ mode, challenge }), [mode, challenge] as const);
  await page.waitForFunction(() => (window as any).mkDevEvents.some((e: any) => e.type === 'raceStart'));
}

test('a time-limited challenge counts down to a red zero, and the finish shows the race time', async ({ browser }) => {
  const page = await newMember(browser);
  await loginAs(page.request, CHALLENGER.name, CHALLENGER.password);
  const circuitId = await createCircuit(page.request, { author: 'e2e-challenge-countdown' });
  const challengeId = await addActiveChallenge(circuitId, { goal: { type: 'finish_circuit_time', value: TIME_LIMIT }, constraints: [] });
  const timer = page.locator('#temps0');

  await startChallengeRace(page, '/circuit.php?id=' + circuitId, 'VS', challengeId);

  await test.step('the chrono shows the time left', async () => {
    await expect.poll(async () => timerMS(await timer.innerText())).toBeGreaterThan(0);
    const first = timerMS(await timer.innerText());
    expect(first).toBeLessThanOrEqual(TIME_LIMIT * 1000);
    await expect.poll(async () => timerMS(await timer.innerText())).toBeLessThan(first);
    await expect(timer).not.toHaveClass(/timer-expired/);
    await page.screenshot({ path: test.info().outputPath('countdown-running.png') });
  });

  await test.step('it stops at zero and turns red', async () => {
    await expect(timer).toHaveClass(/timer-expired/, { timeout: TIME_LIMIT * 1000 + 5000 });
    await expect(timer).toHaveText(`0'00"000`);
    expect(await timer.evaluate((el) => getComputedStyle(el).color)).toBe('rgb(255, 51, 51)');
    await page.screenshot({ path: test.info().outputPath('countdown-expired.png') });
  });

  await test.step('at the finish, the chrono shows the real race time', async () => {
    await page.evaluate(() => (window as any).mkDev.finishRace());
    await expect(page.locator('#infos0')).toBeVisible();
    const raceTime = await page.evaluate(() => (window as any).mkDevEval('getActualGameTimeMS()'));
    expect(raceTime).toBeGreaterThan(TIME_LIMIT * 1000);
    await expect(timer).not.toHaveClass(/timer-expired/);
    expect(timerMS(await timer.innerText())).toBe(raceTime);
  });
});

test('time trial keeps the normal chrono, even with a time limit', async ({ browser }) => {
  const page = await newMember(browser);
  await loginAs(page.request, CHALLENGER.name, CHALLENGER.password);
  const circuitId = await createCircuit(page.request, { author: 'e2e-challenge-countdown-tt' });
  const challengeId = await addActiveChallenge(circuitId, { goal: { type: 'finish_circuit_time', value: TIME_LIMIT }, constraints: [] });
  const timer = page.locator('#temps0');

  await startChallengeRace(page, '/circuit.php?id=' + circuitId, 'CM', challengeId);
  await expect.poll(async () => timerMS(await timer.innerText()), { timeout: 10_000 }).toBeGreaterThan(TIME_LIMIT * 1000);
  await expect(timer).not.toHaveClass(/timer-expired/);

  await page.evaluate(() => (window as any).mkDev.finishRace());
  await expect(page.locator('#infos0')).toBeVisible();
  const raceTime = await page.evaluate(() => (window as any).mkDevEval('getActualGameTimeMS()'));
  expect(timerMS(await page.locator('#infos0').innerText())).toBe(raceTime);
});

// Built-in arena 57, with a challenge added to the page's list: no arena to create.
async function startBattleChallenge(page: Page, data: object) {
  await page.goto('/mariokart.php');
  await page.waitForFunction(() => (window as any).mkDevEvents.some((e: any) => e.type === 'screen'));
  await page.evaluate((data) => (window as any).mkDevEval(`
    challenges.track[getMapId(oMaps.map57)] = {list: [{id: -1, status: "active", clkey: "e2e", description: {main: "e2e"}, data: ${JSON.stringify(data)}}]};
  `), data);
  await page.evaluate(() => (window as any).mkDev.startRace({ mode: 'BB', map: 57, challenge: -1 }));
  await page.waitForFunction(() => (window as any).mkDevEvents.some((e: any) => e.type === 'raceStart'));
}

test('a battle with a time limit ends on the elapsed time, not the red zero', async ({ page }) => {
  await startBattleChallenge(page, { goal: { type: 'finish_arena' }, constraints: [{ type: 'time', value: 1 }] });
  const timer = page.locator('#temps0');
  await expect(timer).toHaveClass(/timer-expired/, { timeout: 6000 });
  await expect(timer).toHaveText(`0'00"000`);

  await page.evaluate(() => (window as any).mkDevEval('for (var i=1;i<aKarts.length;i++) aKarts[i].loose = true'));
  await page.waitForFunction(() => (window as any).mkDevEvents.some((e: any) => e.type === 'raceEnd'));
  const raceTime = await page.evaluate(() => (window as any).mkDevEval('getActualGameTimeMS()'));
  expect(raceTime).toBeGreaterThan(1000);
  await expect(timer).not.toHaveClass(/timer-expired/);
  expect(timerMS(await timer.innerText())).toBe(raceTime);
});

test('a challenge won before its time limit keeps the countdown until its popup is closed', async ({ page }) => {
  await startBattleChallenge(page, { goal: { type: 'hit', value: 1 }, constraints: [{ type: 'time', value: 60 }] });
  const timer = page.locator('#temps0');
  const gameTimeMS = () => page.evaluate(() => (window as any).mkDevEval('getActualGameTimeMS()'));
  await expect.poll(async () => timerMS(await timer.innerText())).toBeLessThan(59_500);

  await page.evaluate(() => (window as any).mkDevEval('challengeSucceeded(clSelected)'));
  const popup = page.locator('#challenge-popup--1');
  await expect(popup).toBeVisible();
  expect(await page.evaluate(() => (window as any).mkDevEval('pause'))).toBe(true);
  const timeLeft = timerMS(await timer.innerText());
  expect(timeLeft).toBeGreaterThan(55_000);
  await page.screenshot({ path: test.info().outputPath('won-popup.png') });

  await test.step('resuming with the popup still open keeps the time left', async () => {
    await page.evaluate(() => (window as any).mkDevEval('reprendre(true)'));
    const resumedAt = await gameTimeMS();
    await expect.poll(gameTimeMS).toBeGreaterThan(resumedAt + 500);
    expect(timerMS(await timer.innerText())).toBe(timeLeft);
  });

  await test.step('closing the popup brings back the elapsed time', async () => {
    await page.evaluate(() => (window as any).closeChallengePopup(-1));
    await expect.poll(async () => Math.abs(timerMS(await timer.innerText()) - await gameTimeMS())).toBeLessThan(300);
    await expect(timer).not.toHaveClass(/timer-expired|timer-reached/);
  });
});

test('closing the success popup during the pause brings back the elapsed time at once', async ({ page }) => {
  await startBattleChallenge(page, { goal: { type: 'hit', value: 1 }, constraints: [{ type: 'time', value: 60 }] });
  const timer = page.locator('#temps0');
  await expect.poll(async () => timerMS(await timer.innerText())).toBeLessThan(59_500);
  await page.evaluate(() => (window as any).mkDevEval('challengeSucceeded(clSelected)'));
  await expect(page.locator('#challenge-popup--1')).toBeVisible();

  await page.evaluate(() => (window as any).closeChallengePopup(-1));
  expect(await page.evaluate(() => (window as any).mkDevEval('pause'))).toBe(true);
  const gameTime = await page.evaluate(() => (window as any).mkDevEval('getActualGameTimeMS()'));
  expect(timerMS(await timer.innerText())).toBe(gameTime);
});

test('"Survive more than X" counts down to a green zero, which stays after the success', async ({ page }) => {
  await startBattleChallenge(page, { goal: { type: 'survive', value: 1 }, constraints: [] });
  const timer = page.locator('#temps0');
  await expect.poll(async () => timerMS(await timer.innerText())).toBeGreaterThan(0);
  await expect(timer).toHaveClass(/timer-reached/, { timeout: 6000 });
  await expect(timer).toHaveText(`0'00"000`);
  expect(await timer.evaluate((el) => getComputedStyle(el).color)).toBe('rgb(51, 238, 51)');
  await page.screenshot({ path: test.info().outputPath('survive-reached.png') });
  expect(await page.evaluate(() => (window as any).mkDevEval('clSelected'))).toBeUndefined();
  await page.waitForTimeout(500);
  await expect(timer).toHaveText(`0'00"000`);
  await expect(timer).toHaveClass(/timer-reached/);
});

test('a race without a time limit keeps the normal chrono', async ({ browser }) => {
  const page = await newMember(browser);
  await loginAs(page.request, CHALLENGER.name, CHALLENGER.password);
  const circuitId = await createCircuit(page.request, { author: 'e2e-challenge-countdown-none' });
  const challengeId = await addActiveChallenge(circuitId, { goal: { type: 'finish_circuit' }, constraints: [] });
  const timer = page.locator('#temps0');

  await startChallengeRace(page, '/circuit.php?id=' + circuitId, 'VS', challengeId);
  await expect.poll(async () => timerMS(await timer.innerText()), { timeout: 10_000 }).toBeGreaterThan(TIME_LIMIT * 1000);
  await expect(timer).not.toHaveClass(/timer-expired/);
});
