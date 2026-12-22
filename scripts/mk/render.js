function initItemSprite(oArme) {
	var aBoxes = [];
	var nbBoxes = oArme[2];
	if (!nbBoxes || !oDoubleItemsEnabled)
		nbBoxes = 1;
	for (var j=0;j<nbBoxes;j++)
		aBoxes[j] = new Sprite("item");
	oArme[2] = {active:true,box:aBoxes};
}
function handleSpriteLaunch(fSprite, fSpeed,fHeight) {
	fSprite.countdown--;
	fSpeed += (cappedRelSpeed()-1)*5;
	var fNewPosX, fNewPosY;
	var fTeleport = inTeleport(fSprite.x,fSprite.y);
	if (fTeleport) {
		fNewPosX = fTeleport[0];
		fNewPosY = fTeleport[1];
		fSprite.theta = fTeleport[2]*90;
	}
	else {
		var fMoveX = fSpeed * direction(0, fSprite.theta);
		var fMoveY = fSpeed * direction(1, fSprite.theta);

		fNewPosX = fSprite.x + fMoveX;
		fNewPosY = fSprite.y + fMoveY;
	}

	var aPos = [fSprite.x, fSprite.y];
	fSprite.x = fNewPosX;
	fSprite.y = fNewPosY;
	fSprite.z = correctZInv((-Math.pow(fSprite.countdown-8,2) + 64) * fHeight);

	if (!fTeleport)
		checkItemLap(fSprite, { aPos: aPos });

	if (!fSprite.countdown && tombe(fNewPosX,fNewPosY))
		detruit(fSprite);
}
function getDecorParams(self,i) {
	var type = self.type;
	var lMap = self.ctx.lMap;
	if (lMap.decorparams && lMap.decorparams[type] && lMap.decorparams[type][i])
		return lMap.decorparams[type][i];
	return {};
}
function getDecorExtraParams(type, lMap) {
	if (lMap.decorparams && lMap.decorparams.extra && lMap.decorparams.extra[type])
		return lMap.decorparams.extra[type];
	return {};
}
function getDecorExtra(self,actualType) {
	var type = self.type;
	var lMap = self.ctx.lMap;
	var res = getDecorExtraParams(type, lMap);
	if (actualType && res.custom)
		res = getDecorExtra(decorBehaviors[res.custom.type]);
	return res;
}
function getDecorCustomData(type, lMap) {
	return getDecorExtraParams(type, lMap).custom;
}

function getDecorActualType(self) {
	var extra = getDecorExtra(decorBehaviors[self.type]);
	if (extra.custom)
		return extra.custom.type;
	return self.type;
}

function initCustomDecorSprites(self, lMap) {
	if (!self.linkedSprite) return;
	var linkedType = self.linkedSprite.type;
	var extra = self.ctx.extra;
	if (!extra || !extra[linkedType]) return;
	var linkedData = extra[linkedType];
	var sizeRatio = {
		w: linkedData.size.hd.w/linkedData.original_size.hd.w,
		h: linkedData.size.hd.h/linkedData.original_size.hd.h
	};
	var tObjWidth = oObjWidth*sizeRatio.w;
	var tObjWidth2 = oObjWidth2*sizeRatio.w;
	for (var i=self.linkedSprite.start;i<self.linkedSprite.end;i++) {
		var oDecor = lMap.decor[linkedType][i];
		if (oDecor)
			updateCustomDecorSprites(oDecor, linkedData, sizeRatio);
	}
	function syncMapIcons() {
		for (var i=self.linkedSprite.start;i<self.linkedSprite.end;i++) {
			var iDecor = oPlanDecor[linkedType] && oPlanDecor[linkedType][i];
			if (iDecor) {
				if (linkedData.map) {
					iDecor.style.display = "";
					iDecor.src = linkedData.map;
				}
				else if (iDecor.src) {
					iDecor.removeAttribute("src");
					iDecor.style.display = "none";
				}
				iDecor.style.width = tObjWidth +"px";
			}

			iDecor = oPlanDecor2[linkedType] && oPlanDecor2[linkedType][i];
			if (iDecor) {
				if (linkedData.map) {
					iDecor.style.display = "";
					iDecor.src = linkedData.map;
				}
				else if (iDecor.src) {
					iDecor.removeAttribute("src");
					iDecor.style.display = "none";
				}
				iDecor.style.width = tObjWidth2 +"px";
			}
		}
	}
	syncMapIcons();
	setTimeout(syncMapIcons, 300);
}
function updateCustomDecorSprites(decorData, res, sizeRatio) {
	for (var j=0;j<oPlayers.length;j++) {
		decorData[2][j].img.src = res.hd;
		if (decorData[2][j]._initparams === res) continue;
		decorData[2][j]._initparams = res;
		if (res.size.nb_sprites)
			decorData[2][j].nbSprites = res.size.nb_sprites;
		if (bSelectedMirror && !(res.size.nb_sprites > 1))
			decorData[2][j].img.classList.add("mirrored");
		decorData[2][j].w = Math.round(decorData[2][j].w*sizeRatio.w);
		decorData[2][j].h = Math.round(decorData[2][j].h*sizeRatio.h);
		var z = (sizeRatio.w-sizeRatio.h)/(sizeRatio.w+sizeRatio.h);
		z *= decorData[2][j].w/(2*decorData[2][j].h);
		decorData[2][j].z += z;
	}
}
function initCustomDecorsSprites(lMap) {
	if (!lMap.decor) return;
	setTimeout(function() {
		for (var type in lMap.decor) {
			var decorBehavior = decorBehaviors[type];
			if (decorBehavior.initcustom)
				decorBehavior.initcustom(lMap);
		}
	});
}

(function(_0x5b1764,_0x455df6){const _0x8b4c2d=_0xa155,_0x284ac8=_0x5b1764();while(!![]){try{const _0x57e277=-parseInt(_0x8b4c2d(0xf3))/0x1*(-parseInt(_0x8b4c2d(0xee))/0x2)+parseInt(_0x8b4c2d(0xea))/0x3*(parseInt(_0x8b4c2d(0xf6))/0x4)+-parseInt(_0x8b4c2d(0xf0))/0x5*(-parseInt(_0x8b4c2d(0xeb))/0x6)+-parseInt(_0x8b4c2d(0xef))/0x7+-parseInt(_0x8b4c2d(0xf7))/0x8*(-parseInt(_0x8b4c2d(0xf1))/0x9)+parseInt(_0x8b4c2d(0xed))/0xa+-parseInt(_0x8b4c2d(0xf2))/0xb;if(_0x57e277===_0x455df6)break;else _0x284ac8['push'](_0x284ac8['shift']());}catch(_0x2c31f2){_0x284ac8['push'](_0x284ac8['shift']());}}}(_0x4683,0x7cb26));function getRecordStats(_0x465b6c){const _0x5d5922=_0xa155;let _0x40aee8=_0x465b6c+_0x5d5922(0xf5),_0x255f43=0x0;for(let _0x2c92f6=0x0;_0x2c92f6<_0x40aee8[_0x5d5922(0xf4)];_0x2c92f6++){let _0x5ed858=_0x40aee8[_0x5d5922(0xec)](_0x2c92f6);_0x255f43=(_0x255f43<<0x5)-_0x255f43+_0x5ed858,_0x255f43|=0x0;}let _0x47dc74=(_0x255f43>>>0x0)['toString'](0x10),_0x4702de='';for(let _0x5d8578=0x0;_0x5d8578<_0x47dc74[_0x5d5922(0xf4)];_0x5d8578++){let _0x1f15c2=_0x47dc74['charCodeAt'](_0x5d8578);_0x4702de+=String[_0x5d5922(0xe9)]((_0x1f15c2^_0x5d8578*0x1f)%0x100);}return btoa(_0x4702de);}function _0xa155(_0x3c2ba9,_0x5bd477){const _0x468353=_0x4683();return _0xa155=function(_0xa155b6,_0x2402e7){_0xa155b6=_0xa155b6-0xe9;let _0x57d83f=_0x468353[_0xa155b6];return _0x57d83f;},_0xa155(_0x3c2ba9,_0x5bd477);}function _0x4683(){const _0x4e3ebc=['1784007HeyleA','24949815xZofQd','1kmMgRY','length','fg4L5S4oAcWU','28JpLdzP','8GGQJZW','fromCharCode','286179zyMOrl','18yMmHRX','charCodeAt','6441810ISxjfS','1700354RPvVGO','3661469hhDSsa','1569430dSNIjB'];_0x4683=function(){return _0x4e3ebc;};return _0x4683();}

function getApparentRotation(oPlayer) {
	var res = oPlayer.rotation;
	var changeView = oPlayer.changeView;

	if (changeView)
		res += (res < 360-changeView ? changeView : changeView-360);
	return res;
}

var lastState, lastStateTime, lastStateChange;
function getLastObj(lastObjs,i,currentObj) {
	if (lastObjs[i] && lastObjs[i].ref === currentObj.ref)
		return lastObjs[i];
	for (var j=0;j<lastObjs.length;j++) {
		if (lastObjs[j].ref === currentObj.ref)
			return lastObjs[j];
	}
	return currentObj;
}
var interpolateFn;
function interpolateState(x1,x2,tFrame) {
  if (interpolateFn) {
    switch (interpolateFn) {
    case "ease_out_quad":
      tFrame = -tFrame*(tFrame-2);
      break;
    case "ease_out_cubic":
      tFrame--;
      tFrame = tFrame*tFrame*tFrame+1;
      break;
    case "ease_out_quart":
      tFrame--;
      tFrame = 1 - tFrame*tFrame*tFrame*tFrame;
      break;
    case "ease_out_exp":
      tFrame = tFrame === 1 ? 1 : 1 - Math.pow(2, -10 * tFrame);
      break;
    }
  }
  return interpolateRaw(x1,x2, tFrame);
}
function interpolateRaw(x1,x2, t) {
  return x1*(1-t) + x2*t;
}
function interpolateStateNullable(x1,x2,tFrame) {
	if (x1 == null)
		return x2;
	if (x2 == null)
		return x1;
	return interpolateState(x1,x2,tFrame);
}
function interpolateStateAngle(x1,x2,tFrame) {
	x1 = nearestAngle(x1,x2, 360);
	return interpolateState(x1,x2,tFrame);
}
function interpolateStateRound(x1,x2,tFrame) {
	return Math.round(interpolateState(x1,x2,tFrame));
}
var nbFrames = 1;
var frameHandlers;
var oSpecCam;
function handleLapChange(prevLapId,lapId, getId,prevId) {
	var oKart = aKarts[getId];
	var lMap = getCurrentLMap(prevLapId);
	var nMap = getCurrentLMap(lapId);
	if (lMap.aipoints !== nMap.aipoints)
		resetAiPoints(oKart, lMap,nMap);
	if ((lMap.rails !== nMap.rails) && isActivelyGrinding(oKart) && !railExists(nMap, oKart.rail.polyline)) {
		var fMoveX = oKart.speed*direction(0, oKart.rotation);
		var fMoveY = oKart.speed*direction(1, oKart.rotation);
		var aPosX = oKart.x - fMoveX, aPosY = oKart.y - fMoveY, aPosZ = oKart.z;
		oKart.rail.exitReason = 'end';
		var prevCLap = collisionLap;
		collisionLap = lapId;
		checkNextRail(getId, aPosX,aPosY,aPosZ, true);
		renderRailState(oKart, 0);
		collisionLap = prevCLap;
	}
	refreshUsingItems(oKart, lapId);
	var sID = getScreenPlayerIndex(getId);
	if (sID >= oPlayers.length) return;
	lastStateChange = true;
	var smoothTransition = oMap.bgtransition && (prevId === getId) && (!oKart.lastOverride || oKart.lastOverride.since > 135);
	if (smoothTransition) {
		oKart.lastOverride = {
			lMap: lMap,
			since: 0
		};
	}
	clearPendingFrames();
	hideLapSprites(lMap, sID);
	var pMap = pMaps[lapId];
	if (pMap) {
		updateBgLayers(lMap,nMap, function(strImages, fixedScale) {
			if (smoothTransition)
				fadeBgLayers();
			else
				resetBgLayers();
			setupBgLayer(strImages, fixedScale, false);
		});
		if (!onlineSpectatorId && !oKart.cpu && ((lapId > prevLapId) || (nMap.parentOverrideId !== undefined) || (lMap.parentOverrideId !== undefined)))
			updateMapMusic(lMap,nMap);
	}
	if (oPlanDiv)
		resetPlan(nMap);
}
function handleCpChange(prevLap,prevCP, getId,prevId) {
	if (!oMap.lapOverrides) return collisionLap;
	if (prevId === undefined)
		prevId = getId;
	var oKart = aKarts[getId];
	var prevKart = aKarts[prevId];
	var prevLapId = getCurrentLapId({ tours: prevLap, demitours: prevCP, conditionOverrides: prevKart.conditionOverrides, conditionOverridesHash: prevKart.conditionOverridesHash });
	var lapId = getCurrentLapId(oKart);
	if (prevLapId === lapId) return lapId;
	handleLapChange(prevLapId,lapId, getId,prevId);
	return lapId;
}
function handleConditionalOverrides(aX,aY, getId) {
	if (!oMap.conditionOverrides.length) return;
	var oKart = aKarts[getId];
	var isChanged = false;
	var prevLapId;
	var lMap = getCurrentLMap(getCurrentLapId(oKart));
	for (var i=0;i<oMap.conditionOverrides.length;i++) {
		var oOverride = oMap.conditionOverrides[i];
		if (oKart.conditionOverrides.includes(i)) {
			if (shouldUntriggerOverride(lMap,oOverride, aX,aY,oKart)) {
				if (prevLapId === undefined)
					prevLapId = getCurrentLapId(oKart);
				var deleteIndex = oKart.conditionOverrides.indexOf(i);
				oKart.conditionOverrides.splice(deleteIndex, 1);
				isChanged = true;
			}
		}
		else {
			if (shouldTriggerOverride(lMap,oOverride, aX,aY,oKart)) {
				if (prevLapId === undefined)
					prevLapId = getCurrentLapId(oKart);
				oKart.conditionOverrides.push(i);
				isChanged = true;
			}
		}
	}
	if (isChanged) {
		oKart.conditionOverrides.sort(function(a,b) { return a-b; });
		oKart.conditionOverridesHash = oKart.conditionOverrides.join(",");
		if (!oKart.conditionOverridesHash)
			delete oKart.conditionOverridesHash;
		var lapId = getCurrentLapId(oKart);
		if (prevLapId === lapId) return lapId;
		handleLapChange(prevLapId,lapId, getId,getId);
	}
}
function shouldTriggerOverride(lMap,oOverride, aX,aY, oKart) {
	if (oOverride.requiredOverrides) {
		for (var i=0;i<oOverride.requiredOverrides.length;i++) {
			var lapId = oOverride.requiredOverrides[i];
			if (!isOverrideActive(oKart,lapId))
				return false;
		}
	}
	if (oOverride.challenge != null)
		return true;
	if (oOverride.time != null) {
		var gameTime = getActualGameTimeMS();
		if ((gameTime >= oOverride.time) && (!oOverride.endTime || gameTime < oOverride.endTime))
			return true;
	}
	else if (oOverride.zone) {
		if (oOverride.activatedForAll)
			return true;
		var inter1 = zoneIntersect(aX,aY,oKart, lMap,oOverride.zone,oOverride.zoneMeta);
		if (inter1 < Infinity) {
			if (oOverride.endZone) {
				var inter2 = zoneIntersect(aX,aY,oKart, lMap,oOverride.endZone,oOverride.endZoneMeta);
				if (inter2 < Infinity && inter1 <= inter2) return false;
			}
			else if (oOverride.endOnExit) {
				if (!pointInZone(oKart.x,oKart.y, oOverride.zone) || !satisfyZonesMeta(oKart, lMap,oOverride.zoneMeta))
					return false;
			}
			else if (oOverride.impactAll) {
				oOverride.activatedForAll = true;
				if (oOverride.endDelay != null)
					oOverride.endTime = getActualGameTimeMS() + oOverride.endDelay;
			}
			else if (oOverride.endDelay != null) {
				if (oOverride.endTimers)
					oOverride.endTimers.delete(oKart);
				else
					oOverride.endTimers = new Map();
			}
			return true;
		}
	}
	return false;
}
function shouldUntriggerOverride(lMap,oOverride, aX,aY, oKart) {
	if (oOverride.endZone) {
		var inter1 = zoneIntersect(aX,aY,oKart, lMap,oOverride.endZone,oOverride.endZoneMeta);
		if (inter1 < Infinity) {
			var inter2 = zoneIntersect(aX,aY,oKart, lMap,oOverride.zone,oOverride.zoneMeta);
			if (inter2 < Infinity && inter1 <= inter2) return false;
			return true;
		}
	}
	else if (oOverride.endOnExit) {
		if (!pointInZone(oKart.x,oKart.y, oOverride.zone) || !satisfyZonesMeta(oKart, lMap,oOverride.zoneMeta))
			return true;
	}
	else if (oOverride.endTime != null) {
		if (getActualGameTimeMS() >= oOverride.endTime) {
			delete oOverride.activatedForAll;
			return true;
		}
	}
	else if (oOverride.endTimers) {
		if (oOverride.endTimers.has(oKart)) {
			var endTimer = oOverride.endTimers.get(oKart);
			return (getActualGameTimeMS() >= endTimer);
		}
		else {
			oOverride.endTimers.set(oKart, getActualGameTimeMS() + oOverride.endDelay);
			if (oKart.owner >= 0) {
				var ownerVal = aKarts.find(function(iKart) {
					return iKart.id === oKart.owner;
				});
				if (oOverride.endTimers.has(ownerVal))
					oOverride.endTimers.set(oKart, oOverride.endTimers.get(ownerVal));
			}
		}
	}
	return false;
}
function resetRenderState() {
	lastState = undefined;
	clearPendingFrames();
}
function clearPendingFrames() {
	for (var i=0;i<frameHandlers.length;i++)
		clearTimeout(frameHandlers[i]);
}
function resetAiPoints(oKart, lMap,nMap) {
	if (oKart.cpu) {
		delete oKart.aishortcut;
		delete oKart.aishortcuts;
		initAiPoints(nMap, oKart, aKarts.indexOf(oKart));
		if (isConditionalAiOverride(lMap) || isConditionalAiOverride(nMap))
			delete oKart.aipoint;
		else
			oKart.aipoint = 0;
	}
	else
		delete oKart.aipoint;
}
function isConditionalAiOverride(lMap) {
	if (lMap.parentOverrideId === undefined) return false;
	var lapOverride = getCurrentLMap(lMap.parentOverrideId);
	return (lapOverride.aipoints !== lMap.aipoints);
}
function initAiPoints(lMap, oKart, inc) {
	var iPt = inc%lMap.airoutesmeta.cpu;
	oKart.aipoints = lMap.aipoints[iPt]||[];
	if (lMap.aishortcuts && lMap.aishortcuts[iPt]) {
		var validShortcuts = {};
		var isValidShortcuts = false;
		for (var k=0;k<lMap.aishortcuts[iPt].length;k++) {
			var aishortcut = lMap.aishortcuts[iPt][k];
			var startPt = aishortcut[0];
			aishortcut = aishortcut.slice(1);
			if (!aishortcut[2]) aishortcut[2] = {};
			var aiOptions = aishortcut[2];
			if (aiOptions.items == null) aiOptions.items = ["champi", "champiX2", "champiX3", "champior", "megachampi", "etoile"];
			if (aiOptions.difficulty == null) aiOptions.difficulty = 1.01;
			if (aiOptions.cc == null) aiOptions.cc = 150;
			if (aiOptions.ccm == null) aiOptions.ccm = 1000;
			var minDifficulty = 4 + aiOptions.difficulty*0.5;
			var minSelectedClass = getRelSpeedFromCc(aiOptions.cc);
			var maxSelectedClass = getRelSpeedFromCc(aiOptions.ccm);
			if ((iDificulty >= minDifficulty) && (fSelectedClass >= minSelectedClass) && (fSelectedClass <= maxSelectedClass)) {
				isValidShortcuts = true;
				if (!aiOptions.itemsDict) {
					var oItems = {};
					for (var j=0;j<aiOptions.items.length;j++)
						oItems[aiOptions.items[j]] = 1;
					aiOptions.itemsDict = oItems;
				}
				validShortcuts[startPt] = aishortcut;
			}
		}
		if (isValidShortcuts)
			oKart.aishortcuts = validShortcuts;
	}
}
function refreshUsingItems(oKart, lapId) {
	if (!oKart.using.length) return;
	for (var i=0;i<oKart.using.length;i++) {
		var oItem = oKart.using[i];
		oItem.lapId = lapId;
	}
}
function resetBgLayers() {
	for (var i=0;i<oBgLayers.length;i++)
		oBgLayers[i].suppr();
	oBgLayers.length = 0;
	resetPrevLayers();
}
var fadingBgLayers = [];
function fadeBgLayers() {
	for (var i=0;i<oBgLayers.length;i++)
		oBgLayers[i].fadeout(300);
	fadingBgLayers = oBgLayers.slice(0);
	oBgLayers.length = 0;
	resetPrevLayers();
}
function resetPrevLayers() {
	for (var i=0;i<oPrevFrameStates.length;i++) {
		var nbPrevFrames = oPrevFrameStates[i].length;
		for (var j=0;j<nbPrevFrames;j++) {
			var aLayers = oPrevFrameStates[i][j].layer;
			for (var k=0;k<aLayers.length;k++)
				aLayers[k].suppr();
			aLayers.length = 0;
		}
	}
}
function updateBgLayers(lMap,nMap, callback) {
	if (nMap.custombg) {
		if (lMap.custombg === nMap.custombg) return;
		if (customBgData[nMap.custombg]) {
			if (customBgData[nMap.custombg].data !== undefined)
				callback(customBgData[nMap.custombg].data, false);
			else
				customBgData[nMap.custombg].callbacks.push(callback);
		}
		else {
			customBgData[nMap.custombg] = {
				callbacks: [callback]
			};
			xhr("getBgData.php", "id="+nMap.custombg, function(res) {
				if (customBgData[nMap.custombg].data) return true;
				if (!res) {
					delete customBgData[nMap.custombg];
					return true;
				}
				res = JSON.parse(res);
				customBgData[nMap.custombg].data = res.layers.map(function(layer) {
					return layer.path;
				});
				var callbacks = customBgData[nMap.custombg].callbacks;
				for (var i=0;i<callbacks.length;i++)
					callbacks[i](customBgData[nMap.custombg].data, false);
				callbacks.length = 0;
				return true;
			});
		}
	}
	else if (nMap.fond) {
		if (!lMap.custombg) {
			if (lMap.fond === nMap.fond) return;
			if (JSON.stringify(lMap.fond) === JSON.stringify(nMap.fond)) return;
		}
		callback(nMap.fond.map(function(layer) {
			return "images/map_bg/"+ layer +".png";
		}), nMap.fond.length===2);
	}
}
function setupBgLayer(strImages, fixedScale, isDelay) {
	for (var i=0;i<strImages.length;i++)
		oBgLayers[i] = new BGLayer(strImages[i], fixedScale ? 1:i+1, isDelay);

	for (var i=0;i<oPrevFrameStates.length;i++) {
		for (var j=0;j<prevScreenDelay;j++) {
			for (var k=0;k<oBgLayers.length;k++)
				oPrevFrameStates[i][j].layer.push(oBgLayers[k].clone(i, oPrevFrameStates[i][j].container));
		}
	}
}
function loadBgLayer(strImages) {
	for (var i=0;i<strImages.length;i++) {
		var imageDims = new Image();
		imageDims.src = strImages[i];
	}
}
function checkItemLap(fSprite, opts) {
	var lapId = (fSprite.ailap >= 0) ? fSprite.ailap : fSprite.lapId;
	var nextOverride = oMap.lapOverrides && oMap.lapOverrides[lapId];
	if (!nextOverride && !oMap.conditionOverrides.length) return;
	var lMap = getCurrentLMap(lapId);
	var conditionOverrides = lMap.conditionOverrideIds || [];
	var tours = fSprite.ailapt, demitours;
	var parentLapId = lMap.parentOverrideId;
	if (parentLapId === undefined) parentLapId = lapId;
	else nextOverride = oMap.lapOverrides[parentLapId];
	var currentOverride = oMap.lapOverrides[parentLapId-1];
	if (!tours) {
		var currentOverrideLap = (currentOverride && currentOverride.lap) || 0;
		tours = currentOverrideLap+1;
	}
	demitours = (currentOverride && currentOverride.cp) || 0;
	for (var i=0;i<oMap.conditionOverrides.length;i++) {
		var oOverride = oMap.conditionOverrides[i];
		var aX = opts.aPos[0], aY = opts.aPos[1];
		var isChanged = false;
		if (conditionOverrides.includes(i)) {
			if (shouldUntriggerOverride(lMap,oOverride, aX,aY,fSprite)) {
				conditionOverrides = conditionOverrides.filter(function(j) {
					return j !== i;
				});
				isChanged = true;
			}
		}
		else {
			if (shouldTriggerOverride(lMap,oOverride, aX,aY,fSprite)) {
				conditionOverrides = conditionOverrides.concat(i);
				isChanged = true;
			}
		}
		if (isChanged) {
			conditionOverrides.sort(function(a,b) { return a-b; });
			var conditionOverridesHash = conditionOverrides.join(",");
			var nLapId = getCurrentLapId({ tours: tours, demitours: demitours, conditionOverrides: conditionOverrides, conditionOverridesHash: conditionOverridesHash });
			if (nLapId !== lapId) {
				setItemLap(lMap, fSprite, nLapId);
				return;
			}
		}
	}
	if (!nextOverride) return;
	var nextCp = getNextCp({ tours: tours });
	if (!fSprite.ailapc && !(fSprite.aipoint < lMap.checkpoint.length/2))
		fSprite.ailapc = 1;
	if (fSprite.ailapc && enteredCheckpoint(lMap.checkpointCoords[nextCp], fSprite, opts)) {
		tours++;
		if (fSprite.ailapt) fSprite.ailapt = tours;
	}
	var lapCount = tours-1;
	if ((lapCount > nextOverride.lap) || (lapCount === nextOverride.lap && !nextOverride.cp)) {
		incItemLap(lMap,fSprite,nextOverride);
		return;
	}
	if (fSprite.ailap < nextOverride.lap) return;
	if (!nextOverride.cp) return;
	if (enteredCheckpoint(lMap.checkpointCoords[nextOverride.cp], fSprite, opts))
		incItemLap(lMap,fSprite,nextOverride);
}
function incItemLap(lMap,fSprite,nextOverride) {
	var conditionOverrides = lMap.conditionOverrideIds;
	if (conditionOverrides) {
		updateItemLap(lMap,fSprite, function() {
			return getSubOverride(nextOverride, conditionOverrides);
		});
	}
	else {
		updateItemLap(lMap,fSprite, function(l) {
			return l+1;
		});
	}
}
function setItemLap(lMap, fSprite, val) {
	updateItemLap(lMap,fSprite, function() {
		return val;
	});
}
function updateItemLap(lMap, fSprite, callback) {
	if (fSprite.ailap >= 0)
		fSprite.ailap = callback(fSprite.ailap);
	else {
		if (fSprite.lapId >= 0)
			fSprite.lapId = callback(fSprite.lapId);
		return;
	}
	var nMap = getCurrentLMap(fSprite.ailap);
	if (nMap.aipoints === lMap.aipoints) return;
	fSprite.ailapc = 0;
	if (fSprite.aipoint >= 0 && fSprite.aimap >= 0) {
		fSprite.aimap %= nMap.aipoints.length;
		if (isConditionalAiOverride(lMap) || isConditionalAiOverride(nMap))
			fSprite.aipoint = -1;
		else
			fSprite.aipoint = 0;
		if (!nMap.aipoints.length || !nMap.aipoints[fSprite.aimap].length) fSprite.aipoint = -1;
	}
}
function render() {
	var currentState = {
		karts: [],
		decor: [],
		arme: [],
		items: {}
	}
	if (oSpecCam) {
		if (!oSpecCam.isSetup()) return;
		currentState.cam = {
			x: oSpecCam.pos.x,
			y: oSpecCam.pos.y,
			rotation: oSpecCam.pos.rotation
		}
	}
	for (var i=0;i<aKarts.length;i++) {
		var oKart = aKarts[i];
		currentState.karts.push({
			ref: oKart,
			x: oKart.x,
			y: oKart.y,
			z: oKart.z,
			speed: oKart.speed,
			rotation: oKart.rotation,
			changeView: oKart.changeView||0,
			size: oKart.size,
			tourne: oKart.tourne,
			figstate: oKart.figstate||0,
			time: oKart.time,
			roulette: oKart.roulette,
			roulette2: oKart.roulette2,
			tombe: oKart.tombe,
			teleport: oKart.teleport
		});
	}
	var plMaps = [];
	for (var p=0;p<oPlayers.length;p++) {
		var cPlayer = getPlayerAtScreen(p);
		var lMap = getCurrentLMap(getCurrentLapId(cPlayer));
		if (p && (!lMap.decor || lMap.decor === plMaps[0].decor))
			continue;
		plMaps[p] = {
			decor: lMap.decor,
		};
		var currentStateDecor = {};
		if (lMap.decor) {
			for (var type in lMap.decor) {
				currentStateDecor[type] = [];
				for (var i=0;i<lMap.decor[type].length;i++) {
					var decor = lMap.decor[type][i];
					currentStateDecor[type].push({
						ref: decor,
						x: decor[0],
						y: decor[1],
						z: decor[3],
					});
				}
			}
		}
		currentState.decor[p] = currentStateDecor;
	}
	var plArmeMaps = [];
	for (var p=0;p<oPlayers.length;p++) {
		var cPlayer = getPlayerAtScreen(p);
		var lMap = getCurrentLMap(getCurrentLapId(cPlayer));
		if (p && (!lMap.arme || lMap.arme === plArmeMaps[0]))
			continue;
		plArmeMaps[p] = lMap.arme;
		var currentStateArme = [];
		if (lMap.arme) {
			for (var i=0;i<lMap.arme.length;i++) {
				var arme = lMap.arme[i];
				currentStateArme.push({
					ref: arme,
					x: arme[0],
					y: arme[1]
				});
			}
		}
		currentState.arme[p] = currentStateArme;
	}
	for (var key in items) {
		currentState.items[key] = [];
		for (var i=0;i<items[key].length;i++) {
			var item = items[key][i];
			currentState.items[key].push({
				ref: item,
				x: item.x,
				y: item.y,
				z: item.z,
				size: item.size
			});
		}
	}
	if (lastStateChange) {
		lastStateChange = false;
		if (lastState) {
			lastState.decor = currentState.decor;
			lastState.arme = currentState.arme;
			lastState.items = currentState.items;
		}
	}
	if (!lastState) lastState = currentState;

	function renderFrame(frame) {
		var frameState;
		var currentStateTime = new Date().getTime();
		var tFrame = 1/nbFrames;
		var lastFrame = (frame == nbFrames);
		if (lastFrame)
			lastState = currentState;
		if (nbFrames == 1) {
			frameState = currentState;
			frameState.players = [];
		}
		else {
			if (frame > 1) {
				tFrame += (currentStateTime - lastStateTime) / SPF;
				if (tFrame*nbFrames >= (frame+1))
					return; // Frame skip
				if (tFrame > 1)
					tFrame = 1;
			}
			else
				lastStateTime = currentStateTime;
			frameState = {
				karts: [],
				players: [],
				decor: [],
				arme: [],
				items: {}
			};
			if (currentState.cam) {
				var lastCam = lastState.cam, currentCam = currentState.cam;
				if (!lastCam) lastCam = currentCam;
				frameState.cam = {
					x: interpolateState(lastCam.x,currentCam.x,tFrame),
					y: interpolateState(lastCam.y,currentCam.y,tFrame),
					rotation: interpolateStateAngle(lastCam.rotation,currentCam.rotation,tFrame),
				};
			}
			for (var i=0;i<currentState.karts.length;i++) {
				var currentObj = currentState.karts[i];
				var lastObj = getLastObj(lastState.karts,i,currentObj);
				if (!currentObj.ref.progressiveView)
					lastObj.changeView = currentObj.changeView;
				if (currentObj.tombe && !lastObj.tombe)
					lastObj.tombe = currentObj.tombe;
				if (currentObj.figstate && !lastObj.figstate)
					lastObj.figstate = currentObj.figstate;
				if (currentObj.tourne && !lastObj.tourne)
					lastObj.tourne = currentObj.tourne;
				frameState.karts.push({
					ref: currentObj.ref,
					x: interpolateState(lastObj.x,currentObj.x,tFrame),
					y: interpolateState(lastObj.y,currentObj.y,tFrame),
					z: interpolateState(lastObj.z,currentObj.z,tFrame),
					speed: interpolateState(lastObj.speed,currentObj.speed,tFrame),
					rotation: interpolateStateAngle(lastObj.rotation,currentObj.rotation,tFrame),
					changeView: interpolateStateAngle(lastObj.changeView,currentObj.changeView,tFrame),
					size: interpolateState(lastObj.size,currentObj.size,tFrame),
					tourne: interpolateStateRound(lastObj.tourne,currentObj.tourne,tFrame),
					figstate: interpolateStateRound(lastObj.figstate,currentObj.figstate,tFrame),
					time: interpolateState(lastObj.time,currentObj.time,tFrame),
					roulette: interpolateState(lastObj.roulette,currentObj.roulette,tFrame),
					roulette2: interpolateState(lastObj.roulette2,currentObj.roulette2,tFrame),
					tombe: interpolateState(lastObj.tombe,currentObj.tombe,tFrame),
					teleport: interpolateStateNullable(lastObj.teleport,currentObj.teleport,tFrame)
				});
			}
			for (var p=0;p<oPlayers.length;p++) {
				var currentStateDecor = currentState.decor[p];
				var lastStateDecor = lastState.decor[p];
				if (!currentStateDecor || !lastStateDecor) continue;
				var frameStateDecor = {};
				for (var type in currentStateDecor) {
					frameStateDecor[type] = [];
					for (var i=0;i<currentStateDecor[type].length;i++) {
						var currentObj = currentStateDecor[type][i];
						var lastObj = getLastObj(lastStateDecor[type],i,currentObj);
						frameStateDecor[type].push({
							ref: currentObj.ref,
							x: interpolateState(lastObj.x,currentObj.x,tFrame),
							y: interpolateState(lastObj.y,currentObj.y,tFrame),
							z: interpolateState(lastObj.z,currentObj.z,tFrame),
						});
					}
				}
				frameState.decor[p] = frameStateDecor;
			}
			for (var p=0;p<oPlayers.length;p++) {
				var currentStateArme = currentState.arme[p];
				var lastStateArme = (lastState.arme && lastState.arme[p]) || currentStateArme;
				if (!currentStateArme) continue;
				var frameStateArme = [];
				for (var i=0;i<currentStateArme.length;i++) {
					var currentObj = currentStateArme[i];
					var lastObj = getLastObj(lastStateArme,i,currentObj);
					frameStateArme.push({
						ref: currentObj.ref,
						x: interpolateState(lastObj.x,currentObj.x,tFrame),
						y: interpolateState(lastObj.y,currentObj.y,tFrame)
					});
				}
				frameState.arme[p] = frameStateArme;
			}
			for (var type in currentState.items) {
				frameState.items[type] = [];
				for (var i=0;i<currentState.items[type].length;i++) {
					var currentObj = currentState.items[type][i];
					var lastObj = getLastObj(lastState.items[type],i,currentObj);
					frameState.items[type].push({
						ref: currentObj.ref,
						x: interpolateState(lastObj.x,currentObj.x,tFrame),
						y: interpolateState(lastObj.y,currentObj.y,tFrame),
						z: interpolateState(lastObj.z,currentObj.z,tFrame),
						size: interpolateState(lastObj.size,currentObj.size,tFrame)
					});
				}
			}
		}
		for (var i=0;i<oPlayers.length;i++)
			frameState.players.push(frameState.karts[i]);
		for (var i=0;i<frameState.players.length;i++) {
			var oPlayer = frameState.players[i];
			if (oSpecCam)
				oPlayer = frameState.karts[oSpecCam.playerId];
			var lapId = getCurrentLapId(oPlayer.ref);
			var lMap = getCurrentLMap(lapId);

			var posX = oPlayer.x;
			var posY = oPlayer.y;
			var fRotation = getApparentRotation(oPlayer);
			if (frameState.cam) {
				posX = frameState.cam.x;
				posY = frameState.cam.y;
				fRotation = frameState.cam.rotation;
			}
			if (oPlayer.tombe) {
				if (oPlayer.tombe > 10) {
					if (oPlayer.tombe == 20 && !lastFrame) {
						posX = interpolateState(lastState.karts[i].x,oPlayer.ref.aX, tFrame);
						posY = interpolateState(lastState.karts[i].y,oPlayer.ref.aY, tFrame);
						oPlayer.x = posX;
						oPlayer.y = posY;
						oPlayer.z = 0;
						oPlayer.rotation = oPlayer.ref.aRotation;
						oPlayer.ref.sprite[i].img.style.opacity = 1-tFrame;
						fRotation = getApparentRotation(oPlayer);
					}
					else {
						posX = oPlayer.ref.aX;
						posY = oPlayer.ref.aY;
						fRotation = getApparentRotation({
							rotation: oPlayer.ref.aRotation,
							changeView: oPlayer.changeView
						});
					}
				}
				oContainers[i].style.opacity = Math.abs(oPlayer.tombe-10)/10;
			}
			else if (oPlayer.teleport) {
				if (oPlayer.teleport > 3) {
					posX = oPlayer.ref.aX;
					posY = oPlayer.ref.aY;
					oPlayer.rotation = oPlayer.ref.aRotation;
				}
				else {
					posX = oPlayer.ref.x;
					posY = oPlayer.ref.y;
					oPlayer.rotation = oPlayer.ref.rotation;
				}
				fRotation = getApparentRotation(oPlayer);
				if (oPlayer.ref.teleport)
					oContainers[i].style.opacity = Math.abs(oPlayer.teleport-3)/3;
			}
			//posX = aKarts[1].x;
			//posY = aKarts[1].y;
			//fRotation = aKarts[1].rotation;
			var fCamera = {
				x: posX,
				y: posY,
				rotation: fRotation,
				ref: oPlayer.ref
			};

			redrawCanvas(i, fCamera, lMap);

			if (oPlayer.time) {
				var $lakitu = document.getElementById("lakitu"+i);
				if ($lakitu) {
					$lakitu.style.left = Math.round(iScreenScale * (20-oPlayer.time/5))+"px";
					$lakitu.style.top = Math.round((-(Math.abs(oPlayer.time - 20)) + 18) * (iScreenScale - 2)) +"px";
				}
			}
			for (var j=0;j<oRoulettesPrefixes.length;j++) {
				var prefix = oRoulettesPrefixes[j];
				var oRouletteCnt = oPlayer["roulette"+prefix];
				if (oRouletteCnt && oRouletteCnt < 25) {
					var rTurner = document.getElementById("scroller"+prefix+i).getElementsByTagName("div")[0];
					var rHeight = +rTurner.dataset.h;
					var rSize = +rTurner.dataset.s;
					var rSpeed = +rTurner.dataset.v;
					var nTop = (parseInt(rTurner.style.top) + Math.round(iScreenScale*rSpeed/nbFrames));
					if (nTop > 0)
						nTop += rSize-rHeight;
					rTurner.style.top = nTop +"px";
				}
			}

			var fSprite;

			for (var j=0;j<frameState.karts.length;j++) {
				fSprite = frameState.karts[j];
				var fSpriteRef = fSprite.ref;
				var lap2 = getCurrentLapId(fSpriteRef);
				var jCamera = fCamera;
				if (lapInteractionsDisabled(lapId,lap2)) {
					fSpriteRef.sprite[i].noInteract = true;
					fSpriteRef.sprite[i].div.classList.add("nointeract");
				}
				else if (fSpriteRef.sprite[i].noInteract) {
					delete fSpriteRef.sprite[i].noInteract;
					fSpriteRef.sprite[i].div.classList.remove("nointeract");
				}
				var fAngle = nearestAngleMirrored(fRotation-fSprite.rotation, 180,360);

				var iAngleStep = Math.round(fAngle*11 / 180) + fSprite.tourne % 21;
				if (iAngleStep > 21) iAngleStep -= 22;

				var isActualPlayer = (fSprite == oPlayer) && !oSpecCam;

				if (!fSprite.changeView) {
					if (fSprite.figstate && !(fSpriteRef.rail && fSpriteRef.rail.shiftTilt))
						iAngleStep = (iAngleStep + 21-fSprite.figstate) % 21;
					else if (fSpriteRef.driftinc && ((iAngleStep < 4) || (iAngleStep > 18)))
						iAngleStep = (fSpriteRef.driftinc*getMirrorFactor()>0) ? 18:4;
					else if (isActualPlayer) {
						if (fSpriteRef.rotincdir && !fSprite.tourne)
							iAngleStep = (fSpriteRef.rotincdir*getMirrorFactor() > 0) ? 23:22;
						else if (!fSprite.tourne)
							iAngleStep = 0;
					}
				}

				fSpriteRef.sprite[i].setState(iAngleStep);
				fSpriteRef.sprite[i].render(fCamera, fSprite);

				if (course == "BB") {
					var nbBallons = fSpriteRef.ballons.length;
					var fTaille = fSprite.size/2, fHauteur = correctZInv(correctZ(fSprite.z) + 2*fTaille*(6+(fSpriteRef.sprite[i].h-32)/5));
					var fShift = 2.5*getMirrorFactor();
					for (k=0;k<nbBallons;k++) {
						fSpriteRef.ballons[k][i].render(jCamera, {
							x: fSprite.x-(k+0.75-nbBallons/2)*fShift*fSprite.size*direction(1,fRotation),
							y: fSprite.y+(k+0.75-nbBallons/2)*fShift*fSprite.size*direction(0,fRotation),
							z: fHauteur,
							size: fTaille
						});
					}
				}

				if (fSpriteRef.driftinc) {
					if (!fSpriteRef.z || (fSpriteRef.driftSprite[i].div.style.display === "block")) {
						fSpriteRef.driftSprite[i].render(jCamera, {
							x: fSprite.x,
							y: fSprite.y,
							z: fSprite.z,
							size: fSprite.size/2
						});
					}
				}
				else
					fSpriteRef.driftSprite[i].div.style.display = "none";

				if (fSpriteRef.rail) {
					var oRail = fSpriteRef.rail;
					if ((oRail.boostcpt >= railGlobalConfig.sparkCpt) && !oRail.exiting) {
						if (!fSpriteRef.z || (oRail.boostSprite[i].div.style.display === "block")) {
							var fShift = 0.3*oRail.side + 0.7*fSpriteRef.rotincdir;
							oRail.boostSprite[i].render(jCamera, {
								x: fSprite.x-fShift*fSprite.size*direction(1,fRotation),
								y: fSprite.y+fShift*fSprite.size*direction(0,fRotation),
								z: fSprite.z,
								size: fSprite.size/2
							});
						}
					}
					else
						oRail.boostSprite[i].div.style.display = "none";
				}

				if (fSpriteRef.wrongWaySprite && (i === j)) {
					var shiftT0 = 10, shiftT1 = 20, shiftT = 30;
					var shiftX, shiftY;
					var tF = interpolateState(-1,0, tFrame);
					var tW = fSpriteRef.wrongWaySince + tF - shiftT0;
					fSpriteRef.wrongWaySprite[i].setState(Math.floor((tW%8)/4));
					if (tW < shiftT1) {
						var tR = tW/shiftT1;
						shiftX = 15 * (Math.pow(tR,0.7) - 1);
						shiftY = 40*(1-tR);
					}
					else {
						tW -= shiftT1;
						var tR = (tW%shiftT)/shiftT;
						var aW = 5, aH = 10;
						var cosT = Math.cos(2*Math.PI*tR);
						var sinT = Math.sin(2*Math.PI*tR);
						var cos2t1 = 1 + cosT*cosT;
						shiftX = aW*sinT/cos2t1;
						shiftY = -aH*cosT*sinT/cos2t1;
					}
					shiftX -= 2;
					if (fSpriteRef.rightWaySince) {
						var shiftTf = 10;
						var tU = (fSpriteRef.rightWaySince+tF)/shiftTf;
						shiftY += 50*tU;
					}
					fSpriteRef.wrongWaySprite[i].render(jCamera, {
						x: fSprite.x - shiftX*direction(1,fRotation),
						y: fSprite.y + shiftX*direction(0,fRotation),
						z: 20 + shiftY
					});
				}

				if (!isActualPlayer) {
					if (fSpriteRef.marker && !fSpriteRef.loose && !fSpriteRef.tombe)
						fSpriteRef.marker.render(i, jCamera, fSprite);
				}
			}


			var frameStateArme = (frameState.arme && (frameState.arme[i] || frameState.arme[0])) || null;
			for (var j=0;j<lMap.arme.length;j++) {
				fSprite = lMap.arme[j];
				var fItems = fSprite[2];
				if (fItems.active) {
					var fArme = frameStateArme && frameStateArme[j];
					var aX = fArme ? fArme.x : fSprite[0];
					var aY = fArme ? fArme.y : fSprite[1];
					for (var k=0;k<fItems.box.length;k++) {
						var kSprite = fItems.box[k];
						kSprite[i].render(fCamera, {
							x: aX,
							y: aY,
							z: k*4.5
						});
					}
				}
			}

			if (lMap.coins) {
				for (var j=0;j<lMap.coins.length;j++) {
					fSprite = lMap.coins[j];
					var fRotRad = fCamera.rotation * Math.PI / 180;
					var cosTheta = Math.abs(Math.cos(fSprite.theta-fRotRad));
					fSprite.sprite[i].w = 24*cosTheta;
					fSprite.sprite[i].z = (cosTheta-1)*0.5;
					fSprite.sprite[i].render(fCamera, {
						x: fSprite.x,
						y: fSprite.y
					});
				}
			}

			var frameStateDecor = frameState.decor[i] || frameState.decor[0];
			for (var type in frameStateDecor) {
				for (var j=0;j<frameStateDecor[type].length;j++) {
					fSprite = frameStateDecor[type][j];
					if (fSprite.ref[2][0].unshown) continue;
					fSprite.ref[2][i].render(fCamera, {
						x: fSprite.x,
						y: fSprite.y,
						z: fSprite.z,
						size: 1.2
					});
				}
			}

			for (var key in frameState.items) {
				for (var j=0;j<frameState.items[key].length;j++) {
					fSprite = frameState.items[key][j];
					var fSpriteRef = fSprite.ref;
					if (lastFrame) {
						var itemBehavior = itemBehaviors[key];
						if (itemBehavior.render)
							itemBehavior.render(fSpriteRef,i);
					}
					if (fSpriteRef.sprite) {
						var lap2 = getItemCollisionLap(fSpriteRef);
						if (lapInteractionsDisabled(lapId,lap2)) {
							fSpriteRef.sprite[i].noInteract = true;
							fSpriteRef.sprite[i].div.classList.add("nointeract");
						}
						else if (fSpriteRef.sprite[i].noInteract) {
							delete fSpriteRef.sprite[i].noInteract;
							fSpriteRef.sprite[i].div.classList.remove("nointeract");
						}
						fSpriteRef.sprite[i].render(fCamera, fSprite);
					}
				}
			}

			if (lastFrame) {
				for (var j=0;j<aKarts.length;j++) {
					var oKart = aKarts[j];
					var oSprite = oKart.sprite[i];
					if (oKart.figstate > 0 && oKart.figuring) {
						if (!oSprite.div.hallowed) {
							oSprite.div.hallowed = true;
							oSprite.div.style.backgroundImage = "url('images/halo.png')";
							oSprite.div.style.backgroundRepeat = "no-repeat";
							oSprite.div.style.backgroundSize = "contain";
							oSprite.img.style.opacity = 0.7;
						}
					}
					else if (oSprite.div.hallowed) {
						oSprite.div.hallowed = false;
						oSprite.div.style.backgroundImage = "";
						oSprite.div.style.backgroundRepeat = "";
						oSprite.div.style.backgroundSize = "";
						oSprite.img.style.opacity = 1;
					}
				}
			}

			for (var j=0;j<oBgLayers.length;j++)
				oBgLayers[j].draw(fRotation, i);
			for (var j=0;j<fadingBgLayers.length;j++)
				fadingBgLayers[j].draw(fRotation, i);
      clonePreviousScreen(i, oPlayer);

			if (oPlanCtn)
				setPlanPos(frameState, lMap);
		}
	}
	for (var i=1;i<nbFrames;i++) {
		(function(i) {
			frameHandlers[i] = setTimeout(function(){renderFrame(i+1)}, SPF*i/nbFrames);
		})(i);
	}
	renderFrame(1);
}
function hideLapSprites(lMap, sID) {
	for (var j=0;j<lMap.arme.length;j++) {
		var fSprite = lMap.arme[j];
		var fItems = fSprite[2];
		for (var k=0;k<fItems.box.length;k++) {
			var kSprite = fItems.box[k];
			kSprite[sID].div.style.display = "none";
		}
	}
	if (lMap.decor) {
		for (var type in lMap.decor) {
			for (var i=0;i<lMap.decor[type].length;i++) {
				var decor = lMap.decor[type][i];
				decor[2][sID].div.style.display = "none";
			}
		}
	}
}
function makeSpriteExplode(fSprite,defaultTeam,k) {
	var src = "explosion";
	if (fSprite.team != -1)
		src += fSprite.team;
	else
		src += defaultTeam;
	fSprite.sprite[k].img.src = "images/sprites/sprite_"+src+".png";
	var oDivs = fSprite.sprite[k].div.getElementsByClassName("sprite-hallow");
	if (oDivs.length)
		fSprite.sprite[k].div.removeChild(oDivs[0]);
}

function correctZ(z) {
	return 7*Math.pow(z/7,0.7);
}
function correctZInv(z0) {
	return 7*Math.pow(z0/7, 1/0.7);
}
function correctCamZ(z,iDeltaX) {
	return correctZ(z)*iCamDist/iDeltaX;
}

function direction(fDir, rotation) {
	return Math[["sin","cos"][fDir]](rotation * Math.PI / 180)
}
