import { test, expect } from '@playwright/test';

const square = (min: number, max: number) => [[min, min], [max, min], [max, max], [min, max]];
const overrides = {
  zone: { zone: [[200, 60, 120, 80]], endOnExit: true },
  time: { time: 1000, endTime: 3000 },
};

for (const [type, override] of Object.entries(overrides)) {
  for (const blueOnly of [false, true]) {
    test(`a blue shell follows the route on entry and exit of a ${type} override, ${blueOnly ? 'with a blue-only path' : 'on CPU paths'}`, async ({ page }) => {
      await page.goto('/mariokart.php');
      await page.waitForFunction(() => (window as any).mkDevEvents?.some((event: any) => event.name === 'main'));
      const routes = (min: number, max: number) => blueOnly
        ? {
            aipoints: [square(1000, 1100), square(100, 400), square(min, max)],
            airoutesmeta: { cpu: 1, bill: 0, shell: 2, shellTypes: ['red', 'blue'] },
          }
        : { aipoints: [square(min, max)], airoutesmeta: { cpu: 1 } };
      await page.evaluate((map) => {
        const listMaps = (window as any).listMaps;
        (window as any).listMaps = () => {
          const maps = listMaps();
          Object.assign(maps.map1, structuredClone(map));
          return maps;
        };
      }, { ...routes(100, 400), lapOverrides: [{ ...override, ...routes(90, 410) }] });
      await page.evaluate(() => (window as any).mkDev.startRace({ map: 1 }));
      await page.waitForFunction(() => (window as any).mkDevEvents.some((event: any) => event.type === 'raceStart'));
      const result = await page.evaluate(() => (window as any).mkDevEval(`(() => {
        let time = 0;
        getActualGameTimeMS = () => time;
        for (const kart of aKarts) {
          kart.x = 1500;
          kart.y = 1500;
        }
        const kart = aKarts[0];
        kart.arme = 'carapacebleue';
        kart.roulette = 25;
        arme(0);
        const shell = items['carapace-bleue'].at(-1);
        Object.assign(shell, { x: 150, y: 100, aipoint: 1 });
        const transitions = [];
        let maxCoord = 0;
        for (let i=0;i<60;i++) {
          if (i === 5) time = 2000;
          if (i === 12) time = 4000;
          const previous = shell.ailap;
          itemBehaviors['carapace-bleue'].move(shell);
          if (shell.ailap !== previous)
            transitions.push([shell.ailap !== 0, shell.aimap, shell.aipoint]);
          maxCoord = Math.max(maxCoord, shell.x, shell.y);
        }
        return { transitions, maxCoord, target: shell.target, following: shell.aipoint >= 0 };
      })()`));
      const route = blueOnly ? 2 : 0;
      expect(result.transitions.slice(0, 2)).toEqual([[true, route, 1], [false, route, 1]]);
      expect(result.maxCoord).toBeLessThanOrEqual(410);
      expect(result).toMatchObject({ target: -1, following: true });
    });
  }
}

test('conditional changes respect blue-shell eligibility, homing and normal lap resets', async ({ page }) => {
  await page.goto('/mariokart.php');
  await page.waitForFunction(() => (window as any).mkDevEvents?.some((event: any) => event.name === 'main'));
  const result = await page.evaluate(() => (window as any).mkDevEval(`(() => {
    const base = { aipoints: [[[0,0],[10,0]]], airoutesmeta: { cpu: 1 } };
    const next = {
      parentOverrideId: 0,
      aipoints: [[[0,0],[10,0]], [[0,0],[10,0]], [[0,60],[10,60]], [[0,10],[100,10]]],
      airoutesmeta: { cpu: 1, shell: 3, shellTypes: ['red','blue','blue'] }
    };
    const empty = { parentOverrideId: 0, aipoints: [[], [[0,0]], [[1,1],[1,1]]], airoutesmeta: {cpu: 3} };
    const lap = { aipoints: [[[0,0],[10,0]]], airoutesmeta: {cpu: 1} };
    const maps = [base, next, empty, lap];
    getCurrentLMap = id => maps[id];
    function change(id, aipoint = 1, type = 'carapace-bleue') {
      const sprite = {type, x: 5, y: 0, aimap: 0, aipoint, ailap: 0, target: 7};
      setItemLap(base, sprite, id);
      return [sprite.ailap, sprite.aimap, sprite.aipoint, sprite.target];
    }
    return {
      nearest: change(1),
      homing: change(1, -1),
      empty: change(2),
      lap: change(3),
      red: change(1, 1, 'carapace-rouge')
    };
  })()`));
  expect(result).toEqual({
    nearest: [1, 3, 1, 7],
    homing: [1, 0, -1, 7],
    empty: [2, 0, -1, 7],
    lap: [3, 0, 0, 7],
    red: [1, 1, -1, 7],
  });
});
