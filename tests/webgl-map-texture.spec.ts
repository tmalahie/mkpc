import { test, expect, Page } from '@playwright/test';

// redrawCanvas uploads the map texture to WebGL only when the image behind it changes,
// except on tracks whose texture is redrawn every frame (asset decors, animated sea).

type GlCounts = { uploads: number; draws: number };

async function countGlCalls(page: Page) {
  await page.addInitScript(() => {
    const w = window as any;
    w.glCounts = { uploads: 0, draws: 0 };
    const proto = w.WebGL2RenderingContext.prototype;
    const texImage2D = proto.texImage2D;
    proto.texImage2D = function(this: any) {
      w.glCounts.uploads++;
      return texImage2D.apply(this, arguments as any);
    };
    const drawArrays = proto.drawArrays;
    proto.drawArrays = function(this: any) {
      w.glCounts.draws++;
      return drawArrays.apply(this, arguments as any);
    };
  });
}

async function startRace(page: Page, options: Record<string, any>) {
  await page.goto('/mariokart.php');
  await page.waitForFunction(() => (window as any).mkDevEvents?.some((e: any) => e.type === 'screen' && e.name === 'main'));
  await page.evaluate((options) => (window as any).mkDev.startRace(options), options);
  await page.waitForFunction(() => (window as any).mkDevEvents.some((e: any) => e.type === 'raceStart'), null, { timeout: 30_000 });
  expect(await page.evaluate(() => (window as any).mkDevEval('bLegacyEngine'))).toBe(false);
}

async function countDuring(page: Page, ms: number, before?: GlCounts): Promise<GlCounts> {
  before ??= await page.evaluate(() => ({ ...(window as any).glCounts }));
  await page.waitForTimeout(ms);
  const after: GlCounts = await page.evaluate(() => ({ ...(window as any).glCounts }));
  return { uploads: after.uploads - before.uploads, draws: after.draws - before.draws };
}

for (const mirror of [false, true]) {
  test(`uploads a static map image once, not every frame${mirror ? ' (mirror)' : ''}`, async ({ page }) => {
    await countGlCalls(page);
    await startRace(page, { map: 1, mirror });
    expect(await page.evaluate(() => (window as any).mkDevEval('oMap.assets.length + (oMap.sea ? 1 : 0)'))).toBe(0);

    const idle = await countDuring(page, 1500);
    expect(idle.draws).toBeGreaterThan(10);
    expect(idle.uploads).toBe(0);

    const beforeSwap: GlCounts = await page.evaluate(() => {
      const w = window as any;
      w.mkDevEval(`(function() {
        var oldImg = oMap.mapImg;
        var newImg = document.createElement("canvas");
        newImg.width = oldImg.width;
        newImg.height = oldImg.height;
        newImg.getContext("2d").drawImage(oldImg, 0, 0);
        oMap.mapImg = newImg;
      })()`);
      return { ...w.glCounts };
    });
    const afterSwap = await countDuring(page, 1500, beforeSwap);
    expect(afterSwap.draws).toBeGreaterThan(10);
    expect(afterSwap.uploads).toBe(1);
  });
}

test('still uploads every frame on a track with asset decors', async ({ page }) => {
  await countGlCalls(page);
  await startRace(page, { map: 7 });
  expect(await page.evaluate(() => (window as any).mkDevEval('oMap.assets.length'))).toBeGreaterThan(0);

  const counts = await countDuring(page, 1500);
  expect(counts.draws).toBeGreaterThan(10);
  expect(counts.uploads).toBe(counts.draws);
});

test('still uploads every frame on a battle arena with an animated sea', async ({ page }) => {
  await countGlCalls(page);
  await startRace(page, { mode: 'BB', map: 67 });
  expect(await page.evaluate(() => !!(window as any).mkDevEval('oMap.sea'))).toBe(true);

  const counts = await countDuring(page, 1500);
  expect(counts.draws).toBeGreaterThan(10);
  expect(counts.uploads).toBe(counts.draws);
});

test('logs an out-of-memory upload once and keeps retrying it', async ({ page }) => {
  await countGlCalls(page);
  const crashes: string[] = [];
  await page.route('**/logGameCrash.php', (route) => {
    crashes.push(new URLSearchParams(route.request().postData() || '').get('error') || '');
    return route.fulfill({ body: '1' });
  });
  await startRace(page, { map: 1 });

  const before: GlCounts = await page.evaluate(() => {
    const w = window as any;
    const proto = w.WebGL2RenderingContext.prototype;
    proto.getError = function(this: any) { return this.OUT_OF_MEMORY; };
    w.mkDevEval('oScreens[0].glInfo.mapTextureCache = null');
    return { ...w.glCounts };
  });
  const counts = await countDuring(page, 1500, before);
  expect(counts.draws).toBeGreaterThan(10);
  expect(counts.uploads).toBe(counts.draws);
  expect(crashes.filter((c) => c.startsWith('WebGL map texture upload out of memory'))).toHaveLength(1);
});
