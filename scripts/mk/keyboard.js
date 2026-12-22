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
		if (res === false)
			render();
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

function addButton(lettre, options) {
	var oButton = options.btn || document.createElement("button");
	oButton.style.textAlign = "center";
	oButton.style.padding = "0px";
	oButton.dataset.key = options.key;
	if (options.src) {
		oButton.className = "btn-img";
		var oImg = document.createElement("img");
		oImg.src = "images/vkeyboard/"+ options.src +".png";
		oImg.alt = lettre;
		oImg.style.pointerEvents = "none";
		oButton.appendChild(oImg);
	}
	else
		oButton.innerHTML = lettre;
	if ("touchstart" in options)
		oButton.ontouchstart = options.touchstart;
	else
		oButton.ontouchstart = onButtonTouch;
	if ("touchend" in options)
		oButton.ontouchend = options.touchend;
	else
		oButton.ontouchend = onButtonPress;
	if (!options.parent)
		options.parent = document.getElementById("virtualkeyboard");
	options.parent.appendChild(oButton);
	return oButton;
}
function addButtonLegacy(lettre, key, x, y, w, h, fs) {
	var virtualButtonW = 60, virtualButtonH = 50;
	w = (w || 1)*virtualButtonW;
	h = (h || 1)*virtualButtonH;
	var oButton = document.createElement("button");
	oButton.style.position = "absolute";
	oButton.style.left = Math.round(x*virtualButtonW*1.2) + "px";
	oButton.style.top = Math.round(y*virtualButtonH*1.3) + "px";
	oButton.style.width = w + "px";
	oButton.style.height = h + "px";
	oButton.style.textAlign = "center";
	oButton.style.padding = "0px";
	if (fs)
		oButton.style.fontSize = fs+"px";
	oButton.innerHTML = lettre;
	oButton.dataset.key = key;
	oButton.ontouchstart = onButtonTouch;
	oButton.ontouchend = onButtonPress;
	document.getElementById("virtualkeyboard").appendChild(oButton);
	return oButton;
}

if (!String.prototype.startsWith) {
	String.prototype.startsWith = function(searchString, position) {
		position = position || 0;
    	return this.indexOf(searchString, position) === position;
	};
}
function isCustomPerso(playerName, opts) {
	if (!opts) opts = {};
	if (playerName.startsWith("cp-")) {
		if (!customPersos[playerName] || opts.forceReload) {
			cp[playerName] = [0.5,0.5,0.5,0.5];
			var defaultIc = PERSOS_DIR + playerName + "-ld.png";
			customPersos[playerName] = {
				"name": language ? "Deleted character":"Perso supprimé",
				"map": defaultIc,
				"podium": defaultIc,
				"music" : "mario"
			};
			xhr("getCP.php", "perso="+playerName+(opts.own ? "&own=1":""), function(res) {
				if (res == -1) {
					if (opts.callback)
						opts.callback(perso);
					return true;
				}
				if (!res)
					return false;
				var perso;
				try {
					perso = JSON.parse(res);
				}
				catch (e) {
					return false;
				}
				cp[playerName][0] = perso.acceleration;
				cp[playerName][1] = perso.speed;
				cp[playerName][2] = perso.handling;
				cp[playerName][3] = perso.mass;
				customPersos[playerName] = perso;
				if (opts.callback)
					opts.callback(perso);
				return true;
			});
		} else if (opts.callback)
			opts.callback(perso);
		return true;
	}
	return false;
}
function getWinnerSrc(playerName) {
	if (isCustomPerso(playerName))
		return customPersos[playerName].podium;
	return "images/winners/w_"+ playerName +".png";
}
function getEndingSrc(playerName) {
	if (isCustomPerso(playerName))
		playerName = customPersos[playerName].music;
	if (baseCp0[playerName])
		return "musics/endings/ending_"+playerName+".mp3";
	return playerName;
}
function getStarSrc(playerName) {
	if (isCustomPerso(playerName))
		return PERSOS_DIR + playerName + "-star.png";
	return "images/star/star_" + playerName +".png";
}
function getSpriteSrc(playerName) {
	if (isCustomPerso(playerName))
		return PERSOS_DIR + playerName + ".png";
	return "images/sprites/sprite_" + playerName +".png";
}
function loadCustomOffroadProfile(id, lMap, customKey) {
	function apply(data) {
		if (!lMap.customOffroadProfiles) return;
		if (data && data.profile) {
			var p = data.profile;
			lMap.customOffroadProfiles[customKey] = {
				id: data.id,
				name: data.name,
				strength: (p.strength != null) ? p.strength : 1,
				slippery: !!p.slippery,
				slipperyFactor: p.slipperyFactor,
				drifting: !!p.drifting,
				billBoost: (p.billBoost !== false),
				affectsInvincible: !!p.affectsInvincible
			};
		}
	}
	var cached = customOffroadData[id];
	if (cached) {
		if (cached.data !== undefined) {
			apply(cached.data);
			return;
		}
		cached.callbacks.push(apply);
		return;
	}
	customOffroadData[id] = {callbacks: [apply]};
	xhr("getOffroadProfile.php?id="+id, null, function(res) {
		var data;
		try { data = JSON.parse(res); } catch (e) { data = null; }
		customOffroadData[id].data = data;
		var cbs = customOffroadData[id].callbacks;
		for (var i=0;i<cbs.length;i++) cbs[i](data);
		cbs.length = 0;
		return true;
	});
}
function getCustomDecorData(customData,callback) {
	var id = customData.id, type = customData.type;
	var retreivingData = false;
	if (customDecorData[id]) {
		if (customDecorData[id].data !== undefined) {
			callback(customDecorData[id].data);
			return;
		}
		retreivingData = true;
	}
	else {
		customDecorData[id] = {
			callbacks: []
		};
	}
	customDecorData[id].callbacks.push(callback);
	if (retreivingData) return;
	xhr("getDecorData.php?id="+id+"&full", null, function(res) {
		var data;
		try {
			data = JSON.parse(res);
		}
		catch (e) {
			data = {
				"id":id,
				"hd":"images/sprites/sprite_"+type+".png",
				"map":"images/map_icons/"+type+".png",
				"size":{"hd":{"w":32,"h":32}},
				"original_size":{"hd":{"w":32,"h":32}}
			};
			if (type.startsWith("assets/"))
				data.hd = data.map;
		};
		customDecorData[id].data = data;
		var customDecorCallbacks = customDecorData[id].callbacks;
		for (var i=0;i<customDecorCallbacks.length;i++)
			customDecorData[id].callbacks[i](data);
		customDecorCallbacks.length = 0;
		return true;
	});
}
function getMapIcSrc(playerName) {
	if (isCustomPerso(playerName))
		return customPersos[playerName].map;
	return "images/map_icons/"+ playerName +".png";
}
function getMapSelectorSrc(i) {
	return isCup ? oMaps[aAvailableMaps[i]].icon : "images/selectors/select_" + aAvailableMaps[i] + ".png";
}
function getMapId(oMap) {
	var res = simplified ? oMap.id : oMap.map;
	if (res == undefined) res = -1;
	return res;
}

