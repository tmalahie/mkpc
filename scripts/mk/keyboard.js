function releaseOverEvents() {
	var $overElts = document.querySelectorAll(":hover");
	for (var i=0;i<$overElts.length;i++) {
		var $overElt = $overElts[i];
		if ($overElt.onmouseout)
			$overElt.onmouseout();
	}
}
var hadInputDuringRace = true;
if (fInfos && fInfos.afk)
	hadInputDuringRace = false;
document.onkeydown = function(e) {
	if (!oPlayers.length) {
		var oScr = oContainers[0].childNodes[0];
		if (!oScr) return;
		if (document.activeElement && (document.activeElement.tabIndex >= 0) && !oScr.contains(document.activeElement))
			return;
		switch (e.key) {
		case "Enter":
			if (selectedOscrElt) {
				if (focusIndicator.parentNode === oScr)
					oScr.removeChild(focusIndicator);
				var isBack = selectedOscrElt.value === toLanguage("Back","Retour");
				releaseOverEvents();
				selectedOscrElt.click();
				selectedOscrElt = undefined;
				if (iSfx)
					playSoundEffect("musics/events/"+ (isBack ? "back" : "select") +".mp3");
			}
			break;
		case "_Back":
			var oBackButtons = oScr.querySelectorAll('input[type="Button"][value="'+toLanguage("Back","Retour")+'"]:not(:disabled)');
			for (var i=0;i<oBackButtons.length;i++) {
				var oBackButton = oBackButtons[i];
				var bounds = oBackButton.getBoundingClientRect();
				if (bounds.width > 0 && bounds.height > 0) {
					releaseOverEvents();
					oBackButton.click();
					if (iSfx)
						playSoundEffect("musics/events/back.mp3");
					break;
				}
			}
			break;
		}
		if (["ArrowUp","ArrowLeft","ArrowRight","ArrowDown"].indexOf(e.key) === -1) return;
		if (e.preventDefault)
			e.preventDefault();
		if (selectedOscrElt && !oScr.contains(selectedOscrElt))
			selectedOscrElt = undefined;
		var oButtons = [...oScr.querySelectorAll("*")].filter(elt => elt.onclick).filter(elt => !elt.disabled).filter(elt => !elt.dataset.noselect).filter(elt => {
			var bounds = elt.getBoundingClientRect();
			return (bounds.width) > 0 && (bounds.height) > 0;
		});
		var pos, rPos, dir, rDir, sign, uPos, vPos;
		switch (e.key) {
		case "ArrowUp":
			dir = "up";
			rDir = "down";
			pos = "top";
			rPos = "bottom";
			uPos = "left";
			vPos = "right";
			sign = -1;
			break;
		case "ArrowDown":
			dir = "down";
			rDir = "up";
			pos = "bottom";
			rPos = "top";
			uPos = "left";
			vPos = "right";
			sign = 1;
			break;
		case "ArrowLeft":
			dir = "left";
			rDir = "right";
			pos = dir;
			rPos = rDir;
			uPos = "top";
			vPos = "bottom";
			sign = -1;
			break;
		case "ArrowRight":
			dir = "right";
			rDir = "left";
			pos = dir;
			rPos = rDir;
			uPos = "top";
			vPos = "bottom";
			sign = 1;
			break;
		}
		if (selectedOscrElt) {
			var sRect = selectedOscrElt.getBoundingClientRect();
			var cRect = oScr.getBoundingClientRect();
			var minDist = Infinity, minButton;
			for (var i=0;i<oButtons.length;i++) {
				var oButton = oButtons[i];
				if (oButton === selectedOscrElt) continue;
				var oRect = oButton.getBoundingClientRect();
				var distX = (oRect[rPos] - sRect[pos])*sign;
				var distY = Math.max(oRect[uPos],sRect[uPos]) - Math.min(oRect[vPos],sRect[vPos]);
				if (distX < 0)
					distX += cRect.width;
				if (distY < 0) distY = 0;
				var dist = distX + 3*distY;
				if (dist < minDist) {
					minDist = dist;
					minButton = oButton;
				}
			}
			if (minButton)
				showFocusIndicator(oScr, minButton);
		}
		else {
			var maxPos = Infinity*sign;
			var maxButton;
			for (var i=0;i<oButtons.length;i++) {
				var oButton = oButtons[i];
				var oRect = oButton.getBoundingClientRect();
				if (oRect[rPos]*sign < maxPos*sign) {
					maxPos = oRect[rPos];
					maxButton = oButton;
				}
			}
			if (maxButton)
				showFocusIndicator(oScr, maxButton);
		}
	}
	if (onlineSpectatorId) {
		var res = handleSpectatorInput(e);
		if (res === false) {
			updateState(); resetRenderClock(); renderFrame(1);
		}
		return res;
	}
	var gameAction = getGameAction(e);
	if (gameAction)
		hadInputDuringRace = true;
	if (oPlayers[0]) {
		switch (gameAction) {
			case "up":
				oPlayers[0].speedinc = 1;
				var $decompte = document.getElementById("decompte0");
				if ($decompte.innerHTML > 1)
					updateEngineSound(carEngine2);
				return false;
			case "left":
				oPlayers[0].rotincdir = getMirrorFactor();
				return false;
			case "right":
				oPlayers[0].rotincdir = -getMirrorFactor();
				return false;
		}
	}
	if (oPlayers[1]) {
		switch (gameAction) {
			case "up_p2":
				oPlayers[1].speedinc = 1;
				break;
			case "left_p2":
				oPlayers[1].rotincdir = getMirrorFactor();
				break;
			case "right_p2":
				oPlayers[1].rotincdir = -getMirrorFactor();
		}
	}
}

var selectedOscrElt;
var focusIndicator;
function showFocusIndicator(oScr, oButton) {
	selectedOscrElt = oButton;
	var oRect = oButton.getBoundingClientRect();
	var cRect = oScr.getBoundingClientRect();
	if ($mkScreen.dataset.fs) {
		var fsRatio = oScr.scrollWidth / cRect.width;
		if (fsRatio) {
			oRect = {
				left: Math.round(oRect.left*fsRatio),
				top: Math.round(oRect.top*fsRatio),
				width: Math.round(oRect.width*fsRatio),
				height: Math.round(oRect.height*fsRatio),
			};
			cRect = {
				left: Math.round(cRect.left*fsRatio),
				top: Math.round(cRect.top*fsRatio),
				width: Math.round(cRect.width*fsRatio),
				height: Math.round(cRect.height*fsRatio),
			};
		}
	}
	if (!focusIndicator) {
		focusIndicator = document.createElement("div");
		focusIndicator.style.position = "absolute";
		focusIndicator.style.zIndex = 1;
		focusIndicator.style.backgroundColor = primaryColor;
		focusIndicator.style.opacity = 0.4;
		focusIndicator.style.pointerEvents = "none";
	}
	oScr.appendChild(focusIndicator);
	var paddingW = iScreenScale, paddingH = Math.round(iScreenScale/2);
	focusIndicator.style.left = (oRect.left - cRect.left - paddingW) +"px";
	focusIndicator.style.top = (oRect.top - cRect.top - paddingH) +"px";
	focusIndicator.style.width = (oRect.width + 2*paddingW) +"px";
	focusIndicator.style.height = (oRect.height + 2*paddingH) +"px";
	focusIndicator.style.borderRadius = paddingH +"px";

	if (iSfx)
		playSoundEffect("musics/events/move.mp3");
}


document.onkeyup = function(e) {
	if (onlineSpectatorId) return;
	var gameAction = getGameAction(e);
	if (oPlayers[0]) {
		switch (gameAction) {
			case "up":
				oPlayers[0].speedinc = 0;
				updateEngineSound(carEngine);
				break;
			case "left":
				oPlayers[0].rotincdir = 0;
				break;
			case "right":
				oPlayers[0].rotincdir = 0;
				break;
		}
	}
	if (oPlayers[1]) {
		switch (gameAction) {
			case "up_p2":
				oPlayers[1].speedinc = 0;
				break;
			case "left_p2":
				oPlayers[1].rotincdir = 0;
				break;
			case "right_p2":
				oPlayers[1].rotincdir = 0;
		}
	}
}

if (!String.prototype.startsWith) {
	String.prototype.startsWith = function(searchString, position) {
		position = position || 0;
    	return this.indexOf(searchString, position) === position;
	};
}
