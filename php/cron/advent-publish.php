<?php
// Publishes the day's advent calendar challenge when its author hasn't done it yet: wins only count
// once a challenge is active. Its track is published too if advent-selected-challenges.php gives it
// a name and an author:
//   $adventTracks = array(24 => array('name' => 'Christmas Rally', 'author' => 'MKPC Validator Team'));
// Only the current day is handled, so that a challenge withdrawn after its day isn't brought back.
require_once(__DIR__ .'/bootstrap.php');
$id = null;
$language = 1;
require_once(__DIR__ .'/../includes/utils-challenges.php');
require_once(__DIR__ .'/../includes/utils-publishers.php');
require_once(__DIR__ .'/../includes/advent-topic.php');

// The member the publication is attributed to, as if they had clicked "publish" themselves:
// whoever submitted the challenge, or else the first of its team to have proven it.
function getAdventPublisher($challengeId) {
	if ($publishers = getPublishers('mkchallenges', $challengeId))
		return $publishers['last_editor'];
	$creator = mysql_fetch_array(mysql_query('SELECT player FROM mkclwin WHERE challenge="'. $challengeId .'" AND creator=1 ORDER BY id LIMIT 1'));
	return $creator ? $creator['player'] : null;
}
function publishAdventTrack($type, $trackId, $trackInfo) {
	global $dbh, $id;
	$linkTypes = array('circuits' => 1, 'arenes' => 2);
	if (!isset($linkTypes[$type]))
		return;
	$track = mysql_fetch_array(mysql_query('SELECT publication_date FROM `'. $type .'` WHERE id="'. $trackId .'"'));
	if (!$track)
		throw new Exception("track $type $trackId not found");
	if ($track['publication_date'])
		return;
	if (empty($trackInfo['name']) || empty($trackInfo['author'])) {
		fwrite(STDERR, "advent-publish: track $type $trackId is not published and has no name and author in \$adventTracks, left as is\n");
		return;
	}
	$publish = $dbh->prepare('UPDATE `'. $type .'` SET nom=?,auteur=?,publication_date=CURRENT_TIMESTAMP() WHERE id=? AND publication_date IS NULL');
	$publish->execute(array($trackInfo['name'], $trackInfo['author'], $trackId));
	if (!$publish->rowCount())
		return;
	if ($id) {
		mysql_query('INSERT INTO `mknotifs` (type,user,link) SELECT "follower_circuit",follower,"'. $linkTypes[$type] .','. $trackId .'" FROM `mkfollowusers` WHERE followed="'. $id .'"');
		recordPublisher($type, $trackId, $id);
	}
	echo "advent-publish: published track $type $trackId\n";
}

exit(cron_job('advent-publish', function() use ($adventYear, $adventNow, $adventDay, $language) {
	global $id;
	if (!$adventDay || ($adventDay > 24) || ($adventNow->format('Y') != $adventYear))
		return;
	if (!(include(__DIR__ .'/../includes/advent-selected-challenges.php')))
		throw new Exception('advent-selected-challenges.php is missing');
	if (empty($selectedChallenges[$adventDay]))
		throw new Exception("no challenge set for day $adventDay");
	$challengeId = intval($selectedChallenges[$adventDay]);
	$challenge = mysql_fetch_array(mysql_query('SELECT c.id,c.status,c.difficulty,l.type,l.circuit FROM mkchallenges c INNER JOIN mkclrace l ON l.id=c.clist WHERE c.id="'. $challengeId .'"'));
	if (!$challenge)
		throw new Exception("day $adventDay: challenge $challengeId not found");
	if (!$challenge['type'])
		throw new Exception("day $adventDay: challenge $challengeId is not attached to a track");
	if (!in_array($challenge['status'], array('pending_publication', 'pending_moderation', 'active')))
		throw new Exception("day $adventDay: challenge $challengeId is ". $challenge['status'] .", it can't be published");
	$id = getAdventPublisher($challengeId);
	publishAdventTrack($challenge['type'], $challenge['circuit'], isset($adventTracks[$adventDay]) ? $adventTracks[$adventDay] : null);
	if ('active' === $challenge['status'])
		return;
	if (activateChallenge($challenge) && $id)
		recordPublisher('mkchallenges', $challengeId, $id);
	$published = mysql_fetch_array(mysql_query('SELECT status FROM mkchallenges WHERE id="'. $challengeId .'"'));
	if ('active' !== $published['status'])
		throw new Exception("day $adventDay: challenge $challengeId could not be published");
	echo "advent-publish: day $adventDay, published challenge $challengeId\n";
}));
