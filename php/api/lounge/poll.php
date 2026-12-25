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

lounge_tick();

$playerState = lounge_get_player_state($id);
$queue = lounge_get_active_queue_for_player($id, isset($_POST['queue']) ? intval($_POST['queue']) : 0);
if (!$queue) {
	echo json_encode(array('player' => $playerState, 'queue' => null));
	mysql_close();
	exit;
}

lounge_player_heartbeat($id, 0);

$response = array(
	'player' => $playerState,
	'queue' => lounge_queue_state($queue['id'], $id),
	'queues' => lounge_player_queues_summary($id)
);
// the other tiers are still open to a player until one of their lineups has gathered
if ($queue['status'] === 'open')
	$response['tiers'] = lounge_tiers_for($playerState['mmr']);
if (isset($_POST['lastmsg'])) {
	require_once('../../includes/lounge/chat.php');
	// the id only applies to the conversation it was read in, which may not be the one shown now
	$isSameChat = isset($_POST['chat']) && (intval($_POST['chat']) === intval($queue['id']));
	$response['chat'] = lounge_chat_payload($queue['id'], $id, $isSameChat ? intval($_POST['lastmsg']) : 0);
}
echo json_encode($response);
mysql_close();
