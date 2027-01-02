<?php
include('../includes/session.php');
// Nothing below writes the session, and this is polled throughout a race: holding its lock would
// make every update wait on whatever else the same browser is requesting.
session_write_close();
if ($id) {
	$payload = json_decode(file_get_contents('php://input'),true);
	if ($payload) {
		$isBattle = isset($payload['battle']);
		if (!isset($payload['v'])) $payload['v'] = 0;
		switch ($payload['v']) {
		default:
			$paramsMapping = array(
				'keys' => array(
					'player' => 'p',
					'items' => 'i'
				),
				'player' => $isBattle
					? array("x","y","z","speed","speedinc","heightinc","rotation","rotincdir","rotinc","drift","driftinc","driftcpt","size","tourne","tombe","arme","stash","ballons","reserve","champi","etoile","megachampi")
					: array("x","y","z","speed","speedinc","heightinc","rotation","rotincdir","rotinc","drift","driftinc","driftcpt","size","tourne","tombe","arme","stash","tours","demitours","champi","etoile","megachampi","billball","place")
			);
		}
		$playerMapping = $paramsMapping['player'];
		$cpuMapping = $paramsMapping['player'];
		$cpuMapping[] = 'aipoint';
		$extraParamsMapping = array("finaltime");

		include('../includes/initdb.php');
		include('../includes/onlineUtils.php');
		include('../includes/onlineSyncUtils.php');
		$spectatorId = isset($payload['spectator']) ? intval($payload['spectator']) : 0;
		$course = getCourse(array(
			'spectator' => $spectatorId,
		));
		$syncSeq = isset($payload['seq']) ? intval($payload['seq']) : 0;
		$lastconnect = isset($payload['lastcon']) ? intval($payload['lastcon']):0;
		if ($course) {
			$fLaps = (isset($payload['laps'])&&is_numeric($payload['laps'])) ? ($payload['laps']+1):4;
			$playerPayloads = array();
			if (isset($payload['player'])) {
				$playerPayloads[$id] = array(
					'param' => $payload['player'],
					'mapping' => $playerMapping,
					'value' => array()
				);
			}
			if (isset($payload['cpu'])) {
				foreach ($payload['cpu'] as $cpuId => $cpuPayload) {
					$cpuId = intval($cpuId);
					$playerPayloads[$cpuId] = array(
						'param' => $cpuPayload,
						'mapping' => $cpuMapping,
						'value' => array()
					);
				}
			}
			foreach ($playerPayloads as &$playerPayload) {
				$payloadData = array();
				$payloadParam = $playerPayload['param'];
				$payloadMapping = $playerPayload['mapping'];
				foreach ($payloadMapping as $key)
					$payloadData[$key] = null;
				foreach ($payloadMapping as $i => $key)
					$payloadData[$key] = isset($payloadParam[$i]) ? $payloadParam[$i]:null;
				if (!$isBattle)
					if ($payloadData['tours'] > $fLaps) $payloadData['tours'] = $fLaps;
				if ($payloadData['driftcpt'] > 255) $payloadData['driftcpt'] = 255;
				$playerPayload['data'] = $payloadData;
			}
			unset($playerPayload);
			$mkState = mysql_fetch_array(mysql_query('SELECT time,map,cup FROM `mariokart` WHERE id='. $course));
			if (!$mkState) {
				$mkState = array(
					'map' => 0,
					'cup' => 0,
					'time' => $time
				);
			}
			$finished = ($mkState['map']==-1);
			$timeMs = microtime(true);
			$time = floor($timeMs);
			function timeInFrames($timeMs=null) {
				if (null === $timeMs) $timeMs = microtime(true);
				return round($timeMs*1000/67);
			}
			$lConnect = timeInFrames($timeMs);
			$limIdle = timeInFrames($timeMs-15);
			$limConnect = timeInFrames($timeMs-35);
			$newItems = array();
			if (!$finished) {
				if (isset($payload['item'])) {
					foreach ($payload['item'] as $item) {
						$holder = isset($item['holder']) ? intval($item['holder']):0;
						if (isset($item['id'])) {
							updateOnlineItem($item['id'], $item['data'], $holder, $syncSeq);
						}
						elseif (isset($item['key'])) {
							$newItems[] = createOnlineItem($course, $item, $holder, $syncSeq);
						}
						else {
							mysql_query('INSERT INTO items SET course="'. $course .'",type="'. intval($item['type']) .'",holder="'. $holder .'",updated_at="'. timeInFrames() .'",updated_by="'.$id.'",data=UNHEX('. $dbh->quote($item['data']) .')');
							$newItems[] = mysql_insert_id();
						}
					}
				}
				$winning = false;
				foreach ($playerPayloads as $playerId=>&$playerPayload) {
					$payloadData = $playerPayload['data'];
					$sql = 'UPDATE `mkplayers` SET ';
					$pWon = mysql_numrows(mysql_query('SELECT * FROM `mkplayers` WHERE id='.$playerId.' AND '. ($isBattle ? 'ballons=0':'tours>='.$fLaps)));
					$pWinning = !$pWon && ($isBattle ? ($payloadData['ballons']==0) : ($payloadData['tours']==$fLaps));
					if ($pWon || $pWinning)
						unset($payloadData['place']);
					if ($pWinning) {
						if ($playerId == $id)
							$winning = $pWinning;
						// Two updates of the same player can get here together: the kart isn't counted in its
						// own place, and only the first one to be written sets it. These assignments come
						// before the ones of `tours` and `ballons`, which they read the previous value of.
						$getPlace = mysql_fetch_array(mysql_query('SELECT COUNT(*) AS place FROM `mkplayers` WHERE course='.$course.' AND id!='.$playerId.' AND '. ($isBattle ? 'ballons!=0':'tours>='.$fLaps)));
						$alreadyWon = $isBattle ? 'ballons=0' : 'tours>='.$fLaps;
						$sql .= 'place=IF('.$alreadyWon.',place,'.($getPlace['place']+1).'),';
						$sql .= 'finalts=IF('.$alreadyWon.',finalts,'.$time.'),';
					}
					foreach ($payloadData as $key => $value) {
						if (null !== $value)
							$sql .= $key .'='.$dbh->quote($value) .',';
					}
					if (isset($payload['extra'][$playerId])) {
						foreach ($payload['extra'][$playerId] as $key => $value) {
							if (in_array($key,$extraParamsMapping))
								$sql .= $key .'='.$dbh->quote($value) .',';
						}
					}
					if ($syncSeq)
						$sql .= 'sync_seq='.$syncSeq.',';
					$sql .= 'connecte='.$lConnect.' WHERE id="'. $playerId .'"'. (($playerId != $id) ? " AND controller=$id" : ((!$isBattle&&!$mkState['cup']) ? (' AND tours>='.($payloadData['tours']-1)) : '')) . ($syncSeq ? ' AND '. isNewerSync($syncSeq) : '');
					mysql_query($sql);
				}
				unset($playerPayload);
				if (!rand(0,99)) {
					// Run a GC some times to remove old deleted items. Those with a key are kept longer:
					// their creation may still be sent again, by a player who gets no answers
					mysql_query('DELETE FROM items WHERE course="'. $course .'" AND data="" AND updated_at<IF(client_key IS NULL,"'.$limIdle.'","'.timeInFrames($timeMs-120).'")');
				}
				if ($spectatorId)
					mysql_query('UPDATE `mkspectators` SET refresh_date=NOW() WHERE id='. $spectatorId);
				if ($winning && !$isBattle && ($mkState['time'] > $time)) {
					$mkState['time'] = $time;
					mysql_query('UPDATE `mariokart` SET time='.$time.' WHERE id='.$course.' AND time>'.$time);
				}
			}
			$players = mysql_query('SELECT * FROM `mkplayers` WHERE course='.$course.' ORDER BY id');
			echo '[[';
			$courseOptions = mysql_fetch_array(mysql_query('SELECT g.id,g.rules FROM `mkgameoptions` g INNER JOIN `mariokart` m ON m.link=g.id WHERE m.id="'. $course .'"'));
			$courseRules = new stdClass();
			if ($courseOptions)
				$courseRules = json_decode($courseOptions['rules']);
			require_once('../includes/onlineConsts.php');
			$isTeam = !empty($courseRules->team);
			$isTt = !empty($courseRules->timeTrial);
			$nbTeams = isset($courseRules->nbTeams) ? $courseRules->nbTeams : DEFAULT_TEAM_COUNT;
			if ($nbTeams > 2)
				$nbTeams = min($nbTeams, mysql_numrows($players));
			$racing = 0;
			$racingHumans = 0;
			$racingPerTeam = array_fill(0,$nbTeams,0);
			$virgule = false;
			while ($player=mysql_fetch_array($players)) {
				if ($player['team'] == -1)
					$isTeam = false;
				if ($player['connecte'] && ($player['connecte'] < $limIdle) && $player['controller'] && ($player['controller'] != $id) && !rand(0,10)) {
					$q = mysql_query('UPDATE mkplayers SET controller='.$id.',connecte='.$lastconnect.' WHERE id='.$player['id'].' AND controller='.$player['controller']);
					if (mysql_affected_rows()) {
						$player['controller'] = $id;
						$player['connecte'] = $lastconnect;
					}
				}
				$isControlledByMe = isset($playerPayloads[$player['id']]) && (($player['id'] == $id) || ($player['controller'] == $id));
				if (!$isControlledByMe && ($player['connecte'] >= $lastconnect)) {
					$variablePayload = null;
					if ($player['controller']) {
						$payloadMapping = $cpuMapping;
						if (($player['controller'] == $id) || isset($playerPayloads[$player['id']]))
							$variablePayload['controller'] = $player['controller'];
					}
					else
						$payloadMapping = $playerMapping;
					echo ($virgule ? ',':'').'[['.$player['id'].','.$player['connecte'].'],['.$player[$payloadMapping[0]];
					$nbPosts = count($payloadMapping);
					for ($i=1;$i<$nbPosts;$i++) {
						echo ',';
						$val = $player[$payloadMapping[$i]];
						switch ($payloadMapping[$i]) {
						case 'arme':
						case 'stash':
							echo '"'.$val.'"';
							break;
						default:
							echo $val;
						}
					}
					echo ']';
					if ($variablePayload) {
						echo ',';
						echo json_encode($variablePayload);
					}
					echo ']';
					$virgule = true;
				}
				if ($isBattle ? (($player['ballons'] > 0) && ($player['connecte'] > $limConnect)) : ($player['tours'] < $fLaps)) {
					if ($isTeam && $isBattle)
						$racingPerTeam[$player['team']]++;
					$racing++;
					if (!$player['controller'])
						$racingHumans++;
				}
				elseif ($isTt && ($player['finalts'] >= ($time-2)))
					$racing++;
			}
			if ($isTeam && $isBattle) {
				$racing = 0;
				foreach ($racingPerTeam as $iRacing)
					$racing += ($iRacing>0);
			}
			echo '],[';
			echo json_encode($newItems);
			echo ',';
			$getUpdatedItems = mysql_query('SELECT id,type,holder,HEX(data) AS data,updated_at,IF(created_by="'. $id .'",client_key,NULL) AS client_key FROM items WHERE course="'. $course .'" AND updated_at>="'. $lastconnect .'" AND updated_by!="'. $id .'" ORDER BY id');
			$updatedItems = array();
			while ($updatedItem = mysql_fetch_array($getUpdatedItems)) {
				$updatedItemData = array(
					$updatedItem['id'],
					$updatedItem['type'],
					$updatedItem['holder'],
					$updatedItem['updated_at'],
					$updatedItem['data']
				);
				if ($updatedItem['client_key'])
					$updatedItemData[] = +$updatedItem['client_key'];
				$updatedItems[] = $updatedItemData;
			}
			echo json_encode($updatedItems);
			echo '],'.$lConnect;
			$finishing = false;
			if (($racing < 2) || !$racingHumans || (!$isBattle&&($mkState['time'] <= ($time-35)))) {
				$finishing = !$finished;
				if ($finishing) {
					$finishTime = $time+35;
					mysql_query('UPDATE `mkspectators` s INNER JOIN `mkjoueurs` j ON s.player=j.id AND j.course=0 SET j.course='. $course .' WHERE s.course='. $course .' AND s.state="queuing" AND s.refresh_date >= NOW()-INTERVAL 5 SECOND');
					mysql_query('UPDATE `mkspectators` SET state="pending" WHERE course='. $course .' AND state="joined"');
					// Several updates can see the end of the race at once: one of them closes it, the
					// others get the results with their next update.
					$q = mysql_query('UPDATE `mariokart` SET map=-1,time='.$finishTime.' WHERE id='. $course .' AND map!=-1');
					$finishing = (mysql_affected_rows() > 0);
					$finished = $finishing;
					if ($finishing)
						$mkState['time'] = $finishTime;
				}
			}
			if ($finished) {
				$nbScores = mysql_numrows($players);
				$isFriendly = !empty($courseRules->friendly);
				$isLocal = $isFriendly && !empty($courseRules->localScore);
				if ($finishing) {
					$nbPlaces = $nbScores;
					if ($isBattle) {
						$players = mysql_query('SELECT id FROM `mkplayers` WHERE course='.$course.' ORDER BY (connecte AND connecte<='.$limConnect .') DESC,(CASE WHEN ballons>0 THEN ballons+reserve ELSE -place END),connecte');
						while ($player = mysql_fetch_array($players)) {
							mysql_query('UPDATE `mkplayers` SET place='.$nbPlaces.' WHERE id='. $player['id']);
							$nbPlaces--;
						}
					}
					else {
						$players = mysql_query('SELECT id FROM `mkplayers` WHERE course='.$course.($isTt ? '':" AND tours<$fLaps").' ORDER BY '.($isTt ? '(finaltime>0),finaltime DESC,':'').'tours,demitours,place DESC,connecte');
						while ($player = mysql_fetch_array($players)) {
							mysql_query('UPDATE `mkplayers` SET place='.$nbPlaces.' WHERE id='. $player['id']);
							$nbPlaces--;
						}
					}
					mysql_query('UPDATE `mkplayers` SET connecte=0 WHERE course='. $course);
					mysql_query('UPDATE `mkjoueurs` SET choice_map=0 WHERE course='. $course);
					mysql_query('DELETE FROM `items` WHERE course='.$course.' AND (data!="" OR updated_at<"'.$lConnect.'")');
					if ($isLocal) {
						require_once('../includes/onlineStateUtils.php');
						// which race of this game just ended, for the rows logged below
						$raceNumber = intval(getCourseState($courseOptions['id'])['aRaceCount']) + 1;
					}
				}
				if ($spectatorId)
					mysql_query('UPDATE `mkspectators` SET state="joined" WHERE id="'. $spectatorId .'" AND state="pending"');
				function getRankRatio($i,$nbScores) {
					// a lone scorer is both first and last: count them as first
					return ($nbScores > 1) ? ($nbScores-$i-1)/($nbScores-1) : 1;
				}
				function getScoreInc($i,$score,$nbScores,$total) {
					if (!$total)
						return 0;
					$coeff = getRankRatio($i,$nbScores)-($score/$total);
					$coeff *= pow(2,$coeff);
					return $coeff*(($coeff<0)?$score:max(20000-$score,5000))/80;
				}
				$players = mysql_query('SELECT p.id,j.nom,p.aPts,p.team,p.controller AS cpu,p.finaltime FROM `mkplayers` p LEFT JOIN `mkjoueurs` j ON p.id=j.id WHERE p.course='.$course.' ORDER BY p.place');
				$playersData = array();
				$allPlayersData = array();
				while ($player=mysql_fetch_array($players)) {
					$allPlayersData[] = $player;
					if (!$player['cpu'] || $isLocal)
						$playersData[] = $player;
				}
				$nbScores = count($playersData);
				if (!$isFriendly) {
					$total = 0;
					if ($isTeam) {
						$totalPerTeam = array_fill(0,$nbTeams,0);
						$xpPerTeam = array_fill(0,$nbTeams,1);
						$nbScoresPerTeam = array_fill(0,$nbTeams,0);
						foreach ($playersData as $player) {
							$team = $player['team'];
							$totalPerTeam[$team] += $player['aPts'];
							$xpPerTeam[$team] *= $player['aPts'];
							$nbScoresPerTeam[$team]++;
							$total += $player['aPts'];
						}
						$ptsPerTeam = array_fill(0,$nbTeams,0);
						if (min($nbScoresPerTeam)) {
							$avgPerTeam = array();
							foreach ($xpPerTeam as $i=>$xp)
								$avgPerTeam[$i] = pow($xp,1/$nbScoresPerTeam[$i]);
							foreach ($playersData as $i=>$player) {
								$team = $player['team'];
								$ptsPerTeam[$team] += getScoreInc($i,$avgPerTeam[$team],$nbScores,$total);
							}
						}
						else
							$avgPerTeam = array_fill(0,$nbTeams,0);
						$ptsProrata = array();
						$ptsProrataTotal = array_fill(0,$nbTeams,0);
						$totalAvgTeams = array_sum($avgPerTeam);
						foreach ($playersData as $i=>$player) {
							$team = $player['team'];
							$ranking = ($ptsPerTeam[$team] > 0) ? 0:1;
							$totalOtherTeams = $totalAvgTeams - $avgPerTeam[$team];
							$iProrata = getScoreInc($ranking,$player['aPts'],$nbTeams,$player['aPts']+$totalOtherTeams);
							if ($ranking)
								$iProrata = min($iProrata,-1);
							else
								$iProrata = max($iProrata,1);
							$ptsProrata[$i] = $iProrata;
							$ptsProrataTotal[$team] += $iProrata;
						}
					}
					else {
						$total = 0;
						foreach ($playersData as $player)
							$total += $player['aPts'];
					}
				}
				echo ',[';
				$pts_ = 'pts_'.($isBattle ? 'battle':'vs');
				$i = 0;
				$cpuIds = array();
				foreach ($allPlayersData as $player) {
					// A bot standing in for an absent player keeps their name, and leaves the
					// numbered CPU slots to the bots that really are nobody.
					if ($player['cpu'] && is_null($player['nom']))
						$cpuIds[] = intval($player['id']);
				}
				sort($cpuIds);
				$cpuRankById = array_flip($cpuIds);
				include('../includes/onlineRulesUtils.php');
				foreach ($allPlayersData as $v=>$player) {
					if (isset($cpuRankById[$player['id']]))
						$playerName = getCpuName($cpuRankById[$player['id']], $courseRules);
					else
						$playerName = $player['nom'];
					if (!$player['cpu'] || $isLocal) {
						$score = $player['aPts'];
						if ($isFriendly) {
							if ($isLocal) {
								if (empty($courseRules->ptDistrib->value)) {
									$maxPts = round($nbScores*1.25);
									$xPts = getRankRatio($i,$nbScores);
									$inc = round($maxPts*(exp($xPts)-1)/(M_E-1));
									if ($nbScores == 12) {
										// hardcoded scores to fit wii point system
										$incs = array(15,12,10,8,7,6,5,4,3,2,1,0);
										$inc = $incs[$i];
									}
								}
								else {
									if (isset($courseRules->ptDistrib->value[$i]))
										$inc = $courseRules->ptDistrib->value[$i];
									else
										$inc = 0;
								}
							}
							else
								$inc = 0;
						}
						elseif ($isTeam) {
							$team = $player['team'];
							$inc = $ptsPerTeam[$team]*$ptsProrata[$i]/$ptsProrataTotal[$team];
						}
						else
							$inc = getScoreInc($i,$score,$nbScores,$total);
						$inc = round($inc);
						$i++;
					}
					else
						$inc = 0;
					echo ($v ? ',':'') .'['.$player['id'].','.json_encode($playerName).','.$player['aPts'].','.$inc.','.$player['team'].','.$player['finaltime'].']';
					$nPts = $player['aPts']+$inc;
					if ($finishing) {
						// A kart with an account behind it raced for that member even when a bot
						// drove it: a custom game keeps scoring it, and the lounge substitutes
						// one for an absent player without taking the points away from them.
						$isMemberRace = !$player['cpu'] || ($isLocal && !is_null($player['nom']));
						$shouldLog = $isFriendly && $isMemberRace;
						if (($nPts != $player['aPts']) || $isLocal) {
							if ($isLocal)
								mysql_query('INSERT INTO `mkgamerank` SET game='. $courseOptions['id'] .',player='. $player['id'] .',pts='.$nPts.' ON DUPLICATE KEY UPDATE pts=VALUES(pts)');
							elseif (!$player['cpu']) {
								$q = mysql_query('UPDATE `mkjoueurs` SET '.$pts_.'='.$nPts.' WHERE id='.$player['id'].' AND '.$pts_.'='.$player['aPts']);
								$shouldLog = mysql_affected_rows();
							}
							else
								$shouldLog = false;
						}
						// What the race was worth, next to the place it was finished in: the
						// points held before it and what it moved them by. The total after is
						// the two added up, so it is not stored twice - and either number on
						// its own says nothing.
						if ($shouldLog)
							mysql_query('INSERT INTO `mkmatches` SET player='. $player['id']
								.',course='. $course
								.',link='. ($courseOptions ? intval($courseOptions['id']) : 0)
								.',race='. (isset($raceNumber) ? $raceNumber : 0)
								.',`rank`='. $i
								.',pts_before='. intval($player['aPts'])
								.',pts_inc='. intval($inc));
					}
				}
				// Counted only once its scores are in: the lounge finishes a match as soon as
				// it sees the last race counted, and rates it on the scores it finds then.
				if ($finishing && $isLocal) {
					$isLounge = !empty($courseRules->lounge);
					// a tick finishing the mogi on the last race's count must also find
					// that race's attendance, so both are written under the lock it takes;
					// the race is counted even if the lock never comes
					if ($isLounge) {
						require_once('../includes/lounge/common.php');
						$locked = lounge_try_lock_ratings();
					}
					incCourseState($courseOptions['id']);
					// nobody sits on the lounge page during a mogi, so the lounge tick
					// never runs while one is being played: this is its only heartbeat
					if ($isLounge) {
						lounge_record_race_attendance($courseOptions['id'], $course);
						if ($locked)
							lounge_unlock_ratings();
						lounge_race_finished($courseOptions['id'], $course);
					}
				}
				echo '],'.($mkState['time']-$time);
			}
			echo ']';
		}
		else
			echo -1;
		mysql_close();
	}
}
else
	echo -1;
?>