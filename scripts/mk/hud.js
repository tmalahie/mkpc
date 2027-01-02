var $speedometers = [], $speedometerVals = [];

var oLapTimeDiv;

function showTimer(timeMS) {
	setTimerDisplay(timeStr(timeMS));
}
function showRaceTimer(timeMS) {
	var countdown = getChallengeCountdown(timeMS);
	if (!countdown) {
		showTimer(timeMS);
		return;
	}
	setTimerDisplay(timeStr(countdown.timeLeftMS), countdown.state);
}
function showElapsedTimerAfterCountdown() {
	var timeMS = getActualGameTimeMS();
	if (getChallengeCountdown(timeMS))
		showTimer(timeMS);
}
var timerStateClasses = {
	"expired": "timer-expired",
	"reached": "timer-reached"
};
function setTimerDisplay(tps, state) {
	for (var i=0;i<strPlayer.length;i++) {
		var oTemps = timerElements[i];
		oTemps.textContent = tps;
		for (var key in timerStateClasses)
			oTemps.classList.toggle(timerStateClasses[key], key === state);
	}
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
var itemHudElements = [];
function updateObjHud(ID) {
	var oKart = aKarts[ID];
	var hud = itemHudElements[ID];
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
		var img = hud.roulettes[i].itemImg;
		hud.scrollers[i].style.visibility = isRoulette ? "visible" : "hidden";
		if (isArme) {
			img.alt = oArme;
			img.src = 'images/items/'+oArme+'.png'+(oArme==='poison'||oArme==='carapacerouge' ? '?reload=1':'');
			img.style.display = "";
		} else {
			img.style.display = "none";
		}
	}
	var oScroller = hud.scrollers[0];
	var oObjet = hud.objet;
	var oScrollPadding = 1;
	if (oKart.stash) {
		hud.reserve.style.visibility = "visible";
		oObjet.style.left = Math.round(iScreenScale*3) +"px";
		oObjet.style.top = Math.round(iScreenScale*3) +"px";
		oScroller.style.left = Math.round(iScreenScale*3) +"px";
		oScroller.style.top = Math.round(iScreenScale*3 + iScreenScale*oScrollPadding) +"px";
	}
	else {
		hud.reserve.style.visibility = "hidden";
		oObjet.style.left = Math.round(iScreenScale) +"px";
		oObjet.style.top = Math.round(iScreenScale) +"px";
		oScroller.style.left = iScreenScale +"px";
		oScroller.style.top = Math.round(iScreenScale + iScreenScale*oScrollPadding) +"px";
	}
}
function updateItemCountdownHud(ID, progress) {
	var $countdown = itemHudElements[ID] && itemHudElements[ID].countdown;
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
function updateSpeedometer(getId, aPosX, aPosY) {
    var $val = $speedometerVals[getId];
    if (!$val) return;
    var oKart = aKarts[getId];
    var speedString;
    if (oKart.tombe) {
        speedString = "0.0";
    } else {
        var dx = oKart.x - aPosX, dy = oKart.y - aPosY;
		var tenths = Math.round(Math.sqrt(dx*dx + dy*dy) * 100);
		var intPart = Math.floor(tenths / 10);
		var dec = tenths % 10;
		speedString = (oKart.speed < 0 ? "-" : "") + intPart + '.' + dec;
    }

    if ($val.textContent !== speedString) {
        $val.textContent = speedString;
    }
}
