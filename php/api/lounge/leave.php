<?php
header('Content-Type: application/json');
include('../../includes/session.php');
if (!$id) {
	echo json_encode(array('error' => 'auth'));
	exit;
}
include('../../includes/initdb.php');
include('../../includes/lounge/common.php');

// One lineup when it is named, otherwise every lineup the player waits in.
$res = mysql_query(
	'SELECT q.id, q.status,
		GREATEST(0, UNIX_TIMESTAMP(m.joined_at) + '. intval(lounge_setting('drop_delay_seconds')) .'
			- UNIX_TIMESTAMP(NOW())) AS wait
	FROM `mklounge_queue_members` m
	INNER JOIN `mklounge_queues` q ON q.id=m.queue
		AND q.status IN ("open","locked","voting","drafting","launching","launched")
	WHERE m.player="'. intval($id) .'" AND m.dropped_at IS NULL'
	. (isset($_POST['queue']) ? ' AND q.id="'. intval($_POST['queue']) .'"' : '')
);
$queues = array();
while ($row = mysql_fetch_array($res))
	$queues[] = $row;
if (!$queues) {
	echo json_encode(array_merge(array('ok' => true), lounge_player_queues_state($id)));
	mysql_close();
	exit;
}

foreach ($queues as $queue) {
	if ($queue['status'] !== 'open') {
		lounge_log('leave_refused', array('player' => $id, 'queue' => $queue['id']), array('status' => $queue['status']));
		echo json_encode(array_merge(array('error' => 'queue_locked'), lounge_player_queues_state($id)));
		mysql_close();
		exit;
	}
}

// Rule 3a: 15 seconds in the list before you may leave it, so a player cannot flicker in and
// out of a gathering lineup - MogiBot says "You can /d in 15 seconds" for the same reason.
foreach ($queues as $queue) {
	if (intval($queue['wait']) > 0) {
		lounge_log('leave_refused', array('player' => $id, 'queue' => $queue['id']), array('seconds_left' => intval($queue['wait'])));
		echo json_encode(array_merge(array(
			'error' => 'drop_too_soon',
			'seconds_left' => intval($queue['wait'])
		), lounge_player_queues_state($id)));
		mysql_close();
		exit;
	}
}

require_once('../../includes/lounge/discord.php');
$name = mysql_fetch_array(mysql_query('SELECT nom FROM `mkjoueurs` WHERE id="'. intval($id) .'"'));
foreach ($queues as $queue) {
	// the lineup may have locked since it was read
	$q = mysql_query(
		'UPDATE `mklounge_queue_members` m
		INNER JOIN `mklounge_queues` q ON q.id=m.queue AND q.status="open"
		SET m.dropped_at=NOW()
		WHERE m.queue="'. intval($queue['id']) .'" AND m.player="'. intval($id) .'"
		AND m.dropped_at IS NULL'
	);
	if (!mysql_affected_rows())
		continue;
	$count = lounge_active_member_count($queue['id']);
	lounge_log('queue_left', array('player' => $id, 'queue' => $queue['id']), array('players' => $count));

	lounge_update_queue_status($queue['id']);

	lounge_discord_announce(
		$queue['id'],
		$name['nom'] .' has dropped from the mogi -- '. $count .' player'. (($count === 1) ? '' : 's')
	);
}

echo json_encode(array_merge(array('ok' => true), lounge_player_queues_state($id)));
mysql_close();
