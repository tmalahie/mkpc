function getSubOverride(lMap, conditionOverrides) {
	var conditionOverridesHash = conditionOverrides.join(",");
	return getCurrentLapId({ tours: (lMap.lap||0)+1, demitours: lMap.cp || 0, conditionOverrides: conditionOverrides, conditionOverridesHash: conditionOverridesHash })
}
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
function refreshUsingItems(oKart, lapId) {
	if (!oKart.using.length) return;
	for (var i=0;i<oKart.using.length;i++) {
		var oItem = oKart.using[i];
		oItem.lapId = lapId;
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
	demitours = (currentOverride && currentOverride.lap === tours-1 && currentOverride.cp) || 0;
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
				// Go on with the new override: a checkpoint can be crossed on the same frame
				lMap = getCurrentLMap(nLapId);
				parentLapId = (lMap.parentOverrideId === undefined) ? nLapId : lMap.parentOverrideId;
				nextOverride = oMap.lapOverrides[parentLapId];
				break;
			}
		}
	}
	if (!nextOverride) return;
	var nextCp = getNextCp({ tours: tours });
	if (!fSprite.ailapc && !isAtRouteStart(fSprite, lMap))
		fSprite.ailapc = 1;
	if (enteredCheckpoint(lMap.checkpointCoords[nextCp], fSprite, opts)) {
		if (!fSprite.ailapc)
			fSprite.ailapm = fSprite.ailapm ? 0 : 1; // going back and forth over the line cancels out
		else if (!isItemMidLap(fSprite, lMap, nextOverride, tours)) {
			tours++;
			if (fSprite.ailapt) fSprite.ailapt = tours;
			delete fSprite.ailapm;
		}
	}
	var lapCount = tours-1;
	if ((lapCount > nextOverride.lap) || (lapCount === nextOverride.lap && !nextOverride.cp)) {
		incItemLap(lMap,fSprite,nextOverride);
		return;
	}
	if (isItemBeforeLap(fSprite, nextOverride.lap)) return;
	if (!nextOverride.cp) return;
	if (enteredCheckpoint(lMap.checkpointCoords[nextOverride.cp], fSprite, opts))
		incItemLap(lMap,fSprite,nextOverride);
}
// `lap` starts at 0, and ailapt at 1. An item with ailapm crossed the finish line too early in its
// route to tell whether it ended its lap (see isAtRouteStart), so it may be one lap further.
// Items that don't know their lap rely on the override they are in.
function isItemBeforeLap(fSprite, lap) {
	if (!fSprite.ailapt) return fSprite.ailap < lap;
	var maxLap = fSprite.ailapm ? fSprite.ailapt : fSprite.ailapt-1;
	return maxLap < lap;
}
// After a route change, crossing the finish line only ends the lap once the item has left the
// beginning of its new route
function isAtRouteStart(fSprite, lMap) {
	var route = (lMap.aipoints && lMap.aipoints[fSprite.aimap]) || [];
	return fSprite.aipoint < route.length/4;
}
// The finish line can also be crossed in the middle of a lap (e.g. a figure-8 track).
// The lap isn't over while a checkpoint override of this lap is still to come, unless
// the item can't trigger it there (same lap check as checkItemLap, or a route that bypasses
// the checkpoint): it would keep the previous override forever.
function isItemMidLap(fSprite, lMap, nextOverride, tours) {
	if (oMap.sections || !nextOverride.cp || nextOverride.lap !== tours-1) return false;
	if (isItemBeforeLap(fSprite, nextOverride.lap)) return false;
	return !(fSprite.aipoint >= 0) || routeCrossesCheckpoint(lMap.aipoints[fSprite.aimap], lMap.checkpointCoords[nextOverride.cp]);
}
function routeCrossesCheckpoint(aipoints, oBox) {
	return aipoints.some(function(aipoint, i) {
		var nextPoint = aipoints[(i+1) % aipoints.length];
		return inCheckpoint(oBox, { x: nextPoint[0], y: nextPoint[1] }, { aPos: aipoint, fast: true });
	});
}
function incItemLap(lMap,fSprite,nextOverride) {
	// The end of the previous lap wasn't counted
	if (fSprite.ailapt === nextOverride.lap)
		fSprite.ailapt++;
	delete fSprite.ailapm;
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
		var conditional = isConditionalAiOverride(lMap) || isConditionalAiOverride(nMap);
		if (conditional && fSprite.type === "carapace-bleue") {
			rejoinBlueShellRoute(fSprite, nMap);
			return;
		}
		if ((fSprite.type === "carapace-rouge" || fSprite.type === "carapace-bleue") &&
			(lMap.airoutesmeta?.shell || nMap.airoutesmeta?.shell)) {
			var color = fSprite.type === "carapace-rouge" ? "red" : "blue";
			var oldRoutes = getShellRouteIndices(lMap, color);
			var newRoutes = getShellRouteIndices(nMap, color);
			var index = Math.max(0, oldRoutes.indexOf(fSprite.aimap));
			if (!newRoutes.length) {
				fSprite.aimap = 0;
				fSprite.aipoint = -1;
				return;
			}
			fSprite.aimap = newRoutes[index % newRoutes.length];
		}
		else
			fSprite.aimap %= nMap.aipoints.length;
		if (conditional)
			fSprite.aipoint = -1;
		else
			fSprite.aipoint = 0;
		if (!nMap.aipoints.length || !nMap.aipoints[fSprite.aimap].length) fSprite.aipoint = -1;
	}
}

// A blue shell treats -1 as final homing. Rejoin the nearest eligible segment
// on a conditional route change, keeping -1 only if there is no usable path.
function rejoinBlueShellRoute(fSprite, lMap) {
	var minDist = Infinity;
	fSprite.aimap = 0;
	fSprite.aipoint = -1;
	for (var i of getShellRouteIndices(lMap, "blue")) {
		var points = lMap.aipoints[i];
		if (!isUsableShellPath(points)) continue;
		var segment = closestAiSegment(fSprite.x, fSprite.y, points);
		if (segment.distance2 < minDist) {
			minDist = segment.distance2;
			fSprite.aimap = i;
			fSprite.aipoint = segment.next;
		}
	}
}
