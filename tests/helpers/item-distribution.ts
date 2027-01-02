import { Page } from '@playwright/test';

export type Draw = { lightning: number; possible: string[]; undefinedPicks: number };

// Runs randObj/possibleObjs inside the game scope on fake karts, with a seeded Math.random, and
// restores the game state afterwards.
export async function draw(page: Page, distribution: any, course: string, nbKarts: number, place: number, dist: number, except: Record<string, number> = {}): Promise<Draw> {
  return page.evaluate(([distribution, course, nbKarts, place, dist, except]) => {
    const w = window as any;
    const run = w.mkDevEval(`(function(distribution, course_, nbKarts, place, dist, except) {
      var saved = [aKarts, course, itemDistribution, distanceToFirst, distanceToSecond, Math.random];
      var seed = 12345;
      Math.random = function() {
        seed = (seed + 0x6D2B79F5) | 0;
        var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
      try {
        aKarts = [];
        for (var i = 1; i <= nbKarts; i++)
          aKarts.push({ place: i, dist: 0, ballons: [1], reserve: 0 });
        var oKart = aKarts[place-1];
        oKart.dist = dist;
        course = course_;
        itemDistribution = distribution;
        distanceToFirst = function(kart) { return kart.dist; };
        distanceToSecond = function(kart) { return kart.dist; };
        var n = 20000, lightning = 0, undefinedPicks = 0;
        for (var j = 0; j < n; j++) {
          var iObj = randObj(oKart);
          if (iObj === "eclair") lightning++;
          if (iObj === undefined) undefinedPicks++;
        }
        return { lightning: lightning/n, possible: Object.keys(possibleObjs(oKart, except)).sort(), undefinedPicks: undefinedPicks };
      }
      finally {
        aKarts = saved[0]; course = saved[1]; itemDistribution = saved[2];
        distanceToFirst = saved[3]; distanceToSecond = saved[4]; Math.random = saved[5];
      }
    })`);
    return run(distribution, course, nbKarts, place, dist, except);
  }, [distribution, course, nbKarts, place, dist, except] as const);
}

export async function openGame(page: Page) {
  await page.goto('/mariokart.php');
  await page.waitForFunction(() => typeof (window as any).mkDevEval === 'function');
}
