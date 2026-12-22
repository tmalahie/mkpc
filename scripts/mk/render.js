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
function resetRenderState() {
	lastState = undefined;
	clearPendingFrames();
}
function clearPendingFrames() {
	for (var i=0;i<frameHandlers.length;i++)
		clearTimeout(frameHandlers[i]);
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

function correctZ(z) {
	return 7*Math.pow(z/7,0.7);
}
function correctZInv(z0) {
	return 7*Math.pow(z0/7, 1/0.7);
}
function correctCamZ(z,iDeltaX) {
	return correctZ(z)*iCamDist/iDeltaX;
}
