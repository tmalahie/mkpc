import { test, expect, Page } from '@playwright/test';
import { CompleteEditor, IMAGE, Mode } from './helpers/complete-editor';
import { sql } from './helpers/db';
import { trackPayload } from './helpers/complete-payloads';

// Characterizes the overrides of complete-mode tracks as they are saved, edited and played today:
// an override replaces all the elements of a tool, never a part of them.

const MODES: Mode[] = ['race', 'battle'];

test.describe('saved format', () => {
  for (const mode of MODES) {
    test(`a ${mode} payload survives being opened and saved`, async ({ page, baseURL }) => {
      const payload = trackPayload(mode);
      const editor = await CompleteEditor.create(page, mode, baseURL!);
      await editor.seed(payload);
      await editor.open();
      expect(await editor.save()).toEqual(payload);

      // Showing every tool in every override redraws all the shapes, and must not alter them
      await editor.reopen();
      const tools = await page.locator('#mode option').evaluateAll((l) => l.map((o) => (o as HTMLOptionElement).value));
      for (let i = 0; i <= payload.lapOverrides.length; i++) {
        await page.locator('#lapoverride-current-value').selectOption(String(i));
        for (const tool of tools) await editor.tool(tool);
      }
      const saved = await editor.save();
      // Quirk: opening the items tool where there is no item route, as in this override, adds an
      // empty list of routes
      const items = payload.lapOverrides.find((o: any) => o.arme);
      expect(items).not.toHaveProperty('itemparams');
      items.itemparams = { path: [], closed: [] };
      expect(rounded(saved)).toEqual(rounded(payload));
      expect(await editor.stored()).toEqual(saved);
      expect(editor.errors).toEqual([]);
    });
  }

  test('a race payload without the recent fields still loads', async ({ page, baseURL }) => {
    const { main, aipoints, collision, horspistes, checkpoint, arme, sauts, accelerateurs, decor } = trackPayload('race');
    const { bgtransition, ...oldMain } = main;
    const legacy = {
      main: { ...oldMain, theme: 'light' },
      aipoints, collision, horspistes, checkpoint, arme, sauts, accelerateurs,
      trous: [[], [], [[[20, 20, 20, 20], [60, 60]]], []],
      decor: { tuyau: decor.tuyau },
    };
    const editor = await CompleteEditor.create(page, 'race', baseURL!);
    await editor.seed(legacy);
    await editor.open();
    expect(await editor.save()).toEqual({ ...legacy, elevators: [] });
    expect(editor.errors).toEqual([]);
  });
});

test.describe('in the editor', () => {
  const base = { type: 'rectangle', x: 100, y: 100, w: 50, h: 30 };
  const added = { type: 'rectangle', x: 200, y: 200, w: 40, h: 20 };

  for (const mode of MODES) {
    test(`a ${mode} override holds its own copy of the walls`, async ({ page, baseURL }) => {
      const editor = await CompleteEditor.create(page, mode, baseURL!);
      await editor.open();
      await editor.tool('walls', 'rectangle');
      await editor.clicks([100, 100], [150, 130]);

      await editor.tool('options');
      await page.locator('#lapoverride-opener button').click();
      await page.locator('#lapoverride-btn-add').click();
      if (mode === 'race')
        await page.locator('#lapoverride-laps-list').selectOption('1');
      else {
        await page.locator('.lapoverride-trigger[data-value=time]').click();
        await page.locator('#lapoverride-time').fill('1:30');
      }
      await page.locator('button.lapoverride-more-add').click();
      const meta = mode === 'race' ? { lap: 1 } : { time: 90000 };

      // Until the tool is enabled the override has no walls of its own, and nothing is saved for it
      const selector = page.locator('#lapoverride-current-value');
      await expect(selector).toHaveValue('1');
      await editor.tool('walls');
      expect(await editor.data('walls')).toEqual([]);
      expect((await editor.save()).lapOverrides).toEqual([{ main: {}, meta: { ...meta, modes: [] } }]);

      await page.locator('.mode-override-activate').click();
      await page.locator('#modeoverride-lap-list').selectOption('0');
      await page.locator('#modeoverride-submit').click();
      expect(await editor.data('walls')).toEqual([base]);
      await editor.clicks([200, 200], [240, 220]);
      expect(await editor.data('walls')).toEqual([base, added]);

      // The copy is not linked to the original
      await editor.menu(110, 110, 'Move');
      await editor.grabAndDrop([110, 110], [110, 150]);
      await selector.selectOption('0');
      expect(await editor.data('walls')).toEqual([base]);
      await selector.selectOption('1');
      expect(await editor.data('walls')).toEqual([{ ...base, y: 140 }, added]);

      const payload = await editor.save();
      expect(payload.collision).toEqual([[100, 100, 50, 30]]);
      expect(payload.lapOverrides).toEqual([
        { main: {}, collision: [[100, 140, 50, 30], [200, 200, 40, 20]], meta: { ...meta, modes: ['walls'] } },
      ]);

      await editor.reopen();
      await selector.selectOption('1');
      await editor.tool('walls');
      expect(await editor.data('walls')).toEqual([{ ...base, y: 140 }, added]);

      page.once('dialog', (d) => d.accept());
      await page.locator('.mode-override-deactivate').click();
      expect((await editor.save()).lapOverrides).toEqual([{ main: {}, meta: { ...meta, modes: [] } }]);
      expect(editor.errors).toEqual([]);
    });
  }
});

test('a race override copies the items without linking them', async ({ page, baseURL }) => {
  const payload = trackPayload('race');
  payload.lapOverrides = [{ main: {}, meta: { lap: 1, modes: [] } }];
  const editor = await CompleteEditor.create(page, 'race', baseURL!);
  await editor.seed(payload);
  await editor.open();
  await page.locator('#lapoverride-current-value').selectOption('1');
  await editor.tool('items');
  await page.locator('.mode-override-activate').click();
  await page.locator('#modeoverride-lap-list').selectOption('0');
  await page.locator('#modeoverride-submit').click();
  await editor.click(250, 200);
  const saved = await editor.save();
  expect(saved.arme).toEqual(payload.arme);
  expect(saved.lapOverrides[0].arme).toEqual([...payload.arme, [250, 200]]);
  expect(saved.lapOverrides[0].itemparams).toEqual(payload.itemparams);
  expect(editor.errors).toEqual([]);
});

test.describe('zone popup of an override', () => {
  const inBase = [500, 300, 50, 40];
  const inBoth = [20, 30, 40, 50];
  const override = { main: {}, meta: { zone: [inBase], endZone: [inBoth], modes: [] } };
  const small = { w: 300, h: 200 };

  // The form on which the image of the selected override is changed
  async function imageOptions(page: Page, editor: CompleteEditor) {
    await editor.tool('options');
    await page.locator('button[onclick="showImageOptions()"]:visible').click();
    return page.frameLocator('#image-options');
  }

  async function changeImage(page: Page, editor: CompleteEditor, { w, h }: { w: number; h: number }) {
    const url = await page.evaluate(([w, h]) => {
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      canvas.getContext('2d')!.fillRect(0, 0, w, h);
      return canvas.toDataURL('image/png');
    }, [w, h]);
    const options = await imageOptions(page, editor);
    await options.locator('#import-type-image').setInputFiles({ name: 'override.png', mimeType: 'image/png', buffer: Buffer.from(url.split(',')[1], 'base64') });
    await options.locator('#modifier').click();
    await expect(options.locator('#success')).toBeVisible();
    await options.locator('#fenetre input').click();
  }

  async function editOverride(page: Page, editor: CompleteEditor, lap: number) {
    await editor.tool('options');
    await page.locator('#lapoverride-opener button').click();
    await page.locator('#lapoverride-btn-edit').click();
    await page.locator('#lapoverride-less-list').selectOption(String(lap));
    await page.locator('button.lapoverride-less-edit').click();
  }

  async function openZones(page: Page, zone: 'start' | 'end') {
    const [popup] = await Promise.all([
      page.waitForEvent('popup'),
      page.locator(`button[onclick="openZoneEditor('override_${zone}')"]`).click(),
    ]);
    await popup.waitForLoadState('load');
    return popup;
  }

  const imageSize = (popup: Page) => popup.locator('#editor img').evaluate((img) =>
    ({ w: (img as HTMLImageElement).naturalWidth, h: (img as HTMLImageElement).naturalHeight }));

  for (const mode of MODES) {
    test(`${mode}: shows the image of the edited override, or else the one of the track`, async ({ page, baseURL }) => {
      const editor = await CompleteEditor.create(page, mode, baseURL!);
      await editor.seed({ ...trackPayload(mode), lapOverrides: [override, override] });
      await editor.open();
      await page.locator('#lapoverride-current-value').selectOption('1');
      await changeImage(page, editor, small);

      // The image is neither saved nor the one on screen
      await page.locator('#lapoverride-current-value').selectOption('0');
      await editOverride(page, editor, 1);
      for (const zone of ['start', 'end'] as const) {
        const popup = await openZones(page, zone);
        expect(await imageSize(popup)).toEqual(small);
        await popup.close();
      }

      // A zone that the smaller image doesn't reach can still be seen, drawn and deleted
      let popup = await openZones(page, 'start');
      const shapes = popup.locator('#editor-svg .shape');
      await expect(shapes).toHaveCount(1);
      await popup.locator('#editor').click({ position: { x: 400, y: 350 } });
      await popup.locator('#editor').click({ position: { x: 440, y: 380 } });
      await expect(shapes).toHaveCount(2);
      await shapes.first().click({ button: 'right' });
      await expect(shapes).toHaveCount(1);
      const drawn = JSON.parse((await shapes.getAttribute('data-data'))!);
      expect(drawn[0]).toBeGreaterThan(small.w);
      expect(drawn[1]).toBeGreaterThan(small.h);
      // Zones are measured from the corner of the image
      const [img, area] = [await popup.locator('#editor img').boundingBox(), await popup.locator('#editor').boundingBox()];
      expect([img!.x, img!.y]).toEqual([area!.x, area!.y]);
      await Promise.all([popup.waitForEvent('close'), popup.locator('#apply button').click()]);
      await page.locator('button.lapoverride-more-edit').click();
      expect((await editor.save()).lapOverrides[0].meta).toMatchObject({ zone: [drawn], endZone: [inBoth] });

      await editor.reopen();
      await editOverride(page, editor, 1);
      popup = await openZones(page, 'end');
      expect(await imageSize(popup)).toEqual(small);
      await popup.close();

      await editor.reopen();
      await editOverride(page, editor, 2);
      popup = await openZones(page, 'start');
      expect(await imageSize(popup)).toEqual(IMAGE);
    });
  }

  test('a new override shows the image of the track', async ({ page, baseURL }) => {
    const editor = await CompleteEditor.create(page, 'race', baseURL!);
    await editor.seed({ ...trackPayload('race'), lapOverrides: [override] });
    await editor.open();
    await page.locator('#lapoverride-current-value').selectOption('1');
    await changeImage(page, editor, small);
    await page.locator('#lapoverride-current-value').selectOption('0');
    await page.locator('#lapoverride-opener button').click();
    await page.locator('#lapoverride-btn-add').click();
    await page.locator('.lapoverride-trigger[data-value=zone]').click();
    const popup = await openZones(page, 'start');
    expect(await imageSize(popup)).toEqual(IMAGE);
  });

  test('the image URL is not altered, nor read as HTML', async ({ page, baseURL }) => {
    const editor = await CompleteEditor.create(page, 'race', baseURL!);
    await editor.seed({ ...trackPayload('race'), lapOverrides: [override] });
    await editor.open();
    const src = `images/it's.png?a=1&b="><i id="injected">`;
    await page.evaluate((src) => { (window as any).lapOverrides[1].imgData = { src, data: { url: src, local: 0 } }; }, src);
    await editOverride(page, editor, 1);
    const popup = await openZones(page, 'start');
    expect(await popup.locator('#editor img').getAttribute('src')).toBe(src);
    await expect(popup.locator('#injected')).toHaveCount(0);
  });
});

test.describe('order of the overrides', () => {
  const time = (seconds: number, meta = {}) => ({ main: {}, meta: { time: seconds * 1000, modes: [], ...meta } });
  const zone = (meta = {}) => ({ main: {}, meta: { zone: [[20, 30, 40, 50]], endOnExit: true, modes: [], ...meta } });
  const lap = { main: {}, meta: { lap: 1, modes: [] } };

  test('the order set by the creator is kept, and so is what refers to it', async ({ page, baseURL }) => {
    const editor = await CompleteEditor.create(page, 'race', baseURL!);
    await editor.seed({ ...trackPayload('race'), lapOverrides: [lap, time(2), time(5), zone({ requiredOverrides: [3], interactions: [3] })] });
    await editor.open();
    await page.evaluate(() => {
      const { lapOverrides } = window as any;
      const src = lapOverrides[0].imgData.src;
      lapOverrides[3].imgData = { src, data: { url: 'five.png', local: 0 } };
      lapOverrides[4].imgData = { src, data: { overrideKey: 3, overrideRef: lapOverrides[3] } };
    });
    await editor.tool('options');
    await page.locator('#lapoverride-opener button').click();
    await page.locator('#lapoverride-btn-reorder').click();
    const items = page.locator('#lapoverride-reorder-list li');
    await items.nth(1).dragTo(items.nth(0));
    await page.locator('button[onclick="applyLapOverrideReorder()"]').click();

    const reordered = [lap, time(5), time(2), zone({ requiredOverrides: [2], interactions: [2] })];
    const request = page.waitForRequest((r) => r.url().includes('/api/saveMap.php'));
    expect((await editor.save()).lapOverrides).toEqual(reordered);
    const { imgOverrides } = (await request).postDataJSON();
    expect(imgOverrides[4]).toEqual({ local: 0, override: 2 });

    const imgData = { ext: 'png', local: 0, w: IMAGE.w, h: IMAGE.h };
    await sql(`UPDATE circuits SET img_data=JSON_SET(img_data, '$.lapOverrides', JSON_EXTRACT(?, '$')) WHERE id=?`,
      [JSON.stringify({ 2: { ...imgData, url: 'five.png' }, 4: { local: 0, override: 2 } }), editor.id]);
    await editor.reopen();
    expect(await page.evaluate(() => {
      const { lapOverrides } = window as any;
      return lapOverrides.indexOf(lapOverrides[4].imgData.data.overrideRef);
    })).toBe(2);
    expect((await editor.save()).lapOverrides).toEqual(reordered);
    expect(editor.errors).toEqual([]);
  });

  test('lap overrides saved after another one come first again', async ({ page, baseURL }) => {
    const editor = await CompleteEditor.create(page, 'race', baseURL!);
    await editor.seed({ ...trackPayload('race'), lapOverrides: [zone(), lap, time(2, { requiredOverrides: [2] })] });
    await editor.open();
    expect((await editor.save()).lapOverrides).toEqual([lap, zone(), time(2, { requiredOverrides: [1] })]);
  });

  test('a lap override changed to a zone goes after the other lap overrides', async ({ page, baseURL }) => {
    const editor = await CompleteEditor.create(page, 'race', baseURL!);
    const lap2 = { main: {}, meta: { lap: 2, modes: [] } };
    const lapWithInteractions = { main: {}, meta: { ...lap.meta, interactions: [2] } };
    await editor.seed({ ...trackPayload('race'), lapOverrides: [lapWithInteractions, lap2] });
    await editor.open();
    // Select lap 2 and give it its own walls: they must stay on lap 2
    await page.evaluate(() => {
      const w = window as any;
      w.selectLapOverride(2);
      w.editorTools.walls.data = [];
      w.lapOverrides[2].modesData.walls.isSet = true;
    });
    await page.evaluate(() => (window as any).showLapOverrideOptions());
    await page.locator('#lapoverride-btn-edit').click();
    await page.locator('#lapoverride-less-list').selectOption('1');
    await page.locator('button.lapoverride-less-edit').click();
    await page.locator('.lapoverride-trigger[data-value=zone]').click();
    await page.evaluate(() => (window as any).storeZoneData([[20, 30, 40, 50]], {}, 'zones', 'override_start'));
    await page.locator('button.lapoverride-more-edit').click();
    const { lapOverrides } = await editor.save();
    expect(lapOverrides.map((o: any) => o.meta.lap)).toEqual([2, undefined]);
    expect(lapOverrides[1].meta.zone).toEqual([[20, 30, 40, 50]]);
    expect(lapOverrides[1].meta.interactions).toEqual([1]);
    expect(await page.evaluate(() => (window as any).selectedLapOverride)).toBe(1);
    expect(lapOverrides.map((o: any) => o.meta.modes.length)).toEqual([1, 0]);
  });

  test('a new override interacts with the ones that were checked, even if it goes before them', async ({ page, baseURL }) => {
    const editor = await CompleteEditor.create(page, 'race', baseURL!);
    await editor.seed({ ...trackPayload('race'), lapOverrides: [time(2), time(5)] });
    await editor.open();
    await editor.tool('options');
    await page.locator('#lapoverride-opener button').click();
    await page.locator('#lapoverride-btn-add').click();
    await page.locator('#lapoverride-laps-list').selectOption('1');
    await page.locator('#lapoverride-interactions-check').check();
    await page.locator('#lapoverride-interactions-list input[value="2"]').check();
    await page.locator('button.lapoverride-more-add').click();
    expect((await editor.save()).lapOverrides).toEqual([{ main: {}, meta: { lap: 1, modes: [], interactions: [3] } }, time(2), time(5)]);
  });
});

test('reports a tool that fails to load', async ({ page, baseURL }) => {
  const { collision, ...payload } = trackPayload('race');
  const editor = await CompleteEditor.create(page, 'race', baseURL!);
  await editor.seed(payload);
  await editor.open();
  // The editor opens anyway, without the walls: only the console tells
  expect(await editor.data('walls')).toEqual([]);
  await expect.poll(() => editor.errors).toEqual([expect.stringContaining('TypeError')]);
});

test.describe('in the game', () => {
  // The race clock follows the frames, and slows down on a busy machine
  test.describe.configure({ timeout: 60_000 });

  // Zones on the left, away from the start positions and from the routes of the CPUs
  const zones = { a: [40, 40, 30, 30], b: [40, 140, 30, 30], end: [40, 240, 30, 30] };
  const inside = { a: [55, 55], b: [55, 155], end: [55, 255], outside: [150, 200] } as const;
  const route = [[460, 60], [540, 60], [540, 340], [460, 340]];

  function payload(mode: Mode, lapOverrides: object[]) {
    const { main, aipoints, checkpoint } = trackPayload(mode);
    return {
      main: mode === 'race' ? main : { ...main, startposition: main.startposition.map((_: any, i: number) => [470 + 10 * i, 200, 2]) },
      aipoints: mode === 'race' ? [route] : [...route.map(([x, y]) => [0, x, y]), ...aipoints.slice(4)],
      ...(mode === 'race' && { checkpoint }),
      trous: [[], [], [], []],
      collision: [[300, 100, 50, 30]], horspistes: { herbe: [[300, 300, 40, 20]] },
      arme: [], sauts: [], accelerateurs: [], decor: {}, elevators: [],
      lapOverrides,
    };
  }

  async function start(page: Page, baseURL: string, mode: Mode, lapOverrides: object[]) {
    const editor = await CompleteEditor.create(page, mode, baseURL);
    await editor.seed(payload(mode, lapOverrides));
    await editor.play();
    return editor;
  }

  // What applies to the player: the active overrides, in the order of the track, the walls and
  // the types of off-road
  const state = (page: Page) => page.evaluate(() => (window as any).mkDevEval(`(function() {
    var oKart = oPlayers[0], lMap = getCurrentLMap(getCurrentLapId(oKart));
    return {
      active: (oKart.conditionOverrides || []).slice(),
      walls: lMap.collision.rectangle.map(function(r) { return r.slice(); }),
      offroad: Object.keys(lMap.horspistes)
    };
  })()`));
  const goTo = (page: Page, place: keyof typeof inside) =>
    page.evaluate(([x, y]) => (window as any).mkDev.teleport(x, y), inside[place]);

  // The page that plays the track gets rectangles that are one pixel larger than in the payload
  const base = { active: [], walls: [[300, 100, 51, 31]], offroad: ['herbe'] };
  const walls = { a: [[1, 1, 11, 11]], b: [[2, 2, 11, 11]] };
  const override = {
    a: { main: {}, collision: [[1, 1, 10, 10]], meta: { zone: [zones.a], modes: ['walls'] } },
    b: { main: {}, collision: [[2, 2, 10, 10]], horspistes: { eau: [[5, 5, 5, 5]] }, meta: { zone: [zones.b], modes: ['walls', 'offroad'] } },
  };

  for (const mode of MODES) {
    test(`${mode}: zone overrides replace whole tools, and the last one of the track wins`, async ({ page, baseURL }) => {
      const a = { ...override.a, meta: { ...override.a.meta, endZone: [zones.end] } };
      const editor = await start(page, baseURL!, mode, [a, override.b]);
      expect(await state(page)).toEqual(base);

      // b is entered first, and still wins over a
      await goTo(page, 'b');
      await expect.poll(() => state(page)).toEqual({ active: [1], walls: walls.b, offroad: ['eau'] });
      await goTo(page, 'a');
      await expect.poll(() => state(page)).toEqual({ active: [0, 1], walls: walls.b, offroad: ['eau'] });
      // Both stay active out of their zones; a stops in its end zone, b has none
      await goTo(page, 'end');
      await expect.poll(() => state(page)).toEqual({ active: [1], walls: walls.b, offroad: ['eau'] });
      await goTo(page, 'outside');
      await page.waitForTimeout(300);
      expect(await state(page)).toEqual({ active: [1], walls: walls.b, offroad: ['eau'] });
      expect(editor.errors).toEqual([]);
    });

    test(`${mode}: an override can stop on exit, and require another one`, async ({ page, baseURL }) => {
      const b = { ...override.b, meta: { ...override.b.meta, endOnExit: true, requiredOverrides: [1] } };
      const editor = await start(page, baseURL!, mode, [override.a, b]);
      await goTo(page, 'b');
      await page.waitForTimeout(300);
      expect(await state(page)).toEqual(base);

      await goTo(page, 'a');
      await expect.poll(() => state(page)).toEqual({ active: [0], walls: walls.a, offroad: ['herbe'] });
      await goTo(page, 'b');
      await expect.poll(() => state(page)).toEqual({ active: [0, 1], walls: walls.b, offroad: ['eau'] });
      await goTo(page, 'outside');
      await expect.poll(() => state(page)).toEqual({ active: [0], walls: walls.a, offroad: ['herbe'] });
      expect(editor.errors).toEqual([]);
    });

    test(`${mode}: time overrides start and end on the race clock`, async ({ page, baseURL }) => {
      const time = { ...override.a, meta: { time: 1500, endTime: 3000, modes: ['walls'] } };
      const editor = await start(page, baseURL!, mode, [time]);
      const clock = () => page.evaluate(() => (window as any).mkDevEval('getActualGameTimeMS()'));
      expect(await state(page)).toEqual(base);
      await expect.poll(() => state(page), { intervals: [50], timeout: 15_000 }).toEqual({ ...base, active: [0], walls: walls.a });
      expect(await clock()).toBeGreaterThanOrEqual(1500);
      await expect.poll(() => state(page), { intervals: [50], timeout: 15_000 }).toEqual(base);
      expect(await clock()).toBeGreaterThanOrEqual(3000);
      expect(editor.errors).toEqual([]);
    });
  }

  test('battle: an override can apply to everyone, for a limited time', async ({ page, baseURL }) => {
    const all = { ...override.a, meta: { ...override.a.meta, impactAll: true, endDelay: 2000 } };
    const editor = await start(page, baseURL!, 'battle', [all]);
    const karts = () => page.evaluate(() => (window as any).mkDevEval(
      'aKarts.map(function(oKart) { return (oKart.conditionOverrides || []).join(); })'
    ));
    expect(await karts()).toEqual(['', '', '', '']);
    await goTo(page, 'a');
    await expect.poll(karts, { intervals: [50] }).toEqual(['0', '0', '0', '0']);
    await goTo(page, 'outside');
    await expect.poll(karts, { intervals: [50], timeout: 15_000 }).toEqual(['', '', '', '']);
    expect(editor.errors).toEqual([]);
  });

  test('race: lap overrides add up, and zone overrides apply over them', async ({ page, baseURL }) => {
    const lap = { main: {}, collision: [[3, 3, 10, 10]], meta: { lap: 1, modes: ['walls'] } };
    const checkpoint = { main: {}, horspistes: { glace: [[5, 5, 5, 5]] }, meta: { lap: 1, cp: 1, modes: ['offroad'] } };
    const editor = await start(page, baseURL!, 'race', [lap, checkpoint, override.a]);
    const setLap = (lap: number, cp: number) => page.evaluate(([lap, cp]) => (window as any).mkDev.setLap(lap, cp), [lap, cp]);
    expect(await state(page)).toEqual(base);

    await setLap(2, 1);
    await expect.poll(() => state(page)).toEqual({ ...base, walls: [[3, 3, 11, 11]] });
    // The second checkpoint keeps the walls of the previous override
    await setLap(2, 2);
    await expect.poll(() => state(page)).toEqual({ ...base, walls: [[3, 3, 11, 11]], offroad: ['glace'] });
    await goTo(page, 'a');
    await expect.poll(() => state(page)).toEqual({ active: [0], walls: walls.a, offroad: ['glace'] });
    await setLap(1, 1);
    await expect.poll(() => state(page)).toEqual({ active: [0], walls: walls.a, offroad: ['herbe'] });
    expect(editor.errors).toEqual([]);
  });

  test('quirk: rectangles get one pixel larger for most tools, and not for the same ones in battle', async ({ page, baseURL }) => {
    const received: Record<string, any> = {};
    for (const mode of MODES) {
      const editor = await CompleteEditor.create(page, mode, baseURL!);
      await editor.seed(trackPayload(mode));
      await page.goto((mode === 'race' ? '/map.php?i=' : '/battle.php?i=') + editor.id);
      const map: any = await page.evaluate(() => Object.values((window as any).listMaps())[0]);
      const zone = map.lapOverrides.find((o: any) => o.endZone);
      received[mode] = {
        walls: map.collision[0], jumps: map.sauts[0], offroad: map.horspistes.herbe[0], holes: map.trous[2][0][0],
        cannons: map.cannons[0][0], mobiles: map.flows[0][0], elevators: map.elevators[0][0], zone: zone.zone[0],
      };
    }
    const race = {
      walls: [100, 100, 51, 31], jumps: [420, 200, 21, 11], offroad: [300, 100, 41, 21], holes: [20, 20, 21, 21],
      // As saved
      cannons: [40, 200, 20, 20], mobiles: [100, 350, 50, 20], elevators: [200, 200, 30, 30], zone: [400, 200, 40, 40],
    };
    expect(received.race).toEqual(race);
    expect(received.battle).toEqual({ ...race, offroad: [300, 100, 40, 20], holes: [20, 20, 20, 20] });
  });
});

// Angles and lengths go through trigonometric functions each time a shape is drawn
function rounded(value: any): any {
  return JSON.parse(JSON.stringify(value), (_, v) => typeof v === 'number' ? Math.round(v * 1e6) / 1e6 : v);
}
