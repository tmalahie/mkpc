<?php
header('Content-Type: application/json');
include('../../includes/session.php');
session_write_close();
if (!$id) {
	echo json_encode(array('error' => 'auth'));
	exit;
}
if (!isset($_POST['player'])) {
	echo json_encode(array('error' => 'player_required'));
	exit;
}
include('../../includes/initdb.php');
include('../../includes/lounge/common.php');

$playerId = intval($_POST['player']);
$state = lounge_get_player_state($playerId);
echo json_encode(array(
	'mmr' => $state['mmr'],
	'can_play' => lounge_can_play($playerId),
	'tiers' => lounge_invite_tiers($id, $playerId)
));
mysql_close();
