import { test, expect } from '@playwright/test';
import { allAssets, allDecors, customDecor, customFire, decorOf, decorParams, openRace, playDecor, startRace } from './helpers/decor';

const zone = [[5000, 5000, 1, 1]];

// Bullet Bills pick the cannon they come back from, fish have a limit to how far they can go, and
// plants, stars and rings have fireballs
for (const { name, override } of [
  { name: 'a lap override', override: { lap: 1 } },
  { name: 'a zone override', override: { zone } },
]) {
  test(`the decor of the track moves the same with or without ${name} that replaces it`, async ({ page }) => {
    const map = { decor: allDecors(), decorparams: decorParams() };
    await openRace(page, { map });
    const { hashes: { 'positions 0': _, ...alone } } = await playDecor(page, 700);
    await page.goto('about:blank');
    await openRace(page, { map: { ...map, lapOverrides: [{ ...override, decor: allDecors([80, 100], 3), decorparams: undefined }] } });
    const { hashes } = await playDecor(page, 700);
    expect(hashes).toMatchObject(alone);
  });
}

test('Bullet Bills come back from the cannons of their own override', async ({ page }) => {
  const cannons = { base: [[100, 100], [100, 200]], override: [[400, 300], [400, 400], [400, 450]] };
  await openRace(page, { map: { decor: { billball: cannons.base }, decorparams: undefined, lapOverrides: [{ lap: 1, decor: { billball: cannons.override }, decorparams: undefined }] } });
  await playDecor(page, 700);
  const origins = await page.evaluate(() => (window as any).mkDevEval(`lMaps.map((lMap) => lMap.decor.billball.map((item) => item[6].slice(0, 2)))`));
  for (const origin of origins[0]) expect(cannons.base).toContainEqual(origin);
  for (const origin of origins[1]) expect(cannons.override).toContainEqual(origin);
});

test('custom fireballs only go to the plants, stars and rings they are made for', async ({ page }) => {
  const custom = { extra: { 'custom-1': { custom: { id: 1, type: 'fireplant' } }, 'custom-2': { custom: { id: 2, type: 'firering' } } } };
  await openRace(page, {
    map: {
      decor: { fireplant: [[100, 100], [150, 100]], 'custom-1': [[200, 100]], firering: [[100, 300]], 'custom-2': [[200, 300]] },
      decorparams: custom,
      lapOverrides: [{ lap: 1, decor: { 'custom-1': [[200, 100], [250, 100]], fireplant: [[100, 100]], 'custom-2': [[200, 300]] }, decorparams: custom }],
    },
    customDecors: { 1: customFire(1, 'fireball'), 2: customFire(2, 'fireballs') },
  });
  const fireballs = await page.evaluate(() => (window as any).mkDevEval(`lMaps.map((lMap) => ['fireball', 'fireballs'].map((type) =>
    lMap.decor[type].map((item) => +(item[2][0].img.src.match(/\\?(\\d+)$/) || [0, 0])[1]).join('')))`));
  expect(fireballs).toEqual([['001', '0000022222'], ['110', '22222']]);
});

test('two overrides for the same challenge share their items without playing them twice', async ({ page }) => {
  const decor = { box: [[100, 100], [200, 100]], goomba: [[300, 100]], fireplant: [[100, 200]], billball: [[200, 200]] };
  const goal = { type: 'destroy_decors', value: [{ key: 'box' }] };
  const race = (lapOverrides: any[]) => ({
    map: { decor: { box: [[50, 50]] }, lapOverrides },
    challenge: { id: 7, name: '', data: { goal, constraints: [] } },
  });
  const positions = () => page.evaluate(() => (window as any).mkDevEval(`(() => {
    const { decor, bumpers, flippers } = lMaps.at(-1);
    return {
      items: Object.entries(decor).map(([type, items]) => [type, items.map((item) => item.slice(0, 2))]),
      bumpers: bumpers.map((asset) => [asset[0].src, asset[1]]), flippers: flippers.length,
      avoidedByCPUs: decorPos.at(-1),
      toDestroy: clSelected.data.goal.value[0].nb,
    };
  })()`));
  await openRace(page, race([{ challenge: 7, decor, ...allAssets() }]));
  await playDecor(page, 100);
  const alone = await positions();
  expect(alone.toDestroy).toBe(3);
  expect(Object.keys(alone.avoidedByCPUs)).toEqual(['goomba', 'billball']);
  await page.goto('about:blank');
  await openRace(page, race([{ challenge: 7, decor, ...allAssets() }, { challenge: 7, collision: [] }]));
  await playDecor(page, 100);
  expect(await positions()).toEqual(alone);
});

test('a second race without reloading starts from the same decor', async ({ page }) => {
  const race = { map: { decor: allDecors(), decorparams: decorParams(), ...allAssets(), lapOverrides: [{ lap: 1, decor: decorOf(['taupe', 'fireplant', 'truck']), decorparams: undefined }] } };
  await openRace(page, race);
  const first = await playDecor(page, 200);
  await page.evaluate(() => (window as any).mkDevEval('quitter()'));
  await page.waitForFunction(() => (window as any).mkDev.events('screen').filter((event: any) => event.name === 'main').length === 2);
  await startRace(page, race);
  expect(await playDecor(page, 200)).toEqual(first);
});

for (const { name, options } of [
  { name: 'in a race', options: {} },
  { name: 'in mirror mode', options: { mirror: true } },
]) {
  test(`the minimap follows custom decors from the track to an override ${name}`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.stack ?? error.message));
    const custom = (id: number, type: string) => ({ [`custom-${id}`]: { custom: { id, type } } });
    await openRace(page, {
      ...options,
      live: true,
      map: {
        tours: 3,
        decor: { fireplant: [[100, 100]], 'custom-1': [[200, 100], [250, 100]], 'custom-3': [[300, 100]], billball: [[400, 100]] },
        decorparams: { extra: { ...custom(1, 'fireplant'), ...custom(3, 'goomba') } },
        lapOverrides: [{
          lap: 1,
          decor: { 'custom-1': [[200, 100]], fireplant: [[100, 100], [150, 100]], 'custom-2': [[200, 300]], 'custom-3': [[300, 100]], cannonball: [[400, 300]] },
          decorparams: { extra: { ...custom(1, 'fireplant'), ...custom(2, 'fire3star'), ...custom(3, 'goomba') } },
        }],
      },
      customDecors: { 1: customFire(1, 'fireball'), 2: customFire(2, 'fireballs'), 3: customDecor(3) },
    });
    // The custom fireballs are the ones with the icon of a box
    const icons = () => page.evaluate(() => (window as any).mkDevEval(`Object.fromEntries(Object.entries(oPlanDecor).map(([type, list]) =>
      [type, list.map((icon) => icon.src.replace(/.*\\//, '')).join(' ')]))`));
    await expect.poll(icons).toEqual({
      fireplant: 'fireplant.png', 'custom-1': 'tuyau.png tuyau.png', 'custom-3': 'tuyau.png', billball: 'billball.png', fireball: 'fireball.png box.png box.png',
    });
    await page.evaluate(() => (window as any).mkDev.setLap(2));
    await expect.poll(icons).toEqual({
      'custom-1': 'tuyau.png', fireplant: 'fireplant.png fireplant.png', 'custom-3': 'tuyau.png', cannonball: 'cannonball.png',
      fireball: 'box.png fireball.png fireball.png', 'custom-2': '', fireballs: Array(7).fill('box.png').join(' '),
    });
    expect(errors).toEqual([]);
  });
}

test('a challenge can add custom decors to a track without any, and count them', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.stack ?? error.message));
  const extra = { type: 'extra_decors', clear_other: 1, custom_decors: { 'custom-1': { id: 1, type: 'fireplant' } }, value: [{ src: 'custom-1', pos: [100, 100] }, { src: 'custom-1', pos: [150, 100] }] };
  await openRace(page, {
    live: true,
    map: { decor: { box: [[50, 50]] }, ...allAssets(), lapOverrides: [{ lap: 1, decor: { box: [[50, 50]] }, ...allAssets(20) }] },
    challenge: { id: 7, name: '', data: { goal: { type: 'destroy_decors', value: [{ key: 'custom-1' }] }, constraints: [extra] } },
    customDecors: { 1: customFire(1, 'fireball') },
  });
  await expect.poll(() => page.evaluate(() => (window as any).mkDevEval(`({
    decors: lMaps.map((lMap) => Object.entries(lMap.decor).map(([type, items]) => type + ' ' + items.length)),
    assets: lMaps.map((lMap) => lMap.assets.length),
    toDestroy: clSelected.data.goal.value[0].nb,
    icon: !!document.querySelector('#mariokartcontainer img[src$="map_icons/tuyau.png"]'),
  })`))).toEqual({
    decors: [['custom-1 2', 'fireball 2'], ['custom-1 2', 'fireball 2']], assets: [0, 0], toDestroy: 4, icon: true,
  });
  expect(errors).toEqual([]);
});

test('two players in different overrides see the custom decors of theirs', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.stack ?? error.message));
  const decorparams = { extra: { 'custom-1': { custom: { id: 1, type: 'fireplant' } } } };
  await openRace(page, {
    live: true,
    player2: 'luigi',
    map: { tours: 3, decor: { 'custom-1': [[100, 100]] }, decorparams, lapOverrides: [{ lap: 1, decor: { goomba: [[200, 100]], 'custom-1': [[300, 100]] }, decorparams }] },
    customDecors: { 1: customFire(1, 'fireball') },
  });
  await page.evaluate(() => (window as any).mkDev.setLap(2));
  const start = await page.evaluate(() => (window as any).mkDevEval('timer'));
  await expect.poll(() => page.evaluate(() => (window as any).mkDevEval('timer'))).toBeGreaterThan(start + 20);
  expect(await page.evaluate(() => (window as any).mkDevEval('oPlayers.map((kart) => getCurrentLapId(kart))'))).toEqual([1, 0]);
  expect(errors).toEqual([]);
});
