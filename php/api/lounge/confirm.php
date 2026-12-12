<?php
header('Content-Type: application/json');
include('../../includes/session.php');
if (!$id) {
	echo json_encode(array('error' => 'auth'));
	exit;
}
include('../../includes/initdb.php');
include('../../includes/lounge/common.php');

$state = lounge_player_queues_state($id);
if (!$state['queue']) {
	echo json_encode($state);
	mysql_close();
	exit;
}
// one answer for every lineup the player waits in
mysql_query(
	'UPDATE `mklounge_queue_members` m
	INNER JOIN `mklounge_queues` q ON q.id=m.queue
		AND q.status IN ("open","locked","voting","drafting","launching","launched")
	SET m.confirmed_at=NOW(), m.last_heartbeat=NOW()
	WHERE m.player="'. intval($id) .'" AND m.dropped_at IS NULL'
);
foreach ($state['queues'] as $queue)
	lounge_log('queue_confirmed', array('player' => $id, 'queue' => $queue['id']));
echo json_encode(lounge_player_queues_state($id));
mysql_close();
