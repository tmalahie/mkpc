<?php
// Usage history of online mode, kept to measure how players move between worldwide, private
// links and ranked: who raced in each race, and how long each search for a room took.

// The search screen polls getCourse.php about once a second, and a background tab can slow
// that to once a minute. A poll this soon after the previous one is the same search.
define('ONLINE_SEARCH_GAP_SECONDS', 90);

function online_search_poll($playerId, $cup, $mode, $link) {
	$playerId = intval($playerId);
	$filter = 'player='. $playerId .' AND cup='. intval($cup) .' AND mode='. intval($mode) .' AND link='. intval($link);
	$open = mysql_fetch_array(mysql_query(
		'SELECT id FROM `mkonlinesearches` WHERE '. $filter .' AND found_at IS NULL
		AND last_poll_at>=NOW()-INTERVAL '. ONLINE_SEARCH_GAP_SECONDS .' SECOND ORDER BY id DESC LIMIT 1'
	));
	if ($open) {
		mysql_query('UPDATE `mkonlinesearches` SET last_poll_at=NOW(),polls=polls+1 WHERE id='. $open['id']);
		return intval($open['id']);
	}
	mysql_query('INSERT INTO `mkonlinesearches` SET '. str_replace(' AND ', ',', $filter));
	return intval(mysql_insert_id());
}

function online_search_found($searchId, $asSpectator) {
	if (!$searchId)
		return;
	mysql_query(
		'UPDATE `mkonlinesearches` s INNER JOIN `mkjoueurs` j ON j.id=s.player
		SET s.found_at=NOW(),s.last_poll_at=NOW(),s.course=NULLIF(j.course,0),s.spectator='. ($asSpectator ? 1:0) .'
		WHERE s.id='. intval($searchId)
	);
}

// Several requests can start the same race at once; the lock keeps it to one row.
function online_race_log($course, $playerIds) {
	require_once(__DIR__ .'/apc.php');
	$course = intval($course);
	if (!$playerIds || !apcu_add("online.race.log.$course", 1, 10))
		return;
	mysql_query(
		'INSERT INTO `mkonlineraces` (course,cup,mode,link,players)
		SELECT id,cup,mode,link,'. count($playerIds) .' FROM `mariokart` WHERE id='. $course
	);
	$raceId = intval(mysql_insert_id());
	if (!$raceId)
		return;
	$rows = array();
	foreach ($playerIds as $playerId)
		$rows[] = '('. $raceId .','. intval($playerId) .')';
	mysql_query('INSERT IGNORE INTO `mkonlineraceplayers` (race,player) VALUES '. implode(',', $rows));
}
