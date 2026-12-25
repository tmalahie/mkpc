<?php
// The online chat's rules, shared by the game rooms (chat.php, parler.php) and the ranked lounge.
// A conversation is the `course` its messages carry in `mkchat`: a room's id, or for a mogi the
// negative id of its queue (lounge_chat_course()), which it keeps from the lineup to the results.

function chat_messages($course, $playerId, $lastMsg, $limit=10, $since=null) {
	return mysql_query('SELECT * FROM (SELECT c.id,j.nom,c.auteur,c.message FROM `mkchat` c INNER JOIN `mkjoueurs` j ON j.id=c.auteur LEFT JOIN `mkignores` i ON i.ignored=c.auteur AND i.ignorer='.$playerId.' WHERE c.course='.$course.' AND i.ignorer IS NULL AND j.banned=0 AND c.id>'.$lastMsg.($since ? ' AND c.date>"'.$since.'"' : '').' ORDER BY c.id DESC LIMIT '.$limit.') t ORDER BY t.id');
}

function chat_clear_expired_mutes() {
	mysql_query('DELETE FROM mkmuted WHERE end_date<=NOW()');
}

// $msg comes escaped, straight from $_POST. Returns 1 when sent, or why it was not: -1 for an
// inappropriate word, -2 for spam, -3 when too long, -4 when muted.
function chat_post($course, $playerId, $identifiant, $msg, $isPublic) {
	$log = function($resultCode, $msgId) use ($course, $playerId, $msg) {
		mysql_query('INSERT IGNORE INTO mkbadmsglog SET player='.$playerId.', course='.$course.', chat='.$msgId.', message="'. $msg .'", code="'. $resultCode .'"');
	};
	$isMuted = mysql_fetch_array(mysql_query('SELECT player FROM mkmuted WHERE player="'. $playerId .'" OR identifiant="'. $identifiant .'"'));
	if ($isMuted)
		return -4;
	$shouldLog = false;
	if ($isPublic) {
		if (strlen($msg) > 255) {
			$log(-3, 0);
			return -3;
		}
		require_once(__DIR__ .'/utils-blacklist.php');
		if ($badWord = matchChatBlacklist($msg)) {
			switch ($badWord['action']) {
			case 'mute':
				$date = new \DateTime('+10 minutes');
				mysql_query("INSERT IGNORE INTO mkmuted SET player=$playerId,end_date='". $date->format('Y-m-d H:i:s') ."'");
				$log(-1, 0);
				return -1;
			case 'block':
				$log(-1, 0);
				return -1;
			case 'none':
				$shouldLog = true;
				break;
			}
		}
		$getRecentMsgs = mysql_fetch_array(mysql_query('SELECT COUNT(*) AS nb FROM mkchat WHERE course="'. $course .'" AND auteur="'. $playerId .'" AND date>NOW() - INTERVAL 10 SECOND'));
		if ($getRecentMsgs['nb'] >= 5) {
			$log(-2, 0);
			return -2;
		}
	}
	$msg = htmlentities($msg, ENT_QUOTES|ENT_SUBSTITUTE|ENT_HTML401);
	$msg = preg_replace('#((https?|ftp|gopher|telnet|ms-help)://[\w\d:\#@%/;$()~_?\+\-=\\\.&]*)#', '<a href="$0" class="chatLink" target="_blank" rel="noopener noreferrer">$0</a>', $msg);
	mysql_query("INSERT INTO `mkchat` VALUES(null, $course, $playerId, '$msg',null)");
	if ($shouldLog) {
		$msgId = mysql_insert_id();
		if ($msgId)
			$log(-1, $msgId);
	}
	return 1;
}
