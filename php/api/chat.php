<?php
include('../includes/session.php');
header('Content-Type: text/plain');
if ($id) {
	include('../includes/initdb.php');
	include('../includes/onlineUtils.php');
	require_once('../includes/chatUtils.php');
	require_once('../includes/lounge/chat.php');
	$course = getCourse();
	if ($course) {
		chat_clear_expired_mutes();
		echo '[';
		$players = mysql_query('SELECT DISTINCT j.*,v.id AS peer,v.muted,(i.ignorer IS NOT NULL) AS ignored FROM (SELECT id,nom,course FROM mkjoueurs WHERE course='.$course.' UNION SELECT j.id,j.nom,j.course FROM mkspectators s INNER JOIN mkjoueurs j ON s.player=j.id WHERE s.course='. $course .') j LEFT JOIN `mkchatvoc` v ON v.player=j.id AND v.course='.$course.' LEFT JOIN `mkignores` i ON ((i.ignored=v.player AND i.ignorer='.$id.') OR (i.ignored='.$id.' AND i.ignorer=v.player))');
		$playersData = array();
		while ($player = mysql_fetch_array($players)) {
			$playerData = array(
				'id' => +$player['id'],
				'name' => $player['nom']
			);
			if ($player['peer'])
				$playerData['peer'] = +$player['peer'];
			if ($player['muted'])
				$playerData['muted'] = 1;
			if ($player['ignored'])
				$playerData['ignored'] = 1;
			if ($player['course'] !== $course)
				$playerData['spectator'] = 1;
			$playersData[] = $playerData;
		}
		echo json_encode($playersData);
		echo ',[';
		$lastMsg = isset($_POST['lastmsg']) ? intval($_POST['lastmsg']) : 0;
		$loungeChat = lounge_room_chat($course, $id);
		$messages = $loungeChat
			? chat_messages($loungeChat['course'], $id, $lastMsg, LOUNGE_CHAT_MESSAGES, $loungeChat['since'])
			: chat_messages($course, $id, $lastMsg);
		$virgule = false;
		while ($message = mysql_fetch_array($messages)) {
			echo ($virgule ? ',':'').'["'.$message['nom'].'","'.str_replace('"','\\"',str_replace('\\','\\\\',$message['message'])).'",'.$message['id'].']';
			$virgule = true;
		}
		echo ']]';
	}
	else
		echo -1;
	mysql_close();
}
else
	echo -1;
?>