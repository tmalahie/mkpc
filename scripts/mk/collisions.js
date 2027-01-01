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
function getFloorHeight(lMap, iX,iY,iZ0, maxWallHeight) {
	var zH = 0;
	var oRectangles = lMap.collision.rectangle;
	for (var i=0;i<oRectangles.length;i++) {
		if (pointInRectangle(iX,iY, oRectangles[i]))
			zH = getWallFloorHeight(zH, getZoneHeight(lMap.collisionProps.rectangle, i), maxWallHeight);
	}
	var oPolygons = lMap.collision.polygon;
	for (var i=0;i<oPolygons.length;i++) {
		if (pointInPolygon(iX,iY, oPolygons[i]))
			zH = getWallFloorHeight(zH, getZoneHeight(lMap.collisionProps.polygon, i), maxWallHeight);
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
function getWallFloorHeight(zH, wallHeight, maxWallHeight) {
	if (wallHeight > maxWallHeight)
		return zH;
	return Math.max(zH, wallHeight);
}
// The Bullet Bill flies above the floor but follows the road, so it goes up and down
// the elevators a kart would drive on. Walls lower than the Bill are flown over like a roof
// it is on, taller ones are ignored. Holes are flown over like a jump.
function followFloorUnderBulletBill(oKart) {
	var lMap = getCurrentLMap(collisionLap);
	if (!lMap.collision || !lMap.collisionProps) return;
	if (tombe(oKart.x,oKart.y)) return;
	var z0 = oKart.z0||0;
	oKart.z0 = getFloorHeight(lMap, oKart.x,oKart.y, z0, z0+oKart.z);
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

var COL_KART = 0, COL_OBJ = 1;
var collisionTest, collisionPlayer, collisionTeam, collisionItem, collisionDecor, collisionDecorHit, collisionFloor, collisionLap;
function resetFall(oKart) {
	delete oKart.aX;
	delete oKart.aY;
	delete oKart.aRotation;
	for (var i=0;i<oPlayers.length;i++) {
		if (oKart == getPlayerAtScreen(i))
			oContainers[i].style.opacity = 1;
		oKart.sprite[i].img.style.display = "block";
	}
}
