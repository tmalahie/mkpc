<?php
// Strikes become one row each so that they can expire. Every strike a player holds today gets a
// row, dated from the matching `strike` event when the event log still has it: the newest N
// events for a player holding N strikes, since a ban or a staff reset zeroed the count before
// them. A count staff raised by hand has no event behind it, and starts its month now.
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

$eventsSql =
	'SELECT e.created_at, e.queue, e.data,
		IFNULL(
			(SELECT m.id FROM `mklounge_matches` m WHERE m.privgame_key=e.privgame_key ORDER BY m.id DESC LIMIT 1),
			(SELECT m.id FROM `mklounge_matches` m WHERE m.queue=e.queue ORDER BY m.id DESC LIMIT 1)
		) AS `match`
	FROM `mklounge_events` e
	WHERE e.player=? AND e.event="strike"
	ORDER BY e.id DESC
	LIMIT ';
$insert = $dbh->prepare(
	'INSERT INTO `mklounge_strikes` (player, season, reason, `match`, queue, created_at)
	VALUES (?, ?, ?, ?, ?, IFNULL(?, NOW()))'
);
foreach ($holders as $holder) {
	$count = intval($holder['strikes']);
	$stmt = $dbh->prepare($eventsSql . $count);
	$stmt->execute(array($holder['player']));
	$events = $stmt->fetchAll(PDO::FETCH_ASSOC);
	for ($i = 0; $i < $count; $i++) {
		$event = isset($events[$i]) ? $events[$i] : null;
		$data = $event ? json_decode($event['data'], true) : null;
		$insert->execute(array(
			$holder['player'],
			$holder['season'],
			(is_array($data) && isset($data['reason'])) ? $data['reason'] : 'legacy',
			$event ? $event['match'] : null,
			$event ? $event['queue'] : null,
			$event ? $event['created_at'] : null
		));
	}
}
