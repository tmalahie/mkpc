<?php
include('../includes/session.php');
if (!$id) {
	echo 'You aren\'t logged in';
	exit;
}
include('../includes/language.php');
include('../includes/initdb.php');
require_once('../includes/getRights.php');
if (!hasRight('lounge')) {
	echo $language ? 'You aren\'t a lounge moderator' : 'Vous n\'&ecirc;tes pas mod&eacute;rateur du lounge';
	mysql_close();
	exit;
}
include('../includes/lounge/common.php');
require_once('../includes/utils-logs.php');

function loungeStaffBan($playerId, $until) {
	$row = mysql_fetch_array(mysql_query(
		'SELECT j.nom, s.data FROM `mklogs` l
		INNER JOIN `mklogsnapshots` s ON s.log=l.id
		LEFT JOIN `mkjoueurs` j ON j.id=l.auteur
		WHERE l.log LIKE "LoungeBan '. intval($playerId) .' %"
		ORDER BY l.id DESC LIMIT 1'
	));
	if (!$row)
		return null;
	$data = json_decode($row['data'], true);
	if (!is_array($data) || !isset($data['after']) || ($data['after'] !== $until))
		return null;
	return array('by' => $row['nom'], 'reason' => isset($data['reason']) ? $data['reason'] : '');
}

function loungeLog($action) {
	global $id;
	mysql_query('INSERT INTO `mklogs` VALUES(NULL,NULL, '. intval($id) .', "'. $action .'")');
}

$notice = null;
$target = null;
if (isset($_POST['player'])) {
	$target = mysql_fetch_array(mysql_query(
		'SELECT id, nom FROM `mkjoueurs` WHERE nom="'. $_POST['player'] .'" AND deleted=0'
	));
	if (!$target)
		$notice = $language ? 'No such member.' : 'Membre introuvable.';
}

if ($target && isset($_POST['action'])) {
	$playerId = intval($target['id']);
	$state = lounge_get_player_state($playerId);
	// the row may not exist yet for a player who has never queued
	lounge_upsert_player($playerId, array(), 'player=player');
	switch ($_POST['action']) {
	case 'placement':
		lounge_set_player_placement($playerId, floatval($_POST['placement']));
		$placement = lounge_player_placement($playerId);
		$after = lounge_get_player_state($playerId)['mmr'];
		loungeLog('LoungePlacement '. $playerId .' '. round($placement) .' '. round($after));
		$notice = ($language ? 'Placement set to ' : 'Placement fix&eacute; &agrave; ') . round($placement)
			. ($language ? ', current MMR ' : ', MMR actuel ') . round($after);
		break;
	case 'add_strikes':
		$strikes = min(max(intval($_POST['count']), 1), LOUNGE_MAX_STAFF_STRIKES);
		lounge_add_staff_strikes($playerId, $strikes, $id, isset($_POST['reason']) ? $_POST['reason'] : 'staff');
		$strikes = lounge_active_strike_count($playerId);
		loungeLog('LoungeStrikes '. $playerId .' '. $strikes);
		$notice = ($language ? 'Strikes set to ' : 'Strikes fix&eacute;s &agrave; ') . $strikes;
		// Strikes given here mean what earned ones mean, so they close ranked at the same
		// threshold. Without this a player sat on any number of strikes and kept queueing.
		if (lounge_apply_ban_threshold($playerId)) {
			loungeLog('LoungeBan '. $playerId .' '. intval(lounge_setting('ban_minutes')));
			$notice .= $language
				? ', which reached the limit: banned from ranked and the count cleared.'
				: ', ce qui atteint la limite&nbsp;: banni du class&eacute; et compteur remis &agrave; z&eacute;ro.';
		}
		break;
	case 'lift_all_strikes':
		lounge_lift_all_strikes($playerId);
		loungeLog('LoungeStrikes '. $playerId .' 0');
		$notice = ($language ? 'Strikes set to ' : 'Strikes fix&eacute;s &agrave; ') . 0;
		break;
	case 'lift_strike':
		if (!lounge_lift_strike($playerId, intval($_POST['strike']))) {
			$notice = t('admin_lounge.strike_not_active');
			break;
		}
		$strikes = lounge_active_strike_count($playerId);
		loungeLog('LoungeStrikes '. $playerId .' '. $strikes);
		$notice = ($language ? 'Strikes set to ' : 'Strikes fix&eacute;s &agrave; ') . $strikes;
		break;
	case 'ban':
		$reason = isset($_POST['reason']) && is_string($_POST['reason']) ? trim(stripslashes($_POST['reason'])) : '';
		$permanent = !empty($_POST['permanent']);
		$amount = isset($_POST['ban_amount']) && is_string($_POST['ban_amount']) ? $_POST['ban_amount'] : '';
		$unit = isset($_POST['ban_unit']) && is_string($_POST['ban_unit']) ? $_POST['ban_unit'] : '';
		$sqlUnits = array('days' => 'DAY', 'months' => 'MONTH', 'years' => 'YEAR');
		if ($reason === '') {
			$notice = t('admin_lounge.ban_reason_required');
			break;
		}
		if ($permanent)
			$until = LOUNGE_PERMANENT_BAN;
		else {
			if (!ctype_digit($amount) || (strlen($amount) > 9) || !intval($amount) || !isset($sqlUnits[$unit])) {
				$notice = t('admin_lounge.ban_invalid_duration');
				break;
			}
			$end = mysql_fetch_array(mysql_query('SELECT NOW() + INTERVAL '. intval($amount) .' '. $sqlUnits[$unit] .' AS until'));
			$until = $end ? $end['until'] : null;
			if (is_null($until) || ($until >= LOUNGE_BAN_LATEST_END)) {
				$notice = t('admin_lounge.ban_too_long');
				break;
			}
		}
		$before = lounge_player_ban($playerId);
		mysql_query(
			'UPDATE `mklounge_players` SET banned_until=IF(season="'. LOUNGE_CURRENT_SEASON .'", "'. $until .'", NULL)
			WHERE player="'. $playerId .'"'
		);
		$duration = $permanent ? array('permanent' => true) : array('amount' => intval($amount), 'unit' => $unit);
		lounge_log('banned', array('player' => $playerId), array_merge(array('by' => 'staff', 'until' => $until, 'reason' => $reason), $duration));
		insertLog($id, 'LoungeBan '. $playerId .' '. ($permanent ? 'permanent' : intval($amount) .' '. $unit), array_merge(array(
			'type' => 'lounge_ban', 'player' => snapshotMember($playerId), 'reason' => $reason,
			'before' => $before['until'], 'after' => $until
		), $duration));
		$notice = t('admin_lounge.banned', permanent: $permanent ? 'yes' : 'no', until: $until);
		break;
	case 'waive':
		$matchId = intval($_POST['match']);
		$waived = lounge_waive_cancellation($matchId, $playerId, !empty($_POST['waive_strike']));
		if (isset($waived['error'])) {
			$notice = t('admin_lounge.nothing_to_waive');
			break;
		}
		insertLog($id, 'LoungeWaive '. $playerId .' '. $matchId .' '. round($waived['refunded']) .' '. ($waived['strike'] ? 1 : 0), array(
			'type' => 'lounge_cancellation', 'player' => snapshotMember($playerId), 'match' => $matchId,
			'refunded' => $waived['refunded'], 'strike' => $waived['strike'],
			'mmr_before' => $state['mmr'], 'mmr_after' => lounge_get_player_state($playerId)['mmr']
		));
		$notice = t('admin_lounge.waived', refunded: round($waived['refunded']), strike: $waived['strikes_lifted'], mmr: lounge_get_player_state($playerId)['mmr']);
		break;
	case 'recharge':
		$matchId = intval($_POST['match']);
		if (!lounge_restore_cancellation_charge($matchId, $playerId)) {
			$notice = t('admin_lounge.nothing_to_recharge');
			break;
		}
		insertLog($id, 'LoungeRecharge '. $playerId .' '. $matchId, array(
			'type' => 'lounge_cancellation', 'player' => snapshotMember($playerId), 'match' => $matchId,
			'mmr_before' => $state['mmr'], 'mmr_after' => lounge_get_player_state($playerId)['mmr']
		));
		$notice = t('admin_lounge.recharged', mmr: lounge_get_player_state($playerId)['mmr']);
		break;
	case 'unban':
		lounge_lift_ban($playerId);
		loungeLog('LoungeUnban '. $playerId);
		$notice = $language ? 'Ban lifted.' : 'Bannissement lev&eacute;.';
		break;
	}
}

if (isset($_POST['release'])) {
	$queueId = intval($_POST['release']);
	$queue = mysql_fetch_array(mysql_query('SELECT status FROM `mklounge_queues` WHERE id="'. $queueId .'"'));
	if ($queue) {
		if ($queue['status'] === 'launched')
			lounge_abandon_match($queueId, 'staff');
		else {
			lounge_change_lineups(function() use ($queueId) {
				lounge_write('UPDATE `mklounge_queues` SET status="cancelled" WHERE id="'. $queueId .'"');
				lounge_write(
					'UPDATE `mklounge_queue_members` SET dropped_at=NOW()
					WHERE queue="'. $queueId .'" AND dropped_at IS NULL'
				);
			});
		}
		loungeLog('LoungeRelease '. $queueId);
		$notice = $language ? 'Queue released.' : 'File lib&eacute;r&eacute;e.';
	}
}

if (isset($_POST['settings'])) {
	$changed = 0;
	foreach (lounge_settings_schema() as $name => $meta) {
		if (!isset($_POST['set_'. $name]))
			continue;
		$before = lounge_setting($name);
		$after = max($meta['min'], min($meta['max'], intval($_POST['set_'. $name])));
		if ($after === $before)
			continue;
		lounge_set_setting($name, $after);
		loungeLog('LoungeSetting '. $name .' '. $before .' '. $after);
		$changed++;
	}
	$notice = $changed
		? ($language ? $changed .' setting(s) saved.' : $changed .' r&eacute;glage(s) enregistr&eacute;(s).')
		: ($language ? 'Nothing changed.' : 'Aucun changement.');
}

$state = $target ? lounge_get_player_state(intval($target['id'])) : null;

$tab = (isset($_POST['settings']) || (isset($_GET['tab']) && $_GET['tab'] === 'settings'))
	? 'settings' : 'activity';

$settingGroups = array(
	'queue' => array($language ? 'Queue' : 'File d\'attente'),
	'match' => array($language ? 'Match' : 'Partie'),
	'sanctions' => array($language ? 'Sanctions' : 'Sanctions'),
	'rating' => array($language ? 'Rating' : 'Classement'),
	'discord' => array($language ? 'Discord' : 'Discord')
);
?>
<!DOCTYPE html>
<html lang="<?php echo $language ? 'en':'fr'; ?>">
<head>
<title><?php echo $language ? 'CT Lounge moderation':'Mod&eacute;ration CT Lounge'; ?> - Mario Kart PC</title>
<?php
include('../includes/heads.php');
?>
<link rel="stylesheet" type="text/css" href="styles/classement.css" />
<link rel="stylesheet" type="text/css" href="styles/auto-complete.css" />
<style type="text/css">
h2 {
	margin-bottom: 5px;
}
.lounge-notice {
	font-weight: bold;
	color: #0A0;
}
#lounge-admin-tabs {
	display: table;
	margin: 0 auto 12px;
	text-align: center;
	font-size: 0.9em;
}
#lounge-admin-tabs > * {
	display: table-cell;
	vertical-align: middle;
	border-top: solid 1px #820;
	border-bottom: solid 1px #820;
	padding: 6px 14px;
}
#lounge-admin-tabs > a {
	background-color: #FFE30C;
	color: #F60;
	text-decoration: none;
}
#lounge-admin-tabs > a:hover {
	background-color: #FFD816;
	color: #C30;
}
#lounge-admin-tabs > span {
	background-color: #FFC02C;
	color: #820;
	font-weight: bold;
}
#lounge-admin-tabs > *:first-child {
	border-left: solid 1px #820;
	border-top-left-radius: 5px;
	border-bottom-left-radius: 5px;
}
#lounge-admin-tabs > *:last-child {
	border-right: solid 1px #820;
	border-top-right-radius: 5px;
	border-bottom-right-radius: 5px;
}
.lounge-stats {
	margin: 5px 0 15px;
	font-size: 1.1em;
}
.lounge-stats span {
	margin: 0 6px;
	white-space: nowrap;
}
.lounge-actions, .lounge-ban {
	display: inline-block;
	text-align: left;
	background-color: #F90;
	border: double 4px black;
	padding: 5px 15px;
	color: black;
}
.lounge-actions form {
	margin: 8px 0;
}
.lounge-actions label {
	font-weight: bold;
}
.lounge-actions input[type="number"] {
	width: 70px;
}
.lounge-banned {
	color: #F44;
}
.lounge-ban p {
	margin: 8px 0;
}
.lounge-ban .lounge-banned {
	color: #900;
}
.lounge-ban details {
	margin-top: 8px;
}
.lounge-ban summary {
	cursor: pointer;
	font-weight: bold;
}
.lounge-ban-row {
	display: flex;
	align-items: baseline;
	gap: 10px;
	margin: 6px 0;
}
.lounge-ban-label {
	width: 75px;
	font-weight: bold;
}
.lounge-ban-row input[type="number"] {
	width: 60px;
}
.lounge-ban-row input:disabled, .lounge-ban-row select:disabled {
	opacity: 0.5;
}
.lounge-ban-reason {
	width: 280px;
}
main table form {
	margin: 0;
}
.lounge-voided-help {
	max-width: 640px;
	margin: 4px auto 8px;
	font-size: 0.9em;
}
.lounge-voided-table {
	margin-bottom: 12px;
}
.lounge-voided-table td {
	width: auto;
}
.lounge-voided-table form {
	display: inline-block;
	margin: 2px 4px;
}
.lounge-strikes-table {
	margin-bottom: 12px;
}
.lounge-strikes-table td {
	width: auto;
}
.lounge-lift-all-strikes, .lounge-add-strikes {
	margin: 0 0 12px;
}
.lounge-add-strikes label {
	font-weight: bold;
}
.lounge-add-strikes input[type="number"] {
	width: 50px;
}
.lounge-waive-strike {
	font-size: 0.85em;
	margin-right: 4px;
}
.lounge-settings-table {
	text-align: left;
	background-color: #FFC028;
	margin-bottom: 12px;
}
.lounge-settings-table td {
	width: auto;
	text-align: left;
	color: black;
}
.lounge-settings-table .setting-label {
	max-width: 420px;
}
.lounge-settings-table .setting-label label {
	font-weight: bold;
	display: block;
}
.setting-help {
	font-size: 0.85em;
	color: #820;
}
.setting-input input[type="number"] {
	width: 90px;
}
.setting-default {
	font-size: 0.85em;
	color: #820;
	white-space: nowrap;
}
.lounge-settings-table tr.is-changed .setting-default {
	color: #A0300A;
	font-weight: bold;
}
</style>
<?php
include('../includes/o_online.php');
?>
</head>
<body>
<?php
include('../includes/header.php');
$page = 'forum';
include('../includes/menu.php');
?>
<main>
	<h1><?php echo $language ? 'CT Lounge moderation':'Mod&eacute;ration CT Lounge'; ?></h1>
	<?php if ($notice) { ?>
	<p class="lounge-notice"><?php echo $notice; ?></p>
	<?php } ?>
	<div id="lounge-admin-tabs">
		<?php
		$tabs = array(
			'activity' => $language ? 'Activity':'Activit&eacute;',
			'settings' => $language ? 'Settings':'R&eacute;glages'
		);
		foreach ($tabs as $tabKey => $tabLabel) {
			if ($tabKey === $tab)
				echo '<span>'. $tabLabel .'</span>';
			else
				echo '<a href="admin-lounge.php?tab='. $tabKey .'">'. $tabLabel .'</a>';
		}
		?>
	</div>
	<?php if ($tab === 'activity') { ?>
	<p><?php echo $language
		? 'Set a player\'s placement, hand out or lift a ranked ban, or release a queue that got stuck. To correct a single mogi, edit its table from its page. Every action is recorded in the <a href="admin-logs.php?role=lounge">admin logs</a>.'
		: 'Fixez le placement d\'un joueur, donnez ou levez un bannissement du mode class&eacute;, ou lib&eacute;rez une file bloqu&eacute;e. Pour corriger un seul mogi, modifiez son tableau depuis sa page. Chaque action est enregistr&eacute;e dans les <a href="admin-logs.php?role=lounge">logs d\'administration</a>.'; ?></p>

	<h2><?php echo $language ? 'Member':'Membre'; ?></h2>
	<form method="post" action="admin-lounge.php">
		<input type="text" name="player" id="player" required="required"
			value="<?php echo $target ? htmlspecialchars($target['nom']) : ''; ?>" />
		<input type="submit" class="action_button" value="<?php echo $language ? 'Search':'Rechercher'; ?>" />
	</form>
	<?php if ($target) { ?>
	<h3><a href="profil.php?id=<?php echo intval($target['id']); ?>"><?php echo htmlspecialchars($target['nom']); ?></a></h3>
	<p class="lounge-stats">
		<span><strong><?php echo $state['mmr']; ?></strong> MMR</span>
		<?php if ($state['rank']) { ?>
		<span style="color:<?php echo $state['rank']['color']; ?>"><strong><?php
			echo $state['rank']['label']; ?></strong></span>
		<?php } ?>
		<span><?php echo $state['games']; ?> <?php echo $language ? 'mogis':'mogis'; ?></span>
		<span><?php echo $state['strikes']; ?> strike<?php echo $state['strikes'] > 1 ? 's':''; ?></span>
		<?php if ($state['banned_until']) { ?>
		<span class="lounge-banned"><strong><?php
			echo t('admin_lounge.banned_state', permanent: $state['banned_permanently'] ? 'yes' : 'no', until: htmlspecialchars($state['banned_until'])); ?></strong></span>
		<?php } ?>
	</p>
	<div class="lounge-actions">
		<form method="post" action="admin-lounge.php">
			<input type="hidden" name="player" value="<?php echo htmlspecialchars($target['nom']); ?>" />
			<input type="hidden" name="action" value="placement" />
			<label for="placement" title="<?php echo $language
				? 'The MMR the player starts the season from: every mogi they have played since is rated again from it.'
				: 'Le MMR de d&eacute;part du joueur pour la saison : chaque mogi jou&eacute; depuis est recalcul&eacute; &agrave; partir de lui.'; ?>"><?php echo $language ? 'Placement':'Placement'; ?></label>
			<?php $placement = lounge_player_placement($target['id']); ?>
			<input type="number" name="placement" id="placement" step="1" min="0" value="<?php echo round(is_null($placement) ? $state['mmr'] : $placement); ?>" />
			<input type="submit" class="action_button" value="<?php echo $language ? 'Apply':'Appliquer'; ?>" />
		</form>
	</div>
	<h3 id="ranked-ban"><?php echo t('admin_lounge.ban_title'); ?></h3>
	<?php
	$banForm = function($open) use ($target) { ?>
		<form method="post" action="admin-lounge.php" class="lounge-ban-form">
			<input type="hidden" name="player" value="<?php echo htmlspecialchars($target['nom']); ?>" />
			<input type="hidden" name="action" value="ban" />
			<div class="lounge-ban-row">
				<span class="lounge-ban-label"><?php echo t('admin_lounge.ban_duration'); ?></span>
				<div>
					<label><input type="radio" name="permanent" value="0" checked="checked" />
						<input type="number" name="ban_amount" min="1" value="7" aria-label="<?php echo t('admin_lounge.ban_amount'); ?>" />
						<select name="ban_unit" aria-label="<?php echo t('admin_lounge.ban_unit'); ?>">
							<option value="days"><?php echo t('admin_lounge.ban_days'); ?></option>
							<option value="months"><?php echo t('admin_lounge.ban_months'); ?></option>
							<option value="years"><?php echo t('admin_lounge.ban_years'); ?></option>
						</select></label><br />
					<label><input type="radio" name="permanent" value="1" /> <?php echo t('admin_lounge.ban_permanent'); ?></label>
				</div>
			</div>
			<div class="lounge-ban-row">
				<label class="lounge-ban-label" for="ban_reason_<?php echo $open; ?>"><?php echo t('admin_lounge.ban_reason'); ?></label>
				<input type="text" name="reason" id="ban_reason_<?php echo $open; ?>" class="lounge-ban-reason" required="required" maxlength="255" />
			</div>
			<div class="lounge-ban-row">
				<span class="lounge-ban-label"></span>
				<input type="submit" class="action_button" value="<?php echo t('admin_lounge.ban_submit'); ?>" />
			</div>
		</form>
	<?php };
	if ($state['banned_until']) {
		$staffBan = loungeStaffBan($target['id'], $state['banned_until']); ?>
	<div class="lounge-ban">
		<p class="lounge-banned"><strong><?php
			echo t('admin_lounge.ban_status', permanent: $state['banned_permanently'] ? 'yes' : 'no', until: htmlspecialchars($state['banned_until'])); ?></strong><?php
			if ($staffBan) {
				echo ' &middot; '. t('admin_lounge.ban_by', name: htmlspecialchars($staffBan['by']), reason: htmlspecialchars($staffBan['reason']));
			} ?></p>
		<form method="post" action="admin-lounge.php">
			<input type="hidden" name="player" value="<?php echo htmlspecialchars($target['nom']); ?>" />
			<input type="hidden" name="action" value="unban" />
			<input type="submit" class="action_button" value="<?php echo t('admin_lounge.unban'); ?>" />
		</form>
		<details>
			<summary><?php echo t('admin_lounge.ban_change'); ?></summary>
			<?php $banForm('change'); ?>
		</details>
	</div>
	<?php } else { ?>
	<div class="lounge-ban">
		<?php $banForm('new'); ?>
	</div>
	<?php } ?>
	<?php
	$activeStrikes = lounge_active_strikes(intval($target['id']));
	?>
	<h3 id="active-strikes"><?php echo t('admin_lounge.strikes_title'); ?></h3>
	<?php if (!$activeStrikes) { ?>
	<p><?php echo t('admin_lounge.strikes_none'); ?></p>
	<?php } else { ?>
	<table class="lounge-strikes-table">
		<tr id="titres">
			<td><?php echo t('admin_lounge.strike_given'); ?></td>
			<td><?php echo t('admin_lounge.strike_why'); ?></td>
			<td><?php echo t('admin_lounge.strike_expires'); ?></td>
			<td></td>
		</tr>
	<?php
		$dark = false;
		foreach ($activeStrikes as $activeStrike) {
			$dark = !$dark;
	?>
		<tr class="<?php echo $dark ? 'fonce':'clair'; ?>" data-strike="<?php echo $activeStrike['id']; ?>">
			<td><?php echo htmlspecialchars($activeStrike['created_at']); ?></td>
			<td><?php
				echo t('admin_lounge.strike_reason', reason: $activeStrike['reason']);
				if ($activeStrike['added_by'])
					echo ' ('. htmlspecialchars($activeStrike['added_by']) .')';
				if ($activeStrike['match'])
					echo ' &ndash; <a href="lounge.php?tab=leaderboard&amp;match='. $activeStrike['match'] .'">mogi #'. $activeStrike['match'] .'</a>'; ?></td>
			<td><?php echo $activeStrike['expires_at'] ? htmlspecialchars($activeStrike['expires_at']) : t('admin_lounge.strike_never_expires'); ?></td>
			<td>
				<form method="post" action="admin-lounge.php">
					<input type="hidden" name="player" value="<?php echo htmlspecialchars($target['nom']); ?>" />
					<input type="hidden" name="action" value="lift_strike" />
					<input type="hidden" name="strike" value="<?php echo $activeStrike['id']; ?>" />
					<input type="submit" class="action_button action_delete" value="<?php echo t('admin_lounge.lift_strike', count: 1); ?>" />
				</form>
			</td>
		</tr>
	<?php } ?>
	</table>
	<?php if (count($activeStrikes) > 1) { ?>
	<form method="post" action="admin-lounge.php" class="lounge-lift-all-strikes">
		<input type="hidden" name="player" value="<?php echo htmlspecialchars($target['nom']); ?>" />
		<input type="hidden" name="action" value="lift_all_strikes" />
		<input type="submit" class="action_button action_delete" value="<?php echo t('admin_lounge.lift_strike', count: count($activeStrikes)); ?>" />
	</form>
	<?php } ?>
	<?php } ?>
	<form method="post" action="admin-lounge.php" class="lounge-add-strikes">
		<input type="hidden" name="player" value="<?php echo htmlspecialchars($target['nom']); ?>" />
		<input type="hidden" name="action" value="add_strikes" />
		<label for="strike-count"><?php echo t('admin_lounge.add_strikes_label'); ?></label>
		<input type="number" name="count" id="strike-count" min="1" max="<?php echo LOUNGE_MAX_STAFF_STRIKES; ?>" value="1" />
		<label for="strike-reason"><?php echo t('admin_lounge.strike_reason_label'); ?></label>
		<select name="reason" id="strike-reason">
			<?php foreach (lounge_staff_strike_reasons() as $strikeReason) { ?>
			<option value="<?php echo $strikeReason; ?>"><?php echo t('admin_lounge.strike_reason', reason: $strikeReason); ?></option>
			<?php } ?>
		</select>
		<input type="submit" class="action_button" value="<?php echo t('admin_lounge.add_strikes'); ?>" />
	</form>
	<?php
	$cancellations = lounge_player_cancellations(intval($target['id']));
	?>
	<h3 id="voided-mogis"><?php echo t('admin_lounge.voided_title'); ?></h3>
	<?php if (!$cancellations) { ?>
	<p><?php echo t('admin_lounge.voided_none'); ?></p>
	<?php } else { ?>
	<?php
	$voidActions = function($charge) {
		return array(
			'refund' => ($charge['penalty'] < 0) && !$charge['refunded'],
			'lift' => $charge['strike'] && !$charge['strike_waived'],
			'recharge' => $charge['refunded']
		);
	};
	$hasVoidActions = false;
	foreach ($cancellations as $cancellation)
		$hasVoidActions = $hasVoidActions || in_array(true, $voidActions($cancellation['charge']));
	?>
	<p class="lounge-voided-help"><?php echo t('admin_lounge.voided_help'); ?></p>
	<table class="lounge-voided-table">
		<tr id="titres">
			<td><?php echo t('admin_lounge.voided_when'); ?></td>
			<td><?php echo t('admin_lounge.voided_reason'); ?></td>
			<td>MMR</td>
			<td>Strike</td>
			<?php if ($hasVoidActions) { ?>
			<td></td>
			<?php } ?>
		</tr>
	<?php
		$dark = false;
		foreach ($cancellations as $cancellation) {
			$dark = !$dark;
			$charge = $cancellation['charge'];
			$actions = $voidActions($charge);
			$canRefund = $actions['refund'];
			$canLiftStrike = $actions['lift'];
	?>
		<tr class="<?php echo $dark ? 'fonce':'clair'; ?>" data-match="<?php echo $cancellation['id']; ?>">
			<td><a href="lounge.php?tab=leaderboard&amp;match=<?php echo $cancellation['id']; ?>"><?php
				echo htmlspecialchars($cancellation['ended_at']); ?></a> (<?php echo htmlspecialchars($cancellation['tier_label']); ?>)</td>
			<td><?php echo t('admin_lounge.voided_reason_value', reason: $cancellation['reason']); ?></td>
			<td class="lounge-voided-mmr"><?php
				if ($charge['penalty'] >= 0)
					echo '&ndash;';
				elseif ($charge['refunded'])
					echo '<s>'. $charge['penalty'] .'</s> '. t('admin_lounge.refunded');
				else
					echo $charge['penalty']; ?></td>
			<td><?php
				if (!$charge['strike'])
					echo '&ndash;';
				elseif ($charge['strike_waived'])
					echo '<s>'. t('admin_lounge.strike_charge', count: $charge['strikes'], reason: $charge['strike']) .'</s> '. t('admin_lounge.strike_lifted');
				else
					echo t('admin_lounge.strike_charge', count: $charge['strikes'], reason: $charge['strike']); ?></td>
			<?php if ($hasVoidActions) { ?>
			<td>
				<?php if ($canRefund || $canLiftStrike) { ?>
				<form method="post" action="admin-lounge.php">
					<input type="hidden" name="player" value="<?php echo htmlspecialchars($target['nom']); ?>" />
					<input type="hidden" name="action" value="waive" />
					<input type="hidden" name="match" value="<?php echo $cancellation['id']; ?>" />
					<?php if ($canLiftStrike) { ?>
					<label class="lounge-waive-strike"><input type="checkbox" name="waive_strike" value="1" checked="checked" /> <?php
						echo t('admin_lounge.also_lift_strike', count: $charge['strikes']); ?></label>
					<?php } ?>
					<input type="submit" class="action_button" value="<?php echo $canRefund ? t('admin_lounge.refund') : t('admin_lounge.lift_strike', count: $charge['strikes']); ?>" />
				</form>
				<?php } ?>
				<?php if ($charge['refunded']) { ?>
				<form method="post" action="admin-lounge.php">
					<input type="hidden" name="player" value="<?php echo htmlspecialchars($target['nom']); ?>" />
					<input type="hidden" name="action" value="recharge" />
					<input type="hidden" name="match" value="<?php echo $cancellation['id']; ?>" />
					<input type="submit" class="action_button action_delete" value="<?php echo t('admin_lounge.recharge'); ?>" />
				</form>
				<?php } ?>
			</td>
			<?php } ?>
		</tr>
	<?php } ?>
	</table>
	<?php } ?>
	<?php } ?>

	<h2><?php echo $language ? 'Queues in progress':'Queues en cours'; ?></h2>
	<?php
	$queues = mysql_query(
		'SELECT q.id, q.status, q.launched_at, t.code AS tier,
			(SELECT COUNT(*) FROM `mklounge_queue_members` m WHERE m.queue=q.id AND m.dropped_at IS NULL) AS members
		FROM `mklounge_queues` q
		INNER JOIN `mklounge_tiers` t ON t.id=q.tier
		WHERE q.status NOT IN ("cancelled","finished")
		ORDER BY q.id DESC'
	);
	if (!mysql_numrows($queues)) {
		echo '<p>'. ($language ? 'Nothing in progress.' : 'Rien en cours.') .'</p>';
	}
	else {
	?>
	<table>
		<tr id="titres">
			<td>#</td>
			<td><?php echo $language ? 'Tier':'Tier'; ?></td>
			<td><?php echo $language ? 'Status':'Statut'; ?></td>
			<td><?php echo $language ? 'Players':'Joueurs'; ?></td>
			<td></td>
		</tr>
	<?php
		$dark = false;
		while ($queue = mysql_fetch_array($queues)) {
			$dark = !$dark;
	?>
		<tr class="<?php echo $dark ? 'fonce':'clair'; ?>">
			<td><?php echo $queue['id']; ?></td>
			<td><?php echo htmlspecialchars($queue['tier']); ?></td>
			<td><?php echo htmlspecialchars($queue['status']); ?></td>
			<td><?php echo $queue['members']; ?></td>
			<td><form method="post" action="admin-lounge.php">
				<?php if ($target) { ?>
				<input type="hidden" name="player" value="<?php echo htmlspecialchars($target['nom']); ?>" />
				<?php } ?>
				<input type="hidden" name="release" value="<?php echo $queue['id']; ?>" />
				<input type="submit" class="action_button action_delete"
					value="<?php echo $language ? 'Release':'Lib&eacute;rer'; ?>" />
			</form></td>
		</tr>
	<?php } ?>
	</table>
	<?php } ?>
	<?php } else { ?>
	<p><?php echo $language
		? 'These take effect immediately. A mogi already under way keeps the values it started with.'
		: 'Effet imm&eacute;diat. Un mogi d&eacute;j&agrave; lanc&eacute; garde les valeurs avec lesquelles il a d&eacute;marr&eacute;.'; ?></p>
	<form method="post" action="admin-lounge.php" class="lounge-settings">
		<input type="hidden" name="settings" value="1" />
		<?php
		$schema = lounge_settings_schema();
		foreach ($settingGroups as $groupKey => $groupLabel) {
		?>
		<h2><?php echo $groupLabel[0]; ?></h2>
		<table class="lounge-settings-table">
			<?php
			foreach ($schema as $name => $meta) {
				if ($meta['group'] !== $groupKey)
					continue;
				$value = lounge_setting($name);
			?>
			<tr class="<?php echo ($value === intval($meta['default'])) ? 'is-default':'is-changed'; ?>">
				<td class="setting-label">
					<label for="set_<?php echo $name; ?>"><?php
						echo htmlspecialchars($language ? $meta['label_en'] : $meta['label_fr']); ?></label>
					<span class="setting-help"><?php
						echo htmlspecialchars($language ? $meta['help_en'] : $meta['help_fr']); ?></span>
				</td>
				<td class="setting-input">
					<input type="number" id="set_<?php echo $name; ?>" name="set_<?php echo $name; ?>"
						value="<?php echo $value; ?>"
						min="<?php echo intval($meta['min']); ?>" max="<?php echo intval($meta['max']); ?>" />
					<?php echo htmlspecialchars($language ? $meta['unit_en'] : $meta['unit_fr']); ?>
				</td>
				<td class="setting-default"><?php
					echo ($value === intval($meta['default']))
						? ($language ? 'default' : 'par d&eacute;faut')
						: (($language ? 'default: ' : 'd&eacute;faut&nbsp;: ') . intval($meta['default'])); ?></td>
			</tr>
			<?php } ?>
		</table>
		<?php } ?>
		<p><input type="submit" class="action_button" value="<?php
			echo $language ? 'Save settings':'Enregistrer les r&eacute;glages'; ?>" /></p>
	</form>
	<?php } ?>

	<p><a href="mariokart.php"><?php echo $language ? 'Back to online mode':'Retour au mode en ligne'; ?></a><br />
	<a href="index.php"><?php echo $language ? 'Back to Mario Kart PC':'Retour &agrave; Mario Kart PC'; ?></a></p>
</main>
<?php
include('../includes/footer.php');
?>
<?php if ($tab === 'activity') { ?>
<script type="text/javascript" src="scripts/auto-complete.min.js"></script>
<script type="text/javascript" src="scripts/autocomplete-player.js"></script>
<script type="text/javascript">
autocompletePlayer('#player', {
	onSelect: function(event, term, item) {
		preventSubmit(event);
	}
});
Array.prototype.forEach.call(document.querySelectorAll('.lounge-ban-form'), function(form) {
	function update() {
		var permanent = form.querySelector('input[name="permanent"]:checked').value === '1';
		form.elements['ban_amount'].disabled = permanent;
		form.elements['ban_unit'].disabled = permanent;
	}
	Array.prototype.forEach.call(form.querySelectorAll('input[name="permanent"]'), function(radio) {
		radio.onchange = update;
	});
	update();
});
</script>
<?php } ?>
<?php
mysql_close();
?>
</body>
</html>
