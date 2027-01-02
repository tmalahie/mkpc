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

// An inviter who cannot play ranked is shown what they are missing instead of the tiers.
if (!lounge_can_play($id)) {
	$ban = lounge_player_ban($id);
	echo json_encode(array(
		'inviter_access' => array_merge(lounge_access_progress($id), array(
			'error' => lounge_entry_error($id),
			'banned_until' => $ban['until'],
			'banned_permanently' => $ban['permanent']
		))
	));
	mysql_close();
	exit;
}

$playerId = intval($_POST['player']);
$state = lounge_get_player_state($playerId);
echo json_encode(array(
	'mmr' => $state['mmr'],
	'can_play' => lounge_can_play($playerId),
	'tiers' => lounge_invite_tiers($id, $playerId)
));
mysql_close();
