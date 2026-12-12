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
	echo json_encode(array('error' => 'unavailable'));
	mysql_close();
	exit;
}
if ($queues)
	lounge_player_heartbeat($id, LOUNGE_WIDGET_HEARTBEAT_SECONDS);

echo json_encode(array('queues' => $queues));
mysql_close();
