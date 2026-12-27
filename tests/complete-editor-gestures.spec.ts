import { test, expect } from '@playwright/test';
import { CompleteEditor, Mode } from './helpers/complete-editor';
import { trackPayload } from './helpers/complete-payloads';

// Characterizes how the complete-mode editors draw and edit shapes, ahead of a refactor of
// scripts/editor.js. The numbers are what the editor does today, oddities included: a test
// marked "quirk" pins a behavior that may well be a bug, so that changing it is a decision.

for (const mode of ['race', 'battle'] as Mode[]) {
  test.describe(`${mode} editor`, () => {
    let editor: CompleteEditor;

    test.beforeEach(async ({ page, baseURL }) => {
      editor = await CompleteEditor.create(page, mode, baseURL!);
      await editor.open();
    });

    test.afterEach(() => {
      expect(editor.errors).toEqual([]);
    });

    test('draws, moves, resizes and saves a rectangle', async () => {
      const rect = editor.shapes('rect');
      const bounds = () => editor.attributes(rect, 'x', 'y', 'width', 'height');

      await editor.tool('walls', 'rectangle');
      await editor.clicks([100, 100], [150, 130]);
      // Both corners belong to the shape: w and h are one less than what is drawn
      expect(await editor.data('walls')).toEqual([{ type: 'rectangle', x: 100, y: 100, w: 50, h: 30 }]);
      expect(await bounds()).toEqual(['100', '100', '51', '31']);

      await editor.menu(110, 110, 'Move');
      await editor.grabAndDrop([110, 110], [130, 120]);
      expect(await editor.data('walls')).toEqual([{ type: 'rectangle', x: 120, y: 110, w: 50, h: 30 }]);

      await editor.menu(130, 120, 'Resize');
      await editor.grabAndDrop([170, 140], [180, 150]);
      expect(await editor.data('walls')).toEqual([{ type: 'rectangle', x: 120, y: 110, w: 60, h: 40 }]);
      expect(await bounds()).toEqual(['120', '110', '61', '41']);

      // The top left corner, dragged past the bottom right one
      await editor.menu(130, 120, 'Resize');
      await editor.grabAndDrop([120, 110], [200, 170]);
      expect(await editor.data('walls')).toEqual([{ type: 'rectangle', x: 180, y: 150, w: 20, h: 20 }]);

      expect((await editor.save()).collision).toEqual([[180, 150, 20, 20]]);
      await editor.reopen();
      await editor.tool('walls');
      expect(await editor.data('walls')).toEqual([{ type: 'rectangle', x: 180, y: 150, w: 20, h: 20 }]);
      expect(await bounds()).toEqual(['180', '150', '21', '21']);
    });

    test('draws, edits, moves and saves a polygon', async () => {
      const points = () => editor.attributes(editor.shapes('polyline'), 'points');

      await editor.tool('walls', 'polygon');
      await editor.clicks([200, 100], [260, 100], [230, 150], [200, 100]);
      expect(await editor.data('walls')).toEqual([
        { type: 'polygon', points: [{ x: 200, y: 100 }, { x: 260, y: 100 }, { x: 230, y: 150 }] },
      ]);
      expect(await points()).toEqual(['200,100,260,100,230,150,200,100']);

      await editor.menu(230, 115, 'Edit');
      await editor.grabAndDrop([230, 150], [240, 170]);
      expect(await points()).toEqual(['200,100,260,100,240,170,200,100']);

      // Grabbing an edge adds a point to it
      await editor.menu(230, 115, 'Edit');
      await editor.grabAndDrop([230, 100], [230, 80]);
      expect(await points()).toEqual(['200,100,230,80,260,100,240,170,200,100']);

      await editor.menu(230, 115, 'Move');
      await editor.grabAndDrop([230, 115], [260, 155]);
      const moved = [[230, 140], [260, 120], [290, 140], [270, 210]];
      expect(await points()).toEqual([[...moved, moved[0]].join(',')]);

      expect((await editor.save()).collision).toEqual([moved]);
      await editor.reopen();
      await editor.tool('walls');
      expect(await points()).toEqual([[...moved, moved[0]].join(',')]);
    });

    test('copies and pastes shapes with their wall height', async ({ page }) => {
      await editor.tool('walls', 'rectangle');
      await editor.clicks([100, 100], [150, 130]);
      page.once('dialog', (d) => d.accept('2'));
      await editor.menu(110, 110, 'Wall height...');
      await editor.menu(110, 110, 'Copy');

      // Centered on the pointer, then dropped after a move
      await editor.paste(300, 200);
      await editor.paste(400, 300, [15, -5]);
      expect(await editor.data('walls')).toEqual([
        { type: 'rectangle', x: 100, y: 100, w: 50, h: 30, z: 2 },
        { type: 'rectangle', x: 275, y: 185, w: 50, h: 30, z: 2 },
        { type: 'rectangle', x: 390, y: 280, w: 50, h: 30, z: 2 },
      ]);

      const payload = await editor.save();
      expect(payload.collision).toEqual([[100, 100, 50, 30], [275, 185, 50, 30], [390, 280, 50, 30]]);
      expect(payload.collisionProps).toEqual({ 0: { z: 2 }, 1: { z: 2 }, 2: { z: 2 } });
    });

    test('quirk: undoing the paste of a wall takes one more step if it has a height', async ({ page }) => {
      const wall = { type: 'rectangle', x: 100, y: 100, w: 50, h: 30 };
      await editor.tool('walls', 'rectangle');
      await editor.clicks([100, 100], [150, 130]);
      await editor.menu(110, 110, 'Copy');
      await editor.paste(300, 200, [15, -5]);
      expect(await editor.data('walls')).toEqual([wall, { ...wall, x: 290, y: 180 }]);
      await editor.undo();
      expect(await editor.data('walls')).toEqual([wall]);

      page.once('dialog', (d) => d.accept('2'));
      await editor.menu(110, 110, 'Wall height...');
      await editor.menu(110, 110, 'Copy');
      await editor.paste(300, 200, [15, -5]);
      // The first undo only takes back the height and the final position of the copy
      await editor.undo();
      expect(await editor.data('walls')).toEqual([{ ...wall, z: 2 }, { ...wall, x: 275, y: 185 }]);
      await editor.undo();
      expect(await editor.data('walls')).toEqual([{ ...wall, z: 2 }]);
    });

    test('undoes and redoes each change', async () => {
      const a = { type: 'rectangle', x: 100, y: 100, w: 50, h: 30 };
      const b = { type: 'rectangle', x: 200, y: 200, w: 40, h: 20 };
      const bMoved = { ...b, x: 230, y: 210 };

      await editor.tool('walls', 'rectangle');
      await editor.clicks([100, 100], [150, 130], [200, 200], [240, 220]);
      await editor.menu(210, 210, 'Move');
      await editor.grabAndDrop([210, 210], [240, 220]);
      await editor.menu(110, 110, 'Delete');
      expect(await editor.data('walls')).toEqual([bMoved]);

      const states = [[a, bMoved], [a, b], [a], []];
      for (const state of states) {
        await editor.undo();
        expect(await editor.data('walls')).toEqual(state);
        await expect(editor.shapes('rect')).toHaveCount(state.length);
      }
      for (const state of [[a], [a, b], [a, bMoved], [bMoved]]) {
        await editor.redo();
        expect(await editor.data('walls')).toEqual(state);
        await expect(editor.shapes('rect')).toHaveCount(state.length);
      }
    });

    test('quirk: undo removes shapes that were there before the tool was opened', async () => {
      await editor.tool('walls', 'rectangle');
      await editor.clicks([100, 100], [150, 130], [200, 200], [240, 220]);
      await editor.save();
      await editor.reopen();
      await editor.tool('walls');
      // Opening the tool replays the clicks that draw its shapes, which fills the history
      await editor.undo();
      expect(await editor.data('walls')).toEqual([{ type: 'rectangle', x: 100, y: 100, w: 50, h: 30 }]);
      await editor.undo();
      expect(await editor.data('walls')).toEqual([]);
    });

    test('quirk: a rectangle moved over the right edge snaps back two pixels', async () => {
      await editor.tool('walls', 'rectangle');
      await editor.clicks([500, 100], [550, 130]);
      const x = async () => (await editor.data('walls'))[0].x;

      // x + w is allowed to reach the image width, one pixel out as both corners are included...
      await editor.menu(510, 110, 'Move');
      await editor.grabAndDrop([510, 110], [560, 110]);
      expect(await x()).toBe(550);
      // ...but one more pixel is capped to x + w = width - 1
      await editor.menu(560, 110, 'Move');
      await editor.grabAndDrop([560, 110], [561, 110]);
      expect(await x()).toBe(549);

      // A polygon stops on the image width itself
      await editor.tool('walls', 'polygon');
      await editor.clicks([200, 200], [260, 200], [230, 250], [200, 200]);
      await editor.menu(230, 215, 'Move');
      await editor.grabAndDrop([230, 215], [590, 215]);
      expect((await editor.data('walls'))[1].points.map((p: any) => p.x)).toEqual([540, 600, 570]);
    });

    test('keeps the respawn point of a hole', async () => {
      await editor.tool('holes', 'rectangle');
      // In battle there is no checkpoint to respawn at: the position is always asked
      if (mode === 'race')
        await editor.page.locator('#respawn-type').selectOption('manual');
      await editor.clicks([100, 100], [150, 130], [300, 200]);
      const hole = { type: 'rectangle', x: 100, y: 100, w: 50, h: 30, orientation: 2, respawn: { x: 300, y: 200 } };
      expect(await editor.data('holes')).toEqual([hole]);

      // A click on the arrow turns it; moving the hole leaves it in place
      await editor.click(300, 200);
      await editor.menu(110, 110, 'Move');
      await editor.grabAndDrop([110, 110], [130, 120]);
      const moved = { ...hole, x: 120, y: 110, orientation: 3 };
      expect(await editor.data('holes')).toEqual([moved]);

      // A copy shares the respawn position
      await editor.menu(130, 120, 'Copy');
      await editor.paste(200, 300);
      expect(await editor.data('holes')).toEqual([moved, { ...moved, x: 175, y: 285 }]);

      // Holes are saved by orientation
      expect((await editor.save()).trous).toEqual([[], [], [], [
        [[120, 110, 50, 30], [300, 200]],
        [[175, 285, 50, 30], [300, 200]],
      ]]);
      await editor.reopen();
      expect(await editor.data('holes')).toEqual([moved, { ...moved, x: 175, y: 285 }]);
    });

    test('draws, moves and resizes mobile floors', async () => {
      await editor.tool('mobiles', 'circle');
      // The two clicks are the ends of a diameter, the third one gives the angle from the top
      await editor.clicks([300, 200], [340, 200], [340, 200]);
      const circle = editor.shapes('circle:not(.arc)');
      expect((await editor.data('mobiles'))[0]).toMatchObject({ type: 'circle', x: 320, y: 200, r: 20 });
      expect((await editor.data('mobiles'))[0].dir.dtheta).toBeCloseTo(Math.PI / 2, 10);
      expect(await editor.attributes(circle, 'cx', 'cy', 'r')).toEqual(['320', '200', '20']);

      // The new radius is the distance to the pointer
      await editor.menu(320, 200, 'Resize');
      await editor.drop(350, 240);
      expect((await editor.data('mobiles'))[0]).toMatchObject({ x: 320, y: 200, r: 50 });

      await editor.menu(320, 200, 'Move');
      await editor.grabAndDrop([320, 200], [330, 190]);
      expect((await editor.data('mobiles'))[0]).toMatchObject({ x: 330, y: 190, r: 50 });

      await editor.tool('mobiles', 'rectangle');
      await editor.clicks([100, 300], [150, 330], [149, 315]);
      expect((await editor.data('mobiles'))[1]).toEqual({ type: 'rectangle', x: 100, y: 300, w: 50, h: 30, dir: { x: 24, y: 0 } });

      const payload = await editor.save();
      expect(payload.flows).toEqual([[[100, 300, 50, 30], [2, 0]]]);
      expect(payload.spinners).toHaveLength(1);
      expect(payload.spinners[0].slice(0, 3)).toEqual([330, 190, 50]);
      expect(payload.spinners[0][3]).toBeCloseTo(-0.0546861, 6);

      await editor.reopen();
      const [flow, spinner] = await editor.data('mobiles');
      expect(flow).toEqual({ type: 'rectangle', x: 100, y: 300, w: 50, h: 30, dir: { x: 24, y: 0 } });
      expect(spinner).toMatchObject({ type: 'circle', x: 330, y: 190, r: 50 });
      expect(spinner.dir.dtheta).toBeCloseTo(Math.PI / 2, 10);
    });

    test('quirk: a circle is kept inside the image on every side but the top', async () => {
      await editor.tool('mobiles', 'circle');
      await editor.clicks([300, 200], [340, 200], [340, 200]);
      await editor.menu(320, 200, 'Move');
      await editor.grabAndDrop([320, 200], [5, 5]);
      expect((await editor.data('mobiles'))[0]).toMatchObject({ x: 20, y: 5, r: 20 });
    });

    test('copies, pastes and drags a polygon with its wall height', async ({ page }) => {
      const triangle = [{ x: 200, y: 100 }, { x: 260, y: 100 }, { x: 230, y: 151 }];
      const at = (dx: number, dy: number) => triangle.map(({ x, y }) => ({ x: x + dx, y: y + dy }));
      const label = page.locator('#editor > text');

      await editor.tool('walls', 'polygon');
      await editor.clicks([200, 100], [260, 100], [230, 151], [200, 100]);
      page.once('dialog', (d) => d.accept('2'));
      await editor.menu(230, 115, 'Wall height...');
      await editor.menu(230, 115, 'Copy');
      // The center of a polygon is the mean of its points, rounded: 230,117
      await editor.paste(400, 300, [15, -5]);
      expect(await editor.data('walls')).toEqual([
        { type: 'polygon', points: triangle, z: 2 },
        { type: 'polygon', points: at(185, 178), z: 2 },
      ]);
      await expect(label).toHaveText(['2', '2']);
      expect(await editor.attributes(label.nth(0), 'x', 'y')).toEqual(['230', '119']);
      expect(await editor.attributes(label.nth(1), 'x', 'y')).toEqual(['415', '297']);

      await editor.menu(230, 115, 'Move');
      await editor.grabAndDrop([230, 115], [130, 125]);
      expect((await editor.data('walls'))[0]).toEqual({ type: 'polygon', points: at(-100, 10), z: 2 });
      expect(await editor.attributes(label.nth(0), 'x', 'y')).toEqual(['130', '129']);
    });

    test('drags the shapes of a tool that adds nothing to them', async () => {
      await editor.tool('offroad', 'rectangle');
      await editor.clicks([100, 100], [150, 130]);
      await editor.tool('offroad', 'polygon');
      await editor.clicks([200, 100], [260, 100], [230, 150], [200, 100]);
      await editor.menu(110, 110, 'Move');
      await editor.grabAndDrop([110, 110], [90, 130]);
      await editor.menu(230, 115, 'Move');
      await editor.grabAndDrop([230, 115], [240, 105]);
      const [grass] = await editor.data('offroad');
      expect(grass).toEqual([
        { type: 'rectangle', x: 80, y: 120, w: 50, h: 30 },
        { type: 'polygon', points: [{ x: 210, y: 90 }, { x: 270, y: 90 }, { x: 240, y: 140 }] },
      ]);
      expect((await editor.save()).horspistes).toEqual({ herbe: [[80, 120, 50, 30], [[210, 90], [270, 90], [240, 140]]] });
    });

    test('quirk: undoing the paste of a mobile floor depends on its shape', async () => {
      await editor.tool('mobiles', 'circle');
      await editor.clicks([300, 200], [340, 200], [340, 200]);
      await editor.menu(320, 200, 'Copy');
      await editor.paste(450, 250, [15, -5]);
      const pasted = async () => (await editor.data('mobiles'))[1];
      expect(await pasted()).toMatchObject({ x: 465, y: 245, dir: {} });
      // Dropping the copy of a circle is a step of its own: undoing it leaves the copy where it
      // was pasted. The other shapes also lose their arrow, as in the test of the wall height.
      await editor.undo();
      expect(await pasted()).toMatchObject({ x: 450, y: 250, dir: {} });

      await editor.tool('mobiles', 'rectangle');
      await editor.clicks([100, 300], [150, 330], [149, 315]);
      await editor.menu(110, 310, 'Copy');
      await editor.paste(200, 100, [15, -5]);
      const last = async () => (await editor.data('mobiles')).pop();
      expect(await last()).toEqual({ type: 'rectangle', x: 190, y: 80, w: 50, h: 30, dir: { x: 24, y: 0 } });
      await editor.undo();
      expect(await last()).toEqual({ type: 'rectangle', x: 175, y: 85, w: 50, h: 30 });
    });
  });
}

test('moves and resizes checkpoints, which may stick out of the image', async ({ page, baseURL }) => {
  const editor = await CompleteEditor.create(page, 'race', baseURL!);
  const payload = trackPayload('race');
  payload.checkpoint = [[430, 310, 60, 0], [300, 40, 60, 1], [70, 200, 60, 0.5]];
  await editor.seed(payload);
  await editor.open();
  await editor.tool('checkpoints');
  const checkpoints = async () => (await editor.data('checkpoints')).checkpoints;
  const rect = (i: number) => editor.shapes('rect').nth(i);

  await editor.menu(437, 340, 'Move');
  await editor.grabAndDrop([437, 340], [447, 330]);
  expect((await checkpoints())[0]).toMatchObject({ x: 440, y: 300, w: 15, h: 60 });
  await editor.menu(447, 330, 'Resize');
  await editor.grabAndDrop([448, 361], [448, 381]);
  expect((await checkpoints())[0]).toMatchObject({ x: 440, y: 300, w: 15, h: 80 });

  await editor.menu(330, 47, 'Move');
  await editor.grabAndDrop([330, 47], [330, 2]);
  expect((await checkpoints())[1]).toMatchObject({ x: 300, y: -5, w: 60, h: 15 });
  expect(await editor.attributes(rect(1), 'x', 'y', 'width', 'height')).toEqual(['300', '-5', '61', '16']);

  // A turned checkpoint keeps its angle, and turns around its new center
  const [, , turned] = await checkpoints();
  const center = [Math.round(turned.x + turned.w / 2), Math.round(turned.y + turned.h / 2)];
  await editor.menu(center[0], center[1], 'Move');
  await editor.grabAndDrop([center[0], center[1]], [center[0] + 30, center[1] + 20]);
  const [, , moved] = await checkpoints();
  expect(moved).toEqual({ ...turned, x: turned.x + 30, y: turned.y + 20 });
  expect(await editor.attributes(rect(2), 'transform', 'transform-origin'))
    .toEqual(['rotate(135)', `${moved.x + moved.w / 2}px ${moved.y + moved.h / 2}px`]);
  expect(editor.errors).toEqual([]);
});

test('transforms shapes when the image is rotated, flipped or resized', async ({ page, baseURL }) => {
  const editor = await CompleteEditor.create(page, 'race', baseURL!);
  await editor.open();
  // Called directly: the image options run in an iframe, and rewrite the image on the server.
  // The image is 600x400.
  const results = await page.evaluate(() => {
    const w = window as any;
    const transform = (fn: (shape: any) => void) => [
      { type: 'rectangle', x: 100, y: 100, w: 50, h: 30 },
      { type: 'polygon', points: [{ x: 200, y: 100 }, { x: 260, y: 100 }, { x: 230, y: 150 }] },
      { type: 'circle', x: 320, y: 200, r: 20 },
    ].map((shape) => {
      fn(shape);
      return w.shapeToData(shape);
    });
    return {
      rotate90: transform((s) => w.rotateShape(s, w.imgSize, 90)),
      rotate180: transform((s) => w.rotateShape(s, w.imgSize, 180)),
      rotate270: transform((s) => w.rotateShape(s, w.imgSize, 270)),
      flipX: transform((s) => w.flipShape(s, w.imgSize, { coord: 'x', size: 'w' })),
      flipY: transform((s) => w.flipShape(s, w.imgSize, { coord: 'y', size: 'h' })),
      double: transform((s) => w.rescaleShape(s, { x: 2, y: 2 })),
      uneven: transform((s) => w.rescaleShape(s, { x: 1.5, y: 0.5 })),
    };
  });
  // Rectangles include both corners: they turn inside 599x399, and 51 pixels doubled are 102,
  // so w = 101. Points and circles turn inside 600x400.
  expect(results).toEqual({
    rotate90: [[269, 100, 30, 50], [[300, 200], [300, 260], [250, 230]], [200, 320, 20]],
    rotate180: [[449, 269, 50, 30], [[400, 300], [340, 300], [370, 250]], [280, 200, 20]],
    rotate270: [[100, 449, 30, 50], [[100, 400], [100, 340], [150, 370]], [200, 280, 20]],
    flipX: [[449, 100, 50, 30], [[400, 100], [340, 100], [370, 150]], [280, 200, 20]],
    flipY: [[100, 269, 50, 30], [[200, 300], [260, 300], [230, 250]], [320, 200, 20]],
    double: [[200, 200, 101, 61], [[400, 200], [520, 200], [460, 300]], [640, 400, 40]],
    uneven: [[150, 50, 76, 15], [[300, 50], [390, 50], [345, 75]], [480, 100, 17]],
  });
  expect(editor.errors).toEqual([]);
});
