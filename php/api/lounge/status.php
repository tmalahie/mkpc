<?php
// The mini-player's poll: what poll.php does for the lounge page, down to the one row the
// widget shows. Every queued player browsing the site calls it, so it lets go of the session
// first and shares one tick between all of them.
header('Content-Type: application/json');
include('../../includes/session.php');
session_write_close();
if (!$id) {
	echo json_encode(array('error' => 'auth'));
	exit;
}
include('../../includes/initdb.php');
require_once('../../includes/apc.php');
include('../../includes/lounge/common.php');

if (apcu_add('lounge_widget_tick', 1, LOUNGE_WIDGET_TICK_SECONDS))
	lounge_tick();

$queues = lounge_player_queues_summary($id);
if (is_null($queues)) {
	error_log('lounge status.php: queue summary failed for player '. $id .': '. mysql_error());
	echo json_encode(array('error' => 'unavailable'));
	mysql_close();
	exit;
}
if ($queues) {
	lounge_player_heartbeat($id, LOUNGE_WIDGET_HEARTBEAT_SECONDS);
	// Once per lineup, so an AFK drop can be told apart from a widget that never ran.
	foreach ($queues as $queue) {
		if (apcu_add('lounge_widget_seen_'. $id .'_'. $queue['id'], 1, 3600))
			lounge_log('widget_polled', array('player' => $id, 'queue' => $queue['id']), array('status' => $queue['status']));
	}
}

echo json_encode(array('queues' => $queues));
mysql_close();
