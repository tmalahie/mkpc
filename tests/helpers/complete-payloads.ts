import { Mode } from './complete-editor';

// Synthetic payloads in the format the editor saves today, with every tool in use and one
// override of each kind of trigger that needs no other content (challenges do).

const square = [[80, 60], [520, 60], [520, 340], [80, 340]];

const shared = () => ({
  collision: [[100, 100, 50, 30], [[200, 100], [260, 100], [230, 150]]],
  collisionProps: { 1: { z: 2 } },
  horspistes: { herbe: [[300, 100, 40, 20]], glace: [[[350, 250], [400, 250], [375, 290]]] },
  arme: [[150, 60], [160, 60, 2], [170, 60, 1, 0]],
  itemparams: { path: [square.slice(0, 2)], closed: [0] },
  sauts: [[420, 200, 20, 10], [450, 200, 20, 10, 2, 0]],
  accelerateurs: [[250, 340], [270, 340, 12, 10]],
  decor: { tuyau: [[300, 300], [320, 300]], truck: [[100, 60]] },
  decorparams: { truck: [{ traject: 0 }], extra: { truck: { path: [square], closed: [1] } } },
  cannons: [[[40, 200, 20, 20], [100, 10]]],
  teleports: [[[560, 200, 20, 20], [40, 40, 1]]],
  flows: [[[100, 350, 50, 20], [2, 0]]],
  spinners: [[500, 100, 20, -0.05]],
  elevators: [[[200, 200, 30, 30], [0, 1]]],
  rails: [[[60, 380], [200, 380], [300, 370]]],
});

const base = {
  race: () => ({
    main: {
      theme: 'dark', startposition: [450, 320], startrotation: 180, startdirection: 0,
      aiclosed: [1], tours: 3, bgimg: 2, music: 3, bgcolor: [10, 20, 30], bgtransition: 1,
    },
    aipoints: [square],
    checkpoint: [[430, 310, 60, 0], [300, 40, 60, 0], [70, 200, 60, 1, 1]],
    // An object rather than an array as soon as a hole respawns at the last checkpoint
    trous: { 2: [[[20, 20, 20, 20], [60, 60]]], 3: [[[[20, 300], [40, 300], [30, 330]], [80, 300]]], cp: [[[560, 20, 20, 20]]] },
    ...shared(),
  }),
  battle: () => ({
    main: {
      theme: 'dark',
      startposition: [[60, 60, 0], [540, 60, 1], [540, 340, 2], [60, 340, 3], [300, 60, 0], [300, 340, 2], [60, 200, 1], [540, 200, 3]],
      bgimg: 2, music: 10, bgcolor: [10, 20, 30], bgtransition: 1,
    },
    aipoints: [...square.map(([x, y]) => [0, x, y]), [1, 0, 1], [1, 1, 2, 1], [1, 2, 3], [1, 3, 0]],
    trous: [[], [], [[[20, 20, 20, 20], [60, 60]]], [[[[20, 300], [40, 300], [30, 330]], [80, 300]]]],
    ...shared(),
  }),
};

const overrides = {
  time: {
    main: { bgimg: 5 },
    horspistes: { eau: [[10, 10, 30, 30]] },
    flows: [], spinners: [],
    meta: { time: 3000, endTime: 6000, modes: ['offroad', 'mobiles', 'options'] },
  },
  zone: {
    main: {},
    collision: [],
    decor: { tuyau: [[500, 300]] },
    meta: {
      zone: [[400, 200, 40, 40], [[10, 200], [30, 200], [20, 230]]], zoneMeta: { minHeight: 0, maxHeight: 1 },
      endZone: [[100, 200, 40, 40]], endZoneMeta: { minHeight: 1 },
      modes: ['walls', 'decor'], interactions: [0],
    },
  },
  exit: {
    main: {},
    arme: [[33, 44]],
    meta: { zone: [[500, 20, 30, 30]], endOnExit: true, modes: ['items'], requiredOverrides: [1] },
  },
  delay: {
    main: {},
    sauts: [],
    meta: { zone: [[20, 350, 30, 30]], endDelay: 2000, impactAll: true, modes: ['jumps'] },
  },
};

export function trackPayload(mode: Mode): any {
  const { time, zone, exit, delay } = JSON.parse(JSON.stringify(overrides));
  if (mode === 'battle') return { ...base.battle(), lapOverrides: [time, zone, exit, delay] };
  // Lap 0 is the first one: `lap: 1` starts with the second lap
  const lap = {
    main: {}, collision: [[110, 110, 10, 10]], collisionProps: { 0: { z: 3 } }, rails: [],
    meta: { lap: 1, modes: ['walls', 'rails'] },
  };
  const checkpoint = { main: { music: 5 }, trous: [[], [], [], []], meta: { lap: 1, cp: 1, modes: ['holes', 'options'] } };
  exit.meta.requiredOverrides = [3];
  return { ...base.race(), lapOverrides: [lap, checkpoint, time, zone, exit, delay] };
}
