<?php
// Two of the first Season 1 mogis lost points to the substitute bugs fixed alongside this
// migration: the points a member's kart scored, under a bot, never reached them.
//
// - Mogi 6, race 1: the member had no substitute yet - their seat in the previous mogi's room
//   still read as racing elsewhere - so a numbered CPU took the place and its 3rd place, 6
//   points, went to nobody.
// - Mogi 8, race 12: the member who had walked out joined a public room, which moved their
//   kart out of the mogi with the race still running; its 8th place, 1 point, was never counted.
//
// Each is credited to the member, the way staff would correct the table in the editor, and the
// season is rated again. A row that no longer holds what the bug left is left alone, so the
// migration cannot correct twice, or over an edit staff made by hand.
require_once(__DIR__ .'/../includes/lounge/common.php');

$corrections = array(
	array('match' => 6, 'player' => 227296, 'race' => 1, 'rank' => 3, 'points' => 6,
		'from' => array('final_score' => 25, 'gp_scores' => '5|6|14')),
	array('match' => 8, 'player' => 199960, 'race' => 12, 'rank' => 8, 'points' => 1,
		'from' => array('final_score' => 15, 'gp_scores' => null))
);

function lostPointsRow($correction) {
	return mysql_fetch_array(mysql_query(
		'SELECT mp.final_score, mp.gp_scores, m.privgame_key, m.ended_at FROM `mklounge_match_players` mp
		INNER JOIN `mklounge_matches` m ON m.id=mp.`match`
		WHERE mp.`match`="'. intval($correction['match']) .'" AND mp.player="'. intval($correction['player']) .'"'
	));
}

$todo = array();
foreach ($corrections as $correction) {
	$row = lostPointsRow($correction);
	if (!$row || is_null($row['ended_at'])) {
		echo "  mogi {$correction['match']}: not found or not over, skipped\n";
		continue;
	}
	if ((intval($row['final_score']) !== $correction['from']['final_score']) || ($row['gp_scores'] !== $correction['from']['gp_scores'])) {
		echo "  mogi {$correction['match']}: already changed, skipped\n";
		continue;
	}
	$logged = mysql_fetch_array(mysql_query(
		'SELECT 1 AS ok FROM `mkmatches` WHERE link="'. intval($row['privgame_key']) .'"
		AND race="'. intval($correction['race']) .'" AND player="'. intval($correction['player']) .'"'
	));
	if ($logged) {
		echo "  mogi {$correction['match']}: race {$correction['race']} already scored for the member, skipped\n";
		continue;
	}
	$todo[] = array($correction, $row);
}
if (!$todo)
	return;

$backup = array();
foreach ($todo as $item) {
	$res = mysql_query('SELECT * FROM `mklounge_match_players` WHERE `match`="'. intval($item[0]['match']) .'"');
	while ($r = mysql_fetch_array($res))
		$backup[] = array_filter($r, 'is_string', ARRAY_FILTER_USE_KEY);
}
$backupFile = sys_get_temp_dir() .'/mkpc-lounge-lost-substitute-points-'. date('Ymd-His') .'.json';
if (file_put_contents($backupFile, json_encode($backup)) === false)
	throw new RuntimeException('Could not write the backup to '. $backupFile);
echo "  standings saved to $backupFile\n";

lounge_lock_ratings();
foreach ($todo as $item) {
	list($correction, $row) = $item;
	$key = intval($row['privgame_key']);
	$racePoints = lounge_race_points_for(lounge_match_race_points($key), $correction['player']);
	$racePoints[$correction['race'] - 1] = $correction['points'];
	$gps = array();
	for ($from = 0; $from < count($racePoints); $from += LOUNGE_RACES_PER_GP)
		$gps[] = array_sum(array_map('intval', array_slice($racePoints, $from, LOUNGE_RACES_PER_GP)));
	if (array_sum($gps) !== ($correction['from']['final_score'] + $correction['points']))
		throw new RuntimeException("Mogi {$correction['match']}: race points do not add up to the corrected score, nothing written");

	$course = mysql_fetch_array(mysql_query('SELECT course FROM `mkmatches` WHERE link="'. $key .'" AND race="'. intval($correction['race']) .'" LIMIT 1'));
	$before = mysql_fetch_array(mysql_query(
		'SELECT pts_before+pts_inc AS pts FROM `mkmatches` WHERE link="'. $key .'" AND player="'. intval($correction['player']) .'"
		AND race<"'. intval($correction['race']) .'" ORDER BY race DESC LIMIT 1'
	));
	mysql_query('INSERT INTO `mkmatches` SET player="'. intval($correction['player']) .'", course="'. intval($course['course']) .'",
		link="'. $key .'", race="'. intval($correction['race']) .'", `rank`="'. intval($correction['rank']) .'",
		pts_before="'. ($before ? intval($before['pts']) : 0) .'", pts_inc="'. intval($correction['points']) .'"');
	mysql_query('UPDATE `mkgamerank` SET pts=pts+'. intval($correction['points']) .'
		WHERE game="'. $key .'" AND player="'. intval($correction['player']) .'"');
	mysql_query('UPDATE `mklounge_match_players` SET final_score=final_score+'. intval($correction['points'])
		. (is_null($correction['from']['gp_scores']) ? '' : ', gp_scores="'. implode('|', $gps) .'"') .'
		WHERE `match`="'. intval($correction['match']) .'" AND player="'. intval($correction['player']) .'"');
	$scores = array();
	$res = mysql_query('SELECT player, final_score FROM `mklounge_match_players` WHERE `match`="'. intval($correction['match']) .'"');
	while ($r = mysql_fetch_array($res))
		$scores[intval($r['player'])] = intval($r['final_score']);
	$ranked = array_values($scores);
	rsort($ranked);
	foreach ($scores as $playerId => $score)
		mysql_query('UPDATE `mklounge_match_players` SET final_position="'. (array_search($score, $ranked) + 1) .'"
			WHERE `match`="'. intval($correction['match']) .'" AND player="'. $playerId .'"');
	echo "  mogi {$correction['match']}: player {$correction['player']} credited {$correction['points']} point(s) for race {$correction['race']}\n";
}
lounge_recompute_season();
lounge_unlock_ratings();
