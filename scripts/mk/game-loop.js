var nextBlueShellCooldown, nextPowCooldown;
function moveItems() {
	collisionTest = COL_OBJ;
	collisionTeam = undefined;
	clLocalVars.currentKart = undefined;
	if (nextBlueShellCooldown)
		nextBlueShellCooldown--;
	if (nextPowCooldown)
		nextPowCooldown--;

	var lapId = getCurrentLapId(getPlayerAtScreen(0));
	for (var key in itemBehaviors) {
		var moveFn = itemBehaviors[key].move;
		if (moveFn) {
			collisionLap = lapId;
			var kItems = items[key];
			for (var i=kItems.length-1;i>=0;i--) {
				if (kItems[i])
					moveFn(kItems[i]);
			}
		}
	}
	foreachLMap(function(lMap,pMap) {
		if (pMap.arme) {
			var paths = lMap.itemparams && lMap.itemparams.path;
			for (var j=0;j<pMap.arme.length;j++) {
				var fSprite = pMap.arme[j];
				var fItems = fSprite[2];
				if (!fItems.active) {
					if (fItems.countdown)
						fItems.countdown--;
					else
						fItems.active = true;
				}
				if (fSprite[3] != null && paths) {
					moveItemBoxAlongPath(fSprite, paths);
				}
			}
		}
	}, {
		subOverrides: false
	});
}
function moveItemBoxAlongPath(fSprite, paths) {
	var trajectIdx = fSprite[3];
	var aipoints = paths[trajectIdx];
	if (!aipoints || aipoints.length < 2) return;
	if (fSprite[5] == null) {
		var minDist = Infinity;
		var bestK = 0;
		for (var k=0;k<aipoints.length;k++) {
			var aipoint = aipoints[k];
			var dist = (aipoint[0]-fSprite[0])*(aipoint[0]-fSprite[0]) + (aipoint[1]-fSprite[1])*(aipoint[1]-fSprite[1]);
			if (dist < minDist) {
				minDist = dist;
				bestK = k;
			}
		}
		var nextK = (bestK+1) % aipoints.length;
		var aimK = aipoints[bestK], aimN = aipoints[nextK];
		var okX = aimK[0]-fSprite[0], okY = aimK[1]-fSprite[1];
		var onX = aimN[0]-fSprite[0], onY = aimN[1]-fSprite[1];
		if (okX*onX + okY*onY < 0)
			bestK = nextK;
		fSprite[5] = bestK;
	}
	var speed = (fSprite[4] != null ? fSprite[4] : 1) * 3;
	var x = fSprite[0], y = fSprite[1];
	var maxSteps = aipoints.length + 1;
	while (speed > 0 && maxSteps-- > 0) {
		var aipoint = aipoints[fSprite[5]];
		var aimX = aipoint[0]-x, aimY = aipoint[1]-y;
		var dist = Math.hypot(aimX,aimY);
		if (dist < speed) {
			x = aipoint[0];
			y = aipoint[1];
			speed -= dist;
			fSprite[5]++;
			if (fSprite[5] >= aipoints.length)
				fSprite[5] = 0;
		}
		else {
			x += aimX*speed/dist;
			y += aimY*speed/dist;
			speed = 0;
		}
	}
	fSprite[0] = x;
	fSprite[1] = y;
}
function moveDecor() {
	decorPos = [];
	var tau = 2*Math.PI;
	foreachLMap(function(lMap,pMap, lapId) {
		var lDecorPos = {};
		if (pMap.decor) {
			for (var type in lMap.decor) {
				if (decorBehaviors[type].dodgable) {
					lDecorPos[type] = [];
					var decor = lMap.decor[type];
					for (var i=0;i<decor.length;i++)
						lDecorPos[type].push({aX:decor[i][0],aY:decor[i][1],x:decor[i][0],y:decor[i][1],vX:0,vY:0});
				}
			}
			for (var type in decorBehaviors)
				decorBehaviors[type].ctx.lMap = lMap;
			var decorIncs = {};
			for (var type in lMap.decor) {
				var decor = lMap.decor[type];
				var decorBehavior = decorBehaviors[type];
				if (decorBehavior.move) {
					var actualType = getDecorActualType(decorBehavior);
					var inc = 0;
					if (decorIncs[actualType])
						inc = decorIncs[actualType];
					else
						decorIncs[actualType] = 0;

					for (var i=0;i<decor.length;i++)
						decorBehavior.move(decor[i],i,i+inc,decorBehavior.scope);

					decorIncs[actualType] += decor.length;
				}
			}
			for (var type in lDecorPos) {
				var decor = lMap.decor[type];
				for (var i=0;i<decor.length;i++) {
					lDecorPos[type][i].x = decor[i][0];
					lDecorPos[type][i].y = decor[i][1];
					lDecorPos[type][i].vX = lDecorPos[type][i].x - lDecorPos[type][i].aX;
					lDecorPos[type][i].vY = lDecorPos[type][i].y - lDecorPos[type][i].aY;
				}
			}
		}
		decorPos[lapId] = lDecorPos;
		if (pMap.pointers) {
			for (var i=0;i<lMap.pointers.length;i++) {
				var pointer = lMap.pointers[i];
				pointer[2][2] += pointer[2][3];
				pointer[2][2] %= tau;
				pointer[0].redraw(pointer);
			}
		}
		if (pMap.flippers) {
			for (var i=0;i<lMap.flippers.length;i++) {
				var flipper = lMap.flippers[i];
				var state = flipper[3][0];
				switch (state) {
				case 0:
					if (--flipper[3][1] <= 0) {
						flipper[3][0] = 1;
						flipper[3][1] = flipper[2][2];
						flipper[2][3] = flipper[2][4]*0.13;
					}
					break;
				case 1:
				case 2:
					var aim = (state==1) ? flipper[3][1]+flipper[2][4] : flipper[3][1];
					flipper[2][2] += flipper[2][3];
					if (flipper[2][2]*flipper[2][3] >= aim*flipper[2][3]) {
						flipper[2][2] = aim;
						if (state == 1) {
							flipper[3][0] = 2;
							flipper[2][3] = -flipper[2][3];
						}
						else {
							flipper[3][0] = 0;
							flipper[2][3] = 0;
							flipper[3][1] = 1 + Math.floor(Math.random()*50);
						}
					}
					break;
				}
				if (state)
					flipper[0].redraw(flipper);
			}
		}
		if (pMap.bumpers) {
			for (var i=0;i<lMap.bumpers.length;i++) {
				var bumper = lMap.bumpers[i];
				if (bumper[2][5]) {
					if (!bumper[3]) {
						var distanceToCenter = Math.hypot(bumper[1][0]-bumper[2][3],bumper[1][1]-bumper[2][4]);
						var angleToCenter = Math.atan2(bumper[1][1]-bumper[2][4],bumper[1][0]-bumper[2][3]);
						bumper[3] = [distanceToCenter,angleToCenter];
					}
					bumper[3][1] += bumper[2][5];
					bumper[3][1] %= tau;
					bumper[1][0] = bumper[2][3] + bumper[3][0]*Math.cos(bumper[3][1]);
					bumper[1][1] = bumper[2][4] + bumper[3][0]*Math.sin(bumper[3][1]);
					bumper[0].redraw(bumper);
				}
			}
		}
		if (pMap.sea) {
			var oSea = lMap.sea;
			var lastProgress = oSea.progress;
			var tLow = 120, tHigh = tLow, tTransition = 30, tTransition2 = tTransition, tTotal = tLow+tHigh+tTransition+tTransition2;
			var ti = (timer+tLow/2)%tTotal;
			if (ti < tLow)
				oSea.progress = 1;
			else if (ti < (tLow+tTransition))
				oSea.progress = 0.5-Math.sin(Math.PI*((ti-tLow)/tTransition-0.5))*0.5;
			else if (ti < (tLow+tHigh+tTransition))
				oSea.progress = 0;
			else
				oSea.progress = 0.5+Math.sin(Math.PI*((ti-tLow-tHigh-tTransition)/tTransition2-0.5))*0.5;
			if (oSea.progress !== lastProgress) {
				lMap.horspistes.eau.polygon = oSea.offroad0.slice();
				if (oSea.progress) {
					var waterL = oSea.progress*0.99;
					for (var i=0;i<oSea.waves.length;i++)
						lMap.horspistes.eau.polygon.push(oSea.polygon(i, 0,waterL));
				}
			}
		}
	}, {
		subOverrides: false
	});
	if (oMap.coins) {
		for (var i=0;i<oMap.coins.length;i++) {
			var oCoin = oMap.coins[i];
			oCoin.theta += 0.25;
			if (oCoin.theta >= tau)
				oCoin.theta -= tau;
		}
	}
}
var previouslyPressedBtns = [];
function handleGamepadEvents() {
	if (gameControls.gamepad) {
		for (var i=0;i<gameControls.gamepad.length;i++) {
			var gamepadInputsData = getGamepadInputsData(i, previouslyPressedBtns[i]);
			if (!gamepadInputsData) continue;
			var pressedActions = gamepadInputsData.pressedActions;
			var pressActions = gamepadInputsData.pressActions;
			var releaseActions = gamepadInputsData.releaseActions;

			var plSuffix = i ? "_p2" : "";
			var oPlayer = oPlayers[i];
			for (var j=0;j<pressActions.length;j++) {
				var pressAction = pressActions[j];
				var key = pressAction.key;
				var fullKey = key + plSuffix;
				switch (key) {
				case "down":
					if (pressedActions["up"])
						doReleaseKey("up");
					else
						doPressKey(fullKey);
					break;
				case "up":
					doPressKey(fullKey);
					break;
				case "item":
				case "item_fwd":
				case "item_back":
					if (!pressAction.wasPressed && !hasOnHoldItem(oPlayer))
						doReleaseKey(fullKey);
					break;
				case "rear":
					if (!oPlayer.changeView)
						doReleaseKey(fullKey);
					break;
				case "pause":
					pressKey(key);
					break;
				default:
					if (!pressAction.wasPressed)
						doPressKey(fullKey);
				}
			}
			for (var j=0;j<releaseActions.length;j++) {
				var releaseAction = releaseActions[j];
				var key = releaseAction.key;
				var fullKey = key + plSuffix;
				switch (key) {
				case "item":
				case "item_fwd":
				case "item_back":
					if (hasOnHoldItem(oPlayer))
						doReleaseKey(fullKey);
					break;
				case "rear":
					if (oPlayer.changeView)
						doReleaseKey(fullKey);
					break;
				default:
					doReleaseKey(fullKey);
				}
			}
		}
	}
}
function getGamepadInputsData(i, previouslyPressed) {
	var data = gameControls.gamepad[i];
	var selectedGamepad = findGamePadById(data);
	if (!selectedGamepad)
		return;
	var pressedBtnsRaw = getGamepadPressedBtns(selectedGamepad);
	var pressedBtnsMap = {};
	for (var j=0;j<pressedBtnsRaw.length;j++)
		pressedBtnsMap[pressedBtnsRaw[j].key] = pressedBtnsRaw[j];
	var pressedBtns = [];
	var pressedActions = {};
	var releasedActions = {};
	var pressActions = [];
	var releaseActions = [];
	for (var j=0;j<data.controls.length;j++) {
		var jControls = data.controls[j];
		var isPressed = jControls.inputs.every(function(control) {
			var pressedBtn = pressedBtnsMap[control.key];
			return pressedBtn && control.isPressed(pressedBtn);
		});
		var wasPressed = previouslyPressed[j];
		if (isPressed) {
			var priorBtn = false;
			for (var k=0;k<pressedBtns.length;k++) {
				if (isGamepadControlSubset(jControls.inputs, pressedBtns[k].inputs)) {
					priorBtn = true;
					break;
				}
			}
			if (!priorBtn) {
				pressedBtns.push(jControls);
				var pressedKey = jControls.key;
				previouslyPressed[j] = true;
				pressActions.push({
					key: pressedKey,
					wasPressed: wasPressed
				});
				pressedActions[pressedKey] = true;
			}
		}
		else if (wasPressed) {
			var fullyReleased = jControls.inputs.every(function(control) {
				var pressedBtn = pressedBtnsMap[control.key];
				return !pressedBtn || (pressedBtn.type === "stick");
			});
			if (fullyReleased) {
				var pressedKey = jControls.key;
				previouslyPressed[j] = undefined;
				releaseActions.push({
					key: pressedKey
				});
				releasedActions[pressedKey] = true;
			}
		}
	}
	return {
		pressedBtnsRaw: pressedBtnsRaw,
		pressedBtns: pressedBtns,
		pressedActions: pressedActions,
		releasedActions: releasedActions,
		pressActions: pressActions,
		releaseActions: releaseActions
	};
}

function handleAudio() {
	if (mapMusic && mapMusic.opts && mapMusic.yt && mapMusic.yt.getCurrentTime) {
		var currentTime = mapMusic.yt.getCurrentTime();
		var isEnd = mapMusic.opts.end ? (currentTime > mapMusic.opts.end) : ((mapMusic.yt.getPlayerState() === 0) && (currentTime > mapMusic.yt.getDuration()-1));
		if (isEnd) {
			var start = mapMusic.opts.start || 0;
			if (start < currentTime)
				mapMusic.yt.seekTo(start, true);
		}
	}
}
function handleChallengeEvents() {
	var oPlayer = oPlayers[0];
	var isJumping = oPlayer.z > 0;
	if (clLocalVars.zonesHit) {
		var posX = oPlayer.x;
		var posY = oPlayer.y;
		for (var i=0;i<clLocalVars.zonesHit.length;i++) {
			var zoneHit = clLocalVars.zonesHit[i];
			if (isJumping && zoneHit.floor)
				continue;
			var zones = zoneHit.zones;
			if (pointInZone(posX,posY, zones))
				zoneHit.ruleVars.hit = true;
		}
	}
	if (clSelected && !clSelectionFail) {
		if (false === challengeRulesSatisfied(clSelected, clSelected.data.constraints))
			challengeHandleFail();
	}
	challengeCheck("each_frame");
}

var cycleHandler;
function cycle() {
	cycleHandler = setInterval(runOneFrame,SPF);
	runOneFrame();
}
var decorPos = [];
var lastErrorTs = 0;
function runOneFrame() {
	try {
		handleGamepadEvents();
		if (!timeTrialMode()) {
			for (var i=0;i<aKarts.length;i++)
				colKart(i);
		}
		for (var i=0;i<aKarts.length;i++) {
			var oKart = aKarts[i];
			if (oKart.pushVector) {
				var maxPush = 6*cappedRelSpeed();
				var modPush2 = oKart.pushVector[0]*oKart.pushVector[0] + oKart.pushVector[1]*oKart.pushVector[1];
				if (modPush2 > maxPush*maxPush) {
					var modPush = Math.sqrt(modPush2);
					oKart.pushVector[0] *= maxPush/modPush;
					oKart.pushVector[1] *= maxPush/modPush;
				}
				if (!oKart.shift)
					oKart.shift = [0,0,0];
				oKart.shift[0] += oKart.pushVector[0];
				oKart.shift[1] += oKart.pushVector[1];
				delete oKart.pushVector;
			}
		}
		for (var i=0;i<aKarts.length;i++) {
			var oKart = aKarts[i];
			if (i && (course == "CM") && !oKart.cpu) {
				var jTrajet = jTrajets[i-1];
				if (timer <= jTrajet.length) {
					var getInfos = jTrajet[timer-1];
					oKart.moveGhost(getInfos);
					continue;
				}
				else {
					oKart.cpu = true;
					oKart.aipoint = 0;
					var lMap = getCurrentLMap(lMaps.length);
					oKart.aipoints = lMap.aipoints[0] || [];
					oKart.tours = oMap.tours+1;
					oKart.demitours = 0;
					oKart.lastcp = {
						x: oKart.x,
						y: oKart.y,
						rotation: oKart.rotation
					};
					oKart.lastAItime = 0;
					oKart.arme = false;
					oKart.stopDrifting();
					oKart.stopStunt();
				}
			}
			if (!oKart.loose || (isOnline && !finishing)) {
				if (oKart.cpu)
					ai(oKart);
				move(i);
				if (course == "CM" && !oKart.cpu) {
					var trajetplus = [Math.round(oKart.x),Math.round(oKart.y),oKart.z,Math.round(oKart.rotation)];
					var trajetflags = "0000".split("");
					if (oKart.tombe == 20)
						trajetflags[0] = "1";
					if (oKart.ctrl) {
						trajetflags[1] = "1";
						if (oKart.rotincdir > 0)
							trajetflags[2] = "1";
						else if (oKart.rotincdir < 0)
							trajetflags[3] = "1";
					}
					if (trajetflags.indexOf("1") != -1)
						trajetplus.push(trajetflags.join(""));
					iTrajet.push(trajetplus);
				}
			}
		}
		handleKnockout();
		if (course != "CM") {
			var aRankScores = getRankScores();
			for (var i=0;i<aKarts.length;i++)
				places(i,aRankScores);
		}
		moveItems();
		moveDecor();
		if (oSpecCam)
			oSpecCam.move();
		if (!oPlayers[0].cpu && !oPlayers[0].loose)
			handleChallengeEvents();
		if (refreshDatas)
			resetDatas();
		handleAudio();
		render();
	}
	catch (e) {
		console.error(e);
		logGameError(e);
	}
}
function logGameError(e) {
	var errorTs = new Date().getTime();
	if (errorTs - lastErrorTs > 10000) {
		logGameCrash(e.stack);
		lastErrorTs = errorTs;
	}
}
function logGameCrash(stack) {
	xhr("logGameCrash.php", "error="+encodeURIComponent(stack), function() {
		return true;
	});
}

var gameControls = {
	keyboard: {}
};
function getGameAction(e) {
	if (e.keyAction)
		return e.keyAction;
	return gameControls.keyboard[e.keyCode];
}
function handleSpectatorInput(e) {
	switch (e.keyCode) {
	case 37:
		e.keyAction = "left";
		break;
	case 39:
		e.keyAction = "right";
		break;
	case 27:
		e.keyAction = "quit";
		break;
	}
	switch (e.keyAction) {
	case "left":
		var prevLap = aKarts[oSpecCam.playerId].tours, prevCP = aKarts[oSpecCam.playerId].demitours, prevId = oSpecCam.playerId;
		oSpecCam.playerId--;
		if (oSpecCam.playerId < 0) oSpecCam.playerId += aKarts.length;
		handleCpChange(prevLap,prevCP, oSpecCam.playerId,prevId);
		break;
	case "right":
		var prevLap = aKarts[oSpecCam.playerId].tours, prevCP = aKarts[oSpecCam.playerId].demitours, prevId = oSpecCam.playerId;
		oSpecCam.playerId++;
		if (oSpecCam.playerId >= aKarts.length) oSpecCam.playerId = 0;
		handleCpChange(prevLap,prevCP, oSpecCam.playerId,prevId);
		break;
	case "quit":
		if (typeof MK_DEV !== "undefined" && MK_DEV) mkDevLog("redirect", {reason: "spectatorQuit"});
		document.location.reload();
		return false;
	default:
		return true;
	}
	oSpecCam.reset();
	var oKart = getPlayerAtScreen(0);
	var stillRacing = isBattle ? !oKart.loose : (oKart.tours <= oMap.tours);
	if (stillRacing) {
		var $infoPlace = document.getElementById("infoPlace0");
		$infoPlace.style.visibility = "";
		$infoPlace.innerHTML = oKart.place;
		if (oKart.team != -1)
			$infoPlace.style.color = cTeamColors.light[oKart.team];
	}
	if (isBattle)
		updateBalloonHud(document.getElementById("compteur0"),oKart);
	else
		updateLapHud(0);
	return false;
}
