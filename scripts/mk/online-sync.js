function int8ToHexString(arr) {
	return [].slice.call(arr).map(function(x){return x.toString(16).padStart(2,"0")}).join("");
}
function hexStringToInt8(hex) {
	return new Uint8Array(hex.match(/../g).map(function(x) {return parseInt(x,16)})).buffer;
}
function itemDataToHex(type, data) {
	switch (type) {
	case "double":
		return int8ToHexString(new Uint8Array(new Float64Array([data]).buffer,0,8));
	case "float":
		return int8ToHexString(new Uint8Array(new Float32Array([data]).buffer,0,4));
	case "int":
		return int8ToHexString(new Uint8Array(new Int32Array([data]).buffer,0,4));
	case "short":
		return int8ToHexString(new Uint8Array(new Int16Array([data]).buffer,0,2));
	case "byte":
		return int8ToHexString(new Uint8Array(new Int8Array([data]).buffer,0,1));
	}
}
function hexToItemData(type, hex) {
	switch (type) {
	case "double":
		return new Float64Array(hexStringToInt8(hex))[0];
	case "float":
		return new Float32Array(hexStringToInt8(hex))[0];
	case "int":
		return new Int32Array(hexStringToInt8(hex))[0];
	case "short":
		return new Int16Array(hexStringToInt8(hex))[0];
	case "byte":
		return new Int8Array(hexStringToInt8(hex))[0];
	}
}
function itemDataLength(type) {
	switch (type) {
	case "double":
		return 16;
	case "float":
		return 8;
	case "int":
		return 8;
	case "short":
		return 4;
	case "byte":
		return 2;
	}
}

function getOnlinePlayerMapping() {
	return (course != "BB")
	 ? ["x","y","z","speed","speedinc","heightinc","rotation","rotincdir","rotinc","drift","driftinc","driftcpt","size","tourne","tombe","arme","stash","tours","demitours","champi","etoile","megachampi","billball","place"]
	 : ["x","y","z","speed","speedinc","heightinc","rotation","rotincdir","rotinc","drift","driftinc","driftcpt","size","tourne","tombe","arme","stash","ballons","reserve","champi","etoile","megachampi"];
}
function getOnlineCpuMapping() {
	return getOnlinePlayerMapping().concat("aipoint");
}
function applyOnlineKarts(rCode) {
	var playerMapping = getOnlinePlayerMapping();
	var cpuMapping = getOnlineCpuMapping();
	var jCodes = rCode[0];
	for (var i=0;i<jCodes.length;i++) {
		var jCode = jCodes[i];
		var pID = jCode[0][0];
		for (var j=0;j<aKarts.length;j++) {
			var oKart = aKarts[j];
			if (oKart.id == pID) {
				if (jCode[2]) {
					var variablePayload = jCode[2];
					if (variablePayload.controller) {
						oKart.controller = variablePayload.controller;
						if (oKart.controller == identifiant)
							break;
					}
				}
				if (isKartStateApplied(oKart, jCode))
					break;
				var pCode = jCode[1];
				var aX = oKart.x, aY = oKart.y, aZ = oKart.z, aRotation = oKart.rotation, aEtoile = oKart.etoile, aBillBall = oKart.billball, aTombe = oKart.tombe, aDriftCpt = oKart.driftcpt, aChampi = oKart.champi, aItem = oKart.arme, aTours = oKart.tours, aDemitours = oKart.demitours, aReserve = oKart.reserve, aTourne = oKart.tourne;
				var nDemitours;
				var params = oKart.controller ? cpuMapping : playerMapping;
				for (var k=0;k<params.length;k++) {
					var param = params[k];
					var value = pCode[k];
					switch (param) {
					case "demitours":
						nDemitours = value;
						break;
					case "ballons":
						if (course == "BB") {
							while (oKart.ballons.length < value) {
								if (!oKart.ballons.length) {
									oKart.sprite[0].div.style.opacity = 1;
									oKart.sprite[0].img.style.display = "";
									oPlanCharacters[j].style.display = "block";
									oPlanCharacters2[j].style.display = "block";
									oKart.loose = false;
								}
								addNewBalloon(oKart);
							}
							while (oKart.ballons.length > value) {
								popBalloon(oKart);
							}
						}
						break;
					default:
						oKart[params[k]] = value;
					}
				}
				if (nDemitours >= 0) {
					var lMap = getCurrentLMap(getCurrentLapId(oKart));
					oKart.demitours = (getLastCp(oKart)+nDemitours)%lMap.checkpoint.length;
				}
				if ((oKart.billball >= 25) && !aBillBall) {
					oKart.sprite[0].img.src = "images/sprites/sprite_billball.png";
					resetSpriteHeight(oKart.sprite[0]);
					oKart.aipoint = undefined;
				}
				else if ((oKart.etoile >= 50) && !aEtoile)
					oKart.sprite[0].img.src = getStarSrc(oKart.personnage);
				else if ((aEtoile && !oKart.etoile) || (aBillBall && !oKart.billball)) {
					oKart.sprite[0].img.src = getSpriteSrc(oKart.personnage);
					resumeSpriteSize(oKart.sprite[0]);
				}
				if (aItem && aItem.startsWith("champi") && ((aItem !== oKart.arme) || (aItem === "champior")) && oKart.champi > aChampi)
					oKart.champiType = CHAMPI_TYPE_ITEM;
				else if (!oKart.champi)
					delete oKart.champiType;
				if ((aTours !== oKart.tours) || (aDemitours !== oKart.demitours)) {
					var sID = getScreenPlayerIndex(j);
					if (sID < oPlayers.length)
						updateLapHud(sID);
					handleCpChange(aTours,aDemitours, j);
				}
				handleConditionalOverrides(aX,aY, j);
				if (oKart.aipoint >= oKart.aipoints.length)
					oKart.aipoint = 0;
				if (aReserve !== oKart.reserve) {
					var sID = getScreenPlayerIndex(j);
					if (sID < oPlayers.length)
						updateBalloonHud(document.getElementById("compteur0"),oKart);
				}
				updateProtectFlag(oKart);
				if (oKart.z && !aZ && isActivelyGrinding(oKart))
					railTrick(oKart);
				if (aTombe && !oKart.tombe) {
					oKart.sprite[0].img.style.display = "block";
					if (course == "BB") {
						for (var k=0;k<oKart.ballons.length;k++)
							oKart.ballons[k][0].img.style.display = "block";
					}
					var sID = getScreenPlayerIndex(j);
					if (sID < oPlayers.length) {
						oContainers[sID].style.opacity = 1;
						resetRenderState();
					}
				}
				if (!aTombe && oKart.tombe) {
					stopGrinding(j);
					oKart.sprite[0].img.style.display = "none";
					oKart.frminv = 10;
					if (oKart.tombe > 2) {
						if (course == "BB") {
							for (var k=0;k<oKart.ballons.length;k++)
								oKart.ballons[k][0].img.style.display = "none";
						}
						if (oKart.marker)
							oKart.marker.div[0].style.display = "none";
						oKart.aX = aX;
						oKart.aY = aY;
						oKart.aRotation = aRotation;
					}
				}
				if ((aDriftCpt >= fTurboDriftCpt) && (oKart.driftcpt < fTurboDriftCpt)) {
					if (oKart.driftinc) {
						if (oKart.driftcpt < (fTurboDriftCpt - 10))
							oKart.driftSprite[0].setState(0);
					}
					else
						resetDriftSprite(oKart);
				}
				else {
					if ((aDriftCpt < fTurboDriftCpt) && (oKart.driftcpt >= fTurboDriftCpt))
						oKart.driftSprite[0].setState(1);
					if ((aDriftCpt < fTurboDriftCpt2) && (oKart.driftcpt >= fTurboDriftCpt2))
						oKart.driftSprite[0].setState(2);
				}
				if (!oKart.turnSound && oKart.tourne) {
					oKart.turnSound = playDistSound(oKart,"musics/events/spin.mp3",(course=="BB")?80:50);
					if (!oKart.frminv) oKart.frminv = 10;
				}
				if (oKart.turnSound && !oKart.tourne)
					oKart.turnSound = undefined;
				if ((!aTourne && oKart.tourne) || (!aBillBall && oKart.billball))
					stopGrinding(j);

				for (var k=jCode[0][1];k<rCode[2];k++)
					move(j, true);
				if (oSpecCam && oSpecCam.playerId === j) {
					oSpecCam.reset({
						smooth: true,
						since: rCode[2]-jCode[0][1]
					});
				}
				break;
			}
		}
	}
}
// Overlapping updates get the same kart states several times
function isKartStateApplied(oKart, jCode) {
	var stateTime = jCode[0][1];
	var stateKey = stateTime +":"+ jCode[1].join(",");
	if ((stateTime < oKart.syncedAt) || (stateKey === oKart.syncedState))
		return true;
	oKart.syncedAt = stateTime;
	oKart.syncedState = stateKey;
	return false;
}
// Leaves out the item states that would undo a more recent one. `since` is the time to ask the next
// changes from: a state left out because of a local change still on its way is asked for again, as
// it may turn out to be the most recent.
function filterOnlineItems(updatedItems, seq, serverTime) {
	var since = serverTime;
	var newItems = updatedItems.filter(function(updatedItem) {
		var uId = updatedItem[0], uData = updatedItem[4], uKey = updatedItem[5];
		var ownItem = ownOnlineItems[uKey];
		if (ownItem)
			setOnlineItemId(ownItem, uId);
		if (removedOnlineItems[uId])
			return false;
		var uType = itemTypes[updatedItem[1]];
		var uItem = uType && items[uType].find(function(item) {
			return (item.id == uId);
		});
		if (!uData) {
			removedOnlineItems[uId] = true;
			return !!uItem;
		}
		if (uItem && hasLocalItemChange(uItem, seq)) {
			since = Math.min(since, updatedItem[3]);
			return false;
		}
		var stateKey = updatedItem.join(",");
		if (appliedOnlineItems[uId] === stateKey)
			return false;
		appliedOnlineItems[uId] = stateKey;
		return true;
	});
	return {items: newItems, since: since};
}
// Whether the server may not have had our last change of the item when it answered this update
function hasLocalItemChange(item, seq) {
	return (syncItems.indexOf(item) !== -1) || (item.syncSeq > seq) || !!(item.syncRequest && !item.syncRequest.answered);
}
function setOnlineItemId(item, id) {
	item.id = id;
	if (item.deleted)
		markOnlineItemRemoved(item);
}
// A removed item never comes back, whatever a response sent before its removal says
function markOnlineItemRemoved(item) {
	if (item.id && !onlineSpectatorId)
		removedOnlineItems[item.id] = true;
}
function applyOnlineItems(updatedItems, serverTime) {
	var localKarts = [];
	if (!onlineSpectatorId) {
		for (var i=0;i<aKarts.length;i++) {
			var oKart = aKarts[i];
			if (!i || oKart.controller == identifiant)
				localKarts.push(i);
		}
	}
	for (var i=0;i<updatedItems.length;i++) {
		var updatedItem = updatedItems[i];
		var uId = updatedItem[0];
		var uType = itemTypes[updatedItem[1]];
		if (!uType) continue;
		var uData = updatedItem[4];
		var uItem = items[uType].find(function(item) {
			return (item.id == uId);
		});
		if (uItem && !uData) {
			supprime(uItem, false);
			updatedItem[2] = 0;
		}
	}
	var lapId = getCurrentLapId(getPlayerAtScreen(0));
	for (var i=0;i<updatedItems.length;i++) {
		var updatedItem = updatedItems[i];
		var uId = updatedItem[0];
		var uType = itemTypes[updatedItem[1]];
		var uHolder = updatedItem[2];
		var uConn = updatedItem[3];
		var uData = updatedItem[4];
		var uItem = items[uType].find(function(item) {
			return (item.id == uId);
		});
		var toAdd = false;
		if (!uItem) {
			if (uData) {
				uItem = {
					id: uId,
					type: uType,
					lapId: 0
				};
				toAdd = true;
			}
		}
		if (uData) {
			var cur = 0;
			var itemBehavior = itemBehaviors[uType];
			for (var j=0;j<itemBehavior.sync.length;j++) {
				var syncParams = itemBehavior.sync[j];
				if (syncParams.type === "custom") {
					var dc = uData.substr(cur);
					var decoded = syncParams.decode(dc);
					if (decoded.data !== undefined)
						uItem[syncParams.key] = decoded.data;
					cur += decoded.curSize;
				}
				else {
					var dl = itemDataLength(syncParams.type);
					var dc = uData.substr(cur,dl);
					if (dc.length == dl)
						uItem[syncParams.key] = hexToItemData(syncParams.type, dc);
					cur += dl;
				}
			}
			if (toAdd)
				addNewItem(null,uItem);
		}
		for (var j=0;j<aKarts.length;j++) {
			var oKart = aKarts[j];
			var oItemId = oKart.using.indexOf(uItem);
			if (oKart.id == uHolder) {
				if (oItemId == -1) {
					oKart.using.push(uItem);
					uItem.lapId = getCurrentLapId(oKart);
					uItem.sender = oKart;
					if ((oKart.using.length > 1) && !oKart.rotitem)
						oKart.rotitem = 0;
				}
			}
			else {
				if (oItemId != -1) {
					oKart.using.splice(oItemId,1);
					uItem.lapId = getCurrentLapId(oKart);
					if (oKart.using.length)
						updateUsingItemsHud(oKart);
					else
						consumeItemIfDouble(j);
				}
			}
			moveUsingItems(oKart, true);
		}
		if (uData && (uHolder == 0)) {
			var start = uConn;
			var end = serverTime;
			var moveFn = itemBehaviors[uType].move;
			if (moveFn && (itemBehaviors[uType].onlineResync !== false)) {
				var checkCollisions = itemBehaviors[uType].checkCollisions;
				function checkLocalCollisions(fSprite) {
					for (var j=0;j<localKarts.length;j++) {
						var l = localKarts[j];
						var lKart = aKarts[l];
						collisionLap = getCurrentLapId(lKart);
						if (!lKart.loose && !lKart.tourne && !lKart.protect && !lKart.fell)
							checkCollisions(fSprite, l);
					}
				}
				var ctx = {onlineSync: true, checkCollisions: checkLocalCollisions};
				collisionTest = COL_OBJ;
				collisionLap = lapId;
				for (var k=start;k<end;k++) {
					if (uItem.deleted)
						break;
					moveFn(uItem, ctx);
					if (checkCollisions)
						checkLocalCollisions(uItem);
				}
			}
		}
	}
}
function handleOnlineRaceEnd(rCode) {
	if (typeof MK_DEV !== "undefined" && MK_DEV) mkDevLog("raceEnd", {race: iRaceCount, online: true, ranking: rCode[3].map(function(p) { return p[0]; })});
	function displayRankings() {
		if (typeof MK_DEV !== "undefined" && MK_DEV) mkDevLog("screen", {name: "results"});
		var oPlayer = getPlayerAtScreen(0);
		if (course == "BB") {
			oPlayer.arme = false;
			oPlayer.speed = 0;
			supprArme(0);
		}
		oPlayer.speedinc = 0;
		oPlayer.rotinc = 0;
		oPlayer.rotincdir = 0;
		oPlayer.sprite[0].setState(0);
		stopDrifting(0);
		var infos0 = document.getElementById("infos0");
		infos0.innerHTML = "";
		infos0.style.border = "solid 1px black";
		infos0.style.opacity = 0.7;
		infos0.style.fontSize = Math.round(iScreenScale*1.5+4) +"pt";
		infos0.style.fontFamily = "Courier";
		infos0.style.top = iScreenScale * 3 +"px";
		infos0.style.left = Math.round(iScreenScale*25+10) +"px";
		infos0.style.backgroundColor = iTeamPlay ? "blue":"#063";
		infos0.style.color = primaryColor;
		var oTrs = new Array();
		var oTds = new Array();
		for (i=0;i<rCode[3].length;i++) {
			var pCode = rCode[3][i];
			var oTr = document.createElement("tr");
			oTds[i] = new Array();
			if (pCode[0] == identifiant) {
				oTr.style.backgroundColor = rankingColor(0);
				document.getElementById("infoPlace0").innerHTML = i+1;
				document.getElementById("infoPlace0").style.visibility = "visible";
			}
			else if (pCode[4] != -1)
				oTr.style.backgroundColor = cTeamColors.primary[pCode[4]];
			var oTd = document.createElement("td");
			oTd.innerHTML = toPlace(i+1);
			oTds[i][0] = document.createElement("td");
			if (shareLink.options && shareLink.options.timeTrial && pCode[5])
				oTds[i][0].innerHTML = '<span style="font-size: '+ Math.round(iScreenScale*1+3) +'pt">'+ pCode[1] +'</span><br /><span style="font-size: '+ Math.round(iScreenScale*0.75+2) +'pt">'+timeStr(pCode[5])+'</span>';
			else
				oTds[i][0].innerHTML = pCode[1];
			oTds[i][0].id = "j"+i;
			oTds[i][1] = document.createElement("td");
			oTds[i][1].innerHTML = pCode[2];
			var oSmall = document.createElement("small");
			oSmall.innerHTML = ((pCode[3]<0) ? "":"+") + pCode[3];
			oTr.appendChild(oTd);
			oTr.appendChild(oTds[i][0]);
			oTds[i][1].appendChild(oSmall);
			oTr.appendChild(oTds[i][1]);
			if (iTeamPlay) {
				oTr.style.textShadow = "-1px 0 #603, 0 1px #603, 1px 0 #603, 0 -1px #603";
				for (var j=0;j<oTds[i].length;j++)
					oTds[i][j].style.padding = '0 '+ Math.round(iScreenScale/2) +'px';
			}
			infos0.appendChild(oTr);
			oTrs[i] = oTr;
		}
		handleRankingStyle();
		var oTr = document.createElement("tr");
		var oTd = document.createElement("td");
		oTd.setAttribute("colspan", 3);
		var oContinue = document.createElement("input");
		oContinue.type = "button";
		oContinue.value = toLanguage("CONTINUE", "CONTINUER");
		oContinue.style.width = "100%";
		oContinue.style.height = "100%";
		oContinue.style.fontSize = iScreenScale*3 +"pt";
		var forceClic = true;
		function updateTable() {
			infos0.style.display = "none";
			for (var i=0;i<rCode[3].length;i++)
				rCode[3][i][2] += rCode[3][i][3];
			var fin = rCode[3].length-1;
			for (i=0;i<fin;i++) {
				var max = 0;
				var mID = 0;
				for (var j=i;j<rCode[3].length;j++) {
					if (rCode[3][j][2] >= max) {
						max = rCode[3][j][2];
						mID = j;
					}
				}
				var aCode = rCode[3][i];
				rCode[3][i] = rCode[3][mID];
				rCode[3][mID] = aCode;
			}
			for (i=0;i<oTds.length;i++) {
				var pCode = rCode[3][i];
				oTds[i][0].innerHTML = toPerso(pCode[1]);
				oTds[i][1].innerHTML = pCode[2];
				if (pCode[0] == identifiant)
					oTrs[i].style.backgroundColor = rankingColor(0);
				else if (pCode[4] != -1)
					oTrs[i].style.backgroundColor = cTeamColors.primary[pCode[4]];
				else
					oTrs[i].style.backgroundColor = "";
			}

			var oTeamTable;
			if (iTeamPlay && shareLink.options && shareLink.options.localScore) {
				var teamsRecap = new Array(selectedNbTeams).fill(0);
				for (var i=0;i<rCode[3].length;i++)
					teamsRecap[rCode[3][i][4]] += rCode[3][i][2];
				oTeamTable = createTeamTable(teamsRecap);
			}

			var forceClic2 = true;
			setTimeout(function() {
				infos0.style.display = "";
				if (oTeamTable)
					oTeamTable.style.visibility = "visible";
				if(!isChatting())
					oContinue.focus()
			}, 500);

			setTimeout(function(){if(forceClic2)continuer();}, (typeof MK_DEV !== "undefined" && MK_DEV ? mkDevTime(5000):5000));
			oContinue.onclick = function() {
				forceClic2 = false;
				hadInputDuringRace = true;
				continuer();
			};
		}
		oContinue.onclick = function() {
			forceClic = false;
			hadInputDuringRace = true;
			updateTable();
		};
		setTimeout(function(){if(forceClic)updateTable();}, (typeof MK_DEV !== "undefined" && MK_DEV ? mkDevTime(5000):5000));

		oTd.appendChild(oContinue);
		oTr.appendChild(oTd);
		infos0.appendChild(oTr);
		infos0.style.display = "";
		if (!isChatting())
			oContinue.focus();
		resetEvents();
		window.onbeforeunload = logGameTime;
		supprArme(0);
		resetWrongWay(oPlayer);
		if (bMusic||iSfx)
			startEndMusic();
		finishing = true;
		document.getElementById("racecountdown").innerHTML = rCode[4]-(course=="BB"?6:5);
		if (!onlineSpectatorId || (onlineSpectatorState === "queuing")) {
			document.getElementById("waitrace").style.visibility = "visible";
			dRest();
		}
		document.getElementById("compteur0").innerHTML = "";
		for (var i=0;i<oRoulettesPrefixes.length;i++) {
			var prefix = oRoulettesPrefixes[i];
			document.getElementById("roulette"+prefix+0).innerHTML = "";
			document.getElementById("scroller"+prefix+0).style.visibility = "hidden";
		}
		updateItemCountdownHud(0, null);
		var lakitu = document.getElementById("lakitu0");
		if (lakitu) lakitu.style.display = "none";
		if (onlineSpectatorState === "queuing") {
			forceClic = false;
			hadInputDuringRace = true;
			infos0.style.display = "none";
			xhr("getCourse.php", getOnlineCourseParams({
				spectator: onlineSpectatorId
			}), function(reponse) {
				if (!reponse)
					return false;
				try {
					reponse = JSON.parse(reponse);
				}
				catch (e) {
					return false;
				}
				if (reponse.found)
					setSpectatorId(undefined);
				nextRace();
				return true;
			});
		}
	}
	if (course == "BB") {
		var firstID = rCode[3][0][0];
		var firstTeam = rCode[3][0][4];
		for (var i=0;i<aKarts.length;i++) {
			var oKart = aKarts[i];
			if (iTeamPlay ? (oKart.team!=firstTeam):(oKart.id != firstID)) {
				if (oKart.ballons.length && !oKart.tourne) {
					do {
						popBalloon(oKart);
					} while (oKart.ballons.length);
					oKart.spin(20);
					if (oKart != oPlayers[0])
						playDistSound(oKart,"musics/events/spin.mp3",(course=="BB")?80:50);
				}
			}
			else if (oKart != oPlayers[0])
				oKart.loose = true;
		}
		setTimeout(displayRankings, 1000);
	}
	else
		displayRankings();
}
function syncOnline() {
	var now = performance.now();
	onlineSyncWindow.getLost(now).forEach(failOnlineUpdate);
	if (onlineSyncWindow.canSend(now))
		resetDatas();
}
function resetDatas() {
	var seq = onlineSyncSession + (++onlineSyncCount);
	var oPlayer = oPlayers[0];
	var playerMapping = getOnlinePlayerMapping();
	var playerMappingExtra = (course != "BB") ? ["finaltime"]:[];
	var cpuMapping = getOnlineCpuMapping();
	var payload = {
		player: [],
		extra: {},
		item: [],
		seq: seq,
		lastcon: connecte
	};
	var payloadsToSync = [{
		params: payload.player,
		mapping: playerMapping,
		kart: oPlayer
	}];
	if (onlineSpectatorId)
		delete payload.player;
	else {
		for (var i=0;i<aKarts.length;i++) {
			var oKart = aKarts[i];
			if (oKart.controller == identifiant) {
				if (!payload.cpu) payload.cpu = {};
				payload.cpu[oKart.id] = [];
				payloadsToSync.push({
					params: payload.cpu[oKart.id],
					mapping: cpuMapping,
					kart: oKart
				});
			}
		}
		for (var j=0;j<payloadsToSync.length;j++) {
			var payloadToSync = payloadsToSync[j];
			var oParams = payloadToSync.params, oKart = payloadToSync.kart;
			var params = payloadToSync.mapping;
			oParams.length = params.length;
			for (var i=0;i<params.length;i++) {
				var param = params[i];
				var value;
				switch (param) {
				case "demitours":
					if (course != "BB")
						value = getCpScore(oKart);
					break;
				case "ballons":
					if (course == "BB")
						value = oKart.ballons.length;
					break;
				default:
					value = oKart[params[i]];
				}
				oParams[i] = value;
			}
			var oExtra = {};
			for (var i=0;i<playerMappingExtra.length;i++) {
				if (oKart[playerMappingExtra[i]])
					oExtra[playerMappingExtra[i]] = oKart[playerMappingExtra[i]];
			}
			if (Object.keys(oExtra).length)
				payload.extra[oKart.id] = oExtra;
		}
	}
	if (!Object.keys(payload.extra).length)
		delete payload.extra;
	var aSyncItems = Array.from(new Set(syncItems));
	var nSyncItems = [];
	if (!onlineSpectatorId) {
		for (var i=0;i<aSyncItems.length;i++) {
			var syncItem = aSyncItems[i];
			var itemData = "";
			if (syncItem.deleted) {
				if (!syncItem.id && !syncItem.syncKey) continue;
			}
			else {
				var itemBehavior = itemBehaviors[syncItem.type];
				for (var j=0;j<itemBehavior.sync.length;j++) {
					var syncParams = itemBehavior.sync[j];
					if (syncParams.type === "custom")
						itemData += syncParams.encode(syncItem[syncParams.key]);
					else
						itemData += itemDataToHex(syncParams.type,syncItem[syncParams.key]||0);
				}
			}
			if (itemData.length % 2)
				itemData += "0";
			var itemPayload = {
				data: itemData
			};
			for (var j=0;j<payloadsToSync.length;j++) {
				var oKart = payloadsToSync[j].kart;
				if (oKart.using.indexOf(syncItem) !== -1) {
					itemPayload.holder = oKart.id;
					break;
				}
			}
			if (syncItem.id)
				itemPayload.id = syncItem.id;
			else {
				if (!syncItem.syncKey) {
					syncItem.syncKey = onlineSyncSession + (++onlineItemCount);
					ownOnlineItems[syncItem.syncKey] = syncItem;
				}
				itemPayload.key = syncItem.syncKey;
				itemPayload.type = itemTypes.indexOf(syncItem.type);
				nSyncItems.push(syncItem);
			}
			syncItem.syncSeq = seq;
			payload.item.push(itemPayload);
		}
	}
	syncItems.length = 0;
	if (course == "BB")
		payload.battle = 1;
	else {
		if (oMap.tours != 3)
			payload.laps = oMap.tours;
	}
	if (onlineSpectatorId)
		payload.spectator = onlineSpectatorId;
	sendOnlineUpdate(payload, seq, aSyncItems, nSyncItems);
}
function sendOnlineUpdate(payload, seq, sentItems, newItems) {
	var request = onlineSyncWindow.sent(performance.now());
	request.seq = seq;
	request.items = sentItems;
	sentItems.forEach(function(item) {
		item.syncRequest = request;
	});
	var options = {
		method: 'post',
		body: JSON.stringify(payload)
	};
	if (typeof AbortController !== "undefined") {
		request.controller = new AbortController();
		options.signal = request.controller.signal;
	}
	fetch('api/reload.php', options).then(function(response) {
		return response.json();
	}).then(function(rCode) {
		if (request.lost || !refreshDatas) return;
		request.answered = true;
		var now = performance.now();
		onlineSyncWindow.markOvertaken(request, now);
		onlineSyncWindow.received(request, now);
		try {
			handleOnlineResponse(rCode, seq, newItems);
		}
		catch (e) {
			console.error(e);
			logGameError(e);
		}
	}).catch(function(e) {
		if (request.lost || !refreshDatas) return;
		console.error(e);
		failOnlineUpdate(request);
	});
}
// The server may have processed it all the same: sending its items again is safe, thanks to their
// key and to the sequence number.
function failOnlineUpdate(request) {
	request.lost = true;
	onlineSyncWindow.failed(request, performance.now());
	if (request.controller)
		request.controller.abort();
	for (var i=request.items.length-1;i>=0;i--) {
		var item = request.items[i];
		if ((item.syncSeq === request.seq) && (syncItems.indexOf(item) === -1))
			syncItems.unshift(item);
	}
}
function handleOnlineResponse(rCode, seq, newItems) {
	if (rCode == -1) {
		refreshDatas = false;
		iDeco();
		interruptGame();
		return;
	}
	var newItemIds = rCode[1][0];
	for (var i=0;i<newItemIds.length;i++) {
		if (newItems[i])
			setOnlineItemId(newItems[i], newItemIds[i]);
	}
	// Each response has everything that changed since the last one applied: when they arrive out of
	// order, the older ones have nothing to add.
	var serverTime = rCode[2];
	if ((serverTime < lastOnlineSync) || ((serverTime == lastOnlineSync) && (seq < lastOnlineSyncSeq))) return;
	lastOnlineSync = serverTime;
	lastOnlineSyncSeq = seq;
	applyOnlineKarts(rCode);
	var updates = filterOnlineItems(rCode[1][1], seq, serverTime);
	applyOnlineItems(updates.items, serverTime);
	connecte = updates.since;
	if (rCode[3]) {
		refreshDatas = false;
		handleOnlineRaceEnd(rCode);
	}
}

var syncItems = [];
var onlineSyncWindow = createSyncWindow(SPF);
// The server compares the sequence numbers of a same session only (php/includes/onlineSyncUtils.php)
var onlineSyncSession = Math.floor(1 + Math.random()*0x7FFFFFFE)*0x100000;
var onlineSyncCount = 0, onlineItemCount = 0;
var lastOnlineSync = 0, lastOnlineSyncSeq = 0;
var ownOnlineItems = {}, removedOnlineItems = {}, appliedOnlineItems = {};
