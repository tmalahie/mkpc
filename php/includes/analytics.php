<?php
// Product analytics: the conventions are in .claude/docs/analytics.md.
require_once(__DIR__ .'/utilId.php');

// $playerId defaults to the player making the request. The identifiant is only known for that
// player, so an event recorded on behalf of someone else goes without one.
function track_event($event, $data = array(), $playerId = null) {
	global $id;
	$requester = isset($id) ? intval($id) : 0;
	$playerId = (null === $playerId) ? $requester : intval($playerId);
	$identifiant = ($playerId === $requester) ? analytics_identifiant() : null;
	mysql_query(
		'INSERT INTO `mkanalytics` SET event="'. mysql_real_escape_string($event) .'"'
		.',player='. ($playerId ? $playerId : 'NULL')
		.',identifiant='. (null !== $identifiant ? $identifiant : 'NULL')
		.',data="'. mysql_real_escape_string(json_encode($data ? $data : new stdClass())) .'"'
	);
}

function analytics_identifiant() {
	global $identifiants;
	if (isset($identifiants))
		return intval($identifiants[0]);
	if (empty($_COOKIE['mktoken']))
		return null;
	$tokenData = decode_mkid($_COOKIE['mktoken']);
	if ((null === $tokenData) || (strlen($tokenData) < 6))
		return null;
	return intval(unbase64(substr($tokenData, 0, 6)));
}
