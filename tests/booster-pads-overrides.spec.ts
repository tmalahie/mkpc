import { test, expect } from '@playwright/test';

test('booster pads keep their size on a track with overrides', async ({ page }) => {
  await page.goto('/mariokart.php');
  await page.waitForFunction(() => (window as any).mkDevEvents?.some((event: any) => event.name === 'main'));
  await page.evaluate(() => {
    const listMaps = (window as any).listMaps;
    (window as any).listMaps = () => {
      const maps = listMaps();
      Object.assign(maps.map1, {
        accelerateurs: [[10, 20], [30, 40, 12, 10]],
        lapOverrides: [{ lap: 1 }, { lap: 2, accelerateurs: [[50, 60, 8, 8]] }, { time: 600000 }, { time: 700000 }],
      });
      return maps;
    };
  });
  await page.evaluate(() => (window as any).mkDev.startRace({ map: 1 }));
  await page.waitForFunction(() => (window as any).mkDevEvents.some((event: any) => event.type === 'raceStart'));

  const pads = await page.evaluate(() => (window as any).mkDevEval(`(() => {
    const at = (tours, conditionOverrides) => getCurrentLMap(getCurrentLapId({
      tours, demitours: 0, conditionOverrides, conditionOverridesHash: conditionOverrides.join(',')
    })).accelerateurs.rectangle;
    // Combinations are only created once a kart needs them
    at(1, [0, 1]);
    at(2, [0]);
    return { base: at(1, []), second: at(2, []), third: at(3, []), combined: at(2, [0, 1]), combinedThird: at(3, [0, 1]) };
  })()`));
  const base = [[10, 20, 9, 9], [30, 40, 13, 11]];
  const replaced = [[50, 60, 9, 9]];
  expect(pads).toEqual({ base, second: base, third: replaced, combined: base, combinedThird: replaced });
});
