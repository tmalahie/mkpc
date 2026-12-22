var knockoutState = null;
var KNOCKOUT_GAME_MODE = 2;
function getKnockoutSettings() {
	if (!knockoutAvailable || isOnline || (course != "VS"))
		return null;
	if (clSelected)
		return (clSelected.autoset && clSelected.autoset.knockoutSettings) || null;
	return selectedKnockout;
}
function applyKnockoutLaps() {
	if (oMap.trackTours === undefined)
		oMap.trackTours = oMap.tours;
	oMap.tours = oMap.trackTours;
	var settings = getKnockoutSettings();
	if (!settings || oMap.sections)
		return;
	oMap.tours = getKnockoutLaps(settings.laps);
}
function getKnockoutLaps(laps) {
	if (laps)
		return laps;
	return (oMap.trackTours < 2) ? 3 : oMap.trackTours;
}
function getKnockoutGateLaps(nbLaps, interval) {
	var res = [];
	for (var lap=interval;lap<nbLaps;lap+=interval)
		res.push(lap);
	return res;
}
function getKnockoutSchedule(nbKarts, nbGates, elimsPerLap) {
	var res = [];
	if ((nbGates < 1) || (nbKarts < 3))
		return res;
	if (elimsPerLap) {
		var remaining = nbKarts;
		for (var i=0;i<nbGates;i++) {
			var elims = Math.max(0, Math.min(elimsPerLap, remaining-2));
			res.push(elims);
			remaining -= elims;
		}
		while (res.length && !res[res.length-1])
			res.pop();
	}
	else {
		var nbFinalists = Math.max(2, Math.round(nbKarts/(nbGates+1)));
		var elimsLeft = nbKarts-nbFinalists;
		for (var i=0;i<nbGates;i++) {
			var elims = Math.ceil(elimsLeft/(nbGates-i));
			res.push(elims);
			elimsLeft -= elims;
		}
	}
	return res;
}
function initKnockout() {
	knockoutState = null;
	removeKnockoutHud();
	var settings = getKnockoutSettings();
	if (!settings)
		return;
	var gateLaps = getKnockoutGateLaps(oMap.tours, settings.interval || 1);
	var schedule = getKnockoutSchedule(aKarts.length, gateLaps.length, settings.elims);
	gateLaps.length = schedule.length;
	var totalElims = 0;
	for (var i=0;i<schedule.length;i++)
		totalElims += schedule[i];
	if (!totalElims)
		return;
	var survivors = [], qualified = [];
	var remaining = aKarts.length;
	for (var i=0;i<schedule.length;i++) {
		remaining -= schedule[i];
		survivors.push(remaining);
		qualified.push([]);
	}
	knockoutState = {
		elims: settings.elims,
		interval: settings.interval || 1,
		gateLaps: gateLaps,
		survivors: survivors,
		qualified: qualified,
		pendingGates: [],
		fadingKarts: [],
		playersOut: [],
		flashFrames: 0
	};
	for (var i=0;i<oPlayers.length;i++)
		createKnockoutHud(i);
}
function getKnockoutCutoff(oKart) {
	for (var i=0;i<knockoutState.gateLaps.length;i++) {
		if (knockoutState.gateLaps[i] >= oKart.tours)
			return knockoutState.survivors[i];
	}
	return null;
}
function knockoutGateCrossed(oKart) {
	var gateId = knockoutState.gateLaps.indexOf(oKart.tours-1);
	if (gateId == -1)
		return;
	var gateQualified = knockoutState.qualified[gateId];
	if (gateQualified.length >= knockoutState.survivors[gateId])
		return;
	gateQualified.push(oKart);
	if (gateQualified.length == knockoutState.survivors[gateId])
		knockoutState.pendingGates.push(gateId);
}
function getNbRacingKarts() {
	if (!knockoutState)
		return aKarts.length;
	var res = 0;
	for (var i=0;i<aKarts.length;i++) {
		if (!aKarts[i].knockedOut)
			res++;
	}
	return res;
}
function isAnyScreenPlayerRacing() {
	for (var i=0;i<oPlayers.length;i++) {
		var oPlayer = oPlayers[i];
		if (kartIsPlayer(oPlayer) && !oPlayer.loose && (oPlayer.tours <= oMap.tours))
			return true;
	}
	return false;
}
function handleKnockout() {
	if (!knockoutState)
		return;
	if (knockoutState.pendingGates.length && isAnyScreenPlayerRacing()) {
		var aRankScores = getRankScores();
		while (knockoutState.pendingGates.length) {
			var gateId = knockoutState.pendingGates.shift();
			var gateQualified = knockoutState.qualified[gateId];
			var eliminatedIds = [];
			for (var i=0;i<aKarts.length;i++) {
				if (!aKarts[i].loose && (gateQualified.indexOf(aKarts[i]) == -1))
					eliminatedIds.push(i);
			}
			eliminatedIds.sort(function(i,j) {
				return aRankScores[j]-aRankScores[i];
			});
			var nbSurvivors = knockoutState.survivors[gateId];
			for (var i=0;i<eliminatedIds.length;i++)
				eliminateKart(eliminatedIds[i], nbSurvivors+i+1, nbSurvivors);
			if (eliminatedIds.length) {
				knockoutState.flashFrames = 25;
				knockoutState.lastEliminated = eliminatedIds.length;
				playKnockoutSound();
			}
		}
	}
	fadeKnockedOutKarts();
	updateKnockoutHud();
	for (var i=0;i<knockoutState.playersOut.length;i++) {
		var playerOut = knockoutState.playersOut[i];
		playerOut.frames--;
		if (playerOut.frames <= 0) {
			knockoutState.playersOut.splice(i,1);
			i--;
			removeKnockoutBanner(playerOut.getId);
			if (!finishing)
				handlePlayerFinish(playerOut.getId, playerOut.time, getCurrentLMap(getCurrentLapId(aKarts[playerOut.getId])));
		}
	}
}
function eliminateKart(getId, place, nbSurvivors) {
	var oKart = aKarts[getId];
	endKnockedOutPowerups(oKart);
	supprArme(getId);
	deleteUsingItems(oKart);
	oKart.loose = true;
	oKart.knockedOut = true;
	oKart.koPlace = place;
	oKart.place = place;
	oKart.speed = 0;
	oKart.speedinc = 0;
	oKart.rotinc = 0;
	oKart.rotincdir = 0;
	if (kartIsPlayer(oKart)) {
		var sID = getScreenPlayerIndex(getId);
		if (strPlayer.length == 1)
			clLocalVars.knockedOut = true;
		stopDrifting(getId);
		document.getElementById("infoPlace"+sID).innerHTML = place;
		showKnockoutBanner(sID, nbSurvivors);
		if (iSfx && !isAnyPlayerRacing()) {
			var goalSound = playSoundEffect("musics/events/goal.mp3");
			goalSound.className = "";
			knockoutState.goalPlayed = true;
		}
		knockoutState.playersOut.push({getId: getId, time: Math.round(timer*SPF), frames: 28});
	}
	else
		knockoutState.fadingKarts.push({kart: oKart, opacity: 1});
}
function endKnockedOutPowerups(oKart) {
	if (!oKart.etoile && !oKart.megachampi && !oKart.billball)
		return;
	resetPowerup(oKart);
	oKart.billball = 0;
	delete oKart.billjump;
	delete oKart.billball0;
	oKart.size = 1;
	if (!oKart.cannon)
		oKart.z = 0;
	for (var i=0;i<strPlayer.length;i++) {
		oKart.sprite[i].img.src = getSpriteSrc(oKart.personnage);
		resumeSpriteSize(oKart.sprite[i]);
	}
	updateProtectFlag(oKart);
}
function fadeKnockedOutKarts() {
	for (var i=0;i<knockoutState.fadingKarts.length;i++) {
		var fading = knockoutState.fadingKarts[i];
		var oKart = fading.kart;
		fading.opacity -= 0.1;
		var hidden = (fading.opacity <= 0);
		for (var j=0;j<strPlayer.length;j++) {
			oKart.sprite[j].div.style.opacity = hidden ? 0 : fading.opacity;
			oKart.driftSprite[j].div.style.opacity = hidden ? 0 : fading.opacity;
			if (hidden) {
				oKart.sprite[j].img.style.display = "none";
				oKart.driftSprite[j].img.style.display = "none";
				if (oKart.marker)
					oKart.marker.div[j].style.display = "none";
			}
		}
		if (hidden) {
			knockoutState.fadingKarts.splice(i,1);
			i--;
		}
	}
}
function isAnyPlayerRacing() {
	for (var i=0;i<oPlayers.length;i++) {
		if (kartIsPlayer(oPlayers[i]) && !oPlayers[i].loose)
			return true;
	}
	return false;
}
function playKnockoutSound() {
	if (iSfx && !finishing && isAnyPlayerRacing())
		playSoundEffect("musics/events/spin.mp3");
}
function createKnockoutHud(sID) {
	var oCompteur = document.getElementById("compteur"+sID);
	if (!oCompteur)
		return;
	var oHud = document.getElementById("knockoutHud"+sID);
	if (!oHud) {
		oHud = document.createElement("div");
		oHud.id = "knockoutHud"+sID;
		oHud.style.position = "absolute";
		oHud.style.fontWeight = "bold";
		oHud.style.whiteSpace = "nowrap";
		var shadowShift = Math.max(1,Math.round(iScreenScale/6)) +"px";
		oHud.style.textShadow = "-"+shadowShift+" 0 black, 0 "+shadowShift+" black, "+shadowShift+" 0 black, 0 -"+shadowShift+" black";
		oCompteur.parentNode.appendChild(oHud);
	}
	oHud.style.left = oCompteur.style.left;
	oHud.style.bottom = Math.round(iScreenScale*3) +"px";
	oHud.style.fontSize = Math.round(iScreenScale*2.1) +"px";
	oHud.style.display = "";
	oHud.dataset.placeColor = document.getElementById("infoPlace"+sID).style.color;
}
function updateKnockoutHud() {
	for (var i=0;i<oPlayers.length;i++) {
		var oHud = document.getElementById("knockoutHud"+i);
		if (!oHud)
			continue;
		var oKart = oPlayers[i];
		var $infoPlace = document.getElementById("infoPlace"+i);
		var cutoff = getKnockoutCutoff(oKart);
		var html, color = "#FFF";
		if (oKart.knockedOut)
			html = "";
		else if (knockoutState.flashFrames > 0) {
			html = toLanguage(knockoutState.lastEliminated +" knocked out!", knockoutState.lastEliminated +" éliminé"+ (knockoutState.lastEliminated>1 ? "s":"") +" !");
			color = "#F84";
		}
		else if (cutoff)
			html = toLanguage("Be "+ toPlace(cutoff) +" or better!", "Visez le top "+ cutoff +" !");
		else
			html = toLanguage("Aim for first!", "Visez la 1<sup>re</sup> place !");
		oHud.innerHTML = html;
		oHud.style.color = color;
		var inDanger = !oKart.knockedOut && cutoff && (oKart.place > cutoff);
		$infoPlace.style.color = (inDanger || oKart.knockedOut) ? "#F33" : oHud.dataset.placeColor;
	}
	if (knockoutState.flashFrames > 0)
		knockoutState.flashFrames--;
}
function showKnockoutBanner(sID, nbSurvivors) {
	var oBanner = document.createElement("div");
	oBanner.id = "knockoutBanner"+sID;
	oBanner.style.position = "absolute";
	oBanner.style.left = (sID*(iWidth*iScreenScale+2)) +"px";
	oBanner.style.top = Math.round(iScreenScale*12) +"px";
	oBanner.style.width = (iWidth*iScreenScale) +"px";
	oBanner.style.textAlign = "center";
	oBanner.style.zIndex = 20000;
	var oTitle = document.createElement("div");
	oTitle.style.fontSize = (iScreenScale*8) +"px";
	oTitle.style.color = "#F80";
	oTitle.innerHTML = toLanguage("FINISH!", "TERMIN&Eacute; !");
	oBanner.appendChild(oTitle);
	var oMessage = document.createElement("div");
	oMessage.style.fontSize = Math.round(iScreenScale*4.5+10) +"px";
	oMessage.style.color = "#FF0";
	oMessage.innerHTML = toLanguage("You weren't in the top "+ nbSurvivors +".", "Vous n'étiez pas dans le top "+ nbSurvivors +".");
	oBanner.appendChild(oMessage);
	$mkScreen.appendChild(oBanner);
}
function removeKnockoutBanner(getId) {
	var oBanner = document.getElementById("knockoutBanner"+getScreenPlayerIndex(getId));
	if (oBanner)
		oBanner.parentNode.removeChild(oBanner);
}
function removeKnockoutHud() {
	for (var i=0;i<2;i++) {
		var oHud = document.getElementById("knockoutHud"+i);
		if (oHud)
			oHud.parentNode.removeChild(oHud);
		var oBanner = document.getElementById("knockoutBanner"+i);
		if (oBanner)
			oBanner.parentNode.removeChild(oBanner);
	}
}
