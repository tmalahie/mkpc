import { test, expect, Page } from '@playwright/test';
import { CompleteEditor, Mode } from './helpers/complete-editor';
import { trackPayload } from './helpers/complete-payloads';

// Characterizes the decor tool of the complete-mode editors: what each kind of decor stores, saves
// and shows on screen. As in complete-editor-drawing.spec.ts, "quirk" marks a behavior that may
// well be a bug, pinned so that changing it is a decision.

const MODES: Mode[] = ['race', 'battle'];
const ARROWS = ['cannonball', 'snowball', 'billball', 'fullcustom', 'movingthwomp', 'firering', 'fire3star', 'pendulum'];
const CUSTOM = { id: 987654, name: 'e2e', ld: 'images/map_icons/tuyau.png' };

type Kind = {
  type: string;
  // The clicks that follow the one that places the item, and the fields they give it
  clicks: [number, number][];
  params: object;
  // One step of the undo history per click: the fields that are set after each one
  steps: object[];
  drawn: string[];
  menu: string[];
  edits: { item: string; to: [number, number]; params: object; drawn: string[] }[];
  // What is saved for an item at x,y, once it is edited
  saved: (x: number, y: number) => any;
};

const DOWN = { dir: { x: 0, y: 60 } };
// Short arrows have a fixed length of 25, and some are centered on the item
function arrowKind(type: string): Kind {
  const centered = ['firering', 'fire3star', 'pendulum', 'fullcustom'].includes(type);
  const fullLength = ['billball', 'movingthwomp'].includes(type);
  return {
    type,
    clicks: [[140, 100]],
    params: { dir: { x: 40, y: 0 } },
    steps: [{}, { dir: { x: 40, y: 0 } }],
    drawn: ['box 100,100', centered ? 'arrow 87.5,100 112.5,100' : fullLength ? 'arrow 100,100 140,100' : 'arrow 100,100 125,100'],
    menu: ['Move', 'Edit ↗', 'Delete'],
    edits: [{
      item: 'Edit ↗', to: [100, 160], params: DOWN,
      drawn: ['box 100,100', centered ? 'arrow 100,87.5 100,112.5' : fullLength ? 'arrow 100,100 100,160' : 'arrow 100,100 100,125'],
    }],
    saved: () => ({ dir: 0, ...(fullLength ? { length: 60 } : {}) }),
  };
}
function plainKind(type: string, more: Partial<Kind> = {}): Kind {
  return { type, clicks: [], params: {}, steps: [{}], drawn: ['box 100,100'], menu: ['Move', 'Delete'], edits: [], saved: () => undefined, ...more };
}
function turningKind(type: string, saved: Kind['saved']): Kind {
  return {
    type,
    clicks: [[150, 100], [100, 160]],
    params: { dir: { x: 50, y: 0 }, dtheta: Math.PI / 2 },
    steps: [{}, { dir: { x: 50, y: 0 } }, { dir: { x: 50, y: 0 }, dtheta: Math.PI / 2 }],
    drawn: ['box 100,100', 'line 100,100 150,100', 'arc 100,100 40 from 0 turn 90'],
    menu: ['Move', 'Edit /', 'Edit ↗', 'Delete'],
    edits: [
      {
        item: 'Edit /', to: [100, 130], params: { dir: { x: 0, y: 30 }, dtheta: Math.PI / 2 },
        drawn: ['box 100,100', 'line 100,100 100,130', 'arc 100,100 24 from 90 turn 90'],
      },
      {
        item: 'Edit ↗', to: [160, 100], params: { dir: { x: 0, y: 30 }, dtheta: -Math.PI / 2 },
        drawn: ['box 100,100', 'line 100,100 100,130', 'arc 100,100 24 from 90 turn -90'],
      },
    ],
    saved,
  };
}

const KINDS: Kind[] = [
  plainKind('tuyau'),
  plainKind('assets/oil1', { saved: (x, y) => ['oils', ['oil1', [x, y, 7, 7, 0.5, 0.5], [0.5, 0.5, 0]]] }),
  plainKind('assets/oil2', { saved: (x, y) => ['oils', ['oil2', [x, y, 7, 7, 0.5, 0.5], [0.5, 0.5, 0]]] }),
  plainKind('truck', { params: { traject: 0, speed: 1 }, steps: [{ traject: 0, speed: 1 }], menu: ['Move', 'Route...', 'Speed...', 'Delete'], saved: () => ({ traject: 0 }) }),
  ...ARROWS.map(arrowKind),
  turningKind('assets/flipper', (x, y) => ['flippers', ['flipper', [x, y, 30, 15, 1, 0.15], [0.1875, 0.5, Math.PI / 2, 0, -Math.PI / 2]]]),
  turningKind('assets/pivothand', (x, y) => ['pointers', ['hand', [x, y, 30, 8, 0.5, 0.5], [0, 0.5, Math.PI / 2, -Math.pow(Math.PI / 2, 1.5) / 15]]]),
  {
    type: 'assets/bumper',
    clicks: [[130, 140]],
    params: { r: 50 },
    steps: [{}, { r: 50 }],
    drawn: ['box 100,100', 'circle 100,100 50'],
    menu: ['Move', 'Resize', 'Delete'],
    edits: [{ item: 'Resize', to: [120, 100], params: { r: 20 }, drawn: ['box 100,100', 'circle 100,100 20'] }],
    saved: (x, y) => ['bumpers', ['bumper', [x, y, 40, 40], [0.5, 0.5, 0]]],
  },
];

const at = (x: number, y: number, params: object = {}) => ({ pos: { x, y }, ...params });
const last = <T>(list: T[]) => list[list.length - 1];

async function pick(page: Page, type: string) {
  await page.locator(`#decor-selector button[value="${type}"]`).click();
}
async function items(editor: CompleteEditor, type: string): Promise<any[]> {
  return (await editor.data('decor')).decors[type];
}
// What is visible, in the order it is drawn: the center of the boxes, the shaft of the arrows...
function drawn(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const res: string[] = [];
    const round = (n: number) => Math.round(n * 100) / 100 || 0;
    const list = (e: Element, ...names: string[]) => names.map((n) => round(Number(e.getAttribute(n)))).join(',');
    for (const e of Array.from(document.querySelectorAll<SVGElement>('#editor > *'))) {
      if (e.style.display === 'none' || Number(e.getAttribute('x')) < 0) continue;
      if (e.tagName === 'rect')
        res.push('box ' + ['x', 'y'].map((n) => Number(e.getAttribute(n)) + 4).join(','));
      else if (e.classList.contains('arc')) {
        const r = Number(e.getAttribute('r'));
        const turn = 360 - Number(e.getAttribute('stroke-dashoffset')) / r * 180 / Math.PI;
        res.push(`arc ${list(e, 'cx', 'cy')} ${round(r)} from ${/-?\d+/.exec(e.style.transform)} turn ${round(turn)}`);
      }
      else if (e.tagName === 'circle')
        res.push(`circle ${list(e, 'cx', 'cy')} ${list(e, 'r')}`);
      else if (!e.classList.contains('bordered'))
        res.push(`line ${list(e, 'x1', 'y1')} ${list(e, 'x2', 'y2')}`);
      else
        res.push(`arrow ${list(e, 'x1', 'y1')} ${list(e, 'x2', 'y2')}`);
    }
    // Arrows are drawn twice, dark then light. Only their shaft is the same both times
    return res.filter((s, i) => !/^(arrow|arc)/.test(s) || (res.indexOf(s) === i && res.lastIndexOf(s) !== i));
  });
}
async function menuItems(editor: CompleteEditor, x: number, y: number): Promise<string[]> {
  const texts = await editor.page.evaluate(([x, y]) => {
    const w = window as any;
    const [clientX, clientY] = [w.offsetX + x * w.zoomLevel - window.scrollX, w.offsetY + y * w.zoomLevel - window.scrollY];
    document.elementFromPoint(clientX, clientY)!.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX, clientY }));
    return Array.from(document.querySelectorAll('#contextmenu > div > div')).map((e) => e.textContent!);
  }, [x, y]);
  await editor.page.keyboard.press('Escape');
  return texts;
}
const history = (page: Page, type: string): Promise<any[]> =>
  page.evaluate((type) => JSON.parse(JSON.stringify((window as any).historyData.map((d: any) => d.decors[type]))), type);

for (const mode of MODES) {
  test.describe(`${mode} editor`, () => {
    let editor: CompleteEditor;

    test.beforeEach(async ({ page, baseURL }) => {
      // The custom decor of these tests is not in the database
      await page.route('**/getDecorData.php*', (route) => route.fulfill({ body: 'null' }));
      editor = await CompleteEditor.create(page, mode, baseURL!);
      await editor.open();
    });
    test.afterEach(() => {
      expect(editor.errors).toEqual([]);
    });

    for (const custom of [false, true]) {
      for (const kind of KINDS) {
        // The only kind that has no button of its own
        if (kind.type === 'fullcustom' && !custom) continue;
        test(`places, edits, undoes and saves ${custom ? 'a custom version of ' : ''}${kind.type}`, async ({ page }) => {
          const type = custom ? 'custom-' + CUSTOM.id : kind.type;
          const second = at(400, 300, kind.params);
          await editor.tool('decor');
          if (custom)
            await page.evaluate((decor) => (window as any).selectCustomDecor(decor), { ...CUSTOM, type: kind.type });
          else
            await pick(page, type);

          // Each click is a step: undoing one asks for it again
          await editor.click(100, 100);
          for (let i = 0; i < kind.clicks.length; i++) {
            expect(await items(editor, type)).toEqual([at(100, 100, kind.steps[i])]);
            await editor.click(...kind.clicks[i]);
          }
          const placed = at(100, 100, kind.params);
          expect(await items(editor, type)).toEqual([placed]);
          expect(await drawn(page)).toEqual(kind.drawn);
          await editor.undo();
          expect(await items(editor, type)).toEqual(kind.steps.length > 1 ? [at(100, 100, kind.steps[kind.steps.length - 2])] : []);
          await editor.click(...(last(kind.clicks) || [100, 100]));
          expect(await items(editor, type)).toEqual([placed]);
          expect(await drawn(page)).toEqual(kind.drawn);
          expect(await menuItems(editor, 100, 100)).toEqual(kind.menu);

          const states: any[] = [[placed]];
          for (const [x, y] of [[100, 100], ...kind.clicks]) await editor.click(x + 300, y + 200);
          for (const step of kind.steps.slice(0, -1)) states.push([placed, at(400, 300, step)]);
          states.push([placed, second]);

          for (const edit of kind.edits) {
            await editor.menu(100, 100, edit.item);
            await editor.drop(...edit.to);
            states.push([at(100, 100, edit.params), second]);
            expect(await items(editor, type)).toEqual(last(states));
            expect((await drawn(page)).slice(0, edit.drawn.length)).toEqual(edit.drawn);
          }
          const edited = last(states)[0];
          await editor.menu(100, 100, 'Move');
          await editor.grabAndDrop([100, 100], [120, 90]);
          states.push([{ ...edited, pos: { x: 120, y: 90 } }, second]);
          expect(await items(editor, type)).toEqual(last(states));
          const movedDrawing = await drawn(page);
          expect(movedDrawing[0]).toBe('box 120,90');

          await editor.menu(400, 300, 'Delete');
          states.push([{ ...edited, pos: { x: 120, y: 90 } }]);
          expect(await items(editor, type)).toEqual(last(states));
          const finalDrawing = await drawn(page);
          expect(finalDrawing).toEqual(movedDrawing.slice(0, kind.drawn.length));

          for (let i = states.length - 2; i >= 0; i--) {
            await editor.undo();
            expect(await items(editor, type)).toEqual(states[i]);
          }
          for (let i = 1; i < states.length; i++) {
            await editor.redo();
            expect(await items(editor, type)).toEqual(states[i]);
          }
          expect(await drawn(page)).toEqual(finalDrawing);

          const payload = await editor.save();
          const { decor, decorparams, assets } = payload;
          const saved = kind.saved(120, 90);
          if (kind.type.startsWith('assets/')) {
            const [key, asset] = saved;
            if (custom) asset[0] = type;
            expect(decor).toEqual({});
            expect(Object.keys(assets)).toEqual([key]);
            expect(assets[key]).toHaveLength(1);
            expect(assets[key][0]).toEqual(asset);
          }
          else {
            expect(decor).toEqual({ [type]: [[120, 90]] });
            expect(assets).toBeUndefined();
            expect(decorparams?.[type]).toEqual(saved && [saved]);
          }
          const extra = {
            ...(kind.type === 'billball' ? { nb: 1 } : {}),
            ...(custom ? { custom: { id: CUSTOM.id, type: kind.type } } : {}),
          };
          expect(decorparams?.extra?.[type]).toEqual(Object.keys(extra).length ? extra : undefined);

          await editor.reopen();
          expect(JSON.stringify(await editor.save())).toBe(JSON.stringify(payload));
          await editor.tool('decor');
          expect(await drawn(page)).toEqual(finalDrawing);
        });
      }
    }

    test('opening the tool rebuilds the undo history click by click', async ({ page }) => {
      const kinds = ['tuyau', 'cannonball', 'assets/flipper', 'assets/bumper'].map((type) => KINDS.find((k) => k.type === type)!);
      await editor.tool('decor');
      for (const kind of kinds) {
        await pick(page, kind.type);
        for (const dx of [0, 200])
          for (const [x, y] of [[100, 100], ...kind.clicks]) await editor.click(x + dx, y);
      }
      for (const kind of kinds) {
        await pick(page, kind.type);
        const states: any[] = [[]];
        for (const step of kind.steps) states.push([at(100, 100, step)]);
        for (const step of kind.steps) states.push([at(100, 100, kind.params), at(300, 100, step)]);
        const current = states.pop();
        expect(await items(editor, kind.type)).toEqual(current);
        expect(await history(page, kind.type)).toEqual(states);
        // Quirk: so undo takes apart decor that was there before the type was selected
        await editor.undo();
        expect(await items(editor, kind.type)).toEqual(last(states));
        await editor.redo();
        expect(await items(editor, kind.type)).toEqual(current);
      }
    });

    test('an item left unfinished waits for its next click', async ({ page }) => {
      await editor.tool('decor');
      await pick(page, 'assets/flipper');
      await editor.clicks([100, 100], [150, 100]);
      await editor.tool('walls');
      await editor.tool('decor');
      expect(await items(editor, 'assets/flipper')).toEqual([at(100, 100, { dir: { x: 50, y: 0 } })]);
      await editor.move(100, 160);
      expect(await drawn(page)).toEqual(['box 100,100', 'line 100,100 150,100', 'arc 100,100 40 from 0 turn 90']);
      await editor.click(100, 160);
      expect(await items(editor, 'assets/flipper')).toEqual([at(100, 100, { dir: { x: 50, y: 0 }, dtheta: Math.PI / 2 })]);

      await pick(page, 'cannonball');
      await editor.click(300, 300);
      expect((await editor.save()).decorparams.cannonball).toEqual([{ dir: null }]);
      await editor.click(300, 250);
      expect(await items(editor, 'cannonball')).toEqual([at(300, 300, { dir: { x: 0, y: -50 } })]);
    });

    test('shows the parameters that follow the pointer', async ({ page }) => {
      await editor.tool('decor');
      await pick(page, 'billball');
      await editor.click(100, 100);
      await editor.move(130, 140);
      expect(await drawn(page)).toEqual(['box 100,100', 'arrow 100,100 130,140']);
      await editor.move(140, 100);
      expect(await drawn(page)).toEqual(['box 100,100', 'arrow 100,100 140,100']);
      await editor.click(140, 100);
      await editor.menu(100, 100, 'Edit ↗');
      await editor.move(100, 170);
      expect(await drawn(page)).toEqual(['box 100,100', 'arrow 100,100 100,170']);
      expect(await items(editor, 'billball')).toEqual([at(100, 100, { dir: { x: 40, y: 0 } })]);
      await editor.drop(100, 170);

      // Only the box is shown while the item is moved
      await editor.menu(100, 100, 'Move');
      await editor.click(100, 100);
      await editor.move(130, 120);
      expect(await drawn(page)).toEqual(['box 130,120']);
      await editor.drop(110, 100);
      expect(await drawn(page)).toEqual(['box 110,100', 'arrow 110,100 110,170']);
      await pick(page, 'assets/bumper');
      await editor.click(300, 300);
      await editor.move(330, 340);
      expect(await drawn(page)).toEqual(['box 300,300', 'circle 300,300 50']);
      await editor.click(300, 340);
      expect(await drawn(page)).toEqual(['box 300,300', 'circle 300,300 40']);
    });

    test('buses keep their route and speed', async ({ page }) => {
      await editor.tool('decor');
      await pick(page, 'truck');
      await page.locator('#decor-bus-decors a').click();
      await editor.clicks([50, 50], [150, 50], [150, 150], [50, 50]);
      await page.locator('#decor-bus-traject').selectOption('-1');
      await page.locator('#traject-btn-add, #traject-menu button').first().click();
      await page.evaluate(() => (window as any).addTraject());
      await editor.clicks([200, 50], [300, 50]);
      await page.locator('#decor-bus-trajects a').click();
      await expect(page.locator('#decor-bus-currenttraject')).toHaveValue('1');

      await editor.click(100, 300);
      await page.locator('#decor-bus-currenttraject').selectOption('0');
      await editor.click(200, 300);
      page.once('dialog', (d) => d.accept('2.5'));
      await editor.menu(200, 300, 'Speed...');
      // The next buses take the last speed that was entered
      await editor.click(300, 300);
      page.once('dialog', (d) => d.accept('2'));
      await editor.menu(200, 300, 'Route...');
      const buses = [
        at(100, 300, { traject: 1, speed: 1 }), at(200, 300, { traject: 1, speed: 2.5 }), at(300, 300, { traject: 0, speed: 2.5 }),
      ];
      expect(await items(editor, 'truck')).toEqual(buses);
      await editor.undo();
      expect((await items(editor, 'truck'))[1]).toEqual({ ...buses[1], traject: 0 });
      await editor.redo();
      expect(await items(editor, 'truck')).toEqual(buses);
      // ...until the tool is drawn again
      await editor.click(400, 300);
      expect(last(await items(editor, 'truck'))).toMatchObject({ speed: 1 });
      await editor.undo();

      const payload = await editor.save();
      expect(payload.decorparams).toEqual({
        truck: [{ traject: 1 }, { traject: 1, speed: 2.5 }, { traject: 0, speed: 2.5 }],
        extra: { truck: { path: [[[50, 50], [150, 50], [150, 150]], [[200, 50], [300, 50]]], closed: [1, 0] } },
      });
      await editor.reopen();
      await editor.tool('decor');
      expect(await items(editor, 'truck')).toEqual(buses);
      expect(JSON.stringify(await editor.save())).toBe(JSON.stringify(payload));

      // Without its route, a bus follows the previous one
      await page.locator('#decor-bus-decors a').click();
      await page.locator('#decor-bus-traject').selectOption('-1');
      await page.locator('#traject-btn-remove').click();
      await page.locator('#traject-less-list').selectOption('0');
      await page.evaluate(() => (window as any).removeTraject());
      expect((await items(editor, 'truck')).map((b) => b.traject)).toEqual([0, 0, 0]);
    });

    test('transforms with the image, and saves the types in the order they were selected', async ({ page }) => {
      await editor.tool('decor');
      for (const type of ['assets/oil2', 'cannonball', 'tuyau', 'assets/oil1']) await pick(page, type);
      await editor.click(10, 20);
      await pick(page, 'assets/oil2');
      await editor.click(30, 20);
      await pick(page, 'tuyau');
      await editor.click(100, 50);
      await pick(page, 'cannonball');
      await editor.clicks([200, 100], [230, 100]);
      await pick(page, 'assets/flipper');
      await editor.clicks([300, 200], [350, 200], [300, 250]);
      await pick(page, 'assets/bumper');
      await editor.clicks([400, 200], [440, 200]);
      const payload = await editor.save();
      expect(Object.keys(payload.decor)).toEqual(['cannonball', 'tuyau']);
      expect(payload.assets.oils.map((o: any) => o[0])).toEqual(['oil2', 'oil1']);

      const transform = async (code: string) => {
        await editor.tool('options');
        await page.evaluate(code);
        await editor.tool('decor');
        await pick(page, 'assets/bumper');
        await pick(page, 'assets/flipper');
        const { decors } = await editor.data('decor');
        return { cannonball: decors.cannonball, flipper: decors['assets/flipper'], bumper: decors['assets/bumper'] };
      };
      // The image is 600x400
      expect(await transform('resizeImg(2, 2)')).toEqual({
        cannonball: [at(400, 200, { dir: { x: 60, y: 0 } })],
        flipper: [at(600, 400, { dir: { x: 100, y: 0 }, dtheta: Math.PI / 2 })],
        bumper: [at(800, 400, { r: 80 })],
      });
      expect(await transform('rotateImg(1)')).toEqual({
        cannonball: [at(600, 400, { dir: { x: 0, y: 60 } })],
        flipper: [at(400, 600, { dir: { x: 0, y: 100 }, dtheta: Math.PI / 2 })],
        bumper: [at(400, 800, { r: 80 })],
      });
      expect(await transform('rotateImg(4)')).toEqual({
        cannonball: [at(200, 400, { dir: { x: 0, y: 60 } })],
        flipper: [at(400, 600, { dir: { x: 0, y: 100 }, dtheta: -Math.PI / 2 })],
        bumper: [at(400, 800, { r: 80 })],
      });
    });

    test('items stay the same objects until they are undone', async ({ page }) => {
      const payload = trackPayload(mode);
      const [flipper, bumper] = [KINDS.find((k) => k.type === 'assets/flipper')!, KINDS.find((k) => k.type === 'assets/bumper')!];
      payload.decor.cannonball = [[200, 200], [250, 200]];
      payload.decorparams.cannonball = [{ dir: 1.1 }, { dir: 2.3 }];
      payload.assets = { flippers: [flipper.saved(100, 100)[1], flipper.saved(400, 100)[1]], bumpers: [bumper.saved(100, 200)[1]] };
      payload.lapOverrides = [{ main: {}, decor: payload.decor, decorparams: payload.decorparams, assets: payload.assets, meta: { time: 3000, modes: ['decor'] } }];
      await editor.seed(payload);
      await editor.open();
      await editor.tool('decor');
      // Exactly the same numbers are saved once every type was shown, in both laps
      const untouched = JSON.stringify(await editor.save());
      await page.evaluate(() => {
        const w = window as any;
        w.items = w.lapOverrides.map((lap: any) => Object.values(lap.modesData.decor.data.decors).flat());
        w.items.flat().forEach((item: any, i: number) => { item.id = i + 1; });
      });
      const sameItems = () => page.evaluate(() => {
        const w = window as any;
        w.storeCurrentLapOverride();
        return w.items.every((items: any[], i: number) =>
          Object.values(w.lapOverrides[i].modesData.decor.data.decors).flat().every((item, j) => item === items[j]));
      });
      for (const lap of ['0', '1', '0']) {
        await page.locator('#lapoverride-current-value').selectOption(lap);
        for (const type of ['tuyau', 'truck', 'cannonball', 'assets/flipper', 'assets/bumper']) await pick(page, type);
        await editor.tool('walls');
        await editor.tool('decor');
      }
      expect(await sameItems()).toBe(true);
      expect(JSON.stringify(await editor.save())).toBe(untouched);

      await pick(page, 'cannonball');
      await editor.menu(200, 200, 'Move');
      await editor.grabAndDrop([200, 200], [210, 220]);
      await editor.menu(210, 220, 'Edit ↗');
      await editor.drop(300, 220);
      expect(await sameItems()).toBe(true);
      const ids = async () => (await items(editor, 'cannonball')).map((item) => item.id);
      const before = await ids();
      expect(before.every(Boolean)).toBe(true);
      await editor.undo();
      expect(await ids()).toEqual(before);
      await editor.redo();
      expect(await ids()).toEqual(before);
    });

    test('quirk: the last item is unfinished if it has no radius or angle', async ({ page }) => {
      await editor.tool('decor');
      await pick(page, 'assets/bumper');
      await editor.clicks([100, 200], [100, 200]);
      await pick(page, 'assets/flipper');
      await editor.clicks([100, 100], [150, 100], [170, 100]);
      // So the first click after showing it changes it, instead of placing another item
      await pick(page, 'assets/bumper');
      await editor.click(100, 230);
      expect(await items(editor, 'assets/bumper')).toEqual([at(100, 200, { r: 30 })]);
      await pick(page, 'assets/flipper');
      await editor.click(100, 160);
      expect(await items(editor, 'assets/flipper')).toEqual([at(100, 100, { dir: { x: 50, y: 0 }, dtheta: Math.PI / 2 })]);
    });

    test('copies the decor of a lap over the one on screen', async ({ page }) => {
      const payload = trackPayload(mode);
      payload.lapOverrides = [{ main: {}, decor: { tuyau: [[500, 300]] }, meta: { time: 3000, modes: ['decor'] } }];
      await editor.seed(payload);
      await editor.open();
      await page.locator('#lapoverride-current-value').selectOption('1');
      await editor.tool('decor');
      await pick(page, 'tuyau');
      expect(await drawn(page)).toEqual(['box 500,300']);

      // The decor stays on screen behind the popup
      await page.locator('#lapoverride-current-value').selectOption('-1');
      await page.locator('#lapoverride-btn-copy').click();
      await page.locator('#lapoverride-copy-from').selectOption('0');
      await page.locator('#lapoverride-copy-to').selectOption('1');
      await page.locator('#lapoverride-copy-components-all').uncheck();
      await page.locator('#lapoverride-copy-components input[value=decor]').check();
      await page.locator('#lapoverride-copy-submit').click();
      await page.evaluate(() => (window as any).closeLapOverrideOptions());
      expect(await drawn(page)).toEqual(['box 300,300', 'box 320,300']);

      // The copies are not linked to the originals
      await editor.menu(300, 300, 'Move');
      await editor.grabAndDrop([300, 300], [300, 200]);
      const saved = await editor.save();
      expect(saved.decor).toEqual(payload.decor);
      expect(saved.lapOverrides[0].decor).toEqual({ ...payload.decor, tuyau: [[300, 200], [320, 300]] });
      expect(saved.lapOverrides[0].decorparams).toEqual(payload.decorparams);
    });

    test('an item without radius or angle leaves the next ones alone', async ({ page }) => {
      const dir = { x: 50, y: 0 };
      const zero: Record<string, object> = { 'assets/bumper': { r: 0 }, 'assets/flipper': { dir, dtheta: 0 }, 'assets/pivothand': { dir, dtheta: 0 } };
      const normal: Record<string, object> = { 'assets/bumper': { r: 40 }, 'assets/flipper': { dir, dtheta: Math.PI / 2 }, 'assets/pivothand': { dir, dtheta: Math.PI / 2 } };
      const types = Object.keys(zero);
      await editor.tool('decor');
      for (const type of types) {
        await pick(page, type);
        if (type === 'assets/bumper') await editor.clicks([100, 200], [100, 200], [300, 200], [340, 200]);
        else await editor.clicks([100, 200], [150, 200], [170, 200], [300, 200], [350, 200], [300, 250]);
      }
      const { assets } = await editor.save();
      expect(assets.bumpers.map((b: any) => b[1])).toEqual([[100, 200, 0, 0], [300, 200, 80, 80]]);
      expect(assets.flippers.map((f: any) => f[2][4])).toEqual([0, Math.PI / 2]);
      expect(assets.pointers.map((h: any) => h[2][3])).toEqual([0, Math.pow(Math.PI / 2, 1.5) / 15]);
      for (const type of [...types, ...types]) {
        await pick(page, type);
        expect(await items(editor, type)).toEqual([at(100, 200, zero[type]), at(300, 200, normal[type])]);
      }
      expect((await editor.save()).assets).toEqual(assets);

      // They can still be moved, transformed and deleted
      for (const type of types) {
        await pick(page, type);
        await editor.menu(100, 200, 'Move');
        await editor.grabAndDrop([100, 200], [120, 100]);
        expect((await items(editor, type))[0]).toEqual(at(120, 100, zero[type]));
      }
      await editor.tool('options');
      await page.evaluate('resizeImg(1.5, 0.5); rotateImg(1); rotateImg(4); rotateImg(5); rotateImg(3); resizeImg(1 / 1.5, 2)');
      const transformed = (await editor.save()).assets;
      expect(transformed.bumpers[0][1].slice(2)).toEqual([0, 0]);
      expect(Math.abs(transformed.flippers[0][2][4])).toBe(0);
      const numbers = Object.values(transformed).flat().flatMap(([, ...lists]: any) => lists.flat());
      expect(numbers.filter((n) => !Number.isFinite(n))).toEqual([]);
      await editor.reopen();
      await editor.tool('decor');
      for (const type of types) {
        await pick(page, type);
        const [{ pos }, second] = await items(editor, type);
        await editor.menu(pos.x, pos.y, 'Delete');
        expect(await items(editor, type)).toEqual([second]);
      }
    });

    test('saves back the numbers it loaded', async ({ page }) => {
      const payload = trackPayload(mode);
      payload.lapOverrides = [];
      payload.decor.cannonball = [[37, 91], [90, 91]];
      payload.decorparams.cannonball = [{ dir: 0.37 }, { dir: 1.1 }];
      // Two of these angles are over 180 degrees
      payload.assets = { flippers: [0.37, 3.3, -4].map((angle, i) => ['flipper', [100 + 100 * i, 200, 30, 15, 1, 0.15], [0.1875, 0.5, 0.37, 0, angle]]) };
      await editor.seed(payload);
      await editor.open();
      await editor.tool('decor');
      for (const type of ['cannonball', 'assets/flipper', 'cannonball', 'assets/flipper']) await pick(page, type);
      const saved = await editor.save();
      expect(saved.decorparams.cannonball).toEqual(payload.decorparams.cannonball);
      expect(saved.assets).toEqual(payload.assets);
    });

    test('an override gets its own copy of the decor', async ({ page }) => {
      const payload = trackPayload(mode);
      payload.lapOverrides = [{ main: {}, meta: { time: 3000, modes: [] } }];
      payload.decor.cannonball = [[200, 200]];
      payload.decorparams.cannonball = [{ dir: 0 }];
      await editor.seed(payload);
      await editor.open();
      const override = page.locator('#lapoverride-current-value');
      await override.selectOption('1');
      await editor.tool('decor');
      await page.locator('.mode-override-activate').click();
      await page.locator('#modeoverride-lap-list').selectOption('0');
      await page.locator('#modeoverride-submit').click();
      await pick(page, 'cannonball');
      await editor.menu(200, 200, 'Edit ↗');
      await editor.drop(250, 200);
      await pick(page, 'tuyau');
      await editor.menu(300, 300, 'Delete');
      const saved = await editor.save();
      expect(saved.decor).toEqual(payload.decor);
      expect(saved.decorparams).toEqual(payload.decorparams);
      expect(saved.lapOverrides[0].decor).toEqual({ ...payload.decor, tuyau: [[320, 300]] });
      expect(saved.lapOverrides[0].decorparams).toEqual({ ...payload.decorparams, cannonball: [{ dir: Math.PI / 2 }] });
      await override.selectOption('0');
      expect(await drawn(page)).toEqual(['box 300,300', 'box 320,300']);
      await override.selectOption('1');
      expect(await drawn(page)).toEqual(['box 320,300']);
    });
  });
}
