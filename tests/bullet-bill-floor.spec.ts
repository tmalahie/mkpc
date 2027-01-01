import { test, expect } from '@playwright/test';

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
