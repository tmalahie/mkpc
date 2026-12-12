<?php
header('Content-Type: application/json');
include('../../includes/session.php');
if (!$id) {
	echo json_encode(array('error' => 'auth'));
	exit;
}
include('../../includes/initdb.php');
include('../../includes/lounge/common.php');

lounge_tick();

$playerState = lounge_get_player_state($id);
lounge_player_heartbeat($id, 0);
$state = lounge_player_queues_state($id);
$response = array_merge(array('player' => $playerState), $state);
// while every lineup is still gathering, the player may wait in other tiers as well
if ($state['queue'] && ($state['queue']['status'] === 'open'))
	$response['tiers'] = lounge_tiers_overview($playerState['mmr']);
echo json_encode($response);
mysql_close();
