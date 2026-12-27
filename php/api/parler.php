<?php
header('Content-Type: text/plain');
require_once('../includes/session-config.php');
session_start();
$res = 1;
if (isset($_POST['msg'])) {
	include('../includes/session.php');
	if ($id) {
		include('../includes/getId.php');
		include('../includes/initdb.php');
		include('../includes/onlineUtils.php');
		require_once('../includes/chatUtils.php');
		$course = getCourse(array('check_ban' => true));
		if ($course) {
			require_once('../includes/lounge/chat.php');
			if ($loungeChat = lounge_room_chat($course, $id))
				$res = chat_post($loungeChat['course'], $id, $identifiants[0], $_POST['msg'], true);
			else {
				$courseOptions = mysql_fetch_array(mysql_query('SELECT IFNULL(g.public,m.link=0) AS public FROM `mariokart` m LEFT JOIN `mkgameoptions` g ON m.link=g.id WHERE m.id="'. $course .'"'));
				$res = chat_post($course, $id, $identifiants[0], $_POST['msg'], !$courseOptions || $courseOptions['public']);
			}
		}
		mysql_close();
	}
}
echo $res;
?>
