import { test, expect, Page } from '@playwright/test';

// "Max track image size" (settings.maxmap, in megapixels of 1024x1024) divides every map image
// above the limit by a whole factor, and decodes the others in advance on tracks that swap images.
// Only the pixels change: the track must be drawn at the same
// place, in both engines.

const W = 3601, H = 2280;
const SMALL = 512;

type Options = {
  maxmap?: number;
  engine?: 'webgl' | 'canvas';
  mirror?: boolean;
  breakBitmaps?: boolean;
  baseImage?: 'large' | 'small';
  overrides?: boolean;
};

// Blocks of 12x12 pixels: a multiple of the factors used here (2 and 3), so that reducing the
// image loses nothing and the rendering can be compared pixel by pixel.
async function makeImage(page: Page, w: number, h: number, seed: number) {
  const url = await page.evaluate(([w, h, seed]) => {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;
    for (let x = 0; x < w; x += 12) {
      for (let y = 0; y < h; y += 12) {
        ctx.fillStyle = `rgb(${(x * 7 + seed) % 256},${(y * 5 + seed) % 256},${((x + y) * 3) % 256})`;
        ctx.fillRect(x, y, 12, 12);
      }
    }
    return canvas.toDataURL('image/png');
  }, [w, h, seed]);
  return Buffer.from(url.split(',')[1], 'base64');
}

async function openGame(page: Page, options: Options) {
  await page.addInitScript(({ maxmap, engine, breakBitmaps }) => {
    const w = window as any;
    if (maxmap) localStorage.setItem('settings', JSON.stringify({ maxmap }));
    if (engine === 'canvas') localStorage.setItem('settings.engine', 'canvas');
    if (breakBitmaps) w.createImageBitmap = undefined;
    w.mkDevTimeScale = 0.1;
  }, options);
  await page.goto('/mariokart.php');
  await page.waitForFunction(() => (window as any).mkDevEvents?.some((e: any) => e.name === 'main'));
  const large = await makeImage(page, W, H, 0);
  const large2 = await makeImage(page, W, H, 100);
  const small = await makeImage(page, SMALL, SMALL, 200);
  const images: Record<string, Buffer> = {
    map1: options.baseImage === 'small' ? small : large,
    map2: large2,
    map3: small,
  };
  await page.route(/images\/maps\/map[123]\.png/, (route) =>
    route.fulfill({ contentType: 'image/png', body: images[route.request().url().match(/map\d/)![0]] }));
  if (options.overrides === false) return;
  // Lap 2 has another large image, lap 3 a small one
  await page.evaluate(() => {
    const w = window as any;
    const listMaps = w.listMaps;
    w.listMaps = function() {
      const maps = listMaps();
      maps.map1.lapOverrides = [
        { lap: 1, cp: 0, map: 2, ext: 'png', img: 'map2' },
        { lap: 2, cp: 0, map: 3, ext: 'png', img: 'map3' },
      ];
      return maps;
    };
  });
}

async function startRace(page: Page, options: Options = {}) {
  await page.evaluate((mirror) => (window as any).mkDev.startRace({ map: 1, mirror }), !!options.mirror);
  await page.waitForFunction(() => (window as any).mkDevEvents.some((e: any) => e.type === 'raceStart'), null, { timeout: 30_000 });
  await page.evaluate(async () => {
    await (window as any).mkDevEval('Promise.all(lMaps.map(function(m) { return m.mapImgPromise; }))');
  });
}

function mapImages(page: Page): Promise<[number, number, number][]> {
  return page.evaluate(() => (window as any).mkDevEval(
    'lMaps.map(function(m) { return [m.mapImg.width, m.mapImg.height, m.mapImg.reductionFactor || 1]; })'
  ));
}

// Draws the map alone, without karts nor HUD, from fixed cameras
function drawViews(page: Page): Promise<Record<string, string>> {
  return page.evaluate(() => (window as any).mkDevEval(`(function() {
    var res = {};
    function draw(name, lMap, x, y, rotation, previousMap) {
      var ref = previousMap ? { lastOverride: { since: 100, lMap: previousMap } } : {};
      redrawCanvas(0, { x: x, y: y, rotation: rotation, ref: ref }, lMap);
      res[name] = oScreens[0].toDataURL();
    }
    draw("base", lMaps[0], 1203.3, 977.7, 0);
    draw("rotated", lMaps[0], 1203.3, 977.7, 33);
    draw("override", lMaps[1], 2500.4, 1500.2, 250);
    draw("fade", lMaps[1], 2500.4, 1500.2, 250, lMaps[0]);
    draw("small", lMaps[2], 250.3, 250.6, 20);
    draw("fadeFromReduced", lMaps[2], 250.3, 250.6, 20, lMaps[1]);
    draw("fadeToReduced", lMaps[1], 250.3, 250.6, 20, lMaps[2]);
    return res;
  })()`));
}

// Share of the pixels whose colour visibly differs, in %
function difference(page: Page, a: string, b: string): Promise<number> {
  return page.evaluate(async ([a, b]) => {
    const [pixelsA, pixelsB] = await Promise.all([a, b].map(async (src) => {
      const img = new Image();
      img.src = src;
      await img.decode();
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0);
      return ctx.getImageData(0, 0, img.width, img.height).data;
    }));
    let different = 0;
    for (let i = 0; i < pixelsA.length; i += 4) {
      if ([0, 1, 2].some((j) => Math.abs(pixelsA[i + j] - pixelsB[i + j]) > 24)) different++;
    }
    return 400 * different / pixelsA.length;
  }, [a, b]);
}

for (const engine of ['webgl', 'canvas'] as const) {
  for (const mirror of [false, true]) {
    test(`draws the same track at every size (${engine}${mirror ? ', mirror' : ''})`, async ({ browser }) => {
      const views: Record<string, string>[] = [];
      const expectedImages = [
        [undefined, [[W, H, 1], [W, H, 1], [SMALL, SMALL, 1]]],
        [4, [[1800, 1140, 2], [1800, 1140, 2], [SMALL, SMALL, 1]]],
        [1, [[1200, 760, 3], [1200, 760, 3], [SMALL, SMALL, 1]]],
      ] as const;
      for (const [maxmap, images] of expectedImages) {
        const page = await browser.newPage();
        await openGame(page, { maxmap, engine });
        await startRace(page, { mirror });
        expect(await page.evaluate(() => (window as any).mkDevEval('bLegacyEngine'))).toBe(engine === 'canvas');
        expect(await mapImages(page)).toEqual(images);
        views.push(await drawViews(page));
        if (views.length > 1) {
          for (const name of Object.keys(views[0])) {
            // The canvas engine smooths the full-size image when it is rotated, but not the reduced one
            const maxDifference = engine === 'webgl' ? 0.1 : 12;
            expect(await difference(page, views[0][name], views[views.length - 1][name]), `${name} at ${maxmap} MP`)
              .toBeLessThan(maxDifference);
            if (views.length > 2) {
              expect(await difference(page, views[1][name], views[2][name]), `${name} at factors 2 and 3`)
                .toBeLessThan(0.1);
            }
          }
          expect(await difference(page, views[0].base, views[0].override)).toBeGreaterThan(20);
        }
        await page.close();
      }
    });
  }
}

test('keeps the plain image and fetches nothing more when unlimited', async ({ page }) => {
  const fetched: string[] = [];
  page.on('request', (request) => {
    if (request.resourceType() === 'fetch') fetched.push(request.url());
  });
  await openGame(page, {});
  await startRace(page);
  expect(fetched.filter((url) => url.includes('images/maps/'))).toEqual([]);
  expect(await page.evaluate(() => (window as any).mkDevEval(
    'lMaps.every(function(m) { return m.mapImg instanceof HTMLImageElement; }) && !oScreens[0].glInfo.mapFactorLoc'
  ))).toBe(true);
});

test('decodes the images under the limit in advance on tracks with image overrides', async ({ page }) => {
  const tags = () => page.evaluate(() => (window as any).mkDevEval('lMaps.map(function(m) { return m.mapImg.tagName; })'));
  await openGame(page, { maxmap: 4, baseImage: 'small' });
  await startRace(page);
  expect(await mapImages(page)).toEqual([[SMALL, SMALL, 1], [1800, 1140, 2], [SMALL, SMALL, 1]]);
  expect(await tags()).toEqual(['CANVAS', 'CANVAS', 'CANVAS']);
});

test('keeps the plain image under the limit on tracks without image overrides', async ({ page }) => {
  await openGame(page, { maxmap: 4, baseImage: 'small', overrides: false });
  await startRace(page);
  expect(await page.evaluate(() => (window as any).mkDevEval('oMap.mapImg.tagName'))).toBe('IMG');
});

test('reduces without createImageBitmap', async ({ page }) => {
  await openGame(page, { maxmap: 4, breakBitmaps: true });
  await startRace(page);
  expect(await mapImages(page)).toEqual([[1800, 1140, 2], [1800, 1140, 2], [SMALL, SMALL, 1]]);
});

test('falls back to the original image when it cannot be reduced', async ({ page }) => {
  await openGame(page, { maxmap: 4 });
  await page.evaluate(() => {
    const createElement = document.createElement;
    // Only the canvases of reduced images have this size
    document.createElement = function(this: any, tag: string) {
      const elt: any = createElement.apply(this, arguments as any);
      if (tag === 'canvas') {
        const getContext = elt.getContext;
        elt.getContext = function(this: any) {
          if (this.width === 1800) throw new Error('no memory');
          return getContext.apply(this, arguments as any);
        };
      }
      return elt;
    } as any;
  });
  await startRace(page);
  expect(await mapImages(page)).toEqual([[W, H, 1], [W, H, 1], [SMALL, SMALL, 1]]);
});

test('is saved from the settings screen and applied to the next race only', async ({ page }) => {
  await openGame(page, {});
  await startRace(page);
  await page.evaluate(() => (window as any).mkDevEval('editCommands()'));
  await page.locator('.control-tabs > div').nth(1).click();
  const select = page.getByLabel(/^(Max track image size|Taille max des images de circuit)/);
  await expect(select).toHaveValue('0');
  await expect(select.locator('option')).toHaveCount(3);
  await select.selectOption('2');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('settings')!))).toEqual({ maxmap: 2 });
  expect(await page.evaluate(() => (window as any).mkDevEval('gameSettings.maxmap'))).toBeUndefined();
  expect((await mapImages(page))[0]).toEqual([W, H, 1]);

  await select.selectOption('0');
  expect(await page.evaluate(() => localStorage.getItem('settings'))).toBe('{}');
});
