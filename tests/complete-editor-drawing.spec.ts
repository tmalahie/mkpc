import { test, expect } from '@playwright/test';
import { CompleteEditor, Mode } from './helpers/complete-editor';
import { trackPayload } from './helpers/complete-payloads';

// How the walls and the off-road of a saved track are drawn when their tool is opened, and what
// it leaves in the undo history. Two rectangles around a polygon: the order matters, as the
// wall heights are saved by index and the last shape selects the tool.

const rect = (x: number, y: number, w: number, h: number) => ({ type: 'rectangle', x, y, w, h });
const triangle = { type: 'polygon', points: [{ x: 200, y: 100 }, { x: 260, y: 100 }, { x: 230, y: 151 }] };
const saved = [[100, 100, 50, 30], [[200, 100], [260, 100], [230, 151]], [300, 200, 0, 40]];
const shapes = [rect(100, 100, 50, 30), triangle, rect(300, 200, 0, 40)];
const drawn = [
  ['rect', '100', '100', '51', '31'],
  ['polyline', '200,100,260,100,230,151,200,100', '1'],
  ['rect', '300', '200', '1', '41'],
];

for (const mode of ['race', 'battle'] as Mode[]) {
  test.describe(`${mode} editor`, () => {
    let editor: CompleteEditor;

    async function open(payload: object) {
      const { lapOverrides, collisionProps, ...track } = trackPayload(mode);
      await editor.seed({ ...track, ...payload });
      await editor.open();
    }
    const history = () => editor.page.evaluate(() => JSON.parse(JSON.stringify((window as any).historyData)));
    const elements = () => editor.page.evaluate(() =>
      [...document.querySelectorAll('#editor > :is(rect, polyline):not(.noclick)')].map((e) =>
        [e.tagName, ...(e.tagName === 'rect' ? ['x', 'y', 'width', 'height'] : ['points', 'stroke-width']).map((a) => e.getAttribute(a))]));

    test.beforeEach(async ({ page, baseURL }) => {
      editor = await CompleteEditor.create(page, mode, baseURL!);
    });
    test.afterEach(() => {
      expect(editor.errors).toEqual([]);
    });

    test('draws the saved walls in order, with their height', async ({ page }) => {
      await open({ collision: saved, collisionProps: { 1: { z: 2 }, 2: { z: 0 } } });
      await editor.tool('walls');
      const walls = [shapes[0], { ...triangle, z: 2 }, { ...shapes[2], z: 0 }];
      expect(await editor.data('walls')).toEqual(walls);
      expect(await elements()).toEqual(drawn);
      await expect(page.locator('#editor > text')).toHaveText(['', '2', '0']);
      await expect(page.locator('#walls-shape .radio-selected')).toHaveAttribute('value', 'rectangle');
      // One step per shape, and one more for its height
      expect(await history()).toEqual([
        [], [shapes[0]], [shapes[0], triangle], walls.slice(0, 2), [...walls.slice(0, 2), shapes[2]],
      ]);

      await editor.undo();
      expect(await editor.data('walls')).toEqual([...walls.slice(0, 2), shapes[2]]);
      await editor.undo();
      expect(await editor.data('walls')).toEqual(walls.slice(0, 2));
      await editor.redo();
      await editor.redo();
      expect(await editor.data('walls')).toEqual(walls);
      expect(await elements()).toEqual(drawn);

      const payload = await editor.save();
      expect(payload.collision).toEqual(saved);
      expect(payload.collisionProps).toEqual({ 1: { z: 2 }, 2: { z: 0 } });

      await editor.menu(230, 115, 'Delete');
      await expect(page.locator('#editor > text')).toHaveText(['', '0']);
      expect(await elements()).toEqual([drawn[0], drawn[2]]);
    });

    test('draws the off-road of the selected type only', async ({ page }) => {
      const horspistes = { herbe: [[20, 20, 10, 10]], eau: saved, choco: [saved[1]] };
      await open({ horspistes });
      const type = page.locator('#offroad-type');
      await editor.tool('offroad');
      expect(await elements()).toEqual([['rect', '20', '20', '11', '11']]);
      const grass = [rect(20, 20, 10, 10)];
      expect(await history()).toEqual([[[], shapes, [], [triangle]]]);

      await type.selectOption('1');
      expect(await elements()).toEqual(drawn);
      expect(await history()).toEqual([0, 1, 2].map((n) => [grass, shapes.slice(0, n), [], [triangle]]));
      await type.selectOption('3');
      await expect(page.locator('#offroad-shape .radio-selected')).toHaveAttribute('value', 'polygon');

      // Changes only touch the selected type
      await type.selectOption('1');
      await editor.menu(110, 110, 'Copy');
      await editor.paste(400, 300, [15, -5]);
      await editor.menu(230, 115, 'Delete');
      const pasted = rect(390, 280, 50, 30);
      expect(await editor.data('offroad')).toEqual([grass, [shapes[0], shapes[2], pasted], [], [triangle]]);
      await editor.undo();
      expect(await editor.data('offroad')).toEqual([grass, [...shapes, pasted], [], [triangle]]);
      expect(await elements()).toEqual([...drawn, ['rect', '390', '280', '51', '31']]);

      expect((await editor.save()).horspistes).toEqual({ ...horspistes, eau: [...saved, [390, 280, 50, 30]] });
      await editor.reopen();
      await editor.tool('offroad');
      await type.selectOption('1');
      expect(await elements()).toEqual([...drawn, ['rect', '390', '280', '51', '31']]);
    });

    test('edits the points and the size of the off-road', async () => {
      await open({ horspistes: { herbe: saved } });
      await editor.tool('offroad');
      await editor.menu(110, 110, 'Resize');
      await editor.grabAndDrop([150, 130], [170, 140]);
      await editor.menu(230, 115, 'Edit');
      await editor.grabAndDrop([230, 151], [240, 170]);
      expect((await editor.save()).horspistes).toEqual({
        herbe: [[100, 100, 70, 40], [[200, 100], [260, 100], [240, 170]], saved[2]],
      });
      await editor.undo();
      await editor.undo();
      expect((await editor.data('offroad'))[0]).toEqual(shapes);
    });

    test('brings the toolbox back when the tool is reopened in the middle of a drawing', async ({ page }) => {
      await open({ horspistes: { herbe: saved } });
      await editor.tool('offroad', 'polygon');
      await editor.clicks([400, 100], [450, 100]);
      const toolbox = page.locator('#toolbox');
      await expect(toolbox).toHaveClass(/hiddenbox/);
      await page.evaluate(() => (window as any).selectMode('offroad'));
      await expect(toolbox).not.toHaveClass(/hiddenbox/);
      expect((await editor.data('offroad'))[0]).toEqual(shapes);
      expect(await elements()).toEqual(drawn);
    });

    test('quirk: zooming makes the outline of a polygon thicker', async ({ page }) => {
      await open({ collision: saved });
      await editor.tool('walls');
      const outline = () => page.locator('#editor > polyline').getAttribute('stroke-width');
      expect(await outline()).toBe('1');
      await page.evaluate(() => (window as any).updateZoom(2));
      expect(await outline()).toBe('2');
    });

    test('quirk: a rectangle left inside out by a rescale is turned back when it is drawn', async () => {
      // One pixel wide at an odd position, and halved: it ends before it starts
      await open({ collision: [[5, 100, -1, 30]] });
      await editor.tool('walls');
      expect(await editor.data('walls')).toEqual([rect(4, 100, 1, 30)]);
    });
  });
}
