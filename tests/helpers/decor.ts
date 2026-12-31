import { Page } from '@playwright/test';

// Runs a race whose frames are played one by one by the test, with a fixed timer and random seed,
// to compare where every decor item is.

export type Race = {
  map: Record<string, any>;
  mode?: string;
  mirror?: boolean;
  player2?: string;
  // The challenge being played, as in the challenges of the track
  challenge?: Record<string, any>;
  // What getDecorData.php answers, by id of custom decor
  customDecors?: Record<number, any>;
  // Played by the game itself instead of frame by frame
  live?: boolean;
};

// Two items of every decor type. The coordinates are the ones of map 1, a 512x512 track.
const TYPES = [
  'tuyau', 'taupe', 'poisson', 'cheepcheep', 'plante', 'thwomp', 'spectre', 'boo', 'tree', 'crabe', 'goomba',
  'firesnake', 'fireplant', 'piranhaplant', 'firebar', 'fire3star', 'firering', 'billball', 'tortitaupe',
  'topitaupe', 'coconut', 'palm', 'movingtree', 'pokey', 'box', 'snowman', 'snowball', 'cannonball', 'truck',
  'movingthwomp', 'chomp', 'pendulum', 'fullcustom',
];
export function decorOf(types: string[], [x0, y0] = [60, 60], count = 2) {
  const decor: Record<string, number[][]> = {};
  types.forEach((type, i) => {
    decor[type] = Array.from({ length: count }, (_, j) => [x0 + 37 * (i % 10) + 11 * j, y0 + 90 * Math.floor(i / 10) + 17 * j]);
  });
  return decor;
}
export const allDecors = (origin?: number[], count?: number) => decorOf(TYPES, origin as any, count);
export const decorParams = () => ({
  billball: [{ dir: 1, length: 150 }, { dir: -2, length: 90 }],
  fire3star: [{ dir: 0.5 }],
  cannonball: [{ dir: 0.7 }],
  truck: [{ traject: 1, speed: 0.5 }, { traject: 0 }],
  movingthwomp: [{ dir: 1, length: 60 }],
  pendulum: [{ dir: 1 }],
  extra: { truck: { path: [[[50, 50], [400, 60], [300, 400]], [[100, 400], [350, 350], [200, 100]]] }, billball: { nb: 4 } },
});
export const allAssets = (x = 0) => ({
  oils: [['oil1', [100 + x, 300, 7, 7, 0.5, 0.5], [0.5, 0.5, 0]]],
  pointers: [['hand', [200 + x, 300, 47, 8, 0.5, 0.5], [0, 0.5, 0, -0.038]]],
  flippers: [['flipper', [300 + x, 300, 40, 15, 1, 0.15], [0.1875, 0.5, 0.59, 0, -1.19]]],
  bumpers: [['bumper', [250 + x, 250, 24, 24], [0.5, 0.5, 0, 260 + x, 260, 0.03]]],
});

const SPRITE = 'images/sprites/sprite_tuyau.png';
const sizes = (w: number, h: number) => ({ size: { hd: { w, h } }, original_size: { hd: { w: 32, h: 32 } } });
export const customDecor = (id: number, options: any = {}) =>
  ({ id, hd: SPRITE, map: 'images/map_icons/tuyau.png', ...sizes(48, 64), ...options });
// A custom plant, star or ring can also change its fireballs
export const customFire = (id: number, linkedType: string) =>
  customDecor(id, { extra: { [linkedType]: { id: id + 100, hd: `images/sprites/sprite_box.png?${id}`, map: 'images/map_icons/box.png', ...sizes(64, 64) } } });

// Leaves the race at its first frame, which has not been played yet
export async function openRace(page: Page, race: Race) {
  await page.addInitScript(() => { (window as any).mkDevTimeScale = 0.1; });
  await page.route('**/getDecorData.php*', (route) => {
    const id = Number(new URL(route.request().url()).searchParams.get('id'));
    return route.fulfill({ json: race.customDecors?.[id] ?? null });
  });
  await page.goto('/mariokart.php');
  await page.waitForFunction(() => (window as any).mkDevEvents?.some((event: any) => event.name === 'main'));
  await startRace(page, race);
}

// From a menu screen
export async function startRace(page: Page, race: Race) {
  const map = race.mode === 'BB' ? 57 : 1;
  const nbStarts = await page.evaluate(({ race: { map: changes, challenge, mode, mirror, player2, live }, map }) => {
    const w = window as any;
    w.originalListMaps ??= w.listMaps;
    w.listMaps = () => {
      const maps = w.originalListMaps();
      Object.assign(maps['map' + map], structuredClone(changes));
      return maps;
    };
    if (challenge)
      w.challenges.track = { [map]: { list: [structuredClone(challenge)] } };
    const nbStarts = w.mkDev.events('raceStart').length;
    w.mkDev.startRace({ map, mode, mirror, player2, challenge: challenge?.id });
    if (!live) w.mkDevEval(`(() => {
      runOneFrame = () => {};
      let seed;
      Math.random = () => {
        seed = (seed * 16807) % 2147483647;
        return seed / 2147483647;
      };
      seed = 1;
      // The last step before the decor is created
      const initVars = reinitLocalVars;
      reinitLocalVars = () => { initVars(); seed = 12345; };
      window.seedRandom = (value) => { seed = value; };
    })()`);
    return nbStarts;
  }, { race, map });
  await page.waitForFunction((nb) => (window as any).mkDev.events('raceStart').length > nb, nbStarts);
  if (race.live) return;
  await page.waitForLoadState('networkidle');
  await page.evaluate(() => (window as any).mkDevEval(`(() => {
    timer = 0;
    seedRandom(777);
    for (const kart of aKarts) {
      kart.rotation = 40;
      kart.x = kart.y = 5000;
    }
  })()`));
}

// Code run in the scope of the game before some of the frames
export type Actions = Record<number, string>;

// Creates the combination of these conditional overrides, as when a kart activates them
export const activate = (tours: number, conditions: number[]) =>
  `getCurrentLapId({ tours: ${tours}, demitours: 0, conditionOverrides: ${JSON.stringify(conditions)}, conditionOverridesHash: '${conditions.join(',')}' });`;
// Drives an invincible kart into an item of this map
export const breakItem = (lapId: number, type: string, i: number) => `{
  const item = lMaps[${lapId}].decor[${JSON.stringify(type)}][${i}];
  const nbItems = lMaps[${lapId}].decor[${JSON.stringify(type)}].length;
  const height = item[3];
  item[3] = 0;
  collisionTest = COL_KART;
  collisionPlayer = oPlayers[0];
  collisionPlayer.megachampi = 10;
  collisionLap = ${lapId};
  canMoveTo(item[0]-20,item[1],0, 20,0, true);
  collisionPlayer.megachampi = 0;
  item[3] = height;
  if (lMaps[${lapId}].decor[${JSON.stringify(type)}].length !== nbItems-1) throw new Error('not broken');
}`;

// Everything a player could notice about the decor of each map, after this number of frames. Maps
// that share their items have the same list number. The hashes cover every frame.
export function playDecor(page: Page, frames: number, actions: Actions = {}, cpu = false): Promise<any> {
  return page.evaluate(({ frames, actions, cpu }) => (window as any).mkDevEval(`((frames, actions, cpu) => {
    oPlayers[0].cpu = cpu;
    const itemIds = new Map(), listIds = new Map();
    const idOf = (ids, value) => {
      if (!ids.has(value)) ids.set(value, ids.size);
      return ids.get(value);
    };
    const round = (value) => {
      if (Array.isArray(value)) return value.map(round);
      return typeof value === 'number' ? Math.round(value*1e6)/1e6 || 0 : value ?? null;
    };
    const isData = (value) => Array.isArray(value) ? value.every(isData) : typeof value !== 'object' || value === null;
    const describe = (item) => {
      const slots = item.map((slot, i) => (i === 2 || !isData(slot)) ? null : round(slot));
      while (slots.at(-1) === null) slots.pop();
      const sprites = oPlayers.map((_, i) => item[2][i]).map((sprite) =>
        [sprite.getState(), sprite.img.style.display, sprite.img.style.opacity, sprite.w, sprite.h, round(sprite.z), sprite.img.style.transform, sprite.div.style.transform]);
      return [idOf(itemIds, item), slots, sprites];
    };
    const assetTypes = ['oils', 'pointers', 'flippers', 'bumpers'];
    const hashes = {};
    const hash = (key, value) => {
      let res = hashes[key] ?? 2166136261;
      for (const char of JSON.stringify(value)) res = Math.imul(res ^ char.charCodeAt(0), 16777619);
      hashes[key] = res >>> 0;
    };
    const snapshot = () => {
      const lists = {};
      const maps = lMaps.map((lMap) => {
        const id = idOf(listIds, lMap.decor);
        if (!lists[id]) {
          lists[id] = {};
          for (const type in lMap.decor) lists[id][type] = lMap.decor[type].map(describe);
        }
        const assets = {};
        for (const type of assetTypes) {
          if (lMap[type]) assets[type] = [idOf(listIds, lMap[type]), lMap[type].map((asset) => [asset[0].src, round(asset.slice(1))])];
        }
        return { decor: id, nbAssets: lMap.assets.length, assets };
      });
      return { lists, maps };
    };
    let last;
    for (let frame=1;frame<=frames;frame++) {
      if (actions[frame]) eval(actions[frame]);
      timer++;
      moveDecor();
      last = snapshot();
      for (const id in last.lists) {
        for (const type in last.lists[id]) hash(id+' '+type, last.lists[id][type]);
      }
      last.maps.forEach((map, i) => hash('assets '+i, map.assets));
      decorPos.forEach((positions, i) => {
        if (i < last.maps.length && Object.keys(positions || {}).length) hash('positions '+i, round(Object.entries(positions).map(([type, list]) => [type, list.map((pos) => Object.values(pos))])));
      });
    }
    const types = {};
    for (const map of lMaps) {
      for (const type in map.decor) {
        const { hitbox, hitboxH, hitboxW, spin, transparent, unbreaking, breaking, movable, hidden, size_ratio, damagingItems } = decorBehaviors[type];
        types[type] = { hitbox, hitboxH, hitboxW, spin, transparent, unbreaking, breaking, movable, hidden, size_ratio, damagingItems };
        map.decor[type].forEach((item) => {
          if (decorBehaviors[type].shouldCollide) (types[type].solid ??= []).push(!!decorBehaviors[type].shouldCollide(item));
        });
      }
    }
    // Where the items are in the end, to understand a hash that changed
    const lists = {};
    for (const id in last.lists) {
      lists[id] = {};
      for (const type in last.lists[id])
        lists[id][type] = last.lists[id][type].map(([item, slots]) => [item, ...slots.slice(0, 2).map((x) => Math.round(x*100)/100)].join(' '));
    }
    const maps = last.maps.map(({ assets, ...map }) => ({ ...map, assets: Object.keys(assets).join(' ') }));
    return { lists, maps, types, hashes };
  })(${JSON.stringify(frames)}, ${JSON.stringify(actions)}, ${cpu})`), { frames, actions, cpu });
}
