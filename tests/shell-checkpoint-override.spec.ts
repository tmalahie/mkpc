import { test, expect, Page } from '@playwright/test';

// The track crosses the finish line (checkpoint 0) twice per lap: between the
// overrides of checkpoints 1 and 2, then at the real end of the lap.
const checkpoint = [[100, 250, 100, 1], [250, 150, 100, 1], [400, 250, 100, 1]];
const start = [[150, 200], [150, 100], [300, 100], [300, 170]];
const midLap = [[300, 200], [300, 350], [150, 350], [150, 100], [450, 100], [450, 280]];
const bypass = [[300, 200], [300, 350], [150, 350], [150, 100], [300, 100]];
const endOfLap = [[450, 300], [450, 450], [150, 450], [150, 100], [300, 100], [300, 170]];
const cpu = (aipoints: number[][]) => ({ aipoints: [aipoints], airoutesmeta: { cpu: 1 } });

type Route = number[][];

async function startRace(page: Page, route: Route, extra: { checkpoints?: any[], overrides?: any[], lapOverrides?: any[] } = {}) {
  await page.goto('/mariokart.php');
  await page.waitForFunction(() => (window as any).mkDevEvents?.some((event: any) => event.name === 'main'));
  await page.evaluate((map) => {
    const listMaps = (window as any).listMaps;
    (window as any).listMaps = () => {
      const maps = listMaps();
      Object.assign(maps.map1, structuredClone(map));
      return maps;
    };
  }, {
    ...cpu(start),
    checkpoint: [...checkpoint, ...(extra.checkpoints || [])],
    collision: [],
    trous: [[], [], [], []],
    decor: {},
    lapOverrides: [
      ...(extra.lapOverrides || [
        { lap: 0, cp: 1, ...cpu(route) },
        { lap: 0, cp: 2, ...cpu(endOfLap) },
        { lap: 1, cp: 1, ...cpu(midLap) },
      ]),
      ...(extra.overrides || []),
    ],
  });
  await page.evaluate(() => (window as any).mkDev.startRace({ map: 1 }));
  await page.waitForFunction(() => (window as any).mkDevEvents.some((event: any) => event.type === 'raceStart'));
}

// Lists the lap/checkpoint override the shell moves to, and the checkpoint it is at.
// The game time jumps to 2000 once timeCondition is true, by default on the last of these overrides.
function followShell(page: Page, type: string, timeCondition = 'lapOverride() === 3'): Promise<number[][]> {
  return page.evaluate(({ type, timeCondition }) => (window as any).mkDevEval(`(() => {
    let time = 0;
    getActualGameTimeMS = () => time;
    for (const kart of aKarts) {
      kart.x = 5000;
      kart.y = 5000;
    }
    const type = ${JSON.stringify(type)};
    const kart = aKarts[0];
    addNewItem(kart, { type, team: -1, x: 150, y: 200, z: 0, theta: 180, owner: kart.id, target: -1,
      aipoint: 1, aimap: 0, ailap: 0, ailapt: 1, ailapc: 1, cooldown: itemBehaviors[type].cooldown0 });
    const shell = items[type].at(-1);
    const lapOverride = () => getCurrentLMap(shell.ailap).parentOverrideId ?? shell.ailap;
    const transitions = [];
    for (let i=0;i<400 && time<2100;i++) {
      const previous = lapOverride();
      itemBehaviors[type].move(shell);
      if (shell.deleted) break;
      if (lapOverride() !== previous) {
        const distances = oMap.checkpointCoords.map(cp => Math.hypot(cp.O[0]-shell.x, cp.O[1]-shell.y));
        transitions.push([lapOverride(), distances.indexOf(Math.min(...distances))]);
      }
      if (${timeCondition}) time = Math.max(time+20, 2000);
    }
    return transitions;
  })()`), { type, timeCondition });
}

for (const type of ['carapace-rouge', 'carapace-bleue']) {
  test(`a ${type} crossing the finish line mid-lap keeps its route until the next checkpoint override`, async ({ page }) => {
    await startRace(page, midLap);
    expect(await followShell(page, type)).toEqual([[1, 1], [2, 2], [3, 1]]);
  });

  test(`a ${type} finishes the lap if its route bypasses the next checkpoint override`, async ({ page }) => {
    await startRace(page, bypass);
    expect((await followShell(page, type)).slice(0, 2)).toEqual([[1, 1], [2, 0]]);
  });

  test(`a ${type} stays on the route of its lap when a time override starts`, async ({ page }) => {
    // With this many checkpoints, the end of the lap comes too early in the route to be counted
    const unused = Array.from({ length: 6 }, (_, i) => [10, 20 + 20*i, 20, 1]);
    await startRace(page, midLap, { checkpoints: unused, overrides: [{ time: 1000 }] });
    expect(await followShell(page, type)).toEqual([[1, 1], [2, 2], [3, 1]]);
  });

  test(`a ${type} doesn't skip overrides when a time override starts early in a lap`, async ({ page }) => {
    await startRace(page, midLap, { overrides: [{ time: 1000 }] });
    expect(await followShell(page, type, 'shell.ailapt === 2')).toEqual([[1, 1], [2, 2]]);
  });

  test(`a ${type} sees a checkpoint at the edge of an override zone`, async ({ page }) => {
    // The route leaves by the bottom, so it only crosses checkpoint 2 once:
    // a shell that missed it would still be on override 1 there.
    const route = [...midLap.slice(0, -1), [450, 400], [150, 400]];
    await startRace(page, route, { overrides: [{ zone: [[400, 250, 100, 60]], endOnExit: true }] });
    expect(await followShell(page, type, 'shell.y > 390')).toEqual([[1, 1], [2, 2]]);
  });

  for (const { name, overrides } of [
    { name: '', overrides: [] },
    { name: ' while a zone override is active', overrides: [{ zone: [[0, 0, 2000, 2000]], endOnExit: true }] },
  ]) {
    test(`a ${type} waits for the next lap to take its checkpoint override${name}`, async ({ page }) => {
      // Checkpoint 2 is crossed on lap 1, then on lap 2 where its override starts
      const loop = [[150, 100], [450, 100], [450, 350], [150, 350]];
      const lapOverrides = [{ lap: 0, cp: 1, ...cpu(loop) }, { lap: 1, cp: 2 }];
      await startRace(page, loop, { lapOverrides, overrides });
      expect(await followShell(page, type, 'shell.y > 340')).toEqual([[1, 1]]);
      expect(await followShell(page, type, 'lapOverride() === 2')).toEqual([[1, 1], [2, 2]]);
    });
  }

  test(`a ${type} stays on its lap when it goes back over the finish line to join its new route`, async ({ page }) => {
    const loop = [[120, 300], [150, 100], [300, 100], [300, 200], [450, 200], [450, 350], [150, 350]];
    await startRace(page, loop, { lapOverrides: [{ lap: 0, cp: 1, ...cpu(loop) }, { lap: 1, cp: 1 }] });
    expect(await followShell(page, type, 'shell.y > 340')).toEqual([[1, 1]]);
    expect(await followShell(page, type, 'lapOverride() === 2')).toEqual([[1, 1], [2, 1]]);
  });
}
