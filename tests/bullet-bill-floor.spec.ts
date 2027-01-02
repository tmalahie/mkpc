import { test, expect, Page } from '@playwright/test';
import { CompleteEditor, IMAGE } from './helpers/complete-editor';

test('the Bullet Bill follows elevators and the roofs below it', async ({ page }) => {
  await page.goto('/mariokart.php');
  await page.waitForFunction(() => (window as any).mkDevEvents?.some((event: any) => event.name === 'main'));
  await page.evaluate(() => (window as any).mkDev.startRace({ map: 1 }));
  await page.waitForFunction(() => (window as any).mkDevEvents.some((event: any) => event.type === 'raceStart'));

  const heights = await page.evaluate(() => (window as any).mkDevEval(`(() => {
    collisionLap = 0;
    Object.assign(getCurrentLMap(0), {
      trous: {},
      collision: { rectangle: [[100, 100, 20, 20], [200, 100, 20, 20], [300, 100, 20, 20]], polygon: [] },
      collisionProps: { rectangle: [{ z: 1 }, { z: 2 }, { z: 1 }], polygon: [] },
      elevators: { rectangle: [[[100, 200, 20, 20], [0, 2]], [[130, 200, 20, 20], [2, 2]], [[300, 95, 20, 30], [2, 2]]], polygon: [] },
    });
    const level = (z0) => z0 == null ? 0 : Math.round(z0 / getPointHeight(1) * 100) / 100;
    const flyOver = (points, z0) => {
      const bill = { billball: 1, z: 2, z0 };
      return points.map(([x, y]) => {
        bill.x = x;
        bill.y = y;
        followFloorUnderBulletBill(bill);
        return level(bill.z0);
      });
    };
    return {
      fromGround: flyOver([[110, 110], [150, 150], [210, 110]]),
      fromRoof: flyOver([[210, 110]], getPointHeight(1)),
      upperLane: flyOver([[110, 210], [140, 210], [310, 110], [160, 210]]),
    };
  })()`));
  expect(heights).toEqual({
    // On the ground, the Bill gets onto a height 1 roof and off it, but not onto a height 2 wall
    fromGround: [1, 0, 0],
    fromRoof: [2],
    // The upper lane stays at height 2 over its elevators, a lower roof included, and drops off them
    upperLane: [2, 2, 2, 0],
  });
});

// Real tracks, played on map.php: zone overrides limited in height pick what a kart is on.
// The kart walks a path through mkDev.followPath, which runs the game's floor and override code.
const WHOLE_TRACK = [[0, 0, IMAGE.w, IMAGE.h]];

function heightZone(zoneMeta: object) {
  return { main: {}, meta: { zone: WHOLE_TRACK, zoneMeta, endOnExit: true, modes: ['options'] } };
}

function track(content: object) {
  return {
    main: { theme: 'dark', startposition: [500, 300], startrotation: 180, startdirection: 0, aiclosed: [1], tours: 3, bgimg: 2, music: 3, bgcolor: [10, 20, 30] },
    aipoints: [[[500, 300], [500, 100], [100, 100], [100, 300]]],
    checkpoint: [[480, 280, 60, 0], [80, 180, 60, 0]],
    arme: [],
    ...content,
  };
}

async function playTrack(page: Page, baseURL: string, payload: object) {
  const editor = await CompleteEditor.create(page, 'race', baseURL);
  await editor.seed(payload);
  await page.addInitScript(() => { (window as any).mkDevTimeScale = 0.1; });
  await page.goto('/map.php?i=' + editor.id);
  await page.locator('#mariokartcontainer input[type=button]').first().waitFor();
  await page.evaluate(() => (window as any).mkDev.startRace({ players: 2 }));
  await page.waitForFunction(() => (window as any).mkDevEvents.some((e: any) => e.type === 'raceStart')).catch((e) => { throw new Error(e + '\n' + editor.errors.join('\n')); });
  return editor;
}

// The overrides active at each point, and the floor level
function followPath(page: Page, points: number[][], bill: boolean) {
  return page.evaluate(({ points, bill }) => {
    const mkDev = (window as any).mkDev;
    const cpu = mkDev.karts().find((k: any) => k.cpu).id;
    return mkDev.followPath(cpu, points, { start: { tours: 1, demitours: 0 }, bill })
      .map((p: any) => ({ z0: p.z0, overrides: p.overrides }));
  }, { points, bill });
}

test('an elevator takes karts and the Bullet Bill into the override of the upper floor', async ({ page, baseURL }) => {
  // NS2 Rainbow Road (#242): override 1 is the ground, override 2 the lane at height 2,
  // reached by a [0,2] elevator and kept up by [2,2] elevators
  const editor = await playTrack(page, baseURL!, track({
    collision: [[560, 20, 20, 20]],
    elevators: [[[200, 180, 40, 40], [0, 2]], [[240, 180, 160, 40], [2, 2]]],
    lapOverrides: [heightZone({ maxHeight: 1 }), heightZone({ minHeight: 2 })],
  }));
  const path = [[150, 200], [220, 200], [300, 200], [450, 200]];
  const expected = [
    { z0: 0, overrides: [1] },
    { z0: 2, overrides: [2] },
    { z0: 2, overrides: [2] },
    { z0: 0, overrides: [1] },
  ];
  expect(await followPath(page, path, false), 'a kart on the ground').toEqual(expected);
  expect(await followPath(page, path, true), 'a Bullet Bill').toEqual(expected);
  expect(editor.errors).toEqual([]);
});

test('the Bullet Bill flies onto a low wall used as a roof and into its override', async ({ page, baseURL }) => {
  // Delfino Square (#267): override 1 is limited to heights 1 to 2, and its Bill route runs over
  // height 1 buildings. A height 2 wall is too high to get onto from the ground.
  const editor = await playTrack(page, baseURL!, track({
    collision: [[200, 180, 40, 40], [300, 180, 40, 40]],
    collisionProps: { 0: { z: 1 }, 1: { z: 2 } },
    lapOverrides: [heightZone({ minHeight: 1, maxHeight: 2 })],
  }));
  const path = [[150, 200], [220, 200], [270, 200], [320, 200]];
  expect(await followPath(page, path, true)).toEqual([
    { z0: 0, overrides: [] },
    { z0: 1, overrides: [1] },
    { z0: 0, overrides: [] },
    { z0: 0, overrides: [] },
  ]);
  expect(editor.errors).toEqual([]);
});
