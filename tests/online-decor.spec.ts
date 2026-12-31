import { test, expect, Page } from '@playwright/test';
import { sql } from './helpers/db';
import { loginAs } from './helpers/challenges';
import { createLoungeBots, loungeBotName, serializeLoungeSpec, LOUNGE_BOT_PASSWORD } from './helpers/lounge';
import { activate, allDecors, decorParams } from './helpers/decor';
import { BASE_URL } from './helpers/environment';

// Decor is not sent online: each player computes it from the timer and the place of the items in
// their list. So it must not depend on which overrides are active for them.

const TAG = 'online-decor';
const LINK = 889101;

// its players are lounge bots, which a lounge spec's cleanup deletes
serializeLoungeSpec();

test.afterEach(async ({ browser }) => {
  for (const context of browser.contexts())
    await context.close();
});

const waitForEvent = (page: Page, type: string, name?: string) => page.waitForFunction(([type, name]) =>
  (window as any).mkDevEvents?.some((event: any) => event.type === type && (!name || event.name === name)), [type, name] as const, { timeout: 60_000 });

test('players who activate overrides at different times see the same decor', async ({ browser }) => {
  test.setTimeout(150_000);
  const players = await createLoungeBots(2, TAG);
  await sql('REPLACE INTO mkprivgame SET id = ?, player = ?', [LINK, players[0]]);
  await sql('REPLACE INTO mkgameoptions SET id = ?, rules = ?', [LINK, JSON.stringify({ friendly: 1, localScore: 1, minPlayers: 2, maxPlayers: 2 })]);

  const areas = [[400, 20], [400, 80], [460, 20]];
  const zones = areas.map(([x, y]) => ({ zone: [[x - 15, y - 15, 30, 30]], endOnExit: true }));
  const decor = { decor: allDecors([60, 60], 1), decorparams: { ...decorParams(), extra: { truck: decorParams().extra.truck } } };
  const track = {
    ...decor, collision: [], horspistes: {}, trous: [[], [], [], []], sauts: [], accelerateurs: [], arme: [], tours: 5,
    lapOverrides: [
      { lap: 1, decor: allDecors([90, 90], 1), decorparams: undefined },
      { ...zones[0], decor: allDecors([70, 100], 2), decorparams: undefined },
      { ...zones[1], collision: [[0, 0, 5, 5]] },
      // Stays on, to combine it with the other ones
      { zone: [[445, 5, 30, 30]], decor: allDecors([120, 70], 2), decorparams: undefined },
    ],
  };

  const pages: Page[] = [];
  for (let i = 1; i <= 2; i++) {
    const context = await browser.newContext({ baseURL: BASE_URL, viewport: { width: 1000, height: 700 } });
    await context.addInitScript(() => { (window as any).mkDevTimeScale = 0.1; });
    await loginAs(context.request, loungeBotName(TAG, i), LOUNGE_BOT_PASSWORD);
    pages.push(await context.newPage());
  }
  await Promise.all(pages.map(async (page, i) => {
    await page.goto('/online.php?key=' + LINK, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => (window as any).mkDevEval);
    await page.evaluate((track) => {
      const maps = (window as any).mkDevEval('oMaps');
      for (const key in maps)
        if (maps[key].checkpoint) Object.assign(maps[key], structuredClone(track));
    }, track);
    await page.locator('#perso-selector-' + ['mario', 'luigi'][i]).click({ timeout: 30_000 });
  }));
  // A browser also creates the combinations of the other player, whenever it hears of them. So each
  // one starts with another combination, before the players move
  const firstCombinations = [{ frame: 20, code: activate(1, [1, 2]) }, { frame: 60, code: activate(1, [0, 2]) }];
  await Promise.all(pages.map(async (page, i) => {
    await page.getByRole('button', { name: 'Random', exact: true }).click({ timeout: 60_000 });
    await waitForEvent(page, 'screen', 'countdown');
    await page.evaluate(({ frame, code }) => (window as any).mkDevEval(`(() => {
      window.decorAt = {};
      const move = moveDecor;
      moveDecor = () => {
        if (timer === ${frame}) ${code}
        move();
        window.decorAt[timer] = lMaps.slice(0, 5).map((lMap) => lMap.decor && Object.entries(lMap.decor).map(([type, items]) =>
          type + ' ' + items.map((item) => [item[0], item[1], item[3]].map((x) => Math.round(x * 1000) / 1000 || 0)).join(' ')));
      };
    })()`), firstCombinations[i]);
    await waitForEvent(page, 'raceStart');
    await page.waitForFunction(() => (window as any).mkDevEval('timer') > 80);
  }));

  // One goes through the overrides in an order, the other one in another, at their own pace
  const visit = async (page: Page, order: number[], delay: number) => {
    for (const area of order) {
      await page.waitForTimeout(delay);
      await page.evaluate(([x, y]) => (window as any).mkDev.teleport(x, y), areas[area]);
    }
    await page.waitForFunction(() => (window as any).mkDevEval('timer') > 260, null, { timeout: 40_000 });
    return page.evaluate(() => ({ decorAt: (window as any).decorAt, combinations: (window as any).mkDevEval('lMaps.slice(5).map((lMap) => [lMap.parentOverrideId, ...lMap.conditionOverrideIds].join())') }));
  };
  const [first, second] = await Promise.all([visit(pages[0], [0, 2, 1, 0], 600), visit(pages[1], [2, 0, 1], 1500)]);

  // The combinations of overrides were not created in the same order
  expect(first.combinations).toEqual(['0,1,2', '0,0,2']);
  expect(second.combinations).toEqual(['0,0,2', '0,1,2']);
  const frames = Object.keys(first.decorAt).filter((frame) => second.decorAt[frame]);
  expect(frames.length).toBeGreaterThan(200);
  for (const frame of frames)
    expect(second.decorAt[frame], 'frame ' + frame).toEqual(first.decorAt[frame]);
});
