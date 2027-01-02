var gameSettings;
var ctrlSettings;
var assetKeys = ["oils","pivots","pointers", "flippers","bumpers","flowers"];
function loadMap() {
	if (typeof MK_DEV !== "undefined" && MK_DEV) mkDevLog("screen", {name: "loading", map: oMap.ref});
	applyKnockoutLaps();
	gameSettings = localStorage.getItem("settings");
	gameSettings = gameSettings ? JSON.parse(gameSettings) : {};
	ctrlSettings = localStorage.getItem("settings.ctrl");
	ctrlSettings = ctrlSettings ? JSON.parse(ctrlSettings) : {};
	bLegacyEngine = webGLContextUnrecoverable || (localStorage.getItem("settings.engine") === "canvas");
	if (isMobile()) {
		if (ctrlSettings.autoacc === undefined)
			ctrlSettings.autoacc = 1;
		if (ctrlSettings.vitem === undefined)
			ctrlSettings.vitem = 1;
	}

	if (gameSettings.rtime) {
		var lastFrameTime;
		var frameTimeDelay;
		function regularCycle() {
			var currentFrameTime = new Date().getTime();
			frameTimeDelay += currentFrameTime-lastFrameTime - SPF;
			if (frameTimeDelay < 0)
				frameTimeDelay = 0;
			else if (frameTimeDelay > SPF)
				frameTimeDelay = SPF;
			lastFrameTime = currentFrameTime;
			cycleHandler = setTimeout(regularCycle, SPF-frameTimeDelay);
			runOneFrame();
		}
		cycle = function() {
			frameTimeDelay = SPF;
			lastFrameTime = new Date().getTime();
			regularCycle();
		};
	}

	if (strPlayer.length > 1)
		updateCtnFullScreen(false);
	formulaire.dataset.disabled = 1;

	iTeamPlay = isTeamPlay();
	aTracksHist.push(1 + aAvailableMaps.indexOf("map"+oMap.ref));
	iRaceCount++;

	setSRest();
	document.body.style.cursor = "progress";
	for (var i=0;i<strPlayer.length;i++) {
		var	iScreenMore = i*(iWidth*iScreenScale+2);

		var hudScreen = document.createElement("div");
		hudScreen.style.position = "absolute";
		hudScreen.style.left = oContainers[i].style.left;
		hudScreen.style.top = oContainers[i].style.top;
		hudScreen.style.width = iWidth*iScreenScale +"px";
		hudScreen.style.height = iHeight*iScreenScale +"px";

		var oTemps = document.createElement("div");
		oTemps.id = "temps"+i;
		oTemps.style.right = Math.round(iScreenScale*0.6+1) +"px";
		oTemps.style.top = Math.round(iScreenScale*0.4+3) +"px";
		oTemps.style.fontSize = Math.round(iScreenScale*2.4) +"px";
		var shadowShift = Math.round(iScreenScale/8) +"px";
		var shadowShift2 = Math.round(iScreenScale/4) +"px";
		oTemps.style.textShadow = "-"+shadowShift2+" 0 black, 0 "+shadowShift2+" black, "+shadowShift2+" 0 black, 0 -"+shadowShift2+" black, -"+shadowShift+" -"+shadowShift+" black, -"+shadowShift+" "+shadowShift+" black, "+shadowShift+" -"+shadowShift+" black, "+shadowShift+" "+shadowShift+" black";
		hudScreen.appendChild(oTemps);
		timerElements[i] = oTemps;

		var oCompteur = document.createElement("div");
		oCompteur.id = "compteur"+i;
		oCompteur.style.left = Math.round(iScreenScale/2) +"px";
		oCompteur.style.bottom = ((course != "BB") ? Math.round(iScreenScale/4) : Math.round(iScreenScale/4)) +"px";
		oCompteur.style.fontSize = Math.round(iScreenScale*2.4) +"px";
		if (!pause || !fInfos.replay) {
			if (course != "BB") {
				oCompteur.innerHTML = '<div></div><div class="glow"></div>';
				var oCompteurDivs = oCompteur.querySelectorAll("div");
				for (var j=0;j<oCompteurDivs.length;j++) {
					oCompteurDivs[j].style.height = Math.round(iScreenScale*2.4) +"px";
					oCompteurDivs[j].innerHTML = "<div>"+ (oMap.sections ? "SECTION":toLanguage("LAP","TOUR")) + ' <span class="tour">1</span>/'+ oMap.tours +"</div>";
					if (!j) {
						var shadowShift = Math.round(iScreenScale/8) +"px";
						var shadowShift2 = Math.round(iScreenScale/4) +"px";
						oCompteurDivs[j].style.textShadow = "-"+shadowShift2+" 0 black, 0 "+shadowShift2+" black, "+shadowShift2+" 0 black, 0 -"+shadowShift2+" black, -"+shadowShift+" -"+shadowShift+" black, -"+shadowShift+" "+shadowShift+" black, "+shadowShift+" -"+shadowShift+" black, "+shadowShift+" "+shadowShift+" black";
					}
				}
			}
			else {
				var oTeam = aTeams[i];
				if (oTeam == null) oTeam = -1;
				updateBalloonHud(oCompteur,{reserve:4,team:oTeam});
			}
		}
		hudScreen.appendChild(oCompteur);

		var oObjet = document.createElement("div");
		oObjet.id = "objet"+i;
		oObjet.className = "itemWheel";
		if (!pause || !fInfos.replay) {
			oObjet.style.left = Math.round(iScreenScale) +"px";
			oObjet.style.top = Math.round(iScreenScale) +"px";
			oObjet.style.width = Math.round(iScreenScale * 26/3) +"px";
			oObjet.style.height = Math.round(iScreenScale * 18/3) +"px";
			oObjet.style.visibility = "visible";
		}
		var oMainRoulette = document.createElement("div");
		oMainRoulette.id = "roulette"+i;
		oMainRoulette.className = "itemChamber";
		var oItemImg = document.createElement("img");
		oItemImg.className = "pixelated";
		oItemImg.style.display = "none";
		oItemImg.style.height = Math.round(iScreenScale*4) +"px";
		oMainRoulette.appendChild(oItemImg);
		oMainRoulette.itemImg = oItemImg;
		oObjet.appendChild(oMainRoulette);
		var oCountdown = document.createElement("div");
		oCountdown.id = "countdown"+i;
		oCountdown.style.position = "absolute";
		oCountdown.style.opacity = 0.8;
		oCountdown.style.width = Math.round(iScreenScale*6.6) +"px";
		oCountdown.style.height = Math.round(iScreenScale*4.2) +"px";
		oCountdown.style.border = "solid "+ Math.round(iScreenScale*0.75) +"px "+ primaryColor;
		oCountdown.style.borderRadius = Math.round(iScreenScale*1.75) +"px";
		oCountdown.style.display = "none";
		oObjet.appendChild(oCountdown);
		hudScreen.appendChild(oObjet);

		var oReserve = document.createElement("div");
		oReserve.id = "reserve"+i;
		oReserve.className = "itemWheel";
		if (!pause || !fInfos.replay) {
			oReserve.style.left = Math.round(iScreenScale*0.75) +"px";
			oReserve.style.top = Math.round(iScreenScale) +"px";
			oReserve.style.width = Math.round(iScreenScale * 26/5) +"px";
			oReserve.style.height = Math.round(iScreenScale * 18/5) +"px";
			oReserve.style.visibility = "hidden";
		}
		var oReserveRoulette = document.createElement("div");
		oReserveRoulette.id = "roulette2"+i;
		oReserveRoulette.className = "itemChamber";
		var oItemImg = document.createElement("img");
		oItemImg.className = "pixelated";
		oItemImg.style.display = "none";
		oItemImg.style.height = Math.round(iScreenScale*2.5) +"px";
		oReserveRoulette.appendChild(oItemImg);
		oReserveRoulette.itemImg = oItemImg;
		oReserve.appendChild(oReserveRoulette);
		hudScreen.appendChild(oReserve);

		var lakitu = document.createElement("div");
		lakitu.id = "lakitu"+i;
		lakitu.className = "pixelated";
		lakitu.innerHTML = "<div></div>";
		lakitu.style.width = iScreenScale * 9 +"px";
		lakitu.style.height = Math.round(iScreenScale*6.6) +"px";
		lakitu.style.fontSize = Math.round(iScreenScale*2.3) +"px";
		hudScreen.appendChild(lakitu);
		var infoPlace = document.createElement("div");
		infoPlace.id = "infoPlace"+i;
		infoPlace.style.right = Math.round(iScreenScale*0.7) +"px";
		infoPlace.style.bottom = Math.round(iScreenScale*0.05) +"px";
		infoPlace.style.fontSize = iScreenScale * 8 +"px";
		hudScreen.appendChild(infoPlace);
		var oInfos = document.getElementById("infos"+i);
		if (!oInfos) {
			oInfos = document.getElementById("infos0").cloneNode(true);
			oInfos.id = "infos"+i;
			$mkScreen.appendChild(oInfos);
		}
		oInfos.style.left = (10+iScreenMore) +"px";
		oInfos.style.top = (10*iScreenScale) +"px";
		oInfos.style.width = (iWidth*iScreenScale) +"px";
		oInfos.style.textAlign = "center";
		oInfos.style.display = "";
		oInfos.style.pointerEvents = "none";

		var oStarter = document.createElement("div");
		oStarter.id = "decompte"+i;
		oStarter.style.left = "0px";
		oStarter.style.top = (10*iScreenScale-7) +"px";
		oStarter.style.width = (iWidth*iScreenScale) +"px";
		oStarter.style.fontSize = iScreenScale*16 +"px";
		oStarter.style.textStroke = oStarter.style.WebkitTextStroke = oStarter.style.MozTextStroke = Math.round(iScreenScale/4) +"px "+ primaryColor;
		oStarter.style.visibility = "hidden";
		oStarter.innerHTML = '3';
		hudScreen.appendChild(oStarter);

		var oScroller = document.getElementById("scroller").cloneNode(true);
		oScroller.id = "scroller"+i;
		oScroller.className = "itemScroller";
		var oScrollPadding = 1;
		oScroller.style.left = iScreenScale +"px";
		oScroller.style.top = Math.round(iScreenScale + iScreenScale*oScrollPadding) +"px";
		oScroller.style.width = Math.round(iScreenScale * 26/3) +"px";
		oScroller.style.height = Math.round(iScreenScale * 18/3 - iScreenScale*2*oScrollPadding) +"px";
		oScroller.style.lineHeight = iScreenScale +"px";
		var lObjet = Math.round(iScreenScale*4);
		for (var j=0;j<oScroller.getElementsByClassName("aObjet").length;j++)
			oScroller.getElementsByClassName("aObjet")[j].style.height = lObjet +"px";
		hudScreen.appendChild(oScroller);

		var oScroller2 = document.getElementById("scroller").cloneNode(true);
		oScroller2.id = "scroller2"+i;
		oScroller2.className = "itemScroller";
		oScrollPadding = 0.6;
		oScroller2.style.left = Math.round(iScreenScale*0.75) +"px";
		oScroller2.style.top = Math.round(iScreenScale + iScreenScale*oScrollPadding) +"px";
		oScroller2.style.width = Math.round(iScreenScale * 26/5) +"px";
		oScroller2.style.height = Math.round(iScreenScale * 18/5 - iScreenScale*2*oScrollPadding) +"px";
		oScroller2.style.lineHeight = iScreenScale +"px";
		lObjet = Math.round(iScreenScale*2.5);
		for (var j=0;j<oScroller2.getElementsByClassName("aObjet").length;j++)
			oScroller2.getElementsByClassName("aObjet")[j].style.height = lObjet +"px";
		hudScreen.appendChild(oScroller2);

		$mkScreen.appendChild(hudScreen);

		hudScreens[i] = hudScreen;
		var rTurner = oScroller.getElementsByTagName("div")[0];
		var rTurner2 = oScroller2.getElementsByTagName("div")[0];
		rTurner.dataset = rTurner.dataset || {};
		rTurner2.dataset = rTurner2.dataset || {};
		rTurner.dataset.h = oScroller.getElementsByClassName("aObjet").length * Math.round(iScreenScale*4);
		rTurner2.dataset.h = oScroller2.getElementsByClassName("aObjet").length * Math.round(iScreenScale*2.5);
		itemHudElements[i] = {
			roulettes: [oMainRoulette, oReserveRoulette],
			scrollers: [oScroller, oScroller2],
			turners: [rTurner, rTurner2],
			objet: oObjet,
			reserve: oReserve,
			countdown: oCountdown
		};

		if (onlineSpectatorId) {
			oTemps.style.display = "none";
			oScroller.style.display = "none";
			oScroller2.style.display = "none";
			oObjet.style.display = "none";
			oReserve.style.display = "none";
		}
		else if (gameSettings.spd) {
			var $speedometer = document.createElement("div");
			$speedometer.className = "speedometer";
			$speedometer.style.right = Math.round(iScreenScale*0.85) +"px";
			$speedometer.style.top = Math.round(iScreenScale*3.2) +"px";
			$speedometer.style.fontSize = Math.round(iScreenScale*1.9) +"px";
			$speedometer.style.visibility = "hidden";
			var $speedometerVal = document.createElement("span");
			$speedometerVal.innerHTML = "-.-";
			$speedometer.appendChild($speedometerVal);
			var $speedometerUnit = document.createElement("span");
			$speedometerUnit.innerHTML = " km/h";
			$speedometer.appendChild($speedometerUnit);
			hudScreen.appendChild($speedometer);

			$speedometers.push($speedometer);
			$speedometerVals.push($speedometerVal);
		}
	}

	oChallengeCpts = document.createElement("div");
	oChallengeCpts.id = "challenge-cpts";
	oChallengeCpts.style.right = Math.round(iScreenScale*0.85) +"px";
	oChallengeCpts.style.top = Math.round(iScreenScale*($speedometers.length ? 5.5 : 3.2)) +"px";
	oChallengeCpts.style.fontSize = Math.round(iScreenScale*1.9) +"px";
	oChallengeCpts.style.visibility = "hidden";
	hudScreen.appendChild(oChallengeCpts);

	initMap();

	removeMenuMusic();
	if (bMusic && !isOnline)
		loadMapMusic();
}
function getShapeType(oBox) {
	if ("number" === typeof(oBox[0]))
		return "rectangle";
	return "polygon";
}
function classifyByShape(shapes, callback) {
	var res = {rectangle:[],polygon:[]};
	for (var i=0;i<shapes.length;i++) {
		var shapeType = getShapeType(shapes[i]);
		if (callback) callback(i,res[shapeType].length, shapeType);
		res[shapeType].push(shapes[i]);
	}
	return res;
}
function processZoneMeta(zoneMeta) {
	if (!zoneMeta) return;
	if (zoneMeta.minHeight)
		zoneMeta.minHeight = zoneMeta.minHeight * jumpHeight0;
	if (zoneMeta.maxHeight)
		zoneMeta.maxHeight = zoneMeta.maxHeight * jumpHeight0;
}
var foreachLMap = function(callback) {
	// Can be overriden, see lapOverrides
	callback(oMap,oMap,0);
}
var foreachDMap = function(_lMap,pMap,f) {
	// Can be overriden, see lapOverrides
	f(pMap);
}
var getCurrentLMap = function() {
	// Can be overriden, see lapOverrides
	return oMap;
};
var getCurrentLapId = function() {
	// Can be overriden, see lapOverrides
	return 0;
};
var lapInteractionsDisabled = function() {
	// Can be overriden, see lapOverrides
	return false;
}
var itemInteractionsDisabled = function() {
	// Can be overriden, see lapOverrides
	return false;
}
var getItemCollisionLap = function() {
	return 0;
}
var isOverrideActive = function() {
	return false;
}
function initMap() {
	oMap.conditionOverrides = [];
	lMaps = [oMap];
	pMaps = [oMap];
	if (oMap.lapOverrides) {
		var mapOverrides = oMap.lapOverrides;
		var lapOverrides = [];
		var conditionPayloadIds = [];
		var overridesReachability = [];
		function isOverrideReachable(i) {
			if (overridesReachability[i] !== undefined)
				return overridesReachability[i];
			overridesReachability[i] = true;
			var lapOverride = mapOverrides[i];
			var res = true;
			if (lapOverride.challenge !== undefined)
				res = !!(clSelected && clSelected.id === lapOverride.challenge);
			else if (lapOverride.requiredOverrides) {
				for (var j=0;j<lapOverride.requiredOverrides.length;j++) {
					var requiredId = lapOverride.requiredOverrides[j]-1;
					if (mapOverrides[requiredId] && !isOverrideReachable(requiredId)) {
						res = false;
						break;
					}
				}
			}
			overridesReachability[i] = res;
			return res;
		}
		for (var i=0;i<mapOverrides.length;i++) {
			var lapOverride = mapOverrides[i];
			if (lapOverride.lap === undefined && lapOverride.challenge === undefined && !isOverrideReachable(i))
				continue;
			if (lapOverride.challenge !== undefined) {
				if (clSelected && clSelected.id === lapOverride.challenge) {
					oMap.conditionOverrides.push(lapOverride);
					conditionPayloadIds.push(i+1);
				}
				var creationChallenges = challenges.track[oMap.map];
				if (creationChallenges) {
					var challengesList = creationChallenges.list;
					for (var j=0;j<challengesList.length;j++) {
						if (challengesList[j].id === lapOverride.challenge)
							challengesList[j].isOverride = true;
					}
				}
				continue;
			}
			if (lapOverride.lap !== undefined) {
				var prevId = lMaps.length-1;
				// `cp` is where this override starts, it isn't inherited like the content of the track
				lMaps.push(Object.assign({}, lMaps[prevId], { cp: undefined }, lapOverride));
				pMaps.push(Object.assign({}, lapOverride));
				lapOverrides.push(lapOverride);
			}
			else {
				if (lapOverride.zone) {
					lapOverride.zone = classifyByShape(lapOverride.zone);
					processZoneMeta(lapOverride.zoneMeta);
				}
				if (lapOverride.endZone) {
					lapOverride.endZone = classifyByShape(lapOverride.endZone);
					processZoneMeta(lapOverride.endZoneMeta);
				}
				oMap.conditionOverrides.push(lapOverride);
				conditionPayloadIds.push(i+1);
			}
		}
		oMap.conditionPayloadIds = conditionPayloadIds;
		oMap.lapOverrides = lapOverrides;
		var sMaps = [];
		for (var i=0;i<lMaps.length;i++)
			sMaps.push(Object.assign({}, lMaps[i]));
		var subOverridesCallbacks = [];
		var subDecorOverrides = [];
		foreachLMap = function(callback, opts) {
			for (var i=0;i<lMaps.length;i++)
				callback(lMaps[i],pMaps[i],i);
			if (!opts) {
				opts = {
					subOverrides: true
				}
			}
			if (opts.subOverrides && oMap.conditionOverrides.length)
				subOverridesCallbacks.push(callback);
		}
		foreachDMap = function(lMap,pMap,f) {
			f(pMap);
			var lapId = lMaps.indexOf(lMap);
			for (var k=lapId+1;k<lMaps.length;k++) {
				var nMap = lMaps[k];
				if (nMap === lMap) continue;
				if (nMap.decor !== lMap.decor) continue;
				f(nMap, pMaps[k]);
			}
			if (oMap.conditionOverrides.length) {
				subDecorOverrides.push({
					decor: lMap.decor,
					callback: f
				});
			}
		}
		getCurrentLMap = function(l) {
			if (l >= lMaps.length) l = lMaps.length-1;
			return lMaps[l] || oMap;
		}
		var _getCurrentLapId = function(oKart) {
			var tours = oKart.tours-1, cp = oKart.demitours;
			if (oMap.sections) {
				if (cp >= oMap.checkpoint.length - 1)
					cp = -1;
			}
			for (var i=0;i<lapOverrides.length;i++) {
				var lapOverride = lapOverrides[i];
				if (lapOverride.lap > tours) return i;
				if (lapOverride.lap === tours) {
					if (lapOverride.cp > cp) return i;
				}
			}
			return lapOverrides.length;
		}
		function initSubOverrides(lapId, conditionOverrides, conditionOverridesHash, warmup) {
			var prevLap = getCurrentLMap(lapId);
			if (!prevLap.subOverrides)
				prevLap.subOverrides = {};
			var res = prevLap.subOverrides[conditionOverridesHash];
			if (res !== undefined) return res;

			res = lMaps.length;
			var lMap = Object.assign({ parentOverrideId: lapId, conditionOverrideIds: conditionOverrides.slice() }, sMaps[lapId]);
			var pMap = {};
			for (var i=0;i<conditionOverrides.length;i++) {
				var oId = conditionOverrides[i];
				var lapOverride = oMap.conditionOverrides[oId];
				Object.assign(lMap, lapOverride);
				if (warmup)
					Object.assign(pMap, lapOverride);
			}
			for (var i=0;i<subOverridesCallbacks.length;i++)
				subOverridesCallbacks[i](lMap,pMap, res);
			for (var i=0;i<subDecorOverrides.length;i++) {
				var dOverride = subDecorOverrides[i];
				if (dOverride.decor === lMap.decor)
					dOverride.callback(lMap,pMap);
			}
			lMaps.push(lMap);
			pMaps.push(pMap);
			initDisabledInteractions();

			prevLap.subOverrides[conditionOverridesHash] = res;
			return res;
		}
		getCurrentLapId = function(oKart) {
			if (oKart._lapOverrideCache && oKart._lapOverrideCache.tours === oKart.tours && oKart._lapOverrideCache.cp === oKart.demitours && oKart._lapOverrideCache.coh === oKart.conditionOverridesHash)
				return oKart._lapOverrideCache.lapId;
			var lapId = _getCurrentLapId(oKart);
			if (oKart.conditionOverridesHash) {
				lapId = initSubOverrides(lapId, oKart.conditionOverrides,oKart.conditionOverridesHash);
				return lapId;
			}
			if (oKart.sprite) {
				oKart._lapOverrideCache = {
					tours: oKart.tours,
					cp: oKart.demitours,
					coh: oKart.conditionOverridesHash,
					lapId: lapId
				};
			}
			return lapId;
		}
		function initDisabledInteractions() {
			var _disabledLapsInteractions = {};
			var allOverrides = [{}].concat(mapOverrides);
			function getAllOverridesIds(i) {
				var lMap = lMaps[i];
				var lapIds = [];
				if (lMap.parentOverrideId !== undefined) {
					lapIds.push(lMap.parentOverrideId);
					for (var j=0;j<lMap.conditionOverrideIds.length;j++)
						lapIds.push(conditionPayloadIds[lMap.conditionOverrideIds[j]]);
				}
				else
					lapIds.push(i);
				return lapIds;
			}
			for (var i=0;i<lMaps.length;i++) {
				var disabledLapInteractions = {};
				var lapIds = getAllOverridesIds(i);
				for (var k=0;k<lapIds.length;k++) {
					var lapId = lapIds[k];
					var lapInteractions = allOverrides[lapId].lapInteractions;
					if (lapInteractions) {
						for (var j=0;j<lMaps.length;j++) {
							var disabled = true;
							var lapIds2 = getAllOverridesIds(j);
							for (var l=0;l<lapIds2.length;l++) {
								var lapId2 = lapIds2[l];
								if ((lapId === lapId2) || lapInteractions.includes(lapId2)) {
									disabled = false;
									break;
								}
							}
							if (disabled)
								disabledLapInteractions[j] = true;
						}
					}
				}
				_disabledLapsInteractions[i] = disabledLapInteractions;
			}
			for (var i=0;i<pMaps.length;i++) {
				for (var j in _disabledLapsInteractions[i])
					_disabledLapsInteractions[j][i] = true;
			}
			if (Object.keys(_disabledLapsInteractions).length) {
				lapInteractionsDisabled = function(lap1,lap2) {
					return _disabledLapsInteractions[lap1] && _disabledLapsInteractions[lap1][lap2];
				};
				itemInteractionsDisabled = function(oBox) {
					return lapInteractionsDisabled(collisionLap, getItemCollisionLap(oBox));
				}
				getItemCollisionLap = function(oBox) {
					if (oBox.ailap >= 0) return oBox.ailap;
					return oBox.lapId;
				}
			}
		}
		initDisabledInteractions();

		if (oMap.conditionOverrides.length) {
			var initialConditionOverrides = [];
			for (var i=0;i<oMap.conditionOverrides.length;i++) {
				initSubOverrides(0, [i],i.toString(), true);
				if (oMap.conditionOverrides[i].challenge != null)
					initialConditionOverrides.push(i);
			}
			if (initialConditionOverrides.length) {
				oMap.initialConditionOverrides = initialConditionOverrides;
				oMap.initialConditionOverridesHash = initialConditionOverrides.join(",");
				initSubOverrides(0, initialConditionOverrides, oMap.initialConditionOverridesHash, true);
			}
		}
		isOverrideActive = function(oKart, i) {
			var lapOverride = i ? mapOverrides[i-1] : { lap: 1 };
			if (!lapOverride) return false;
			if (lapOverride.lap !== undefined) {
				var lapId = getCurrentLapId(oKart);
				if (lapId === i) return true;
				var lMap = getCurrentLMap(lapId);
				if (lMap.parentOverrideId === i) return true;
				return false;
			}
			else if (lapOverride.challenge !== undefined) {
				return !!(clSelected && clSelected.id === lapOverride.challenge);
			}
			else {
				return oKart.conditionOverrides && oKart.conditionOverrides.some(function(i) {
					return oMap.conditionOverrides[i] === lapOverride;
				});
			}
		}
	}
	if (clSelected) {
		var challengeData = clSelected.data;
		var chRules = listChallengeRules(challengeData);
		for (var j=0;j<chRules.length;j++) {
			var rule = chRules[j];
			if (challengeRules[rule.type].preinitSelected)
				challengeRules[rule.type].preinitSelected(rule);
		}
	}
	oMap.maxCheckpoints = 0;
	oMap.minCheckpoints = Infinity;
	foreachLMap(function(lMap,pMap, lapId) {
		var isMain = (lMap === oMap);
		lMap.mapImg = oMap.mapImg;
		var mapSrc = isCup ? (complete ? lMap.img:"mapcreate.php"+ lMap.map):"images/maps/map"+lMap.map+"."+lMap.ext;
		if (lMap.parentOverrideId !== undefined) {
			var olMap = lMaps.find(function(lMap2) {
				if (!lMap2.mapImgPromise) return false;
				var mapSrc2 = isCup ? (complete ? lMap2.img:"mapcreate.php"+ lMap2.map):"images/maps/map"+lMap2.map+"."+lMap2.ext;
				return mapSrc === mapSrc2;
			});
			if (olMap) {
				lMap.mapImg = olMap.mapImg;
				olMap.mapImgPromise.then(function(mapImg) {
					lMap.mapImg = mapImg;
				});
				return;
			}
		}
		if (!isMain && !pMap.img)
			return;
		var oMapImg;
		function handleMapLoad(callback) {
			lMap.mapImg = oMapImg;
			if (lMaps[lapId].parentOverrideId === undefined) {
				for (var nLapId=lapId+1;nLapId<lMaps.length;nLapId++) {
					if (pMaps[nLapId].img) break;
					if (lMaps[nLapId].lap === undefined) break;
					lMaps[nLapId].mapImg = oMapImg;
				}
			}
			callback(oMapImg);
		}
		lMap.mapImgPromise = new Promise(function(resolve) {
			if (lMap.ext ? ("gif" === lMap.ext) : mapSrc.match(/\.gif$/g)) {
				if (gameSettings.nogif) {
					var oGif = new Image();
					if (isMain)
						lMap.mapImg = oGif;
					oGif.onload = function() {
						prepareMapImg(oGif, function(oPreparedImg) {
							if (oPreparedImg === oGif) {
								oMapImg = document.createElement("canvas");
								oMapImg.width = oGif.naturalWidth;
								oMapImg.height = oGif.naturalHeight;
								var oMapCtx = oMapImg.getContext("2d");
								oMapCtx.drawImage(oGif, 0,0);
							}
							else
								oMapImg = oPreparedImg;
							if (isMain) {
								replaceMapImg(oGif, oMapImg);
								resolve(oMapImg);
								startGame();
							}
							else
								handleMapLoad(resolve);
						});
					};
					loadImageWithCorsProxyFallback(oGif, mapSrc);
				}
				else {
					oMapImg = GIF();
					oMapImg.getFactor = getMapImgFactor;
					if (isMain) {
						lMap.mapImg = oMapImg;
						oMapImg.onloadone = startGame;
						oMapImg.onloadall = function() {
							if (oPlanImg) oPlanImg.src = mapSrc;
							if (oPlanImg2) oPlanImg2.src = mapSrc;
						}
						resolve(oMapImg);
					}
					else {
						oMapImg.onloadone = function() {
							handleMapLoad(resolve);
						};
					}
					oMapImg.load(mapSrc);
				}
			}
			else {
				var oFullImg = new Image();
				oMapImg = oFullImg;
				if (isMain)
					lMap.mapImg = oFullImg;
				oFullImg.onload = function() {
					oFullImg.onload = null;
					prepareMapImg(oFullImg, function(oPreparedImg) {
						oMapImg = oPreparedImg;
						if (isMain) {
							replaceMapImg(oFullImg, oMapImg);
							resolve(oMapImg);
							startGame();
						}
						else
							handleMapLoad(resolve);
					});
				};
				loadImageWithCorsProxyFallback(oFullImg, mapSrc);
			}
		});
	});
	foreachLMap(function(lMap) {
		if (lMap.collision) {
			var collisionProps = {rectangle:{},polygon:{}};
			lMap.collision = classifyByShape(lMap.collision, lMap.collisionProps && function(i,j, shapeType) {
				collisionProps[shapeType][j] = lMap.collisionProps[i];
			});
			lMap.collisionProps = collisionProps;
		}
		if (lMap.pivots) {
			for (var i=0;i<lMap.pivots.length;i++) {
				var pivot = lMap.pivots[i][1];
				var x = pivot[0], y = pivot[1], w = Math.round(pivot[2]/2), h = Math.round(pivot[3]/2);
				lMap.collision.polygon.push([[x-w,y],[x,y-h],[x+w,y],[x,y+h]]);
			}
		}
		if (lMap.horspistes) {
			var nOffRoad = {};
			lMap.customOffroadProfiles = {};
			for (var type in lMap.horspistes) {
				nOffRoad[type] = classifyByShape(lMap.horspistes[type]);
				if (type.indexOf("custom-") === 0) {
					var customId = parseInt(type.slice(7), 10);
					lMap.customOffroadProfiles[type] = {};
					if (customId)
						loadCustomOffroadProfile(customId, lMap, type);
				}
			}
			lMap.horspistes = nOffRoad;
		}
		if (lMap.checkpoint) {
			lMap.checkpointCoords = lMap.checkpoint.map(function(oBox) {
				return getCheckpointCoords(oBox);
			});
		}
		else
			lMap.checkpointCoords = [];
		oMap.maxCheckpoints = Math.max(oMap.maxCheckpoints, lMap.checkpointCoords.length);
		oMap.minCheckpoints = Math.min(oMap.minCheckpoints, lMap.checkpointCoords.length);
		if (lMap.aipoints && !lMap.airoutesmeta) {
			lMap.airoutesmeta = {
				cpu: lMap.aipoints.length
			};
		}
		if (lMap.flowers) {
			for (var i=0;i<lMap.flowers.length;i++) {
				var flower = lMap.flowers[i][1];
				var x = flower[0], y = flower[1], w = Math.round(flower[2]/2), h = Math.round(flower[3]/2);
				lMap.horspistes.herbe.rectangle.push([x-w,y-w,2*w,2*h]);
			}
		}
		if (lMap.trous) {
			var nHoles = {};
			for (var i in lMap.trous) {
				var holes = {rectangle:[],polygon:[]};
				for (var j=0;j<lMap.trous[i].length;j++) {
					var hole = lMap.trous[i][j];
					if (hole.length == 6)
						hole = [[hole[0],hole[1],hole[2],hole[3]],[hole[4],hole[5]]];
					holes[getShapeType(hole[0])].push(hole);
				}
				nHoles[i] = holes;
			}
			if (lMap.extraHoles) {
				for (var k in lMap.extraHoles)
					nHoles[k] = classifyByShape(lMap.extraHoles[k]);
			}
			lMap.trous = nHoles;
		}
		if (lMap.flows) {
			var flows = {rectangle:[],polygon:[]};
			for (var i=0;i<lMap.flows.length;i++) {
				var flow = lMap.flows[i];
				flows[getShapeType(flow[0])].push(flow);
			}
			lMap.flows = flows;
		}
		if (lMap.accelerateurs) {
			lMap.accelerateurs = classifyByShape(lMap.accelerateurs);
			// New boxes, as the ones of the track are shared with the overrides that keep them
			lMap.accelerateurs.rectangle = lMap.accelerateurs.rectangle.map(function(oBox) {
				if (oBox[2])
					return [oBox[0],oBox[1],oBox[2]+1,oBox[3]+1];
				return [oBox[0],oBox[1],9,9];
			});
		}
		if (lMap.sauts) {
			var sauts = {rectangle:[],polygon:[]};
			for (var i=0;i<lMap.sauts.length;i++) {
				var oBox = lMap.sauts[i];
				var shapeType;
				if (typeof oBox[0] === "number") {
					shapeType = "rectangle";
					oBox = [oBox.slice(0,4),oBox[4]];
				}
				else {
					shapeType = getShapeType(oBox[0]);
					oBox = [oBox[0],oBox[1]]
				}
				if (!oBox[1]) {
					var oShape = oBox[0];
					var shapeW, shapeH;
					switch (shapeType) {
					case "rectangle":
						shapeW = oShape[2];
						shapeH = oShape[3];
						break;
					case "polygon":
						var minX = lMap.w*2, maxX = -lMap.w, minY = lMap.h*2, maxY = -lMap.h;
						for (var j=0;j<oShape.length;j++) {
							var oPoint = oShape[j];
							minX = Math.min(minX, oPoint[0]);
							maxX = Math.max(maxX, oPoint[0]);
							minY = Math.min(minY, oPoint[1]);
							maxY = Math.max(maxY, oPoint[1]);
						}
						shapeW = maxX - minX;
						shapeH = maxY - minY;
					}
					oBox[1] = (shapeW+shapeH)/45+1;
				}
				sauts[shapeType].push(oBox);
			}
			lMap.sauts = sauts;
		}
		if (lMap.cannons) {
			var cannons = {rectangle:[],polygon:[]};
			for (var i=0;i<lMap.cannons.length;i++) {
				var cannon = lMap.cannons[i];
				cannons[getShapeType(cannon[0])].push(cannon);
			}
			lMap.cannons = cannons;
		}
		if (lMap.teleports) {
			var teleports = {rectangle:[],polygon:[]};
			for (var i=0;i<lMap.teleports.length;i++) {
				var teleport = lMap.teleports[i];
				teleports[getShapeType(teleport[0])].push(teleport);
			}
			lMap.teleports = teleports;
		}
		if (lMap.elevators) {
			var elevators = {rectangle:[],polygon:[]};
			for (var i=0;i<lMap.elevators.length;i++) {
				var elevator = lMap.elevators[i];
				elevators[getShapeType(elevator[0])].push(elevator);
			}
			lMap.elevators = elevators;
		}
		if (lMap.sea) {
			var oWaves = lMap.sea.waves;
			lMap.sea.projections = [];
			for (var i=0;i<oWaves.length;i++) {
				var oWave1 = oWaves[i][0], oWave2 = oWaves[i][1];
				var oProjections = [];
				var lastInc = 0;
				var maxSkip = 3+Math.ceil(3*oWave2.length/oWave1.length);
				for (var j=0;j<oWave2.length;j++) {
					var ptX = oWave2[j][0], ptY = oWave2[j][1];
					var l;
					var minX, minY, minInc, minDist = Infinity;
					for (var k=0;k<oWave1.length;k++) {
						if ((k+oWave1.length-lastInc)%oWave1.length >= maxSkip) {
							if (k > lastInc) break;
							k = lastInc-1;
							continue;
						}
						var inc = k, inc2 = (k+1)%oWave1.length;
						l = projete(ptX,ptY, oWave1[inc][0],oWave1[inc][1],oWave1[inc2][0],oWave1[inc2][1]);
						if (l > 1) l = 1;
						if (l < 0) l = 0;
						var hX = oWave1[inc][0] + l*(oWave1[inc2][0] - oWave1[inc][0]), hY = oWave1[inc][1] + l*(oWave1[inc2][1]-oWave1[inc][1]);
						var d = (hX-ptX)*(hX-ptX) + (hY-ptY)*(hY-ptY);
						if (d < minDist) {
							minDist = d;
							minX = hX;
							minY = hY;
							minInc = inc;
						}
					}
					if (minInc < lastInc)
						minInc += oWave1.length;
					for (var k=lastInc;k<minInc;k++) {
						var inc2 = (k+1)%oWave1.length;
						oProjections.push([ptX,ptY,oWave1[inc2][0],oWave1[inc2][1]]);
					}
					lastInc = minInc%oWave1.length;
					oProjections.push([ptX,ptY,minX,minY]);
				}
				lMap.sea.projections.push(oProjections);
			}
			function getWavePtProjected(oProjection, l) {
				return [oProjection[2] + (oProjection[0]-oProjection[2])*l, oProjection[3] + (oProjection[1]-oProjection[3])*l];
			}
			lMap.sea.progress = 0.9999;
			lMap.sea.offroad0 = lMap.horspistes.eau.polygon;
			lMap.sea.drawPolygon = function(oViewContext, oPolygon, center,scale) {
				oViewContext.beginPath();
				for (var j=0;j<oPolygon.length;j++) {
					var pt = oPolygon[j];
					var proj = [(pt[0]-center[0])*scale, (pt[1]-center[1])*scale];
					if (j)
						oViewContext.lineTo(proj[0],proj[1]);
					else
						oViewContext.moveTo(proj[0],proj[1]);
				}
				oViewContext.closePath();
				oViewContext.fill();
				oViewContext.stroke();
			}
			lMap.sea.render = function(oViewContext, center,scale) {
				/*oViewContext.fillStyle = oViewContext.strokeStyle = "red"; // Uncomment to preview polygons
				for (var k=0;k<lMap.sea.waves.length;k++) {
					var oPolygon = [];
					for (var i=0;i<lMap.sea.waves[k].length;i++) {
						for (var j=0;j<lMap.sea.waves[k][i].length;j++) {
							var oPt = lMap.sea.waves[k][i][i ? lMap.sea.waves[k][i].length-j-1 : j];
							oPolygon.push(oPt);
						}
						oPolygon.push(lMap.sea.waves[k][i][i ? lMap.sea.waves[k][i].length-1:0]);
					}
					this.drawPolygon(oViewContext, oPolygon, center,scale);
				}
				return;*/
				var waveProgress = this.progress;
				var oWaves = this.waves;
				var waterL = waveProgress*0.99;
				var waveL = waveProgress-0.25*(1-waveProgress/2);
				var foamL = waveProgress-0.04*(1-waveProgress/3);
				oViewContext.lineWidth = 1;
				if (waveL > 0) {
					for (var i=0;i<oWaves.length;i++) {
						var oPolygon = this.polygon(i,0,waterL);
						oViewContext.fillStyle = oViewContext.strokeStyle = this.color(i,"water");
						this.drawPolygon(oViewContext, oPolygon, center,scale);
					}
				}
				else
					waveL = 0;
				if (foamL > 0) {
					for (var i=0;i<oWaves.length;i++) {
						var oPolygon = this.polygon(i,waveL,waterL);
						oViewContext.fillStyle = oViewContext.strokeStyle = this.color(i,"wave");
						this.drawPolygon(oViewContext, oPolygon, center,scale);
					}
				}
				else
					foamL = 0;
				if (waveProgress > 0.005) {
					for (var i=0;i<oWaves.length;i++) {
						var oPolygon = this.polygon(i,foamL,waveProgress*1.04);
						oViewContext.fillStyle = oViewContext.strokeStyle = this.color(i,"foam");
						this.drawPolygon(oViewContext, oPolygon, center,scale);
					}
				}
			}
			if (gameSettings.nowater) {
				lMap.sea.render = function() {};
			}
			lMap.sea.color = function(i,type) {
				if (this["colors."+i])
					return this["colors."+i][type];
				return this.colors[type];
			}
			lMap.sea.polygon = function(i, l1,l2) {
				var oWave = this.waves[i][0];
				var res = [], pt0;
				var oProjections = this.projections[i];
				if (l1) {
					pt0 = getWavePtProjected(oProjections[0], l1);
					res.push(pt0);
					for (var k=0;k<oProjections.length;k++) {
						var ptK = getWavePtProjected(oProjections[k], l1);
						res.push(ptK);
					}
					res.push(pt0);
				}
				else {
					pt0 = oWave[0];
					res.push(pt0);
					for (var k=1;k<oWave.length;k++) {
						var ptK = oWave[k];
						res.push(ptK);
					}
					res.push(pt0);
				}
				var kLast = oProjections.length-1;
				pt0 = getWavePtProjected(oProjections[kLast], l2);
				res.push(pt0);
				for (var k=kLast-1;k>=0;k--) {
					var ptK = getWavePtProjected(oProjections[k], l2);
					res.push(ptK);
				}
				res.push(pt0);
				return res;
			}
		}
	});
}

function countInLMap(callback) {
	let res = 0;
	foreachLMap(function(lMap,pMap) {
		const nb = callback(pMap);
		if (nb) res += nb;
	}, {
		subOverrides: false
	});
	return res;
}
function clearResources() {
	var oMapImg;
	foreachLMap(function(lMap) {
		if (lMap.mapImg === oMapImg) return;
		oMapImg = lMap.mapImg;
		if (oMapImg.clear)
			oMapImg.clear();
	}, {
		subOverrides: false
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

function mapNameOf(mScreenScale, mID) {
	var oMapName = document.createElement("div");
	var mapFS = isCup ? Math.min(Math.max(9/Math.sqrt(stripSpecialChars(lCircuits[mID]).length), 1.4), 4) : 2.1;
	oMapName.style.fontSize = Math.round(mScreenScale*mapFS) +"px";
	oMapName.className = "mapname";
	oMapName.style.textAlign = "center";
	oMapName.innerHTML = dCircuits[mID];
	var oMapPrefix = oMapName.querySelector("small");
	if (oMapPrefix) oMapPrefix.style.fontSize = (iScreenScale*2)+"px";
	return oMapName;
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
