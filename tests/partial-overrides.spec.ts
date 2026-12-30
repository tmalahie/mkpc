import { test, expect, Page } from '@playwright/test';
import { CompleteEditor, IMAGE, Mode } from './helpers/complete-editor';
import { trackPayload } from './helpers/complete-payloads';

const { resolveShapes, applyShapePatches } = require('../scripts/mk/shape-patches.js');

// Partial overrides change some of the walls or of the off-road of the base track, instead of
// replacing them all. Saved as collisionPatch and horspistesPatch, see scripts/mk/shape-patches.js.

const MODES: Mode[] = ['race', 'battle'];

test.describe('combination of the overrides', () => {
  const base = { shapes: ['a', 'b', 'c'], props: { 1: { z: 2 } } };
  const resolve = (...layers: object[]) => resolveShapes(base, layers);

  test('applies changes to positions of the base track', () => {
    expect(resolve()).toEqual(base);
    expect(resolve({}, { patch: {} })).toEqual(base);
    const patch = { remove: [0], edit: { 2: 'C' }, editProps: { 2: { z: 5 } }, add: ['d', 'e'], addProps: { 1: { z: 3 } } };
    expect(resolve({ patch })).toEqual({ shapes: ['b', 'C', 'd', 'e'], props: { 0: { z: 2 }, 1: { z: 5 }, 3: { z: 3 } } });
    // An edited shape does not keep the height it had
    expect(resolve({ patch: { edit: { 1: 'B' } } })).toEqual({ shapes: ['a', 'B', 'c'] });
  });

  test('the last override wins on a shape, and the other changes add up', () => {
    const edit = { patch: { edit: { 0: 'A' }, add: ['x'] } }, remove = { patch: { remove: [0], add: ['y'] } };
    expect(resolve(edit, remove).shapes).toEqual(['b', 'c', 'x', 'y']);
    expect(resolve(remove, edit).shapes).toEqual(['A', 'b', 'c', 'y', 'x']);
  });

  test('a full replacement hides the base track and the changes before it', () => {
    const patch = { patch: { remove: [0], edit: { 1: 'B' }, add: ['x'] } }, full = { shapes: ['f', 'g'], props: { 0: { z: 9 } } };
    expect(resolve(patch, full)).toEqual(full);
    expect(resolve(full, patch)).toEqual({ shapes: ['f', 'g', 'x'], props: { 0: { z: 9 } } });
    expect(resolve({ shapes: [] }, patch).shapes).toEqual(['x']);
  });

  test('ignores the positions that do not exist, and modifies nothing', () => {
    const patch = Object.freeze({ remove: Object.freeze([7, -1, 'length']), edit: Object.freeze({ 8: 'Z', length: 'Z' }) });
    expect(resolve({ patch })).toEqual(base);
    expect(base.shapes).toEqual(['a', 'b', 'c']);
  });

  test('off-road is combined by type, in the order of the editor', () => {
    const lMap: any = {};
    applyShapePatches(lMap, { horspistes: { eau: ['e'], 'custom-7': ['m'] } }, [
      { horspistesPatch: { herbe: { add: ['h'] }, eau: { remove: [0] }, 'custom-7': { edit: { 0: 'M' } } } },
    ]);
    expect(Object.entries(lMap.horspistes)).toEqual([['herbe', ['h']], ['custom-7', ['M']]]);
    const untouched: any = {};
    applyShapePatches(untouched, { collision: ['a'] }, [{ collision: ['b'] }]);
    expect(untouched).toEqual({});
  });
});

// Walls 0 and 1 are rectangles, 2 is a polygon
const walls = [[100, 100, 50, 30], [200, 100, 40, 30], [[300, 100], [360, 100], [330, 150]]];
function payload(mode: Mode, ...lapOverrides: object[]) {
  const res = trackPayload(mode);
  return {
    ...res, collision: walls, collisionProps: { 1: { z: 2 } },
    horspistes: { herbe: [[100, 200, 40, 20]], eau: [[200, 200, 40, 20]] },
    lapOverrides,
  };
}
const zone = (modes: string[], data: object = {}) => ({ main: {}, ...data, meta: { zone: [[40, 40, 30, 30]], modes } });

test.describe('in the editor', () => {
  let editor: CompleteEditor;
  async function open(page: Page, baseURL: string, mode: Mode, ...lapOverrides: object[]) {
    editor = await CompleteEditor.create(page, mode, baseURL);
    await editor.seed(payload(mode, ...lapOverrides));
    await editor.open();
    page.on('dialog', (d) => { messages.push(d.message()); return answers.length ? d.accept(answers.shift()) : d.accept(); });
  }
  const messages: string[] = [], answers: string[] = [];
  test.beforeEach(() => { messages.length = answers.length = 0; });
  test.afterEach(() => expect(editor.errors).toEqual([]));

  const select = (page: Page, i: number) => page.locator('#lapoverride-current-value').selectOption(String(i));
  const enable = async (page: Page) => {
    await page.locator('.mode-override-activate').click();
    await expect(page.locator('#modeoverride-change')).toBeChecked();
    await page.locator('#modeoverride-submit').click();
  };
  const counts = async (page: Page) =>
    (await page.locator('#partial-counts > div:visible').allInnerTexts()).map((t) => t.trim()).join(', ');
  const statuses = (page: Page) => page.locator('#editor').evaluate((e) =>
    [...e.children].flatMap((c) => [...c.classList].filter((n) => /^partial-(?!ghost)/.test(n)).map((n) => n.slice(8))));
  // The dialog that the pencil opens
  const options = (page: Page) => page.locator('#modeoverride-lap-list option').allInnerTexts();
  const edit = async (page: Page, choice?: 'change' | 'replace', from?: string) => {
    await page.locator('#partial-edit-button').click();
    await expect(page.locator('#modeoverride-options h1')).toHaveText(/Change override for/, { useInnerText: true });
    if (choice) await page.locator('#modeoverride-' + choice).check();
    if (from !== undefined) await page.locator('#modeoverride-lap-list').selectOption({ label: from });
  };
  const submit = async (page: Page) => {
    await page.locator('#modeoverride-submit').click();
    await expect(page.locator('#modeoverride-options')).toBeHidden();
  };
  const choose = async (page: Page, choice: 'change' | 'replace', from?: string) => {
    await edit(page, choice, from);
    await submit(page);
  };
  const copy = async (page: Page, from: number, to: number) => {
    await page.evaluate(([from, to]) => {
      const w = window as any, $ = (id: string) => document.getElementById(id) as HTMLSelectElement;
      w.showLapOverrideOptions(); w.showLapOverrideCopy();
      $('lapoverride-copy-from').value = String(from); $('lapoverride-copy-to').value = String(to);
      w.handleLapCopySelect(); w.copyLapOverride(); w.closeLapOverrideOptions();
    }, [from, to]);
    return editor.save();
  };
  const mud = (id: number) => ({ id, name: 'Mud ' + id, profile: { strength: 0.3 } });
  const openWithCustomOffroad = async (page: Page, baseURL: string, mode: Mode, custom: object, ...lapOverrides: object[]) => {
    await page.route(/getOffroadProfile\.php/, (r) => r.fulfill({ json: mud(Number(new URL(r.request().url()).searchParams.get('id'))) }));
    editor = await CompleteEditor.create(page, mode, baseURL);
    const track = payload(mode, ...lapOverrides);
    Object.assign(track.horspistes, custom);
    await editor.seed(track);
    await editor.open();
    page.on('dialog', (d) => { messages.push(d.message()); return d.accept(); });
    return track.horspistes as Record<string, unknown[]>;
  };
  const isModified = (page: Page) => page.evaluate(() => (window as any).changes);

  for (const mode of MODES) {
    test(`${mode}: only the changes are saved, and they can be reverted after reopening`, async ({ page, baseURL }) => {
      await open(page, baseURL!, mode, zone([]));
      await select(page, 1);
      await editor.tool('walls');
      await expect(page.locator('#partial-options')).toBeHidden();
      await enable(page);
      expect(await counts(page)).toBe('No changes yet');
      expect(await statuses(page)).toEqual(['base', 'base', 'base']);
      expect((await editor.save()).lapOverrides[0]).toEqual(zone(['walls'], { collisionPatch: {} }));

      await editor.menu(110, 110, 'Move');
      await editor.grabAndDrop([110, 110], [110, 130]);
      await editor.menu(210, 110, 'Delete');
      await editor.tool('walls', 'rectangle');
      await editor.clicks([400, 100], [420, 130]);
      expect(await counts(page)).toBe('1 added, 1 edited, 1 deleted');
      expect(await statuses(page)).toEqual(['edited', 'removed', 'base', 'added']);

      const saved = await editor.save();
      expect(saved.lapOverrides[0].collisionPatch).toEqual({ remove: [1], edit: { 0: [100, 120, 50, 30] }, add: [[400, 100, 20, 30]] });
      expect(saved.lapOverrides[0]).not.toHaveProperty('collision');
      expect(saved.collision).toEqual(walls);
      expect(await editor.stored()).toEqual(saved);

      await editor.reopen();
      await select(page, 1);
      await editor.tool('walls');
      expect(await statuses(page)).toEqual(['edited', 'removed', 'base', 'added']);
      expect(await editor.save()).toEqual(saved);
      await editor.menu(210, 110, 'Restore');
      await editor.menu(110, 130, 'Reset to base');
      await editor.menu(410, 110, 'Delete');
      expect(await counts(page)).toBe('No changes yet');
      expect((await editor.save()).lapOverrides[0].collisionPatch).toEqual({});
    });

    test(`${mode}: the changes follow the walls of the base track`, async ({ page, baseURL }) => {
      await open(page, baseURL!, mode, zone(['walls'], { collisionPatch: { remove: [2], edit: { 1: [200, 150, 40, 30] }, editProps: { 1: { z: 4 } } } }));
      await editor.tool('walls', 'rectangle');
      // No override changes this one
      await editor.menu(110, 110, 'Delete');
      expect(messages).toEqual([]);
      await editor.clicks([500, 300], [520, 320]);
      let saved = await editor.save();
      expect(saved.collision).toEqual([walls[1], walls[2], [500, 300, 20, 20]]);
      expect(saved.lapOverrides[0].collisionPatch).toEqual({ remove: [1], edit: { 0: [200, 150, 40, 30] }, editProps: { 0: { z: 4 } } });

      await editor.menu(210, 110, 'Delete');
      expect(messages).toEqual([expect.stringContaining('Zone 1')]);
      saved = await editor.save();
      expect(saved.lapOverrides[0].collisionPatch).toEqual({ remove: [0] });
      // Until the page is closed, undoing the deletion brings the change back
      await editor.undo();
      saved = await editor.save();
      expect(saved.lapOverrides[0].collisionPatch).toEqual({ remove: [1], edit: { 0: [200, 150, 40, 30] }, editProps: { 0: { z: 4 } } });
    });
  }

  test('a change can be undone and redone, and nothing else', async ({ page, baseURL }) => {
    await open(page, baseURL!, 'race', zone(['walls'], { collisionPatch: { remove: [0] } }));
    await select(page, 1);
    await editor.tool('walls');
    // Opening the tool is not a step
    await editor.undo();
    expect(await statuses(page)).toEqual(['removed', 'base', 'base']);

    await editor.menu(330, 110, 'Delete');
    answers.push('3');
    await editor.menu(210, 110, 'Wall height...');
    expect(await statuses(page)).toEqual(['removed', 'edited', 'removed']);
    await editor.undo();
    expect(await statuses(page)).toEqual(['removed', 'base', 'removed']);
    await editor.undo();
    await editor.undo();
    expect(await statuses(page)).toEqual(['removed', 'base', 'base']);
    await editor.redo();
    await editor.redo();
    expect((await editor.save()).lapOverrides[0].collisionPatch).toEqual({ remove: [0, 2], edit: { 1: walls[1] }, editProps: { 1: { z: 3 } } });
    // Back to the height of the base track: no longer a change
    answers.push('2');
    await editor.menu(210, 110, 'Wall height...');
    expect(await statuses(page)).toEqual(['removed', 'base', 'removed']);
  });

  test('a copy of a wall of the base track is an added wall', async ({ page, baseURL }) => {
    await open(page, baseURL!, 'race', zone(['walls'], { collisionPatch: { edit: { 0: [100, 120, 50, 30] } } }));
    await select(page, 1);
    await editor.tool('walls');
    for (const y of [110, 130]) {
      await editor.menu(y === 110 ? 210 : 110, y, 'Copy');
      await editor.paste(450, 100 + y);
    }
    expect(await counts(page)).toBe('2 added, 1 edited');
    await editor.undo();
    expect(await counts(page)).toBe('1 added, 1 edited');
    const { add, addProps, edit } = (await editor.save()).lapOverrides[0].collisionPatch;
    expect([add.length, addProps, edit]).toEqual([1, { 0: { z: 2 } }, { 0: [100, 120, 50, 30] }]);
  });

  test('every gesture on a wall of the base track leaves it as it was', async ({ page, baseURL }) => {
    await open(page, baseURL!, 'race', zone(['walls'], { collisionPatch: {} }));
    await select(page, 1);
    await editor.tool('walls');
    // Grabbed, then left without dropping it anywhere else
    for (const [x, y, item] of [[110, 110, 'Move'], [110, 110, 'Resize'], [330, 110, 'Edit']] as const) {
      await editor.menu(x, y, item);
      await page.mouse.click(700, 500);
      await expect(page.locator('.editor-mask')).toHaveCount(0);
      expect(await statuses(page)).toEqual(['base', 'base', 'base']);
    }
    await editor.menu(110, 110, 'Move');
    await editor.grabAndDrop([110, 110], [110, 110]);
    expect(await statuses(page)).toEqual(['base', 'base', 'base']);

    await editor.menu(110, 110, 'Resize');
    await editor.grabAndDrop([150, 130], [170, 140]);
    await editor.menu(330, 110, 'Edit');
    await editor.grabAndDrop([330, 150], [330, 180]);
    expect(await statuses(page)).toEqual(['edited', 'base', 'edited']);
    let saved = await editor.save();
    expect(saved.collision).toEqual(walls);
    expect(saved.collisionProps).toEqual({ 1: { z: 2 } });
    expect(saved.lapOverrides[0].collisionPatch).toEqual({ edit: { 0: [100, 100, 70, 40], 2: [[300, 100], [360, 100], [330, 180]] } });
    // A second change of the same wall, then back to the original by hand
    await editor.menu(110, 110, 'Resize');
    await editor.grabAndDrop([170, 140], [150, 130]);
    saved = await editor.save();
    expect(saved.collision).toEqual(walls);
    expect(Object.keys(saved.lapOverrides[0].collisionPatch.edit)).toEqual(['2']);
  });

  test('warns before saving if undoing in the base track deleted a changed wall', async ({ page, baseURL }) => {
    await open(page, baseURL!, 'race', zone(['walls'], { collisionPatch: { remove: [0], edit: { 2: [[300, 100], [360, 100], [330, 180]] } } }));
    const stored = await editor.stored();
    await editor.tool('walls');
    // Undoing right after opening a tool removes its last shape
    await editor.undo();
    let accept = false;
    page.removeAllListeners('dialog');
    page.on('dialog', (d) => { messages.push(d.message()); return accept ? d.accept() : d.dismiss(); });
    await page.locator('#save-buttons button').click();
    expect(messages).toEqual([expect.stringContaining('Zone 1')]);
    expect(await editor.stored()).toEqual(stored);
    accept = true;
    expect((await editor.save()).lapOverrides[0].collisionPatch).toEqual({ remove: [0] });
    // Not asked again
    await editor.save();
    expect(messages).toHaveLength(2);
  });

  for (const [language, count, list] of [
    ['en', 1, '"Zone 1"'],
    ['en', 3, '"Zone 1", "Zone 2" and "Zone 3"'],
    ['en', 4, '"Zone 1", "Zone 2" and 2 other overrides'],
    ['fr', 2, '"Zone 1" et "Zone 2"'],
    ['fr', 3, '"Zone 1", "Zone 2" et "Zone 3"'],
    ['fr', 5, '"Zone 1", "Zone 2" et 3 autres modificateurs'],
  ] as const) {
    test(`${language}: the warnings name the overrides that lose changes, out of ${count}`, async ({ page, baseURL }) => {
      const patch = { edit: { 0: [100, 100, 50, 60], 2: [[300, 100], [360, 100], [330, 180]] } };
      await open(page, baseURL!, 'race', ...Array.from({ length: count }, () => zone(['walls'], { collisionPatch: patch })));
      if (language === 'fr') {
        await page.context().addCookies([{ name: 'language', value: '0', url: baseURL! }]);
        await editor.reopen();
      }
      await editor.tool('walls');
      // Undoing right after opening a tool removes its last shape
      await editor.undo();
      await editor.save();
      await editor.menu(110, 110, language === 'fr' ? 'Supprimer' : 'Delete');
      expect(messages).toEqual(language === 'fr' ? [
        `Un élément modifié dans ${list} n'existe plus dans le circuit de base. Ces modifications ne seront pas sauvegardées. Continuer ?`,
        `Cet élément est modifié dans ${list}. Le supprimer annulera aussi ces modifications. Continuer ?`,
      ] : [
        `An element changed in ${list} is no longer in the base track. These changes will not be saved. Continue?`,
        `This element is changed in ${list}. Deleting it will also discard these changes. Continue?`,
      ]);
    });
  }

  test('an override that is reset starts again from nothing', async ({ page, baseURL }) => {
    await open(page, baseURL!, 'race', zone(['walls'], { collisionPatch: { remove: [0], add: [[400, 100, 20, 30]] } }));
    await select(page, 1);
    await editor.tool('walls');
    await page.locator('.mode-override-deactivate').click();
    await expect(page.locator('#partial-options')).toBeHidden();
    expect((await editor.save()).lapOverrides[0]).toEqual(zone([]));
    await page.locator('.mode-override-activate').click();
    await page.locator('#modeoverride-replace').check();
    await page.locator('#modeoverride-lap-list').selectOption('0');
    await page.locator('#modeoverride-submit').click();
    const saved = await editor.save();
    expect(saved.lapOverrides[0]).toEqual(zone(['walls'], { collision: walls, collisionProps: { 1: { z: 2 } } }));
    await page.locator('.mode-override-deactivate').click();
    await enable(page);
    expect((await editor.save()).lapOverrides[0]).toEqual(zone(['walls'], { collisionPatch: {} }));
  });

  test('custom off-road types', async ({ page, baseURL }) => {
    await page.route(/getOffroadProfile\.php/, (r) => {
      const id = Number(new URL(r.request().url()).searchParams.get('id'));
      return r.fulfill({ json: { id, name: 'Mud ' + id, profile: { strength: 0.3 } } });
    });
    editor = await CompleteEditor.create(page, 'race', baseURL!);
    const patch = { 'custom-7': { edit: { 0: [20, 220, 30, 20] } }, 'custom-9': { add: [[60, 220, 30, 20]] } };
    const seeded: any = payload('race', zone(['offroad'], { horspistesPatch: patch }));
    seeded.horspistes['custom-7'] = [[20, 200, 30, 20]];
    await editor.seed(seeded);
    await editor.open();
    expect((await editor.save()).lapOverrides[0].horspistesPatch).toEqual(patch);
    await editor.reopen();
    await select(page, 1);
    await editor.tool('offroad');
    await page.locator('#offroad-type').selectOption('4');
    expect(await statuses(page)).toEqual(['edited']);
    await editor.menu(30, 230, 'Delete');
    const saved = await editor.save();
    expect(saved.horspistes['custom-7']).toEqual([[20, 200, 30, 20]]);
    expect(saved.lapOverrides[0].horspistesPatch).toEqual({ ...patch, 'custom-7': { remove: [0] } });
  });

  const mud7 = [20, 200, 30, 20], mud9 = [60, 260, 30, 20], drawn = [300, 200, 20, 10];
  for (const mode of MODES) {
    test(`${mode}: an override that was just enabled has the custom off-road types of the base track`, async ({ page, baseURL }) => {
      const base = await openWithCustomOffroad(page, baseURL!, mode, { 'custom-7': [mud7], 'custom-9': [mud9] }, zone([]), zone([]));
      await select(page, 1);
      await editor.tool('offroad');
      await enable(page);
      // Without going through the first custom type
      await page.locator('#offroad-type').selectOption('5');
      await editor.clicks([300, 200], [320, 210]);
      await editor.undo();
      expect((await editor.save()).lapOverrides[0].horspistesPatch).toEqual({});
      await editor.clicks([300, 200], [320, 210]);
      const withDrawn = { ...base, 'custom-9': [mud9, drawn] };

      await select(page, 2);
      await page.locator('.mode-override-activate').click();
      await page.locator('#modeoverride-replace').check();
      await page.locator('#modeoverride-lap-list').selectOption('1');
      await submit(page);
      expect((await editor.save()).lapOverrides[1].horspistes).toEqual(withDrawn);

      expect((await copy(page, 1, 0)).horspistes).toEqual(withDrawn);
      await select(page, 1);
      await choose(page, 'replace');
      expect((await editor.save()).lapOverrides[0].horspistes).toEqual({ ...base, 'custom-9': [mud9, drawn, drawn] });
      expect(messages).toEqual([]);
    });
  }

  test('a custom off-road type added to the base track is also in the overrides', async ({ page, baseURL }) => {
    const base = await openWithCustomOffroad(page, baseURL!, 'race', {}, zone(['offroad'], { horspistesPatch: { herbe: { remove: [0] } } }));
    await editor.tool('offroad', 'rectangle');
    await page.evaluate((entry) => (window as any).useCustomOffroadProfile(entry), mud(7));
    await editor.clicks([300, 200], [320, 210]);
    await page.locator('#offroad-type').selectOption('0');
    await select(page, 1);
    await choose(page, 'replace');
    const saved = await editor.save();
    expect(saved.horspistes).toEqual({ ...base, 'custom-7': [drawn] });
    expect(saved.lapOverrides[0].horspistes).toEqual({ eau: base.eau, 'custom-7': [drawn] });
  });

  for (const [from, to, patch] of [
    ['0', '4', { herbe: { remove: [0] }, 'custom-7': { add: [[100, 200, 40, 20]] } }],
    ['4', '0', { herbe: { add: [mud7] }, 'custom-7': { remove: [0] } }],
  ] as const)
    test(`transfers off-road ${from === '4' ? 'from' : 'to'} a custom type in an override that was just enabled`, async ({ page, baseURL }) => {
      await openWithCustomOffroad(page, baseURL!, 'race', { 'custom-7': [mud7] }, zone([]));
      await select(page, 1);
      await editor.tool('offroad');
      await enable(page);
      await page.locator('#offroad-type').selectOption('-1');
      await page.locator('#transferFrom').selectOption(from);
      await page.locator('#transferTo').selectOption(to);
      await page.locator('#offroad-transfer button', { hasText: 'Submit' }).click();
      expect((await editor.save()).lapOverrides[0].horspistesPatch).toEqual(patch);
    });

  for (const mode of MODES) {
    test(`${mode}: rotating the image works in an override that was just enabled with two custom off-road types`, async ({ page, baseURL }) => {
      await openWithCustomOffroad(page, baseURL!, mode, { 'custom-7': [mud7], 'custom-9': [mud9] }, zone([]));
      await select(page, 1);
      await editor.tool('offroad');
      await enable(page);
      // Without going through the first custom type
      await page.locator('#offroad-type').selectOption('5');
      await editor.clicks([300, 200], [320, 210]);
      await page.evaluate(() => (window as any).rotateImg(2));
      const saved = await editor.save();
      // Saved sizes are 1 px less than the real ones
      const halfTurn = ([x, y, w, h]: number[]) => [IMAGE.w - x - (w + 1), IMAGE.h - y - (h + 1), w, h];
      expect(saved.horspistes).toMatchObject({ 'custom-7': [halfTurn(mud7)], 'custom-9': [halfTurn(mud9)] });
      expect(saved.lapOverrides[0].horspistesPatch).toEqual({ 'custom-9': { add: [halfTurn(drawn)] } });
    });
  }

  test('switches between partial changes and full replacement', async ({ page, baseURL }) => {
    await open(page, baseURL!, 'race', zone(['walls'], { collisionPatch: { remove: [0], edit: { 1: [200, 150, 40, 30] }, add: [[400, 100, 20, 30]], addProps: { 0: { z: 3 } } } }));
    await select(page, 1);
    await editor.tool('walls');
    await expect(page.locator('#partial-title')).toHaveText('Partial override');
    await page.locator('#partial-preview').check();
    await expect(page.locator('#editor .partial-removed')).toBeHidden();
    await expect(page.locator('#editor .partial-ghost')).toBeHidden();
    await page.locator('#partial-preview').uncheck();
    await expect(page.locator('#editor .partial-removed')).toBeVisible();

    await choose(page, 'replace');
    await expect(page.locator('#partial-title')).toHaveText('Full replacement');
    expect(await statuses(page)).toEqual([]);
    const { collision, collisionProps, ...rest } = (await editor.save()).lapOverrides[0];
    expect(collision).toEqual([[200, 150, 40, 30], walls[2], [400, 100, 20, 30]]);
    expect(collisionProps).toEqual({ 2: { z: 3 } });
    expect(rest).toEqual(zone(['walls']));

    expect(messages).toEqual([]);
    await choose(page, 'change');
    expect(messages).toEqual([expect.stringContaining('(3)')]);
    expect(await statuses(page)).toEqual(['base', 'base', 'base']);
    expect((await editor.save()).lapOverrides[0].collisionPatch).toEqual({});
  });

  for (const mode of MODES) {
    for (const tool of ['walls', 'offroad'] as const) {
      test(`${mode}: the pencil changes how the ${tool} override works and what it contains`, async ({ page, baseURL }) => {
        // The same content for both tools: the first list of off-road is the one of the walls
        const [a, b, added, other] = [[100, 100, 50, 30], [200, 100, 40, 30], [400, 100, 20, 30], [450, 200, 20, 20]];
        const patch = (p: object) => tool === 'walls' ? { collisionPatch: p } : { horspistesPatch: Object.keys(p).length ? { herbe: p } : {} };
        const full = (shapes: number[][]) => tool === 'walls' ? { collision: shapes } : { horspistes: shapes.length ? { herbe: shapes } : {} };
        const changes = { remove: [0], add: [added] };
        editor = await CompleteEditor.create(page, mode, baseURL!);
        await editor.seed({ ...payload(mode, zone([tool], patch(changes)), zone([tool], patch({ edit: { 1: other } })), zone([tool], full([other]))), collision: [a, b], collisionProps: undefined, horspistes: { herbe: [a, b] } });
        await editor.open();
        let accept = true;
        page.on('dialog', (d) => { messages.push(d.message()); return accept ? d.accept() : d.dismiss(); });
        const saved = async () => { const { main, meta, ...data } = (await editor.save()).lapOverrides[0]; return data; };
        await select(page, 1);
        await editor.tool(tool);

        // Nothing changed, or cancelled
        await editor.save();
        await edit(page);
        await expect(page.locator('#modeoverride-change')).toBeChecked();
        await expect(page.locator('#modeoverride-lap-list')).toHaveValue('current');
        const labels = await options(page);
        expect(labels.slice(0, 2)).toEqual(['Current state', 'No changes']);
        expect(labels).toHaveLength(3);
        await submit(page);
        await edit(page, 'replace', 'Nothing');
        await page.locator('#modeoverride-options button', { hasText: 'Back' }).click();
        await edit(page, 'change', 'No changes');
        await page.locator('#modeoverride-options .close').click();
        expect(await isModified(page)).toBe(false);
        expect(messages).toEqual([]);
        expect(await saved()).toEqual(patch(changes));

        // Refused: the dialog stays open, with the choice that was made
        accept = false;
        await edit(page, 'change', 'No changes');
        await page.locator('#modeoverride-submit').click();
        expect(messages.splice(0)).toEqual([expect.stringContaining('(2)')]);
        await expect(page.locator('#modeoverride-options')).toBeVisible();
        await expect(page.locator('#modeoverride-lap-list')).toHaveValue('');
        expect(await isModified(page)).toBe(false);
        await page.locator('#modeoverride-options .close').click();
        expect(await saved()).toEqual(patch(changes));
        accept = true;

        // Partial, from the changes of another override: a copy, that has a life of its own
        await choose(page, 'change', labels[2]);
        expect(messages.splice(0)).toHaveLength(1);
        await editor.menu(460, 210, 'Delete');
        const lapOverrides = (await editor.save()).lapOverrides;
        expect(lapOverrides[0]).toMatchObject(patch({ remove: [1] }));
        expect(lapOverrides[1]).toMatchObject(patch({ edit: { 1: other } }));

        // Full, from the current state: nothing is lost
        await choose(page, 'replace');
        expect(messages).toEqual([]);
        expect(await isModified(page)).toBe(true);
        expect(await saved()).toEqual(full([a]));
        await edit(page);
        await expect(page.locator('#modeoverride-replace')).toBeChecked();
        await expect(page.locator('#modeoverride-lap-list')).toHaveValue('current');
        expect((await options(page)).slice(0, 2)).toEqual(['Current state', 'Nothing']);
        await submit(page);
        expect(await isModified(page)).toBe(false);

        // Full, from the base track, nothing, then a partial override
        await edit(page, 'replace');
        await page.locator('#modeoverride-lap-list').selectOption('0');
        await submit(page);
        expect(messages.splice(0)).toEqual([expect.stringContaining('(1)')]);
        expect(await saved()).toEqual(full([a, b]));
        await choose(page, 'replace', 'Nothing');
        expect(messages.splice(0)).toEqual([expect.stringContaining('(2)')]);
        expect(await saved()).toEqual(full([]));
        await choose(page, 'replace', labels[2]);
        expect(messages).toEqual([]);
        expect(await saved()).toEqual(full([a, other]));

        // Back to partial: the current state can't be kept
        await edit(page, 'change');
        expect(await options(page)).toEqual(['No changes', labels[2]]);
        await submit(page);
        expect(messages.splice(0)).toEqual([expect.stringContaining('(2)')]);
        expect(await saved()).toEqual(patch({}));
        await choose(page, 'change', labels[2]);
        expect(messages).toEqual([]);
        const last = await editor.save();
        expect(last.lapOverrides[0]).toMatchObject(patch({ edit: { 1: other } }));
        await editor.reopen();
        await select(page, 1);
        await editor.tool(tool);
        expect(await statuses(page)).toEqual(['base', 'edited']);
        expect(await editor.save()).toEqual(last);
      });
    }
  }

  test('the source of a partial override is only asked if there is a choice', async ({ page, baseURL }) => {
    await open(page, baseURL!, 'race', zone(['walls'], { collisionPatch: {} }), zone([]), zone(['walls'], { collision: [] }));
    const list = page.locator('#modeoverride-lap-list');
    await select(page, 1);
    await editor.tool('walls', 'rectangle');
    await edit(page);
    await expect(list).toBeHidden();
    await submit(page);
    await editor.clicks([400, 100], [420, 130]);
    await edit(page);
    expect(await options(page)).toEqual(['Current state', 'No changes']);
    await page.locator('#modeoverride-options .close').click();

    // When enabling an override there is no current state, and nothing is copied by default
    await select(page, 2);
    await page.locator('.mode-override-activate').click();
    await expect(page.locator('#modeoverride-options h1')).toHaveText('Enable override for Walls', { useInnerText: true });
    await expect(list).toBeVisible();
    await expect(list).toHaveValue('');
    expect(await options(page)).toEqual(['No changes', expect.stringContaining('Zone 1')]);
    await page.locator('#modeoverride-replace').check();
    expect((await options(page))[0]).toBe('Nothing');
    await list.selectOption('0');
    await page.locator('#modeoverride-options .close').click();
    // The last source is proposed again, but not to an override that has content
    await page.locator('.mode-override-activate').click();
    await page.locator('#modeoverride-replace').check();
    await expect(list).toHaveValue('0');
    await page.locator('#modeoverride-change').check();
    await list.selectOption('1');
    await submit(page);
    expect((await editor.save()).lapOverrides[1].collisionPatch).toEqual({ add: [[400, 100, 20, 30]] });
    await edit(page, 'replace');
    await expect(list).toHaveValue('current');
    expect(messages).toEqual([]);
  });

  test('custom off-road types are kept when switching to a full replacement', async ({ page, baseURL }) => {
    await page.route(/getOffroadProfile\.php/, (r) => r.fulfill({ json: { id: 7, name: 'Mud', profile: { strength: 0.3 } } }));
    editor = await CompleteEditor.create(page, 'race', baseURL!);
    const seeded: any = payload('race', zone(['offroad'], { horspistesPatch: { 'custom-7': { add: [[60, 220, 30, 20]] } } }), zone([]));
    seeded.horspistes['custom-7'] = [[20, 200, 30, 20]];
    await editor.seed(seeded);
    await editor.open();
    await select(page, 1);
    await editor.tool('offroad');
    await choose(page, 'replace');
    const expected = { ...seeded.horspistes, 'custom-7': [[20, 200, 30, 20], [60, 220, 30, 20]] };
    expect((await editor.save()).lapOverrides[0].horspistes).toEqual(expected);
    page.on('dialog', (d) => { messages.push(d.message()); return d.accept(); });
    await choose(page, 'change');
    expect(messages).toEqual([expect.stringContaining('(4)')]);
    expect((await editor.save()).lapOverrides[0].horspistesPatch).toEqual({});
  });

  test('changes off-road by type, and transfers it', async ({ page, baseURL }) => {
    await open(page, baseURL!, 'race', zone(['offroad'], { horspistesPatch: { eau: { edit: { 0: [200, 220, 40, 20] } } } }));
    await select(page, 1);
    await editor.tool('offroad', 'rectangle');
    expect(await statuses(page)).toEqual(['base']);
    await editor.clicks([300, 200], [320, 210]);
    await page.locator('#offroad-type').selectOption('1');
    expect(await statuses(page)).toEqual(['edited']);
    let saved = (await editor.save()).lapOverrides[0];
    expect(saved).toEqual(zone(['offroad'], { horspistesPatch: { herbe: { add: [[300, 200, 20, 10]] }, eau: { edit: { 0: [200, 220, 40, 20] } } } }));

    await page.locator('#offroad-type').selectOption('-1');
    await page.locator('#transferFrom').selectOption('0');
    await page.locator('#transferTo').selectOption('2');
    await page.locator('#offroad-transfer button', { hasText: 'Submit' }).click();
    saved = (await editor.save()).lapOverrides[0];
    expect(saved.horspistesPatch).toEqual({
      herbe: { remove: [0] }, eau: { edit: { 0: [200, 220, 40, 20] } }, glace: { add: [[100, 200, 40, 20], [300, 200, 20, 10]] },
    });
  });

  test('an override can be copied to another one, or to the base track', async ({ page, baseURL }) => {
    const patch = { remove: [0], add: [[400, 100, 20, 30]] };
    await open(page, baseURL!, 'race', zone(['walls'], { collisionPatch: patch }), { main: {}, meta: { zone: [[40, 140, 30, 30]], modes: [] } });
    expect((await copy(page, 1, 2)).lapOverrides.map((o: any) => o.collisionPatch)).toEqual([patch, patch]);
    const saved = await copy(page, 1, 0);
    expect(messages).toEqual([expect.stringContaining('"Zone 1" and "Zone 2"')]);
    expect(saved.collision).toEqual([walls[1], walls[2], [400, 100, 20, 30]]);
    expect(saved.lapOverrides.map((o: any) => o.collisionPatch)).toEqual([{ add: patch.add }, { add: patch.add }]);
  });

  for (const [name, transform] of [...[1, 2, 3, 4, 5].map((i) => ['rotation ' + i, `rotateImg(${i})`]), ['resize', 'resizeImg(2, 0.5)']])
    test(`image ${name}: a change moves like the wall of the base track would`, async ({ page, baseURL }) => {
      // The override moves wall 0 to where wall 1 is, adds a copy of wall 2, and removes wall 1
      await open(page, baseURL!, 'race', zone(['walls', 'offroad'], {
        collisionPatch: { remove: [1], edit: { 0: walls[1] }, add: [walls[2]] },
        horspistesPatch: { herbe: { remove: [0], add: [[200, 200, 40, 20]] }, eau: { edit: { 0: [100, 200, 40, 20] } } },
      }));
      await page.evaluate(transform as string);
      const { collision, horspistes, lapOverrides: [o] } = await editor.save();
      expect(collision).not.toEqual(walls);
      expect(o.collisionPatch).toEqual({ remove: [1], edit: { 0: collision[1] }, add: [collision[2]] });
      expect(o.horspistesPatch).toEqual({ herbe: { remove: [0], add: horspistes.eau }, eau: { edit: { 0: horspistes.herbe[0] } } });
    });

  test('rotating the image also rotates the changes', async ({ page, baseURL }) => {
    await open(page, baseURL!, 'race', zone(['walls'], { collisionPatch: { remove: [0], edit: { 1: [200, 150, 40, 30] }, add: [walls[1]] } }));
    await page.evaluate(() => (window as any).rotateImg(1));
    const saved = await editor.save();
    const { remove, edit, add } = saved.lapOverrides[0].collisionPatch;
    expect(remove).toEqual([0]);
    expect(add).toEqual([saved.collision[1]]);
    expect(edit[1]).toEqual([saved.collision[1][0] - 50, ...saved.collision[1].slice(1)]);
  });

  test('rotating an image changes all the overrides that show it, and no other', async ({ page, baseURL }) => {
    const lap = (lap: number, data: object) => ({ main: {}, ...data, meta: { lap, modes: ['walls'] } });
    const full = { collision: [walls[0]] }, partial = { collisionPatch: { add: [walls[0]] } };
    await open(page, baseURL!, 'race', lap(1, full), lap(2, full), lap(3, full), lap(4, full), lap(5, partial), zone(['walls'], full), zone(['walls'], partial), zone(['walls'], full));
    // Laps 1 and 3 have their own image. Lap 4 and the first zone take the one of lap 1, that lap 2
    // keeps and that lap 5 gets from lap 4. The other zones have the one of the base track
    const sources: [number, number | null][] = [[1, null], [3, null], [4, 1], [6, 1], [8, 0]];
    for (const [i, from] of sources) {
      await select(page, i);
      await page.evaluate(([i, from]) => {
        const w = window as any;
        if (from === null) w.handleImageUpdate(w.lapOverrides[0].imgData.src + '#' + i, { url: 'image' + i, local: 0 });
        else w.handleImageFromOverride(from);
      }, [i, from]);
    }
    const rotated = async (i: number) => {
      await select(page, i);
      return page.evaluate(() => {
        const w = window as any;
        const x = () => { w.storeCurrentLapOverride(); return w.lapOverrides.map((o: any) => o.modesData.walls.data[0].x); };
        const before = x();
        w.rotateImg(4);
        const after = x();
        w.rotateImg(4);
        return before.flatMap((x: number, i: number) => x === after[i] ? [] : [i]);
      });
    };
    expect(await rotated(1)).toEqual([1, 2, 4, 5, 6]);
    expect(await rotated(3)).toEqual([3]);
    expect(await rotated(0)).toEqual([0, 7, 8]);
  });

  test('time overrides that are reordered keep their changes', async ({ page, baseURL }) => {
    const time = (seconds: number, collisionPatch: object) => ({ main: {}, collisionPatch, meta: { time: seconds * 1000, modes: ['walls'] } });
    const early = time(2, { edit: { 1: [200, 150, 40, 30] }, add: [[400, 100, 20, 30]], addProps: { 0: { z: 3 } } });
    const late = time(5, { remove: [0], edit: { 1: [250, 150, 40, 30] } });
    await open(page, baseURL!, 'race', early, late);
    await editor.tool('options');
    await page.locator('#lapoverride-opener button').click();
    await page.locator('#lapoverride-btn-reorder').click();
    const items = page.locator('#lapoverride-reorder-list li');
    await items.nth(1).dragTo(items.nth(0));
    await page.locator('button[onclick="applyLapOverrideReorder()"]').click();
    expect((await editor.save()).lapOverrides).toEqual([late, early]);

    await editor.reopen();
    await select(page, 1);
    await editor.tool('walls');
    expect((await statuses(page)).sort()).toEqual(['base', 'edited', 'removed']);
    expect((await editor.save()).lapOverrides).toEqual([late, early]);
    expect(messages).toEqual([]);
  });

  test('warns when a previous lap replaces everything', async ({ page, baseURL }) => {
    const lap = (lap: number, data: object) => ({ main: {}, ...data, meta: { lap, modes: ['walls'] } });
    await open(page, baseURL!, 'race', lap(1, { collisionPatch: {} }), lap(2, { collision: [] }), lap(3, { collisionPatch: {} }));
    await editor.tool('walls');
    await select(page, 1);
    await expect(page.locator('#partial-hidden-base')).toBeHidden();
    await select(page, 3);
    await expect(page.locator('#partial-hidden-base')).toBeVisible();
  });

  test('an editor opened before partial overrides existed cannot erase them', async ({ page, baseURL }) => {
    for (const mode of MODES) {
      await open(page, baseURL!, mode, zone(['walls'], { collisionPatch: { remove: [0] } }));
      const stored = await editor.stored();
      const url = mode === 'race' ? '/api/saveMap.php' : '/api/saveCourse.php';
      const data = { id: editor.id, payload: payload(mode), imgOverrides: {}, force: 1 };
      expect(await (await page.request.post(url, { data })).text()).toBe('2');
      expect(await editor.stored()).toEqual(stored);
      expect(await (await page.request.post(url, { data: { ...data, partialOverrides: 1 } })).text()).toMatch(/^1:/);
    }
  });
});

test.describe('in the game', () => {
  test.describe.configure({ timeout: 60_000 });
  const place = { a: [55, 55], b: [55, 155], end: [55, 255] } as const;
  const goTo = (page: Page, p: keyof typeof place) => page.evaluate(([x, y]) => (window as any).mkDev.teleport(x, y), place[p]);
  const route = [[460, 60], [540, 60], [540, 340], [460, 340]];
  const state = (page: Page) => page.evaluate(() => (window as any).mkDevEval(`(function() {
    var oKart = oPlayers[0], lMap = getCurrentLMap(getCurrentLapId(oKart));
    var offroad = {};
    for (var type in lMap.horspistes) offroad[type] = lMap.horspistes[type].rectangle;
    return JSON.parse(JSON.stringify({ walls: lMap.collision, heights: lMap.collisionProps, offroad: offroad }));
  })()`));

  async function start(page: Page, baseURL: string, mode: Mode, ...lapOverrides: object[]) {
    const { main, aipoints, ...rest } = payload(mode, ...lapOverrides);
    const editor = await CompleteEditor.create(page, mode, baseURL);
    await editor.seed({
      ...rest, decor: {}, decorparams: undefined, sauts: [], accelerateurs: [], cannons: [], teleports: [], flows: [], spinners: [], elevators: [], rails: [], trous: [[], [], [], []],
      main: mode === 'race' ? main : { ...main, startposition: main.startposition.map((_: any, i: number) => [470 + 10 * i, 200, 2]) },
      aipoints: mode === 'race' ? [route] : [...route.map(([x, y]) => [0, x, y]), ...aipoints.slice(4)],
    });
    await editor.play();
    return editor;
  }

  for (const mode of MODES) {
    test(`${mode}: overrides add up while they are active`, async ({ page, baseURL }) => {
      const grown = mode === 'race' ? 1 : 0;
      const grow = ([x, y, w, h]: number[], by = 1) => [x, y, w + by, h + by];
      const grass = grow([100, 200, 40, 20], grown), water = grow([200, 200, 40, 20], grown);
      const a = zone(['walls', 'offroad'], {
        collisionPatch: { remove: [0], edit: { 1: [200, 150, 40, 30] }, editProps: { 1: { z: 3 } }, add: [[400, 100, 20, 30]] },
        horspistesPatch: { herbe: { remove: [0] }, eau: { add: [[5, 5, 5, 5]] } },
      });
      Object.assign(a.meta, { endZone: [[40, 240, 30, 30]] });
      const b = { main: {}, collisionPatch: { edit: { 0: [100, 120, 50, 30] } }, meta: { zone: [[40, 140, 30, 30]], modes: ['walls'] } };
      const editor = await start(page, baseURL!, mode, a, b);
      const initial = await state(page);
      expect(initial).toEqual({
        walls: { rectangle: [[100, 100, 51, 31], [200, 100, 41, 31]], polygon: [walls[2]] },
        heights: { rectangle: { 1: { z: 2 } }, polygon: {} }, offroad: { herbe: [grass], eau: [water] },
      });
      await goTo(page, 'a');
      const changed = {
        walls: { rectangle: [[200, 150, 41, 31], [400, 100, 21, 31]], polygon: [walls[2]] },
        heights: { rectangle: { 0: { z: 3 } }, polygon: {} }, offroad: { eau: [water, grow([5, 5, 5, 5], grown)] },
      };
      await expect.poll(() => state(page)).toEqual(changed);
      // The second override of the list wins on the wall that the first one removes
      await goTo(page, 'b');
      await expect.poll(() => state(page)).toEqual({
        ...changed, walls: { rectangle: [[100, 120, 51, 31], [200, 150, 41, 31], [400, 100, 21, 31]], polygon: [walls[2]] },
        heights: { rectangle: { 1: { z: 3 } }, polygon: {} },
      });
      await goTo(page, 'end');
      await expect.poll(() => state(page)).toEqual({ ...initial, walls: { rectangle: [[100, 120, 51, 31], [200, 100, 41, 31]], polygon: [walls[2]] } });
      expect(editor.errors).toEqual([]);
    });
  }

  test('laps add up too, and a full replacement hides the base track', async ({ page, baseURL }) => {
    const lap = (lap: number, data: object) => ({ main: {}, ...data, meta: { lap, modes: ['walls'] } });
    const editor = await start(page, baseURL!, 'race',
      lap(1, { collisionPatch: { remove: [0], add: [[1, 1, 9, 9]] } }), lap(2, { collisionPatch: { edit: { 1: [2, 2, 9, 9] } } }),
      lap(3, { collision: [[3, 3, 9, 9]] }), lap(4, { collisionPatch: { remove: [1], add: [[4, 4, 9, 9]] } }));
    const rectangles = await page.evaluate(() => (window as any).mkDevEval('lMaps.map(function(l) { return l.collision.rectangle.map(function(r) { return r.join(); }); })'));
    expect(rectangles).toEqual([
      ['100,100,51,31', '200,100,41,31'], ['200,100,41,31', '1,1,10,10'], ['2,2,10,10', '1,1,10,10'],
      ['3,3,10,10'], ['3,3,10,10', '4,4,10,10'],
    ]);
    expect(editor.errors).toEqual([]);
  });

  test('a condition only adds to a lap that replaces everything, and a challenge can add walls on top', async ({ page, baseURL }) => {
    const full = { main: {}, collision: [[3, 3, 9, 9]], collisionProps: { 0: { z: 2 } }, meta: { lap: 0, modes: ['walls'] } };
    const editor = await start(page, baseURL!, 'race', full,
      zone(['walls'], { collisionPatch: { remove: [0], edit: { 1: [2, 2, 9, 9] }, add: [[4, 4, 9, 9]], addProps: { 0: { z: 3 } } } }));
    expect((await state(page)).walls.rectangle).toEqual([[3, 3, 10, 10]]);
    await goTo(page, 'a');
    await expect.poll(async () => { const { walls, heights } = await state(page); return [walls.rectangle, heights.rectangle]; })
      .toEqual([[[3, 3, 10, 10], [4, 4, 10, 10]], { 0: { z: 2 }, 1: { z: 3 } }]);

    // The rule runs before the shapes are sorted, on the lists that applyShapePatches() returns
    const extra = await page.evaluate(() => (window as any).mkDevEval(`(function() {
      var base = {collision: ['a','b'], collisionProps: {1: {z: 2}}}, lMap = {}, saved = foreachLMap;
      var layers = [{collisionPatch: {remove: [0]}}];
      applyShapePatches(lMap, base, layers);
      foreachLMap = function(f) { f(lMap); };
      challengeRules.extra_walls.preinitSelected({value: [[7,7,1,1]], height: 5}, {});
      foreachLMap = saved;
      return [lMap.collision, lMap.collisionProps, base];
    })()`));
    expect(extra).toEqual([['b', [7, 7, 1, 1]], { 0: { z: 2 }, 1: { z: 5 } }, { collision: ['a', 'b'], collisionProps: { 1: { z: 2 } } }]);
    expect(editor.errors).toEqual([]);
  });

  test('custom off-road types keep their settings', async ({ page, baseURL }) => {
    await page.route(/getOffroadProfile\.php/, (r) => r.fulfill({ json: { id: 9, name: 'Mud', profile: { strength: 0.3 } } }));
    const editor = await start(page, baseURL!, 'race', zone(['offroad'], { horspistesPatch: { 'custom-9': { add: [[60, 220, 30, 20]] } } }));
    await goTo(page, 'a');
    await expect.poll(async () => (await state(page)).offroad['custom-9']).toEqual([[60, 220, 31, 21]]);
    await expect.poll(() => page.evaluate(() => (window as any).mkDevEval(
      'JSON.stringify(getCurrentLMap(getCurrentLapId(oPlayers[0])).customOffroadProfiles["custom-9"])'))).toContain('0.3');
    expect(editor.errors).toEqual([]);
  });

  test('a removed wall lets the player through', async ({ page, baseURL }) => {
    const editor = await start(page, baseURL!, 'race', zone(['walls'], { collisionPatch: { remove: [0] } }));
    const canMove = () => page.evaluate(() => (window as any).mkDevEval(
      '(function() { collisionLap = getCurrentLapId(oPlayers[0]); return !!canMoveTo(90,115,0, 20,0, 0); })()'));
    expect(await canMove()).toBe(false);
    await goTo(page, 'a');
    await expect.poll(canMove).toBe(true);
    expect(editor.errors).toEqual([]);
  });
});
