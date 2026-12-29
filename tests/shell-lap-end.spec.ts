import { test, expect, Page } from '@playwright/test';

// Whether a shell that has just changed route ends its lap when it crosses the finish line, for
// each point of its route it can be heading to.
async function lapEnds(page: Page, routeLength: number, checkpoints: number): Promise<boolean[]> {
  await page.goto('/mariokart.php');
  await page.waitForFunction(() => (window as any).mkDevEvents?.some((event: any) => event.name === 'main'));
  return page.evaluate(({ routeLength, checkpoints }) => (window as any).mkDevEval(`(() => {
    const aipoints = [Array.from({ length: ${routeLength} }, (_, i) => [1000 + 10*i, 1000])];
    const checkpoint = Array.from({ length: ${checkpoints} }, (_, i) => [100, 100 + 200*i, 100, 1]);
    const map = { aipoints, airoutesmeta: { cpu: 1 }, checkpoint, checkpointCoords: checkpoint.map(getCheckpointCoords) };
    oMap.checkpoint = checkpoint;
    oMap.lapOverrides = [{ lap: 0, cp: 1 }, { lap: 2 }];
    oMap.conditionOverrides = [];
    getCurrentLMap = () => map;
    return aipoints[0].map((_, aipoint) => {
      const shell = { type: 'carapace-bleue', x: 150, y: 90, aimap: 0, aipoint, ailap: 1, ailapt: 1, ailapc: 0 };
      checkItemLap(shell, { aPos: [150, 130], fast: true });
      return shell.ailapt === 2;
    });
  })()`), { routeLength, checkpoints });
}

test('a shell at the beginning of its route does not end its lap', async ({ page }) => {
  expect(await lapEnds(page, 12, 2)).toEqual([...Array(3).fill(false), ...Array(9).fill(true)]);
});

test('a shell can end its lap on a route with fewer points than the track has checkpoints', async ({ page }) => {
  expect(await lapEnds(page, 4, 20)).toEqual([false, true, true, true]);
});
