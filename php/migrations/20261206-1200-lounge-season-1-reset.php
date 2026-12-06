<?php
// Season 1 opens on 6 December 2026 at 18:00, French time. Since the launch migration the
// season has again held whatever testers played on mkpc-test, which shares this database: it
// is cleared, the season gets its final opening time, and the players staff placed start from
// their placement again. The mogi and queue numbers start over, so the first mogi is #1, and
// the test period's logs go with them - their queue ids would otherwise point at new queues.
//
// Everything played before the opening is test data by definition. A mogi started after it
// is real, so the migration refuses rather than clear a season already under way.
require_once(__DIR__ .'/../includes/lounge/common.php');

$opensAt = '2026-12-06 18:00:00';

$real = mysql_fetch_array(mysql_query(
	'SELECT COUNT(*) AS n FROM `mklounge_matches`
	WHERE season=1 AND IFNULL(started_at, ended_at) >= "'. $opensAt .'"'
));
if (intval($real['n']))
	throw new RuntimeException('Season 1 has '. intval($real['n']) .' mogi(s) played since it opened: not clearing it.');

$backup = array();
foreach (array(
	'mklounge_match_players' => 'SELECT mp.* FROM `mklounge_match_players` mp INNER JOIN `mklounge_matches` m ON m.id=mp.`match` WHERE m.season=1',
	'mklounge_matches' => 'SELECT * FROM `mklounge_matches` WHERE season=1',
	'mklounge_queue_members' => 'SELECT qm.* FROM `mklounge_queue_members` qm INNER JOIN `mklounge_queues` q ON q.id=qm.queue WHERE q.season=1',
	'mklounge_queues' => 'SELECT * FROM `mklounge_queues` WHERE season=1',
	'mklounge_players' => 'SELECT * FROM `mklounge_players` WHERE season=1',
	'mklounge_seasons' => 'SELECT * FROM `mklounge_seasons` WHERE id=1',
	'mklounge_settings' => 'SELECT * FROM `mklounge_settings`',
	'mklounge_state' => 'SELECT * FROM `mklounge_state`',
	'mklounge_events' => 'SELECT * FROM `mklounge_events`',
	'mklounge_discord_log' => 'SELECT * FROM `mklounge_discord_log`'
) as $table => $query) {
	$backup[$table] = array();
	$res = mysql_query($query);
	while ($row = mysql_fetch_array($res))
		$backup[$table][] = array_filter($row, 'is_string', ARRAY_FILTER_USE_KEY);
}
$backupFile = sys_get_temp_dir() .'/mkpc-lounge-season-1-reset-'. date('Ymd-His') .'.json';
if (file_put_contents($backupFile, json_encode($backup)) === false)
	throw new RuntimeException('Could not write the backup to '. $backupFile);
echo "  test period saved to $backupFile\n";

$placements = array();
$res = mysql_query(
	'SELECT p.player, p.placement FROM `mklounge_players` p
	INNER JOIN `mkjoueurs` j ON j.id=p.player AND j.deleted=0
	WHERE p.season=1 AND p.placed=1 AND p.placement IS NOT NULL'
);
while ($row = mysql_fetch_array($res))
	$placements[intval($row['player'])] = floatval($row['placement']);

mysql_query('DELETE mp FROM `mklounge_match_players` mp INNER JOIN `mklounge_matches` m ON m.id=mp.`match` WHERE m.season=1');
mysql_query('DELETE FROM `mklounge_matches` WHERE season=1');
mysql_query('DELETE qm FROM `mklounge_queue_members` qm INNER JOIN `mklounge_queues` q ON q.id=qm.queue WHERE q.season=1');
mysql_query('DELETE FROM `mklounge_queues` WHERE season=1');
mysql_query('DELETE FROM `mklounge_players` WHERE season=1');
mysql_query('DELETE FROM `mklounge_events`');
mysql_query('DELETE FROM `mklounge_discord_log`');
// the #mllu dashboard and the bot's id belonged to the test channels and the test bot
mysql_query('DELETE FROM `mklounge_state` WHERE name IN ("mllu_message", "mllu_synced_at", "bot_user_id")');
// an emptied table takes its next id from the rows left, so this restarts at 1
foreach (array('mklounge_matches', 'mklounge_queues', 'mklounge_events', 'mklounge_discord_log') as $table)
	mysql_query('ALTER TABLE `'. $table .'` AUTO_INCREMENT=1');

mysql_query('UPDATE `mklounge_seasons` SET started_at="'. $opensAt .'" WHERE id=1');

// Staff tuned these down to try mogis of 2 to 4 races; the season runs on the ladder's rules:
// 4 to 8 players, 12 races, -10 for missing any race and -25 past 4, a week's ban at 3 strikes.
foreach (array(
	'default_min_players' => 4,
	'ready_threshold' => 8,
	'races_per_match' => 12,
	'absence_major_missed' => 4,
	'absence_penalty_minor' => 10,
	'absence_penalty_major' => 25,
	'strikes_before_ban' => 3,
	'ban_minutes' => 10080,
	'min_vs_points' => 10000,
	'min_account_age_days' => 14
) as $name => $value)
	mysql_query('INSERT INTO `mklounge_settings` (name, value) VALUES ("'. $name .'", "'. $value .'") ON DUPLICATE KEY UPDATE value=VALUES(value)');
mysql_query('UPDATE `mklounge_tiers` SET min_players=4');

lounge_edit_ratings(0, array(), $placements);
echo '  '. count($placements) ." staff placements kept\n";
