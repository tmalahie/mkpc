<?php
header('Content-Type: application/json');
include('../../includes/session.php');
// Nothing below writes the session: releasing its lock keeps this browser's race polls from
// queueing behind the lounge tick.
session_write_close();
if (!$id) {
	echo json_encode(array('error' => 'auth'));
	exit;
}
include('../../includes/language.php');
include('../../includes/initdb.php');
include('../../includes/lounge/common.php');

lounge_tick();

$state = lounge_get_player_state($id);
$strikeNotice = lounge_strike_notice($id);
if ($strikeNotice)
	$strikeNotice['warning'] = lounge_strike_warning();

// The rules gate and the entry criteria are part of the tier screen: a player who cannot
// queue should be told why there rather than after clicking Join.
$access = lounge_access_progress($id);

echo json_encode(array(
	'player' => $state,
	'tiers' => lounge_tiers_for($state['mmr']),
	'queued' => (bool) lounge_get_active_queue_for_player($id),
	'rules_accepted' => lounge_has_accepted_rules($id),
	'requirements' => $access['requirements'],
	'vs_points' => $access['vs_points'],
	'account_age_days' => $access['account_age_days'],
	'access_error' => lounge_access_error($id),
	'voided' => lounge_recent_void_for($id),
	'strike_notice' => $strikeNotice,
	'live' => lounge_live_matches(),
	'multicup_id' => lounge_get_season_multicup(),
	'season_starts_at' => lounge_season_start()['upcoming'] ? lounge_season_start()['at'] : null
));
mysql_close();
