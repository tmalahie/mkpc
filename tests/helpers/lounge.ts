import { test } from '@playwright/test';
import { sql, holdLock } from './db';
import { existsSync, readFileSync, writeFileSync, unlinkSync } from 'fs';
import { join } from 'path';
import { tmpdir } from 'os';

// The lounge tests queue up as the seeded account, and a queue that reached
// "locked" or beyond cannot be released through leave.php - which is exactly the
// state that wedges an account for good, so it has to be cleared out of band.
const SEEDED_ACCOUNT = 'Wargor';

// Staged matches need a lineup, and the seeded database has one usable account, so
// the specs create throwaway players. One prefix for all of them, so cleanup has a
// single scope to sweep; each spec passes its own tag so two spec files running in
// parallel do not see each other's players.
export const LOUNGE_BOT_PREFIX = 'e2e-lounge-';

export function loungeBotPattern(tag: string): string {
  return LOUNGE_BOT_PREFIX + tag + '-%';
}

// Private-game keys are normally random, so the specs that stage a finished match
// take them from a reserved range. Cleanup sweeps the range rather than a list of
// keys the specs would have to keep in sync with it.
// What docker/php/scripts/setup.sql seeds every tier with, and what the specs stage against.
export const SEEDED_MIN_PLAYERS = 4;

export const LOUNGE_KEY_MIN = 990000;
export const LOUNGE_KEY_MAX = 999999;

// Same bcrypt hash the seeded account uses (see docker/php/scripts/initdb.sh), so the
// throwaway players can log in through testcode.php and drive the real API flows
// instead of contending with the seeded account for its single queue slot.
export const LOUNGE_BOT_PASSWORD = 'aaaa';
export const LOUNGE_BOT_HASH = '$2y$10$DHPgMFxb56xU.ohu3ildtuhfHcFUcqwz0HilUn6p9UMnSM/tqGwnO';

// Also used mid-test, to release a queue that has passed the point where leave.php
// will let a player out.
//
// mklounge_players is deliberately spared for the real accounts: those rows are a
// player's season record (rating, mogis played), and the same account is used for
// manual testing. The throwaway players have no such history, so they go entirely.
// namePattern is a LIKE pattern, so a bare name matches only itself.
export async function cleanupLoungeQueues(namePattern: string = SEEDED_ACCOUNT) {
  await sql(`DELETE FROM mklounge_discord_log`);
  await sql(`DELETE FROM mklounge_state`);
  // Staff overrides are global, so one spec retuning a timer would silently change what
  // every other spec is testing. Nothing seeds this table, so clearing it is a no-op
  // outside the run that wrote to it.
  await sql(`DELETE FROM mklounge_settings`);
  await sql(
    `UPDATE mklounge_queues q
     JOIN mklounge_queue_members m ON m.queue = q.id
     JOIN mkjoueurs j ON j.id = m.player
     SET q.status = 'cancelled'
     WHERE q.status NOT IN ('cancelled', 'finished') AND j.nom LIKE ?`,
    [namePattern]
  );
  await sql(
    `UPDATE mklounge_queue_members m
     JOIN mkjoueurs j ON j.id = m.player
     SET m.dropped_at = NOW()
     WHERE m.dropped_at IS NULL AND j.nom LIKE ?`,
    [namePattern]
  );
  // Specs that stage a match never actually play it, so the join window expires and the
  // lineup collects a no_show strike. Three of those ban the account for an hour, which
  // wedges every later run - and unlike rating and mogis played, strikes and the ban are
  // an artefact of the run rather than a record worth keeping.
  await sql(
    `UPDATE mklounge_players p
     JOIN mkjoueurs j ON j.id = p.player
     SET p.strikes = 0, p.banned_until = NULL
     WHERE j.nom LIKE ?`,
    [namePattern]
  );
  await sql(
    `DELETE s FROM mklounge_strikes s
     JOIN mkjoueurs j ON j.id = s.player
     WHERE j.nom LIKE ?`,
    [namePattern]
  );
}

// cleanupLoungeQueues clears mklounge_settings before every case, which also throws away
// whatever the developer had tuned for their own manual testing - a 10-second lock window
// and a two-race mogi, say. The snapshot is taken before the suite's first sweep and put
// back after the last one.
//
// Held in a file rather than in memory because globalSetup and globalTeardown do not share
// one. A killed run leaves the snapshot behind, and the next run keeps it rather than
// snapshotting the emptied table, so the tuning survives that too.
// Per-tier minimums are tuned the same way and for the same reason - a lineup of one is the
// only way to test a mogi single-handed - so they travel with the settings.
const SETTINGS_SNAPSHOT = join(tmpdir(), 'mkpc-lounge-settings.json');

export async function stashLoungeSettings() {
  if (existsSync(SETTINGS_SNAPSHOT)) return;
  const settings: any = await sql('SELECT name, value FROM mklounge_settings');
  const tiers: any = await sql('SELECT code, min_players FROM mklounge_tiers');
  // a season announced for later keeps ranked closed; the specs play in an open one
  const [season]: any = await sql(`SELECT DATE_FORMAT(started_at, '%Y-%m-%d %H:%i:%s') AS started_at FROM mklounge_seasons WHERE id = 1`);
  writeFileSync(SETTINGS_SNAPSHOT, JSON.stringify({ settings, tiers, seasonStart: season ? season.started_at : null }));
  await sql('UPDATE mklounge_tiers SET min_players = ?', [SEEDED_MIN_PLAYERS]);
  await sql('UPDATE mklounge_seasons SET started_at = LEAST(started_at, NOW() - INTERVAL 1 DAY) WHERE id = 1');
}

export async function restoreLoungeSettings() {
  if (!existsSync(SETTINGS_SNAPSHOT)) return;
  const saved = JSON.parse(readFileSync(SETTINGS_SNAPSHOT, 'utf8'));
  await sql('DELETE FROM mklounge_settings');
  for (const row of saved.settings)
    await sql('INSERT INTO mklounge_settings (name, value) VALUES (?, ?)', [row.name, row.value]);
  for (const row of saved.tiers)
    await sql('UPDATE mklounge_tiers SET min_players = ? WHERE code = ?', [row.min_players, row.code]);
  if (saved.seasonStart)
    await sql('UPDATE mklounge_seasons SET started_at = ? WHERE id = 1', [saved.seasonStart]);
  unlinkSync(SETTINGS_SNAPSHOT);
}

// Every row a throwaway player leaves behind. createLoungeBots calls it too, so a spec that
// is retried, or repeated, starts from fresh players rather than colliding with its last run's.
async function deleteLoungeBots(where: string, params: any[]) {
  const bots: any = await sql('SELECT id FROM mkjoueurs WHERE ' + where, params);
  const ids = bots.map((r: any) => r.id);
  if (ids.length) {
    await sql('DELETE FROM mklounge_match_players WHERE player IN (?)', [ids]);
    await sql('DELETE FROM mkchat WHERE auteur IN (?)', [ids]);
    await sql('DELETE FROM mkbadmsglog WHERE player IN (?)', [ids]);
    await sql('DELETE FROM mkmuted WHERE player IN (?)', [ids]);
    await sql('DELETE FROM mkignores WHERE ignorer IN (?) OR ignored IN (?)', [ids, ids]);
    await sql('DELETE FROM mkprofiles WHERE id IN (?)', [ids]);
    await sql('DELETE FROM mklounge_queue_members WHERE player IN (?)', [ids]);
    await sql('DELETE FROM mklounge_players WHERE player IN (?)', [ids]);
    await sql('DELETE FROM mklounge_strikes WHERE player IN (?)', [ids]);
    await sql('DELETE FROM mknotifs WHERE user IN (?)', [ids]);
    await sql('DELETE FROM mkgamerank WHERE player IN (?)', [ids]);
    // one row per race per player, and it feeds the site's activity counters - a spec that
    // drives a race to its end has to take its own rows back out
    await sql('DELETE FROM mkmatches WHERE player IN (?)', [ids]);
    await sql('DELETE FROM mklounge_events WHERE player IN (?) OR actor IN (?)', [ids, ids]);
    await sql('DELETE FROM mkjoueurs WHERE id IN (?)', [ids]);
    await sql('DELETE FROM mkplayers WHERE id IN (?)', [ids]);
  }
}

// Scoped by the bot prefix and the reserved key range rather than by what this run
// created, so an interrupted run is repaired by the next one.
export async function cleanupLoungeFixtures() {
  await deleteLoungeBots('nom LIKE ?', [LOUNGE_BOT_PREFIX + '%']);
  const range = [LOUNGE_KEY_MIN, LOUNGE_KEY_MAX];
  // the staged rooms and their rules, which the specs create to stand in for a live mogi
  await sql(
    `DELETE p FROM mkplayers p JOIN mariokart m ON m.id = p.course
     WHERE m.link BETWEEN ? AND ?`, range);
  await sql('DELETE FROM mariokart WHERE link BETWEEN ? AND ?', range);
  await sql('DELETE FROM mkgameoptions WHERE id BETWEEN ? AND ?', range);
  await sql(
    `DELETE mp FROM mklounge_match_players mp
     JOIN mklounge_matches m ON m.id = mp.\`match\`
     WHERE m.privgame_key BETWEEN ? AND ?`,
    range
  );
  await sql('DELETE FROM mklounge_matches WHERE privgame_key BETWEEN ? AND ?', range);
  await sql('DELETE FROM mklounge_queues WHERE privgame_key BETWEEN ? AND ?', range);
  await sql('DELETE FROM mkprivgame WHERE id BETWEEN ? AND ?', range);
  await sql('DELETE FROM mkgamedata WHERE game BETWEEN ? AND ?', range);
  await sql('DELETE FROM mkgamerank WHERE game BETWEEN ? AND ?', range);
  await sql('DELETE FROM mkmatches WHERE link BETWEEN ? AND ?', range);
  await sql('DELETE FROM mklounge_events WHERE privgame_key BETWEEN ? AND ?', range);
}

// The lounge specs cannot be isolated from one another: join.php puts every player in the
// tier's one open queue, the settings, the ladder state and the Discord log are global, and
// the cleanups close every open lineup. So two of them running at once - in two workers, or
// in two checkouts sharing the MariaDB container - stand in each other's lineups and wipe
// each other's fixtures. Each lounge spec file holds this lock from its first case to its
// last; GET_LOCK is server-wide, and a worker that dies drops its connection and the lock.
export const LOUNGE_SPEC_LOCK = 'mkpc-e2e-lounge';
// Longer than every other lounge spec put together, since the last one in line waits for them all.
const LOUNGE_SPEC_LOCK_WAIT_SECONDS = 30 * 60;

export async function holdLoungeSpecLock() {
  return holdLock(LOUNGE_SPEC_LOCK, LOUNGE_SPEC_LOCK_WAIT_SECONDS);
}

// Called at the top of every lounge spec file, before its other hooks. Once the lock is taken,
// the sweep gives the file the state it would have had running alone after the global setup -
// which also covers a retry, rerunning a serial file from its first case over whatever its
// failed attempt staged.
export function serializeLoungeSpec() {
  let release: (() => Promise<void>) | null = null;
  test.beforeAll(async ({}, testInfo) => {
    testInfo.setTimeout((LOUNGE_SPEC_LOCK_WAIT_SECONDS + 60) * 1000);
    release = await holdLoungeSpecLock();
    await cleanupLoungeQueues();
    await cleanupLoungeFixtures();
    await acceptLoungeRules();
  });
  test.afterAll(async () => {
    if (!release) return;
    await release();
    release = null;
  });
}

// A fresh database - the one CI builds - is short of two things every lounge spec takes for
// granted. setup.sql seeds no multicup at all, so the season points at one that does not
// exist and ranked.php rightly refuses to send anyone there; and it gives the seeded account
// fewer VS points than ranked asks for (LOUNGE_MIN_VS_POINTS). A dev database usually has both
// already, so each is only filled in where it is missing, and the stand-in multicup is taken
// back out by the teardown.
const SEASON_STAND_IN = 'e2e-season-multicup';
const MIN_VS_POINTS = 10000;

// The Discord config is never committed - it holds the bot token - and with none the module
// records nothing at all, so the specs asserting on what it would send need one. The stand-in
// has made-up channel ids and no token, so even outside dry run nothing could be sent. It is
// only written where there is no config, and only a file carrying the marker is removed.
const DISCORD_CONFIG = join(__dirname, '..', '..', 'docker', 'php', 'config', 'discord.php');
const DISCORD_STAND_IN_MARKER = '// e2e stand-in: no token, made-up channels';
const DISCORD_STAND_IN = `<?php
${DISCORD_STAND_IN_MARKER}
$loungeDiscordMlluChannel = '100000000000000009';
$loungeDiscordTierChannels = array(
  'all' => '100000000000000001',
  'B' => '100000000000000003',
  'A' => '100000000000000004',
  'X' => '100000000000000005',
);
`;

function isDiscordStandIn() {
  return existsSync(DISCORD_CONFIG) && readFileSync(DISCORD_CONFIG, 'utf8').includes(DISCORD_STAND_IN_MARKER);
}

export async function ensureLoungeBasics() {
  const [season]: any = await sql(`SELECT multicup_id FROM mklounge_seasons WHERE id = 1`);
  if (season) {
    await sql(
      `INSERT IGNORE INTO mkmcups
         (id, identifiant, identifiant2, identifiant3, identifiant4, nbnotes, nbcomments, mode, nom, auteur)
       VALUES (?, 0, 0, 0, 0, 0, 0, 0, ?, '')`,
      [season.multicup_id, SEASON_STAND_IN]
    );
    // Deleting any track on the site also deletes the multicups left without cups, and specs
    // do delete tracks: this cup does not exist, but keeps the stand-in out of that sweep
    await sql(`INSERT IGNORE INTO mkmcups_tracks (mcup, ordering, cup) SELECT id, 0, 0 FROM mkmcups WHERE nom = ?`,
      [SEASON_STAND_IN]);
  }
  await sql(`UPDATE mkjoueurs SET pts_vs = GREATEST(pts_vs, ?) WHERE nom = ?`,
    [MIN_VS_POINTS, SEEDED_ACCOUNT]);
  if (!existsSync(DISCORD_CONFIG))
    writeFileSync(DISCORD_CONFIG, DISCORD_STAND_IN);
}

export async function removeLoungeBasics() {
  await sql(`DELETE m, t FROM mkmcups m LEFT JOIN mkmcups_tracks t ON t.mcup = m.id WHERE m.nom = ?`, [SEASON_STAND_IN]);
  if (isDiscordStandIn())
    unlinkSync(DISCORD_CONFIG);
}

// Entry to ranked needs online VS points, an account past a minimum age and a one-off
// acceptance of the rules. ensureLoungeBasics() sees to the points, and the seeded account
// has no sub_date (so the age check does not apply to it); the rules tick is the part every
// spec would otherwise have to click through, so it is stamped here instead.
export async function acceptLoungeRules(namePattern: string = SEEDED_ACCOUNT) {
  await sql(
    `INSERT INTO mklounge_players (player, season, rules_accepted_at)
     SELECT id, 1, NOW() FROM mkjoueurs WHERE nom LIKE ?
     ON DUPLICATE KEY UPDATE rules_accepted_at = IFNULL(rules_accepted_at, NOW())`,
    [namePattern]
  );
}

// Throwaway players for a staged lineup. mkjoueurs has no defaults for these
// columns, so they are all spelled out. They are created past the entry criteria:
// plenty of VS points, no mkprofiles row so no account age, and the rules accepted.
export async function createLoungeBots(count: number, tag: string): Promise<number[]> {
  const names = Array.from({ length: count }, (_, i) => loungeBotName(tag, i + 1));
  await deleteLoungeBots('nom IN (?)', [names]);
  const ids: number[] = [];
  for (const name of names) {
    const res: any = await sql(
      `INSERT INTO mkjoueurs
        (nom, course, code, joueur, choice_map, choice_rand, pts_vs, pts_battle, pts_challenge, online, deleted)
       VALUES (?, 0, ?, 'mario', 0, 0, 999999, 0, 0, 0, 0)`,
      [name, LOUNGE_BOT_HASH]
    );
    ids.push(res.insertId);
  }
  await acceptLoungeRules(LOUNGE_BOT_PREFIX + tag + '-%');
  return ids;
}

export function loungeBotName(tag: string, index: number): string {
  return LOUNGE_BOT_PREFIX + tag + '-' + index;
}

// Stands in for the browser's media and notifications, so a spec can read what a player would
// have heard and seen: every play()/pause() lands in window.__media, every notification in
// window.__notifications. With away, the page believes it has lost focus, the way a background
// tab does.
export async function recordAlerts(context, opts: { away?: boolean } = {}) {
  await context.addInitScript((away: boolean) => {
    const w = window as any;
    w.__media = [];
    w.__notifications = [];
    const proto = HTMLMediaElement.prototype as any;
    Object.defineProperty(proto, 'paused', { configurable: true, get() { return this.__fakePaused !== false; } });
    proto.play = function() {
      this.__fakePaused = false;
      w.__media.push({ type: 'play', src: this.currentSrc || this.src || (this.querySelector('source') || {}).src });
      return Promise.resolve();
    };
    proto.pause = function() {
      this.__fakePaused = true;
      w.__media.push({ type: 'pause', src: this.currentSrc || this.src || (this.querySelector('source') || {}).src });
    };
    function FakeNotification(title: string, options: any) {
      w.__notifications.push({ title, body: options && options.body, tag: options && options.tag });
      this.close = function() {};
    }
    (FakeNotification as any).permission = 'granted';
    (FakeNotification as any).requestPermission = (cb?: (p: string) => void) => {
      if (cb) cb('granted');
      return Promise.resolve('granted');
    };
    w.Notification = FakeNotification;
    if (away)
      Document.prototype.hasFocus = () => false;
  }, !!opts.away);
}
