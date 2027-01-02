function getRankScore(oKart) {
	if (course != "BB") {
		if (oKart.knockedOut)
			return -1e9-oKart.koPlace;
		var lapId = getCurrentLapId(oKart);
		var lMap = getCurrentLMap(lapId);
		var dest = oKart.demitours+1;
		if (dest >= lMap.checkpoint.length) dest = 0;

		var iLine = lMap.checkpointCoords[dest];
		if (!iLine) return 0;

		var hLine = projete(oKart.x,oKart.y, iLine.A[0],iLine.A[1], iLine.B[0],iLine.B[1]);
		var xLine = iLine.A[0] + hLine*iLine.u[0], yLine = iLine.A[1] + hLine*iLine.u[1];
		var dLine = Math.hypot(xLine-oKart.x, yLine-oKart.y);

		return oKart.tours*oMap.maxCheckpoints + getCpScore(oKart) - dLine / 10000;
	}
	else
		return oKart.ballons.length ? oKart.ballons.length+oKart.reserve : 0;
}
function getRankScores() {
	return aKarts.map(function(oKart) {
		return getRankScore(oKart);
	});
}
function places(j,aRankScores,force) {
	var oKart = aKarts[j];
	var retour = !force;
	for (var i=0;i<strPlayer.length;i++) {
		var oPlayer = getPlayerAtScreen(i);
		if (!(oPlayer.tours > oMap.tours) && !oPlayer.loose)
			retour = false;
		else if (onlineSpectatorId && !finishing)
			document.getElementById("infoPlace"+i).style.visibility = "hidden";
	}
	if (retour) return;
	var place = 1;
	if (course != "BB") {
		if (oKart.tours > oMap.tours || !oMap.minCheckpoints)
			return;
	}
	var score1 = aRankScores[j];
	for (i=0;i<aKarts.length;i++) {
		var score2 = aRankScores[i];
		if ((aKarts[i] != oKart) && (score1 < score2) || ((score1 == score2) && (oKart.initialPlace > aKarts[i].initialPlace)))
			place++;
	}
	if (!oKart.loose && oKart.place != place) {
		oKart.place = place;
		if (finishing) return;
		var sID = getScreenPlayerIndex(j);
		if (sID < oPlayers.length)
			document.getElementById("infoPlace"+sID).textContent = place;
	}
}

function getLastCp(kart) {
	if (oMap.sections) {
		if ((kart.tours > 1) && (kart.tours <= oMap.tours))
			return oMap.sections[kart.tours-2];
		return oMap.checkpoint.length-1;
	}
	return 0;
}
function getNextCp(kart) {
	if (oMap.sections) {
		if (kart.tours <= oMap.sections.length)
			return oMap.sections[kart.tours-1];
		return oMap.checkpoint.length-1;
	}
	return 0;
}
function getCpDiff(kart) {
	var lastCp = getLastCp(kart), nextCp = getNextCp(kart);
	var res = nextCp-lastCp;
	if (res <= 0) {
		var lMap = getCurrentLMap(getCurrentLapId(kart));
		res += lMap.checkpoint.length;
	}
	return res;
}
function getCpScore(kart) {
	var lastCp = getLastCp(kart), currentCp = kart.demitours;
	var res = currentCp-lastCp;
	if (res < 0)
		res += oMap.checkpoint.length;
	return res;
}
function distanceToFirst(kart) {
	var cPlace = Infinity;
	var oKart;
	for (var k=0;k<aKarts.length;k++) {
		if (aKarts[k].place < cPlace) {
			oKart = aKarts[k];
			cPlace = oKart.place;
		}
	}
	return distanceToKart(kart,oKart);
}
function distanceToSecond(kart) {
	var cPlace = Infinity;
	var oKart;
	for (var k=0;k<aKarts.length;k++) {
		if ((aKarts[k] != kart) && (aKarts[k].place < cPlace)) {
			oKart = aKarts[k];
			cPlace = oKart.place;
		}
	}
	if (!oKart) return 0;
	return distanceToKart(oKart,kart);
}
function distanceToKart(kart,oKart) {
	var res = 0;
	var posX = kart.x, posY = kart.y;
	var tours = kart.tours;
	var checkpoint = kart.demitours;
	var tours2 = oKart.tours;
	var checkpoint2 = oKart.demitours;
	if (oMap.sections) {
		tours = tours2;
		if (checkpoint >= oMap.checkpoint.length - 1)
			checkpoint = -1;
		if (checkpoint2 >= oMap.checkpoint.length - 1)
			checkpoint2 = -1;
	}
	while ((tours < tours2) || ((tours == tours2) && (checkpoint < checkpoint2))) {
		var lMap = getCurrentLMap(getCurrentLapId({ tours: tours, demitours: checkpoint }));
		checkpoint++;
		if (checkpoint >= lMap.checkpoint.length) {
			checkpoint = 0;
			tours++;
		}
		var oBox = lMap.checkpointCoords[checkpoint];
		var nPosX = oBox.O[0], nPosY = oBox.O[1];

		res += Math.hypot(nPosX-posX, nPosY-posY);
		posX = nPosX;
		posY = nPosY;
	}
	res += Math.hypot(oKart.x-posX, oKart.y-posY);
	return res;
}
function checkpoint(kart, fMoveX,fMoveY) {
	var aPos = [kart.x-fMoveX,kart.y-fMoveY];
	var fast = (fMoveX*fMoveX + fMoveY*fMoveY > 200);
	var demitour = kart.demitours;
	if (!simplified) {
		var iCP = getNextCp(kart);
	}
	var lMap = getCurrentLMap(getCurrentLapId(kart));
	for (var i=0;i<lMap.checkpointCoords.length;i++) {
		if (inCheckpoint(lMap.checkpointCoords[i], kart, { aPos, fast })) {
			if (simplified) {
				if (i==0 && (lMap.checkpoint.length-demitour) < 5)
					return true;
				else if (demitour == i-1 || (demitour && Math.abs(demitour-i) < 5)) {
					kart.demitours = i;
					return false;
				}
			}
			else {
				var isNextCp = true;
				for (var j=demitour+1;true;j++) {
					if (j >= lMap.checkpoint.length)
						j -= lMap.checkpoint.length;
					if (j == i) break;
					if (!lMap.checkpoint[j][4]) {
						isNextCp = false;
						break;
					}
				}
				if (isNextCp) {
					if (i == iCP)
						return true;
					kart.demitours = i;
					return false;
				}
			}
		}
	}
	return false;
}
function getCheckpointCoords(oBox) {
	var x = oBox[0], y = oBox[1];
	var w = oBox[2], h = 15;
	var mainCoords;
	switch (oBox[3]) {
	case 0:
	case 1:
		var l = oBox[3];
		mainCoords = {
			A: [x,y],
			u: [l ? w:0, l ? 0:w],
			v: [l ? 0:h, l ? h:0],
			O: [x + (l ? w/2:8), y + (l ? 8:w/2)]
		};
		break;
	default:
		var actualTheta = oBox[3]*Math.PI/2;
		var u0 = 7.5, v0 = 7.5;
		var cosTheta = Math.cos(actualTheta), sinTheta = Math.sin(actualTheta);
		var xR = x + u0, yR = y + v0;
		var yCR = oBox[2]/2 - u0;
		var xC = xR + yCR*sinTheta, yC = yR + yCR*cosTheta;

		var xU = w*sinTheta, xV = h*cosTheta, yU = -w*cosTheta, yV = h*sinTheta;
		mainCoords = {
			A: [xC - (xU+xV)/2, yC - (yU+yV)/2],
			u: [xU,yU],
			v: [xV,yV],
			O: [xC,yC]
		};
	}
	mainCoords.B = [
		mainCoords.A[0]+mainCoords.u[0],
		mainCoords.A[1]+mainCoords.u[1]
	];
	mainCoords.C = [
		mainCoords.A[0]+mainCoords.v[0],
		mainCoords.A[1]+mainCoords.v[1]
	];
	mainCoords.D = [
		mainCoords.B[0]+mainCoords.v[0],
		mainCoords.B[1]+mainCoords.v[1]
	];
	return mainCoords;
}
function inCheckpoint(oBox, kart, opts) {
	var x = kart.x, y = kart.y;
	if (pointInQuad(x,y, oBox)) return true;
	if (!opts.fast) return false;
	var aPos = opts.aPos;
	if (secants(aPos[0],aPos[1],x,y, oBox.A[0],oBox.A[1], oBox.B[0],oBox.B[1]))
		return true;
	if (secants(aPos[0],aPos[1],x,y, oBox.C[0],oBox.C[1], oBox.D[0],oBox.D[1]))
		return true;
	return false;
}
function enteredCheckpoint(oBox, kart, opts) {
	return inCheckpoint(oBox, kart, opts) && !inCheckpoint(oBox, { x: opts.aPos[0], y: opts.aPos[1] }, {});
}
function getCpRespawn(lastCp, lMap) {
	var lMap = lastCp.lMap;
	if (lMap) {
		var checkpointCoords = lMap.checkpointCoords[lastCp.id];
		if (checkpointCoords) {
			var x0 = (checkpointCoords.A[0] + checkpointCoords.C[0])/2, y0 = (checkpointCoords.A[1] + checkpointCoords.C[1])/2;
			var x1 = (checkpointCoords.B[0] + checkpointCoords.D[0])/2, y1 = (checkpointCoords.B[1] + checkpointCoords.D[1])/2;
			var routeEnd = getBillRouteEnd(lMap);
			for (var i=0;i<routeEnd;i++) {
				var aipoints = lMap.aipoints[i];
				for (var j=0;j<aipoints.length;j++) {
					var inc = (j+1) % aipoints.length;
					var aipoint1 = aipoints[j];
					var aipoint2 = aipoints[inc];
					var inter = secants(x0,y0,x1,y1, aipoint1[0],aipoint1[1], aipoint2[0],aipoint2[1]);
					if (inter) {
						var x = x0 + inter[0]*(x1-x0), y = y0 + inter[0]*(y1-y0);
						var theta = Math.atan2(aipoint2[0]-aipoint1[0], aipoint2[1]-aipoint1[1]);
						if (!isNaN(theta) && !tombe(x,y))
							return [x,y,theta*2/Math.PI];
					}
				}
			}
		}
	}
	return [lastCp.x,lastCp.y, lastCp.rotation/90];
}
function findFirstRacingPlayer(fSprite) {
	for (var cPlace=1;cPlace<=aKarts.length;cPlace++) {
		for (var k=0;k<aKarts.length;k++) {
			if (aKarts[k].place == cPlace) {
				if (((aKarts[k].tours <= oMap.tours) || (course == "BB")) && !friendlyHit(fSprite.team,aKarts[k].team))
					return k;
			}
		}
	}
	return aKarts.length-1;
}


function handleWrongWay(oKart) {
	var lMap = getCurrentLMap(collisionLap);
	if (!lMap.checkpoint) return;
	if (isCup) return;
	if (onlineSpectatorId) return;

	var isWrongWay = true;
	var isRightWay = false;
	for (var i=1;i<=lMap.checkpointCoords.length;i++) {
		var dest = (oKart.demitours+i) % lMap.checkpointCoords.length;
		var iLine = lMap.checkpointCoords[dest];

		var hLine = projete(oKart.x,oKart.y, iLine.O[0],iLine.O[1], iLine.O[0]+iLine.u[0],iLine.O[1]+iLine.u[1]);
		var xLine = iLine.O[0] + hLine*iLine.u[0], yLine = iLine.O[1] + hLine*iLine.u[1];
		var lAngle = Math.atan2(xLine-oKart.x,yLine-oKart.y);
		var oAngle = Math.atan2(iLine.O[0]-oKart.x,iLine.O[1]-oKart.y);
		var kAngle = oKart.rotation*Math.PI/180;
		var dAngle1 = Math.abs(nearestAngle(lAngle-kAngle, 0,2*Math.PI));
		var dAngle2 = Math.abs(nearestAngle(oAngle-kAngle, 0,2*Math.PI));
		var dAngle = (dAngle1 + dAngle2) / 2;

		if (dAngle < Math.PI*0.6) {
			isWrongWay = false;
			if (dAngle < Math.PI*0.45) {
				isRightWay = true;
				break;
			}
		}
		if (!lMap.checkpoint[dest][4])
			break;
	}

	if (oKart.wrongWaySince) {
		if (oKart.rightWaySince) {
			oKart.rightWaySince++;
			if (oKart.rightWaySince > 10)
				resetWrongWay(oKart);
		}
		else {
			oKart.wrongWaySince++;
			if (oKart.wrongWaySince > 10) {
				if (!oKart.wrongWaySprite) {
					oKart.wrongWaySprite = new Sprite("wrongway");
					for (var j=0;j<oPlayers.length;j++) {
						var wrongWaySprite = oKart.wrongWaySprite[j];
						wrongWaySprite.nbSprites = 2;
						wrongWaySprite.w = 36;
						wrongWaySprite.h = 32;
					}
					if (!oKart.wrongWaySound && shouldPlaySound(oKart)) {
						oKart.wrongWaySound = loadMusic("musics/events/wrongway.mp3", true);
						document.body.appendChild(oKart.wrongWaySound);
					}
				}
			}
			if (isRightWay) {
				oKart.rightWaySince = 1;
				removeIfExists(oKart.wrongWaySound);
			}
		}
	}
	else {
		if (isWrongWay && !oKart.tombe && !oKart.tourne)
			oKart.wrongWaySince = 1;
	}
}

function resetWrongWay(oKart) {
	delete oKart.wrongWaySince;
	delete oKart.rightWaySince;
	if (oKart.wrongWaySprite) {
		oKart.wrongWaySprite[0].suppr();
		delete oKart.wrongWaySprite;
	}
	removeIfExists(oKart.wrongWaySound);
	delete oKart.wrongWaySound;
}
