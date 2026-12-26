<?php
include('../includes/session.php');
include('../includes/language.php');
if (!$id) {
	header('Location: lounge.php');
	exit;
}
include('../includes/initdb.php');
require_once('../includes/lounge/common.php');
require_once('../includes/utils-date.php');

$strikes = lounge_strike_history($id);
$ban = lounge_player_ban($id);
$total = lounge_active_strike_count($id);
$limit = intval(lounge_setting('strikes_before_ban'));
$expiryDays = intval(lounge_setting('strike_expiry_days'));
$banMinutes = intval(lounge_setting('ban_minutes'));

$news = 0;
$banFromStrikes = false;
foreach ($strikes as $strike) {
	if ($strike['news']) {
		$news++;
		if ($strike['cleared_reason'] === 'ban')
			$banFromStrikes = true;
	}
}
if ($strikes)
	lounge_dismiss_strike_notice($id, max(array_map(function($strike) { return intval($strike['id']); }, $strikes)));
mysql_close();

// The character picked before the lounge was opened, kept for the way back.
function lounge_strikes_lounge_url($query = '') {
	$perso = isset($_GET['perso']) ? preg_replace('#[^\w\-]#', '', $_GET['perso']) : '';
	$params = array_filter(array($query, $perso === '' ? '' : 'perso='. $perso));
	return htmlspecialchars('lounge.php'. ($params ? '?'. implode('&', $params) : ''));
}

function lounge_strikes_date($date, $withTime) {
	global $language;
	$local = (new \DateTime($date, new \DateTimeZone('Europe/Paris')))->setTimezone(new \DateTimeZone(get_client_tz()));
	return $local->format(($language ? 'Y-m-d' : 'd/m/Y') . ($withTime ? ' H:i' : ''));
}

function lounge_strikes_duration($minutes) {
	if (!($minutes % 1440))
		return t('lounge_strikes.days', n: $minutes / 1440);
	if (!($minutes % 60))
		return t('lounge_strikes.hours', n: $minutes / 60);
	return t('lounge_strikes.minutes', n: $minutes);
}

function lounge_strikes_penalty($penalty) {
	if (!$penalty)
		return '&ndash;';
	if ($penalty['refunded'])
		return '<s>'. $penalty['amount'] .'</s> '. t('lounge_strikes.refunded');
	return '<span class="lounge-strikes-loss">'. $penalty['amount'] .'</span>';
}

function lounge_strikes_reason($reason) {
	switch ($reason) {
	case 'no_show': return t('lounge_strikes.reason_no_show');
	case 'disconnect': return t('lounge_strikes.reason_disconnect');
	case 'afk': return t('lounge_strikes.reason_afk');
	case 'staff': return t('lounge_strikes.reason_staff');
	case 'targeting': return t('lounge_strikes.reason_targeting');
	case 'team_play': return t('lounge_strikes.reason_team_play');
	case 'lap_trolling': return t('lounge_strikes.reason_lap_trolling');
	case 'cheating': return t('lounge_strikes.reason_cheating');
	}
	return htmlspecialchars($reason);
}

function lounge_strikes_status($strike) {
	if ($strike['active'])
		return $strike['expires_at']
			? t('lounge_strikes.status_expires', date: lounge_strikes_date($strike['expires_at'], false))
			: t('lounge_strikes.status_active');
	switch ($strike['cleared_reason']) {
	case 'ban': return t('lounge_strikes.status_ban');
	case 'waived':
	case 'staff': return t('lounge_strikes.status_lifted');
	}
	return t('lounge_strikes.status_expired');
}
?>
<!DOCTYPE html>
<html lang="<?php echo $language ? 'en':'fr'; ?>">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title><?= t('lounge_strikes.title') ?> - CT Lounge - Mario Kart PC</title>
<link rel="stylesheet" type="text/css" href="styles/lounge.css?reload=1" />
</head>
<body>
<div id="lounge" class="lounge-strikes-page">
	<header class="lounge-header">
		<h1><?= t('lounge_strikes.title') ?></h1>
		<nav class="lounge-tabs">
			<a class="lounge-tab lounge-modlink" href="<?= lounge_strikes_lounge_url() ?>"><?= t('lounge_strikes.back') ?></a>
			<a class="lounge-tab lounge-modlink" href="<?= lounge_strikes_lounge_url('tab=howitworks') ?>"><?= t('lounge_strikes.rules') ?></a>
		</nav>
	</header>
	<section class="lounge-tabpanel is-active">
		<div class="lounge-strikes-summary">
<?php
if ($news)
	echo '<p class="lounge-strike-head">'. t('lounge_strikes.received', count: $news) .'</p>';
if ($ban['permanent'])
	echo '<p class="lounge-strikes-ban">'. t('lounge_strikes.banned_permanently') .'</p>';
elseif ($ban['until']) {
	$until = lounge_strikes_date($ban['until'], true);
	echo '<p class="lounge-strikes-ban">'. ($banFromStrikes
		? t('lounge_strikes.banned_by_strikes', limit: $limit, date: $until)
		: t('lounge_strikes.banned', date: $until)) .'</p>';
}
if (!$total) {
	if (!$ban['until'])
		echo '<p>'. t('lounge_strikes.none') .'</p>';
}
elseif ($limit)
	echo '<p>'. t('lounge_strikes.total', total: $total, limit: $limit) .'</p>';
else
	echo '<p>'. t('lounge_strikes.total_no_limit', total: $total) .'</p>';
$rules = array($expiryDays ? t('lounge_strikes.rule_expiry', days: $expiryDays) : t('lounge_strikes.rule_no_expiry'));
if ($limit)
	$rules[] = t('lounge_strikes.rule_ban', limit: $limit, duration: lounge_strikes_duration($banMinutes));
echo '<p class="lounge-strikes-rules">'. implode(' ', $rules) .'</p>';
?>
		</div>
		<div class="lounge-bar"><?= t('lounge_strikes.history') ?></div>
<?php if (!$strikes) { ?>
		<p class="lounge-strikes-empty"><?= t('lounge_strikes.empty') ?></p>
<?php } else { ?>
		<table class="lounge-strikes-history">
			<thead>
				<tr>
					<th><?= t('lounge_strikes.col_date') ?></th>
					<th><?= t('lounge_strikes.col_reason') ?></th>
					<th><?= t('lounge_strikes.col_mogi') ?></th>
					<th><?= t('lounge_strikes.col_mmr') ?></th>
					<th><?= t('lounge_strikes.col_status') ?></th>
				</tr>
			</thead>
			<tbody>
<?php
foreach ($strikes as $i => $strike) {
	$classes = array('lounge-strikes-row');
	if ($strike['active'])
		$classes[] = 'is-active';
	if ($strike['news'])
		$classes[] = 'is-new';
	echo '<tr class="'. implode(' ', $classes) .'">';
	echo '<td class="lounge-strikes-date">'. lounge_strikes_date($strike['created_at'], true) . ($strike['news'] ? ' <span class="lounge-strikes-new">'. t('lounge_strikes.new') .'</span>' : '') .'</td>';
	echo '<td class="lounge-strikes-reason">'. lounge_strikes_reason($strike['reason']) .'</td>';
	echo '<td class="lounge-strikes-mogi">'. ($strike['match'] ? '<a href="'. lounge_strikes_lounge_url('tab=leaderboard&match='. intval($strike['match'])) .'">#'. intval($strike['match']) .'</a>' : '&ndash;') .'</td>';
	$sameMogi = function($j) use ($strikes, $strike) {
		return isset($strikes[$j]) && $strike['match'] && ($strikes[$j]['match'] === $strike['match']);
	};
	if (!$sameMogi($i - 1)) {
		$span = 1;
		while ($sameMogi($i + $span))
			$span++;
		echo '<td class="lounge-strikes-mmr"'. ($span > 1 ? ' rowspan="'. $span .'"' : '') .'>'. lounge_strikes_penalty($strike['mmr_penalty']) .'</td>';
	}
	echo '<td class="lounge-strikes-status">'. lounge_strikes_status($strike) .'</td>';
	echo '</tr>';
}
?>
			</tbody>
		</table>
<?php } ?>
	</section>
</div>
<?php include('../includes/lounge/widget.php'); ?>
</body>
</html>
