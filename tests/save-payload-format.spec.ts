import { test, expect } from '@playwright/test';
import { CompleteEditor, Mode } from './helpers/complete-editor';

// A payload that the editor could not have made leaves a track that no longer opens or plays

const ENDPOINTS: Record<Mode, string> = { race: '/api/saveMap.php', battle: '/api/saveCourse.php' };
const main = { theme: 'light' };
const meta = { time: 1000, modes: [] };

const REFUSED: Record<string, unknown> = {
  // What the game reads (php/includes/mk/map.php), instead of what the editor saves
  'the track object of the game': { map: 1, startposition: [105, 94], collision: [], lapOverrides: [{ time: 1000, collision: [] }] },
  'no main': {},
  'an override without meta': { main, lapOverrides: [{ main, meta }, { main }] },
  'an override without main': { main, lapOverrides: [{ meta }] },
  'overrides that are not a list': { main, lapOverrides: { 1: { main, meta } } },
  'a payload that is not an object': 'track',
};

for (const mode of ['race', 'battle'] as Mode[]) {
  test(`saving a ${mode} track refuses what the editor cannot open`, async ({ page, baseURL }) => {
    const editor = await CompleteEditor.create(page, mode, baseURL!);
    const track = { main, lapOverrides: [{ main, meta }] };
    await editor.seed(track);
    for (const [name, payload] of Object.entries(REFUSED)) {
      const res = await page.request.post(ENDPOINTS[mode], { data: { id: editor.id, payload, imgOverrides: {} } });
      expect(res.status(), name).toBe(400);
      expect(await editor.stored(), name).toEqual(track);
    }
  });
}
