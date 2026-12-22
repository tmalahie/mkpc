function kartIsPlayer(oKart) {
	if (!isOnline)
		return !oKart.cpu || oKart.autoplay;
	if (onlineSpectatorId)
		return false;
	return (oKart == oPlayers[0]);
}
var getPlayerAtScreen = function(i) {
	// Can be overriden, see oSpecCam

	return oPlayers[i];
};
var getScreenPlayerIndex = function(i) {
	// Same, can be overriden
	return i;
}
function isControlledByPlayer(id) {
	var oKart = aKarts.find(function(kart) {
		return kart.id == id;
	});
	return oKart && isOwnKart(oKart);
}
// A spectator drives nothing - not even the bot standing in for them in a ranked mogi, which
// races under their own id.
function isOwnKart(oKart) {
	return !onlineSpectatorId && ((oKart.id == identifiant) || (oKart.controller == identifiant));
}
function timeTrialMode() {
	if (course == "CM")
		return true;
	if (isOnline && shareLink.options && shareLink.options.timeTrial)
		return true;
	return false;
}

function handleDriftCpt(getId) {
	var oKart = aKarts[getId];
	if (oKart.driftinc) {
		if (!oKart.z && (oKart === oPlayers[0]))
			clLocalVars.drifted = true;
		if (oKart.rotincdir) {
			if ((oKart.rotincdir>0) == (oKart.driftinc>0)) {
				oKart.drift += oKart.driftinc;
				if (oKart.driftinc > 0) {
					if (oKart.drift > 6)
						oKart.drift = 6;
					else if (oKart.drift < 0)
						oKart.drift = Math.ceil(oKart.drift/2);
				}
				else {
					if (oKart.drift < -6)
						oKart.drift = -6;
					else if (oKart.drift > 0)
						oKart.drift = Math.floor(oKart.drift/2);
				}
			}
			else {
				if (oKart.rotincdir > 0) {
					oKart.drift++;
					if (oKart.drift > 0)
						oKart.drift = 0;
				}
				else {
					oKart.drift--;
					if (oKart.drift < 0)
						oKart.drift = 0;
				}
			}
		}
		if (oKart.driftcpt < fTurboDriftCpt2) {
			var lastDriftCpt = oKart.driftcpt;
			if (!oKart.rotincdir)
				oKart.driftcpt += 2;
			else if ((oKart.rotincdir>0) == (oKart.driftinc>0))
				oKart.driftcpt += 6*Math.max(0.7,Math.pow(Math.abs(oKart.rotincdir)/0.6,0.8));
			else
				oKart.driftcpt++;
			if (oKart.driftcpt >= fTurboDriftCpt2) {
				for (var i=0;i<oPlayers.length;i++)
					oKart.driftSprite[i].setState(2);
				if (carSpark && (oKart === oPlayers[0])) {
					carSpark.currentTime = 0;
					carSpark.volume = vSfx;
					carSpark.play();
					oKart.sparkSound = carSpark;
				}
			}
			else if ((lastDriftCpt < fTurboDriftCpt) && (oKart.driftcpt >= fTurboDriftCpt)) {
				for (var i=0;i<oPlayers.length;i++)
					oKart.driftSprite[i].setState(1);
				if (carSpark && (oKart === oPlayers[0])) {
					carSpark.currentTime = 0;
					carSpark.volume = 0.7*vSfx;
					carSpark.play();
					oKart.sparkSound = carSpark;
				}
			}
		}
	}
	else {
		if (oKart.drift) {
			if (oKart.drift < 0)
				oKart.drift = Math.min(0, oKart.drift + 1);
			else if (oKart.drift > 0)
				oKart.drift = Math.max(0, oKart.drift - 1);
		}
	}
}
function angleDrift(oKart) {
	if (oKart.hpProps && oKart.hpProps.sliding && kartIsPlayer(oKart)) {
		var slidingRamp = (oKart.slidingRamp != null) ? oKart.slidingRamp : 1;
		return oKart.rotinc*oKart.hpProps.sliding*slidingRamp + oKart.drift*6;
	}
	return oKart.drift*6;
}
function angleInc(oKart) {
	return (oKart.rotinc+(oKart.driftinc||0)*1.5)*((((oKart.speedinc<0)||(oKart.speedinc==0&&oKart.speed<0))?-1:1))*Math.abs(Math.cos(angleDrift(oKart)*Math.PI/180));
}
function angleShoot(oKart, backwards) {
	var res = oKart.rotation;
	if (backwards) res += 180;
	return res;
}
function dirShoot(oKart, backwards, iStrength) {
	var relSpeed = backwards ? [0,0] : kartInstantSpeed(oKart);
	var oAngleView = angleShoot(oKart, backwards);
	relSpeed[0] += iStrength*direction(0, oAngleView);
	relSpeed[1] += iStrength*direction(1, oAngleView);
	return relSpeed;
}
function tendsToSpeed(fSprite, lSpeed, tRes) {
	var cSpeed = Math.hypot(fSprite.vx,fSprite.vy);
	if (cSpeed) {
		var nSpeed = cSpeed*(1-tRes) + lSpeed*tRes;
		fSprite.vx *= nSpeed/cSpeed;
		fSprite.vy *= nSpeed/cSpeed;
	}
}
function kartInstantSpeed(oKart) {
	var effRotation = oKart.rotation-angleDrift(oKart);
	var fMoveX = oKart.speed * direction(0, effRotation);
	var fMoveY = oKart.speed * direction(1, effRotation);
	if (oKart.shift) {
		fMoveX += oKart.shift[0];
		fMoveY += oKart.shift[1];
	}
	return [fMoveX,fMoveY];
}
function handleExplosionHit(getId, pExplose) {
	var oKart = aKarts[getId];

	if (oKart.frminvIsBill)
		return;

	loseBall(getId);
	oKart.spin(pExplose);
	loseUsingItems(oKart);
	stopDrifting(getId);

	if (pExplose >= 62) {
		oKart.champi = 0;
		delete oKart.champiType;
		oKart.speed = 0;
		oKart.heightinc = 3;
		delete oKart.shift;
		supprArme(aKarts.indexOf(oKart));
	}
}
function handleHardHit(getId) {
	var oKart = aKarts[getId];
	loseBall(getId);
	oKart.spin(42);
	stopDrifting(getId);
	loseUsingItem(oKart);
}
function handleSoftHit(getId) {
	var oKart = aKarts[getId];
	loseBall(getId);
	oKart.spin(20);
	stopDrifting(getId);
	loseUsingItem(oKart);
}
function handlePoisonHit(getId) {
	var oKart = aKarts[getId];
	loseBall(getId);
	oKart.spin(20);
	stopDrifting(getId);
	loseUsingItems(oKart);
	oKart.size = 0.6;
	oKart.mini = Math.max(oKart.mini, 60);
}

function handleDecorExplosions(fSprite, callback) {
	foreachLMap(function(lMap,pMap) {
		if (!pMap.decor) return;
		for (var type in lMap.decor) {
			var decorBehavior = decorBehaviors[type];

			if (decorBehavior.unbreaking)
				continue;

			if (decorBehavior.damagingItems && decorBehavior.damagingItems[fSprite.type]) {
				for (var i=0;i<lMap.decor[type].length;i++) {
					var oBox = lMap.decor[type][i];
					if (callback(oBox[0],oBox[1], fSprite))
						handleDecorHit(i,type, lMap);
				}
			}
		}
	}, {
		subOverrides: false
	});
}

var tripleItemsBase = {
	"bananeX3": "banane",
	"carapaceX3": "carapace",
	"carapacerougeX3": "carapacerouge"
};
function getDisplayedArme(oKart) {
	var baseItem = tripleItemsBase[oKart.arme];
	if (baseItem && oDoubleItemsEnabled) {
		switch (oKart.using.length) {
		case 1:
			return baseItem;
		case 2:
			return baseItem+"X2";
		}
	}
	return oKart.arme;
}
function updateUsingItemsHud(oKart) {
	if (oDoubleItemsEnabled && tripleItemsBase[oKart.arme] && kartIsPlayer(oKart))
		updateObjHud(aKarts.indexOf(oKart));
}
var oRoulettesPrefixes = ["", "2"];
var oArmeKeys = ["arme", "stash"];
function updateObjHud(ID) {
	var oKart = aKarts[ID];
	for (var i=0;i<oRoulettesPrefixes.length;i++) {
		var prefix = oRoulettesPrefixes[i];
		var oArmeKey = oArmeKeys[i];
		var oArme = i ? oKart[oArmeKey] : getDisplayedArme(oKart);
		var isArme = false, isRoulette = false;
		if (oArme) {
			if (oKart["roulette"+prefix] < 25)
				isRoulette = true;
			else
				isArme = true;
		}
		var oItemHeight = i ? 2.5:4;
		document.getElementById("scroller"+prefix+ID).style.visibility = isRoulette ? "visible" : "hidden";
		document.getElementById("roulette"+prefix+ID).innerHTML = isArme ? '<img alt="'+oArme+'" class="pixelated" src="images/items/'+oArme+'.png" style="height: '+ Math.round(iScreenScale*oItemHeight) +'px;" />' : '';
	}
	var oScroller = document.getElementById("scroller"+ID);
	var oObjet = document.getElementById("objet"+ID);
	var oScrollPadding = 1;
	if (oKart.stash) {
		document.getElementById("reserve"+ID).style.visibility = "visible";
		oObjet.style.left = Math.round(iScreenScale*3) +"px";
		oObjet.style.top = Math.round(iScreenScale*3) +"px";
		oScroller.style.left = Math.round(iScreenScale*3) +"px";
		oScroller.style.top = Math.round(iScreenScale*3 + iScreenScale*oScrollPadding) +"px";
	}
	else {
		document.getElementById("reserve"+ID).style.visibility = "hidden";
		oObjet.style.left = Math.round(iScreenScale) +"px";
		oObjet.style.top = Math.round(iScreenScale) +"px";
		oScroller.style.left = iScreenScale +"px";
		oScroller.style.top = Math.round(iScreenScale + iScreenScale*oScrollPadding) +"px";
	}
}
function updateItemCountdownHud(ID, progress) {
	var $countdown = document.getElementById("countdown"+ID);
	if (!$countdown) return;
	if (progress > 0) {
		$countdown.style.display = "block";
		var countdownW = iScreenScale*8.5, countdownH = iScreenScale*6.25;
		var angle0 = Math.atan2(countdownH,countdownW);
		var tau = 2*Math.PI;
		var mTheta = 0.2;
		var theta = mTheta + progress*(tau-mTheta) + angle0;
		var targetX = countdownW/2 - countdownW*Math.cos(theta), targetY = countdownH/2 - countdownH*Math.sin(theta);
		var clipPath = [
			[0,0],
			[iScreenScale,0],
			[Math.round(iScreenScale*2.5),iScreenScale*2],
			[countdownW/2,countdownH/2],
			[targetX,targetY]
		];
		if (theta > tau - angle0)
			clipPath.push([0,countdownH]);
		if (theta > tau-Math.PI+angle0)
			clipPath.push([countdownW,countdownH]);
		if (theta > tau-Math.PI-angle0)
			clipPath.push([countdownW,0]);
		$countdown.style.clipPath = "polygon("+
			clipPath.map(function(path) {
				return path[0]+"px "+path[1]+"px";
			}).join(", ")
		")";
	}
	else {
		$countdown.style.display = "none";
		$countdown.style.clipPath = "";
	}
}
function updateLapHud(sID) {
	var oKart = getPlayerAtScreen(sID);
	var oCompteurTours = document.querySelectorAll("#compteur"+sID+" .tour");
	for (var i=0;i<oCompteurTours.length;i++)
		oCompteurTours[i].innerHTML = Math.min(oKart.tours, oMap.tours);
}
function timeStr(timeMS) {
	var timeMins = Math.floor(timeMS/60000);
	timeMS -= timeMins*60000;
	timeMins += "";
	var timeSecs = Math.floor(timeMS/1000);
	timeMS -= timeSecs*1000;
	timeSecs += "";
	if (timeSecs.length < 2)
		timeSecs = "0"+ timeSecs;
	timeMS += "";
	while (timeMS.length < 3)
		timeMS = "0"+ timeMS;
	return timeMins +"'"+ timeSecs +"&quot;"+ timeMS;
}
function updateSpeedometer(getId, aPosX,aPosY) {
	if (!$speedometerVals[getId]) return;
	var oKart = aKarts[getId];
	var speedKmH = Math.hypot(oKart.x - aPosX, oKart.y - aPosY) * 10;
	if (oKart.speed < 0)
		speedKmH = -speedKmH;
	if (oKart.tombe)
		speedKmH = 0;
	$speedometerVals[getId].innerHTML = speedKmH.toFixed(1);
}

function handleWrongWay(oKart) {
	var lMap = getCurrentLMap(collisionLap);
	if (!lMap.checkpoint) return;
	if (isCup) return;
	if (onlineSpectatorId) return;

	var isWrongWay = true;
	var isRightWay = false;
	for (var i=1;i<=lMap.checkpointCoords.length;i++) {
		var dest = (oKart.demitours+i) % lMap.checkpointCoords.length;
		var iLine = lMap.checkpointCoords[dest];

		var hLine = projete(oKart.x,oKart.y, iLine.O[0],iLine.O[1], iLine.O[0]+iLine.u[0],iLine.O[1]+iLine.u[1]);
		var xLine = iLine.O[0] + hLine*iLine.u[0], yLine = iLine.O[1] + hLine*iLine.u[1];
		var lAngle = Math.atan2(xLine-oKart.x,yLine-oKart.y);
		var oAngle = Math.atan2(iLine.O[0]-oKart.x,iLine.O[1]-oKart.y);
		var kAngle = oKart.rotation*Math.PI/180;
		var dAngle1 = Math.abs(nearestAngle(lAngle-kAngle, 0,2*Math.PI));
		var dAngle2 = Math.abs(nearestAngle(oAngle-kAngle, 0,2*Math.PI));
		var dAngle = (dAngle1 + dAngle2) / 2;

		if (dAngle < Math.PI*0.6) {
			isWrongWay = false;
			if (dAngle < Math.PI*0.45) {
				isRightWay = true;
				break;
			}
		}
		if (!lMap.checkpoint[dest][4])
			break;
	}

	if (oKart.wrongWaySince) {
		if (oKart.rightWaySince) {
			oKart.rightWaySince++;
			if (oKart.rightWaySince > 10)
				resetWrongWay(oKart);
		}
		else {
			oKart.wrongWaySince++;
			if (oKart.wrongWaySince > 10) {
				if (!oKart.wrongWaySprite) {
					oKart.wrongWaySprite = new Sprite("wrongway");
					for (var j=0;j<oPlayers.length;j++) {
						var wrongWaySprite = oKart.wrongWaySprite[j];
						wrongWaySprite.nbSprites = 2;
						wrongWaySprite.w = 36;
						wrongWaySprite.h = 32;
					}
					if (!oKart.wrongWaySound && shouldPlaySound(oKart)) {
						oKart.wrongWaySound = loadMusic("musics/events/wrongway.mp3", true);
						document.body.appendChild(oKart.wrongWaySound);
					}
				}
			}
			if (isRightWay) {
				oKart.rightWaySince = 1;
				removeIfExists(oKart.wrongWaySound);
			}
		}
	}
	else {
		if (isWrongWay && !oKart.tombe && !oKart.tourne)
			oKart.wrongWaySince = 1;
	}
}

function resetWrongWay(oKart) {
	delete oKart.wrongWaySince;
	delete oKart.rightWaySince;
	if (oKart.wrongWaySprite) {
		oKart.wrongWaySprite[0].suppr();
		delete oKart.wrongWaySprite;
	}
	removeIfExists(oKart.wrongWaySound);
	delete oKart.wrongWaySound;
}
function fallRail(oKart) {
	if (isActivelyGrinding(oKart)) {
		var fMoveL = railGlobalConfig.hitboxW*oKart.rail.side, fMoveX = fMoveL*direction(1, oKart.rotation), fMoveY = -fMoveL*direction(0, oKart.rotation);
		oKart.shift = [fMoveX,fMoveY,0];
	}
}

