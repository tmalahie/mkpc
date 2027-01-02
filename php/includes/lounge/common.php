<?php
define('LOUNGE_DEFAULT_MMR', 600);
define('LOUNGE_MMR_MIN', 0);
define('LOUNGE_CURRENT_SEASON', 1);
// Fallback when a tier row carries no min_players of its own.
define('LOUNGE_DEFAULT_MIN_PLAYERS', 4);
define('LOUNGE_QUEUE_READY_THRESHOLD', 8);
define('LOUNGE_AFK_SECONDS', 300);
define('LOUNGE_HEARTBEAT_POLL_SECONDS', 5);
// The mini-player's polls share one tick, and only write a heartbeat once it has aged.
define('LOUNGE_WIDGET_TICK_SECONDS', 3);
define('LOUNGE_WIDGET_HEARTBEAT_SECONDS', 10);
// Rule 3aa: wait 5 minutes after a lineup gathers, to let a 5th-8th player join.
define('LOUNGE_LOCK_WAIT_SECONDS', 300);
define('LOUNGE_VOTE_WAIT_SECONDS', 120);
// Rule 3a: 15 seconds in a list before you may drop out of it.
define('LOUNGE_DROP_DELAY_SECONDS', 15);
// What an indecisive player votes for: counted as no preference, never as a mode.
define('LOUNGE_RANDOM_VOTE', 'Random');
// Discord notifications: the reminder cadence and how often #mllu is rewritten when nothing
// is happening. Off by default so a fresh install and CI never talk to Discord.
define('LOUNGE_DISCORD_ENABLED', 0);
define('LOUNGE_DISCORD_DRY_RUN', 0);
define('LOUNGE_DISCORD_HERE_MINUTES', 30);
define('LOUNGE_DISCORD_MLLU_SECONDS', 30);
define('LOUNGE_DISCORD_MAX_LENGTH', 2000);
// Rule 4i: how long a captain has to make each pick before it is made for them.
define('LOUNGE_DRAFT_PICK_SECONDS', 45);
// Every settled lineup is shown what it is about to play before the room takes the screen.
// Teams need reading - who is with you, who is against you - and FFA only needs registering.
define('LOUNGE_TEAMS_REVEAL_SECONDS', 5);
define('LOUNGE_FFA_REVEAL_SECONDS', 2);
define('LOUNGE_RACES_PER_MATCH', 12);
define('LOUNGE_STRIKES_BEFORE_BAN', 3);
// "un strike doit se lever après 1 mois"
define('LOUNGE_STRIKE_EXPIRY_DAYS', 30);
// "en cas de cancel c'est tjrs -50 + 2 strikes"
define('LOUNGE_VOID_STRIKES', 2);
define('LOUNGE_BAN_MINUTES', 60);
define('LOUNGE_PERMANENT_BAN', '9999-12-31 23:59:59');
// An INTERVAL that runs past year 9999 comes back NULL, which reads as no ban at all.
define('LOUNGE_BAN_LATEST_END', '9000-01-01 00:00:00');
// Rule 4da: 5 minutes to join the room past the designated join time.
define('LOUNGE_JOIN_TIMEOUT_SECONDS', 300);
// Rule 4da's five minutes decide when an absentee is *penalised*. They should not also decide
// how long the players who did turn up stare at "waiting for more players": a bot takes the
// empty seat this much sooner, and the latecomer can still take its kart over when they arrive.
define('LOUNGE_ROOM_FILL_SECONDS', 45);
// "tout les 10-15 min on reçoit un message d'alerte demandant si on est encore dans la
// queue": a tab left open keeps polling for ever, so waiting on the heartbeat alone would
// let a mogi gather around somebody who walked away.
define('LOUNGE_CONFIRM_SECONDS', 600);
define('LOUNGE_CONFIRM_GRACE_SECONDS', 120);
// Access to ranked, agreed with staff on 2026-09-06: 10000 VS points and a 14-day-old
// account. 0 disables either check.
define('LOUNGE_MIN_ACCOUNT_AGE_DAYS', 14);
define('LOUNGE_MIN_VS_POINTS', 10000);
define('LOUNGE_DISCORD_INVITE', 'https://discord.gg/TNspje9Ykb');
// The tier staff recommend when one player invites another from the online chat.
define('LOUNGE_RECOMMENDED_INVITE_TIER', 'B');
// A mogi is 12 races of ~3 minutes. Past this it is not being played any more, whatever
// the race counter says.
define('LOUNGE_MATCH_MAX_MINUTES', 120);
// Whatever the bot allowance, a mogi needs two people racing each other.
define('LOUNGE_MIN_RACE_PLAYERS', 2);
// "au-delà de 2 bots on devrait pas pouvoir continuer le mogi": past this many absent members
// a mogi is voided, and whoever left it pays more than an absence would have cost them.
define('LOUNGE_MAX_BOTS', 2);
// how the ladder groups a mogi's races in its tables
define('LOUNGE_RACES_PER_GP', 4);
define('LOUNGE_CANCEL_PENALTY', 50);
define('LOUNGE_MAX_STAFF_STRIKES', 10);
// "si tu as raté plus de 4 courses tu prends -25, si tu as joué au moins 8 courses mais raté
// au moins une tu prends -10": the bot races in the member's place, so their result still
// stands and the absence is charged as a flat adjustment on top of it.
define('LOUNGE_ABSENCE_PENALTY_MAJOR', 25);
define('LOUNGE_ABSENCE_PENALTY_MINOR', 10);
define('LOUNGE_ABSENCE_MAJOR_MISSED', 4);
// How long the event log keeps a mogi's history: long enough for a strike to be disputed
// with staff, short enough that the table stays small.
define('LOUNGE_EVENT_RETENTION_DAYS', 90);

// One row per decision the lounge takes - a queue changing state, a race starting, a strike -
// with the ids it was about, so a mogi can be replayed in order when someone reports it went
// wrong. `request` groups the rows one HTTP call produced, and `source` says which call it was:
// most decisions are taken by whoever's poll happened to tick the lounge, not by the player
// they are about.
//
// It goes through PDO directly, for two reasons: a failed write must never break or clutter
// the request it is describing, and the polyfill's mysql_insert_id() reads the connection's
// last insert - so call this after a caller has read theirs, never between.
function lounge_log($event, $refs = array(), $data = null) {
	static $request = null;
	global $dbh, $id;
	if (!($dbh instanceof PDO))
		return;
	if (is_null($request))
		$request = bin2hex(random_bytes(4));
	if (isset($_POST['from']) && ($_POST['from'] === 'widget') && isset($refs['player']) && (intval($refs['player']) === intval($id)))
		$data = array_merge(is_array($data) ? $data : array(), array('from' => 'widget'));
	$columns = array(
		'event' => $event,
		'request' => $request,
		'source' => isset($_SERVER['SCRIPT_NAME']) ? basename($_SERVER['SCRIPT_NAME']) : 'cli',
		'actor' => empty($id) ? null : intval($id),
		'player' => isset($refs['player']) ? intval($refs['player']) : null,
		'queue' => isset($refs['queue']) ? intval($refs['queue']) : null,
		'privgame_key' => isset($refs['key']) ? intval($refs['key']) : null,
		'data' => is_null($data) ? null : json_encode($data)
	);
	try {
		$stmt = $dbh->prepare(
			'INSERT INTO `mklounge_events` (`'. implode('`,`', array_keys($columns)) .'`)
			VALUES ('. implode(',', array_fill(0, count($columns), '?')) .')'
		);
		$stmt->execute(array_values($columns));
	}
	catch (PDOException $e) {
	}
}

function lounge_prune_events() {
	global $dbh;
	if (!($dbh instanceof PDO))
		return;
	try {
		$dbh->exec(
			'DELETE FROM `mklounge_events`
			WHERE created_at < (NOW() - INTERVAL '. LOUNGE_EVENT_RETENTION_DAYS .' DAY)
			LIMIT 5000'
		);
	}
	catch (PDOException $e) {
	}
}

// Everything below is staff-tunable from admin-lounge.php: the ladder is still finding its
// settings, and a deploy per timer is not a workable way to run it. The constants above stay
// the defaults, so an empty `mklounge_settings` behaves exactly as before.
function lounge_settings_schema() {
	return array(
		'default_min_players' => array(
			'default' => LOUNGE_DEFAULT_MIN_PLAYERS, 'min' => 2, 'max' => 12,
			'group' => 'queue', 'unit_en' => 'players', 'unit_fr' => 'joueurs',
			'label_en' => 'Players needed to lock a queue',
			'label_fr' => 'Joueurs requis pour verrouiller une file',
			'help_en' => 'Used when the tier carries no minimum of its own.',
			'help_fr' => 'Utilisé quand le tier n\'a pas son propre minimum.'
		),
		'ready_threshold' => array(
			'default' => LOUNGE_QUEUE_READY_THRESHOLD, 'min' => 2, 'max' => 12,
			'group' => 'queue', 'unit_en' => 'players', 'unit_fr' => 'joueurs',
			'label_en' => 'Lineup size that starts the vote at once',
			'label_fr' => 'Effectif qui lance le vote immédiatement',
			'help_en' => 'A full lineup does not wait out the timer below.',
			'help_fr' => 'Un lobby complet n\'attend pas le chrono ci-dessous.'
		),
		'lock_wait_seconds' => array(
			'default' => LOUNGE_LOCK_WAIT_SECONDS, 'min' => 0, 'max' => 3600,
			'group' => 'queue', 'unit_en' => 'seconds', 'unit_fr' => 'secondes',
			'label_en' => 'Wait after a queue locks, for latecomers',
			'label_fr' => 'Attente après verrouillage, pour les retardataires',
			'help_en' => 'A lineup that just reached the minimum can still grow to 8 before the vote starts.',
			'help_fr' => 'Un lobby qui vient d\'atteindre le minimum peut encore monter à 8 avant le vote.'
		),
		'vote_wait_seconds' => array(
			'default' => LOUNGE_VOTE_WAIT_SECONDS, 'min' => 10, 'max' => 3600,
			'group' => 'queue', 'unit_en' => 'seconds', 'unit_fr' => 'secondes',
			'label_en' => 'Time to vote for the game mode',
			'label_fr' => 'Temps pour voter le mode de jeu',
			'help_en' => 'When it runs out the majority of the votes cast decides.',
			'help_fr' => 'À l\'expiration, la majorité des votes exprimés décide.'
		),
		'drop_delay_seconds' => array(
			'default' => LOUNGE_DROP_DELAY_SECONDS, 'min' => 0, 'max' => 120,
			'group' => 'queue', 'unit_en' => 'seconds', 'unit_fr' => 'secondes',
			'label_en' => 'Time in a list before you may drop out of it',
			'label_fr' => 'Temps dans une file avant de pouvoir la quitter',
			'help_en' => 'Stops players flickering in and out of a gathering list.',
			'help_fr' => 'Évite les allers-retours dans une file en formation.'
		),
		'afk_seconds' => array(
			'default' => LOUNGE_AFK_SECONDS, 'min' => 30, 'max' => 3600,
			'group' => 'queue', 'unit_en' => 'seconds', 'unit_fr' => 'secondes',
			'label_en' => 'Silence before a queued player is dropped',
			'label_fr' => 'Silence avant qu\'un joueur en file soit retiré',
			'help_en' => 'Once the mogi has gathered, it also costs a strike.',
			'help_fr' => 'Une fois le mogi formé, cela coûte aussi un strike.'
		),
		'confirm_seconds' => array(
			'default' => LOUNGE_CONFIRM_SECONDS, 'min' => 60, 'max' => 7200,
			'group' => 'queue', 'unit_en' => 'seconds', 'unit_fr' => 'secondes',
			'label_en' => 'Time in a queue before "are you still there?"',
			'label_fr' => 'Temps en file avant « toujours là ? »',
			'help_en' => 'Keeps a forgotten tab from gathering a mogi around a player who has left.',
			'help_fr' => 'Évite qu\'un onglet oublié fasse se former un mogi autour d\'un joueur parti.'
		),
		'confirm_grace_seconds' => array(
			'default' => LOUNGE_CONFIRM_GRACE_SECONDS, 'min' => 30, 'max' => 3600,
			'group' => 'queue', 'unit_en' => 'seconds', 'unit_fr' => 'secondes',
			'label_en' => 'Grace period to answer it',
			'label_fr' => 'Délai pour y répondre',
			'help_en' => 'No answer removes the player, without a strike.',
			'help_fr' => 'Sans réponse le joueur est retiré, sans strike.'
		),
		'races_per_match' => array(
			'default' => LOUNGE_RACES_PER_MATCH, 'min' => 1, 'max' => 32,
			'group' => 'match', 'unit_en' => 'races', 'unit_fr' => 'courses',
			'label_en' => 'Races per mogi',
			'label_fr' => 'Courses par mogi',
			'help_en' => 'Changing this only affects new matches.',
			'help_fr' => 'Ne change que les parties à venir.'
		),
		'locked_circuit' => array(
			'default' => 0, 'min' => 0, 'max' => 999999999,
			'group' => 'match', 'unit_en' => 'circuit id, 0 = none', 'unit_fr' => 'id du circuit, 0 = aucun',
			'label_en' => 'Circuit that cannot be picked',
			'label_fr' => 'Circuit qui ne peut pas être choisi',
			'help_en' => 'Shown greyed out on the course selection, like a course already played. Applies to players entering a room after the change.',
			'help_fr' => 'Affiché grisé au choix du circuit, comme un circuit déjà joué. S\'applique aux joueurs qui entrent dans une salle après le changement.'
		),
		'room_fill_seconds' => array(
			'default' => LOUNGE_ROOM_FILL_SECONDS, 'min' => 10, 'max' => 600,
			'group' => 'match', 'unit_en' => 'seconds', 'unit_fr' => 'secondes',
			'label_en' => 'Wait for a missing player before a bot takes the seat',
			'label_fr' => 'Attente avant qu\'un bot prenne la place d\'un absent',
			'help_en' => 'The race starts; the latecomer can still take their kart over.',
			'help_fr' => 'La course démarre&nbsp;; le retardataire peut reprendre son kart.'
		),
		'join_timeout_seconds' => array(
			'default' => LOUNGE_JOIN_TIMEOUT_SECONDS, 'min' => 30, 'max' => 3600,
			'group' => 'match', 'unit_en' => 'seconds', 'unit_fr' => 'secondes',
			'label_en' => 'Time to join the room before being marked absent',
			'label_fr' => 'Temps pour rejoindre le salon avant absence',
			'help_en' => 'Past it the absentee gets a strike and the room shrinks.',
			'help_fr' => 'Au-delà, l\'absent prend un strike et le salon rétrécit.'
		),
		'match_max_minutes' => array(
			'default' => LOUNGE_MATCH_MAX_MINUTES, 'min' => 10, 'max' => 600,
			'group' => 'match', 'unit_en' => 'minutes', 'unit_fr' => 'minutes',
			'label_en' => 'Give up on a mogi after',
			'label_fr' => 'Abandonner un mogi au bout de',
			'help_en' => 'Past this it is voided and the lineup released.',
			'help_fr' => 'Au-delà il est annulé et les joueurs sont libérés.'
		),
		'max_bots' => array(
			'default' => LOUNGE_MAX_BOTS, 'min' => 0, 'max' => 7,
			'group' => 'match', 'unit_en' => 'bots', 'unit_fr' => 'bots',
			'label_en' => 'Most bots a mogi can be played with',
			'label_fr' => 'Nombre maximum de bots dans un mogi',
			'help_en' => 'Checked when the join time runs out and at the start of every race: one more absent player and the mogi is voided.',
			'help_fr' => 'Vérifié à la fin du temps pour rejoindre et au début de chaque course&nbsp;: un absent de plus et le mogi est annulé.'
		),
		'absence_major_missed' => array(
			'default' => LOUNGE_ABSENCE_MAJOR_MISSED, 'min' => 0, 'max' => 100,
			'group' => 'sanctions', 'unit_en' => 'races', 'unit_fr' => 'courses',
			'label_en' => 'Races missed before the heavier penalty',
			'label_fr' => 'Courses manquées avant la pénalité lourde',
			'help_en' => 'Miss more than this and the major penalty applies instead of the minor one.',
			'help_fr' => 'Au-delà, la pénalité lourde s\'applique à la place de la légère.'
		),
		'absence_penalty_major' => array(
			'default' => LOUNGE_ABSENCE_PENALTY_MAJOR, 'min' => 0, 'max' => 500,
			'group' => 'sanctions', 'unit_en' => 'MMR', 'unit_fr' => 'MMR',
			'label_en' => 'Penalty for missing more races than that',
			'label_fr' => 'Pénalité au-delà de ce nombre de courses manquées',
			'help_en' => 'Taken off the rating a bot earned in their place.',
			'help_fr' => 'Retirée du score gagné par le bot à sa place.'
		),
		'absence_penalty_minor' => array(
			'default' => LOUNGE_ABSENCE_PENALTY_MINOR, 'min' => 0, 'max' => 500,
			'group' => 'sanctions', 'unit_en' => 'MMR', 'unit_fr' => 'MMR',
			'label_en' => 'Penalty for missing any race at all',
			'label_fr' => 'Pénalité pour toute course manquée',
			'help_en' => 'Applies when they still played most of the mogi.',
			'help_fr' => 'S\'applique s\'ils ont joué la majeure partie du mogi.'
		),
		'cancel_penalty' => array(
			'default' => LOUNGE_CANCEL_PENALTY, 'min' => 0, 'max' => 500,
			'group' => 'sanctions', 'unit_en' => 'MMR', 'unit_fr' => 'MMR',
			'label_en' => 'Penalty for getting a mogi voided',
			'label_fr' => 'Pénalité pour avoir fait annuler un mogi',
			'help_en' => 'Charged to every absent player when there are too many bots. Nobody else is rated.',
			'help_fr' => 'Appliquée à chaque absent quand il y a trop de bots. Personne d\'autre n\'est classé.'
		),
		'strikes_before_ban' => array(
			'default' => LOUNGE_STRIKES_BEFORE_BAN, 'min' => 0, 'max' => 10,
			'group' => 'sanctions', 'unit_en' => 'strikes', 'unit_fr' => 'strikes',
			'label_en' => 'Strikes before a ranked ban',
			'label_fr' => 'Strikes avant un bannissement du classé',
			'help_en' => 'Set to 0 to never ban automatically.',
			'help_fr' => 'Mettre 0 pour ne jamais bannir automatiquement.'
		),
		'ban_minutes' => array(
			'default' => LOUNGE_BAN_MINUTES, 'min' => 1, 'max' => 525600,
			'group' => 'sanctions', 'unit_en' => 'minutes', 'unit_fr' => 'minutes',
			'label_en' => 'How long that ban lasts',
			'label_fr' => 'Durée de ce bannissement',
			'help_en' => 'In minutes: 1440 is a day, 10080 a week.',
			'help_fr' => 'En minutes : 1440 pour un jour, 10080 pour une semaine.'
		),
		'strike_expiry_days' => array(
			'default' => LOUNGE_STRIKE_EXPIRY_DAYS, 'min' => 0, 'max' => 365,
			'group' => 'sanctions', 'unit_en' => 'days', 'unit_fr' => 'jours',
			'label_en' => 'A strike expires after',
			'label_fr' => 'Un strike expire au bout de',
			'help_en' => 'Counted from the day it was given, including for strikes already given. 0 means never.',
			'help_fr' => 'Compté à partir du jour où il a été donné, y compris pour les strikes déjà donnés. 0 pour jamais.'
		),
		'min_vs_points' => array(
			'default' => LOUNGE_MIN_VS_POINTS, 'min' => 0, 'max' => 1000000,
			'group' => 'sanctions', 'unit_en' => 'VS points', 'unit_fr' => 'points VS',
			'label_en' => 'Online (VS) points required to enter ranked',
			'label_fr' => 'Points en ligne (VS) requis pour le classé',
			'help_en' => 'Points from normal online play, not from ranked. 0 disables the check.',
			'help_fr' => 'Points du mode en ligne normal, pas du classé. 0 désactive la vérification.'
		),
		'min_account_age_days' => array(
			'default' => LOUNGE_MIN_ACCOUNT_AGE_DAYS, 'min' => 0, 'max' => 365,
			'group' => 'sanctions', 'unit_en' => 'days', 'unit_fr' => 'jours',
			'label_en' => 'Account age required to enter ranked',
			'label_fr' => 'Ancienneté du compte requise pour le classé',
			'help_en' => '0 disables the check.',
			'help_fr' => '0 désactive la vérification.'
		),
		'discord_enabled' => array(
			'default' => LOUNGE_DISCORD_ENABLED, 'min' => 0, 'max' => 1,
			'group' => 'discord', 'unit_en' => '1 = on', 'unit_fr' => '1 = activé',
			'label_en' => 'Post lounge notifications to Discord',
			'label_fr' => 'Publier les notifications du lounge sur Discord',
			'help_en' => 'Needs the Discord bot to be set up on the server.',
			'help_fr' => 'Nécessite que le bot Discord soit configuré sur le serveur.'
		),
		'discord_dry_run' => array(
			'default' => LOUNGE_DISCORD_DRY_RUN, 'min' => 0, 'max' => 1,
			'group' => 'discord', 'unit_en' => '1 = on', 'unit_fr' => '1 = activé',
			'label_en' => 'Build the messages but never send them',
			'label_fr' => 'Composer les messages sans jamais les envoyer',
			'help_en' => 'Everything is still written to the notification log, so you can see what would be posted.',
			'help_fr' => 'Tout est quand même écrit dans le journal des notifications, pour voir ce qui serait publié.'
		),
		'discord_here_minutes' => array(
			'default' => LOUNGE_DISCORD_HERE_MINUTES, 'min' => 1, 'max' => 1440,
			'group' => 'discord', 'unit_en' => 'minutes', 'unit_fr' => 'minutes',
			'label_en' => 'Repeat the @here reminder every',
			'label_fr' => 'Répéter le rappel @here toutes les',
			'help_en' => 'Only while at least one player is waiting in that tier.',
			'help_fr' => 'Uniquement tant qu\'au moins un joueur attend dans ce tier.'
		),
		'discord_mllu_seconds' => array(
			'default' => LOUNGE_DISCORD_MLLU_SECONDS, 'min' => 5, 'max' => 600,
			'group' => 'discord', 'unit_en' => 'seconds', 'unit_fr' => 'secondes',
			'label_en' => 'Refresh the #mllu summary at most every',
			'label_fr' => 'Rafraîchir le récapitulatif #mllu au plus toutes les',
			'help_en' => 'A queue change rewrites it immediately whatever this says.',
			'help_fr' => 'Un changement dans une file le réécrit immédiatement quoi qu\'il arrive.'
		),
		'draft_pick_seconds' => array(
			'default' => LOUNGE_DRAFT_PICK_SECONDS, 'min' => 10, 'max' => 300,
			'group' => 'queue', 'unit_en' => 'seconds', 'unit_fr' => 'secondes',
			'label_en' => 'Time a captain has for each pick',
			'label_fr' => 'Temps dont dispose un capitaine pour chaque choix',
			'help_en' => 'On a timeout the highest-rated players left are picked for them.',
			'help_fr' => 'En cas d\'expiration, les joueurs les mieux classés restants sont choisis à sa place.'
		),
		'default_mmr' => array(
			'default' => LOUNGE_DEFAULT_MMR, 'min' => 0, 'max' => 10000,
			'group' => 'rating', 'unit_en' => 'MMR', 'unit_fr' => 'MMR',
			'label_en' => 'Starting rating for a new player',
			'label_fr' => 'Classement de départ d\'un nouveau joueur',
			'help_en' => 'Only applies to players who have not played yet.',
			'help_fr' => 'Ne concerne que les joueurs n\'ayant pas encore joué.'
		),
		'mmr_min' => array(
			'default' => LOUNGE_MMR_MIN, 'min' => 0, 'max' => 10000,
			'group' => 'rating', 'unit_en' => 'MMR', 'unit_fr' => 'MMR',
			'label_en' => 'Rating floor',
			'label_fr' => 'Plancher du classement',
			'help_en' => 'A player can never drop below this.',
			'help_fr' => 'Un joueur ne peut jamais descendre en dessous.'
		)
	);
}

// The course selection numbers a multicup's courses 1, 2, 3... in cup order, and only knows a
// circuit's id once it is loaded, so the locked circuit is handed over as its position.
function lounge_locked_tracks($multicupId) {
	$circuitId = lounge_setting('locked_circuit');
	if (!$circuitId)
		return array();
	$tracks = array();
	$ref = 0;
	$cups = mysql_query('SELECT c.circuit0,c.circuit1,c.circuit2,c.circuit3 FROM `mkmcups_tracks` t INNER JOIN `mkcups` c ON t.cup=c.id WHERE t.mcup="'. intval($multicupId) .'" ORDER BY t.ordering');
	while ($cup = mysql_fetch_array($cups)) {
		for ($i=0;$i<4;$i++) {
			$ref++;
			if ($cup['circuit'.$i] == $circuitId)
				$tracks[] = $ref;
		}
	}
	return $tracks;
}

function lounge_setting($name) {
	global $loungeSettingsCache;
	$schema = lounge_settings_schema();
	if (!isset($schema[$name]))
		return null;
	if (!isset($loungeSettingsCache)) {
		$loungeSettingsCache = array();
		$res = mysql_query('SELECT name, value FROM `mklounge_settings`');
		while ($row = mysql_fetch_array($res))
			$loungeSettingsCache[$row['name']] = $row['value'];
	}
	if (!isset($loungeSettingsCache[$name]))
		return intval($schema[$name]['default']);
	// A row left over from a renamed or retuned setting must never widen a bound.
	return max($schema[$name]['min'], min($schema[$name]['max'], intval($loungeSettingsCache[$name])));
}

function lounge_set_setting($name, $value) {
	$schema = lounge_settings_schema();
	if (!isset($schema[$name]))
		return false;
	$value = max($schema[$name]['min'], min($schema[$name]['max'], intval($value)));
	mysql_query(
		'INSERT INTO `mklounge_settings` (name, value) VALUES ("'. mysql_real_escape_string($name) .'", "'. $value .'")
		ON DUPLICATE KEY UPDATE value="'. $value .'"'
	);
	global $loungeSettingsCache;
	$loungeSettingsCache[$name] = $value;
	return true;
}

function lounge_get_season_multicup() {
	$row = mysql_fetch_array(mysql_query(
		'SELECT multicup_id FROM `mklounge_seasons` WHERE id="'. LOUNGE_CURRENT_SEASON .'"'
	));
	return $row ? intval($row['multicup_id']) : 0;
}

// Held for the request: the leaderboard resolves a rank per row, and a hundred rows is a
// hundred queries otherwise.
function lounge_ranks() {
	global $loungeRanksCache;
	if (isset($loungeRanksCache))
		return $loungeRanksCache;
	$loungeRanksCache = array();
	$res = mysql_query(
		'SELECT code, label, color, min_mmr FROM `mklounge_ranks` ORDER BY min_mmr DESC'
	);
	while ($row = mysql_fetch_array($res)) {
		$loungeRanksCache[] = array(
			'code' => $row['code'],
			'label' => $row['label'],
			'color' => $row['color'],
			'min_mmr' => intval($row['min_mmr'])
		);
	}
	return $loungeRanksCache;
}

// The rank colours run from near-black (Master) to near-white (Silver), so text set on one is
// black or white depending on how dark it is - the same rule as the lounge's rank chips.
function lounge_rank_ink($color) {
	$hex = ltrim($color, '#');
	if (strlen($hex) === 3)
		$hex = $hex[0].$hex[0].$hex[1].$hex[1].$hex[2].$hex[2];
	$rgb = hexdec($hex);
	$luma = 0.299 * (($rgb >> 16) & 255) + 0.587 * (($rgb >> 8) & 255) + 0.114 * ($rgb & 255);
	return ($luma > 150) ? '#000' : '#fff';
}

// A ladder row is the rank colour laid translucent over the table's background. Every other
// row takes a second shade of it, as the other leaderboards stripe theirs: more opaque under
// white text, more see-through under black, so it moves away from the text either way.
function lounge_rank_row_backgrounds($color) {
	$stripeAlpha = (lounge_rank_ink($color) === '#fff') ? 'e6' : '88';
	return array($color .'bb', $color . $stripeAlpha);
}

// Shown the way Lorenzi's ladder shows it: whole points dropped, never rounded up, and a
// change as the difference of the two ratings shown, so before + change = after on screen.
function lounge_display_mmr($mmr) {
	return (int) floor(floatval($mmr));
}

function lounge_display_mmr_delta($before, $after) {
	return lounge_display_mmr($after) - lounge_display_mmr($before);
}

function lounge_rank_for_mmr($mmr) {
	foreach (lounge_ranks() as $rank) {
		if ($mmr >= $rank['min_mmr'])
			return array(
				'code' => $rank['code'],
				'label' => $rank['label'],
				'color' => $rank['color']
			);
	}
	return null;
}

// The ladder marks a player who changed rank in a mogi with an arrow on the new rank. A first
// mogi of the season starts from a placement, not from a rank the player held.
function lounge_rank_move($row) {
	if (is_null($row['mmr_before']) || is_null($row['mmr_after']) || $row['first_rated'])
		return 0;
	$before = lounge_rank_for_mmr(floatval($row['mmr_before']));
	$after = lounge_rank_for_mmr(floatval($row['mmr_after']));
	if (!$before || !$after || ($before['code'] === $after['code']))
		return 0;
	return (floatval($row['mmr_after']) > floatval($row['mmr_before'])) ? 1 : -1;
}

// Read across every season, so a ban outlives the season it was given in.
function lounge_player_ban($playerId) {
	$row = mysql_fetch_array(mysql_query(
		'SELECT MAX(banned_until) AS banned_until FROM `mklounge_players`
		WHERE player="'. intval($playerId) .'" AND banned_until > NOW()'
	));
	$until = $row ? $row['banned_until'] : null;
	return array(
		'until' => $until,
		'permanent' => !is_null($until) && ($until >= LOUNGE_PERMANENT_BAN)
	);
}

function lounge_lift_ban($playerId) {
	mysql_query('UPDATE `mklounge_players` SET banned_until=NULL WHERE player="'. intval($playerId) .'"');
}

function lounge_get_player_state($playerId) {
	$row = mysql_fetch_array(mysql_query(
		'SELECT mmr, peak_mmr, games, wins, total_score, placed
		FROM `mklounge_players`
		WHERE player="'. intval($playerId) .'" AND season="'. LOUNGE_CURRENT_SEASON .'"'
	));
	$ban = lounge_player_ban($playerId);
	if ($row) {
		$games = intval($row['games']);
		return array(
			'mmr' => lounge_display_mmr($row['mmr']),
			'peak_mmr' => lounge_display_mmr($row['peak_mmr']),
			'games' => $games,
			'wins' => intval($row['wins']),
			'total_score' => intval($row['total_score']),
			'avg_score' => $games ? round(intval($row['total_score']) / $games, 1) : null,
			'strikes' => lounge_active_strike_count($playerId),
			'banned_until' => $ban['until'],
			'banned_permanently' => $ban['permanent'],
			'placed' => intval($row['placed']),
			'rank' => lounge_rank_for_mmr($row['mmr'])
		);
	}
	return array(
		'mmr' => lounge_setting('default_mmr'),
		'peak_mmr' => lounge_setting('default_mmr'),
		'games' => 0,
		'wins' => 0,
		'total_score' => 0,
		'avg_score' => null,
		'strikes' => 0,
		'banned_until' => $ban['until'],
		'banned_permanently' => $ban['permanent'],
		'placed' => 0,
		'rank' => lounge_rank_for_mmr(lounge_setting('default_mmr'))
	);
}

// The entry criteria on their own. This is what decides whether ranked is offered to a player
// at all, as opposed to whether they may queue this second - the rules tick is a gate inside
// the lounge, not a reason to hide it from someone who has earned their way in.
// A season is announced ahead of its start, and ranked stays out of sight until then: every
// entry point asks lounge_is_eligible(), so this one check keeps them all closed. Compared in
// SQL, whose clock is the one started_at was written in.
function lounge_season_start() {
	global $loungeSeasonStart;
	if (!isset($loungeSeasonStart)) {
		$row = mysql_fetch_array(mysql_query(
			'SELECT started_at, started_at > NOW() AS upcoming FROM `mklounge_seasons`
			WHERE id="'. LOUNGE_CURRENT_SEASON .'"'
		));
		$loungeSeasonStart = array(
			'at' => $row ? $row['started_at'] : null,
			'upcoming' => $row && $row['upcoming']
		);
	}
	return $loungeSeasonStart;
}

function lounge_entry_error($playerId) {
	$row = mysql_fetch_array(mysql_query(
		'SELECT j.banned, j.deleted, j.pts_vs,
			DATEDIFF(NOW(), p.sub_date) AS account_age
		FROM `mkjoueurs` j
		LEFT JOIN `mkprofiles` p ON p.id=j.id
		WHERE j.id="'. intval($playerId) .'"'
	));
	if (!$row || $row['deleted'])
		return 'no_account';
	if ($row['banned'])
		return 'site_banned';
	$season = lounge_season_start();
	if ($season['upcoming'])
		return 'season_not_started';
	$minAge = lounge_setting('min_account_age_days');
	if ($minAge && !is_null($row['account_age']) && intval($row['account_age']) < $minAge)
		return 'account_too_new';
	if (intval($row['pts_vs']) < lounge_setting('min_vs_points'))
		return 'not_enough_points';
	return null;
}

function lounge_is_eligible($playerId) {
	return $playerId && !lounge_entry_error($playerId);
}

function lounge_access_error($playerId) {
	$error = lounge_entry_error($playerId);
	if ($error)
		return $error;
	if (!lounge_has_accepted_rules($playerId))
		return 'rules_not_accepted';
	return null;
}

function lounge_has_ever_queued($playerId) {
	return (bool) mysql_fetch_array(mysql_query(
		'SELECT 1 FROM `mklounge_queue_members` WHERE player="'. intval($playerId) .'" LIMIT 1'
	));
}

// Shown on online.php once a player crosses the entry criteria, and kept out of the way after
// they have either used ranked or said they do not want telling again.
function lounge_should_show_unlock_banner($playerId) {
	if (!lounge_is_eligible($playerId))
		return false;
	$row = mysql_fetch_array(mysql_query(
		'SELECT unlock_dismissed_at FROM `mklounge_players`
		WHERE player="'. intval($playerId) .'" AND season="'. LOUNGE_CURRENT_SEASON .'"'
	));
	if ($row && $row['unlock_dismissed_at'])
		return false;
	return !lounge_has_ever_queued($playerId);
}

// Any of these can be the first to create a player's season row, so each one seeds the
// starting rating from the setting rather than leaving the column default to it.
function lounge_upsert_player($playerId, $values, $onDuplicate) {
	$mmr = '"'. lounge_mmr_sql(lounge_setting('default_mmr')) .'"';
	$values = array_merge(array('mmr' => $mmr, 'peak_mmr' => $mmr), $values);
	mysql_query(
		'INSERT INTO `mklounge_players` (player, season, '. implode(', ', array_keys($values)) .')
		VALUES ("'. intval($playerId) .'", "'. LOUNGE_CURRENT_SEASON .'", '. implode(', ', $values) .')
		ON DUPLICATE KEY UPDATE '. $onDuplicate
	);
}

function lounge_dismiss_unlock_banner($playerId) {
	lounge_upsert_player($playerId, array('unlock_dismissed_at' => 'NOW()'), 'unlock_dismissed_at=NOW()');
}

// Staff want every player to have seen the rules once before their first queue, the way any
// terms-of-use checkbox works. Recorded per season, so a new season asks again.
function lounge_has_accepted_rules($playerId) {
	return (bool) mysql_fetch_array(mysql_query(
		'SELECT 1 AS ok FROM `mklounge_players`
		WHERE player="'. intval($playerId) .'" AND season="'. LOUNGE_CURRENT_SEASON .'"
		AND rules_accepted_at IS NOT NULL'
	));
}

function lounge_accept_rules($playerId) {
	lounge_upsert_player($playerId, array('rules_accepted_at' => 'NOW()'), 'rules_accepted_at=IFNULL(rules_accepted_at, NOW())');
}

// Whether ranked can be offered to a player: the entry criteria, and no ban from it. The rules
// tick is asked for in the lounge itself.
function lounge_can_play($playerId) {
	if (!lounge_is_eligible($playerId))
		return false;
	$ban = lounge_player_ban($playerId);
	return !$ban['until'];
}

// The tiers of an invitation from the online chat: one is open when both players could queue in it.
function lounge_invite_tiers($inviterId, $inviteeId) {
	$open = lounge_can_play($inviterId) && lounge_can_play($inviteeId);
	if ($open) {
		$inviter = lounge_get_player_state($inviterId);
		$invitee = lounge_get_player_state($inviteeId);
	}
	$tiers = array();
	$res = mysql_query('SELECT id, code, label, min_mmr, max_mmr FROM `mklounge_tiers` ORDER BY ordering');
	while ($tier = mysql_fetch_array($res)) {
		$tierOpen = $open && lounge_tier_eligible($tier, $inviter['mmr']) && lounge_tier_eligible($tier, $invitee['mmr']);
		$tiers[] = array(
			'id' => intval($tier['id']),
			'label' => $tier['label'],
			'open' => $tierOpen,
			'recommended' => $tierOpen && ($tier['code'] === LOUNGE_RECOMMENDED_INVITE_TIER)
		);
	}
	return $tiers;
}

// An accepted invitation lets its two players into the tier's queue straight from the
// character screen. Kept in the session, so a shared link joins nobody else.
define('LOUNGE_INVITE_JOIN_SECONDS', 3600);
function lounge_grant_invite_join($tierId) {
	$_SESSION['lounge_invite_join'][intval($tierId)] = time();
}
function lounge_take_invite_join($tierId) {
	$tierId = intval($tierId);
	if (!isset($_SESSION['lounge_invite_join'][$tierId]))
		return false;
	$grantedAt = $_SESSION['lounge_invite_join'][$tierId];
	unset($_SESSION['lounge_invite_join'][$tierId]);
	return (time() - $grantedAt) <= LOUNGE_INVITE_JOIN_SECONDS;
}

function lounge_access_requirements() {
	return array(
		'min_vs_points' => lounge_setting('min_vs_points'),
		'min_account_age_days' => lounge_setting('min_account_age_days')
	);
}

// The entry criteria next to where the player stands on each, so a player who cannot queue
// can be told what is missing.
function lounge_access_progress($playerId) {
	$row = mysql_fetch_array(mysql_query(
		'SELECT j.pts_vs, DATEDIFF(NOW(), p.sub_date) AS account_age
		FROM `mkjoueurs` j LEFT JOIN `mkprofiles` p ON p.id=j.id
		WHERE j.id="'. intval($playerId) .'"'
	));
	return array(
		'requirements' => lounge_access_requirements(),
		'vs_points' => $row ? intval($row['pts_vs']) : 0,
		'account_age_days' => ($row && !is_null($row['account_age'])) ? intval($row['account_age']) : null
	);
}

// Lineups a given player could actually walk into: the entry criteria, then the tier's own
// MMR band. Tier All has no band, so it shows to every eligible player including one who has
// never queued. A lineup the player is already standing in is not an invitation.
// Read as-is, without ticking the lounge, so a member is only counted while their lounge page is
// still sending heartbeats: once everyone has closed it, nothing may come along to drop them,
// and the home page would go on advertising a lineup nobody is in.
function lounge_open_queues_for($playerId) {
	if (!lounge_is_eligible($playerId) || lounge_get_committed_queue($playerId))
		return array();
	$state = lounge_get_player_state($playerId);
	$queues = array();
	$res = mysql_query(
		'SELECT q.id, q.status, t.code, t.label, t.min_mmr, t.max_mmr,
			COUNT(m.player) AS players,
			SUM(m.player="'. intval($playerId) .'") AS mine
		FROM `mklounge_queues` q
		INNER JOIN `mklounge_tiers` t ON t.id=q.tier
		INNER JOIN `mklounge_queue_members` m ON m.queue=q.id AND m.dropped_at IS NULL
			AND m.last_heartbeat > (NOW() - INTERVAL '. intval(lounge_setting('afk_seconds')) .' SECOND)
		WHERE q.season="'. LOUNGE_CURRENT_SEASON .'"
		AND q.status IN ("open","locked","voting","drafting")
		GROUP BY q.id
		ORDER BY players DESC, q.id'
	);
	while ($row = mysql_fetch_array($res)) {
		if (intval($row['mine']) || !intval($row['players']))
			continue;
		if (!lounge_tier_eligible($row, $state['mmr']))
			continue;
		$queues[] = array(
			'id' => intval($row['id']),
			'tier_code' => $row['code'],
			'label' => $row['label'],
			'status' => $row['status'],
			'players' => intval($row['players']),
			'members' => lounge_queue_members(intval($row['id']))
		);
	}
	return $queues;
}

// Everyone who has ever queued gets told when a lineup they could join starts gathering. The
// row is claimed per (queue, joiner) so a player who leaves and comes back does not notify
// twice, and menu.php drops it again once the lineup is gone or full.
function lounge_notify_queue_join($queueId, $joinerId) {
	$queue = mysql_fetch_array(mysql_query(
		'SELECT t.code, t.min_mmr, t.max_mmr FROM `mklounge_queues` q
		INNER JOIN `mklounge_tiers` t ON t.id=q.tier
		WHERE q.id="'. intval($queueId) .'"'
	));
	if (!$queue)
		return;
	$link = intval($queueId) .','. intval($joinerId);
	$res = mysql_query(
		'SELECT p.player, p.mmr FROM `mklounge_players` p
		LEFT JOIN `mknotifs` n ON n.user=p.player AND n.type="lounge_queue" AND n.link="'. $link .'"
		WHERE p.season="'. LOUNGE_CURRENT_SEASON .'" AND p.player!="'. intval($joinerId) .'"
		AND n.id IS NULL
		AND p.player NOT IN (
			SELECT m.player FROM `mklounge_queue_members` m
			WHERE m.queue="'. intval($queueId) .'" AND m.dropped_at IS NULL
		)'
	);
	$targets = array();
	while ($row = mysql_fetch_array($res)) {
		if (!lounge_tier_eligible($queue, lounge_display_mmr($row['mmr'])))
			continue;
		if (!lounge_is_eligible($row['player']))
			continue;
		$targets[] = intval($row['player']);
	}
	foreach ($targets as $target) {
		mysql_query(
			'INSERT INTO `mknotifs` SET type="lounge_queue",
			user="'. $target .'", link="'. $link .'"'
		);
	}
}

function lounge_tier_eligible($tier, $mmr) {
	if ($tier['code'] === 'all')
		return true;
	if ($mmr < intval($tier['min_mmr']))
		return false;
	if (!is_null($tier['max_mmr']) && $mmr > intval($tier['max_mmr']))
		return false;
	return true;
}

function lounge_get_tier($tierId) {
	return mysql_fetch_array(mysql_query(
		'SELECT id, code, label, min_mmr, max_mmr
		FROM `mklounge_tiers` WHERE id="'. intval($tierId) .'"'
	));
}

// A player can wait in several tiers at once, but only until one of them gathers: past "open",
// a lineup holds its members and they are in no other. So the lineup that counts - the one to
// vote in, to draft in, to be sent to the room of - always comes first here, and $queueId only
// picks between lineups that are all still open.
function lounge_get_active_queue_for_player($playerId, $queueId = 0) {
	return mysql_fetch_array(mysql_query(
		'SELECT q.* FROM `mklounge_queues` q
		INNER JOIN `mklounge_queue_members` m ON m.queue=q.id
		WHERE m.player="'. intval($playerId) .'"
		AND m.dropped_at IS NULL
		AND q.status IN ("open","locked","voting","drafting","launching","launched")
		ORDER BY (q.status="open"), (q.id="'. intval($queueId) .'") DESC, m.joined_at, q.id
		LIMIT 1'
	));
}

function lounge_get_committed_queue($playerId) {
	$queue = lounge_get_active_queue_for_player($playerId);
	return ($queue && ($queue['status'] !== 'open')) ? $queue : null;
}

// A write that failed inside a transaction may have rolled the whole of it back, and the
// statements after it would then run on their own: it has to stop there.
function lounge_write($sql) {
	global $q;
	$q = mysql_query($sql);
	if ($q === false)
		throw new RuntimeException('lounge: '. mysql_error());
	return mysql_affected_rows();
}

// Every change to who stands in a gathering lineup, or to whether it has gathered, goes through
// here: one lock for all the queues, because a lineup gathering takes players out of the others.
// Taken before the transaction starts, it makes everything read inside current. No other lock is
// taken under it and nothing in there talks to Discord: the players a gathering lineup took out of
// other queues are announced once it is committed. Without $wait, null when it is busy.
function lounge_change_lineups($change, $wait = true) {
	global $loungeReleased;
	$lock = 'mkpc-lounge-lineups';
	if ($wait)
		lounge_get_lock($lock);
	else {
		$row = mysql_fetch_array(mysql_query('SELECT GET_LOCK("'. $lock .'", 0) AS got'));
		if (!$row || !$row['got'])
			return null;
	}
	try {
		for ($attempt = 1; ; $attempt++) {
			try {
				$loungeReleased = array();
				lounge_write('START TRANSACTION');
				$result = $change();
				lounge_write('COMMIT');
				break;
			}
			catch (RuntimeException $e) {
				mysql_query('ROLLBACK');
				if ($attempt >= 3)
					throw $e;
			}
		}
	}
	finally {
		mysql_query('SELECT RELEASE_LOCK("'. $lock .'")');
	}
	$released = $loungeReleased;
	$loungeReleased = array();
	lounge_announce_released($released);
	return $result;
}

// The open lineups a player was taken out of when the given one gathered around them. Nothing
// else can remove them from a queue after that: a committed player is in no other.
function lounge_released_tiers($queueId, $playerId) {
	$tiers = array();
	$res = mysql_query(
		'SELECT t.label FROM `mklounge_queue_members` m
		INNER JOIN `mklounge_queues` q ON q.id=m.queue
		INNER JOIN `mklounge_queue_members` r ON r.player=m.player AND r.queue!=m.queue
			AND r.dropped_at >= GREATEST(m.joined_at, q.locked_at)
		INNER JOIN `mklounge_queues` rq ON rq.id=r.queue AND rq.launched_at IS NULL
		INNER JOIN `mklounge_tiers` t ON t.id=rq.tier
		WHERE m.queue="'. intval($queueId) .'" AND m.player="'. intval($playerId) .'" AND m.dropped_at IS NULL
		GROUP BY t.id ORDER BY t.ordering'
	);
	while ($row = mysql_fetch_array($res))
		$tiers[] = $row['label'];
	return $tiers;
}

function lounge_tiers_for($mmr) {
	$counts = array();
	$res = mysql_query(
		'SELECT q.tier, COUNT(*) AS n FROM `mklounge_queue_members` m
		INNER JOIN `mklounge_queues` q ON m.queue=q.id
		WHERE q.status IN ("open","locked","voting","drafting")
		AND m.dropped_at IS NULL
		GROUP BY q.tier'
	);
	while ($row = mysql_fetch_array($res))
		$counts[intval($row['tier'])] = intval($row['n']);

	$tiers = array();
	$res = mysql_query(
		'SELECT id, code, label, min_mmr, max_mmr, min_players
		FROM `mklounge_tiers` ORDER BY ordering'
	);
	while ($tier = mysql_fetch_array($res)) {
		$tierId = intval($tier['id']);
		$tiers[] = array(
			'id' => $tierId,
			'code' => $tier['code'],
			'label' => $tier['label'],
			'min_mmr' => intval($tier['min_mmr']),
			'max_mmr' => is_null($tier['max_mmr']) ? null : intval($tier['max_mmr']),
			'min_players' => intval($tier['min_players']) ? intval($tier['min_players']) : lounge_setting('default_min_players'),
			'eligible' => lounge_tier_eligible($tier, $mmr),
			'queue_count' => isset($counts[$tierId]) ? $counts[$tierId] : 0
		);
	}
	return $tiers;
}

// What a member still has to wait before dropping out, or before being dropped for not
// answering the "still there?" prompt.
function lounge_member_timers_sql($alias) {
	$confirm = intval(lounge_setting('confirm_seconds'));
	$confirmLimit = intval(lounge_setting('confirm_seconds') + lounge_setting('confirm_grace_seconds'));
	return '('. $alias .'.confirmed_at < (NOW() - INTERVAL '. $confirm .' SECOND)) AS confirm_due,
		GREATEST(0, UNIX_TIMESTAMP('. $alias .'.confirmed_at) + '. $confirmLimit .'
			- UNIX_TIMESTAMP(NOW())) AS confirm_seconds_left,
		GREATEST(0, UNIX_TIMESTAMP('. $alias .'.joined_at) + '. intval(lounge_setting('drop_delay_seconds')) .'
			- UNIX_TIMESTAMP(NOW())) AS drop_seconds_left';
}

function lounge_queue_timers_sql($alias) {
	return 'GREATEST(0, UNIX_TIMESTAMP('. $alias .'.locked_at) + '. intval(lounge_setting('lock_wait_seconds')) .' - UNIX_TIMESTAMP(NOW())) AS lock_seconds_left,
		GREATEST(0, UNIX_TIMESTAMP('. $alias .'.ready_at) + '. intval(lounge_setting('vote_wait_seconds')) .' - UNIX_TIMESTAMP(NOW())) AS vote_seconds_left';
}

// The lineups a player is in, down to what the mini-player shows of them. null when the query
// failed: no answer is not the same as not being queued, which would stop the widget's heartbeat.
function lounge_player_queues_summary($playerId) {
	$res = mysql_query(
		'SELECT q.id, q.tier, q.status, q.locked_at, q.ready_at, q.privgame_key, t.label AS tier_label, t.min_players,
			'. lounge_queue_timers_sql('q') .',
			'. lounge_member_timers_sql('m') .',
			(SELECT COUNT(*) FROM `mklounge_queue_members` c
				WHERE c.queue=q.id AND c.dropped_at IS NULL) AS players
		FROM `mklounge_queue_members` m
		INNER JOIN `mklounge_queues` q ON q.id=m.queue
			AND q.status IN ("open","locked","voting","drafting","launching","launched")
		INNER JOIN `mklounge_tiers` t ON t.id=q.tier
		WHERE m.player="'. intval($playerId) .'" AND m.dropped_at IS NULL
		ORDER BY (q.status="open"), m.joined_at, q.id'
	);
	if (!$res)
		return null;
	$queues = array();
	while ($row = mysql_fetch_array($res)) {
		$gathering = in_array($row['status'], array('open', 'locked'));
		$picking = false;
		if ($row['status'] === 'drafting') {
			$draft = lounge_draft_state($row['id']);
			$picking = $draft && count($draft['available']);
		}
		$queues[] = array(
			'id' => intval($row['id']),
			'tier' => intval($row['tier']),
			'tier_label' => $row['tier_label'],
			'status' => $row['status'],
			'players' => intval($row['players']),
			'lock_threshold' => intval($row['min_players']) ? intval($row['min_players']) : lounge_setting('default_min_players'),
			'released' => ($row['status'] === 'open') ? array() : lounge_released_tiers($row['id'], $playerId),
			'ready_threshold' => lounge_setting('ready_threshold'),
			'locked_at' => $row['locked_at'],
			'lock_seconds_left' => is_null($row['locked_at']) ? null : intval($row['lock_seconds_left']),
			'vote_seconds_left' => is_null($row['ready_at']) ? null : intval($row['vote_seconds_left']),
			'draft_picking' => (bool) $picking,
			'drop_seconds_left' => intval($row['drop_seconds_left']),
			'confirm_due' => $gathering && intval($row['confirm_due']),
			'confirm_seconds_left' => intval($row['confirm_seconds_left']),
			'multicup_id' => ($row['status'] === 'launched') ? lounge_get_season_multicup() : null,
			'privgame_key' => $row['privgame_key'] ? intval($row['privgame_key']) : null
		);
	}
	return $queues;
}

// Row by row on the primary key, so that a poll never holds one membership while it waits for
// another that a gathering lineup is busy releasing.
function lounge_player_heartbeat($playerId, $minAge, $confirmed = false) {
	$res = mysql_query(
		'SELECT m.queue FROM `mklounge_queue_members` m
		INNER JOIN `mklounge_queues` q ON q.id=m.queue
			AND q.status IN ("open","locked","voting","drafting","launching","launched")
		WHERE m.player="'. intval($playerId) .'" AND m.dropped_at IS NULL
		AND m.last_heartbeat <= (NOW() - INTERVAL '. intval($minAge) .' SECOND)
		ORDER BY m.queue'
	);
	$queueIds = array();
	while ($row = mysql_fetch_array($res))
		$queueIds[] = intval($row['queue']);
	foreach ($queueIds as $queueId) {
		mysql_query(
			'UPDATE `mklounge_queue_members` SET last_heartbeat=NOW()'. ($confirmed ? ', confirmed_at=NOW()' : '') .'
			WHERE queue="'. $queueId .'" AND player="'. intval($playerId) .'" AND dropped_at IS NULL'
		);
	}
}

function lounge_active_member_count($queueId) {
	$row = mysql_fetch_array(mysql_query(
		'SELECT COUNT(*) AS n FROM `mklounge_queue_members`
		WHERE queue="'. intval($queueId) .'" AND dropped_at IS NULL'
	));
	return $row ? intval($row['n']) : 0;
}

function lounge_queue_members($queueId) {
	$members = array();
	$res = mysql_query(
		'SELECT m.player, m.joined_at, m.last_heartbeat, m.perso, m.team, j.nom,
			COALESCE(p.mmr, '. lounge_setting('default_mmr') .') AS mmr
		FROM `mklounge_queue_members` m
		INNER JOIN `mkjoueurs` j ON j.id=m.player
		LEFT JOIN `mklounge_players` p ON p.player=m.player AND p.season="'. LOUNGE_CURRENT_SEASON .'"
		WHERE m.queue="'. intval($queueId) .'" AND m.dropped_at IS NULL
		ORDER BY m.joined_at'
	);
	while ($row = mysql_fetch_array($res)) {
		$members[] = array(
			'id' => intval($row['player']),
			'name' => $row['nom'],
			'mmr' => intval($row['mmr']),
			'perso' => $row['perso'],
			'team' => is_null($row['team']) ? null : intval($row['team']),
			'joined_at' => $row['joined_at']
		);
	}
	return $members;
}

function lounge_queue_state($queueId, $forPlayerId = null) {
	$queue = mysql_fetch_array(mysql_query(
		'SELECT q.*, t.code AS tier_code, t.label AS tier_label,
			t.min_players,
			'. lounge_queue_timers_sql('q') .'
		FROM `mklounge_queues` q
		INNER JOIN `mklounge_tiers` t ON t.id=q.tier
		WHERE q.id="'. intval($queueId) .'"'
	));
	if (!$queue) return null;
	$members = lounge_queue_members($queueId);
	$confirmDue = false;
	$confirmSecondsLeft = null;
	$dropSecondsLeft = 0;
	if ($forPlayerId) {
		$me = mysql_fetch_array(mysql_query(
			'SELECT '. lounge_member_timers_sql('m') .'
			FROM `mklounge_queue_members` m
			WHERE queue="'. intval($queueId) .'" AND player="'. intval($forPlayerId) .'" AND dropped_at IS NULL'
		));
		if ($me) {
			$confirmDue = (bool) intval($me['confirm_due']);
			$confirmSecondsLeft = intval($me['confirm_seconds_left']);
			$dropSecondsLeft = intval($me['drop_seconds_left']);
		}
	}
	$myVote = null;
	$votes = array();
	if ($queue['status'] === 'voting') {
		$voteRes = mysql_query(
			'SELECT player, voted_mode FROM `mklounge_queue_members`
			WHERE queue="'. intval($queueId) .'" AND dropped_at IS NULL'
		);
		while ($v = mysql_fetch_array($voteRes)) {
			if ($v['voted_mode'])
				$votes[$v['voted_mode']] = (isset($votes[$v['voted_mode']]) ? $votes[$v['voted_mode']] : 0) + 1;
			if ($forPlayerId && intval($v['player']) === intval($forPlayerId))
				$myVote = $v['voted_mode'];
		}
	}
	return array(
		'id' => intval($queue['id']),
		'tier' => intval($queue['tier']),
		'tier_code' => $queue['tier_code'],
		'tier_label' => $queue['tier_label'],
		'multicup_id' => lounge_get_season_multicup(),
		'status' => $queue['status'],
		'opened_at' => $queue['opened_at'],
		'locked_at' => $queue['locked_at'],
		'ready_at' => $queue['ready_at'],
		'launched_at' => $queue['launched_at'],
		'lock_seconds_left' => is_null($queue['locked_at']) ? null : intval($queue['lock_seconds_left']),
		'vote_seconds_left' => is_null($queue['ready_at']) ? null : intval($queue['vote_seconds_left']),
		'privgame_key' => $queue['privgame_key'] ? intval($queue['privgame_key']) : null,
		'members' => $members,
		'allowed_modes' => lounge_allowed_modes(count($members)),
		'released' => ($forPlayerId && ($queue['status'] !== 'open')) ? lounge_released_tiers($queueId, $forPlayerId) : array(),
		'my_vote' => $myVote,
		'votes' => $votes,
		'lock_threshold' => intval($queue['min_players']) ? intval($queue['min_players']) : lounge_setting('default_min_players'),
		'ready_threshold' => lounge_setting('ready_threshold'),
		'drop_seconds_left' => $dropSecondsLeft,
		'confirm_due' => $confirmDue,
		'confirm_seconds_left' => $confirmSecondsLeft,
		'lock_wait_seconds' => lounge_setting('lock_wait_seconds'),
		'vote_wait_seconds' => lounge_setting('vote_wait_seconds'),
		'mode' => $queue['mode'],
		'draft' => ($queue['status'] === 'drafting') ? lounge_draft_state($queueId) : null
	);
}

// The ladder's mode names are team *sizes*, not team counts: "2v2" is a lineup split into
// pairs, which is 2 teams at 4 players and 4 teams at 8 - MogiBot offers it at every even
// lineup and names it 2v2 throughout.
// 2v2, 3v3 and 4v4 are what a mogi can be voted to; a table staff type in for a tournament
// can be any NvN.
function lounge_mode_team_size($mode) {
	return preg_match('#^([2-9])v\1$#', $mode, $match) ? intval($match[1]) : 0;
}

// Rule 3a: vote 1 FFA, 2 2v2, 3 3v3, 4 4v4. A mode is on the ballot when the lineup divides
// into at least two teams of that size, so 6 players get FFA/2v2/3v3 and 8 get FFA/2v2/4v4.
function lounge_allowed_modes($playerCount) {
	$modes = array('FFA');
	foreach (array('2v2', '3v3', '4v4') as $mode) {
		$size = lounge_mode_team_size($mode);
		if (($playerCount >= $size * 2) && (($playerCount % $size) === 0))
			$modes[] = $mode;
	}
	return $modes;
}

function lounge_mode_team_count($mode, $playerCount) {
	$size = lounge_mode_team_size($mode);
	return $size ? (int) ($playerCount / $size) : 0;
}

// so it is stripped out unless the vote was unanimous.
function lounge_item_distribution() {
	$distribution = array(
		array('fauxobjet'=>3, 'banane'=>4, 'bananeX3'=>2, 'carapace'=>5, 'bobomb'=>1),
		array('banane'=>2, 'bananeX3'=>3, 'carapace'=>5, 'carapacerouge'=>4, 'champi'=>2, 'poison'=>2, 'bobomb'=>1),
		array('bananeX3'=>3, 'carapace'=>3, 'carapacerouge'=>4, 'champi'=>4, 'poison'=>3, 'carapaceX3'=>1, 'bobomb'=>2, 'boomerang'=>2),
		array('carapacerouge'=>3, 'champi'=>4, 'poison'=>2, 'carapaceX3'=>2, 'boomerang'=>1, 'carapacerougeX3'=>1, 'megachampi'=>1),
		array('champi'=>4, 'carapacerougeX3'=>1, 'pow'=>2, 'champiX3'=>3, 'megachampi'=>2),
		array('champi'=>1, 'carapacebleue'=>1, 'champiX3'=>4, 'megachampi'=>3, 'etoile'=>2),
		array('carapacebleue'=>1, 'champiX3'=>4, 'megachampi'=>2, 'etoile'=>3, 'champior'=>2, 'billball'=>2),
		array('carapacebleue'=>2, 'champiX3'=>4, 'etoile'=>3, 'champior'=>3, 'billball'=>3, 'eclair'=>2)
	);
	return $distribution;
}

define('LOUNGE_TEAM_LIGHTNING_LAST', 0.12);
define('LOUNGE_TEAM_LIGHTNING_SECOND_LAST', 0.08);
define('LOUNGE_TEAM_LIGHTNING_MIN_PLAYERS', 6);

// Staff, 19 Dec 2026: in team rooms of 6 to 8 a teammate trailing on purpose must not gain
// lightning odds from the distance. The room turns on "lightning item always based on player
// rank", so the lightning comes from the rows of the player's rank alone: there only the last
// two can pull it, at fixed odds whatever the room size. Every other item keeps the CTP odds.
function lounge_team_lightning_applies($nbTeams, $playerCount) {
	return $nbTeams && ($playerCount >= LOUNGE_TEAM_LIGHTNING_MIN_PLAYERS);
}

// How much of each row a place reads when the item is drawn by rank (getItemDistributionRange
// in mk.js): place p of n covers rows [(p-1)/n, p/n] of the table, in proportion.
function lounge_rank_row_coverage($place, $playerCount, $nbRows) {
	$from = ($place - 1) * $nbRows / $playerCount;
	$to = $place * $nbRows / $playerCount;
	$coverage = array();
	for ($i = 0; $i < $nbRows; $i++) {
		$f = min($to, $i + 1) - max($from, $i);
		if ($f > 0)
			$coverage[$i] = $f;
	}
	return $coverage;
}

// The game draws one row across the place's range, then an item within that row (randObjInRange),
// so a place's lightning odds are the average of its rows' lightning shares, weighted by how
// much of each row it covers. From 6 players up the second to last only reaches the lightning in
// the row before last, which fixes that row's share; the last place then fixes the last row's.
function lounge_team_lightning_shares($playerCount, $nbRows) {
	$secondLastRow = $nbRows - 2;
	$lastRow = $nbRows - 1;
	$secondLast = lounge_rank_row_coverage($playerCount - 1, $playerCount, $nbRows);
	$last = lounge_rank_row_coverage($playerCount, $playerCount, $nbRows);
	$secondLastShare = LOUNGE_TEAM_LIGHTNING_SECOND_LAST * array_sum($secondLast) / $secondLast[$secondLastRow];
	$fromSecondLastRow = isset($last[$secondLastRow]) ? $last[$secondLastRow] * $secondLastShare : 0;
	$lastShare = (LOUNGE_TEAM_LIGHTNING_LAST * array_sum($last) - $fromSecondLastRow) / $last[$lastRow];
	return array($secondLastRow => $secondLastShare, $lastRow => $lastShare);
}

// The item within a row is drawn with Math.floor(Math.random()*total), so weights must stay
// whole numbers: the row is scaled up by the smallest factor that lands the share within 0.1%.
function lounge_row_with_lightning_share($row, $share) {
	$others = array_sum($row);
	for ($scale = 1; $scale < 100; $scale++) {
		$lightning = round($share * $others * $scale / (1 - $share));
		if (abs($lightning / ($others * $scale + $lightning) - $share) < 0.001)
			break;
	}
	foreach ($row as $item => $weight)
		$row[$item] = $weight * $scale;
	$row['eclair'] = (int) $lightning;
	return $row;
}

function lounge_team_item_distribution($playerCount) {
	$distribution = lounge_item_distribution();
	foreach ($distribution as $i => $row)
		unset($distribution[$i]['eclair']);
	foreach (lounge_team_lightning_shares($playerCount, count($distribution)) as $i => $share)
		$distribution[$i] = lounge_row_with_lightning_share($distribution[$i], $share);
	return $distribution;
}

function lounge_point_distribution($playerCount) {
	$distributions = array(
		4 => array(10,7,3,1),
		5 => array(10,7,5,3,1),
		6 => array(10,8,6,4,2,1),
		7 => array(10,8,6,4,3,2,1),
		8 => array(10,8,6,5,4,3,2,1)
	);
	if (isset($distributions[$playerCount]))
		return $distributions[$playerCount];
	$fallback = array();
	for ($i = 0; $i < $playerCount; $i++)
		$fallback[] = max(1, 10 - $i);
	return $fallback;
}

function lounge_build_game_rules($mode, $playerCount, $tierCode = '', $fixedTeams = array()) {
	$rules = array(
		'friendly' => 1,
		'localScore' => 1,
		// Not a bot count - `cpuCount` is what puts bots on the grid. This is the difficulty
		// the client reads, and a substitute can appear from the very first race.
		'cpu' => 1,
		'cpuLevel' => lounge_cpu_level($tierCode),
		'minPlayers' => $playerCount,
		'maxPlayers' => $playerCount,
		'itemDistrib' => array(
			'value' => lounge_item_distribution(),
			'name' => 'CTP Distrib',
			// #link-guidelines: untick "Prevent 2 players from having a lightning item" and
			// nothing else, so every other flag keeps MKPC's default.
			'lightningx2' => 1
		),
		'ptDistrib' => array(
			'value' => lounge_point_distribution($playerCount),
			'name' => $playerCount .'p'
		),
		'noBumps' => 1,
		'raceLimit' => lounge_setting('races_per_match'),
		'lounge' => 1
	);
	$nbTeams = lounge_mode_team_count($mode, $playerCount);
	if ($nbTeams) {
		$rules['team'] = 1;
		$rules['friendlyFire'] = 1;
		$rules['nbTeams'] = $nbTeams;
		if (lounge_team_lightning_applies($nbTeams, $playerCount)) {
			$rules['itemDistrib']['value'] = lounge_team_item_distribution($playerCount);
			$rules['itemDistrib']['lightningrank'] = 1;
			// MKPC's default only lets the last place keep a lightning; the second to last needs it too
			$rules['itemDistrib']['lightninglast'] = 0;
		}
		// A ranked lineup always arrives with its sides settled - drafted by captains, or drawn
		// at random - so the room skips the team-selection screen. The fallback is for a room
		// built before the teams were, which only a repaired queue can produce.
		if ($fixedTeams)
			$rules['fixedTeams'] = $fixedTeams;
		else
			$rules['manualTeams'] = 1;
	}
	return $rules;
}

// A "Random" vote is a vote for nothing in particular, so it only decides the outcome when
// nothing else does: it is dropped from the tally and the winner is drawn from the modes that
// tied on top. With no real votes at all that is a draw between every allowed mode.
function lounge_tally_vote($votes, $allowedModes) {
	unset($votes[LOUNGE_RANDOM_VOTE]);
	$bestCount = 0;
	foreach ($allowedModes as $mode) {
		$c = isset($votes[$mode]) ? intval($votes[$mode]) : 0;
		if ($c > $bestCount)
			$bestCount = $c;
	}
	$tied = array();
	foreach ($allowedModes as $mode) {
		$c = isset($votes[$mode]) ? intval($votes[$mode]) : 0;
		if ($c === $bestCount)
			$tied[] = $mode;
	}
	return $tied[array_rand($tied)];
}

// The two highest-rated players in the lineup captain the two sides. Ties go to the older
// account so the pair is the same for everyone deciding it, rather than a race.
function lounge_draft_captains($members) {
	$pool = $members;
	$captains = array();
	for ($n = 0; ($n < 2) && count($pool); $n++) {
		$bestIndex = 0;
		foreach ($pool as $i => $m) {
			$best = $pool[$bestIndex];
			if (($m['mmr'] > $best['mmr']) || (($m['mmr'] === $best['mmr']) && ($m['id'] < $best['id'])))
				$bestIndex = $i;
		}
		$captains[] = $pool[$bestIndex];
		array_splice($pool, $bestIndex, 1);
	}
	return $captains;
}

// "Le 1er pick 1 membre, le 2e pick 2 membres, le 1er pick 2 membres, le 2e pick 1 membre":
// a snake, which reads as 1-2-2-1 at 4v4 and 1-2-1 at 3v3 and stays balanced at any size.
function lounge_draft_side($pickIndex) {
	return ((int) (($pickIndex + 1) / 2)) % 2;
}

// Captains are for the two big two-sided modes only, the ones staff named: 3v3 at six and 4v4
// at eight. Two sides is not enough on its own - 2v2 splits a four-player lineup in two as
// well, and the ladder draws those at random like every other team mode.
function lounge_draft_applies($mode, $playerCount) {
	return ($playerCount >= 6) && (lounge_mode_team_count($mode, $playerCount) === 2);
}

// How every team mode that is not captain-drafted gets its sides. MogiBot posts them with the
// poll result - no picking phase, and no attempt to balance them either: the two weakest in a
// room can and do end up together. Written to the same column the draft fills, so the room is
// built from settled teams either way and nobody picks a side in-game.
function lounge_assign_random_teams($queueId, $mode) {
	$members = lounge_queue_members($queueId);
	$teamCount = lounge_mode_team_count($mode, count($members));
	if ($teamCount < 2)
		return 0;
	$playerIds = array();
	foreach ($members as $member)
		$playerIds[] = $member['id'];
	shuffle($playerIds);
	foreach ($playerIds as $i => $playerId) {
		mysql_query(
			'UPDATE `mklounge_queue_members` SET team="'. ($i % $teamCount) .'"
			WHERE queue="'. intval($queueId) .'" AND player="'. intval($playerId) .'"
			AND dropped_at IS NULL'
		);
	}
	return $teamCount;
}

function lounge_draft_state($queueId) {
	$queue = mysql_fetch_array(mysql_query(
		'SELECT id, mode,
			GREATEST(0, UNIX_TIMESTAMP(draft_turn_at) + '. intval(lounge_setting('draft_pick_seconds')) .'
				- UNIX_TIMESTAMP(NOW())) AS seconds_left
		FROM `mklounge_queues`
		WHERE id="'. intval($queueId) .'" AND status="drafting"'
	));
	if (!$queue) return null;

	$members = lounge_queue_members($queueId);
	// Teams drawn at random reach this screen too - same shape, no captains and no pool, and
	// as many sides as the mode makes.
	$drafted = lounge_draft_applies($queue['mode'], count($members));
	$captains = $drafted ? lounge_draft_captains($members) : array();
	if ($drafted && (count($captains) < 2)) return null;
	// The coin flip is recorded by seeding the winner onto side 0, so the sides are read back
	// from the teams themselves rather than from a second column that could disagree.
	if ($captains && (intval($captains[0]['team']) !== 0)) {
		$swap = $captains[0];
		$captains[0] = $captains[1];
		$captains[1] = $swap;
	}

	$teamCount = lounge_mode_team_count($queue['mode'], count($members));
	$teams = $teamCount ? array_fill(0, $teamCount, array()) : array();
	$available = array();
	foreach ($members as $m) {
		if (is_null($m['team'])) {
			// only a draft has players still to place; FFA simply has no sides
			if ($drafted)
				$available[] = $m;
		}
		elseif (isset($teams[intval($m['team'])]))
			$teams[intval($m['team'])][] = $m;
	}
	$picksMade = count($members) - count($available) - count($captains);
	$side = lounge_draft_side($picksMade);

	return array(
		'mode' => $queue['mode'],
		'captains' => $captains,
		'teams' => $teams,
		'available' => $available,
		'picks_made' => $picksMade,
		'side' => $side,
		'current_captain' => ($captains && count($available)) ? $captains[$side] : null,
		'seconds_left' => intval($queue['seconds_left']),
		'pick_seconds' => lounge_setting('draft_pick_seconds')
	);
}

function lounge_start_draft($queueId, $mode, $captains) {
	// "coin flip pour le 1er qui choisit": the winner is seeded onto side 0, which is the
	// side the snake picks for first.
	$first = $captains[rand(0, 1)];
	$second = ($first['id'] === $captains[0]['id']) ? $captains[1] : $captains[0];

	foreach (array($first['id'] => 0, $second['id'] => 1) as $playerId => $team) {
		mysql_query(
			'UPDATE `mklounge_queue_members` SET team="'. intval($team) .'"
			WHERE queue="'. intval($queueId) .'" AND player="'. intval($playerId) .'"'
		);
	}
	lounge_log('draft_started', array('queue' => $queueId), array(
		'mode' => $mode, 'captains' => array($first['id'], $second['id'])
	));
}

function lounge_draft_assign($queueId, $playerId, $side) {
	global $q;
	$q = mysql_query(
		'UPDATE `mklounge_queue_members` SET team="'. intval($side) .'"
		WHERE queue="'. intval($queueId) .'" AND player="'. intval($playerId) .'"
		AND team IS NULL AND dropped_at IS NULL'
	);
	if (!mysql_affected_rows())
		return false;
	lounge_log('draft_assigned', array('queue' => $queueId, 'player' => $playerId), array('side' => intval($side)));
	// Every captain gets their own full clock, so the turn restarts here rather than running
	// one deadline for the whole draft.
	mysql_query(
		'UPDATE `mklounge_queues` SET draft_turn_at=NOW() WHERE id="'. intval($queueId) .'"'
	);
	$state = lounge_draft_state($queueId);
	if (!$state)
		return true;
	// The final pick is not a choice - whoever is left goes to the side that is still short -
	// so the draft ends a turn early rather than asking a captain for a formality.
	if (count($state['available']) === 1)
		return lounge_draft_assign($queueId, $state['available'][0]['id'], $state['side']);
	// A completed draft is left standing for a moment before the room opens, so everyone gets
	// to see the teams they are about to play rather than being thrown straight into the game.
	// lounge_tick() launches it once that has elapsed.
	return true;
}

// A pick is read from the draft's state and written back, so two picks at once - a captain
// clicking twice, or picking as the clock runs out - would both take the same turn.
function lounge_lock_draft($queueId) {
	lounge_get_lock('mkpc-lounge-draft-'. intval($queueId));
}

function lounge_unlock_draft($queueId) {
	mysql_query('SELECT RELEASE_LOCK("mkpc-lounge-draft-'. intval($queueId) .'")');
}

function lounge_draft_pick($queueId, $captainId, $targetId) {
	lounge_lock_draft($queueId);
	$state = lounge_draft_state($queueId);
	if (!$state)
		$error = 'no_draft';
	elseif (!$state['current_captain'] || ($state['current_captain']['id'] !== intval($captainId)))
		$error = 'not_your_turn';
	else
		$error = lounge_draft_assign($queueId, $targetId, $state['side']) ? null : 'not_available';
	lounge_unlock_draft($queueId);
	return $error;
}

// "si il n'a pas selectionne a temps, on fallback sur les membres avec le plus de MMR"
function lounge_draft_autopick($queueId) {
	lounge_lock_draft($queueId);
	$state = lounge_draft_state($queueId);
	// a captain who picked while this waited for the lock has started a fresh turn
	if ($state && count($state['available']) && !$state['seconds_left']) {
		$bestIndex = 0;
		foreach ($state['available'] as $i => $m) {
			$best = $state['available'][$bestIndex];
			if (($m['mmr'] > $best['mmr']) || (($m['mmr'] === $best['mmr']) && ($m['id'] < $best['id'])))
				$bestIndex = $i;
		}
		lounge_draft_assign($queueId, $state['available'][$bestIndex]['id'], $state['side']);
	}
	lounge_unlock_draft($queueId);
}

// Closing the vote is what picks the mode; whether that leads straight into a room or through
// a captain draft first is the only thing that changes after it.
function lounge_close_vote($queueId) {
	$members = lounge_queue_members($queueId);
	$voteRes = mysql_query(
		'SELECT voted_mode FROM `mklounge_queue_members`
		WHERE queue="'. intval($queueId) .'" AND dropped_at IS NULL'
	);
	$votes = array();
	while ($v = mysql_fetch_array($voteRes)) {
		if ($v['voted_mode'])
			$votes[$v['voted_mode']] = (isset($votes[$v['voted_mode']]) ? $votes[$v['voted_mode']] : 0) + 1;
	}
	$mode = lounge_tally_vote($votes, lounge_allowed_modes(count($members)));
	$captains = lounge_draft_applies($mode, count($members)) ? lounge_draft_captains($members) : array();
	// The last votes and the deadline can close the vote together, each breaking ties its own
	// way, so only the caller that moves the queue out of voting gets to settle mode and teams.
	global $q;
	$q = mysql_query(
		'UPDATE `mklounge_queues`
		SET status="drafting", mode="'. mysql_real_escape_string($mode) .'", draft_turn_at=NOW()
		WHERE id="'. intval($queueId) .'" AND status="voting"'
	);
	if (!mysql_affected_rows())
		return;
	lounge_log('vote_closed', array('queue' => $queueId), array('votes' => $votes, 'mode' => $mode));
	if (count($captains) >= 2) {
		lounge_start_draft($queueId, $mode, $captains);
		return;
	}
	// The recap screen: the lineup is told what it settled on, and the room opens from there.
	// A draft reaches it by its last pick instead, having been on it all along.
	lounge_assign_random_teams($queueId, $mode);
}

function lounge_start_voting($queueId) {
	$started = lounge_change_lineups(function() use ($queueId) {
		return lounge_write(
			'UPDATE `mklounge_queues` SET status="voting", ready_at=NOW()
			WHERE id="'. intval($queueId) .'" AND status="locked"'
		);
	}, false);
	if (!$started)
		return;
	$lineup = lounge_active_member_count($queueId);
	lounge_log('vote_started', array('queue' => $queueId), array(
		'players' => $lineup, 'modes' => lounge_allowed_modes($lineup)
	));
	// A lineup of five or seven divides into nothing, so FFA is the only thing on the ballot
	// and there is nothing to decide. MogiBot never puts a one-option poll to a room either -
	// it tailors the ballot to the lineup and skips the vote when the format is forced. The
	// lineup is final by now: joins only reach an open or locked queue.
	if (count(lounge_allowed_modes($lineup)) < 2)
		lounge_close_vote($queueId);
	// Every mogi leaves the lock this way and only once, whether it then votes, skips the vote or
	// drafts. The match announcement waits for the room, so it always comes after this one.
	require_once(__DIR__ .'/discord.php');
	lounge_discord_announce($queueId, '**This mogi has started** -- '. $lineup .' player'. (($lineup === 1) ? '' : 's'));
}

function lounge_launch_match($queueId, $mode = null) {
	$queueRow = mysql_fetch_array(mysql_query(
		'SELECT q.id, q.season, q.tier, q.mode, t.code AS tier_code
		FROM `mklounge_queues` q
		INNER JOIN `mklounge_tiers` t ON t.id=q.tier
		WHERE q.id="'. intval($queueId) .'" AND q.status IN ("voting","drafting")'
	));
	if (!$queueRow) return null;

	$members = lounge_queue_members($queueId);
	if (is_null($mode))
		$mode = $queueRow['mode'];
	if (!$mode)
		return null;

	global $q;
	$q = mysql_query(
		'UPDATE `mklounge_queues` SET status="launching", mode="'. mysql_real_escape_string($mode) .'"
		WHERE id="'. intval($queueId) .'" AND status IN ("voting","drafting")'
	);
	if (!mysql_affected_rows())
		return null;

	$fixedTeams = array();
	foreach ($members as $m) {
		if (!is_null($m['team']))
			$fixedTeams[(string) $m['id']] = $m['team'];
	}

	// The link belongs to the oldest account in the lineup. Staff wanted a real owner rather
	// than nobody, so that whoever is most likely to know the system can repair the room -
	// and picking by account id makes it the same person every time rather than a race.
	$owner = 0;
	foreach ($members as $m) {
		if (!$owner || ($m['id'] < $owner))
			$owner = $m['id'];
	}
	do {
		$key = rand();
		if (!$key) continue;
		$q = mysql_query('INSERT IGNORE INTO `mkprivgame` SET id="'. $key .'",player="'. intval($owner) .'"');
	} while (!mysql_affected_rows());

	$rulesJson = mysql_real_escape_string(json_encode(lounge_build_game_rules($mode, count($members), $queueRow['tier_code'], $fixedTeams)));
	mysql_query(
		'INSERT INTO `mkgameoptions` SET id="'. $key .'", rules="'. $rulesJson .'", public=0'
	);

	mysql_query(
		'UPDATE `mklounge_queues`
		SET status="launched", launched_at=NOW(), privgame_key="'. $key .'"
		WHERE id="'. intval($queueId) .'"'
	);
	mysql_query(
		'INSERT INTO `mklounge_matches`
		(queue, season, tier, privgame_key, mode, started_at)
		VALUES ("'. intval($queueId) .'", "'. intval($queueRow['season']) .'",
				"'. intval($queueRow['tier']) .'", "'. $key .'",
				"'. mysql_real_escape_string($mode) .'", NOW())'
	);

	$matchId = mysql_insert_id();
	foreach ($members as $m) {
		mysql_query(
			'INSERT INTO `mklounge_match_players` (`match`, player, perso, team)
			VALUES ("'. intval($matchId) .'", "'. intval($m['id']) .'", '.
			(is_null($m['perso']) ? 'NULL' : '"'. mysql_real_escape_string($m['perso']) .'"') .', '.
			(is_null($m['team']) ? 'NULL' : intval($m['team'])) .')'
		);
	}
	lounge_log('match_launched', array('queue' => $queueId, 'key' => $key), array(
		'match' => intval($matchId), 'mode' => $mode, 'tier' => $queueRow['tier_code'],
		'owner' => intval($owner), 'lineup' => array_map('intval', array_column($members, 'id')),
		'teams' => $fixedTeams
	));
	require_once(__DIR__ .'/discord.php');
	lounge_discord_announce_match($queueId);

	return array('mode' => $mode, 'key' => $key, 'multicup_id' => lounge_get_season_multicup());
}

// Teams are picked in-game (manualTeams) and live only in `mkplayers`, a MEMORY table that
// a MySQL restart empties and that the online cleanup drops a few minutes after the room
// goes idle. So they are snapshotted at the end of every race, while the room is certainly
// still there, instead of once at the end of the mogi.
function lounge_snapshot_teams($privgameKey, $course = 0) {
	$room = $course
		? 'INNER JOIN `mkplayers` gp ON gp.id=mp.player AND gp.course="'. intval($course) .'"'
		: 'INNER JOIN `mariokart` c ON c.link="'. intval($privgameKey) .'"
		   INNER JOIN `mkplayers` gp ON gp.id=mp.player AND gp.course=c.id';
	mysql_query(
		'UPDATE `mklounge_match_players` mp
		INNER JOIN `mklounge_matches` m ON m.id=mp.`match` AND m.privgame_key="'. intval($privgameKey) .'"
		'. $room .'
		SET mp.team=gp.team
		WHERE gp.team >= 0'
	);
}

// mk.js reads these straight off the rules: Impossible=-2, Extreme=-1, Difficult=0.
define('LOUNGE_CPU_LEVEL_EXTREME', -1);
define('LOUNGE_CPU_LEVEL_IMPOSSIBLE', -2);

// Staff settled the split on the call: the two top tiers get a bot nobody can farm, everyone
// else gets one a human might plausibly have been.
function lounge_cpu_level($tierCode) {
	return in_array($tierCode, array('A', 'X'), true)
		? LOUNGE_CPU_LEVEL_IMPOSSIBLE
		: LOUNGE_CPU_LEVEL_EXTREME;
}

// mkplayers.place is a signed tinyint: the highest value it holds sorts behind every finisher.
define('LOUNGE_SUB_UNKNOWN_PLACE', 127);

// The substitute, "il est remplacé par un bot": a member who is not in the room when a race
// starts does not leave a hole in the grid. Their own kart stays on it under AI control -
// same account id, so the same name, the same character and the points they have already
// scored - and `setMap.php` hands it straight back the moment they come back, because a
// present player is re-seeded there with `controller=0`.
//
// Keeping the member's own row is what makes the rest fall out for free: one line in the
// standings rather than a player and a bot, `mkgamerank` accumulating under their id, and a
// rating computed as though they had raced the whole mogi. What the absence costs them is a
// flat penalty, applied by lounge_apply_mmr_locked().
//
// A member has one kart for the whole site, so one who is racing in another room is left out:
// substituting them would pull that kart out of the game they are actually playing. A room
// whose mogi has ended is not one: nothing takes its players out of it, so a member who
// requeued from the results screen is still seated there until the cleanup cron closes it.
function lounge_absent_members($privgameKey, $course) {
	$members = array();
	$res = mysql_query(
		'SELECT mp.player, IFNULL(r.pts,0) AS pts
		FROM `mklounge_match_players` mp
		INNER JOIN `mklounge_matches` m ON m.id=mp.`match` AND m.ended_at IS NULL
			AND m.privgame_key="'. intval($privgameKey) .'"
		INNER JOIN `mkjoueurs` j ON j.id=mp.player
		LEFT JOIN `mkplayers` gp ON gp.id=mp.player AND gp.course NOT IN (0,"'. intval($course) .'")
		LEFT JOIN `mkgamerank` r ON r.game="'. intval($privgameKey) .'" AND r.player=mp.player
		WHERE NOT '. lounge_sql_room_in_play('j.course') .'
		AND NOT '. lounge_sql_room_in_play('gp.course') .'
		ORDER BY mp.player'
	);
	while ($row = mysql_fetch_array($res))
		$members[] = array('id' => intval($row['player']), 'pts' => intval($row['pts']));
	return $members;
}

function lounge_sql_room_in_play($courseColumn) {
	return 'EXISTS (SELECT 1 FROM `mariokart` room
		LEFT JOIN `mklounge_matches` ended ON room.link!=0 AND ended.privgame_key=room.link AND ended.ended_at IS NOT NULL
		WHERE room.id='. $courseColumn .' AND ended.id IS NULL)';
}

// Who actually drove their own kart this race. reload.php can reach the end-of-race branch
// from more than one client at once, so the race number is the claim: a second caller for
// the same race finds last_race already there and counts nobody twice.
function lounge_record_race_attendance($privgameKey, $course) {
	$race = lounge_match_race_count($privgameKey);
	if (!$race)
		return;
	mysql_query(
		'UPDATE `mklounge_match_players` mp
		INNER JOIN `mklounge_matches` m ON m.id=mp.`match` AND m.ended_at IS NULL
			AND m.privgame_key="'. intval($privgameKey) .'"
		INNER JOIN `mkplayers` p ON p.id=mp.player AND p.course="'. intval($course) .'"
			AND p.controller=0
		SET mp.races_played=mp.races_played+1, mp.last_race="'. intval($race) .'"
		WHERE mp.last_race < "'. intval($race) .'"'
	);
}

function lounge_bots_acceptable($lineup, $present) {
	return ($present >= LOUNGE_MIN_RACE_PLAYERS) && (($lineup - $present) <= lounge_setting('max_bots'));
}

function lounge_match_lineup_size($privgameKey) {
	$row = mysql_fetch_array(mysql_query(
		'SELECT COUNT(*) AS n FROM `mklounge_match_players` mp
		INNER JOIN `mklounge_matches` m ON m.id=mp.`match`
		WHERE m.privgame_key="'. intval($privgameKey) .'"'
	));
	return $row ? intval($row['n']) : 0;
}

// A voided mogi rates nobody, except the players who got it voided: they pay a flat penalty,
// recorded on the mogi's own rows so that a recalculation of the season replays it. Called
// under the ratings lock, taken before the void was claimed.
function lounge_charge_cancellation_locked($matchId, $presentIds) {
	$penalty = -floatval(lounge_setting('cancel_penalty'));
	$present = array_flip(array_map('intval', $presentIds));
	$res = mysql_query(
		'SELECT mp.player, p.mmr FROM `mklounge_match_players` mp
		LEFT JOIN `mklounge_players` p ON p.player=mp.player AND p.season="'. LOUNGE_CURRENT_SEASON .'"
		WHERE mp.`match`="'. intval($matchId) .'" AND mp.mmr_after IS NULL'
	);
	$charged = array();
	while ($row = mysql_fetch_array($res)) {
		if (!isset($present[intval($row['player'])]))
			$charged[] = $row;
	}
	foreach ($charged as $row) {
		$playerId = intval($row['player']);
		lounge_upsert_player($playerId, array(), 'player=player');
		$before = is_null($row['mmr']) ? floatval(lounge_setting('default_mmr')) : floatval($row['mmr']);
		$after = max(lounge_setting('mmr_min'), $before + $penalty);
		mysql_query(
			'UPDATE `mklounge_players` SET placement="'. lounge_mmr_sql($before) .'"
			WHERE player="'. $playerId .'" AND season="'. LOUNGE_CURRENT_SEASON .'" AND placement IS NULL'
		);
		mysql_query(
			'UPDATE `mklounge_match_players`
			SET mmr_before="'. lounge_mmr_sql($before) .'", mmr_after="'. lounge_mmr_sql($after) .'",
				mmr_delta="'. lounge_mmr_sql($after - $before) .'", mmr_penalty="'. lounge_mmr_sql($penalty) .'"
			WHERE `match`="'. intval($matchId) .'" AND player="'. $playerId .'"'
		);
		mysql_query(
			'UPDATE `mklounge_players` SET mmr="'. lounge_mmr_sql($after) .'"
			WHERE player="'. $playerId .'" AND season="'. LOUNGE_CURRENT_SEASON .'"'
		);
		lounge_log('cancel_penalty', array('player' => $playerId), array('match' => intval($matchId), 'penalty' => $penalty));
	}
}

define('LOUNGE_STRIKE_WAIVED_PREFIX', 'waived:');
// Left by the code before strikes waited for the end of the mogi: not a strike.
define('LOUNGE_STRIKE_PENDING_PREFIX', 'pending:');

// What a voided mogi cost one of its players, read off their row: the penalty they were
// charged, whether staff gave it back, and the strike it came with. A refund is the exact
// opposite of the penalty in mmr_adjust, which the replay adds on the same row before the
// floor - so it nets to nothing whatever the rating was.
function lounge_cancellation_charge($row) {
	$penalty = is_null($row['mmr_penalty']) ? 0 : floatval($row['mmr_penalty']);
	$adjust = is_null($row['mmr_adjust']) ? 0 : floatval($row['mmr_adjust']);
	$strike = $row['strike_reason'];
	if (!is_null($strike) && (strpos($strike, LOUNGE_STRIKE_PENDING_PREFIX) === 0))
		$strike = null;
	$strikeWaived = !is_null($strike) && (strpos($strike, LOUNGE_STRIKE_WAIVED_PREFIX) === 0);
	if ($strikeWaived)
		$strike = substr($strike, strlen(LOUNGE_STRIKE_WAIVED_PREFIX));
	return array(
		'penalty' => (int) round($penalty),
		'refunded' => ($penalty < 0) && (lounge_mmr_sql($adjust) === lounge_mmr_sql(-$penalty)),
		'strike' => $strike,
		'strikes' => is_null($strike) ? 0 : max(1, intval($row['strike_count'])),
		'strike_waived' => $strikeWaived
	);
}

function lounge_sql_match_strike_count() {
	return '(SELECT COUNT(*) FROM `mklounge_strikes` s WHERE s.`match`=mp.`match` AND s.player=mp.player) AS strike_count';
}

function lounge_cancelled_row($matchId, $playerId) {
	return mysql_fetch_array(mysql_query(
		'SELECT m.id, m.cancelled_reason, m.ended_at, mp.player, mp.mmr_after, mp.mmr_penalty, mp.mmr_adjust, mp.strike_reason, '. lounge_sql_match_strike_count() .'
		FROM `mklounge_matches` m
		INNER JOIN `mklounge_match_players` mp ON mp.`match`=m.id AND mp.player="'. intval($playerId) .'"
		WHERE m.id="'. intval($matchId) .'" AND m.season="'. LOUNGE_CURRENT_SEASON .'"
			AND m.cancelled_reason IS NOT NULL'
	));
}

// Staff giving back what a void charged a player who was not to blame. The rating goes
// through the season's replay like any other staff adjustment, so the mogis played since
// are rated again from the refunded rating, and the player's placement is left alone.
// The strikes are lifted at most once, and only while they still count; a ban they already
// triggered stays for the unban action to lift.
function lounge_waive_cancellation($matchId, $playerId, $waiveStrike) {
	lounge_lock_ratings();
	$row = lounge_cancelled_row($matchId, $playerId);
	if (!$row) {
		lounge_unlock_ratings();
		return array('error' => 'not_voided');
	}
	$charge = lounge_cancellation_charge($row);
	$refund = ($charge['penalty'] < 0) && !$charge['refunded'] && !is_null($row['mmr_after']);
	$strike = $waiveStrike && !is_null($charge['strike']) && !$charge['strike_waived'];
	if (!$refund && !$strike) {
		lounge_unlock_ratings();
		return array('error' => 'nothing_to_waive');
	}
	if ($strike) {
		mysql_query(
			'UPDATE `mklounge_match_players` SET strike_reason=CONCAT("'. LOUNGE_STRIKE_WAIVED_PREFIX .'", strike_reason)
			WHERE `match`="'. intval($matchId) .'" AND player="'. intval($playerId) .'"'
		);
		$lifted = lounge_clear_strikes($playerId, 'waived', '`match`="'. intval($matchId) .'"', 0, true);
	}
	if ($refund)
		lounge_edit_ratings_locked($matchId, array(intval($playerId) => -floatval($row['mmr_penalty'])), array());
	lounge_unlock_ratings();
	return array('refunded' => $refund ? -floatval($row['mmr_penalty']) : 0, 'strike' => $strike, 'strikes_lifted' => $strike ? $lifted : 0);
}

// Undoes a refund given by mistake. The strike is not handed back: re-adding one can ban.
function lounge_restore_cancellation_charge($matchId, $playerId) {
	lounge_lock_ratings();
	$row = lounge_cancelled_row($matchId, $playerId);
	if (!$row || !lounge_cancellation_charge($row)['refunded']) {
		lounge_unlock_ratings();
		return false;
	}
	lounge_edit_ratings_locked($matchId, array(intval($playerId) => null), array());
	lounge_unlock_ratings();
	return true;
}

// Every voided mogi of the season a player was in, for the moderation page.
function lounge_player_cancellations($playerId) {
	$list = array();
	$res = mysql_query(
		'SELECT m.id, m.cancelled_reason, m.ended_at, t.label AS tier_label,
			mp.mmr_after, mp.mmr_penalty, mp.mmr_adjust, mp.strike_reason, '. lounge_sql_match_strike_count() .'
		FROM `mklounge_match_players` mp
		INNER JOIN `mklounge_matches` m ON m.id=mp.`match`
		INNER JOIN `mklounge_tiers` t ON t.id=m.tier
		WHERE mp.player="'. intval($playerId) .'" AND m.season="'. LOUNGE_CURRENT_SEASON .'"
			AND m.cancelled_reason IS NOT NULL
		ORDER BY m.ended_at DESC, m.id DESC'
	);
	while ($row = mysql_fetch_array($res)) {
		$list[] = array(
			'id' => intval($row['id']),
			'reason' => $row['cancelled_reason'],
			'ended_at' => $row['ended_at'],
			'tier_label' => $row['tier_label'],
			'charge' => lounge_cancellation_charge($row)
		);
	}
	return $list;
}

// A player who was not on the room's screen when their mogi was voided - they never turned
// up, or they were back on the lounge page - is told about it the next time they open the
// lounge, for a day.
function lounge_recent_void_for($playerId) {
	$row = mysql_fetch_array(mysql_query(
		'SELECT m.id, m.cancelled_reason, m.privgame_key, t.label AS tier_label,
			UNIX_TIMESTAMP(NOW()) - UNIX_TIMESTAMP(m.ended_at) AS ended_ago,
			mp.mmr_before, mp.mmr_after, mp.mmr_penalty, mp.mmr_adjust, mp.strike_reason, '. lounge_sql_match_strike_count() .'
		FROM `mklounge_match_players` mp
		INNER JOIN `mklounge_matches` m ON m.id=mp.`match`
		INNER JOIN `mklounge_tiers` t ON t.id=m.tier
		WHERE mp.player="'. intval($playerId) .'" AND m.season="'. LOUNGE_CURRENT_SEASON .'"
			AND m.cancelled_reason IS NOT NULL AND m.ended_at > (NOW() - INTERVAL 1 DAY)
		ORDER BY m.ended_at DESC, m.id DESC LIMIT 1'
	));
	if (!$row)
		return null;
	return array(
		'id' => intval($row['id']),
		'reason' => $row['cancelled_reason'],
		'tier_label' => $row['tier_label'],
		'ended_ago' => intval($row['ended_ago']),
		'mmr_delta' => is_null($row['mmr_after']) ? null : lounge_display_mmr_delta($row['mmr_before'], $row['mmr_after']),
		'charge' => lounge_cancellation_charge($row)
	);
}

// Checked as each race after the first starts: the first is the join timeout's call. Returns
// whether the mogi was voided, in which case the race must not go ahead.
//
// Who is in the room is read under the ratings lock that charging the void needs: read before
// waiting for it, a player back in the meantime would still be counted absent. And a lock that
// never comes then aborts before anything is claimed, leaving the mogi to the next caller.
function lounge_void_if_too_many_bots($privgameKey, $course) {
	lounge_lock_ratings();
	$voided = lounge_void_if_too_many_bots_locked($privgameKey, $course);
	lounge_unlock_ratings();
	return $voided;
}

function lounge_void_if_too_many_bots_locked($privgameKey, $course) {
	$row = mysql_fetch_array(mysql_query(
		'SELECT q.id AS queue, m.id AS `match`, COUNT(mp.player) AS lineup,
			SUM(j.course="'. intval($course) .'") AS present
		FROM `mklounge_queues` q
		INNER JOIN `mklounge_matches` m ON m.queue=q.id AND m.ended_at IS NULL
		INNER JOIN `mklounge_match_players` mp ON mp.`match`=m.id
		LEFT JOIN `mkjoueurs` j ON j.id=mp.player
		WHERE q.privgame_key="'. intval($privgameKey) .'" AND q.status="launched"
		GROUP BY q.id, m.id'
	));
	// a race start that found the mogi already being voided by another must not go ahead either
	if (!$row)
		return lounge_match_voided($privgameKey);
	if (lounge_bots_acceptable(intval($row['lineup']), intval($row['present'])))
		return false;
	global $q;
	$q = mysql_query(
		'UPDATE `mklounge_queues` SET status="cancelled"
		WHERE id="'. intval($row['queue']) .'" AND status="launched"'
	);
	if (!mysql_affected_rows())
		return true;
	$present = array();
	$res = mysql_query(
		'SELECT mp.player FROM `mklounge_match_players` mp
		INNER JOIN `mkjoueurs` j ON j.id=mp.player AND j.course="'. intval($course) .'"
		WHERE mp.`match`="'. intval($row['match']) .'"'
	);
	while ($player = mysql_fetch_array($res))
		$present[] = intval($player['player']);
	mysql_query(
		'UPDATE `mklounge_matches` SET ended_at=NOW(), cancelled_reason="too_many_bots"
		WHERE id="'. intval($row['match']) .'"'
	);
	mysql_query(
		'UPDATE `mklounge_queue_members` SET dropped_at=NOW()
		WHERE queue="'. intval($row['queue']) .'" AND dropped_at IS NULL'
	);
	lounge_log('match_abandoned', array('queue' => $row['queue'], 'key' => $privgameKey), array(
		'reason' => 'too_many_bots', 'lineup' => intval($row['lineup']), 'present' => $present
	));
	lounge_charge_cancellation_locked(intval($row['match']), $present);
	lounge_strike_void_absentees(intval($row['match']), $privgameKey, $present);
	return true;
}

// Whoever is away when the mogi is voided caused the void. A no-show already struck for it
// is topped up rather than struck twice over.
function lounge_strike_void_absentees($matchId, $privgameKey, $presentIds) {
	$present = array_flip(array_map('intval', $presentIds));
	$res = mysql_query(
		'SELECT mp.player, mp.strike_reason, '. lounge_sql_match_strike_count() .'
		FROM `mklounge_match_players` mp
		WHERE mp.`match`="'. intval($matchId) .'"'
	);
	$absent = array();
	while ($row = mysql_fetch_array($res)) {
		if (!isset($present[intval($row['player'])]))
			$absent[] = $row;
	}
	foreach ($absent as $row) {
		$playerId = intval($row['player']);
		$reason = $row['strike_reason'];
		if (is_null($reason) || (strpos($reason, LOUNGE_STRIKE_PENDING_PREFIX) === 0)) {
			$reason = 'disconnect';
			mysql_query(
				'UPDATE `mklounge_match_players` SET strike_reason="'. $reason .'"
				WHERE `match`="'. intval($matchId) .'" AND player="'. $playerId .'"'
			);
		}
		$missing = LOUNGE_VOID_STRIKES - intval($row['strike_count']);
		if ($missing > 0)
			lounge_add_strike($playerId, $reason, array('match' => $matchId, 'key' => $privgameKey), $missing);
	}
}

// Someone the link's lineup does not include.
function lounge_is_outsider($privgameKey, $playerId) {
	$row = mysql_fetch_array(mysql_query(
		'SELECT MAX(mp.player="'. intval($playerId) .'") AS member FROM `mklounge_match_players` mp
		INNER JOIN `mklounge_matches` m ON m.id=mp.`match`
		WHERE m.privgame_key="'. intval($privgameKey) .'"'
	));
	return $row && !is_null($row['member']) && !intval($row['member']);
}

// The queue is claimed before the match records why, so a request landing in between reads
// the queue.
function lounge_match_voided($privgameKey) {
	return (bool) mysql_fetch_array(mysql_query(
		'SELECT 1 AS ok FROM `mklounge_matches` m
		INNER JOIN `mklounge_queues` q ON q.id=m.queue
		WHERE m.privgame_key="'. intval($privgameKey) .'"
		AND (m.cancelled_reason IS NOT NULL OR q.status="cancelled")'
	));
}

// The lounge link pins minPlayers to the lineup size, so one no-show or one player walking
// out leaves everyone else stuck on "waiting for players" for good. Staff fix that by hand
// today - #link-guidelines tells the host to lower "Minimum number of players" by one - and
// this does the same automatically. It only applies once the join window has closed, so
// nobody is left behind while they are still loading in.
function lounge_relax_room($privgameKey, $playersInRoom) {
	if (!lounge_bots_acceptable(lounge_match_lineup_size($privgameKey), $playersInRoom))
		return false;
	$row = mysql_fetch_array(mysql_query(
		'SELECT o.rules, t.code AS tier_code FROM `mkgameoptions` o
		INNER JOIN `mklounge_queues` q ON q.privgame_key=o.id
		INNER JOIN `mklounge_tiers` t ON t.id=q.tier
		WHERE o.id="'. intval($privgameKey) .'" AND q.status="launched"
		AND q.launched_at < (NOW() - INTERVAL '. intval(lounge_setting('room_fill_seconds')) .' SECOND)'
	));
	if (!$row)
		return false;
	$rules = json_decode($row['rules'], true);
	if (!is_array($rules) || !isset($rules['minPlayers']))
		return false;
	if (intval($rules['minPlayers']) <= $playersInRoom)
		return false;
	$rules['minPlayers'] = $playersInRoom;
	// "il est remplacé par un bot": keeping the field at its original size is what makes the
	// point distribution, which was built for the full lineup, still add up. CPUs are left
	// out of mkgamerank by reload.php, so they never reach the rating pass.
	//
	// cpuCount is the field size setMap fills up to, and the only thing it actually reads -
	// `cpu` on its own allows bots without ever creating one.
	$rules['cpu'] = 1;
	$rules['cpuCount'] = isset($rules['maxPlayers'])
		? intval($rules['maxPlayers'])
		: $playersInRoom;
	$rules['cpuLevel'] = lounge_cpu_level($row['tier_code']);
	mysql_query(
		'UPDATE `mkgameoptions` SET rules="'. mysql_real_escape_string(json_encode($rules)) .'"
		WHERE id="'. intval($privgameKey) .'"'
	);
	lounge_log('room_relaxed', array('key' => $privgameKey), array(
		'min_players' => $playersInRoom, 'cpu_count' => $rules['cpuCount']
	));
	return true;
}

function lounge_room_player_count($privgameKey) {
	$row = mysql_fetch_array(mysql_query(
		'SELECT COUNT(DISTINCT p.id) AS n FROM `mkplayers` p
		INNER JOIN `mariokart` m ON m.id=p.course
		WHERE m.link="'. intval($privgameKey) .'" AND p.controller=0'
	));
	return $row ? intval($row['n']) : 0;
}

// Keeps a running mogi playable: teams are captured while the room still exists, and the room
// is shrunk and topped up with bots so the remaining players are never left waiting on someone
// who is not coming back. A walkout is only judged once the mogi is over.
function lounge_maintain_match($privgameKey, $course = 0, $playersInRoom = null) {
	lounge_snapshot_teams($privgameKey, $course);
	if (is_null($playersInRoom))
		$playersInRoom = lounge_room_player_count($privgameKey);
	lounge_relax_room($privgameKey, $playersInRoom);
}

// Called from reload.php at the end of every race. The lounge tick only runs from its own
// endpoints, and nobody is sitting on the lounge page while a mogi is being played, so this
// is the heartbeat a match in trouble depends on.
function lounge_race_finished($privgameKey, $course) {
	$present = array();
	$res = mysql_query('SELECT id FROM `mkplayers` WHERE course="'. intval($course) .'" AND controller=0');
	while ($row = mysql_fetch_array($res))
		$present[] = intval($row['id']);
	lounge_log('race_finished', array('key' => $privgameKey), array(
		'race' => lounge_match_race_count($privgameKey), 'course' => intval($course), 'present' => $present
	));
	lounge_maintain_match($privgameKey, $course);
}

// A launched queue that stops being played has no other way out: it is not finished (fewer
// than 12 races) and not a no-show (some races were played), so without this every member
// stays "already queued" for ever and can never enter ranked again.
//
// The match is voided rather than rated on its partial standings: the points distribution
// assumes a full mogi, and rating half of one is a decision for staff, not a default.
function lounge_abandon_match($queueId, $reason) {
	global $q;
	$q = mysql_query(
		'UPDATE `mklounge_queues` SET status="cancelled"
		WHERE id="'. intval($queueId) .'" AND status="launched"'
	);
	if (!mysql_affected_rows())
		return false;
	lounge_log('match_abandoned', array('queue' => $queueId), array('reason' => $reason));
	mysql_query(
		'UPDATE `mklounge_matches` SET ended_at=NOW(), cancelled_reason="abandoned"
		WHERE queue="'. intval($queueId) .'" AND ended_at IS NULL'
	);
	mysql_query(
		'UPDATE `mklounge_queue_members` SET dropped_at=NOW()
		WHERE queue="'. intval($queueId) .'" AND dropped_at IS NULL'
	);
	return true;
}

function lounge_is_lounge_link($privgameKey) {
	return (bool) mysql_fetch_array(mysql_query(
		'SELECT 1 AS ok FROM `mklounge_matches`
		WHERE privgame_key="'. intval($privgameKey) .'" LIMIT 1'
	));
}

// The mogi a member's lineup is racing right now, walked out of or not: their one kart is on
// its grid - under a bot if they left - so any other room they sit in would pull it out of
// the race and its points with it.
function lounge_player_live_match_key($playerId) {
	if (!$playerId)
		return 0;
	$row = mysql_fetch_array(mysql_query(
		'SELECT m.privgame_key FROM `mklounge_match_players` mp
		INNER JOIN `mklounge_matches` m ON m.id=mp.`match` AND m.ended_at IS NULL
			AND m.cancelled_reason IS NULL
		INNER JOIN `mklounge_queues` q ON q.id=m.queue AND q.status="launched"
		WHERE mp.player="'. intval($playerId) .'"
		ORDER BY m.id DESC LIMIT 1'
	));
	return $row ? intval($row['privgame_key']) : 0;
}

// Every strike is a row of its own, so that each one can expire on its own: "un strike doit se
// lever après 1 mois". The expiry is read from the setting rather than stored, so retuning it
// applies to the strikes already given. mklounge_players.strikes mirrors the count as of the
// last change, for whatever still reads it; the rows are what counts.
function lounge_sql_active_strike($table = '') {
	$prefix = $table ? $table .'.' : '';
	$days = intval(lounge_setting('strike_expiry_days'));
	return $prefix .'cleared_at IS NULL'. ($days ? ' AND '. $prefix .'created_at > (NOW() - INTERVAL '. $days .' DAY)' : '');
}

function lounge_sql_player_strikes($playerId, $table = '') {
	$prefix = $table ? $table .'.' : '';
	return $prefix .'player="'. intval($playerId) .'" AND '. $prefix .'season="'. LOUNGE_CURRENT_SEASON .'"';
}

function lounge_active_strike_count($playerId) {
	$row = mysql_fetch_array(mysql_query(
		'SELECT COUNT(*) AS n FROM `mklounge_strikes`
		WHERE '. lounge_sql_player_strikes($playerId) .' AND '. lounge_sql_active_strike()
	));
	return $row ? intval($row['n']) : 0;
}

function lounge_active_strikes($playerId) {
	$days = intval(lounge_setting('strike_expiry_days'));
	$strikes = array();
	$res = mysql_query(
		'SELECT s.id, s.reason, s.`match`, s.created_at,
			'. ($days ? '(s.created_at + INTERVAL '. $days .' DAY)' : 'NULL') .' AS expires_at, j.nom AS added_by
		FROM `mklounge_strikes` s
		LEFT JOIN `mkjoueurs` j ON j.id=s.added_by
		WHERE '. lounge_sql_player_strikes($playerId, 's') .' AND '. lounge_sql_active_strike('s') .'
		ORDER BY s.created_at, s.id'
	);
	while ($row = mysql_fetch_array($res)) {
		$strikes[] = array(
			'id' => intval($row['id']),
			'reason' => $row['reason'],
			'match' => is_null($row['match']) ? null : intval($row['match']),
			'created_at' => $row['created_at'],
			'expires_at' => $row['expires_at'],
			'added_by' => $row['added_by']
		);
	}
	return $strikes;
}

function lounge_sync_strike_count($playerId) {
	mysql_query(
		'UPDATE `mklounge_players` SET strikes=(
			SELECT COUNT(*) FROM `mklounge_strikes`
			WHERE '. lounge_sql_player_strikes($playerId) .' AND '. lounge_sql_active_strike() .'
		)
		WHERE '. lounge_sql_player_strikes($playerId)
	);
}

function lounge_insert_strikes($playerId, $reason, $count, $matchId = null, $queueId = null, $addedBy = null) {
	lounge_upsert_player($playerId, array(), 'player=player');
	for ($i = 0; $i < $count; $i++) {
		mysql_query(
			'INSERT INTO `mklounge_strikes` SET player="'. intval($playerId) .'", season="'. LOUNGE_CURRENT_SEASON .'",
				reason="'. mysql_real_escape_string($reason) .'",
				`match`='. ($matchId ? '"'. intval($matchId) .'"' : 'NULL') .',
				queue='. ($queueId ? '"'. intval($queueId) .'"' : 'NULL') .',
				added_by='. ($addedBy ? '"'. intval($addedBy) .'"' : 'NULL') .',
				notice=1'
		);
	}
	lounge_sync_strike_count($playerId);
	lounge_notify_strike($playerId);
}

// Players kept getting strikes without noticing, so each one is announced: a short site
// notification as it is given and a line in the lounge, both leading to lounge-strikes.php,
// until the player has seen it. `notice` is 1 until then and 0 after; strikes given before the
// announcements existed have none and stay silent.
// One notification per player, which reads lounge_strike_notice() whenever it is shown: a new
// strike moves it back to the top rather than stacking another under it.
function lounge_notify_strike($playerId) {
	mysql_query('DELETE FROM `mknotifs` WHERE user="'. intval($playerId) .'" AND type="lounge_strike"');
	mysql_query('INSERT INTO `mknotifs` SET type="lounge_strike", user="'. intval($playerId) .'", link=""');
}

function lounge_sql_strike_fields() {
	$days = intval(lounge_setting('strike_expiry_days'));
	return 'id, reason, `match`, created_at, cleared_reason, notice, ('. lounge_sql_active_strike() .') AS active,
		(cleared_at > NOW() - INTERVAL '. intval(lounge_setting('ban_minutes')) .' MINUTE) AS in_last_ban,
		'. ($days ? '(created_at + INTERVAL '. $days .' DAY)' : 'NULL') .' AS expires_at';
}

// A strike the player has not been told about yet, as it stands now: one lifted or expired
// since is left out, and one the ban cleared only counts while that ban runs - not during a
// later one, once the ban it started has been served.
function lounge_strike_is_news($strike, $ban) {
	if (!$strike['notice'])
		return false;
	if ($strike['active'])
		return true;
	return ($strike['cleared_reason'] === 'ban') && $strike['in_last_ban'] && $ban['until'];
}

function lounge_strike_notice($playerId) {
	$res = mysql_query(
		'SELECT '. lounge_sql_strike_fields() .' FROM `mklounge_strikes`
		WHERE '. lounge_sql_player_strikes($playerId) .' AND notice=1
		ORDER BY id'
	);
	$ban = lounge_player_ban($playerId);
	$notice = array('id' => 0, 'strikes' => 0);
	while ($row = mysql_fetch_array($res)) {
		if (lounge_strike_is_news($row, $ban)) {
			$notice['id'] = intval($row['id']);
			$notice['strikes']++;
		}
	}
	return $notice['strikes'] ? $notice : null;
}

// What the lounge says under a strike notice, so a player who does not know strikes learns
// what they cost.
function lounge_strike_warning() {
	return intval(lounge_setting('strikes_before_ban'))
		? t('lounge_strikes.warning')
		: t('lounge_strikes.warning_no_ban');
}

// The player's strikes this season, the newest first, each with whether it is news to them.
function lounge_strike_history($playerId) {
	$res = mysql_query(
		'SELECT '. lounge_sql_strike_fields() .' FROM `mklounge_strikes`
		WHERE '. lounge_sql_player_strikes($playerId) .'
		ORDER BY created_at DESC, id DESC'
	);
	$ban = lounge_player_ban($playerId);
	$strikes = array();
	while ($row = mysql_fetch_array($res)) {
		$row['news'] = lounge_strike_is_news($row, $ban);
		$strikes[] = $row;
	}
	$penalties = lounge_strike_mmr_penalties($playerId, array_column($strikes, 'match'));
	foreach ($strikes as &$strike)
		$strike['mmr_penalty'] = isset($penalties[$strike['match']]) ? $penalties[$strike['match']] : null;
	unset($strike);
	return $strikes;
}

// What the player lost on the mogis their strikes came from: the void or absence penalty on
// their row, and whether staff gave it back. One per mogi, however many strikes it gave.
function lounge_strike_mmr_penalties($playerId, $matchIds) {
	$matchIds = array_filter(array_map('intval', $matchIds));
	if (!$matchIds)
		return array();
	$res = mysql_query(
		'SELECT `match`, mmr_penalty, mmr_adjust FROM `mklounge_match_players`
		WHERE player="'. intval($playerId) .'" AND `match` IN ('. implode(',', array_unique($matchIds)) .')
			AND mmr_penalty < 0'
	);
	$penalties = array();
	while ($row = mysql_fetch_array($res)) {
		$penalties[$row['match']] = array(
			'amount' => (int) round($row['mmr_penalty']),
			'refunded' => lounge_mmr_sql(floatval($row['mmr_adjust'])) === lounge_mmr_sql(-floatval($row['mmr_penalty']))
		);
	}
	return $penalties;
}

// Up to the last strike the player was shown, so that one given in the meantime still is.
function lounge_dismiss_strike_notice($playerId, $upToId) {
	mysql_query(
		'UPDATE `mklounge_strikes` SET notice=0
		WHERE '. lounge_sql_player_strikes($playerId) .' AND notice=1 AND id<="'. intval($upToId) .'"'
	);
}

// Clears the player's strikes that still count, the newest first when $limit is set, and
// returns how many it cleared. $evenExpired also clears the ones only expiry stops counting, so
// that a longer expiry set later does not bring them back.
function lounge_clear_strikes($playerId, $why, $where = null, $limit = 0, $evenExpired = false) {
	global $q;
	$q = mysql_query(
		'UPDATE `mklounge_strikes` SET cleared_at=NOW(), cleared_reason="'. $why .'"
		WHERE '. lounge_sql_player_strikes($playerId) .' AND '. ($evenExpired ? 'cleared_at IS NULL' : lounge_sql_active_strike())
		. ($where ? ' AND '. $where : '')
		. ($limit ? ' ORDER BY created_at DESC, id DESC LIMIT '. intval($limit) : '')
	);
	$cleared = mysql_affected_rows();
	lounge_sync_strike_count($playerId);
	return $cleared;
}

// Rule 2a: enough strikes closes ranked for a while, and serving it clears them. Kept apart
// from lounge_add_strike() because strikes also arrive by hand from the moderation page, and a
// count set there has to mean the same thing as a count earned. Clearing the strikes is the
// claim, so two callers reaching the threshold at once only ban once. It never shortens a longer
// ban a moderator already gave.
function lounge_apply_ban_threshold($playerId) {
	$threshold = intval(lounge_setting('strikes_before_ban'));
	if (!$threshold || (lounge_active_strike_count($playerId) < $threshold))
		return false;
	if (lounge_clear_strikes($playerId, 'ban') < $threshold)
		return false;
	mysql_query(
		'UPDATE `mklounge_players`
		SET banned_until=GREATEST(IFNULL(banned_until, NOW()), NOW() + INTERVAL '. intval(lounge_setting('ban_minutes')) .' MINUTE)
		WHERE '. lounge_sql_player_strikes($playerId)
	);
	lounge_log('banned', array('player' => $playerId), array('minutes' => intval(lounge_setting('ban_minutes'))));
	return true;
}

function lounge_strike_match($refs) {
	if (isset($refs['match']))
		return intval($refs['match']);
	if (isset($refs['queue']))
		$where = 'queue="'. intval($refs['queue']) .'"';
	elseif (isset($refs['key']))
		$where = 'privgame_key="'. intval($refs['key']) .'"';
	else
		return null;
	$row = mysql_fetch_array(mysql_query(
		'SELECT id FROM `mklounge_matches` WHERE '. $where .' ORDER BY id DESC LIMIT 1'
	));
	return $row ? intval($row['id']) : null;
}

function lounge_add_strike($playerId, $reason, $refs = array(), $count = 1) {
	lounge_insert_strikes($playerId, $reason, $count, lounge_strike_match($refs), isset($refs['queue']) ? $refs['queue'] : null);
	$data = array('reason' => $reason);
	if ($count > 1)
		$data['count'] = $count;
	lounge_log('strike', array_merge($refs, array('player' => $playerId)), $data);
	return lounge_apply_ban_threshold($playerId);
}

// Staff set the count directly: strikes they add are their own, and the ones they take off
// are the newest, the likeliest to be the one disputed.
// The reasons a moderator can give a strike for: 'staff' is the unspecified one, then the ones
// the lounge gives on its own and the offences of the rules that only the staff can judge.
function lounge_staff_strike_reasons() {
	return array('staff', 'no_show', 'disconnect', 'afk', 'targeting', 'team_play', 'lap_trolling', 'cheating');
}

function lounge_add_staff_strikes($playerId, $count, $staffId, $reason = 'staff') {
	if (!in_array($reason, lounge_staff_strike_reasons()))
		$reason = 'staff';
	lounge_insert_strikes($playerId, $reason, $count, null, null, $staffId);
}

function lounge_lift_all_strikes($playerId) {
	return lounge_clear_strikes($playerId, 'staff');
}

function lounge_lift_strike($playerId, $strikeId) {
	return lounge_clear_strikes($playerId, 'staff', 'id="'. intval($strikeId) .'"') > 0;
}

// "tu es censé recevoir un strike à partir du moment où tu prends une pénalité": a walkout is
// only struck once the mogi is over, and only if they missed enough races for the heavy
// penalty. strike_reason is the claim, so a no-show already struck is not struck again.
function lounge_strike_major_absences($matchId, $privgameKey) {
	$racesTotal = lounge_match_races_total($matchId, $privgameKey);
	$unclaimed = '(strike_reason IS NULL OR strike_reason LIKE "'. LOUNGE_STRIKE_PENDING_PREFIX .'%")';
	$absent = array();
	$res = mysql_query(
		'SELECT player, races_played FROM `mklounge_match_players`
		WHERE `match`="'. intval($matchId) .'" AND mmr_after IS NOT NULL AND final_score IS NOT NULL AND '. $unclaimed
	);
	while ($row = mysql_fetch_array($res)) {
		if (lounge_absence_is_major(intval($row['races_played']), $racesTotal))
			$absent[] = intval($row['player']);
	}
	global $q;
	foreach ($absent as $playerId) {
		$q = mysql_query(
			'UPDATE `mklounge_match_players` SET strike_reason="disconnect"
			WHERE `match`="'. intval($matchId) .'" AND player="'. $playerId .'" AND '. $unclaimed
		);
		if (mysql_affected_rows())
			lounge_add_strike($playerId, 'disconnect', array('match' => $matchId, 'key' => $privgameKey));
	}
}

// What the room was launched with: staff retune the setting between mogis, never for one
// already running.
function lounge_room_race_limit($privgameKey) {
	$row = mysql_fetch_array(mysql_query(
		'SELECT rules FROM `mkgameoptions` WHERE id="'. intval($privgameKey) .'"'
	));
	$rules = $row ? json_decode($row['rules'], true) : null;
	if (is_array($rules) && !empty($rules['raceLimit']))
		return intval($rules['raceLimit']);
	return lounge_setting('races_per_match');
}

function lounge_match_race_count($privgameKey) {
	$row = mysql_fetch_array(mysql_query(
		'SELECT raceCount FROM `mkgamedata` WHERE game="'. intval($privgameKey) .'"'
	));
	return $row ? intval($row['raceCount']) : 0;
}

function lounge_finish_match($queueId) {
	$queue = mysql_fetch_array(mysql_query(
		'SELECT id, privgame_key FROM `mklounge_queues`
		WHERE id="'. intval($queueId) .'" AND status="launched" AND privgame_key IS NOT NULL'
	));
	if (!$queue)
		return false;

	// A replay rebuilds every counter and rating from the ended matches, so this one is
	// claimed, counted, rated and marked ended in a single hold of the lock, or a replay in
	// between would drop it - and a lock that never comes leaves it unclaimed for the next tick.
	lounge_lock_ratings();

	// Claim the queue before doing any work. lounge_tick() runs on every poll, so two
	// requests can reach this at once; without the claim both would tally the standings
	// and both would apply the rating change, counting the match twice.
	global $q;
	$q = mysql_query(
		'UPDATE `mklounge_queues` SET status="finished"
		WHERE id="'. intval($queueId) .'" AND status="launched"'
	);
	if (!mysql_affected_rows()) {
		lounge_unlock_ratings();
		return false;
	}

	$match = mysql_fetch_array(mysql_query(
		'SELECT id FROM `mklounge_matches`
		WHERE queue="'. intval($queueId) .'" AND ended_at IS NULL'
	));
	if (!$match) {
		lounge_unlock_ratings();
		return false;
	}
	$matchId = intval($match['id']);

	// Last chance to catch teams if no race-end snapshot got through; by now the room may
	// already be gone, which is exactly why lounge_race_finished() does it every race.
	lounge_snapshot_teams($queue['privgame_key']);

	$standings = array();
	$getStandings = mysql_query(
		'SELECT r.player, r.pts FROM `mkgamerank` r
		INNER JOIN `mklounge_match_players` mp
			ON mp.player=r.player AND mp.`match`="'. $matchId .'"
		WHERE r.game="'. intval($queue['privgame_key']) .'"
		ORDER BY r.pts DESC, r.player'
	);
	while ($row = mysql_fetch_array($getStandings))
		$standings[] = array('player' => intval($row['player']), 'pts' => intval($row['pts']));

	$position = 0;
	$previousPts = null;
	foreach ($standings as $i => $standing) {
		if (is_null($previousPts) || ($standing['pts'] < $previousPts)) {
			$position = $i + 1;
			$previousPts = $standing['pts'];
		}
		mysql_query(
			'UPDATE `mklounge_match_players`
			SET final_score="'. $standing['pts'] .'", final_position="'. $position .'"
			WHERE `match`="'. $matchId .'" AND player="'. $standing['player'] .'"'
		);
		lounge_upsert_player($standing['player'], array(
			'games' => '1', 'total_score' => '"'. $standing['pts'] .'"'
		), 'games=games+1, total_score=total_score+'. $standing['pts']);
	}

	lounge_apply_mmr_locked($matchId);
	lounge_strike_major_absences($matchId, $queue['privgame_key']);

	mysql_query('UPDATE `mklounge_matches` SET ended_at=NOW() WHERE id="'. $matchId .'"');
	lounge_unlock_ratings();
	lounge_log('match_finished', array('queue' => $queueId, 'key' => $queue['privgame_key']), array(
		'match' => $matchId, 'standings' => $standings
	));
	mysql_query(
		'UPDATE `mklounge_queue_members` SET dropped_at=NOW()
		WHERE queue="'. intval($queueId) .'" AND dropped_at IS NULL'
	);
	return true;
}

// The ladder's placing rule, spelled once so the leaderboard, a player's page and the
// before/after a match records all read the same: players sharing a rating share a place,
// and the next rating down takes the place its row number gives it.
function lounge_ladder_rows($limit = 0) {
	$rows = array();
	$place = 0;
	$previousMmr = null;
	$res = mysql_query(
		'SELECT p.player, p.mmr, p.peak_mmr, p.games, p.wins, p.total_score, j.nom
		FROM `mklounge_players` p
		INNER JOIN `mkjoueurs` j ON j.id=p.player
		WHERE p.season="'. LOUNGE_CURRENT_SEASON .'" AND '. lounge_on_ladder_sql('p') .' AND j.deleted=0
		ORDER BY p.mmr DESC, p.player'
		. ($limit ? (' LIMIT '. intval($limit)) : '')
	);
	while ($row = mysql_fetch_array($res)) {
		$mmr = floatval($row['mmr']);
		if (is_null($previousMmr) || ($mmr < $previousMmr)) {
			$place = count($rows) + 1;
			$previousMmr = $mmr;
		}
		$row['place'] = $place;
		$rows[] = $row;
	}
	return $rows;
}

// Who the ladder lists: as on Lorenzi, only who has played a rated mogi. A player staff have
// placed joins it with their first one.
function lounge_on_ladder_sql($alias) {
	return $alias .'.games>0';
}

function lounge_ladder_places() {
	$places = array();
	foreach (lounge_ladder_rows() as $row)
		$places[intval($row['player'])] = $row['place'];
	return $places;
}

function lounge_ladder_size() {
	$row = mysql_fetch_array(mysql_query(
		'SELECT COUNT(*) AS n FROM `mklounge_players` p
		INNER JOIN `mkjoueurs` j ON j.id=p.player
		WHERE p.season="'. LOUNGE_CURRENT_SEASON .'" AND '. lounge_on_ladder_sql('p') .' AND j.deleted=0'
	));
	return $row ? intval($row['n']) : 0;
}

// Everything the full stats table shows that the season row does not carry. It all comes off
// the match rows, which are the only record of how a rating actually moved.
function lounge_player_match_stats($playerIds = null) {
	$filter = '';
	if (is_array($playerIds)) {
		if (!count($playerIds))
			return array();
		$filter = ' AND mp.player IN ('. implode(',', array_map('intval', $playerIds)) .')';
	}
	$stats = array();
	// what the mogi itself moved, as its row in the match list shows it: the penalties and
	// adjustments charged on top are left out, and a voided mogi moved nothing
	$result = 'IF(m.cancelled_reason IS NULL AND mp.final_score IS NOT NULL,
		FLOOR(mp.mmr_after) - FLOOR(mp.mmr_before)
			- IF(mp.mmr_after <= '. floatval(lounge_setting('mmr_min')) .', 0, ROUND(COALESCE(mp.mmr_penalty, 0)) + ROUND(COALESCE(mp.mmr_adjust, 0))),
		NULL)';
	$res = mysql_query(
		'SELECT mp.player,
			MIN(mp.place_after) AS best_place,
			MAX(mp.place_after) AS worst_place,
			GREATEST(MAX(mp.mmr_after), MAX(mp.mmr_before)) AS max_mmr,
			LEAST(MIN(mp.mmr_after), MIN(mp.mmr_before)) AS min_mmr,
			GREATEST(0, MAX('. $result .')) AS max_gain,
			LEAST(0, MIN('. $result .')) AS max_loss,
			MAX(mp.final_score) AS max_score,
			UNIX_TIMESTAMP(NOW()) - UNIX_TIMESTAMP(MAX(m.started_at)) AS last_played_ago,
			UNIX_TIMESTAMP(NOW()) - UNIX_TIMESTAMP(MIN(m.started_at)) AS first_played_ago
		FROM `mklounge_match_players` mp
		INNER JOIN `mklounge_matches` m ON m.id=mp.`match`
		WHERE m.season="'. LOUNGE_CURRENT_SEASON .'" AND mp.mmr_after IS NOT NULL'. $filter .'
		GROUP BY mp.player'
	);
	while ($row = mysql_fetch_array($res)) {
		$stats[intval($row['player'])] = array(
			'best_place' => is_null($row['best_place']) ? null : intval($row['best_place']),
			'worst_place' => is_null($row['worst_place']) ? null : intval($row['worst_place']),
			'max_mmr' => lounge_display_mmr($row['max_mmr']),
			'min_mmr' => lounge_display_mmr($row['min_mmr']),
			'max_gain' => intval($row['max_gain']),
			'max_loss' => intval($row['max_loss']),
			'max_score' => is_null($row['max_score']) ? null : intval($row['max_score']),
			'last_played_ago' => intval($row['last_played_ago']),
			'first_played_ago' => intval($row['first_played_ago'])
		);
	}
	return $stats;
}

function lounge_leaderboard($limit = 0, $withStats = false) {
	$rows = lounge_ladder_rows($limit);
	$stats = array();
	if ($withStats) {
		$ids = array();
		foreach ($rows as $row)
			$ids[] = intval($row['player']);
		$stats = lounge_player_match_stats($ids);
	}
	$players = array();
	foreach ($rows as $row) {
		$playerId = intval($row['player']);
		$mmr = floatval($row['mmr']);
		$games = intval($row['games']);
		$player = array(
			'place' => $row['place'],
			'id' => $playerId,
			'name' => $row['nom'],
			'mmr' => lounge_display_mmr($mmr),
			'peak_mmr' => lounge_display_mmr($row['peak_mmr']),
			'games' => $games,
			'wins' => intval($row['wins']),
			'total_score' => intval($row['total_score']),
			'avg_score' => $games ? round(intval($row['total_score']) / $games, 1) : null,
			'rank' => lounge_rank_for_mmr($mmr)
		);
		if ($withStats)
			$player['stats'] = isset($stats[$playerId]) ? $stats[$playerId] : null;
		$players[] = $player;
	}
	return $players;
}

// One row per match for the listings: who was in it and what the sides scored, which is all
// a recent-matches line shows. The per-player detail is left to lounge_match_payload().
// A mogi's number is its place among the season's rated mogis in the order they ended, the
// way the ladder's table bot counts them: a voided mogi takes no number and leaves no gap,
// and one still running has none yet.
function lounge_match_number_sql($alias) {
	return '(CASE WHEN '. $alias .'.ended_at IS NULL OR '. $alias .'.cancelled_reason IS NOT NULL THEN NULL
		ELSE (SELECT COUNT(*) FROM `mklounge_matches` n
			WHERE n.season='. $alias .'.season AND n.ended_at IS NOT NULL AND n.cancelled_reason IS NULL
				AND (n.ended_at < '. $alias .'.ended_at OR (n.ended_at = '. $alias .'.ended_at AND n.id <= '. $alias .'.id)))
		END)';
}

// The mogis either side of one, in the order the recent list shows them, for stepping through
// them from a mogi's page.
function lounge_match_neighbours($matchId, $endedAt) {
	if (is_null($endedAt))
		return array(null, null);
	$after = '(m.ended_at > "'. mysql_real_escape_string($endedAt) .'"
		OR (m.ended_at = "'. mysql_real_escape_string($endedAt) .'" AND m.id > "'. intval($matchId) .'"))';
	$neighbour = function($where, $order) {
		$row = mysql_fetch_array(mysql_query(
			'SELECT m.id FROM `mklounge_matches` m
			WHERE m.season="'. LOUNGE_CURRENT_SEASON .'" AND m.ended_at IS NOT NULL AND '. $where .'
			ORDER BY m.ended_at '. $order .', m.id '. $order .' LIMIT 1'
		));
		return $row ? intval($row['id']) : null;
	};
	return array($neighbour('NOT '. $after .' AND m.id != "'. intval($matchId) .'"', 'DESC'), $neighbour($after, 'ASC'));
}

// Voided mogis are listed among the rated ones, unnumbered: what a void cost its players is
// otherwise a rating move with no mogi to read it from.
function lounge_recent_matches($limit = 10, $offset = 0, $forPlayerId = null) {
	$join = '';
	if ($forPlayerId)
		$join = 'INNER JOIN `mklounge_match_players` me
			ON me.`match`=m.id AND me.player="'. intval($forPlayerId) .'"';
	$matches = array();
	$byId = array();
	$res = mysql_query(
		'SELECT m.id, '. lounge_match_number_sql('m') .' AS number, m.mode, m.ended_at, m.cancelled_reason, t.label AS tier_label,
			UNIX_TIMESTAMP(NOW()) - UNIX_TIMESTAMP(m.ended_at) AS ended_ago
		FROM `mklounge_matches` m
		INNER JOIN `mklounge_tiers` t ON t.id=m.tier
		'. $join .'
		WHERE m.season="'. LOUNGE_CURRENT_SEASON .'" AND m.ended_at IS NOT NULL
		ORDER BY m.ended_at DESC, m.id DESC
		LIMIT '. intval($offset) .','. intval($limit)
	);
	while ($row = mysql_fetch_array($res)) {
		$matches[] = array(
			'id' => intval($row['id']),
			'number' => is_null($row['number']) ? null : intval($row['number']),
			'cancelled_reason' => $row['cancelled_reason'],
			'mode' => $row['mode'],
			'tier_label' => $row['tier_label'],
			'ended_at' => $row['ended_at'],
			'ended_ago' => intval($row['ended_ago']),
			'total' => 0,
			'teams' => array(),
			'players' => array()
		);
		$byId[intval($row['id'])] = count($matches) - 1;
	}
	if (!count($matches))
		return $matches;

	$res = mysql_query(
		'SELECT mp.`match`, mp.player, mp.team, mp.final_score, mp.final_position,
			mp.mmr_before, mp.mmr_delta, mp.mmr_after, mp.mmr_penalty, mp.mmr_adjust, mp.strike_reason, '. lounge_sql_match_strike_count() .', mp.place_after, j.nom
		FROM `mklounge_match_players` mp
		INNER JOIN `mkjoueurs` j ON j.id=mp.player
		WHERE mp.`match` IN ('. implode(',', array_keys($byId)) .')
		ORDER BY (mp.final_position IS NULL), mp.final_position, j.nom'
	);
	while ($row = mysql_fetch_array($res)) {
		$index = $byId[intval($row['match'])];
		$score = is_null($row['final_score']) ? 0 : intval($row['final_score']);
		$matches[$index]['total'] += $score;
		$matches[$index]['players'][] = array(
			'id' => intval($row['player']),
			'name' => $row['nom'],
			'score' => $score,
			'position' => is_null($row['final_position']) ? null : intval($row['final_position']),
			'mmr_after' => is_null($row['mmr_after']) ? null : lounge_display_mmr($row['mmr_after']),
			'place_after' => is_null($row['place_after']) ? null : intval($row['place_after']),
			'charge' => lounge_cancellation_charge($row)
		) + lounge_mmr_change_parts($row);
		$team = (is_null($row['team']) || (intval($row['team']) < 0)) ? null : intval($row['team']);
		if (is_null($team))
			continue;
		if (!isset($matches[$index]['teams'][$team]))
			$matches[$index]['teams'][$team] = array('team' => $team, 'score' => 0, 'names' => array());
		$matches[$index]['teams'][$team]['score'] += $score;
		$matches[$index]['teams'][$team]['names'][] = $row['nom'];
	}
	foreach ($matches as $i => $match) {
		$teams = array_values($match['teams']);
		usort($teams, 'lounge_compare_team_score');
		$matches[$i]['teams'] = $teams;
	}
	return $matches;
}

// Mogis being raced right now, with what it takes to watch one: anyone outside the lineup who
// opens the room's link joins it as a spectator. A single query, for the home page.
function lounge_live_lineups() {
	$matches = array();
	$res = mysql_query(
		'SELECT m.id, m.mode, m.privgame_key, t.label AS tier_label, t.code AS tier_code,
			UNIX_TIMESTAMP(NOW()) - UNIX_TIMESTAMP(m.started_at) AS started_ago,
			mp.player, mp.team, j.nom, COALESCE(p.mmr, '. lounge_setting('default_mmr') .') AS mmr
		FROM `mklounge_queues` q
		INNER JOIN `mklounge_matches` m ON m.queue=q.id AND m.season="'. LOUNGE_CURRENT_SEASON .'"
			AND m.ended_at IS NULL AND m.cancelled_reason IS NULL
		INNER JOIN `mklounge_tiers` t ON t.id=m.tier
		INNER JOIN `mklounge_match_players` mp ON mp.`match`=m.id
		INNER JOIN `mkjoueurs` j ON j.id=mp.player
		LEFT JOIN `mklounge_players` p ON p.player=mp.player AND p.season=m.season
		WHERE q.status="launched"
		ORDER BY m.started_at, m.id, mp.team, j.nom'
	);
	while ($row = mysql_fetch_array($res)) {
		$matchId = intval($row['id']);
		if (!isset($matches[$matchId])) {
			$matches[$matchId] = array(
				'id' => $matchId,
				'mode' => $row['mode'],
				'tier_label' => $row['tier_label'],
				'tier_code' => $row['tier_code'],
				'started_ago' => intval($row['started_ago']),
				'key' => intval($row['privgame_key']),
				'players' => array()
			);
		}
		$matches[$matchId]['players'][] = array(
			'id' => intval($row['player']),
			'name' => $row['nom'],
			'mmr' => intval($row['mmr']),
			'team' => is_null($row['team']) ? null : intval($row['team'])
		);
	}
	return array_values($matches);
}

function lounge_live_matches() {
	$matches = lounge_live_lineups();
	foreach ($matches as $i => $match) {
		$matches[$i]['race'] = lounge_match_race_count($match['key']);
		$matches[$i]['races'] = lounge_room_race_limit($match['key']);
	}
	return $matches;
}

function lounge_compare_team_score($a, $b) {
	if ($a['score'] === $b['score'])
		return $a['team'] - $b['team'];
	return $b['score'] - $a['score'];
}

// What each race of a mogi was worth, per player. `mkmatches` carries one row per player per
// race with the points that race moved, keyed on the private game rather than on the room -
// which is what makes it still readable once the room is long gone.
function lounge_match_race_points($privgameKey) {
	$points = array('races' => 0, 'players' => array());
	if (!$privgameKey)
		return $points;
	$res = mysql_query(
		'SELECT player, race, pts_inc FROM `mkmatches`
		WHERE link="'. intval($privgameKey) .'" AND race>0'
	);
	while ($row = mysql_fetch_array($res)) {
		$race = intval($row['race']);
		$points['players'][intval($row['player'])][$race] = intval($row['pts_inc']);
		$points['races'] = max($points['races'], $race);
	}
	return $points;
}

// Dense, in race order, so the client can band it without knowing which races exist. A race
// nobody logged for this player is null rather than a zero it did not score.
function lounge_race_points_for($points, $playerId) {
	if (!$points['races'] || !isset($points['players'][$playerId]))
		return array();
	$own = $points['players'][$playerId];
	$dense = array();
	for ($race = 1; $race <= $points['races']; $race++)
		$dense[] = isset($own[$race]) ? $own[$race] : null;
	return $dense;
}

// One match in full: the standings table the mogi screen and the match page both draw, with
// the rating move each player's row carries.
function lounge_match_payload($matchId) {
	$match = mysql_fetch_array(mysql_query(
		'SELECT m.id, '. lounge_match_number_sql('m') .' AS number, m.mode, m.mmr_mult, m.privgame_key, m.started_at, m.ended_at, m.cancelled_reason,
			UNIX_TIMESTAMP(NOW()) - UNIX_TIMESTAMP(m.ended_at) AS ended_ago,
			t.label AS tier_label, m.tier, d.raceCount AS races_run
		FROM `mklounge_matches` m
		INNER JOIN `mklounge_tiers` t ON t.id=m.tier
		LEFT JOIN `mkgamedata` d ON d.game=m.privgame_key
		WHERE m.id="'. intval($matchId) .'"'
	));
	if (!$match)
		return null;
	$racePoints = lounge_match_race_points(intval($match['privgame_key']));

	$players = array();
	$teams = array();
	$total = 0;
	$res = mysql_query(
		'SELECT mp.player, mp.team, mp.final_score, mp.final_position, mp.mmr_before,
			mp.mmr_after, mp.mmr_delta, mp.mmr_penalty, mp.mmr_adjust, mp.strike_reason, '. lounge_sql_match_strike_count() .', mp.races_played, mp.gp_scores,
			mp.place_before, mp.place_after, j.nom, c.code AS country, lp.placement,
			(mp.mmr_after IS NOT NULL AND NOT EXISTS (
				SELECT 1 FROM `mklounge_match_players` e
				INNER JOIN `mklounge_matches` em ON em.id=e.`match` AND em.season="'. LOUNGE_CURRENT_SEASON .'"
				WHERE e.player=mp.player AND e.mmr_after IS NOT NULL
				AND (em.ended_at < "'. $match['ended_at'] .'" OR (em.ended_at = "'. $match['ended_at'] .'" AND em.id < "'. intval($match['id']) .'"))
			)) AS first_rated
		FROM `mklounge_match_players` mp
		INNER JOIN `mkjoueurs` j ON j.id=mp.player
		LEFT JOIN `mklounge_players` lp ON lp.player=mp.player AND lp.season="'. LOUNGE_CURRENT_SEASON .'"
		LEFT JOIN `mkprofiles` pr ON pr.id=mp.player
		LEFT JOIN `mkcountries` c ON c.id=pr.country
		WHERE mp.`match`="'. intval($match['id']) .'"
		ORDER BY (mp.final_position IS NULL), mp.final_position, j.nom'
	);
	while ($row = mysql_fetch_array($res)) {
		$team = (is_null($row['team']) || (intval($row['team']) < 0)) ? null : intval($row['team']);
		$score = is_null($row['final_score']) ? null : intval($row['final_score']);
		$total += intval($score);
		$players[] = array(
			'id' => intval($row['player']),
			'name' => $row['nom'],
			'country' => $row['country'],
			'team' => $team,
			'score' => $score,
			'position' => is_null($row['final_position']) ? null : intval($row['final_position']),
			'mmr_before' => is_null($row['mmr_before']) ? null : lounge_display_mmr($row['mmr_before']),
			'mmr_after' => is_null($row['mmr_after']) ? null : lounge_display_mmr($row['mmr_after']),
			'charge' => lounge_cancellation_charge($row),
			// the starting rating staff can edit is shown on the mogi it applies to
			'placement' => $row['first_rated'] ? (is_null($row['placement']) ? null : (int) round($row['placement'])) : null,
			'first_rated' => (bool) $row['first_rated'],
			'races_played' => intval($row['races_played']),
			'race_points' => lounge_race_points_for($racePoints, intval($row['player'])),
			'gp_scores' => is_null($row['gp_scores']) ? null : array_map('intval', explode('|', $row['gp_scores'])),
			'place_before' => is_null($row['place_before']) ? null : intval($row['place_before']),
			'place_after' => is_null($row['place_after']) ? null : intval($row['place_after']),
			'rank' => is_null($row['mmr_after']) ? null : lounge_rank_for_mmr(floatval($row['mmr_after'])),
			'rank_move' => lounge_rank_move($row)
		) + lounge_mmr_change_parts($row);
		if (is_null($team))
			continue;
		if (!isset($teams[$team]))
			$teams[$team] = array('team' => $team, 'score' => 0, 'names' => array());
		$teams[$team]['score'] += intval($score);
		$teams[$team]['names'][] = $row['nom'];
	}
	$teams = array_values($teams);
	usort($teams, 'lounge_compare_team_score');
	list($previousId, $nextId) = lounge_match_neighbours($match['id'], $match['ended_at']);

	return array(
		'id' => intval($match['id']),
		'number' => is_null($match['number']) ? null : intval($match['number']),
		'previous_id' => $previousId,
		'next_id' => $nextId,
		'mode' => $match['mode'],
		'mmr_mult' => floatval($match['mmr_mult']),
		'tier_label' => $match['tier_label'],
		'tier' => intval($match['tier']),
		// typed in by staff rather than played on the site
		'manual' => !intval($match['privgame_key']),
		'started_at' => $match['started_at'],
		'ended_at' => $match['ended_at'],
		'ended_ago' => is_null($match['ended_at']) ? null : intval($match['ended_ago']),
		'cancelled_reason' => $match['cancelled_reason'],
		// what this mogi ran, not what the setting says today: staff retune it between mogis
		'races' => (is_null($match['ended_at']) || is_null($match['races_run']))
			? lounge_room_race_limit($match['privgame_key'])
			: intval($match['races_run']),
		'total' => $total,
		'teams' => $teams,
		'players' => $players
	);
}

// A player's rating move on one mogi and what it is made of, so the mogi's own change can be
// shown apart from the penalties and adjustments charged on top of it.
function lounge_mmr_change_parts($row) {
	return array(
		'mmr_delta' => (is_null($row['mmr_delta']) || is_null($row['mmr_after'])) ? null : lounge_display_mmr_delta($row['mmr_before'], $row['mmr_after']),
		'mmr_penalty' => is_null($row['mmr_penalty']) ? null : (int) round($row['mmr_penalty']),
		'mmr_adjust' => is_null($row['mmr_adjust']) ? null : (int) round($row['mmr_adjust']),
		// stopped by the floor, so the move is not the mogi's change plus its penalties
		'mmr_floored' => !is_null($row['mmr_after']) && (floatval($row['mmr_after']) <= lounge_setting('mmr_min'))
	);
}

function lounge_match_result($privgameKey, $forPlayerId) {
	$match = mysql_fetch_array(mysql_query(
		'SELECT id FROM `mklounge_matches` WHERE privgame_key="'. intval($privgameKey) .'"'
	));
	if (!$match)
		return null;
	$participant = mysql_fetch_array(mysql_query(
		'SELECT 1 AS ok FROM `mklounge_match_players`
		WHERE `match`="'. intval($match['id']) .'" AND player="'. intval($forPlayerId) .'"'
	));
	if (!$participant)
		return null;
	return lounge_match_payload(intval($match['id']));
}

// A player's own page: the season row, the stats read off their matches, and the matches
// themselves - which double as the rating history the graph is drawn from.
function lounge_player_profile($playerId, $matchLimit = 50) {
	$row = mysql_fetch_array(mysql_query(
		'SELECT p.player, p.mmr, p.peak_mmr, p.games, p.wins, p.total_score, j.nom
		FROM `mklounge_players` p
		INNER JOIN `mkjoueurs` j ON j.id=p.player
		WHERE p.player="'. intval($playerId) .'" AND p.season="'. LOUNGE_CURRENT_SEASON .'"
			AND j.deleted=0'
	));
	if (!$row)
		return null;

	$places = lounge_ladder_places();
	$stats = lounge_player_match_stats(array(intval($playerId)));
	$mmr = floatval($row['mmr']);
	$games = intval($row['games']);

	$history = array();
	$res = mysql_query(
		'SELECT mp.`match`, mp.mmr_before, mp.mmr_after, mp.place_after
		FROM `mklounge_match_players` mp
		INNER JOIN `mklounge_matches` m ON m.id=mp.`match`
		WHERE mp.player="'. intval($playerId) .'" AND m.season="'. LOUNGE_CURRENT_SEASON .'"
			AND mp.mmr_after IS NOT NULL
		ORDER BY m.started_at, m.id'
	);
	while ($point = mysql_fetch_array($res)) {
		if (!count($history))
			$history[] = lounge_display_mmr($point['mmr_before']);
		$history[] = lounge_display_mmr($point['mmr_after']);
	}

	return array(
		'id' => intval($row['player']),
		'name' => $row['nom'],
		'mmr' => lounge_display_mmr($mmr),
		'rank' => lounge_rank_for_mmr($mmr),
		'place' => isset($places[intval($playerId)]) ? $places[intval($playerId)] : null,
		'ladder_size' => count($places),
		'games' => $games,
		'wins' => intval($row['wins']),
		'total_score' => intval($row['total_score']),
		'avg_score' => $games ? round(intval($row['total_score']) / $games, 1) : null,
		'initial_mmr' => count($history) ? $history[0] : lounge_display_mmr($mmr),
		'stats' => isset($stats[intval($playerId)]) ? $stats[intval($playerId)] : null,
		'history' => $history,
		'matches' => lounge_recent_matches($matchLimit, 0, intval($playerId))
	);
}

// A `mkplayers` row only appears once setMap has run, which is after the course vote - so a
// member still on the matchmaking or course-selection screen is in the room but invisible
// there, and is only accounted for by `mkjoueurs`.`course`. Counting both is what keeps the
// join timeout from voiding a mogi whose lineup is sitting right there waiting for it.
function lounge_match_joined_players($privgameKey) {
	$joined = array();
	$res = mysql_query(
		'SELECT DISTINCT p.id AS player FROM `mkplayers` p
		INNER JOIN `mariokart` m ON m.id=p.course
		WHERE m.link="'. intval($privgameKey) .'" AND p.controller=0
		UNION
		SELECT DISTINCT j.id AS player FROM `mkjoueurs` j
		INNER JOIN `mariokart` m ON m.id=j.course
		WHERE m.link="'. intval($privgameKey) .'"'
	);
	while ($row = mysql_fetch_array($res))
		$joined[intval($row['player'])] = true;
	return $joined;
}

// Being seated in the room is not the only proof a member turned up: matchmaking can fail to
// seat a lineup that is sitting on the link, waiting for it. So a member who opened the link
// and asked for a seat is recorded as having arrived, whatever the room then made of them.
function lounge_mark_arrived($privgameKey, $playerId) {
	mysql_query(
		'UPDATE `mklounge_match_players` mp
		INNER JOIN `mklounge_matches` m ON m.id=mp.`match` AND m.ended_at IS NULL
			AND m.privgame_key="'. intval($privgameKey) .'"
		SET mp.arrived_at=NOW()
		WHERE mp.player="'. intval($playerId) .'" AND mp.arrived_at IS NULL'
	);
}

function lounge_match_arrived_players($privgameKey) {
	$arrived = array();
	$res = mysql_query(
		'SELECT mp.player FROM `mklounge_match_players` mp
		INNER JOIN `mklounge_matches` m ON m.id=mp.`match` AND m.privgame_key="'. intval($privgameKey) .'"
		WHERE mp.arrived_at IS NOT NULL'
	);
	while ($row = mysql_fetch_array($res))
		$arrived[intval($row['player'])] = true;
	return $arrived;
}

// Dropping the member is the claim: lounge_tick() is reentrant, and only the caller that
// actually flips dropped_at gets to hand out the strike.
function lounge_strike_no_shows($queueId, $joined) {
	global $q;
	foreach (lounge_queue_members($queueId) as $member) {
		if (isset($joined[$member['id']]))
			continue;
		$q = mysql_query(
			'UPDATE `mklounge_queue_members` SET dropped_at=NOW()
			WHERE queue="'. intval($queueId) .'" AND player="'. intval($member['id']) .'"
			AND dropped_at IS NULL'
		);
		if (!mysql_affected_rows())
			continue;
		lounge_add_strike($member['id'], 'no_show', array('queue' => $queueId));
		mysql_query(
			'UPDATE `mklounge_match_players` mp
			INNER JOIN `mklounge_matches` m ON m.id=mp.`match`
			SET mp.strike_reason="no_show"
			WHERE m.queue="'. intval($queueId) .'" AND mp.player="'. intval($member['id']) .'"'
		);
	}
}

// Rule 4da penalises the player who did not turn up, not the seven who did - so as long as
// enough of the lineup is in the room, the absentees are struck, the room is shrunk to the
// players actually in it, and the mogi goes ahead. Only a lineup too small to race is voided.
//
// Under the ratings lock, for the same reasons as lounge_void_if_too_many_bots().
function lounge_handle_join_timeout($queueId) {
	lounge_lock_ratings();
	$handled = lounge_handle_join_timeout_locked($queueId);
	lounge_unlock_ratings();
	return $handled;
}

function lounge_handle_join_timeout_locked($queueId) {
	$queue = mysql_fetch_array(mysql_query(
		'SELECT id, privgame_key FROM `mklounge_queues`
		WHERE id="'. intval($queueId) .'" AND status="launched" AND privgame_key IS NOT NULL'
	));
	if (!$queue)
		return false;

	$lineup = lounge_match_lineup_size($queue['privgame_key']);
	$joined = lounge_match_joined_players($queue['privgame_key']);
	$arrived = $joined + lounge_match_arrived_players($queue['privgame_key']);
	$enough = lounge_bots_acceptable($lineup, count($joined));
	// Enough of the lineup came for the mogi to go ahead, and the room still never seated them:
	// the void is the site's doing, not theirs.
	$roomFailed = !$enough && lounge_bots_acceptable($lineup, count($arrived));
	lounge_log('join_timeout', array('queue' => $queueId, 'key' => $queue['privgame_key']), array(
		'joined' => array_keys($joined), 'arrived' => array_keys($arrived),
		'outcome' => $enough ? 'relaxed' : ($roomFailed ? 'room_failed' : 'cancelled')
	));
	if ($enough) {
		lounge_strike_no_shows($queueId, $arrived);
		lounge_relax_room($queue['privgame_key'], count($joined));
		return true;
	}

	// same claim as lounge_finish_match: only one caller may void the match
	global $q;
	$q = mysql_query(
		'UPDATE `mklounge_queues` SET status="cancelled"
		WHERE id="'. intval($queueId) .'" AND status="launched"'
	);
	if (!mysql_affected_rows())
		return false;

	lounge_strike_no_shows($queueId, $arrived);
	$match = mysql_fetch_array(mysql_query(
		'SELECT id FROM `mklounge_matches` WHERE queue="'. intval($queueId) .'" AND ended_at IS NULL'
	));
	mysql_query(
		'UPDATE `mklounge_matches` SET ended_at=NOW(), cancelled_reason="'. ($roomFailed ? 'room_failed' : 'no_show') .'"
		WHERE queue="'. intval($queueId) .'" AND ended_at IS NULL'
	);
	if ($match && !$roomFailed) {
		lounge_charge_cancellation_locked(intval($match['id']), array_keys($arrived));
		lounge_strike_void_absentees(intval($match['id']), $queue['privgame_key'], array_keys($arrived));
	}
	mysql_query(
		'UPDATE `mklounge_queue_members` SET dropped_at=NOW()
		WHERE queue="'. intval($queueId) .'" AND dropped_at IS NULL'
	);
	return true;
}

// Nothing ticks the lounge between the launch and the first race: reload.php only reaches it
// at the end of one, and by then everybody has left the lounge page. A mogi whose lineup never
// fully turned up would therefore wait for ever, so the endpoint the waiting players poll gets
// to resolve the timeout itself. The condition mirrors lounge_tick's.
function lounge_resolve_join_timeout($privgameKey) {
	$row = mysql_fetch_array(mysql_query(
		'SELECT q.id,
			(q.launched_at < (NOW() - INTERVAL '. intval(lounge_setting('join_timeout_seconds')) .' SECOND)) AS absent,
			(q.launched_at < (NOW() - INTERVAL '. intval(lounge_setting('room_fill_seconds')) .' SECOND)) AS fillable
		FROM `mklounge_queues` q
		LEFT JOIN `mkgamedata` d ON d.game=q.privgame_key
		WHERE q.privgame_key="'. intval($privgameKey) .'" AND q.status="launched"
		AND IFNULL(d.raceCount, 0)=0
		AND q.launched_at >= (NOW() - INTERVAL '. intval(lounge_setting('match_max_minutes')) .' MINUTE)'
	));
	if (!$row)
		return false;
	if ($row['absent'])
		return lounge_handle_join_timeout(intval($row['id']));
	// Not absent yet as far as rule 4da is concerned, so no strike - but the players who did
	// turn up have waited long enough. The room shrinks to them, bots take the empty seats and
	// the mogi starts; whoever is late can still take their own kart over when they arrive.
	if ($row['fillable']) {
		$joined = lounge_match_joined_players($privgameKey);
		return lounge_relax_room($privgameKey, count($joined));
	}
	return false;
}

// Rating model of the production ladder, which runs on Lorenzi's Game Boards under its
// "mk8dx_mmr" scheme. Constants and behaviour are documented, with the numbers this was
// validated against, in .claude/docs/lounge-mmr-and-rules.md.
function lounge_mmr_arity($mode) {
	$size = lounge_mode_team_size($mode);
	return $size ? $size : 1;
}

function lounge_mmr_params($arity) {
	$baselines = array(40, 34, 29, 29, 29, 29);
	$scalings = array(5.6, 5.8, 6.4, 6.4, 6.4, 6.4);
	$index = min(max($arity, 1), count($baselines)) - 1;
	return array($baselines[$index], $scalings[$index]);
}

// Rating change for `rating1` alone. $whoWon is 0 when the first side won, 1 when the
// second did, and 0.5 on a tie.
function lounge_mmr_pair_change($rating1, $rating2, $whoWon, $baseline, $scaling) {
	$loser = ($whoWon > 0.5) ? $rating1 : $rating2;
	$winner = ($whoWon <= 0.5) ? $rating1 : $rating2;
	$gap = max(-9997, $loser - $winner);
	if ($whoWon == 0.5) {
		$amount = 1.5 * $scaling * ($baseline + 1) * pow(pow(pow($gap / 9998, 2), 1 / 3), 2);
		return $amount * (($rating1 < $rating2) ? 1 : -1);
	}
	$amount = 1 + $baseline * pow(1 + $gap / 9998, $scaling);
	return $amount * (($whoWon < 0.5) ? 1 : -1);
}

// $units is a list of array('members' => array(playerId => rating), 'score' => int); in FFA
// every player is their own unit. Each member is compared against every player of every
// opposing unit and averaged over them, then the unit's members are averaged together so
// teammates all move by the same amount.
function lounge_mmr_deltas($units, $arity) {
	list($baseline, $scaling) = lounge_mmr_params($arity);
	$deltas = array();
	foreach ($units as $i => $unit) {
		$memberChanges = array();
		foreach ($unit['members'] as $playerId => $rating) {
			$total = 0;
			$opponents = 0;
			foreach ($units as $j => $other) {
				if ($i === $j)
					continue;
				if ($unit['score'] > $other['score'])
					$whoWon = 0;
				elseif ($unit['score'] < $other['score'])
					$whoWon = 1;
				else
					$whoWon = 0.5;
				foreach ($other['members'] as $otherRating) {
					$total += lounge_mmr_pair_change($rating, $otherRating, $whoWon, $baseline, $scaling);
					$opponents++;
				}
			}
			$memberChanges[$playerId] = $opponents ? ($total / $opponents) : 0;
		}
		$unitDelta = count($memberChanges) ? array_sum($memberChanges) / count($memberChanges) : 0;
		foreach ($unit['members'] as $playerId => $rating)
			$deltas[$playerId] = $unitDelta;
	}
	return $deltas;
}

function lounge_mmr_sql($value) {
	return number_format($value, 6, '.', '');
}

// A member whose kart was driven by a bot is still rated on the result the bot produced -
// the alternative, leaving them unrated, pays better than turning up. The absence itself is
// charged here, on the count of races missed rather than on a share of the mogi: "plus de 4
// courses ratees" is a flat number, so shortening a mogi must not make one missed race weigh
// as heavily as nine do in a full one.
function lounge_absence_penalty($racesPlayed, $racesTotal) {
	if (($racesTotal <= 0) || ($racesPlayed >= $racesTotal))
		return 0;
	if (lounge_absence_is_major($racesPlayed, $racesTotal))
		return -floatval(lounge_setting('absence_penalty_major'));
	return -floatval(lounge_setting('absence_penalty_minor'));
}

function lounge_absence_is_major($racesPlayed, $racesTotal) {
	return ($racesTotal > 0) && (($racesTotal - $racesPlayed) > lounge_setting('absence_major_missed'));
}

// How long the mogi was, according to the players who were there for all of it. Taking it
// from attendance rather than from the setting is what keeps a missed race-end hook from
// charging the whole lineup with an absence none of them had.
function lounge_match_races_total($matchId, $privgameKey) {
	$attendance = mysql_fetch_array(mysql_query(
		'SELECT MAX(races_played) AS n FROM `mklounge_match_players`
		WHERE `match`="'. intval($matchId) .'"'
	));
	return min(intval($attendance['n']), lounge_room_race_limit($privgameKey));
}

function lounge_apply_mmr_locked($matchId) {
	$match = mysql_fetch_array(mysql_query(
		'SELECT mode, privgame_key FROM `mklounge_matches` WHERE id="'. intval($matchId) .'"'
	));
	if (!$match)
		return false;

	$racesTotal = lounge_match_races_total($matchId, $match['privgame_key']);

	$participants = array();
	$res = mysql_query(
		'SELECT mp.player, mp.team, mp.final_score, mp.races_played, p.mmr
		FROM `mklounge_match_players` mp
		LEFT JOIN `mklounge_players` p
			ON p.player=mp.player AND p.season="'. LOUNGE_CURRENT_SEASON .'"
		WHERE mp.`match`="'. intval($matchId) .'" AND mp.mmr_after IS NULL
			AND mp.final_score IS NOT NULL'
	);
	while ($row = mysql_fetch_array($res)) {
		$team = (is_null($row['team']) || intval($row['team']) < 0) ? null : intval($row['team']);
		$participants[] = array(
			'player' => intval($row['player']),
			'team' => $team,
			'score' => intval($row['final_score']),
			'penalty' => lounge_absence_penalty(intval($row['races_played']), $racesTotal),
			'mmr' => is_null($row['mmr']) ? floatval(lounge_setting('default_mmr')) : floatval($row['mmr'])
		);
	}
	if (count($participants) < 2)
		return false;

	$units = array();
	foreach ($participants as $participant) {
		$key = is_null($participant['team']) ? 'p'. $participant['player'] : 't'. $participant['team'];
		if (!isset($units[$key]))
			$units[$key] = array('members' => array(), 'score' => 0);
		$units[$key]['members'][$participant['player']] = $participant['mmr'];
		$units[$key]['score'] += $participant['score'];
	}
	if (count($units) < 2)
		return false;

	$deltas = lounge_mmr_deltas(array_values($units), lounge_mmr_arity($match['mode']));

	// Where each of them stood on the ladder before any of these ratings moved. Taken as one
	// snapshot rather than per player, so a lineup that reshuffles itself still reads as a
	// single before and a single after rather than eight overlapping ladders.
	$placesBefore = lounge_ladder_places();

	foreach ($participants as $participant) {
		$playerId = $participant['player'];
		$before = $participant['mmr'];
		$penalty = $participant['penalty'];
		$after = max(lounge_setting('mmr_min'), $before + $deltas[$playerId] + $penalty);
		mysql_query(
			'UPDATE `mklounge_players` SET placement="'. lounge_mmr_sql($before) .'"
			WHERE player="'. $playerId .'" AND season="'. LOUNGE_CURRENT_SEASON .'" AND placement IS NULL'
		);
		mysql_query(
			'UPDATE `mklounge_match_players`
			SET mmr_before="'. lounge_mmr_sql($before) .'",
				mmr_after="'. lounge_mmr_sql($after) .'",
				mmr_delta="'. lounge_mmr_sql($after - $before) .'",
				mmr_penalty="'. lounge_mmr_sql($penalty) .'"
			WHERE `match`="'. intval($matchId) .'" AND player="'. $playerId .'"'
		);
		mysql_query(
			'UPDATE `mklounge_players`
			SET mmr="'. lounge_mmr_sql($after) .'", peak_mmr=GREATEST(peak_mmr, "'. lounge_mmr_sql($after) .'")'.
				(($deltas[$playerId] > 0) ? ', wins=wins+1' : '') .'
			WHERE player="'. $playerId .'" AND season="'. LOUNGE_CURRENT_SEASON .'"'
		);
	}

	$placesAfter = lounge_ladder_places();
	foreach ($participants as $participant) {
		$playerId = $participant['player'];
		mysql_query(
			'UPDATE `mklounge_match_players`
			SET place_before='. (isset($placesBefore[$playerId]) ? '"'. $placesBefore[$playerId] .'"' : 'NULL') .',
				place_after='. (isset($placesAfter[$playerId]) ? '"'. $placesAfter[$playerId] .'"' : 'NULL') .'
			WHERE `match`="'. intval($matchId) .'" AND player="'. $playerId .'"'
		);
	}
	return true;
}

// Ratings are rewritten as a whole when staff edit one, so a mogi finishing at that moment
// waits for the rewrite instead of rating itself on half of it.
function lounge_lock_ratings() {
	lounge_get_lock('mkpc-lounge-ratings');
}

function lounge_try_lock_ratings() {
	return lounge_try_lock('mkpc-lounge-ratings');
}

// GET_LOCK gives up after its timeout, and going on without the lock is exactly the write
// it exists to prevent: keep waiting, and abort the request if it never comes. Callers take
// it before claiming anything, so an aborted request leaves the work to the next one.
function lounge_get_lock($name) {
	if (!lounge_try_lock($name))
		throw new RuntimeException('lounge: could not acquire '. $name);
}

function lounge_try_lock($name) {
	for ($i = 0; $i < 6; $i++) {
		$row = mysql_fetch_array(mysql_query('SELECT GET_LOCK("'. $name .'", 20) AS got'));
		if ($row && $row['got'])
			return true;
	}
	lounge_log('lock_timeout', array(), array('lock' => $name));
	return false;
}

function lounge_unlock_ratings() {
	mysql_query('SELECT RELEASE_LOCK("mkpc-lounge-ratings")');
}

function lounge_ladder_places_of($ratings, $ranked) {
	$ladder = array();
	foreach ($ranked as $playerId => $_)
		$ladder[$playerId] = $ratings[$playerId];
	uksort($ladder, function($a, $b) use ($ladder) {
		if ($ladder[$a] == $ladder[$b])
			return $a - $b;
		return ($ladder[$a] < $ladder[$b]) ? 1 : -1;
	});
	$places = array();
	$place = 0;
	$previous = null;
	$i = 0;
	foreach ($ladder as $playerId => $rating) {
		$i++;
		if (is_null($previous) || ($rating < $previous)) {
			$place = $i;
			$previous = $rating;
		}
		$places[$playerId] = $place;
	}
	return $places;
}

// Lorenzi's behaviour, which staff rely on: change where a player started or what a mogi
// gave them, and every mogi after it is rated again from there - the other players' moves
// included. The season is replayed in the order it was played, with the formula the mogis
// were rated with, the penalties they were charged and the staff's adjustments.
function lounge_recompute_season() {
	$placements = array();
	$staffPlaced = array();
	$res = mysql_query(
		'SELECT player, placement, placed FROM `mklounge_players`
		WHERE season="'. LOUNGE_CURRENT_SEASON .'" AND placement IS NOT NULL'
	);
	while ($row = mysql_fetch_array($res)) {
		$placements[intval($row['player'])] = floatval($row['placement']);
		if ($row['placed'])
			$staffPlaced[intval($row['player'])] = true;
	}
	$deleted = array();
	$res = mysql_query(
		'SELECT DISTINCT j.id FROM `mkjoueurs` j
		INNER JOIN `mklounge_players` p ON p.player=j.id AND p.season="'. LOUNGE_CURRENT_SEASON .'"
		WHERE j.deleted!=0'
	);
	while ($row = mysql_fetch_array($res))
		$deleted[intval($row['id'])] = true;

	$matches = array();
	$res = mysql_query(
		'SELECT m.id, m.mode, m.mmr_mult, m.cancelled_reason, mp.player, mp.team, mp.final_score, mp.final_position,
			mp.mmr_before, mp.mmr_after, mp.mmr_penalty, mp.mmr_adjust, mp.place_before, mp.place_after
		FROM `mklounge_matches` m
		INNER JOIN `mklounge_match_players` mp ON mp.`match`=m.id
		WHERE m.season="'. LOUNGE_CURRENT_SEASON .'" AND m.ended_at IS NOT NULL
			AND (mp.mmr_after IS NOT NULL OR (m.cancelled_reason IS NULL AND mp.final_score IS NOT NULL))
		ORDER BY m.ended_at, m.id, mp.player'
	);
	while ($row = mysql_fetch_array($res)) {
		$matchId = intval($row['id']);
		if (!isset($matches[$matchId]))
			$matches[$matchId] = array('mode' => $row['mode'], 'mult' => floatval($row['mmr_mult']), 'rated' => is_null($row['cancelled_reason']), 'rows' => array());
		$matches[$matchId]['rows'][] = $row;
	}

	$min = lounge_setting('mmr_min');
	$counters = array();
	$unplaced = array();
	$ratings = array();
	$peaks = array();
	$ranked = array();
	foreach ($staffPlaced as $playerId => $_) {
		$ratings[$playerId] = $placements[$playerId];
		$peaks[$playerId] = $placements[$playerId];
	}
	foreach ($matches as $matchId => $match) {
		$participants = array();
		foreach ($match['rows'] as $row) {
			$playerId = intval($row['player']);
			if (!isset($ratings[$playerId])) {
				// The start is the placement, recorded the first time a player is rated - never
				// the "before" of their first mogi still on record, which a deleted mogi ahead of
				// it has already moved.
				if (!isset($placements[$playerId])) {
					$placements[$playerId] = floatval(lounge_setting('default_mmr'));
					$unplaced[$playerId] = true;
				}
				$ratings[$playerId] = $placements[$playerId];
				$peaks[$playerId] = $ratings[$playerId];
			}
			if ($match['rated'] && !is_null($row['final_score'])) {
				$participants[] = $row;
				if (!isset($counters[$playerId]))
					$counters[$playerId] = array(0, 0, 0);
				$counters[$playerId][0]++;
				$counters[$playerId][2] += intval($row['final_score']);
			}
		}
		$deltas = array();
		if (count($participants) >= 2) {
			$units = array();
			foreach ($participants as $row) {
				$playerId = intval($row['player']);
				$team = (is_null($row['team']) || (intval($row['team']) < 0)) ? null : intval($row['team']);
				$key = is_null($team) ? 'p'. $playerId : 't'. $team;
				if (!isset($units[$key]))
					$units[$key] = array('members' => array(), 'score' => 0);
				$units[$key]['members'][$playerId] = $ratings[$playerId];
				$units[$key]['score'] += intval($row['final_score']);
			}
			if (count($units) >= 2)
				$deltas = lounge_mmr_deltas(array_values($units), lounge_mmr_arity($match['mode']));
			foreach ($participants as $row) {
				if (!isset($deleted[intval($row['player'])]))
					$ranked[intval($row['player'])] = true;
			}
		}
		$placesBefore = $deltas ? lounge_ladder_places_of($ratings, $ranked) : array();
		$updates = array();
		foreach ($match['rows'] as $row) {
			$playerId = intval($row['player']);
			$before = $ratings[$playerId];
			$delta = isset($deltas[$playerId]) ? ($deltas[$playerId] * $match['mult']) : 0;
			$after = round(max($min, $before + $delta + floatval($row['mmr_penalty']) + floatval($row['mmr_adjust'])), 6);
			// a table rates every player on it, including one with no opponent left to beat
			if ($match['rated'] && !is_null($row['final_score']) && is_null($row['mmr_penalty']))
				$row['mmr_penalty'] = 0;
			if ($match['rated'] && !is_null($row['final_score']) && ($delta > 0))
				$counters[$playerId][1]++;
			$ratings[$playerId] = $after;
			$peaks[$playerId] = max($peaks[$playerId], $after);
			$updates[$playerId] = array($row, $before, $after);
		}
		$placesAfter = $deltas ? lounge_ladder_places_of($ratings, $ranked) : array();
		foreach ($updates as $playerId => $update) {
			list($row, $before, $after) = $update;
			$placeBefore = isset($deltas[$playerId], $placesBefore[$playerId]) ? $placesBefore[$playerId] : (isset($deltas[$playerId]) ? null : $row['place_before']);
			$placeAfter = isset($deltas[$playerId], $placesAfter[$playerId]) ? $placesAfter[$playerId] : (isset($deltas[$playerId]) ? null : $row['place_after']);
			if (!is_null($row['mmr_after'])
				&& (lounge_mmr_sql($before) === lounge_mmr_sql($row['mmr_before']))
				&& (lounge_mmr_sql($after) === lounge_mmr_sql($row['mmr_after']))
				&& ($placeBefore == $row['place_before']) && ($placeAfter == $row['place_after']))
				continue;
			mysql_query(
				'UPDATE `mklounge_match_players`
				SET mmr_before="'. lounge_mmr_sql($before) .'", mmr_after="'. lounge_mmr_sql($after) .'",
					mmr_delta="'. lounge_mmr_sql($after - $before) .'", mmr_penalty="'. lounge_mmr_sql($row['mmr_penalty']) .'",
					place_before='. (is_null($placeBefore) ? 'NULL' : intval($placeBefore)) .',
					place_after='. (is_null($placeAfter) ? 'NULL' : intval($placeAfter)) .'
				WHERE `match`="'. intval($matchId) .'" AND player="'. $playerId .'"'
			);
		}
	}
	foreach ($unplaced as $playerId => $_) {
		mysql_query(
			'UPDATE `mklounge_players` SET placement="'. lounge_mmr_sql($placements[$playerId]) .'"
			WHERE player="'. intval($playerId) .'" AND season="'. LOUNGE_CURRENT_SEASON .'"'
		);
	}
	// a player whose every mogi has been deleted is back on their placement, or on the
	// default rating when they were never placed
	$res = mysql_query('SELECT player, placement FROM `mklounge_players` WHERE season="'. LOUNGE_CURRENT_SEASON .'"');
	while ($row = mysql_fetch_array($res)) {
		$playerId = intval($row['player']);
		if (isset($ratings[$playerId]))
			continue;
		$start = is_null($row['placement']) ? floatval(lounge_setting('default_mmr')) : floatval($row['placement']);
		$ratings[$playerId] = $start;
		$peaks[$playerId] = $start;
	}
	foreach ($ratings as $playerId => $rating) {
		mysql_query(
			'UPDATE `mklounge_players`
			SET mmr="'. lounge_mmr_sql($rating) .'", peak_mmr="'. lounge_mmr_sql($peaks[$playerId]) .'"
			WHERE player="'. intval($playerId) .'" AND season="'. LOUNGE_CURRENT_SEASON .'"'
		);
	}
	// a table added or deleted changes how many mogis each player has, not only their rating
	$res = mysql_query('SELECT player, games, wins, total_score FROM `mklounge_players` WHERE season="'. LOUNGE_CURRENT_SEASON .'"');
	$current = array();
	while ($row = mysql_fetch_array($res))
		$current[intval($row['player'])] = array(intval($row['games']), intval($row['wins']), intval($row['total_score']));
	foreach ($current as $playerId => $stored) {
		$counted = isset($counters[$playerId]) ? $counters[$playerId] : array(0, 0, 0);
		if ($counted === $stored)
			continue;
		mysql_query(
			'UPDATE `mklounge_players` SET games="'. $counted[0] .'", wins="'. $counted[1] .'", total_score="'. $counted[2] .'"
			WHERE player="'. intval($playerId) .'" AND season="'. LOUNGE_CURRENT_SEASON .'"'
		);
	}
}

// $adjustments and $placements map player ids to a number, or to null to clear it.
function lounge_edit_ratings($matchId, $adjustments, $placements) {
	lounge_lock_ratings();
	lounge_edit_ratings_locked($matchId, $adjustments, $placements);
	lounge_unlock_ratings();
}

function lounge_edit_ratings_locked($matchId, $adjustments, $placements) {
	foreach ($adjustments as $playerId => $adjust) {
		mysql_query(
			'UPDATE `mklounge_match_players`
			SET mmr_adjust='. (is_null($adjust) ? 'NULL' : '"'. lounge_mmr_sql($adjust) .'"') .'
			WHERE `match`="'. intval($matchId) .'" AND player="'. intval($playerId) .'"'
		);
	}
	foreach ($placements as $playerId => $placement) {
		lounge_upsert_player($playerId, array(), 'player=player');
		mysql_query(
			'UPDATE `mklounge_players`
			SET placement='. (is_null($placement) ? 'NULL' : '"'. lounge_mmr_sql($placement) .'"') .',
				placed='. (is_null($placement) ? '0' : '1') .'
			WHERE player="'. intval($playerId) .'" AND season="'. LOUNGE_CURRENT_SEASON .'"'
		);
	}
	lounge_recompute_season();
}

// The moderation page's placement: the rating a player starts the season from, every mogi
// they have played since rated again from it.
function lounge_set_player_placement($playerId, $placement) {
	lounge_edit_ratings(0, array(), array($playerId => max(lounge_setting('mmr_min'), $placement)));
}

function lounge_player_placement($playerId) {
	$row = mysql_fetch_array(mysql_query(
		'SELECT placement FROM `mklounge_players`
		WHERE player="'. intval($playerId) .'" AND season="'. LOUNGE_CURRENT_SEASON .'"'
	));
	return ($row && !is_null($row['placement'])) ? floatval($row['placement']) : null;
}

function lounge_queue_min_players($queueId) {
	$row = mysql_fetch_array(mysql_query(
		'SELECT t.min_players FROM `mklounge_queues` q
		INNER JOIN `mklounge_tiers` t ON t.id=q.tier
		WHERE q.id="'. intval($queueId) .'"'
	));
	if (!$row || !intval($row['min_players']))
		return lounge_setting('default_min_players');
	return intval($row['min_players']);
}

// Only within lounge_change_lineups().
function lounge_update_queue_status($queueId) {
	$queue = mysql_fetch_array(mysql_query(
		'SELECT status FROM `mklounge_queues` WHERE id="'. intval($queueId) .'"'
	));
	if (!$queue) return;
	$count = lounge_active_member_count($queueId);
	$status = $queue['status'];
	$minPlayers = lounge_queue_min_players($queueId);

	if ($status === 'open' && $count >= $minPlayers) {
		lounge_write(
			'UPDATE `mklounge_queues` SET status="locked", locked_at=NOW()
			WHERE id="'. intval($queueId) .'" AND status="open"'
		);
		lounge_log('queue_locked', array('queue' => $queueId), array('players' => $count));
		lounge_commit_lineup($queueId);
	}
	elseif ($status === 'locked' && $count < $minPlayers) {
		lounge_write(
			'UPDATE `mklounge_queues` SET status="open", locked_at=NULL
			WHERE id="'. intval($queueId) .'" AND status="locked"'
		);
		lounge_log('queue_reopened', array('queue' => $queueId), array('players' => $count));
	}
	elseif ($status === 'locked')
		lounge_commit_lineup($queueId);
	if ($count === 0 && ($status === 'open' || $status === 'locked')) {
		lounge_write(
			'UPDATE `mklounge_queues` SET status="cancelled"
			WHERE id="'. intval($queueId) .'" AND status IN ("open","locked")'
		);
		lounge_log('queue_cancelled', array('queue' => $queueId));
	}
}

// A lineup that has gathered can no longer be dropped, so its members leave every other queue
// they were waiting in. Not a drop of their doing: nothing is charged. The other queues' tier
// channels are told why once lounge_change_lineups() has committed.
function lounge_commit_lineup($queueId) {
	global $loungeReleased;
	$released = array();
	$res = mysql_query(
		'SELECT o.queue, o.player FROM `mklounge_queue_members` m
		INNER JOIN `mklounge_queue_members` o ON o.player=m.player AND o.queue!=m.queue AND o.dropped_at IS NULL
		INNER JOIN `mklounge_queues` q ON q.id=o.queue AND q.status="open"
		WHERE m.queue="'. intval($queueId) .'" AND m.dropped_at IS NULL
		ORDER BY o.queue, o.player'
	);
	while ($row = mysql_fetch_array($res))
		$released[intval($row['queue'])][] = intval($row['player']);
	foreach ($released as $otherId => $playerIds) {
		foreach ($playerIds as $playerId) {
			lounge_write(
				'UPDATE `mklounge_queue_members` SET dropped_at=NOW()
				WHERE queue="'. $otherId .'" AND player="'. $playerId .'" AND dropped_at IS NULL'
			);
			lounge_log('queue_released', array('queue' => $otherId, 'player' => $playerId), array(
				'reason' => 'mogi_gathered', 'for_queue' => intval($queueId)
			));
			$loungeReleased[$otherId][] = $playerId;
		}
	}
	foreach ($released as $otherId => $_)
		lounge_update_queue_status($otherId);
}

// Members who stopped responding, or never answered the "still there?" prompt. Both are about
// the player, not about one of their queues: a sign of life in any of them counts for all, and
// silence takes them out of all of them. Leaving a lineup that has not gathered is no offence:
// only a player silent in one that has costs a strike.
function lounge_silent_players() {
	$res = mysql_query(
		'SELECT m.player, MAX(m.last_heartbeat) AS last_heartbeat,
			(MAX(m.last_heartbeat) < (NOW() - INTERVAL '. intval(lounge_setting('afk_seconds')) .' SECOND)) AS afk,
			(MAX(m.confirmed_at) < (NOW() - INTERVAL '. intval(lounge_setting('confirm_seconds') + lounge_setting('confirm_grace_seconds')) .' SECOND)) AS unconfirmed
		FROM `mklounge_queue_members` m
		INNER JOIN `mklounge_queues` q ON q.id=m.queue AND q.status IN ("open","locked")
		WHERE m.dropped_at IS NULL
		GROUP BY m.player
		HAVING afk OR unconfirmed'
	);
	$players = array();
	while ($row = mysql_fetch_array($res))
		$players[] = $row;
	return $players;
}

function lounge_drop_silent_players() {
	if (!lounge_silent_players())
		return;
	$result = lounge_change_lineups(function() {
		$strikes = array();
		$affected = array();
		foreach (lounge_silent_players() as $silent) {
			$playerId = intval($silent['player']);
			// left the queue rather than misbehaved, so no strike - the spec only removes them
			$reason = $silent['unconfirmed'] ? 'unconfirmed' : 'afk';
			$column = $silent['unconfirmed'] ? 'confirmed_at' : 'last_heartbeat';
			$cutoff = $silent['unconfirmed']
				? lounge_setting('confirm_seconds') + lounge_setting('confirm_grace_seconds')
				: lounge_setting('afk_seconds');
			// polls and answers do not wait for the lock: held from here on, and read again
			$queueIds = array();
			$queueStatuses = array();
			$isBack = false;
			$res = mysql_query(
				'SELECT m.queue, q.status, (m.'. $column .' >= (NOW() - INTERVAL '. intval($cutoff) .' SECOND)) AS fresh
				FROM `mklounge_queue_members` m
				INNER JOIN `mklounge_queues` q ON q.id=m.queue AND q.status IN ("open","locked")
				WHERE m.player="'. $playerId .'" AND m.dropped_at IS NULL
				ORDER BY m.queue FOR UPDATE'
			);
			if ($res === false)
				throw new RuntimeException('lounge: '. mysql_error());
			while ($row = mysql_fetch_array($res)) {
				$queueIds[] = intval($row['queue']);
				$queueStatuses[intval($row['queue'])] = $row['status'];
				if ($row['fresh'])
					$isBack = true;
			}
			if ($isBack || !$queueIds)
				continue;
			foreach ($queueIds as $queueId) {
				$affected[$queueId][] = $playerId;
				lounge_write(
					'UPDATE `mklounge_queue_members` SET dropped_at=NOW()
					WHERE queue="'. $queueId .'" AND player="'. $playerId .'" AND dropped_at IS NULL'
				);
				$data = array('reason' => $reason, 'status' => $queueStatuses[$queueId]);
				if ($reason === 'afk')
					$data['last_heartbeat'] = $silent['last_heartbeat'];
				lounge_log('queue_dropped', array('queue' => $queueId, 'player' => $playerId), $data);
			}
			$gatheredQueueId = array_search('locked', $queueStatuses, true);
			if ($reason === 'afk' && $gatheredQueueId !== false)
				$strikes[$playerId] = $gatheredQueueId;
		}
		foreach ($affected as $queueId => $_)
			lounge_update_queue_status($queueId);
		return array('strikes' => $strikes, 'dropped' => $affected);
	}, false);
	if (!$result)
		return;
	foreach ($result['strikes'] as $playerId => $queueId)
		lounge_add_strike($playerId, 'afk', array('queue' => $queueId));
	lounge_announce_silent_drops($result['dropped']);
}

// The tier channel's list is the one players watch to know who they will play with, so a
// member taken out for silence is announced like one who dropped.
function lounge_announce_silent_drops($dropped) {
	lounge_announce_removals($dropped, '');
}

// A player taken out because another of their queues gathered would otherwise just vanish from
// this one's list, so the reason is spelled out.
function lounge_announce_released($released) {
	lounge_announce_removals($released, ' (joined another mogi)');
}

function lounge_announce_removals($removed, $why) {
	if (!$removed)
		return;
	require_once(__DIR__ .'/discord.php');
	foreach ($removed as $queueId => $playerIds) {
		$names = array();
		$res = mysql_query('SELECT nom FROM `mkjoueurs` WHERE id IN ('. implode(',', array_map('intval', $playerIds)) .') ORDER BY nom');
		while ($row = mysql_fetch_array($res))
			$names[] = $row['nom'];
		$queue = lounge_queue_state($queueId);
		if (!$queue || !$names)
			continue;
		$count = count($queue['members']);
		lounge_discord_announce(
			$queueId,
			implode(', ', $names) .' '. ((count($names) > 1) ? 'have' : 'has') .' been removed from the mogi'. $why .' -- '. $count .' player'. (($count === 1) ? '' : 's')
		);
	}
}

function lounge_tick() {
	if (mt_rand(1, 1000) === 1)
		lounge_prune_events();
	lounge_drop_silent_players();

	$launched = mysql_query(
		'SELECT q.id, q.privgame_key, IFNULL(d.raceCount, 0) AS races,
			(q.launched_at < (NOW() - INTERVAL '. intval(lounge_setting('join_timeout_seconds')) .' SECOND)) AS join_timed_out,
			(q.launched_at < (NOW() - INTERVAL '. intval(lounge_setting('room_fill_seconds')) .' SECOND)) AS room_fillable,
			(q.launched_at < (NOW() - INTERVAL '. intval(lounge_setting('match_max_minutes')) .' MINUTE)) AS match_timed_out,
			EXISTS(SELECT 1 FROM `mariokart` c WHERE c.link=q.privgame_key) AS room_alive
		FROM `mklounge_queues` q
		LEFT JOIN `mkgamedata` d ON d.game=q.privgame_key
		WHERE q.status="launched" AND q.privgame_key IS NOT NULL'
	);
	while ($row = mysql_fetch_array($launched)) {
		$races = intval($row['races']);
		if ($races >= lounge_room_race_limit($row['privgame_key']))
			lounge_finish_match(intval($row['id']));
		elseif (!$races && $row['join_timed_out'] && !$row['match_timed_out'])
			lounge_handle_join_timeout(intval($row['id']));
		elseif (!$races && $row['room_fillable'] && !$row['match_timed_out'])
			lounge_resolve_join_timeout(intval($row['privgame_key']));
		// `mariokart` is a MEMORY table, so the room disappearing - swept by the online
		// cleanup once it goes idle, or emptied by a MySQL restart - is the clearest signal
		// that this mogi is not being played any more.
		elseif ($row['match_timed_out'] || ($races && !$row['room_alive']))
			lounge_abandon_match(intval($row['id']), $row['match_timed_out'] ? 'timed_out' : 'room_gone');
		elseif ($races)
			lounge_maintain_match(intval($row['privgame_key']));
	}

	$lockTimedOut = mysql_query(
		'SELECT id FROM `mklounge_queues`
		WHERE status="locked"
		AND locked_at IS NOT NULL
		AND locked_at < (NOW() - INTERVAL '. intval(lounge_setting('lock_wait_seconds')) .' SECOND)'
	);
	while ($row = mysql_fetch_array($lockTimedOut)) {
		lounge_start_voting(intval($row['id']));
	}

	$readyToLaunch = mysql_query(
		'SELECT q.id FROM `mklounge_queues` q
		INNER JOIN `mklounge_queue_members` m ON m.queue=q.id AND m.dropped_at IS NULL
		WHERE q.status="locked"
		GROUP BY q.id
		HAVING COUNT(*) >= '. intval(lounge_setting('ready_threshold'))
	);
	while ($row = mysql_fetch_array($readyToLaunch)) {
		lounge_start_voting(intval($row['id']));
	}

	require_once(__DIR__ .'/discord.php');
	lounge_discord_tick();

	$voteDeadlines = mysql_query(
		'SELECT id FROM `mklounge_queues`
		WHERE status="voting"
		AND ready_at IS NOT NULL
		AND ready_at < (NOW() - INTERVAL '. intval(lounge_setting('vote_wait_seconds')) .' SECOND)'
	);
	// The official rules never penalise a missed vote, so the deadline just falls back to
	// the majority of the players who did vote rather than cancelling on the whole lineup.
	while ($row = mysql_fetch_array($voteDeadlines)) {
		lounge_close_vote(intval($row['id']));
	}

	$draftDeadlines = mysql_query(
		'SELECT id FROM `mklounge_queues`
		WHERE status="drafting"
		AND draft_turn_at IS NOT NULL
		AND draft_turn_at < (NOW() - INTERVAL '. intval(lounge_setting('draft_pick_seconds')) .' SECOND)'
	);
	while ($row = mysql_fetch_array($draftDeadlines)) {
		lounge_draft_autopick(intval($row['id']));
	}

	// How long the recap stays up depends on how much of it there is to read, and a draft is
	// only on it once its last pick has landed - so both are weighed per queue rather than in
	// the WHERE clause.
	$revealing = mysql_query(
		'SELECT q.id, q.mode,
			UNIX_TIMESTAMP(NOW()) - UNIX_TIMESTAMP(q.draft_turn_at) AS revealed_for,
			(SELECT COUNT(*) FROM `mklounge_queue_members` m
				WHERE m.queue=q.id AND m.dropped_at IS NULL) AS lineup,
			(SELECT COUNT(*) FROM `mklounge_queue_members` m
				WHERE m.queue=q.id AND m.dropped_at IS NULL AND m.team IS NULL) AS unplaced
		FROM `mklounge_queues` q
		WHERE q.status="drafting" AND q.draft_turn_at IS NOT NULL'
	);
	while ($row = mysql_fetch_array($revealing)) {
		$teamCount = lounge_mode_team_count($row['mode'], intval($row['lineup']));
		if ($teamCount && intval($row['unplaced']))
			continue;
		$reveal = $teamCount ? LOUNGE_TEAMS_REVEAL_SECONDS : LOUNGE_FFA_REVEAL_SECONDS;
		if (intval($row['revealed_for']) >= $reveal)
			lounge_launch_match(intval($row['id']));
	}
}
