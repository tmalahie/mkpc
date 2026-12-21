<?php
// The Knockout challenge constraint became the Knockout value of the Game Mode constraint:
// {"type":"knockout","value":E,...} turns into {"type":"game_mode","value":2,"elims":E,...},
// or game_mode_cup on cups and multicups.
$cupGoals = array('gold_cup', 'gold_cups', 'gold_cups_n', 'pts_greater', 'pts_equals');
$challenges = $dbh->query(
	'SELECT c.id, c.data, r.type FROM `mkchallenges` c
	LEFT JOIN `mkclrace` r ON r.id=c.clist
	WHERE c.data LIKE \'%"type":"knockout"%\''
)->fetchAll(PDO::FETCH_ASSOC);
$update = $dbh->prepare('UPDATE `mkchallenges` SET data=? WHERE id=?');
foreach ($challenges as $challenge) {
	$data = json_decode($challenge['data']);
	if (!$data) continue;
	$isCup = in_array($challenge['type'], array('mkcups', 'mkmcups')) || in_array($data->goal->type, $cupGoals);
	$constraints = array();
	foreach ($data->constraints as $constraint) {
		if (in_array($constraint->type, array('game_mode', 'game_mode_cup')))
			continue;
		if ($constraint->type === 'knockout') {
			$gameMode = new stdClass();
			$gameMode->value = 2;
			$gameMode->elims = isset($constraint->value) ? intval($constraint->value) : 0;
			foreach (array('laps', 'interval') as $key) {
				if (isset($constraint->$key))
					$gameMode->$key = intval($constraint->$key);
			}
			$gameMode->type = $isCup ? 'game_mode_cup' : 'game_mode';
			$constraint = $gameMode;
		}
		$constraints[] = $constraint;
	}
	$data->constraints = $constraints;
	$update->execute(array(json_encode($data), $challenge['id']));
	echo 'Challenge '. $challenge['id'] .": knockout constraint converted\n";
}
