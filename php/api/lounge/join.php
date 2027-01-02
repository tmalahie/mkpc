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
	echo json_encode(array('error' => 'banned', 'banned_until' => $playerState['banned_until'], 'banned_permanently' => $playerState['banned_permanently']));
	mysql_close();
	exit;
}

if (!lounge_tier_eligible($tier, $playerState['mmr'])) {
	lounge_log('join_refused', array('player' => $id), array('tier' => $tierId, 'error' => 'not_eligible', 'mmr' => $playerState['mmr']));
	echo json_encode(array('error' => 'not_eligible'));
	mysql_close();
	exit;
}

$perso = isset($_POST['perso']) ? preg_replace('#[^\w\-]#', '', $_POST['perso']) : '';

$joined = lounge_change_lineups(function() use ($id, $tierId, $perso, $playerState) {
	$queued = lounge_player_queues_summary($id);
	if (is_null($queued))
		throw new RuntimeException('lounge: '. mysql_error());
	foreach ($queued as $queue) {
		if (($queue['status'] !== 'open') || ($queue['tier'] === $tierId)) {
			lounge_log('join_refused', array('player' => $id), array('tier' => $tierId, 'error' => 'already_queued', 'queue' => $queue['id']));
			return array('error' => 'already_queued', 'queue' => $queue['id']);
		}
	}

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
		ORDER BY q.id LIMIT 1'
	));

	if ($existing) {
		$queueId = intval($existing['id']);
	} else {
		lounge_write(
			'INSERT INTO `mklounge_queues` (season, tier, status)
			VALUES ("'. LOUNGE_CURRENT_SEASON .'", "'. intval($tierId) .'", "open")'
		);
		$queueId = intval(mysql_insert_id());
	}

	// joining another tier from a page that does not know the character picked for the first
	if (!strlen($perso) && $queued) {
		$member = mysql_fetch_array(mysql_query(
			'SELECT perso FROM `mklounge_queue_members`
			WHERE queue="'. $queued[0]['id'] .'" AND player="'. intval($id) .'"'
		));
		$perso = (string) $member['perso'];
	}
	$persoValue = strlen($perso) ? '"'. mysql_real_escape_string($perso) .'"' : 'NULL';

	lounge_write(
		'INSERT INTO `mklounge_queue_members` (queue, player, joined_at, last_heartbeat, confirmed_at, perso)
		VALUES ("'. $queueId .'", "'. intval($id) .'", NOW(), NOW(), NOW(), '. $persoValue .')
		ON DUPLICATE KEY UPDATE dropped_at=NULL, joined_at=NOW(), last_heartbeat=NOW(), confirmed_at=NOW(), perso='. $persoValue
	);
	// picking one more tier is an answer to "still there?" in the others
	lounge_player_heartbeat($id, 0, true);

	$count = lounge_active_member_count($queueId);
	lounge_log('queue_joined', array('player' => $id, 'queue' => $queueId), array('tier' => $tierId, 'players' => $count, 'mmr' => $playerState['mmr']));
	lounge_update_queue_status($queueId);
	return array('queue' => $queueId, 'players' => $count);
});

if (isset($joined['error'])) {
	echo json_encode(array('error' => $joined['error'], 'queue' => lounge_queue_state($joined['queue'], $id)));
	mysql_close();
	exit;
}
$queueId = $joined['queue'];
$count = $joined['players'];

lounge_notify_queue_join($queueId, $id);

require_once('../../includes/lounge/discord.php');
$name = mysql_fetch_array(mysql_query('SELECT nom FROM `mkjoueurs` WHERE id="'. intval($id) .'"'));
lounge_discord_announce(
	$queueId,
	$name['nom'] .' has joined the mogi -- '. $count .' player'. (($count === 1) ? '' : 's'),
	lounge_discord_claim_threshold_ping($queueId, $count)
);

echo json_encode(array(
	'queue' => lounge_queue_state($queueId, $id),
	'queues' => lounge_player_queues_summary($id)
));
mysql_close();
