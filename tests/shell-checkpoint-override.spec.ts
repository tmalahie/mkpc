import { test, expect } from '@playwright/test';

// The track crosses the finish line (checkpoint 0) twice per lap: between the
// overrides of checkpoints 1 and 2, then at the real end of the lap.
const checkpoint = [[100, 250, 100, 1], [250, 150, 100, 1], [400, 250, 100, 1]];
const start = [[150, 200], [150, 100], [300, 100], [300, 170]];
const midLap = [[300, 200], [300, 350], [150, 350], [150, 100], [450, 100], [450, 280]];
const bypass = [[300, 200], [300, 350], [150, 350], [150, 100], [300, 100]];
const endOfLap = [[450, 300], [450, 450], [150, 450], [150, 100], [300, 100], [300, 170]];
const cpu = (aipoints: number[][]) => ({ aipoints: [aipoints], airoutesmeta: { cpu: 1 } });

for (const type of ['carapace-rouge', 'carapace-bleue']) {
  for (const [name, route, transitions] of [
    ['only changes route at the checkpoint of the next override', midLap, [[1, 1], [2, 2], [3, 1]]],
    ['still finishes the lap when its route bypasses the next override', bypass, [[1, 1], [2, 0]]],
  ] as const) {
    test(`a ${type} crossing the finish line mid-lap ${name}`, async ({ page }) => {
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
        ...cpu(start as number[][]),
        checkpoint,
        collision: [],
        trous: [[], [], [], []],
        decor: {},
        lapOverrides: [
          { lap: 0, cp: 1, ...cpu(route as unknown as number[][]) },
          { lap: 0, cp: 2, ...cpu(endOfLap) },
          { lap: 1, cp: 1, ...cpu(midLap) },
        ],
      });
      await page.evaluate(() => (window as any).mkDev.startRace({ map: 1 }));
      await page.waitForFunction(() => (window as any).mkDevEvents.some((event: any) => event.type === 'raceStart'));
      const result = await page.evaluate((type) => (window as any).mkDevEval(`(() => {
        for (const kart of aKarts) {
          kart.x = 5000;
          kart.y = 5000;
        }
        const type = ${JSON.stringify(type)};
        const kart = aKarts[0];
        addNewItem(kart, { type, team: -1, x: 150, y: 200, z: 0, theta: 180, owner: kart.id, target: -1,
          aipoint: 1, aimap: 0, ailap: 0, ailapt: 1, ailapc: 1, cooldown: itemBehaviors[type].cooldown0 });
        const shell = items[type].at(-1);
        const transitions = [];
        for (let i=0;i<400 && transitions.length<3;i++) {
          const previous = shell.ailap;
          itemBehaviors[type].move(shell);
          if (shell.deleted) break;
          if (shell.ailap !== previous) {
            const cps = oMap.checkpointCoords;
            const nearest = cps.map(cp => Math.hypot(cp.O[0]-shell.x, cp.O[1]-shell.y));
            transitions.push([shell.ailap, nearest.indexOf(Math.min(...nearest))]);
          }
        }
        return transitions;
      })()`), type);
      expect(result.slice(0, transitions.length)).toEqual(transitions);
    });
  }
}
