<?php
// The chat of a ranked lineup: one conversation from the queue to the results. Its messages are
// ordinary `mkchat` rows under the negative id of the queue, so the room does not copy anything,
// and the staff's tools and the existing chat's rules apply to them as they are.
require_once(__DIR__ .'/../chatUtils.php');

// how much of the conversation a player gets when they open it
define('LOUNGE_CHAT_MESSAGES', 50);
// how long the results page goes on with it once the mogi has ended
define('LOUNGE_CHAT_AFTER_MINUTES', 30);

function lounge_chat_course($queueId) {
	return -intval($queueId);
}

// The conversation of a ranked room, null for any other room. Whoever watches the mogi without
// being in it only reads what is said from the room on, never what the lineup said in its queue.
function lounge_room_chat($course, $playerId) {
	$room = mysql_fetch_array(mysql_query(
		'SELECT l.queue, l.started_at, mp.player FROM `mariokart` m
		INNER JOIN `mklounge_matches` l ON l.privgame_key=m.link
		LEFT JOIN `mklounge_match_players` mp ON mp.`match`=l.id AND mp.player="'. intval($playerId) .'"
		WHERE m.id="'. intval($course) .'" AND m.link!=0'
	));
	if (!$room)
		return null;
	return array(
		'course' => lounge_chat_course($room['queue']),
		'since' => $room['player'] ? null : $room['started_at']
	);
}

// The queue a player may talk in: one they are in right now, or with a room's key, one whose
// mogi they were in the lineup of, until a while after its end.
function lounge_chat_queue_for($playerId, $queueId, $privgameKey = 0) {
	$row = mysql_fetch_array(mysql_query($privgameKey
		? 'SELECT l.queue FROM `mklounge_matches` l
			INNER JOIN `mklounge_match_players` mp ON mp.`match`=l.id AND mp.player="'. intval($playerId) .'"
			WHERE l.privgame_key="'. intval($privgameKey) .'"
			AND (l.ended_at IS NULL OR l.ended_at > (NOW() - INTERVAL '. LOUNGE_CHAT_AFTER_MINUTES .' MINUTE))'
		: 'SELECT m.queue FROM `mklounge_queue_members` m
			INNER JOIN `mklounge_queues` q ON q.id=m.queue
				AND q.status IN ("open","locked","voting","drafting","launching","launched")
			WHERE m.queue="'. intval($queueId) .'" AND m.player="'. intval($playerId) .'" AND m.dropped_at IS NULL'
	));
	return $row ? intval($row['queue']) : 0;
}

function lounge_chat_payload($queueId, $playerId, $lastMsg) {
	$messages = array();
	$res = chat_messages(lounge_chat_course($queueId), intval($playerId), intval($lastMsg), LOUNGE_CHAT_MESSAGES);
	while ($row = mysql_fetch_array($res)) {
		$messages[] = array(
			'id' => intval($row['id']),
			'author' => intval($row['auteur']),
			'name' => $row['nom'],
			// HTML, escaped when it was sent
			'message' => $row['message']
		);
	}
	return array('id' => intval($queueId), 'since' => intval($lastMsg), 'messages' => $messages);
}

// Everyone a player may want to ignore: the lineup, and whoever spoke before leaving it.
function lounge_chat_players($queueId, $playerId) {
	$players = array();
	$res = mysql_query(
		'SELECT j.id, j.nom, (i.ignorer IS NOT NULL) AS ignored FROM (
			SELECT player FROM `mklounge_queue_members` WHERE queue="'. intval($queueId) .'" AND dropped_at IS NULL
			UNION SELECT mp.player FROM `mklounge_match_players` mp
				INNER JOIN `mklounge_matches` l ON l.id=mp.`match` WHERE l.queue="'. intval($queueId) .'"
			UNION SELECT auteur FROM `mkchat` WHERE course="'. lounge_chat_course($queueId) .'"
		) p
		INNER JOIN `mkjoueurs` j ON j.id=p.player AND j.id!="'. intval($playerId) .'"
		LEFT JOIN `mkignores` i ON i.ignored=j.id AND i.ignorer="'. intval($playerId) .'"
		ORDER BY j.nom'
	);
	while ($row = mysql_fetch_array($res))
		$players[] = array('id' => intval($row['id']), 'name' => $row['nom'], 'ignored' => (bool) intval($row['ignored']));
	return $players;
}
