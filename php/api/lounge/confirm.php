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

$queue = lounge_get_active_queue_for_player($id, isset($_POST['queue']) ? intval($_POST['queue']) : 0);
if (!$queue) {
	echo json_encode(array('queue' => null, 'queues' => array()));
	mysql_close();
	exit;
}
// the question is whether the player is there, so one answer holds for every lineup they are in
lounge_player_heartbeat($id, 0, true);
$queues = lounge_player_queues_summary($id);
if ($queues) {
	foreach ($queues as $confirmed)
		lounge_log('queue_confirmed', array('player' => $id, 'queue' => $confirmed['id']));
}
echo json_encode(array('queue' => lounge_queue_state($queue['id'], $id), 'queues' => $queues));
mysql_close();
