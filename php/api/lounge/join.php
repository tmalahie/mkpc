<?php
header('Content-Type: application/json');
include('../../includes/session.php');
if (!$id) {
	echo json_encode(array('error' => 'auth'));
	exit;
}
include('../../includes/initdb.php');
include('../../includes/lounge/common.php');

if (!isset($_POST['tier'])) {
	echo json_encode(array('error' => 'tier_required'));
	mysql_close();
	exit;
}

$tierId = intval($_POST['tier']);
$tier = lounge_get_tier($tierId);
if (!$tier) {
	echo json_encode(array('error' => 'tier_not_found'));
	mysql_close();
	exit;
}

$accessError = lounge_access_error($id);
if ($accessError) {
	lounge_log('join_refused', array('player' => $id), array('tier' => $tierId, 'error' => $accessError));
	echo json_encode(array('error' => $accessError));
	mysql_close();
	exit;
}

$playerState = lounge_get_player_state($id);
if ($playerState['banned_until']) {
	lounge_log('join_refused', array('player' => $id), array('tier' => $tierId, 'error' => 'banned'));
	echo json_encode(array('error' => 'banned', 'banned_until' => $playerState['banned_until']));
	mysql_close();
	exit;
}

if (!lounge_tier_eligible($tier, $playerState['mmr'])) {
	lounge_log('join_refused', array('player' => $id), array('tier' => $tierId, 'error' => 'not_eligible', 'mmr' => $playerState['mmr']));
	echo json_encode(array('error' => 'not_eligible'));
	mysql_close();
	exit;
}

// Two sessions of one account joining at once would both pass the checks below, and a lineup
// locking meanwhile would miss the membership it is meant to take back: see LOUNGE_QUEUES_LOCK.
lounge_get_lock('mkpc-lounge-join-'. intval($id));
lounge_get_lock(LOUNGE_QUEUES_LOCK);
$joinError = lounge_join_error($id, $tierId);
if ($joinError) {
	mysql_query('SELECT RELEASE_LOCK("'. LOUNGE_QUEUES_LOCK .'")');
	mysql_query('SELECT RELEASE_LOCK("mkpc-lounge-join-'. intval($id) .'")');
	lounge_log('join_refused', array('player' => $id), array('tier' => $tierId, 'error' => $joinError));
	echo json_encode(array('error' => $joinError));
	mysql_close();
	exit;
}

mysql_query('START TRANSACTION');

// A locked lineup is still gathering - the lock window exists so the rest of the mogi can
// join before the vote - so it takes newcomers right up to the maximum. Only a full lineup,
// or one that has started voting, sends the next player to a queue of their own.
$existing = mysql_fetch_array(mysql_query(
	'SELECT q.id FROM `mklounge_queues` q
	WHERE q.tier="'. intval($tierId) .'"
	AND q.season="'. LOUNGE_CURRENT_SEASON .'"
	AND q.status IN ("open","locked")
	AND (
		SELECT COUNT(*) FROM `mklounge_queue_members` m
		WHERE m.queue=q.id AND m.dropped_at IS NULL
	) < '. intval(lounge_setting('ready_threshold')) .'
	ORDER BY q.id LIMIT 1 FOR UPDATE'
));

if ($existing) {
	$queueId = intval($existing['id']);
} else {
	mysql_query(
		'INSERT INTO `mklounge_queues` (season, tier, status)
		VALUES ("'. LOUNGE_CURRENT_SEASON .'", "'. intval($tierId) .'", "open")'
	);
	$queueId = intval(mysql_insert_id());
}

$perso = isset($_POST['perso']) ? preg_replace('#[^\w\-]#', '', $_POST['perso']) : '';
$persoValue = strlen($perso) ? '"'. mysql_real_escape_string($perso) .'"' : 'NULL';

mysql_query(
	'INSERT INTO `mklounge_queue_members` (queue, player, joined_at, last_heartbeat, confirmed_at, perso)
	VALUES ("'. $queueId .'", "'. intval($id) .'", NOW(), NOW(), NOW(), '. $persoValue .')
	ON DUPLICATE KEY UPDATE dropped_at=NULL, last_heartbeat=NOW(), confirmed_at=NOW(), perso='. $persoValue
);
// one "still there?" answers for every lineup the player waits in
mysql_query(
	'UPDATE `mklounge_queue_members` m
	INNER JOIN `mklounge_queues` q ON q.id=m.queue AND q.status IN ("open","locked")
	SET m.confirmed_at=NOW(), m.last_heartbeat=NOW()
	WHERE m.player="'. intval($id) .'" AND m.dropped_at IS NULL'
);

mysql_query('COMMIT');

$count = lounge_active_member_count($queueId);
lounge_log('queue_joined', array('player' => $id, 'queue' => $queueId), array('tier' => $tierId, 'players' => $count, 'mmr' => $playerState['mmr']));
$dropped = lounge_update_queue_status_locked($queueId);
mysql_query('SELECT RELEASE_LOCK("'. LOUNGE_QUEUES_LOCK .'")');
mysql_query('SELECT RELEASE_LOCK("mkpc-lounge-join-'. intval($id) .'")');
lounge_announce_matched_elsewhere($dropped);

lounge_notify_queue_join($queueId, $id);

require_once('../../includes/lounge/discord.php');
$name = mysql_fetch_array(mysql_query('SELECT nom FROM `mkjoueurs` WHERE id="'. intval($id) .'"'));
lounge_discord_announce(
	$queueId,
	$name['nom'] .' has joined the mogi -- '. $count .' player'. (($count === 1) ? '' : 's'),
	lounge_discord_claim_threshold_ping($queueId, $count)
);

echo json_encode(lounge_player_queues_state($id));
mysql_close();
