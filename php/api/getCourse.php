<?php
header('Content-Type: text/plain');
include('../includes/session.php');
if ($id) {
	include('../includes/initdb.php');
	include('../includes/getCourseParams.php');
	include('../includes/onlineUtils.php');
	$cupSQL = ' AND cup="'. $nid .'" AND mode='. $nmode .' AND link='. $nlink;
	$course = getCourse();
	$cas = 0;
	$switchCourse = false;
	$noJoin = isset($_POST['nojoin']);
	// A ranked room is the lineup's: anyone else who has the link can watch, never race - not
	// even from the spectators' queue, which seats its players at the next race.
	if (!$noJoin && $nlink && !empty($linkOptions->rules->lounge)) {
		require_once('../includes/lounge/common.php');
		if (lounge_is_outsider($nlink, $id))
			$noJoin = true;
		else
			lounge_mark_arrived($nlink, $id);
	}
	// A member whose mogi is running only ever takes a seat in its room, even from a tab that was
	// already open: sitting anywhere else would move their kart out of the mogi.
	if (!$noJoin) {
		require_once('../includes/lounge/common.php');
		$liveMatchKey = lounge_player_live_match_key($id);
		if ($liveMatchKey && ($nlink != $liveMatchKey)) {
			echo '{"found":false}';
			mysql_close();
			exit;
		}
	}
	if ($noJoin) $linkOptions->rules->maxPlayers += 1000; // hack to remove max player restriction if spectator mode enabled

	function addLog($msg) {
		global $id, $verboseLogs, $logCtx;
		if ($verboseLogs)
			mysql_query('INSERT INTO `mkmmlogs` SET ctx="'. $logCtx .'", player="'. $id .'", message="'. $msg .'"');
	}
	$targetCourse = 0;
	if ($spectatorId && !$course)
		$spectatorId = 0;
	if ($spectatorId) {
		addLog("spectatorId $spectatorId");
		$currentCourse = getCourse(array(
			'spectator' => 0
		));
		if ($currentCourse !== $course) {
			if ($currentCourse) {
				$targetCourse = $course;
				$course = $currentCourse;
			}
			elseif ($course)
				$switchCourse = true;
			addLog("currentCourse $currentCourse");
			addLog("switchCourse $switchCourse");
		}
	}
	// A private link has exactly one room, so whoever opens it belongs in that one. A player
	// still carrying the course of an earlier race used to skip this and keep the old room:
	// they then waited there alone, counted themselves into a lineup they had never joined,
	// and only got out when something else cleared them.
	if (!$linkOptions->public && (!$course || !$spectatorId)) {
		// private race, force race ID if already existing
		$alreadyCreated = mysql_fetch_array(mysql_query('SELECT id FROM `mariokart` WHERE 1'. $cupSQL .' ORDER BY id LIMIT 1'));
		if ($alreadyCreated && ($course != $alreadyCreated['id'])) {
			$course = $alreadyCreated['id'];
			$switchCourse = true;
		}
	}
	$trackSearch = !$noJoin && !$spectatorId;
	if ($trackSearch) {
		require_once('../includes/onlineTracking.php');
		track_online_search_poll($nid, $nmode, $nlink);
	}
	$newSpectatorId = 0; $newSpectatorState = null;
	// A place is only worth something in the room it was earned in. This goes by the room the kart
	// is in, as a player who comes back to the same one may have lost their seat in the meantime.
	function resetPlaceIfRoomChanges($newCourse) {
		global $id;
		mysql_query('UPDATE `mkplayers` SET place=0 WHERE id='.$id.' AND course!='.$newCourse);
	}
	function switchCourseIfNeeded($newCourse = null) {
		global $switchCourse,$course,$id, $noJoin,$spectatorId,$newSpectatorId;
		if (null === $newCourse) $newCourse = $course;
		if ($noJoin) {
			mysql_query('UPDATE `mkjoueurs` SET course=0 WHERE id='.$id.' AND choice_map=0');
			if ($newCourse)
				$newSpectatorId = joinSpectatorMode($newCourse);
		}
		else {
			addLog("switch course $switchCourse");
			if ($switchCourse)
				mysql_query('UPDATE `mkjoueurs` SET course='.$newCourse.',choice_map=0 WHERE id='.$id);
			// The room is still gathering, so a kart its player already has can only be one left
			// over from an earlier game. Its last heartbeat is long stale, and the other players
			// counted such a player as gone: the room never filled while they were in it.
			resetPlaceIfRoomChanges($newCourse);
			mysql_query('UPDATE `mkplayers` SET course='.$newCourse.',connecte=0 WHERE id='.$id);
			if ($spectatorId)
				mysql_query('UPDATE `mkspectators` SET state="pending" WHERE id='. $spectatorId);
			else
				mysql_query('DELETE FROM `mkspectators` WHERE course='.$newCourse.' AND player='.$id);
		}
		unset($_SESSION['date']);
	}
	function sendCourseNotifs() {
		global $id,$linkOptions;
		if ($linkOptions->public)
			include('../includes/putCourseNotifs.php');
	}
	function update_lastco() {
		global $id;
		mysql_query('UPDATE `mkprofiles` SET last_connect=NULL WHERE id='. $id);
		mysql_query('UPDATE `mkplayers` SET team=-1 WHERE id='. $id);
	}
	function return_success($remainingTtime) {
		global $newSpectatorId, $newSpectatorState, $nlink, $nid, $linkOptions, $trackSearch, $id;
		if ($trackSearch) {
			// a player queued for a race already running waits as a spectator, out of mkjoueurs.course
			$room = mysql_fetch_array(mysql_query($newSpectatorId
				? 'SELECT course FROM `mkspectators` WHERE id='. intval($newSpectatorId)
				: 'SELECT course FROM `mkjoueurs` WHERE id="'. intval($id) .'"'));
			track_online_search_found($room ? $room['course'] : 0, $newSpectatorId);
		}
		echo '{"found":true,"time":'.max($remainingTtime,12);
		// The course history has to be here rather than only in setMap.php: the track
		// selection screen comes first, so a player joining mid-game would otherwise pick
		// before ever being told which courses are used up. The race count comes along for
		// the same reason and one more: a client counts the races it has played itself, so
		// one that arrives after the last one - a reload, a step back in the browser - would
		// start again from zero and be offered a race the game is already over for.
		if ($nlink && !empty($linkOptions->rules->localScore)) {
			require_once('../includes/onlineStateUtils.php');
			$courseState = getCourseState($nlink);
			echo ',"tracks":'. json_encode(getCourseTracks($courseState));
			echo ',"raceCount":'. intval($courseState['raceCount']);
			if (!empty($linkOptions->rules->lounge)) {
				require_once(__DIR__ .'/../includes/lounge/common.php');
				$lockedTracks = lounge_locked_tracks($nid);
				if ($lockedTracks)
					echo ',"lockedTracks":'. json_encode($lockedTracks);
				global $id;
				$room = mysql_fetch_array(mysql_query('SELECT course FROM `mkjoueurs` WHERE id="'. intval($id) .'"'));
				lounge_log('room_joined', array('player' => $id, 'key' => $nlink), array(
					'course' => $room ? intval($room['course']) : 0,
					'race_count' => intval($courseState['raceCount']),
					'spectator' => $newSpectatorId ? intval($newSpectatorId) : null
				));
			}
		}
		if ($newSpectatorId) {
			echo ',"spectator":'.$newSpectatorId;
			if ($newSpectatorState)
				echo ',"spectatorState":"'.$newSpectatorState.'"';
		}
		echo '}';
	}
	function return_failure() {
		global $pendingPlayers, $pendingCourse, $linkOptions, $nlink;
		echo '{"found":false'.($pendingPlayers?(',"pending_players":'.$pendingPlayers.',"pending_course":'.$pendingCourse.',"min_players":'.$linkOptions->rules->minPlayers):'');
		// a mogi voided before its first race leaves its lineup waiting for players who are not coming
		if (!empty($linkOptions->rules->lounge)) {
			require_once(__DIR__ .'/../includes/lounge/common.php');
			if (lounge_match_voided($nlink))
				echo ',"loungeVoided":1';
		}
		echo '}';
	}
	function get_highest_players() {
		global $time, $nmode, $nid, $nlink, $linkOptions;
		if (!$linkOptions->public)
			return 0;
		$getPlayers = mysql_query(
			'SELECT p.course,m.time,COUNT(p.id) AS nb FROM mkplayers p
			INNER JOIN mariokart m ON p.course=m.id
			INNER JOIN mkjoueurs j ON p.id=j.id AND j.banned=0
			WHERE p.connecte>='.floor(($time-35)*1000/67).'
			AND m.cup="'. $nid .'" AND m.mode='. $nmode .' AND m.link='. $nlink .' AND (m.time>='.afk_threshold_time().' OR m.time<'.($time+1000).')
			GROUP BY p.course HAVING(nb<'.(+$linkOptions->rules->maxPlayers).')
			ORDER BY nb DESC LIMIT 1'
		);
		if ($nbPlayers = mysql_fetch_array($getPlayers))
			return intval($nbPlayers['nb']);
		return 0;
	}
	function afk_threshold_time() {
		global $time, $isBattle, $noJoin;
		if ($noJoin)
			$maxDelay = 900;
		else
			$maxDelay = $isBattle ? 300:210;
		return (($time-$maxDelay)*1000);
	}
	function get_remaining_players($course, &$getTime, $shouldBeActive=true) {
		global $id;
		//return mysql_numrows(mysql_query('SELECT * FROM `mkjoueurs` j LEFT JOIN `mkplayers` p ON j.id=p.id WHERE j.course='. $course .' AND j.id!="'.$id.'" AND (p.connecte>='. $lConnect . ($getTime['map']==-1&&$getTime['time']>=($time-5)&&$getTime['time']<($time+1000) ? ' OR p.connecte IS NULL OR p.connecte=0':'') .')'));
		return mysql_numrows(get_remaining_player_query($course,$getTime,$shouldBeActive,$id));
	}
	$pendingCourse = null;
	function store_pending_players($nbPlayers, $newCourse) {
		global $pendingPlayers, $pendingCourse;
		if ($nbPlayers) {
			$pendingPlayers = $nbPlayers;
			$pendingCourse = $newCourse;
		}
	}
	// A lounge room pins minPlayers to the exact lineup, so one member who never opens the link
	// leaves the rest waiting for ever. The lounge has a join timeout for exactly that, but
	// nothing ticks it before the first race, and by then everyone has left the lounge page - so
	// it gets its chance here, where the waiting is. The caller has been marked as arrived by
	// then, so they are not taken for a no-show even when no room would seat them.
	function resolve_lounge_join_timeout() {
		global $nlink, $linkOptions;
		if (empty($linkOptions->rules->lounge))
			return;
		require_once(__DIR__ .'/../includes/lounge/common.php');
		lounge_resolve_join_timeout($nlink);
	}
	function check_for_active_games($course=0) {
		global $id, $spectatorId, $time, $cupSQL, $noJoin, $newSpectatorId, $newSpectatorState, $linkOptions;
		if ($spectatorId) return false;
		$limConnect = floor(($time-5)*1000/67);
		$getActiveCourses = mysql_query('SELECT
			mariokart.id,
			MAX(p.connecte) AS lastConnect,
			COUNT(DISTINCT p.id)+COUNT(DISTINCT s2.id) AS nbAttendees
			FROM `mariokart`
			INNER JOIN `mkplayers` p ON p.course=mariokart.id
			INNER JOIN `mkjoueurs` j ON p.id=j.id AND j.banned=0
			LEFT JOIN `mkspectators` s ON s.course=mariokart.id AND s.state="queuing" AND s.player!='.$id.'
			LEFT JOIN `mkplayers` p2 ON s.course=p2.course AND s.player=p2.id
			LEFT JOIN `mkspectators` s2 ON s.id=s2.id AND p2.id IS NULL
			WHERE map!=-1 AND (CASE WHEN time>'.($time+1000).' THEN time ELSE time*1000 END)>='. afk_threshold_time()
			. ($course ? " AND mariokart.id=$course" : '')
			. $cupSQL .
			' GROUP BY mariokart.id
			HAVING(lastConnect>='. $limConnect .' AND nbAttendees<'. intval($linkOptions->rules->maxPlayers) .')
			ORDER BY nbAttendees DESC, lastConnect DESC LIMIT 1'
		);
		if ($activeCourse = mysql_fetch_array($getActiveCourses)) {
			mysql_query('UPDATE `mkjoueurs` SET course=0 WHERE id='. $id);
			$newSpectatorState = $noJoin ? 'joined' : 'queuing';
			$newSpectatorId = joinSpectatorMode($activeCourse['id'], $newSpectatorState);
			return_success(0);
			return true;
		}
		return false;
	}
	// A private link's room is its oldest one. Two requests can still each make a room for it in
	// the same instant - one creating a room while the other converts the room it was sitting
	// in - and refusing every room but the oldest is what lets everyone converge on that one,
	// where refusing any room while another exists left each blocking the other for good.
	function check_private_race_condition($course = null) {
		global $linkOptions, $nlink, $cupSQL;
		if (!$linkOptions->public) {
			$alreadyCreated = mysql_fetch_array(mysql_query('SELECT id FROM `mariokart` WHERE '. ($course ? "id<$course" : '1') . $cupSQL));
			if ($alreadyCreated)
				return false;
			if ($nlink && (!$course || !mysql_fetch_array(mysql_query('SELECT id FROM `mariokart` WHERE id='. $course . $cupSQL)))) {
				require_once('../includes/apc.php');
				if (!apcu_add("course.insert.$nlink", 1, 1))
					return false;
			}
		}
		return true;
	}
	while (true) {
		addLog("course=$course");
		if (!$course) {
			$cas = 1; // if we don't find one free, we will need to create a new race (INSERT INTO mariokart)
			addLog("new course");
		}
		elseif (!mysql_numrows(mysql_query('SELECT * FROM `mkjoueurs` WHERE course='. $course .' AND id!='.$id))) {
			addLog("no more players");
			$cas = 2; // No more players on the current race. cas=2 : if we don't find one free, we can keep this race
		}
		elseif (($getTime=mysql_fetch_array(mysql_query('SELECT time,map,cup,mode,link FROM `mariokart` WHERE id='. $course))) &&
			!get_remaining_players($course, $getTime)) {
			addLog("all afk");
		    // Every player of this race are AFK, will kick them
			mysql_query('UPDATE `mariokart` SET map=-1,time='.$time.' WHERE id='. $course);
			mysql_query('UPDATE `mkjoueurs` SET course=0,choice_map=0 WHERE course='. $course);
			mysql_query('DELETE FROM `mkplayers` WHERE course='. $course);
			mysql_query('DELETE FROM `mkchat` WHERE course='. $course);
			mysql_query('DELETE FROM `items` WHERE course='.$course);
			$cas = 2;
		}
		elseif ($getTime && $getTime['map']==-1 && $getTime['cup']==$nid && $getTime['mode']==$nmode && $getTime['link']==$nlink && $getTime['time']>=($time+10)) {
			// Current race will start now
			// Check that the number of player is correct for this party
			addLog("course pending for start");
			if ($switchCourse && (get_remaining_players($course, $getTime, false) >= $linkOptions->rules->maxPlayers)) {
				addLog("too many players");
				$cas = 1; // Too many player, we need another game
			}
			else {
				addLog("enough players");
				$nbPlayers = get_remaining_players($course, $getTime);
				$nbPlayersIncludingMe = $nbPlayers + ($noJoin ? 0:1);
				if ($nbPlayersIncludingMe < $linkOptions->rules->minPlayers) {
					addLog("not enough players");
					$cas = 2; // Not enough players, waiting...
					store_pending_players($nbPlayersIncludingMe, $course);
				}
				else {
					addLog("ready to start");
					// Ok, display remaning time to choose the map
					$tempsRestant = ($getTime['time']-$time);
					if ($tempsRestant > 35) {
						mysql_query('UPDATE `mariokart` SET time='. ($time+35) .' WHERE id='. $course);
						$tempsRestant = 35;
					}
					update_lastco();
					switchCourseIfNeeded();
					return_success($tempsRestant);
					mysql_close();
					exit;
				}
			}
		}
		elseif (!mysql_numrows(mysql_query('SELECT * FROM `mkplayers` WHERE course='. $course .' AND id!="'.$id.'" AND connecte>='. $lConnect))) {
			addLog("dead code");
			// Dead code (I hope)
			//mysql_query('INSERT INTO `mklogs` VALUES(NULL,NULL,1,"Error 404")');
			if (isset($_SESSION['date'])) {
				$ecart = $time-$_SESSION['date'];
				if ($ecart < 40) {
					if ($ecart >= 25) {
						if (check_private_race_condition($course)) {
							mysql_query('UPDATE `mariokart` SET time='. ($time+35) .', map=-1,cup='. $nid .',mode='. $nmode .',link='. $nlink .' WHERE id='. $course);
							mysql_query('UPDATE `mkjoueurs` SET choice_map=0 WHERE course='.$course);
							mysql_query('UPDATE `mkjoueurs` SET course=0 WHERE course='.$course.' AND id!="'.$id.'"');
							mysql_query('DELETE FROM `mkplayers` WHERE course='. $course);
							mysql_query('DELETE FROM `mkchat` WHERE course='. $course);
							switchCourseIfNeeded();
							$cas = 2;
						}
					}
				}
				else
					$_SESSION['date'] = $time;
			}
			else
				$_SESSION['date'] = $time;
		}
		elseif ($getTime && ($getTime['map'] >= 0) && $switchCourse) {
			addLog("course leave in the middle");
			if (check_for_active_games($course)) {
				mysql_close();
				exit;
			}
		}
		if ($cas && $targetCourse) {
			$course = $targetCourse;
			$targetCourse = 0;
			$switchCourse = true;
			$cas = 0;
			$pendingPlayers = null;
			$pendingCourse = null;
		}
		else
			break;
	}
	if (!empty($getTime))
		addLog('getTime:'.$getTime['time'].','.$getTime['map'].','.$getTime['cup'].','.$getTime['mode'].','.$getTime['link']);
	else
		addLog('getTime is empty');
	addLog("cas=$cas");
	if ($cas) {
		$getCourses = mysql_query('SELECT mariokart.id,COUNT(j.id) AS nb,mariokart.time FROM `mariokart` INNER JOIN `mkjoueurs` j ON j.course=mariokart.id WHERE map=-1 AND time>='. ($time+10) .' AND mariokart.id!='. $course . $cupSQL .' GROUP BY mariokart.id ORDER BY nb DESC');
		$search = true;
		$maxPlayers = get_highest_players();
		// Search for available race (try to do not create a new race if not needed...)
		while ($courses = mysql_fetch_array($getCourses)) {
			$nbPlayers = $courses['nb'];
			if (($nbPlayers >= $maxPlayers) && ($nbPlayers < $linkOptions->rules->maxPlayers)) {
				$nbPlayersIncludingMe = $nbPlayers + ($noJoin ? 0:1);
				if ($nbPlayersIncludingMe >= $linkOptions->rules->minPlayers) {
					// This race will start, use it!
					if (!$noJoin) {
						resetPlaceIfRoomChanges($courses['id']);
						mysql_query('UPDATE `mkjoueurs` j LEFT JOIN `mkplayers` p ON j.id=p.id SET j.course='.$courses['id'].',p.course='.$courses['id'].',p.connecte=0,j.choice_map=0 WHERE j.id="'. $id .'"');
					}
					$search = false;
					$tempsRestant = ($courses['time']-$time);
					if ($tempsRestant > 35) {
						mysql_query('UPDATE `mariokart` SET time='. ($time+35) .' WHERE id='. $courses['id']);
						$tempsRestant = 35;
					}
					update_lastco();
					switchCourseIfNeeded($courses['id']);
					return_success($tempsRestant);
					break;
				}
				else
					store_pending_players($nbPlayersIncludingMe, $courses['id']);
			}
		}
		if ($search) {
			if (check_for_active_games()) {
				addLog("Cancel search for active games");
				$search = false;
			}
		}
		if ($search) {
			switch ($cas) {
			case 1 :
				$pID = 0;
				$getCourses = mysql_query('SELECT mariokart.id FROM `mariokart` LEFT JOIN `mkjoueurs` j ON j.course=mariokart.id WHERE map=-1 AND j.id IS NULL' . $cupSQL);
				if ($courses = mysql_fetch_array($getCourses))
					$pID = $courses['id'];
				else {
					if (!check_private_race_condition())
						break;
					mysql_query('INSERT INTO `mariokart` VALUES (null, -1, '. ($time+35) .','. $nid .','. $nmode .','. $nlink .')');
					$pID = mysql_insert_id();
					addLog("course created $pID");
				}
				if (!$noJoin) {
					resetPlaceIfRoomChanges($pID);
					mysql_query('UPDATE `mkjoueurs` j LEFT JOIN `mkplayers` p ON j.id=p.id SET j.course='.$pID.',p.course='.$pID.',p.connecte=0,j.choice_map=0 WHERE j.id="'. $id .'"');
					sendCourseNotifs();
				}
				break;
			case 2 :
				if (!check_private_race_condition($course))
					break;
				mysql_query('UPDATE `mariokart` SET time='. ($time+35) .', map=-1,cup='. $nid .',mode='. $nmode .',link='. $nlink .' WHERE id='. $course);
				addLog("course updated $course");
				switchCourseIfNeeded();
			}
			resolve_lounge_join_timeout();
			return_failure();
		}
	}
	else
		return_failure();
	mysql_close();
}
