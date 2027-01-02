<?php
header('Content-Type: application/json');
include('../../includes/session.php');
session_write_close();
if (!$id) {
	echo json_encode(array('error' => 'auth'));
	exit;
}
include('../../includes/initdb.php');
include('../../includes/lounge/common.php');

// Without a queue, out of all of them: what a page that knows of a single one takes the answer
// to mean, and it stops answering for the others from there.
$queueId = isset($_POST['queue']) ? intval($_POST['queue']) : null;

function lounge_leave_response($playerId, $focus = 0) {
	$queue = lounge_get_active_queue_for_player($playerId, $focus);
	return array(
		'queue' => $queue ? lounge_queue_state($queue['id'], $playerId) : null,
		'queues' => lounge_player_queues_summary($playerId)
	);
}

$result = lounge_change_lineups(function() use ($id, $queueId) {
	$leaving = array();
	$wait = 0;
	$queued = lounge_player_queues_summary($id);
	if (is_null($queued))
		throw new RuntimeException('lounge: '. mysql_error());
	foreach ($queued as $queue) {
		if (!is_null($queueId) && ($queue['id'] !== $queueId))
			continue;
		if ($queue['status'] !== 'open') {
			lounge_log('leave_refused', array('player' => $id, 'queue' => $queue['id']), array('status' => $queue['status']));
			return array('error' => 'queue_locked');
		}
		// Rule 3a: 15 seconds in the list before you may leave it, so a player cannot flicker in and
		// out of a gathering lineup - MogiBot says "You can /d in 15 seconds" for the same reason.
		if ($queue['drop_seconds_left'] > 0) {
			lounge_log('leave_refused', array('player' => $id, 'queue' => $queue['id']), array('seconds_left' => $queue['drop_seconds_left']));
			$wait = max($wait, $queue['drop_seconds_left']);
		}
		$leaving[] = $queue['id'];
	}
	if ($wait)
		return array('error' => 'drop_too_soon', 'seconds_left' => $wait);
	$left = array();
	foreach ($leaving as $leftId) {
		lounge_write(
			'UPDATE `mklounge_queue_members` SET dropped_at=NOW()
			WHERE queue="'. $leftId .'" AND player="'. intval($id) .'" AND dropped_at IS NULL'
		);
		$count = lounge_active_member_count($leftId);
		lounge_log('queue_left', array('player' => $id, 'queue' => $leftId), array('players' => $count));
		lounge_update_queue_status($leftId);
		$left[$leftId] = $count;
	}
	return array('left' => $left);
});

if (isset($result['error'])) {
	echo json_encode(array_merge($result, lounge_leave_response($id, $queueId)));
	mysql_close();
	exit;
}

require_once('../../includes/lounge/discord.php');
$name = mysql_fetch_array(mysql_query('SELECT nom FROM `mkjoueurs` WHERE id="'. intval($id) .'"'));
foreach ($result['left'] as $leftId => $count) {
	lounge_discord_announce(
		$leftId,
		$name['nom'] .' has dropped from the mogi -- '. $count .' player'. (($count === 1) ? '' : 's')
	);
}

echo json_encode(array_merge(array('ok' => true), lounge_leave_response($id)));
mysql_close();
