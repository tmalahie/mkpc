<?php
// Notifications into the CT Lounge Discord. The ladder lives there, and staff want it to keep
// working as the place you find out a mogi is gathering even though queueing itself has moved
// to the site.
//
// Credentials come from php/includes/config/discord.php, which is never committed. With no
// config the whole module turns into a no-op, so a fresh checkout and CI behave as if Discord
// did not exist.
function lounge_discord_config() {
	static $config = null;
	if (!is_null($config))
		return $config;
	$config = array();
	$path = dirname(__DIR__) .'/config/discord.php';
	// A config the web user cannot read looks exactly like no config at all, and the module
	// is built to go quiet rather than break a mogi - so the one case worth a noise is the
	// file being there and unreadable, which is a deploy that dropped its permissions.
	if (file_exists($path) && !is_readable($path))
		error_log('lounge: '. $path .' exists but is not readable, Discord stays off');
	if (is_readable($path)) {
		include($path);
		$config = array(
			'token' => isset($loungeDiscordToken) ? $loungeDiscordToken : '',
			'mllu' => isset($loungeDiscordMlluChannel) ? $loungeDiscordMlluChannel : '',
			'tiers' => isset($loungeDiscordTierChannels) ? $loungeDiscordTierChannels : array()
		);
	}
	return $config;
}

function lounge_discord_tier_channel($tierCode) {
	$config = lounge_discord_config();
	return isset($config['tiers'][$tierCode]) ? $config['tiers'][$tierCode] : '';
}

function lounge_discord_mllu_channel() {
	$config = lounge_discord_config();
	return isset($config['mllu']) ? $config['mllu'] : '';
}

// Every outgoing message is recorded whether or not it is actually sent. It doubles as the
// audit trail staff will want when a ping did not arrive, and as the seam the tests assert
// on - they run with discord_enabled off, so nothing leaves the machine.
function lounge_discord_record($channel, $content, $messageId, $action) {
	mysql_query(
		'INSERT INTO `mklounge_discord_log` (channel, content, message_id, action)
		VALUES ("'. mysql_real_escape_string($channel) .'",
			"'. mysql_real_escape_string($content) .'",
			"'. mysql_real_escape_string((string) $messageId) .'",
			"'. mysql_real_escape_string($action) .'")'
	);
}

// Discord can take seconds to answer, and nearly every caller is a player's request - a join, a
// vote, a draft pick, a lounge poll - holding a php-fpm worker and the player's session while it
// waits. So the entry points below queue themselves and run once the response has gone out,
// with the session released. The cron has nobody waiting on it and runs them where they stand:
// work left for its shutdown would escape the lock that keeps two runs from overlapping.
function lounge_discord_defer($function, $args) {
	global $loungeDiscordPending, $loungeDiscordFlushing;
	if ((PHP_SAPI === 'cli') || !empty($loungeDiscordFlushing))
		return false;
	if (!isset($loungeDiscordPending)) {
		$loungeDiscordPending = array();
		register_shutdown_function('lounge_discord_flush');
	}
	$loungeDiscordPending[] = array($function, $args);
	return true;
}

function lounge_discord_flush() {
	global $loungeDiscordPending, $loungeDiscordFlushing;
	if (session_status() === PHP_SESSION_ACTIVE)
		session_write_close();
	ignore_user_abort(true);
	if (function_exists('fastcgi_finish_request'))
		fastcgi_finish_request();
	$loungeDiscordFlushing = true;
	while ($call = array_shift($loungeDiscordPending))
		call_user_func_array($call[0], $call[1]);
	$loungeDiscordFlushing = false;
}

// Discord is on the far side of the internet, so it gets a short leash and every failure is
// swallowed: a lounge that stops working because Discord is down would be a worse outcome than
// a missing notification.
function lounge_discord_call($method, $path, $payload = null) {
	if (!lounge_setting('discord_enabled'))
		return null;
	// Dry run still builds and records every message, it just never sends one. The tests run
	// with it on - a suite that pinged @here in a staff channel on every run would be worse
	// than no coverage - and staff can use it to rehearse without waking the server. Sending
	// nothing, it needs no token either, so a config holding only channel ids is enough for it.
	if (lounge_setting('discord_dry_run')) {
		return (($method === 'POST') || ($method === 'PATCH'))
			? array('id' => (string) mt_rand(100000000, 999999999))
			: null;
	}
	$config = lounge_discord_config();
	if (empty($config['token']))
		return null;
	$ch = curl_init('https://discord.com/api/v10'. $path);
	curl_setopt($ch, CURLOPT_CUSTOMREQUEST, $method);
	curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
	curl_setopt($ch, CURLOPT_TIMEOUT, 5);
	curl_setopt($ch, CURLOPT_CONNECTTIMEOUT, 3);
	$headers = array('Authorization: Bot '. $config['token']);
	if (!is_null($payload)) {
		$headers[] = 'Content-Type: application/json';
		curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($payload));
	}
	curl_setopt($ch, CURLOPT_HTTPHEADER, $headers);
	$body = curl_exec($ch);
	$status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
	$curlError = curl_error($ch);
	curl_close($ch);
	if (($status < 200) || ($status >= 300)) {
		lounge_log('discord_failed', array(), array(
			'method' => $method, 'path' => $path, 'status' => $status,
			'error' => $curlError ? $curlError : substr((string) $body, 0, 300)
		));
		return null;
	}
	return json_decode($body, true);
}

// $ping is the "@here +3" line: passing it is what makes the message notify, and leaving it
// out is what keeps the other updates quiet.
function lounge_discord_post($channel, $content, $ping = false) {
	if (!$channel)
		return null;
	$payload = array(
		'content' => $content,
		// SUPPRESS_EMBEDS: the lineup links one profile per player, and Discord would
		// unfurl every one of them into a card below the message.
		'flags' => 4,
		'allowed_mentions' => array('parse' => $ping ? array('everyone') : array())
	);
	$res = lounge_discord_call('POST', '/channels/'. $channel .'/messages', $payload);
	$messageId = ($res && isset($res['id'])) ? $res['id'] : '';
	lounge_discord_record($channel, $content, $messageId, 'post');
	return $messageId;
}

function lounge_discord_edit($channel, $messageId, $content) {
	if (!$channel || !$messageId)
		return false;
	$res = lounge_discord_call(
		'PATCH', '/channels/'. $channel .'/messages/'. $messageId,
		array('content' => $content, 'flags' => 4)
	);
	lounge_discord_record($channel, $content, $messageId, 'edit');
	return (bool) $res;
}

function lounge_state_get($name) {
	$row = mysql_fetch_array(mysql_query(
		'SELECT value FROM `mklounge_state` WHERE name="'. mysql_real_escape_string($name) .'"'
	));
	return $row ? $row['value'] : null;
}

function lounge_state_set($name, $value) {
	mysql_query(
		'INSERT INTO `mklounge_state` (name, value)
		VALUES ("'. mysql_real_escape_string($name) .'", "'. mysql_real_escape_string($value) .'")
		ON DUPLICATE KEY UPDATE value="'. mysql_real_escape_string($value) .'"'
	);
}

// "@here +3" means "three more needed": to reach the minimum while the lineup is still
// gathering, and to fill it once the mogi is already going to happen. That is the reading of
// Fways' worked examples, where 1/2/3 players ask for +3/+2/+1 and 4 players asks for +4.
// The threshold pings therefore read +4 at the minimum and +1 one short of full; the
// 30-minute reminder can still fire below the minimum.
function lounge_discord_ping_line($playerCount, $minPlayers, $maxPlayers) {
	$needed = ($playerCount < $minPlayers)
		? ($minPlayers - $playerCount)
		: ($maxPlayers - $playerCount);
	if ($needed < 1)
		return '';
	return '@here +'. $needed;
}

// A relative Discord timestamp rather than a rendered clock, so the countdown keeps ticking
// in everyone's client instead of freezing until the next edit.
function lounge_discord_countdown($seconds) {
	return '<t:'. (time() + max(0, intval($seconds))) .':R>';
}

// Discord readers are one click from the site this way. Hardcoded rather than derived from
// the request, the way the rest of the codebase writes its absolute URLs: a link posted to
// Discord has to point at production wherever it was rendered.
function lounge_discord_player_link($member) {
	return '['. $member['name'] .'](https://mkpc.malahieude.net/profil.php?id='. intval($member['id']) .')';
}

// The list Fways specified: a header, the lineup with everyone's rating, then whichever of the
// ping and the countdown apply.
function lounge_discord_mogi_list($queue, $event = '', $ping = '') {
	$lines = array();
	if ($event)
		$lines[] = $event;
	$lines[] = '`Mogi List`';
	foreach ($queue['members'] as $i => $member)
		$lines[] = '`'. ($i + 1) .'.` '. lounge_discord_player_link($member) .' (MMR: '. $member['mmr'] .')';

	$count = count($queue['members']);
	if ($count >= $queue['ready_threshold'])
		$lines[] = '*Queue is full*';
	if ($ping)
		$lines[] = $ping;
	if (!is_null($queue['lock_seconds_left']) && ($queue['status'] === 'locked'))
		$lines[] = '**Auto start '. lounge_discord_countdown($queue['lock_seconds_left']) .'**';
	if (!is_null($queue['vote_seconds_left']) && ($queue['status'] === 'voting'))
		$lines[] = '**Voting ends '. lounge_discord_countdown($queue['vote_seconds_left']) .'**';
	$lines[] = '-# Last updated <t:'. time() .':R>';
	return implode("\n", $lines);
}

// The lineup is called out twice: when it becomes a real mogi, and when one more player fills
// it. Pinging the first player too let anyone spam the channel by joining and dropping an empty
// queue in a loop. Each call-out is claimed on the queue, so a lineup that dips under a
// threshold and climbs back over it does not ping again.
function lounge_discord_ping_thresholds($minPlayers, $maxPlayers) {
	$thresholds = array($minPlayers);
	if (($maxPlayers - 1) > $minPlayers)
		$thresholds[] = $maxPlayers - 1;
	return $thresholds;
}

function lounge_discord_claim_threshold_ping($queueId, $playerCount) {
	$thresholds = lounge_discord_ping_thresholds(
		lounge_queue_min_players($queueId), lounge_setting('ready_threshold')
	);
	$reached = 0;
	foreach ($thresholds as $threshold) {
		if ($playerCount >= $threshold)
			$reached = $threshold;
	}
	if (!$reached)
		return false;
	global $q;
	$q = mysql_query(
		'UPDATE `mklounge_queues` SET discord_ping_players="'. intval($reached) .'"
		WHERE id="'. intval($queueId) .'" AND IFNULL(discord_ping_players,0) < '. intval($reached)
	);
	return mysql_affected_rows() > 0;
}

function lounge_discord_mark_ping($queueId) {
	mysql_query(
		'UPDATE `mklounge_queues` SET discord_here_at=NOW() WHERE id="'. intval($queueId) .'"'
	);
}

function lounge_discord_announce($queueId, $event, $forcePing = false) {
	if (!lounge_setting('discord_enabled'))
		return;
	if (lounge_discord_defer(__FUNCTION__, func_get_args()))
		return;
	$queue = lounge_queue_state($queueId);
	if (!$queue)
		return;
	$channel = lounge_discord_tier_channel($queue['tier_code']);
	if (!$channel)
		return;

	$count = count($queue['members']);
	$ping = '';
	if ($forcePing && $count) {
		$ping = lounge_discord_ping_line($count, $queue['lock_threshold'], $queue['ready_threshold']);
		lounge_discord_mark_ping($queueId);
	}
	lounge_discord_post($channel, lounge_discord_mogi_list($queue, $event, $ping), (bool) $ping);
	lounge_discord_sync_mllu();
}

// When the room opens, the tier channel gets the mode the vote settled on, who is with whom
// and a link to watch, so anyone not on the site can follow the mogi. It waits for the launch
// because the room key, and so the link, only exists from then on - a few seconds after the
// vote or the last draft pick. Strongest side first, then strongest player first, the way
// staff read a lineup; each side keeps its own number so it still matches the results screen.
// The per-team shape is MogiBot's, down to the team average, because that is the one the
// players already read.
function lounge_discord_announce_match($queueId) {
	if (!lounge_setting('discord_enabled'))
		return;
	if (lounge_discord_defer(__FUNCTION__, func_get_args()))
		return;
	$queue = lounge_queue_state($queueId);
	if (!$queue || !$queue['mode'] || !$queue['privgame_key'])
		return;
	$channel = lounge_discord_tier_channel($queue['tier_code']);
	if (!$channel)
		return;

	$members = $queue['members'];
	usort($members, 'lounge_discord_compare_mmr');
	if (lounge_mode_team_count($queue['mode'], count($members))) {
		$title = 'Teams';
		$rows = lounge_discord_team_rows($members);
	}
	else {
		$title = 'Players';
		$rows = lounge_discord_ffa_rows($members);
	}
	$watchUrl = lounge_discord_watch_url($queue['multicup_id'], $queue['privgame_key']);
	$header = '**'. $title .' — '. $queue['mode'] .'** ([Watch]('. $watchUrl .'))';
	lounge_discord_post($channel, implode("\n", array_merge(array($header), $rows)));
	lounge_discord_sync_mllu();
}

function lounge_discord_compare_mmr($a, $b) {
	if ($a['mmr'] === $b['mmr'])
		return $a['id'] - $b['id'];
	return $b['mmr'] - $a['mmr'];
}

function lounge_discord_ffa_rows($members) {
	$lines = array();
	foreach ($members as $i => $member)
		$lines[] = '`'. ($i + 1) .'.` '. lounge_discord_player_link($member) .' (MMR: '. $member['mmr'] .')';
	return $lines;
}

function lounge_discord_team_rows($members) {
	$teams = array();
	foreach ($members as $member)
		$teams[intval($member['team'])][] = $member;
	$sides = array();
	foreach ($teams as $side => $teamMembers) {
		$sides[] = array(
			'side' => $side,
			'members' => $teamMembers,
			'mmr' => array_sum(array_column($teamMembers, 'mmr')) / count($teamMembers)
		);
	}
	usort($sides, function($a, $b) {
		if ($a['mmr'] == $b['mmr'])
			return $a['side'] - $b['side'];
		return ($a['mmr'] < $b['mmr']) ? 1 : -1;
	});

	$lines = array();
	foreach ($sides as $team) {
		$names = array();
		foreach ($team['members'] as $member)
			$names[] = lounge_discord_player_link($member);
		$lines[] = '`Team '. ($team['side'] + 1) .'`: '. implode(', ', $names)
			.' (MMR: '. round($team['mmr']) .')';
	}
	return $lines;
}

function lounge_discord_watch_url($multicupId, $privgameKey) {
	return 'https://mkpc.malahieude.net/online.php?mid='. $multicupId .'&ranked&key='. $privgameKey;
}

// #mllu carries one message for the whole channel, edited in place, so the channel stays a
// dashboard rather than a feed. Only the tier channels get a message per event.
function lounge_discord_mllu_text() {
	$active = array();
	$full = 0;
	$res = mysql_query(
		'SELECT q.id, t.code AS tier_code FROM `mklounge_queues` q
		INNER JOIN `mklounge_tiers` t ON t.id=q.tier
		WHERE q.status IN ("open","locked","voting","drafting")
		ORDER BY q.id'
	);
	while ($row = mysql_fetch_array($res)) {
		$queue = lounge_queue_state(intval($row['id']));
		if (!$queue || !count($queue['members']))
			continue;
		$active[] = $queue;
		if (count($queue['members']) >= $queue['ready_threshold'])
			$full++;
	}

	$lines = array();
	$lines[] = 'There are '. count($active) .' active mogi and '. $full .' full mogi.';
	foreach ($active as $queue) {
		$lines[] = '';
		$header = '⁠CT Lounge⁠'. $queue['tier_code'] .' ('. $queue['tier_code'] .') - '
			. count($queue['members']) .'/'. $queue['ready_threshold'];
		if (!is_null($queue['lock_seconds_left']) && ($queue['status'] === 'locked'))
			$header .= ' - starts '. lounge_discord_countdown($queue['lock_seconds_left']);
		$lines[] = $header;
		$names = array();
		foreach ($queue['members'] as $member)
			$names[] = lounge_discord_player_link($member);
		$lines[] = implode(', ', $names);
	}

	$footer = array('', '-# Last updated <t:'. time() .':R>');
	$live = lounge_discord_live_lines();
	for ($shown = count($live); count($live) && ($shown >= 0); $shown--) {
		$hidden = count($live) - $shown;
		$extra = $hidden ? array('…and '. $hidden .' more on the site') : array();
		$text = implode("\n", array_merge($lines, array('', 'In progress:'), array_slice($live, 0, $shown), $extra, $footer));
		if (strlen($text) <= LOUNGE_DISCORD_MAX_LENGTH)
			return $text;
	}
	return implode("\n", array_merge($lines, $footer));
}

function lounge_discord_live_lines() {
	$matches = lounge_live_matches();
	if (!count($matches))
		return array();
	$multicup = lounge_get_season_multicup();
	$lines = array();
	foreach ($matches as $match) {
		$url = lounge_discord_watch_url($multicup, $match['key']);
		$lines[] = '⁠CT Lounge⁠'. $match['tier_code'] .' ('. $match['tier_code'] .') - '. $match['mode']
			.' - race '. min($match['race'] + 1, $match['races']) .'/'. $match['races']
			.' - [Watch]('. $url .')';
	}
	return $lines;
}

function lounge_discord_self_id() {
	$cached = lounge_state_get('bot_user_id');
	if ($cached)
		return $cached;
	$me = lounge_discord_call('GET', '/users/@me');
	if (!$me || empty($me['id']))
		return null;
	lounge_state_set('bot_user_id', $me['id']);
	return $me['id'];
}

// Only ever the bot's own messages, and only in the configured #mllu channel: anything a
// person wrote there is left alone.
function lounge_discord_clear_mllu($channel) {
	$self = lounge_discord_self_id();
	if (!$self)
		return;
	$messages = lounge_discord_call('GET', '/channels/'. $channel .'/messages?limit=50');
	if (!is_array($messages))
		return;
	foreach ($messages as $message) {
		if (empty($message['id']) || empty($message['author']['id']))
			continue;
		if ((string) $message['author']['id'] !== (string) $self)
			continue;
		lounge_discord_call('DELETE', '/channels/'. $channel .'/messages/'. $message['id']);
		lounge_discord_record($channel, '', $message['id'], 'delete');
	}
}

// Rewritten on every queue change, and otherwise at most twice a minute - a gathering lineup
// with a countdown running has to keep moving even when nobody joins or leaves.
function lounge_discord_sync_mllu($force = true) {
	if (!lounge_setting('discord_enabled'))
		return;
	$channel = lounge_discord_mllu_channel();
	if (!$channel)
		return;
	if (!$force) {
		$last = intval(lounge_state_get('mllu_synced_at'));
		if ($last && ((time() - $last) < lounge_setting('discord_mllu_seconds')))
			return;
	}
	lounge_state_set('mllu_synced_at', time());

	$content = lounge_discord_mllu_text();
	$messageId = lounge_state_get('mllu_message');
	if ($messageId && lounge_discord_edit($channel, $messageId, $content))
		return;
	// Falling back to a fresh post is what leaves a second dashboard behind - the message we
	// were editing was deleted, or its id was lost. #mllu carries one message and only one,
	// so the channel's own history is what that invariant gets restored from.
	lounge_discord_clear_mllu($channel);
	$messageId = lounge_discord_post($channel, $content);
	if ($messageId)
		lounge_state_set('mllu_message', $messageId);
}

// Called from the tick, so the 30-minute reminder and the #mllu countdown ride on the lounge
// polls and, between them, on the per-minute cron.
function lounge_discord_tick() {
	if (!lounge_setting('discord_enabled'))
		return;
	if (lounge_discord_defer(__FUNCTION__, func_get_args()))
		return;
	$stale = mysql_query(
		'SELECT q.id FROM `mklounge_queues` q
		WHERE q.status IN ("open","locked")
		AND IFNULL(q.discord_here_at, q.opened_at) < (NOW() - INTERVAL '. intval(lounge_setting('discord_here_minutes')) .' MINUTE)
		AND EXISTS(
			SELECT 1 FROM `mklounge_queue_members` m
			WHERE m.queue=q.id AND m.dropped_at IS NULL
			AND NOT EXISTS(
				SELECT 1 FROM `mklounge_queue_members` o
				INNER JOIN `mklounge_queues` oq ON oq.id=o.queue AND oq.status IN ("open","locked")
				WHERE o.player=m.player AND o.queue<m.queue AND o.dropped_at IS NULL
			)
		)'
	);
	// A player waiting in several tiers is one player to find company for: a lineup is only
	// called out if somebody in it is not already being called for in an older one.
	$queues = array();
	while ($row = mysql_fetch_array($stale))
		$queues[] = intval($row['id']);
	foreach ($queues as $queueId)
		lounge_discord_announce($queueId, '', true);

	lounge_discord_sync_mllu(false);
}
