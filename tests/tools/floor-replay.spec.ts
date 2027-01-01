import { test, expect, Page } from '@playwright/test';
import { execFileSync } from 'child_process';
import { deflateSync, inflateSync } from 'zlib';
import * as fs from 'fs';
import * as path from 'path';
import { CompleteEditor } from '../helpers/complete-editor';
import { sql } from '../helpers/db';

// Before/after replay of the floor height and the overrides along the routes of real tracks, for a
// change to the floor height (getFloorHeight, z0, followFloorUnderBulletBill) or to the zones
// limited in height (satisfyZonesMeta). Every difference it reports is a behaviour change.
//
// Each track is copied into the throwaway site and played twice: with the runtime of this checkout
// (or of FLOOR_REPLAY_HEAD), and with the runtime of FLOOR_REPLAY_BASE (scripts/mk/ at that ref,
// served instead of scripts/mk.php). In each, mkDev.followPath walks every CPU route as a kart on
// the ground and every Bullet Bill route as a Bill, for each lap override and each zone or time
// override alone (not the challenge ones), and the report lists each stretch of route where the
// floor level or the active overrides differ between the two. It walks point by point, without
// the physics.
//
// 1. Fetch the tracks (read-only) with the query of floor-replay-tracks.sql, as TSV: the CT Lounge
//    pool, plus any ids added to it. Keep the file out of the repository.
// 2. FLOOR_REPLAY_TRACKS=<tsv> FLOOR_REPLAY_BASE=origin/development npm test -- tests/tools/floor-replay.spec.ts
//    The report is printed and written to test-results/floor-replay/<id>.txt (FLOOR_REPLAY_OUT).
//    Each line reads "before -> after": z0 is the floor level, lap the lap override, overrides the
//    zone and time overrides active, numbered as in the editor.
// Without FLOOR_REPLAY_TRACKS, npm test skips it.

const TRACKS = process.env.FLOOR_REPLAY_TRACKS || '';
const BASE = process.env.FLOOR_REPLAY_BASE || 'origin/development';
const HEAD = process.env.FLOOR_REPLAY_HEAD || '';
const OUT = process.env.FLOOR_REPLAY_OUT || path.join('test-results', 'floor-replay');
const STEP = 3;

type Track = { id: number, w: number, h: number, payload: any };
type Start = { tours: number, demitours: number, overrides: number[] };
type Walk = { kind: 'cpu' | 'bill', index: number, start: Start, route: number[][] };
type Point = { z0: number, lap: number, overrides: number[] };

// The output of the query in tests/tools/floor-replay-tracks.sql: id, w, h, base64 of circuits_data.data
function readTracks(file: string): Track[] {
  const [, ...rows] = fs.readFileSync(file, 'utf8').split('\n').filter(Boolean);
  return rows.map((row) => {
    const [id, w, h, data] = row.split('\t');
    const payload = JSON.parse(inflateSync(Buffer.from(data.replace(/\\n/g, ''), 'base64')).toString());
    return { id: Number(id), w: Number(w), h: Number(h), payload };
  });
}

// What scripts/mk.php serves, built from scripts/mk/ at a git ref (php/includes/mk/source.php)
function runtimeAt(ref: string): string {
  const show = (file: string) => {
    const content = execFileSync('git', ['show', ref + ':scripts/mk/' + file], { encoding: 'utf8', maxBuffer: 1 << 28 });
    return content === '' || content.endsWith('\n') ? content : content + '\n';
  };
  const files = JSON.parse(show('files.json'));
  return files.before.map(show).join('') + 'function MarioKart() {\n' + files.game.map(show).join('') + '}\n' + files.after.map(show).join('');
}

function sample(route: number[][]): number[][] {
  const points: number[][] = [];
  const closed = [...route, route[0]];
  for (let i = 0; i + 1 < closed.length; i++) {
    const [x1, y1] = closed[i], [x2, y2] = closed[i + 1];
    const n = Math.max(1, Math.floor(Math.hypot(x2 - x1, y2 - y1) / STEP));
    for (let k = 0; k < n; k++)
      points.push([Math.round(x1 + (x2 - x1) * k / n), Math.round(y1 + (y2 - y1) * k / n)]);
  }
  return points;
}

// Every route of every combination of a lap and at most one zone or time override (challenge
// overrides only exist for their selected challenge, so they are not replayed)
function listWalks(page: Page): Promise<Walk[]> {
  return page.evaluate(() => (window as any).mkDevEval(`(() => {
    const starts = [{ tours: 1, demitours: 0 }].concat((oMap.lapOverrides || []).map((o) => ({ tours: o.lap + 1, demitours: o.cp || 0 })));
    const conditions = [[]].concat((oMap.conditionPayloadIds || []).map((n) => [n]));
    const walks = [], seen = new Set();
    for (const start of starts) {
      for (const overrides of conditions) {
        const indexes = overrides.map((n) => oMap.conditionPayloadIds.indexOf(n));
        const lapId = getCurrentLapId({ tours: start.tours, demitours: start.demitours, conditionOverrides: indexes, conditionOverridesHash: indexes.join(',') || undefined });
        const lMap = getCurrentLMap(lapId);
        if (!lMap.aipoints || !lMap.airoutesmeta) continue;
        const routes = { cpu: lMap.aipoints.slice(0, lMap.airoutesmeta.cpu), bill: getBillRoutes(lMap) };
        for (const kind in routes) {
          routes[kind].forEach((route, index) => {
            const key = kind + lapId + JSON.stringify(route);
            if (route.length < 2 || seen.has(key)) return;
            seen.add(key);
            walks.push({ kind, index, start: { ...start, overrides }, route });
          });
        }
      }
    }
    return walks;
  })()`));
}

async function replay(page: Page, track: Track, runtime: string | null): Promise<Map<string, { walk: Walk, points: Point[] }>> {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.unrouteAll();
  if (runtime)
    await page.route(/\/scripts\/mk\.php$/, (route) => route.fulfill({ contentType: 'text/javascript', body: runtime }));
  await page.addInitScript(() => { (window as any).mkDevTimeScale = 0.1; });
  await page.goto('/map.php?i=' + track.id);
  await page.locator('#mariokartcontainer input[type=button]').first().waitFor();
  await page.evaluate(() => (window as any).mkDev.startRace({ players: 2 }));
  await page.waitForFunction(() => (window as any).mkDevEvents.some((e: any) => e.type === 'raceStart'));
  const cpu = await page.evaluate(() => (window as any).mkDev.karts().find((k: any) => k.cpu).id);
  const res = new Map();
  for (const walk of await listWalks(page)) {
    const points = sample(walk.route);
    const result = await page.evaluate(({ cpu, points, walk }) => {
      const mkDev = (window as any).mkDev;
      const start = { ...walk.start, z0: 0 };
      if (walk.kind === 'cpu')
        return mkDev.followPath(cpu, points, { start });
      // A Bill starts from the floor the kart is on
      start.z0 = mkDev.followPath(cpu, points.slice(0, 1), { start })[0].z0;
      return mkDev.followPath(cpu, points, { start, bill: true });
    }, { cpu, points, walk });
    res.set(walk.kind + JSON.stringify(walk.start) + JSON.stringify(walk.route), { walk, points: result.map((p: Point, i: number) => ({ ...p, at: points[i] })) });
  }
  expect(errors, 'errors on the page').toEqual([]);
  return res;
}

function describe(p: Point) {
  return `z0 ${p.z0}, lap ${p.lap}, overrides [${p.overrides.join(',')}]`;
}

function compare(before: Map<string, { walk: Walk, points: any[] }>, after: Map<string, { walk: Walk, points: any[] }>): string[] {
  const lines: string[] = [];
  const name = (walk: Walk) => `${walk.kind} route ${walk.index + 1} of lap ${walk.start.tours}/checkpoint ${walk.start.demitours} with overrides [${walk.start.overrides.join(',')}]`;
  for (const [key, { walk }] of before)
    if (!after.has(key)) lines.push(`${name(walk)}: only in ${BASE}`);
  for (const [key, { walk, points }] of after) {
    const old = before.get(key);
    if (!old) {
      lines.push(`${name(walk)}: only in ${HEAD || 'this checkout'}`);
      continue;
    }
    let i = 0;
    while (i < points.length) {
      if (describe(points[i]) === describe(old.points[i])) {
        i++;
        continue;
      }
      let j = i;
      while (j + 1 < points.length && describe(points[j + 1]) !== describe(old.points[j + 1])) j++;
      lines.push(`${name(walk)}: ${j - i + 1} points from (${points[i].at.join(',')}) to (${points[j].at.join(',')}): ${describe(old.points[i])} -> ${describe(points[i])}`);
      i = j + 1;
    }
  }
  return lines;
}

test.describe('floor replay', () => {
  test.skip(!TRACKS, 'a tool, not a test: set FLOOR_REPLAY_TRACKS to run it');
  const tracks = TRACKS ? readTracks(TRACKS) : [];
  const baseRuntime = TRACKS ? runtimeAt(BASE) : '';
  const headRuntime = TRACKS && HEAD ? runtimeAt(HEAD) : null;

  for (const track of tracks) {
    test(`track ${track.id}`, async ({ page, baseURL }) => {
      test.setTimeout(300000);
      const editor = await CompleteEditor.create(page, 'race', baseURL!, { w: track.w, h: track.h });
      await sql('INSERT INTO circuits_data VALUES(?,?) ON DUPLICATE KEY UPDATE data=VALUES(data)', [editor.id, deflateSync(JSON.stringify(track.payload))]);
      const copy = { ...track, id: editor.id };
      const before = await replay(page, copy, baseRuntime);
      const after = await replay(page, copy, headRuntime);
      const lines = compare(before, after);
      const walks = [...after.values()];
      const summary = `Track ${track.id}: ${walks.filter((w) => w.walk.kind === 'cpu').length} CPU and ${walks.filter((w) => w.walk.kind === 'bill').length} Bill routes, ${lines.length ? lines.length + ' differences from ' + BASE : 'no difference from ' + BASE}`;
      fs.mkdirSync(OUT, { recursive: true });
      fs.writeFileSync(path.join(OUT, track.id + '.txt'), [summary, ...lines.map((l) => '  ' + l)].join('\n') + '\n');
      console.log([summary, ...lines.slice(0, 20).map((l) => '  ' + l), ...(lines.length > 20 ? ['  ...'] : [])].join('\n'));
    });
  }
});
