<?php
// Analytics events of online mode: how long players wait for a room, and who races in each race.
require_once(__DIR__ .'/analytics.php');

// The search screen polls getCourse.php about once a second, and a background tab can slow
// that to once a minute. A poll this soon after the previous one continues the same search.
define('ONLINE_SEARCH_GAP_MS', 90000);

function track_online_search_poll($cup, $mode, $link) {
	$now = round(microtime(true)*1000);
	$params = array('cup' => intval($cup), 'mode' => intval($mode), 'link' => intval($link));
	$search = isset($_SESSION['online_search']) ? $_SESSION['online_search'] : null;
	if (!$search || ($search['params'] !== $params) || ($now - $search['last_poll'] > ONLINE_SEARCH_GAP_MS)) {
		$search = array('params' => $params, 'started' => $now, 'polls' => 0);
		track_event('online_search_started', $params);
	}
	$search['polls']++;
	$search['last_poll'] = $now;
	$_SESSION['online_search'] = $search;
}

function track_online_search_found($course, $asSpectator) {
	if (empty($_SESSION['online_search']))
		return;
	$search = $_SESSION['online_search'];
	unset($_SESSION['online_search']);
	track_event('online_search_found', $search['params'] + array(
		'wait_ms' => round(microtime(true)*1000) - $search['started'],
		'polls' => $search['polls'],
		'course' => intval($course),
		'spectator' => $asSpectator ? 1 : 0
	));
}

// Several requests can start the same race at once; the lock keeps it to one event per player.
function track_online_race_played($course, $raceTime, $playerIds) {
	require_once(__DIR__ .'/apc.php');
	$course = intval($course);
	if (!$playerIds || !apcu_add("online.race.track.$course", 1, 10))
		return;
	$room = mysql_fetch_array(mysql_query('SELECT cup,mode,link FROM `mariokart` WHERE id='. $course));
	if (!$room)
		return;
	$data = array(
		'course' => $course,
		'race_time' => intval($raceTime),
		'cup' => intval($room['cup']),
		'mode' => intval($room['mode']),
		'link' => intval($room['link']),
		'players' => count($playerIds)
	);
	foreach ($playerIds as $playerId)
		track_event('online_race_played', $data, $playerId);
}
