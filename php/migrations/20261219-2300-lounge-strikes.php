<?php
// Strikes become one row each so that they can expire. Every strike a player holds today gets a
// row, rebuilt from what happened since the count was last reset - by a ban, an unban, or staff
// setting it by hand: the `strike` events since then, except those of a void staff refunded,
// newest first, then the strikes staff set, dated when they set them. Whatever is still missing
// has no history left and starts its month now.
$dbh->exec(
	'CREATE TABLE IF NOT EXISTS `mklounge_strikes` (
		`id` int(10) unsigned NOT NULL AUTO_INCREMENT,
		`player` int(11) NOT NULL,
		`season` int(10) unsigned NOT NULL,
		`reason` varchar(32) NOT NULL,
		`match` int(10) unsigned DEFAULT NULL,
		`queue` int(10) unsigned DEFAULT NULL,
		`added_by` int(11) DEFAULT NULL,
		`created_at` timestamp NOT NULL DEFAULT current_timestamp(),
		`cleared_at` timestamp NULL DEFAULT NULL,
		`cleared_reason` varchar(16) DEFAULT NULL,
		PRIMARY KEY (`id`),
		KEY `player` (`player`,`season`,`cleared_at`,`created_at`),
		KEY `match` (`match`,`player`)
	) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
);

$holders = $dbh->query(
	'SELECT p.player, p.season, p.strikes FROM `mklounge_players` p
	WHERE p.strikes > 0 AND NOT EXISTS (
		SELECT 1 FROM `mklounge_strikes` s WHERE s.player=p.player AND s.season=p.season
	)'
)->fetchAll(PDO::FETCH_ASSOC);

$getBan = $dbh->prepare(
	'SELECT MAX(created_at) FROM `mklounge_events` WHERE player=? AND event="banned"'
);
$getStaffReset = $dbh->prepare(
	'SELECT date, log FROM `mklogs`
	WHERE log=CONCAT("LoungeUnban ", ?) OR log LIKE CONCAT("LoungeStrikes ", ?, " %")
	ORDER BY date DESC, id DESC LIMIT 1'
);
$getEvents = $dbh->prepare(
	'SELECT created_at, queue, data, `match` FROM (
		SELECT e.id, e.created_at, e.queue, e.data,
			IFNULL(
				(SELECT m.id FROM `mklounge_matches` m WHERE m.privgame_key=e.privgame_key ORDER BY m.id DESC LIMIT 1),
				(SELECT m.id FROM `mklounge_matches` m WHERE m.queue=e.queue ORDER BY m.id DESC LIMIT 1)
			) AS `match`
		FROM `mklounge_events` e
		WHERE e.player=? AND e.event="strike" AND e.created_at > ?
	) ev
	WHERE NOT EXISTS (
		SELECT 1 FROM `mklounge_match_players` mp
		WHERE mp.`match`=ev.`match` AND mp.player=? AND mp.strike_reason LIKE "waived:%"
	)
	ORDER BY ev.id DESC'
);
$insert = $dbh->prepare(
	'INSERT INTO `mklounge_strikes` (player, season, reason, `match`, queue, created_at)
	VALUES (?, ?, ?, ?, ?, IFNULL(?, NOW()))'
);
foreach ($holders as $holder) {
	$player = $holder['player'];
	$since = '1970-01-02 00:00:00';
	$staffSet = 0;
	$getBan->execute(array($player));
	$ban = $getBan->fetchColumn();
	if ($ban)
		$since = $ban;
	$getStaffReset->execute(array($player, $player));
	$staff = $getStaffReset->fetch(PDO::FETCH_ASSOC);
	if ($staff && ($staff['date'] >= $since)) {
		$since = $staff['date'];
		if (preg_match('#^LoungeStrikes \d+ (\d+)$#', $staff['log'], $set))
			$staffSet = intval($set[1]);
	}
	$getEvents->execute(array($player, $since, $player));
	$candidates = array();
	foreach ($getEvents->fetchAll(PDO::FETCH_ASSOC) as $event) {
		$data = json_decode($event['data'], true);
		$candidates[] = array(
			(is_array($data) && isset($data['reason'])) ? $data['reason'] : 'legacy',
			$event['match'], $event['queue'], $event['created_at']
		);
	}
	for ($i = 0; $i < $staffSet; $i++)
		$candidates[] = array('staff', null, null, $since);
	for ($i = 0; $i < intval($holder['strikes']); $i++) {
		$strike = isset($candidates[$i]) ? $candidates[$i] : array('legacy', null, null, null);
		$insert->execute(array($player, $holder['season'], $strike[0], $strike[1], $strike[2], $strike[3]));
	}
}
