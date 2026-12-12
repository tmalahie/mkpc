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

$queue = lounge_get_active_queue_for_player($id);
if (!$queue) {
	echo json_encode(array('queue' => null));
	mysql_close();
	exit;
}
mysql_query(
	'UPDATE `mklounge_queue_members` SET confirmed_at=NOW(), last_heartbeat=NOW()
	WHERE queue="'. intval($queue['id']) .'" AND player="'. intval($id) .'" AND dropped_at IS NULL'
);
lounge_log('queue_confirmed', array('player' => $id, 'queue' => $queue['id']));
echo json_encode(array('queue' => lounge_queue_state($queue['id'], $id)));
mysql_close();
