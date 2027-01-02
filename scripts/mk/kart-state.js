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

var fMaxRotInc = 6;
var fTurboDriftCpt = 80, fTurboDriftCpt2 = 160;
function updateProtectFlag(oKart) {
	oKart.protect = (oKart.etoile || oKart.megachampi || oKart.billball || oKart.cannon);
}

function stopDrifting(i, opts) {
	opts = opts || {};
	var oKart = aKarts[i];
	oKart.driftinc = 0;
	oKart.driftcpt = 0;
	if (!opts.preserveTurbo)
		oKart.turbodrift = 0;
	resetDriftSprite(oKart);
	if (!opts.preserveGrinding)
		resetGrindingSprite(oKart);
	if (oKart.driftSound) {
		oKart.driftSound.pause();
		oKart.driftSound = undefined;
	}
	if (oKart.sparkSound && !oKart.rail) {
		oKart.sparkSound.pause();
		oKart.sparkSound = undefined;
	}
}
function resetDriftSprite(oKart) {
	for (var i=0;i<oPlayers.length;i++) {
		var driftSprite = oKart.driftSprite[i];
		driftSprite.div.style.display = "none";
		driftSprite.setState(0);
	}
}
function releaseDriftTurbo(oKart) {
	if (oKart.driftcpt < fTurboDriftCpt) return;
	oKart.turbodrift = 15;
	if (oKart.driftcpt >= fTurboDriftCpt2)
		oKart.turbodrift += 15;
	oKart.turbodrift0 = oKart.turbodrift;
	resetDriftSprite(oKart);
	if (oKart === oPlayers[0]) {
		clLocalVars.miniTurbo++;
		var ruleVars;
		if (clSelected && clRuleVars[clSelected.id] && (ruleVars = clRuleVars[clSelected.id].mini_turbo))
			updateChallengeHud("miniTurbo", clLocalVars.miniTurbo+ruleVars.miniTurbo);
		if (oKart.driftcpt >= fTurboDriftCpt2) {
			clLocalVars.superTurbo++;
			if (clSelected && clRuleVars[clSelected.id] && (ruleVars = clRuleVars[clSelected.id].super_turbo))
				updateChallengeHud("superTurbo", clLocalVars.superTurbo+ruleVars.superTurbo);
		}
	}
}
function resetPowerup(oKart) {
	if (oKart.etoile) {
		oKart.etoile = 0;
		stopStarMusic(oKart);
	}
	if (oKart.megachampi) {
		oKart.megachampi = 0;
		stopMegaMusic(oKart);
	}
}

function showRearView(getId) {
	var oPlayer = oPlayers[getId];
	var nView = 180 - oPlayer.changeView;
	oPlayer.changeView = nView;
	oPlayer.sprite[0].setState(11);
	if (bCounting) {
		var oCount = document.getElementById("oCounts"+getId);
		if (oCount)
			oCount.style.visibility = oPlayer.changeView ? "hidden":"visible";
	}
}

function hopKart(oKart, height = 1) {
	oKart.z = height;
	oKart.heightinc = height / 2;
	oKart.jumped = true;
}

function canTrick(oKart) {
	return !oKart.jumped && !oKart.fell && !oKart.ctrled && !oKart.billball && !oKart.tourne && !oKart.figuring && !oKart.figstate && !oKart.driftinc && !oKart.cannon;
}

function stuntKart(oKart) {
	oKart.figstate = 21;
	oKart.z += 1;
	oKart.heightinc += 0.5;
	if (oPlayers.includes(oKart)) {
		clLocalVars.stunted = true;
		playIfShould(oKart, "musics/events/stunt.mp3");
	}
}
