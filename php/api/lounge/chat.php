<?php
// The lineup's chat, where poll.php does not carry it: sending a message, following the
// conversation on the results page, and listing who can be ignored.
header('Content-Type: application/json');
include('../../includes/session.php');
if (!$id) {
	echo json_encode(array('error' => 'auth'));
	exit;
}
if (isset($_POST['msg']))
	include('../../includes/getId.php');
session_write_close();
include('../../includes/initdb.php');
require_once('../../includes/lounge/chat.php');

$queueId = lounge_chat_queue_for(
	$id,
	isset($_POST['queue']) ? intval($_POST['queue']) : 0,
	isset($_POST['key']) ? intval($_POST['key']) : 0
);
if (!$queueId) {
	echo json_encode(array('chat' => null));
	mysql_close();
	exit;
}

$response = array();
if (isset($_POST['msg']) && strlen($_POST['msg'])) {
	chat_clear_expired_mutes();
	$allowed = mysql_fetch_array(mysql_query('SELECT nom FROM `mkjoueurs` WHERE id="'. intval($id) .'" AND banned=0'));
	if ($allowed) {
		$response['name'] = $allowed['nom'];
		$response['sent'] = chat_post(lounge_chat_course($queueId), intval($id), $identifiants[0], $_POST['msg'], true);
	}
}
$response['chat'] = lounge_chat_payload($queueId, $id, isset($_POST['lastmsg']) ? intval($_POST['lastmsg']) : 0);
if (isset($_POST['players']))
	$response['players'] = lounge_chat_players($queueId, $id);
echo json_encode($response);
mysql_close();
