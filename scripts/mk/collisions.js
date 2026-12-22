function updateProtectFlag(oKart) {
	oKart.protect = (oKart.etoile || oKart.megachampi || oKart.billball || oKart.cannon);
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

function colKart(getId) {
	var oKart = aKarts[getId];
	if (oKart.knockedOut)
		return;
	var lap1 = getCurrentLapId(oKart);
	for (var i=0;i<getId;i++) {
		var kart = aKarts[i];
		if (kart.knockedOut)
			continue;
		var lap2 = getCurrentLapId(kart);
		if (lapInteractionsDisabled(lap1,lap2)) continue;
		var protect1 = oKart.protect ? ((oKart.etoile||oKart.billball)?2:1) : 0;
		var protect2 = kart.protect ? ((kart.etoile||kart.billball)?2:1) : 0;
		var isChampiCol = (course == "BB") && (!oKart.champi != !kart.champi);
		if (oKart.cpu && kart.cpu && (protect1 == protect2) && !isChampiCol)
			continue;
		if (!friendlyFire(oKart,kart) && (course!="BB"||(oKart.ballons.length&&kart.ballons.length)) && Math.pow(oKart.x-kart.x, 2) + Math.pow(oKart.y-kart.y, 2) < 1000 && (oKart.z<=jumpHeight0||(oKart.billball&&!oKart.cannon)) && (kart.z<=jumpHeight0||(kart.billball&&!kart.cannon)) && !oKart.tourne && !kart.tourne) {
			var dir1 = kartInstantSpeed(oKart), dir2 = kartInstantSpeed(kart);
			var relDir = [dir2[0]-dir1[0],dir2[1]-dir1[1]];
			var nDir1 = [oKart.x-kart.x,oKart.y-kart.y];
			var hitboxSize = 5*(kart.size+oKart.size)*(kart.size+oKart.size);
			var l = projete(0,0,nDir1[0],nDir1[1],nDir1[0]-relDir[0],nDir1[1]-relDir[1]);
			if (l < 0) l = 0;
			if (l > 1) l = 1;
			var nearestPoint = [nDir1[0]-l*relDir[0], nDir1[1]-l*relDir[1]];
			var d2 = nearestPoint[0]*nearestPoint[0] + nearestPoint[1]*nearestPoint[1];
			if (d2 <= hitboxSize) {
				if (!protect1 && !protect2) {
					if ((isOnline && shareLink.options && shareLink.options.noBumps) || clLocalVars.noBumps)
						continue;
					if (isChampiCol) {
						var qKart = oKart.champi ? kart:oKart;
						if (!qKart.loose && !qKart.cannon && !qKart.frminv) {
							var pKart = oKart.champi ? oKart:kart;
							if (pKart.champiType === CHAMPI_TYPE_ITEM) {
								var iKart = aKarts.indexOf(qKart);
								handleHit2(pKart,qKart);
								loseBall(iKart);
								if (pKart.ballons.length < 3)
									addNewBalloon(pKart,qKart.team);
								qKart.spin(20);
								stopDrifting(iKart);
							}
						}
					}
					var d20 = (nDir1[0]*nDir1[0] + nDir1[1]*nDir1[1]);
					if (d20 > hitboxSize) {
						if (!oKart.cpu || !kart.cpu) {
							var nDir2 = [nDir1[1],-nDir1[0]];
							var del = nDir2[0]*nDir1[1]-nDir1[0]*nDir2[1];
							if (del) {
								var l1 = (nDir2[0]*relDir[1]-nDir2[1]*relDir[0])/del, l2 = (nDir1[1]*relDir[0]-nDir1[0]*relDir[1])/del;
								nDir1[0] *= l1;
								nDir1[1] *= l1;
								nDir2[0] *= l2;
								nDir2[1] *= l2;
								var massRatio = (kart.stats.mass*kart.size)/(oKart.stats.mass*oKart.size);
								var pushVector = [nDir1[0]*massRatio,nDir1[1]*massRatio];
								//l = projete(pushVector[0],pushVector[1],0,0,dir1[1],-dir1[0]);
								//pushVector[0] = l*dir1[1];
								//pushVector[1] = -l*dir1[0];
								var pushMagnitude = pushVector[0]*pushVector[0]+pushVector[1]*pushVector[1];
								var ejectRailMagnitude = 40;
								if (!oKart.pushVector || (oKart.pushVector[0]*oKart.pushVector[0]+oKart.pushVector[1]*oKart.pushVector[1] < pushMagnitude)) {
									oKart.pushVector = pushVector;
									if (pushMagnitude > ejectRailMagnitude)
										stopGrinding(getId);
								}
								pushVector = [(nDir2[0]+dir1[0]-dir2[0])/massRatio,(nDir2[1]+dir1[1]-dir2[1])/massRatio];
								//l = projete(pushVector[0],pushVector[1],0,0,dir2[1],-dir2[0]);
								//pushVector[0] = l*dir2[1];
								//pushVector[1] = -l*dir2[0];
								pushMagnitude = pushVector[0]*pushVector[0]+pushVector[1]*pushVector[1];
								if (!kart.pushVector || (kart.pushVector[0]*kart.pushVector[0]+kart.pushVector[1]*kart.pushVector[1] < pushMagnitude)) {
									kart.pushVector = pushVector;
									if (pushMagnitude > ejectRailMagnitude)
										stopGrinding(i);
								}
								if (!kart.cpu && !kart.colSound) {
									kart.colSound = playIfShould(kart, "musics/events/colkart.mp3");
									if (kart.colSound) {
										(function(iKart) {
											iKart.colSound.onended = function() {
												iKart.colSound = undefined;
												document.body.removeChild(this);
											}
										})(kart);
									}
								}
							}
						}
					}
				}
				else if (protect1 != protect2) {
					if (d2 < hitboxSize/2) {
						var qKart = (protect1<protect2) ? oKart:kart;
						if (!qKart.loose && !qKart.cannon && !qKart.frminv) {
							var pKart = (protect1<protect2) ? kart:oKart;
							var iKart = aKarts.indexOf(qKart);
							handleHit2(pKart,qKart);
							loseBall(iKart);
							qKart.spin(42);
							stopDrifting(iKart);
							loseUsingItems(qKart);
							dropCurrentItem(qKart);
						}
					}
				}
			}
		}
	}
}

function pointInRectangle(x,y, oBox) {
	return (x > oBox[0] && x <= oBox[0]+oBox[2] && y > oBox[1] && y <= oBox[1]+oBox[3]);
}
function pointInPolygon(x,y, vs) {
	var inside = false;
	for (var i = 0, j = vs.length - 1; i < vs.length; j = i++) {
		var xi = vs[i][0], yi = vs[i][1];
		var xj = vs[j][0], yj = vs[j][1];

		var intersect = ((yi > y) != (yj > y))
			&& (x < (xj - xi) * (y - yi) / (yj - yi) + xi);
		if (intersect) inside = !inside;
	}

	return inside;
}
function pointInZone(x,y, zones) {
	var oRectangles = zones.rectangle;
	for (var i=0;i<oRectangles.length;i++) {
		if (pointInRectangle(x,y, oRectangles[i]))
			return true;
	}
	var oPolygons = zones.polygon;
	for (var i=0;i<oPolygons.length;i++) {
		if (pointInPolygon(x,y, oPolygons[i]))
			return true;
	}
	return false;
}
function pointCrossZone(iX,iY,iI,iJ, zones) {
	var nX = iX+iI, nY = iY+iJ;
	var oRectangles = zones.rectangle;
	for (var i=0;i<oRectangles.length;i++) {
		var oBox = oRectangles[i];
		if (pointInRectangle(nX,nY, oBox))
			return true;
		if (pointCrossRectangle(iX,iY, iI,iJ, oBox))
			return true;
	}
	var oPolygons = zones.polygon;
	for (var i=0;i<oPolygons.length;i++) {
		if (pointInPolygon(nX,nY, oPolygons[i]))
			return true;
		if (pointCrossPolygon(iX,iY,nX,nY, oPolygons[i]))
			return true;
	}
}
function zoneIntersect(iX,iY,oKart, lMap,zones,zonesMeta) {
	var res = zoneIntersectAux(iX,iY,oKart.x-iX,oKart.y-iY, zones);
	if (res < Infinity && !satisfyZonesMeta(oKart, lMap,zonesMeta))
		return Infinity;
	return res;
}
function zoneIntersectAux(iX,iY,iI,iJ, zones) {
	var oRectangles = zones.rectangle;
	var res = Infinity;
	for (var i=0;i<oRectangles.length;i++) {
		var oBox = oRectangles[i];
		if (pointInRectangle(iX,iY, oBox))
			return 0;
		res = Math.min(res, rectIntersect(iX,iY, iI,iJ, oBox));
	}
	var oPolygons = zones.polygon;
	var nX = iX+iI, nY = iY+iJ;
	for (var i=0;i<oPolygons.length;i++) {
		if (pointInPolygon(iX,iY, oPolygons[i]))
			return 0;
		res = Math.min(res, polygonIntersect(iX,iY, nX,nY, oPolygons[i]));
	}
	return res;
}
function satisfyZonesMeta(oKart, lMap,zonesMeta) {
	if (!zonesMeta) return true;
	var zH = oKart.z0;
	if (zH == null)
		zH = getFloorHeight(lMap, oKart.x,oKart.y,oKart.z0||0);
	if (zH < zonesMeta.minHeight)
		return false;
	if (zH >= zonesMeta.maxHeight)
		return false;
	return true;
}
function pointInQuad(x,y, quad) {
	var l = projete(x,y, quad.A[0],quad.A[1], quad.B[0],quad.B[1]);
	if ((l > 0) && (l <= 1)) {
		l = projete(x,y, quad.A[0],quad.A[1], quad.C[0],quad.C[1]);
		if ((l > 0) && (l <= 1))
			return true;
	}
	return false;
}
function pointInAltitude(zMap, i,z) {
	return (z < getZoneHeight(zMap, i));
}
function getZoneHeight(zMap, i) {
	var wallProps = zMap[i] || { z: 1 };
	return getPointHeight(wallProps.z);
}
function getPointHeight(z) {
	return z*jumpHeight1;
}

function pointCrossRectangle(iX,iY,iI,iJ, oBox) {
	var aPos = [iX,iY], aMove = [iI,iJ];
	var dir = [(iI>0), (iJ>0)];
	for (var j=0;j<2;j++) {
		var l = dir[j];
		if ((l ? ((aPos[j] <= oBox[j])&&((aPos[j]+aMove[j]) >= oBox[j])):((aPos[j] >= (oBox[j]+oBox[j+2]))&&((aPos[j]+aMove[j]) <= (oBox[j]+oBox[j+2]))))) {
			var dim = 1-j;
			var croiseJ = aPos[dim] + ((l?oBox[j]:oBox[j]+oBox[j+2])-aPos[j])*aMove[dim]/aMove[j];
			if ((croiseJ >= oBox[dim]) && (croiseJ <= (oBox[dim]+oBox[dim+2])))
				return true;
		}
	}
	return false;
}
function rectIntersect(iX,iY,iI,iJ, oBox) {
	var aPos = [iX,iY], aMove = [iI,iJ];
	var dir = [(iI>0), (iJ>0)];
	var res = Infinity;
	for (var j=0;j<2;j++) {
		var l = dir[j];
		if ((l ? ((aPos[j] <= oBox[j])&&((aPos[j]+aMove[j]) >= oBox[j])):((aPos[j] >= (oBox[j]+oBox[j+2]))&&((aPos[j]+aMove[j]) <= (oBox[j]+oBox[j+2]))))) {
			var dim = 1-j;
			var m = ((l?oBox[j]:oBox[j]+oBox[j+2])-aPos[j])/aMove[j];
			var croiseJ = aPos[dim] + m*aMove[dim];
			if ((croiseJ >= oBox[dim]) && (croiseJ <= (oBox[dim]+oBox[dim+2])))
				res = Math.min(res, m);
		}
	}
	return res;
}
function pointCrossPolygon(iX,iY,nX,nY, oPoints) {
	for (var j=0;j<oPoints.length;j++) {
		var oPoint1 = oPoints[j], oPoint2 = oPoints[(j+1)%oPoints.length];
		if (secants(iX,iY,nX,nY, oPoint1[0],oPoint1[1],oPoint2[0],oPoint2[1]))
			return true;
	}
	return false;
}
function polygonIntersect(iX,iY,nX,nY, oPoints) {
	var res = Infinity;
	for (var j=0;j<oPoints.length;j++) {
		var oPoint1 = oPoints[j], oPoint2 = oPoints[(j+1)%oPoints.length];
		var aIntersect = secants(iX,iY,nX,nY, oPoint1[0],oPoint1[1],oPoint2[0],oPoint2[1]);
		if (aIntersect)
			res = Math.min(res, aIntersect[0]);
	}
	return res;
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

var jumpHeight0 = 1.175, jumpHeight1 = jumpHeight0+1e-5;
function canMoveTo(iX,iY,iZ, iI,iJ, iP, iZ0) {
	var nX = iX+iI, nY = iY+iJ;
	var lMap = getCurrentLMap(collisionLap);

	if (lMap.decor) {
		for (var type in lMap.decor) {
			var decorBehavior = decorBehaviors[type];
			var hitboxSize = decorBehavior.hitbox||DEFAULT_DECOR_HITBOX;
			var hitboxHeight = decorBehavior.hitboxH||DEFAULT_DECOR_HITBOX_H;
			for (var i=0;i<lMap.decor[type].length;i++) {
				var oBox = lMap.decor[type][i];
				if (nX > oBox[0]-hitboxSize && nX < oBox[0]+hitboxSize && nY > oBox[1]-hitboxSize && nY < oBox[1]+hitboxSize && (Math.abs((oBox[3]?oBox[3]:0)-iZ)<hitboxHeight)) {
					if ((oBox[3] == undefined) && (iX > oBox[0]-hitboxSize) && (iX < oBox[0]+hitboxSize) && (iY > oBox[1]-hitboxSize) && (iY < oBox[1]+hitboxSize))
						continue;
					if (decorBehavior.shouldCollide && !decorBehavior.shouldCollide(oBox))
						continue;

					let fromSelf;
					if (collisionTest === COL_KART && collisionPlayer === oPlayers[0])
						fromSelf = true;
					else if (collisionTest === COL_OBJ && collisionItem && collisionItem.owner === oPlayers[0].id)
						fromSelf = true;
					
					const collisionFrom = collisionTest === COL_KART ? collisionPlayer : collisionItem;
					const clientSideDrop = !isOnline || (fromSelf && !onlineSpectatorId);
					const dropPos = {x: nX + iI*2.5, y: nY+iJ*2.5};

					// player collision
					if (collisionTest == COL_KART) {
						const canBreak = !decorBehavior.unbreaking && (decorBehavior.breaking ||
						(iP && isBreakingItem(decorBehavior) ||
						(!iP && collisionPlayer.champi && decorBehavior.damagingItems && decorBehavior.damagingItems.champi)));

						// break decor
						if ((collisionPlayer.speed > 4 || iP) && canBreak) {
							handleDecorHit(i,type, lMap);
							if (decorBehavior.bonus && clientSideDrop)
								dropBoxDecorLoot(collisionFrom, dropPos);
							if (collisionPlayer.turbodrift && !decorBehavior.transparent && !iP)
								collisionPlayer.turbodrift = 0;
						}
					}

					// item collision
					else if (collisionTest == COL_OBJ && collisionItem && decorBehavior.damagingItems) {
						if (decorBehavior.damagingItems[collisionItem.type]) {
							handleDecorHit(i,type, lMap);
							if (decorBehavior.bonus && clientSideDrop)
								dropBoxDecorLoot(collisionFrom, dropPos);
						}
					}

					if (decorBehavior.transparent) {
						if (!iP)
							collisionDecor = type;
						continue;
					}

					if (!iP || decorBehavior.unbreaking) {
						collisionDecor = type;
						return false;
					}
				}
			}
		}
	}

	if (iZ > jumpHeight0 && !lMap.collisionProps) return true;

	if (!lMap.collision) return true;

	if (!isCup) {
		if ((course == "BB") || (lMap.map <= 20)) {
			if (iX > (lMap.w-5) || iY > (lMap.h-5) || iX < 4 || iY < 4) return true;
		}
		else {
			if (iX >= lMap.w || iY >= lMap.h || iX < 0 || iY < 0) return true;
		}
	}

	var zH = getFloorHeight(lMap, iX,iY,iZ0);

	if (iZ0) iZ += iZ0;
	if (zH) {
		if (!lMap.collisionProps) return true;
		if (zH > iZ)
			iZ = zH;
		collisionFloor = { z: zH };
	}

	if (!isCup && (iZ <= jumpHeight0)) {
		if ((course == "BB") || (lMap.map <= 20)) {
			if (nX > (lMap.w-5) || nY > (lMap.h-5) || nX < 4 || nY < 4) return false;
		}
		else {
			if (nX >= lMap.w || nY >= lMap.h || nX < 0 || nY < 0) return false;
		}
	}

	var oRectangles = lMap.collision.rectangle;
	for (var i=0;i<oRectangles.length;i++) {
		if (pointCrossRectangle(iX,iY,iI,iJ, oRectangles[i]) && pointInAltitude(lMap.collisionProps.rectangle, i,iZ))
			return false;
	}
	var oPolygons = lMap.collision.polygon;
	for (var i=0;i<oPolygons.length;i++) {
		if (pointCrossPolygon(iX,iY,nX,nY, oPolygons[i]) && pointInAltitude(lMap.collisionProps.polygon, i,iZ))
			return false;
	}
	return true;
}

function getLineHorizontality(iX,iY, nX,nY, lines) {
	var res = null, minT = 1;
	for (var i=0;i<lines.length;i++) {
		var line = lines[i];
		var cross = secants(iX,iY,nX,nY,line.x1,line.y1,line.x2,line.y2);
		if (cross && (cross[0] < minT)) {
			minT = cross[0];
			res = {
				"dir" : [line.x2-line.x1,line.y2-line.y1],
				"t" : minT
			};
		}
	}
	return res;
}
function getFloorHeight(lMap, iX,iY,iZ0) {
	var zH = 0;
	var oRectangles = lMap.collision.rectangle;
	for (var i=0;i<oRectangles.length;i++) {
		if (pointInRectangle(iX,iY, oRectangles[i]))
			zH = Math.max(zH, getZoneHeight(lMap.collisionProps.rectangle, i));
	}
	var oPolygons = lMap.collision.polygon;
	for (var i=0;i<oPolygons.length;i++) {
		if (pointInPolygon(iX,iY, oPolygons[i]))
			zH = Math.max(zH, getZoneHeight(lMap.collisionProps.polygon, i));
	}
	if (lMap.elevators) {
		var eRectangles = lMap.elevators.rectangle;
		for (var i=0;i<eRectangles.length;i++) {
			var oRectangle = eRectangles[i];
			if (pointInRectangle(iX,iY, oRectangle[0]) && !(iZ0 < getPointHeight(oRectangle[1][0])))
				zH = Math.max(zH, getPointHeight(oRectangle[1][1]));
		}
		var ePolygons = lMap.elevators.polygon;
		for (var i=0;i<ePolygons.length;i++) {
			var oPolygon = ePolygons[i];
			if (pointInPolygon(iX,iY, oPolygon[0]) && !(iZ0 < getPointHeight(oPolygon[1][0])))
				zH = Math.max(zH, getPointHeight(oPolygon[1][1]));
		}
	}
	return zH;
}
function isBreakingItem(decorBehavior) {
	if (!decorBehavior.damagingItems) return true;
	if (decorBehavior.damagingItems.megachampi && collisionPlayer.megachampi) return true;
	if (decorBehavior.damagingItems.billball && collisionPlayer.billball) return true;
	if (decorBehavior.damagingItems.etoile && collisionPlayer.etoile) return true;
	if (decorBehavior.damagingItems.champi && collisionPlayer.champi && collisionPlayer.champiType === CHAMPI_TYPE_ITEM) return true;
}

function secants(x11,y11,x21,y21, x12,y12,x22,y22) {
	var den = -x21*y22 + x21*y12 + x11*y22 - x11*y12 + x22*y21 - x22*y11 - x12*y21 + x12*y11;
	var l = (-x22*y11 + x12*y11 - x11*y12 + x11*y22 + x22*y12 - x12*y22)/den;
	if ((l >= 0) && (l <= 1)) {
		var m = (x11*y21 - x21*y11 + x21*y12 - x11*y12 - x12*y21 + x12*y11)/den;
		if ((m >= 0) && (m <= 1))
			return [l, m];
	}
	return null;
}
function intersectionLineLine(x11,y11,x21,y21, x12,y12,x22,y22) {
	var den = -x21*y22 + x21*y12 + x11*y22 - x11*y12 + x22*y21 - x22*y11 - x12*y21 + x12*y11;
	var l = (-x22*y11 + x12*y11 - x11*y12 + x11*y22 + x22*y12 - x12*y22)/den;
	var m = (x11*y21 - x21*y11 + x21*y12 - x11*y12 - x12*y21 + x12*y11)/den;
	return [l,m];
}
function projete(x,y, x1,y1, x2,y2) {
	var d = (x2-x1)*(x2-x1) + (y2-y1)*(y2-y1);
	if (d)
		return (-x1*x2+x1*x1+x*x2-x*x1-y1*y2+y1*y1+y*y2-y*y1)/d;
	return 1;
}
function intersectionLineCircle(x0,y0,r, x1,y1,u,v) {
	var r2 = r*r, u2 = u*u, v2 = v*v, x02 = x0*x0, y02 = y0*y0, x12 = x1*x1, y12 = y1*y1;
	var delta = (-u2*y12)+2*u2*y0*y1+2*u*v*x1*y1-2*u*v*x0*y1-u2*y02-2*u*v*x1*y0+2*u*v*x0*y0-v2*x12+2*v2*x0*x1-v2*x02+r2*v2+r2*u2;
	if (delta >= 0) {
		var a = u2+v2, b = v*y1-v*y0+u*x1-u*x0;
		return (Math.sqrt(delta)-b)/a;
	}
	return NaN;
}
function followCircleWithAngle(x1,y1,x2,y2,u,v) {
	var w = Math.hypot(u,v);
	var l = Math.hypot(x2-x1,y2-y1);
	var theta = Math.atan2(v,u)-Math.atan2(y2-y1,x2-x1);
	var sinTheta = Math.sin(theta);
	if (w && sinTheta) {
		var r = l/(2*sinTheta);
		var x0 = x2 - v*r/w, y0 = y2 + u*r/w;
		return [x0,y0,r];
	}
	return [x2,y2,l];
}
function nextAiStop(x1,y1,u1,v1,x2,y2,u2,v2,r) {
	var w1 = Math.hypot(u1,v1), w2 = Math.hypot(u2,v2), w0 = u2*v1-u1*v2;
	if (w1 && w2 && w0) {
		for (var e1=-1;e1<2;e1+=2) {
			for (var e2=-1;e2<2;e2+=2) {
				var x0 = (u1*(-r*e2*w2+u2*(y2-y1)-v2*x2)+u2*r*e1*w1+v1*u2*x1)/w0;
				var y0 = (v1*(-r*e2*w2+u2*y2+v2*(x1-x2))+v2*r*e1*w1-u1*v2*y1)/w0;
				var xT = -e1*(v1*r)/w1, yT = e1*(u1*r)/w1;
				var xN = -e2*(v2*r)/w2, yN = e2*(u2*r)/w2;
				var l1 = projete(x0+xT,y0+yT, x1,y1,x1+u1,y1+v1), l2 = projete(x0+xN,y0+yN, x2,y2,x2+u2,y2+v2);
				if ((l1 <= 1) && (l2 >= 0))
					return l1;
			}
		}
	}
	if (u1*u2 + v1*v2 > 0)
		return 1;
	else
		return 0;
}
function aiMarginLimitSpeed(x1,y1,u1,v1,x2,y2,u2,v2,h,o) {
	var w2 = Math.hypot(u2,v2);
	var minR = Infinity;
	for (var e=-1;e<2;e+=2) {
		var xH = x2 + e*v2*h/w2, yH = y2 - e*u2*h/w2;
		var r = aiMarginLimitRadius(x1,y1,u1,v1,xH,yH,u2,v2);
		if (r < minR)
			minR = r;
	}
	return 2*minR*o;
}
function aiMarginLimitRadius(x1,y1,u1,v1,xH,yH,u2,v2) {
	var uH = xH-x1, vH = yH-y1, d1 = u1*u1*v2*v2-2*u1*v1*u2*v2+v1*v1*u2*u2, d2 = u1*u1*(v2*v2*v2*v2+u2*u2*v2*v2)+u1*v1*u2*v2*(-2*v2*v2-2*u2*u2)+v1*v1*u2*u2*(v2*v2+u2*u2);
	if (d1 && d2) {
		for (var e=-1;e<2;e+=2) {
			var w1 = Math.hypot(u1,v1), w2 = Math.hypot(u2,v2);
			var X1 = (v1*(-e*uH*w1*v2*w2+e*vH*w1*u2*w2+u1*(uH*u2*v2-vH*u2*u2))+v1*v1*(uH*v2*v2-vH*u2*v2))/d1;
			var Y1 = -(u1*(e*vH*w1*u2*w2-e*uH*w1*v2*w2)+u1*v1*(uH*v2*v2-vH*u2*v2)+u1*u1*(uH*u2*v2-vH*u2*u2))/d1;
			var X2 = (v1*v2*v2*(e*vH*w1*u2*w2-e*uH*w1*v2*w2)+u1*u2*v2*(e*vH*w1*u2*w2-e*uH*w1*v2*w2)+v1*v1*v2*(uH*v2*v2*v2-vH*u2*v2*v2+uH*u2*u2*v2-vH*u2*u2*u2)+u1*u1*v2*(uH*v2*v2*v2-vH*u2*v2*v2+uH*u2*u2*v2-vH*u2*u2*u2))/d2;
			var Y2 = -(v1*u2*v2*(e*vH*w1*u2*w2-e*uH*w1*v2*w2)+u1*u2*u2*(e*vH*w1*u2*w2-e*uH*w1*v2*w2)+v1*v1*u2*(uH*v2*v2*v2-vH*u2*v2*v2+uH*u2*u2*v2-vH*u2*u2*u2)+u1*u1*(uH*u2*v2*v2*v2-vH*u2*u2*v2*v2+uH*u2*u2*u2*v2-vH*u2*u2*u2*u2))/d2;
			var x0 = x1-X1, y0 = y1-Y1, x2 = X2+x0, y2 = Y2+y0;
			var theta = Math.atan2(Y2,X2)-Math.atan2(Y1,X1);
			var w0 = rotateVector(u1,v1,theta);
			var dot = w0[0]*u2-w0[1]*v2;
			if (dot >= 0)
				return Math.hypot(X1,Y1);
		}
	}
	return Infinity;
}
function rotateVector(u,v,theta) {
	var cs = Math.cos(theta), sn = Math.sin(theta);
	return [u*cs-v*sn, u*sn+v*cs];
}

function getHorizontality(iX,iY,iZ, iI,iJ, options) {
	var lMap = getCurrentLMap(collisionLap);
	if (!options) options = {};
	var nearCol = {
		"t" : 1
	};
	var nX = iX+iI, nY = iY+iJ;
	if (!isCup) {
		if ((course == "BB") || (lMap.map <= 20)) {
			if (nX > (lMap.w-5) || nX < 4) nearCol.dir = [0,lMap.h];
			if (nY > (lMap.h-5) || nY < 4) nearCol.dir = [lMap.w,0];
		}
		else {
			if (nX >= lMap.w || nX < 0) nearCol.dir = [0,lMap.h];
			if (nY >= lMap.h || nY < 0) nearCol.dir = [lMap.w,0];
		}
	}
	if (lMap.decor && !options.skipDecor) {
		for (var type in lMap.decor) {
			for (var i=0;i<lMap.decor[type].length;i++) {
				var oBox = lMap.decor[type][i];
				var hitboxSize = decorBehaviors[type].hitbox||DEFAULT_DECOR_HITBOX;
				var lines = [{
					"x1" : oBox[0]-hitboxSize,
					"y1" : oBox[1]-hitboxSize,
					"x2" : oBox[0]+hitboxSize,
					"y2" : oBox[1]-hitboxSize
				},{
					"x1" : oBox[0]-hitboxSize,
					"y1" : oBox[1]-hitboxSize,
					"x2" : oBox[0]-hitboxSize,
					"y2" : oBox[1]+hitboxSize
				},{
					"x1" : oBox[0]-hitboxSize,
					"y1" : oBox[1]+hitboxSize,
					"x2" : oBox[0]+hitboxSize,
					"y2" : oBox[1]+hitboxSize
				},{
					"x1" : oBox[0]+hitboxSize,
					"y1" : oBox[1]-hitboxSize,
					"x2" : oBox[0]+hitboxSize,
					"y2" : oBox[1]+hitboxSize
				}];
				var colLine = getLineHorizontality(iX,iY, nX,nY, lines);
				if (colLine && (colLine.t < nearCol.t))
					nearCol = colLine;
			}
		}
	}
	function handleCollisions(oBoxes, boxFn, checkHeightFn) {
		var oRectangles = oBoxes.rectangle;
		for (var i=0;i<oRectangles.length;i++) {
			var oBox = boxFn(oRectangles[i]);
			var lines = [{
				"x1" : oBox[0],
				"y1" : oBox[1],
				"x2" : oBox[0]+oBox[2],
				"y2" : oBox[1]
			},{
				"x1" : oBox[0],
				"y1" : oBox[1],
				"x2" : oBox[0],
				"y2" : oBox[1]+oBox[3]
			},{
				"x1" : oBox[0]+oBox[2],
				"y1" : oBox[1],
				"x2" : oBox[0]+oBox[2],
				"y2" : oBox[1]+oBox[3]
			},{
				"x1" : oBox[0],
				"y1" : oBox[1]+oBox[3],
				"x2" : oBox[0]+oBox[2],
				"y2" : oBox[1]+oBox[3]
			}];
			var colLine = getLineHorizontality(iX,iY, nX,nY, lines);
			if (colLine && (colLine.t < nearCol.t) && checkHeightFn("rectangle", i,iZ))
				nearCol = colLine;
		}
		var oPolygons = oBoxes.polygon;
		for (var i=0;i<oPolygons.length;i++) {
			var lines = [];
			var oPoints = boxFn(oPolygons[i]);
			for (var j=0;j<oPoints.length;j++) {
				var oPoint1 = oPoints[j], oPoint2 = oPoints[(j+1)%oPoints.length];
				lines.push({
					"x1" : oPoint1[0],
					"y1" : oPoint1[1],
					"x2" : oPoint2[0],
					"y2" : oPoint2[1]
				})
			}
			var colLine = getLineHorizontality(iX,iY, nX,nY, lines);
			if (colLine && (colLine.t < nearCol.t) && checkHeightFn("polygon", i,iZ))
				nearCol = colLine;
		}
	}
	if (lMap.collision)
		handleCollisions(lMap.collision, function(oBox) { return oBox; }, function(shapeType, i,z) { return pointInAltitude(lMap.collisionProps[shapeType], i,z) });
	if (options.holes && lMap.trous) {
		for (var j in lMap.trous)
			handleCollisions(lMap.trous[j], function(oBox) { return oBox[0]; }, function(oBox) { return true; });
	}
	if (nearCol.dir) {
		var norm = Math.hypot(nearCol.dir[0],nearCol.dir[1]);
		nearCol.dir[0] /= norm;
		nearCol.dir[1] /= norm;
	}
	else if (!options.nullableRes)
		nearCol.dir = [0.7,0.7];
	return nearCol.dir;
}
function normalizeAngle(angle, modulo) {
	return angle-modulo*Math.round(angle/modulo);
}
function nearestAngle(angle1,angle2, modulo) {
	return angle1 + modulo*Math.round((angle2-angle1)/modulo);
}
function nearestAngleMirrored(angle1,angle2, modulo) {
	return nearestAngle(angle1*getMirrorFactor(), angle2, modulo);
}
function getNearestHoleDist(oKart, stopAt) {
	var iX = oKart.x, iY = oKart.y, lMap = getCurrentLMap(getCurrentLapId(oKart));
	var res = stopAt || Infinity;
	if (!lMap.trous)
		return res;
	collisionItem = null;
	for (var j in lMap.trous) {
		var oRectangles = lMap.trous[j].rectangle;
		for (var i=0;i<oRectangles.length;i++) {
			var oHole = oRectangles[i][0];
			res = getHoleSegmentDist(res, iX,iY, oHole[0],oHole[1], oHole[2],0);
			res = getHoleSegmentDist(res, iX,iY, oHole[0],oHole[1], 0,oHole[3]);
			res = getHoleSegmentDist(res, iX,iY, oHole[0],oHole[1]+oHole[3], oHole[2],0);
			res = getHoleSegmentDist(res, iX,iY, oHole[0]+oHole[2],oHole[1], 0,oHole[3]);
			if (res < stopAt)
				return res;
		}
		var oPolygons = lMap.trous[j].polygon;
		for (var i=0;i<oPolygons.length;i++) {
			var oHole = oPolygons[i][0];
			for (var k=0;k<oHole.length;k++) {
				var knc = (k+1)%oHole.length;
				res = getHoleSegmentDist(res, iX,iY, oHole[k][0],oHole[k][1], oHole[knc][0],oHole[knc][1]);
			}
			if (res < stopAt)
				return res;
		}
	}
	return res;
}
function getHoleSegmentDist(currentRes, x,y, x1,y1, u1,v1) {
	var l = projete(x,y, x1,y1,x1+u1,y1+v1);
	if (l < 0) l = 0;
	if (l > 1) l = 1;
	var x0 = x1 + l*u1, y0 = y1 + l*v1;
	var u = x0-x, v = y0-y;
	var res = u*u + v*v;
	if (res > currentRes)
		return currentRes;
	if (canMoveTo(x,y,0, u,v))
		return res;
	return currentRes;
}

function objet(iX, iY, iI, iJ) {
	var lMap = getCurrentLMap(collisionLap);
	var res = -1, nbItems = 0;
	for (var i=0;i<lMap.arme.length;i++) {
		var oBox = lMap.arme[i];
        var itemboxRect = [oBox[0] - 7, oBox[1] - 7, 14, 14];
        if ((pointCrossRectangle(iX, iY, iI, iJ, itemboxRect) || pointInRectangle(iX, iY, itemboxRect)) && oBox[2].active) {
			var iNbItems = oBox[2].box.length;
			if (iNbItems > nbItems) {
				res = i;
				nbItems = iNbItems;
			}
		}
	}
	if (res !== -1) {
		var fSprite = lMap.arme[res][2];
		fSprite.active = false;
		fSprite.countdown = 20;
		for (var k=0;k<nbItems;k++) {
			var kBox = fSprite.box[k];
			for (var j=0;j<strPlayer.length;j++)
				kBox[j].div.style.display = "none";
		}
	}
	return res;
}

function touche_piece(iX, iY, iI, iJ) {
	var lMap = getCurrentLMap(collisionLap);
	if (!lMap.coins) return false;

    for (var i=0;i<lMap.coins.length;i++) {
        var oBox = lMap.coins[i];
        var coinRect = [oBox.x - 5, oBox.y - 5, 10, 10];
        if (pointCrossRectangle(iX, iY, iI, iJ, coinRect) || pointInRectangle(iX, iY, coinRect)) {
            oBox.sprite[0].suppr();
            lMap.coins.splice(i,1);
            return true;
        }
	}
	return false;
}

function sauts(iX, iY, iI, iJ) {
	var lMap = getCurrentLMap(collisionLap);
	if (!lMap.sauts)
		return false;
	var oRectangles = lMap.sauts.rectangle;
	for (var i=0;i<oRectangles.length;i++) {
		var oBox = oRectangles[i];
		if (pointInRectangle(iX,iY, oBox[0]))
			return oBox[1];
		if (pointCrossRectangle(iX,iY, iI,iJ, oBox[0]))
			return oBox[1];
	}
	var oPolygons = lMap.sauts.polygon;
	var nX = iX+iI, nY = iY+iJ;
	for (var i=0;i<oPolygons.length;i++) {
		var oBox = oPolygons[i];
		if (pointInPolygon(iX,iY, oBox[0]))
			return oBox[1];
		if (pointCrossPolygon(iX,iY, nX,nY, oBox[0]))
			return oBox[1];
	}
	return false;
}
function sizeSpeedRatio(oKart) {
	if (!oKart.megachampi) return oKart.size;
	return Math.pow(oKart.size, 0.3);
}
function handleJump(oKart, pJump) {
	if (pJump && !oKart.tourne) {
		var height0 = pJump * 1.5;
		oKart.heightinc = height0 * Math.pow(cappedRelSpeed(oKart), -0.7);
		if ((fSelectedClass > 1) && (0.7*oKart.heightinc*oKart.heightinc < jumpHeight0))
			oKart.z = Math.max(oKart.z, height0*height0 - oKart.heightinc*oKart.heightinc);
		return true;
	}
	return false;
}
function handleHeightInc(oKart) {
	oKart.z += getHeightInc(oKart);
	oKart.heightinc -= 0.5;
	if (oKart.z <= 0) {
		oKart.heightinc = 0;
		oKart.z = 0;
		return true;
	}
	return false;
}
function getHeightInc(oKart) {
	return 0.7 * oKart.heightinc * Math.abs(oKart.heightinc);
}
function getNextHeight(oKart) {
	if (!oKart.heightinc) return oKart.z;
	return Math.max(oKart.z + getHeightInc(oKart), 0);
}
function handleCannon(oKart, cannon) {
	if (cannon && (cannon[0]||cannon[1])) {
		oKart.cannon = [oKart.x+cannon[0],oKart.y+cannon[1],oKart.x,oKart.y];
		if (oKart.champi) {
			var cannonL = (cannon[0]*cannon[0] + cannon[1]*cannon[1]);
			if (cannonL > 50000) {
				oKart.champi = 0;
				delete oKart.champiType;
			}
		}
		if (!oKart.z)
			oKart.z = 0.001;
		oKart.heightinc = 0;
		return true;
	}
	return false;
}

function ralenti(iX, iY) {
	var lMap = getCurrentLMap(collisionLap);
	for (var type in lMap.horspistes) {
		var hp = lMap.horspistes[type];
		var oRectangles = hp.rectangle;
		for (var i=0;i<oRectangles.length;i++) {
			if (pointInRectangle(iX,iY, oRectangles[i]))
				return type;
		}
		var oPolygons = hp.polygon;
		for (var i=0;i<oPolygons.length;i++) {
			if (pointInPolygon(iX,iY, oPolygons[i]))
				return type;
		}
	}
	return false;
}
function offroadExtendsBill(iX, iY) {
	var type = ralenti(iX, iY);
	if (!type)
		return false;
	if (typeof type === "string" && type.indexOf("custom-") === 0) {
		var lMap = getCurrentLMap(collisionLap);
		var entry = lMap && lMap.customOffroadProfiles && lMap.customOffroadProfiles[type];
		if (entry && entry.billBoost === false)
			return false;
	}
	return true;
}
function offroadAffectsInvincible(oKart, hpType) {
	if (oKart.billball || oKart.cannon)
		return false;
	if (typeof hpType === "string" && hpType.indexOf("custom-") === 0) {
		var lMap = getCurrentLMap(collisionLap);
		var entry = lMap && lMap.customOffroadProfiles && lMap.customOffroadProfiles[hpType];
		if (entry && entry.affectsInvincible)
			return true;
	}
	return false;
}
function getOffroadProps(oKart,hpType) {
	if (typeof hpType === "string" && hpType.indexOf("custom-") === 0) {
		var lMap = getCurrentLMap(collisionLap);
		var entry = lMap && lMap.customOffroadProfiles && lMap.customOffroadProfiles[hpType];
		if (!entry) return {speed:1.9+oKart.speedinc/2};
		var strength = (entry.strength != null) ? entry.strength : 0.5;
		if (strength < 0) strength = 0;
		var baseSpeed = 5;
		var minSpeed = 1.5;
		var props = (strength <= 0)
		  ? {speed: 20} // Arbitrary high speed so that offroad doesn't slow down
			: {speed: baseSpeed - Math.sqrt(strength)*(baseSpeed-minSpeed) + oKart.speedinc/2};
		if (entry.slippery) {
			var factor = (entry.slipperyFactor != null) ? entry.slipperyFactor : 0.5;
			if (factor < 0) factor = 0;
			if (factor > 1) factor = 1;
			props.sliding = factor * 8;
			if (strength < 0.4)
				props.friction = 1 - factor*(0.4-strength)/0.4;
		}
		if (entry.drifting)
			props.drifting = true;
		return props;
	}
	switch (hpType) {
		case "herbe" :
			return {speed:1.9+oKart.speedinc/2};
		case "glace" :
			return {speed:2.8+oKart.speedinc/2,sliding:8};
		case "eau" :
			return {speed:2.7,sliding:5};
		case "choco" :
			return {speed:2.1,sliding:4};
	}
}

function accelere(iX, iY, iI, iJ) {
	var lMap = getCurrentLMap(collisionLap);
	if (!lMap.accelerateurs) return false;
	return pointCrossZone(iX,iY, iI,iJ, lMap.accelerateurs);
}

function flowShift(iX,iY) {
	var lMap = getCurrentLMap(collisionLap);
	if (lMap.flows) {
		var oRectangles = lMap.flows.rectangle;
		for (var i=0;i<oRectangles.length;i++) {
			var oFlow = oRectangles[i];
			if (pointInRectangle(iX,iY, oFlow[0]))
				return [oFlow[1][0],oFlow[1][1],0];
		}
		var oPolygons = lMap.flows.polygon;
		for (var i=0;i<oPolygons.length;i++) {
			var oFlow = oPolygons[i];
			if (pointInPolygon(iX,iY, oFlow[0]))
				return [oFlow[1][0],oFlow[1][1],0];
		}
	}
	if (lMap.spinners) {
		var oCircles = lMap.spinners;
		for (var i=0;i<oCircles.length;i++) {
			var oCircle = oCircles[i];
			var diffX = iX-oCircle[0], diffY = iY-oCircle[1];
			var r2 = diffX*diffX + diffY*diffY;
			if (r2 < oCircle[2]*oCircle[2])
				return [diffY*oCircle[3],-diffX*oCircle[3],oCircle[3]];
		}
	}
	return [0,0,0];
}
function tombe(iX, iY, iC) {
	var lMap = getCurrentLMap(collisionLap);
	var outsideMap;
	if (iX > lMap.w) {
		iX = lMap.w-0.5;
		outsideMap = true;
	}
	else if (iX <= 0) {
		iX = 0.5;
		outsideMap = true;
	}
	if (iY > lMap.h) {
		iY = lMap.h-0.5;
		outsideMap = true;
	}
	else if (iY <= 0) {
		iY = 0.5;
		outsideMap = true;
	}

	var fTrou;
	if (lMap.trous) {
		for (var j in lMap.trous) {
			var oRectangles = lMap.trous[j].rectangle;
			for (var i=0;i<oRectangles.length;i++) {
				var oHole = oRectangles[i];
				if (pointInRectangle(iX,iY, oHole[0])) {
					if (iC == undefined) return true;
					if (!oHole[1]) return true;
					fTrou = [oHole[1][0],oHole[1][1],j];
					if (j%2 - iC)
						return fTrou;
				}
			}
			var oPolygons = lMap.trous[j].polygon;
			for (var i=0;i<oPolygons.length;i++) {
				var oHole = oPolygons[i];
				if (pointInPolygon(iX,iY, oHole[0])) {
					if (iC == undefined) return true;
					if (!oHole[1]) return true;
					fTrou = [oHole[1][0],oHole[1][1],j];
					if (j%2 - iC)
						return fTrou;
				}
			}
		}
	}
	if (fTrou)
		return fTrou;
	if (outsideMap) {
		if (lMap.trous && lMap.trous.cp) return true;
		var rotation;
		if (lMap.startposition[2] != undefined)
			rotation = lMap.startposition[2];
		else if (lMap.startrotation != undefined)
			rotation = lMap.startrotation/90;
		else
			rotation = 2;
		return (course=="BB") ? true:[lMap.startposition[0],lMap.startposition[1], rotation];
	}
	return false;
}
function inCannon(aX,aY, iX,iY) {
	var lMap = getCurrentLMap(collisionLap);
	if (!lMap.cannons) return false;
	var oRectangles = lMap.cannons.rectangle;
	for (var i=0;i<oRectangles.length;i++) {
		var cannon = oRectangles[i];
		if (pointInRectangle(iX,iY, cannon[0]))
			return cannon[1];
	}
	var oPolygons = lMap.cannons.polygon;
	for (var i=0;i<oPolygons.length;i++) {
		var cannon = oPolygons[i];
		if (pointInPolygon(iX,iY, cannon[0]))
			return cannon[1];
	}

	var fMoveX = iX-aX, fMoveY = iY-aY;
	for (var i=0;i<oRectangles.length;i++) {
		var cannon = oRectangles[i];
		if (pointCrossRectangle(aX,aY,fMoveX,fMoveY, cannon[0]))
			return cannon[1];
	}
	for (var i=0;i<oPolygons.length;i++) {
		var cannon = oPolygons[i];
		if (pointCrossPolygon(aX,aY,iX,iY, cannon[0]))
			return cannon[1];
	}
	return false;
}
function inTeleport(iX, iY) {
	var lMap = getCurrentLMap(collisionLap);
	if (!lMap.teleports) return false;
	var oRectangles = lMap.teleports.rectangle;
	for (var i=0;i<oRectangles.length;i++) {
		var teleport = oRectangles[i];
		if (pointInRectangle(iX,iY, teleport[0]))
			return teleport[1];
	}
	var oPolygons = lMap.teleports.polygon;
	for (var i=0;i<oPolygons.length;i++) {
		var teleport = oPolygons[i];
		if (pointInPolygon(iX,iY, teleport[0]))
			return teleport[1];
	}
}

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

