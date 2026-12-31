import { test, expect, Page } from '@playwright/test';
import {
  Actions, Race, activate, allAssets, allDecors, breakItem, customDecor, customFire, decorOf, decorParams, openRace, playDecor,
} from './helpers/decor';

// What the decor of a race looks like after some hundreds of frames, recorded in decor-frames.spec.ts-snapshots.
// Online, each player computes it on their own: when one of these records changes, players who
// still have the previous version of the game see other positions than the others. If the change is
// intended, update them with: npm test -- decor-frames --update-snapshots

const FRAMES = 400;

// Items broken on the way, which moves the next ones of their type to another index
const breakBase: Actions = { 60: breakItem(0, 'taupe', 0) + breakItem(0, 'box', 0), 120: breakItem(0, 'goomba', 0) + breakItem(0, 'pokey', 0) };

const base = () => ({ decor: allDecors(), decorparams: decorParams(), ...allAssets() });
// Everything but the types with a state shared by all their items, see decor-overrides.spec.ts
const OTHER_TYPES = ['tuyau', 'taupe', 'plante', 'thwomp', 'crabe', 'goomba', 'firesnake', 'fireplant', 'firebar', 'fire3star', 'firering', 'movingtree', 'pokey', 'box', 'snowball', 'cannonball', 'truck', 'movingthwomp', 'chomp', 'pendulum', 'fullcustom'];
const other = (x: number, count = 3) => ({
  decor: decorOf(OTHER_TYPES, [x, 90], count),
  decorparams: { cannonball: [{ dir: 2 }], truck: [{ traject: 0, speed: 2 }], extra: { truck: { path: [[[60, 300], [300, 300], [200, 60]]] } } },
});
const zone = [[5000, 5000, 1, 1]];
const cpuRoutes = (x: number) => ({ aipoints: [[[x, 100], [400, 100], [400, 300], [x, 300]]], airoutesmeta: { cpu: 1 } });
const complete = { type: 'finish_circuit' };

const RACES: Record<string, { race: Race, actions?: Actions, cpu?: boolean }> = {
  'race': { race: { map: base() }, actions: breakBase },
  'race watched after its end': { race: { map: base() }, actions: breakBase, cpu: true },
  'mirror': { race: { map: base(), mirror: true } },
  'two players': { race: { map: base(), player2: 'luigi' }, actions: breakBase },
  'time trial': { race: { map: base(), mode: 'CM' } },
  'battle': { race: { map: { ...base(), decorparams: { ...decorParams() } }, mode: 'BB' }, actions: breakBase },
  'default directions and routes': {
    // A cannonball that falls is removed, which moves the next ones to another index
    race: { map: { decor: { ...allDecors(), cannonball: [[60, 60], [300, 200], [200, 260], [120, 400]] }, trous: [[[[0, 0, 512, 60], [256, 256]]], [], [], []], ...cpuRoutes(100) } },
  },
  'custom decors': {
    race: {
      map: {
        decor: { 'custom-1': [[100, 100], [200, 100]], fireplant: [[300, 100]], 'custom-2': [[100, 200]], fire3star: [[200, 200]], 'custom-3': [[300, 200], [320, 200]], goomba: [[400, 200]], 'custom-4': [[100, 300]], 'custom-6': [[200, 350], [220, 350]], billball: [[400, 400]] },
        decorparams: { extra: {
          'custom-1': { custom: { id: 1, type: 'fireplant' } }, 'custom-2': { custom: { id: 2, type: 'fire3star' } },
          'custom-3': { custom: { id: 3, type: 'goomba' } }, 'custom-4': { custom: { id: 4, type: 'cannonball' } },
          'custom-6': { custom: { id: 6, type: 'billball' } }, 'custom-5': { custom: { id: 5, type: 'assets/oil1' } },
        } },
        oils: [['custom-5', [150, 150, 7, 7, 0.5, 0.5], [0.5, 0.5, 0]]],
      },
      customDecors: {
        1: customFire(1, 'fireball'), 2: customFire(2, 'fireballs'), 3: customDecor(3, { options: { hitbox: 1, spin: 0, breaking: 1, items: ['bobomb'] } }),
        4: customDecor(4), 5: customDecor(5), 6: customDecor(6, { options: { hitboxW: 30 } }),
      },
    },
    actions: { 50: `handleDecorExplosions({ type: 'bobomb' }, (x, y) => x < 350);` },
  },
  'lap overrides': {
    race: { map: { ...base(), tours: 5, lapOverrides: [
      { lap: 1, ...other(75), ...allAssets(20) },
      { lap: 2, horspistes: { herbe: [[0, 0, 10, 10]] } },
      // Without decorparams nor assets, as the server prints them
      { lap: 3, decor: decorOf(['taupe', 'truck', 'cannonball', 'fireplant'], [90, 70]), decorparams: undefined, ...cpuRoutes(200) },
    ] } },
    actions: { ...breakBase, 80: breakItem(1, 'taupe', 1), 90: breakItem(3, 'taupe', 0) },
  },
  'zone and time overrides': {
    race: { map: { ...base(), tours: 5, lapOverrides: [
      { lap: 1, decor: decorOf(['taupe', 'goomba'], [80, 80]), decorparams: undefined },
      { zone, ...other(75), ...allAssets(20) },
      { zone, decor: decorOf(['taupe', 'thwomp'], [90, 70]), decorparams: undefined },
      { time: 600000, collision: [[0, 0, 10, 10]] },
    ] } },
    // Combinations created during the race, before and after items are broken
    actions: { ...breakBase, 40: activate(1, [0, 2]), 80: breakItem(2, 'taupe', 1), 100: activate(2, [0, 1]) + activate(2, [2]), 130: activate(1, [2]) + activate(2, [0]) },
  },
  'battle overrides': {
    race: { mode: 'BB', map: { ...base(), lapOverrides: [{ zone, ...other(75), ...allAssets(20) }, { time: 600000, collision: [[0, 0, 10, 10]] }] } },
    actions: { 40: activate(1, [0, 1]) },
  },
  'challenge override': {
    race: {
      map: { ...base(), lapOverrides: [{ lap: 1, collision: [[0, 0, 10, 10]] }, { challenge: 7, ...other(75), ...allAssets(20) }, { challenge: 8, decor: {} }] },
      challenge: { id: 7, name: '', data: { goal: complete, constraints: [] } },
    },
    actions: { ...breakBase, 40: activate(2, [0]) },
  },
};
for (const clear_other of [undefined, 1]) {
  RACES[clear_other ? 'challenge with other decors' : 'challenge with extra decors'] = {
    race: {
      map: { ...base(), tours: 5, lapOverrides: [
        { lap: 1, decor: decorOf(['taupe', 'truck'], [90, 70]), decorparams: undefined }, { lap: 2, collision: [[0, 0, 10, 10]] }, { time: 600000, collision: [] },
      ] },
      challenge: { id: 7, name: '', data: { goal: complete, constraints: [{
        type: 'extra_decors', clear_other,
        value: [
          { src: 'taupe', pos: [250, 60] }, { src: 'taupe', pos: [250, 90] }, { src: 'custom-3', pos: [250, 120] }, { src: 'fireplant', pos: [250, 150] },
          { src: 'assets/oil1', pos: [250, 180] }, { src: 'assets/flipper', pos: [250, 210] }, { src: 'custom-5', pos: [250, 240] },
        ],
        custom_decors: { 'custom-3': { id: 3, type: 'goomba' }, 'custom-5': { id: 5, type: 'assets/bumper' } },
      }] } },
      customDecors: { 3: customDecor(3), 5: customDecor(5) },
    },
    actions: { 40: activate(3, [0]) },
  };
}

function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  return errors;
}

for (const [name, { race, actions, cpu }] of Object.entries(RACES)) {
  test(`decor of each frame: ${name}`, async ({ page }, testInfo) => {
    // The same record on every system
    testInfo.snapshotSuffix = '';
    const errors = watchErrors(page);
    await openRace(page, race);
    const played = await playDecor(page, FRAMES, actions, cpu);
    expect(JSON.stringify(played, null, '\t') + '\n').toMatchSnapshot(name.replaceAll(' ', '-') + '.json');
    expect(errors).toEqual([]);
  });
}
