import { Page, Locator, expect, request as apiRequest } from '@playwright/test';
import { inflateSync } from 'zlib';
import { sql, holdLock } from './db';

// Helpers for the complete-mode editors: draw.php (race, `circuits`) and course.php
// (battle, `arenes`). Tracks are created through the real upload form endpoint and edited
// with real mouse and keyboard input; only assertions read the page's globals.

export type Mode = 'race' | 'battle';

const MODES = {
  race: { table: 'circuits', upload: '/uploadCircuit.php', editor: '/draw.php', save: '/api/saveMap.php', play: '/map.php', suppr: '/api/suppr.php', file: 'map' },
  battle: { table: 'arenes', upload: '/uploadCircuit.php?battle', editor: '/course.php', save: '/api/saveCourse.php', play: '/battle.php', suppr: '/api/clear.php', file: 'course' },
};

export const IMAGE = { w: 600, h: 400 };
const AUTHOR = 'e2e-complete-editor';
const ADMIN = { pseudo: 'wargor', code: 'aaaa' };

// Called by tests/global-cleanup.ts. Goes through the site's own delete endpoints, which
// also remove the payload row and the uploaded image.
export async function cleanupCompleteTracks(baseURL: string) {
  // As the owner first, which this machine's address identifies: a deletion by a moderator is
  // logged with a snapshot of the track. The moderator takes what another address created.
  for (const asModerator of [false, true]) {
    if (!(await leftTracks()).length) return;
    const ctx = await apiRequest.newContext({ baseURL });
    try {
      if (asModerator) await ctx.post('/api/testcode.php', { form: ADMIN });
      const token = (await (await ctx.get('/draw.php')).text()).match(/var csrf = "(\w+)"/)?.[1];
      if (!token) throw new Error('cleanup could not get a csrf token from draw.php');
      for (const { suppr, id } of await leftTracks())
        await ctx.get(suppr, { params: { i: String(id), token } });
    } finally {
      await ctx.dispose();
    }
  }
  const left = await leftTracks();
  if (left.length) throw new Error('cleanup left ' + left.length + ' complete-mode tracks');
}

async function leftTracks(): Promise<{ suppr: string; id: number }[]> {
  const tracks = [];
  for (const { table, suppr } of Object.values(MODES)) {
    for (const { id } of await sql('SELECT id FROM `' + table + '` WHERE auteur LIKE "e2e-%"'))
      tracks.push({ suppr, id });
  }
  return tracks;
}

// Fails on what the editor would otherwise hide: restoreData() catches the errors of each tool
// and only logs their stack, leaving a partially loaded track that looks fine.
export function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => {
    if (/^\w*Error\b.*\n\s+at /.test(m.text())) errors.push(m.text());
  });
  return errors;
}

export class CompleteEditor {
  readonly errors: string[];

  private constructor(readonly page: Page, readonly mode: Mode, readonly id: number) {
    this.errors = watchErrors(page);
  }

  static async create(page: Page, mode: Mode, baseURL: string): Promise<CompleteEditor> {
    await page.context().addCookies([{ name: 'language', value: '1', url: baseURL }]);
    const url = await page.evaluate(({ w, h }) => {
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#999';
      ctx.fillRect(0, 0, w, h);
      return canvas.toDataURL('image/png');
    }, IMAGE);
    // One upload at a time: every test has the same owner, and uploadCircuit.php chokes on the
    // half-created track of a concurrent upload when it adds up the owner's files
    const release = await holdLock('e2e_complete_editor_upload', 30);
    const res = await page.request.post(MODES[mode].upload, {
      multipart: { import: '1', image: { name: 'track.png', mimeType: 'image/png', buffer: Buffer.from(url.split(',')[1], 'base64') } },
    }).finally(release);
    const id = Number(new URL(res.url()).searchParams.get('i'));
    expect(id, 'the upload should redirect to the editor of the new track, got ' + res.url()).toBeGreaterThan(0);
    // Not published: the tag only puts the track in the scope of the cleanup
    await sql('UPDATE `' + MODES[mode].table + '` SET auteur=? WHERE id=?', [AUTHOR, id]);
    return new CompleteEditor(page, mode, id);
  }

  // Stores a payload as an older version of the editor would have left it
  async seed(payload: object) {
    const res = await this.page.request.post(MODES[this.mode].save, { data: { id: this.id, payload, imgOverrides: {} } });
    expect(await res.text()).toMatch(/^1:/);
  }

  async open() {
    await this.page.goto(MODES[this.mode].editor + '?i=' + this.id);
    await this.ready();
  }

  async reopen() {
    await this.page.reload();
    await this.ready();
  }

  private async ready() {
    // Until the image is loaded every click is out of bounds, and silently ignored
    await this.page.waitForFunction((w) => (window as any).imgSize.w === w, IMAGE.w);
  }

  // Opens the page that plays the track, and starts a time trial or a battle
  async play() {
    await this.page.addInitScript(() => { (window as any).mkDevTimeScale = 0.1; });
    await this.page.goto(MODES[this.mode].play + '?i=' + this.id);
    await this.page.locator('#mariokartcontainer input[type=button]').first().waitFor();
    await this.page.evaluate((mode) => (window as any).mkDev.startRace({ mode }), this.mode === 'race' ? 'CM' : 'BB');
    await this.page.waitForFunction(() => (window as any).mkDevEvents.some((e: any) => e.type === 'raceStart'));
  }

  // Presses the Save button and returns the payload it sent
  async save(): Promise<any> {
    const request = this.page.waitForRequest((r) => r.url().includes(MODES[this.mode].save));
    await this.page.locator('#save-buttons button').click();
    const body = (await request).postDataJSON();
    await expect(this.page.locator('.save-success')).toBeVisible();
    await this.page.locator('.save-success button', { hasText: /^Ok$/ }).click();
    expect(body.id).toBe(this.id);
    return body.payload;
  }

  // What the server stored. Not read from the page: loading a track alters its circuitData
  async stored(): Promise<any> {
    const [{ data }] = await sql('SELECT data FROM `' + MODES[this.mode].table + '_data` WHERE id=?', [this.id]);
    const { version, ...payload } = JSON.parse(inflateSync(data).toString());
    expect(version).toMatch(/^[0-9a-f]{16}$/);
    return payload;
  }

  async tool(name: string, shape?: string) {
    await this.page.locator('#mode').selectOption(name);
    if (shape) await this.page.locator(`#${name}-shape button[value=${shape}]`).click();
  }

  data(tool: string): Promise<any> {
    return this.page.evaluate((tool) => JSON.parse(JSON.stringify((window as any).editorTools[tool].data)), tool);
  }

  // The drawn shapes, without the cursor and the nodes. The editor gives the shapes no id.
  shapes(selector: string): Locator {
    return this.page.locator(`#editor > ${selector}:not(.noclick):not(.transparent)`);
  }

  async attributes(shape: Locator, ...names: string[]): Promise<(string | null)[]> {
    return shape.evaluate((e, names) => names.map((n) => e.getAttribute(n)), names);
  }

  // Track coordinates to page coordinates
  private async at(x: number, y: number): Promise<[number, number]> {
    return this.page.evaluate(([x, y]) => {
      const w = window as any;
      return [w.offsetX + x * w.zoomLevel - window.scrollX, w.offsetY + y * w.zoomLevel - window.scrollY] as [number, number];
    }, [x, y]);
  }

  async move(x: number, y: number) {
    await this.page.mouse.move(...(await this.at(x, y)));
  }

  async click(x: number, y: number) {
    await this.page.mouse.click(...(await this.at(x, y)));
  }

  async clicks(...points: [number, number][]) {
    for (const [x, y] of points) await this.click(x, y);
  }

  async menu(x: number, y: number, item: string) {
    await this.page.mouse.click(...(await this.at(x, y)), { button: 'right' });
    await this.page.locator('#contextmenu').getByText(item, { exact: true }).click();
  }

  // "Move", "Resize" and "Edit" are not drags: a first click grabs the shape or its handle, it
  // then follows the pointer, and releasing a second click drops it.
  async grabAndDrop(from: [number, number], to: [number, number]) {
    await this.click(...from);
    await this.drop(...to);
  }

  async drop(x: number, y: number) {
    await this.click(x, y);
    await expect(this.page.locator('.editor-mask')).toHaveCount(0);
  }

  // Pasting leaves the new shape attached to the pointer, which is still on the menu item
  async paste(x: number, y: number, offset: [number, number] = [0, 0]) {
    await this.page.mouse.click(...(await this.at(x, y)), { button: 'right' });
    const item = this.page.locator('#contextmenu').getByText('Paste', { exact: true });
    const box = (await item.boundingBox())!;
    const from = [Math.round(box.x + box.width / 2), Math.round(box.y + box.height / 2)];
    await this.page.mouse.click(from[0], from[1]);
    await expect(this.page.locator('.editor-mask:not(#contextmenu)')).toHaveCount(1);
    await this.page.mouse.click(from[0] + offset[0], from[1] + offset[1]);
    await expect(this.page.locator('.editor-mask')).toHaveCount(0);
  }

  async undo() {
    await this.page.keyboard.press('Control+z');
  }

  async redo() {
    await this.page.keyboard.press('Control+y');
  }
}
