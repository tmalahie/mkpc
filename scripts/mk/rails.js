var railGlobalConfig = {
	hitboxW: 5,
	magnetW: 10,
	minEnterAngle: 0.6,
	minComboAngle: 0.4,
	sparkCpt: 3,
	miniTurboCpt: 5,
	superTurboCpt: 25,
	miniTurboTime: 15,
	superTurboTime: 30,
	superTurboExitTime: 15,
	boostW: 22,
	boostH: 22,
	boostR: 63/22,
	boostX: 0.3,
	boostDX: 0.04,
	angleTilt0: 45,
	angleTiltRot: 15,
	angleTiltJitter: 3,
	minSpeed0: 1.8,
	minSpeed1: 1.6,
	baseSpeed: 7.5,
	turboSpeed: 10,
	idleSpeed: 5,
	minIdleAngle: 0.9,
	minZ0: 2
};
function inRail(aX,aY,aZ, iX,iY,iZ, aZ0,aR,aS, previousRail) {
	var lMap = getCurrentLMap(collisionLap);
	var aRails = lMap.rails;
	if (!aRails) return false;
	var res;
	var oRailsProps = lMap.railProps;

	if (oRailsProps) {
		var zH = getFloorHeight(lMap, aX,aY,aZ0);
		if (aZ0) aZ += aZ0;
		if (zH) {
			if (zH > aZ)
				aZ = zH;
		}
	}
	for (var i=0;i<aRails.length;i++) {
		var oRail = aRails[i];
		var oRailProps = (oRailsProps && oRailsProps[i]) || {};
		var iZ0 = oRailProps.z && getPointHeight(oRailProps.z);
		if (iZ0 > aZ)
			continue;
		if (iZ > Math.max(iZ0||0,railGlobalConfig.minZ0))
			continue;
		var minAngleSimilarity = railGlobalConfig.minEnterAngle;
		if (previousRail || iZ)
			minAngleSimilarity = railGlobalConfig.minComboAngle;
		else if (aS < railGlobalConfig.idleSpeed)
			minAngleSimilarity = railGlobalConfig.minIdleAngle;
		var isAirborneKart = iZ && (aR != null) && !previousRail;
		var hitboxW = isAirborneKart ? railGlobalConfig.magnetW : railGlobalConfig.hitboxW;
		var nRes = getGrindingLine(aX,aY,aZ,aZ0,aR,iX,iY, oRail, hitboxW,minAngleSimilarity);
		if (nRes && (!res || (nRes.d2 < res.d2))) {
			res = nRes;
			var iZ1 = oRailProps.z0 && getPointHeight(oRailProps.z0);
			res.z0 = iZ1 || iZ0;
		}
	}
	return res;
}
function railExists(lMap, aRails) {
	if (!lMap.rails) return false;
	var sRails;
	for (var i=0;i<lMap.rails.length;i++) {
		var aRails2 = lMap.rails[i];
		if (aRails2.length !== aRails.length)
			continue;
		sRails = sRails || JSON.stringify(aRails);
		if (JSON.stringify(aRails2) === sRails)
			return true;
	}
	return false;
}

function isActivelyGrinding(oKart) {
	return oKart.rail && !oKart.rail.exiting;
}
function checkRailEnter(getId, aPosX,aPosY,aPosZ, callback) {
	var oKart = aKarts[getId];
	if (oKart.speed > railGlobalConfig.minSpeed0 && !oKart.tourne) {
		var oRail = inRail(aPosX,aPosY,aPosZ, oKart.x,oKart.y,oKart.z, oKart.z0||0,oKart.rotation-angleDrift(oKart),oKart.speed,oKart.rail);
		if (callback) callback(oRail);
		if (oRail) {
			if (!oKart.cpu)
				oKart.ctrled = oKart.ctrl;
			if (oKart.driftinc)
				releaseDriftTurbo(oKart);
			stopDrifting(getId, { preserveTurbo:true });
			delete oKart.shift;
			oKart.z = 0;
			oKart.heightinc = 0;
			oKart.drift = 0;
			delete oKart.jumped;
			var boostSprite = new Sprite("drift");
			function easeTransform(x) {
				return 25*Math.atan(17*x-16.43) + 36.75;
			}
			for (var i=0;i<oPlayers.length;i++) {
				boostSprite[i].nbSprites = 3;
				boostSprite[i].w = railGlobalConfig.boostW;
				boostSprite[i].h = railGlobalConfig.boostH;
				boostSprite[i].z = -1.6 * (1 + 0.8*(oKart.sprite[i].w/32-1));
				oKart.sprite[i].div.style.transformOrigin = "50% "+ easeTransform(oKart.sprite[i].h/oKart.sprite[i].w).toFixed(1) +"%";
				boostSprite[i].div.style.display = "block";
				boostSprite[i].setState(railGlobalConfig.boostX);
			}
			oKart.x = oRail.x;
			oKart.y = oRail.y;
			if (oKart === oPlayers[0])
				clLocalVars.railed = true;
			oKart.rail = {
				polyline: oRail.lines,
				line: oRail.line,
				dir: oRail.dir,
				side: oRail.side,
				z0: oRail.z0,
				boostcpt: 0,
				boostSprite: boostSprite,
				angleTilt: 0
			};
		}
	}
	else if (callback)
		callback(null);
}
function checkNextRail(getId, aPosX,aPosY,aPosZ, shouldEnd) {
	var oKart = aKarts[getId];
	var oRail = oKart.rail, newRail;
	checkRailEnter(getId, aPosX,aPosY,aPosZ, function(res) {
		newRail = res;
		if (newRail || shouldEnd)
			stopGrinding(getId);
	});
	if (newRail) {
		if ((oRail.exitReason === 'end') && oRail.angleTilt) {
			if (!oRail.exitCooldown)
				oKart.rail.boostcpt = oRail.boostcpt;
			oKart.rail.angleTilt = oRail.angleTilt;
			oKart.rail.side = oRail.side;
		}
		else {
			oKart.rail.lastboostcpt = oRail.boostcpt;
			oKart.rail.angleTilt = 25;
			if (aPosZ && oRail.shiftTilt)
				oKart.rail.side = oRail.shiftTilt;
		}
	}
	else if (shouldEnd && (oRail.exitReason === 'stunt') && (oRail.boostcpt >= railGlobalConfig.superTurboCpt) && (oKart.turbodrift > 15)) {
		oKart.turbodrift += railGlobalConfig.superTurboExitTime;
		oKart.turbodrift0 = oKart.turbodrift;
	}
}
function followRail(oRail,oKart) {
	var w0 = cappedRelSpeed(oKart);
	do {
		const { x0, y0, x1, y1, x2, y2, u0, v0, d0, l, xH, yH } = getRailLineCoords(oRail,oKart,{});
		oKart.heightinc = 0;
		oKart.rotinc = 0;
		if (!oRail.init) {
			oRail.init = true;
			var u1 = x2-x1, v1 = y2-y1;
			if (u1 || v1) {
				var targetAngle = nearestAngle(Math.atan2(u1,v1)*180/Math.PI,oKart.rotation||0, 360);
				var angleDiff = targetAngle-oKart.rotation;
				var maxRotInc = 60;
				if (Math.abs(angleDiff) > maxRotInc) {
					oRail.init = false;
					oKart.rotation += maxRotInc*Math.sign(angleDiff);
				}
				else
					oKart.rotation = targetAngle;
			}
		}
		if (canMoveTo(x0,y0,oKart.z, xH-x0,yH-y0, oKart.protect, oKart.z0)) {
			oKart.x = xH;
			oKart.y = yH;
		}
		w0 -= (1-l)*d0;
		if (w0 > 0) {
			oRail.line += oRail.dir;
			if ((oRail.line < 0) || (oRail.line >= oRail.polyline.length-1)) {
				if (l < 1)
					oRail.line -= oRail.dir;
				else {
					oRail.exiting = true;
					oRail.exitReason = 'end';
				}
				break;
			}
			else
				delete oRail.init;
		}
	} while (w0 > 0);
}
function getRailLineCoords(oRail,oKart,opts) {
	var oLines = oRail.polyline;
	var oPoint1 = oLines[oRail.line], oPoint2 = oLines[oRail.line+1];
	if (oRail.dir < 0) {
		oPoint1 = oPoint2;
		oPoint2 = oLines[oRail.line];
	}
	var x0 = oKart.x, y0 = oKart.y;
	var x1 = oPoint1[0], y1 = oPoint1[1];
	var x2 = oPoint2[0], y2 = oPoint2[1];
	var u0 = oPoint2[0]-oPoint1[0], v0 = oPoint2[1]-oPoint1[1];
	var d0 = Math.hypot(u0,v0);
	var l = projete(x0,y0, x1,y1,x2,y2);
	if (opts.clamp) l = Math.min(Math.max(l,0),1);
	var xH = x1 + l*(x2-x1), yH = y1 + l*(y2-y1);
	return { x0, y0, x1, y1, x2, y2, u0, v0, d0, l, xH, yH };
}
function handleKartRail(getId, aPosX,aPosY,aPosZ) {
	var oKart = aKarts[getId];
	var oRail = oKart.rail;
	var shouldEnd = false, shouldCheckRail = false;
	var tiltJitter = 0;
	var z0 = oRail.z0 && !(oKart.z0 > oRail.z0) ? oRail.z0 : oKart.z0;
	if (oRail.exiting) {
		if (oKart.sparkSound) {
			fadeOutMusic(oKart.sparkSound, oKart.sparkSound.volume/vSfx,0.8, false, vSfx);
			oKart.sparkSound = undefined;
		}
		switch (oRail.exitReason) {
		case 'end':
			shouldCheckRail = true;
			if (oRail.exitCooldown) {
				oRail.exitCooldown++;
				if (oRail.exitCooldown >= 3)
					shouldEnd = true;
			}
			else {
				oRail.exitCooldown = 1;
				for (var i=0;i<oPlayers.length;i++)
					oRail.boostSprite[i].div.style.display = "none";
			}
			if (oRail.angleTilt > 0)
				oRail.angleTilt = Math.max(oRail.angleTilt*1.1 - 20, 0);
			break;
		case 'stunt':
			shouldCheckRail = true;
			if (aPosZ) {
				oKart.rotinc = 0;
				if (oRail.shiftTilt) {
					if (oRail.shiftTilt === oRail.side)
						oRail.angleTilt = Math.max(oRail.angleTilt - 60, -360);
					else
						oRail.angleTilt = Math.min(oRail.angleTilt + 40, 360);
				}
				else if (oRail.angleTilt > 0)
					oRail.angleTilt = Math.max(oRail.angleTilt - 10, 0);
				if (oRail.shiftSince < 10)
					oRail.shiftSince++;
				var rotinc = Math.sign(oKart.rotincdir);
				if (oRail.shiftCtrl !== 2) {
					if (oKart.cpu || !oRail.shiftTilt)
						oRail.shiftCtrl = 2;
					else if (oRail.shiftCtrl === 1) {
						if (rotinc)
							oRail.shiftCtrl = 2;
					}
					else if (rotinc !== oRail.shiftTilt)
						oRail.shiftCtrl = rotinc ? 2:1;
				}
				if (oRail.shiftCtrl !== 2)
					rotinc = oRail.shiftTilt;
				if (!oRail.shiftTilt)
					rotinc *= 2.5;
				else if (oRail.shiftSince >= 5) {
					if (!oRail.shiftCtrl)
						rotinc *= 4.5 + (oRail.shiftSince-5);
					else
						rotinc *= 1.5;
				}
				else if (rotinc !== -oRail.shiftTilt)
					rotinc *= 4;
				else
					rotinc *= 0;
				if (rotinc) {
					var fMoveX = rotinc * direction(1, oKart.rotation), fMoveY = -rotinc * direction(0, oKart.rotation);
					if (canMoveTo(oKart.x,oKart.y,oKart.z, fMoveX,fMoveY, oKart.protect, z0||0)) {
						oKart.x += fMoveX;
						oKart.y += fMoveY;
					}
				}
			}
			else {
				oKart.z0 = z0;
				shouldEnd = true;
			}
		}
	}
	else {
		oKart.z0 = z0;
		if (oRail.boostcpt < railGlobalConfig.superTurboCpt) {
			oRail.boostcpt++;
			if (oRail.boostcpt === railGlobalConfig.miniTurboCpt) {
				if (carSpark && (oKart === oPlayers[0])) {
					carSpark.currentTime = 0;
					carSpark.volume = 0.7*vSfx;
					carSpark.play();
					oKart.sparkSound = carSpark;
				}
			}
			else if (oRail.boostcpt === railGlobalConfig.superTurboCpt) {
				if (carSpark && (oKart.sparkSound === carSpark)) {
					carSpark.currentTime = 0;
					carSpark.volume = vSfx;
				}
			}
		}

		var angleTilt0 = railGlobalConfig.angleTilt0 - oKart.rotincdir*oRail.side*railGlobalConfig.angleTiltRot;
		if (oRail.rotincdir !== oKart.rotincdir) {
			oRail.rotincdir = oKart.rotincdir;
			oRail.angleTiltPhase = undefined;
		}
		if (oRail.angleTiltPhase === undefined) {
			var angleTiltD = 15;
			if (oRail.angleTilt < angleTilt0) {
				oRail.angleTilt += angleTiltD;
				if (oRail.angleTilt >= angleTilt0) {
					oRail.angleTilt = angleTilt0;
					oRail.angleTiltPhase = 0;
				}
			}
			else {
				oRail.angleTilt -= angleTiltD;
				if (oRail.angleTilt <= angleTilt0) {
					oRail.angleTilt = angleTilt0;
					oRail.angleTiltPhase = 0;
				}
			}
		}
		else {
			oRail.angleTiltPhase += 1;
			oRail.angleTiltPhase %= 2*Math.PI;
			tiltJitter = Math.sin(oRail.angleTiltPhase);
			oRail.angleTilt = angleTilt0 + railGlobalConfig.angleTiltJitter * tiltJitter;
		}
		followRail(oRail,oKart);
		if (oRail.exitReason === 'end')
			shouldCheckRail = true;
		if (oKart.speed < railGlobalConfig.minSpeed1) {
			oRail.exiting = true;
			oRail.exitReason = 'end';
		}
	}
	delete oRail.lastboostcpt;
	if (shouldCheckRail && (oKart.z <= aPosZ))
		checkNextRail(getId, aPosX,aPosY,aPosZ, shouldEnd);
	renderRailState(oKart, tiltJitter);
}

function renderRailState(oKart, tiltJitter) {
	var oRail = oKart.rail;
	if (oRail) {
		var tiltSide = getMirrorFactor()*oRail.side;

		var boostState = 0;
		if (oRail.boostcpt >= railGlobalConfig.superTurboCpt)
			boostState = 2;
		else if (oRail.boostcpt >= railGlobalConfig.miniTurboCpt)
			boostState = 1;
		for (var i=0;i<oPlayers.length;i++)
			oRail.boostSprite[i].setState(boostState * railGlobalConfig.boostR + railGlobalConfig.boostX - railGlobalConfig.boostDX*tiltSide*tiltJitter);
		
		for (var i=0;i<oPlayers.length;i++)
			oKart.sprite[i].div.style.transform = "rotate("+Math.round(tiltSide*oRail.angleTilt)+"deg)";
	}
}
function getGrindingLine(aX,aY,aZ,aZ0,aR,iX,iY, oPoints, mH,mA) {
	var nPoints = oPoints.length-1;
	var minD2 = mH*mH, minLine, lineCross, lineDir, lineSide, minX0, minY0;
	for (var j=0;j<nPoints;j++) {
		var oPoint1 = oPoints[j], oPoint2 = oPoints[j+1];	
		var l = projete(iX,iY, oPoint1[0],oPoint1[1],oPoint2[0],oPoint2[1]);
		if (l >= 0 && l < 1) {
			var uP = oPoint2[0]-oPoint1[0], vP = oPoint2[1]-oPoint1[1];
			var x0 = oPoint1[0] + l*uP, y0 = oPoint1[1] + l*vP;
			var d2 = (x0-iX)*(x0-iX) + (y0-iY)*(y0-iY);
			if (d2 <= minD2) {
				var u0, v0;
				if (aR == null) {
					u0 = (iX-aX);
					v0 = (iY-aY);
					var w0 = Math.hypot(u0,v0);
					u0 /= w0;
					v0 /= w0;
				}
				else {
					u0 = Math.sin(aR * Math.PI/180);
					v0 = Math.cos(aR * Math.PI/180);
				}
				var angleSimilarity = (u0*uP + v0*vP) / Math.hypot(uP,vP);
				if (Math.abs(angleSimilarity) > mA) {
					if (canMoveTo(aX,aY,aZ, x0-aX,y0-aY, false, aZ0) && !tombe(x0,y0)) {
						minLine = j;
						lineCross = l;
						lineDir = Math.sign(angleSimilarity) || 1;
						var angleDir = (y0-iY)*uP - (x0-iX)*vP;
						lineSide = Math.sign(angleDir*lineDir) || ((Math.random()<0.5) ? -1:1);
						minD2 = d2;
						minX0 = x0;
						minY0 = y0;
					}
				}
			}
		}
	}
	if (minLine != null) {
		return {
			l: lineCross,
			line: minLine,
			lines: oPoints,
			dir: lineDir,
			side: lineSide,
			d2: minD2,
			x: minX0,
			y: minY0
		}
	}
}

function railTrick(oKart) {
	stuntKart(oKart);
	oKart.rail.exiting = true;
	oKart.rail.exitReason = 'stunt';
	oKart.rail.shiftTilt = Math.sign(oKart.rotincdir);
	oKart.rail.shiftSince = 0;
}

function fallRail(oKart) {
	if (isActivelyGrinding(oKart)) {
		var fMoveL = railGlobalConfig.hitboxW*oKart.rail.side, fMoveX = fMoveL*direction(1, oKart.rotation), fMoveY = -fMoveL*direction(0, oKart.rotation);
		oKart.shift = [fMoveX,fMoveY,0];
	}
}

function stopGrinding(i) {
	var oKart = aKarts[i];
	if (!oKart.rail) return;
	resetGrindingSprite(oKart);
	if (oKart.sparkSound) {
		oKart.sparkSound.pause();
		oKart.sparkSound = undefined;
	}
}
function resetGrindingSprite(oKart) {
	if (oKart.rail) {
		for (var i=0;i<oPlayers.length;i++) {
			oKart.sprite[i].div.style.transform = "";
			oKart.sprite[i].div.style.transformOrigin = "";
		}
		oKart.rail.boostSprite[0].suppr();
		delete oKart.rail;
	}
}
