function closestAiSegment(x,y, aipoints) {
	var d2 = Infinity, next = -1;
	for (var i=0;i<aipoints.length;i++) {
		var inc = (i+1)%aipoints.length;
		var x1 = aipoints[i][0], y1 = aipoints[i][1], x2 = aipoints[inc][0], y2 = aipoints[inc][1];
		var l = projete(x,y, x1,y1,x2,y2);
		if (l < 0) l = 0;
		if (l > 1) l = 1;
		var xL = x1 + (x2-x1)*l, yL = y1 + (y2-y1)*l;
		var distance2 = (xL-x)*(xL-x)+(yL-y)*(yL-y);
		if (distance2 < d2) {
			d2 = distance2;
			next = inc;
		}
	}
	return {distance2: d2, next: next};
}

function distToNextShortcut(oKart) {
	var aiId = oKart.aipoint;
	var currentAi = oKart.aipoints[aiId];
	if (!currentAi) return Infinity;
	var res = Math.hypot(currentAi[0]-oKart.x, currentAi[1]-oKart.y);
	while (true) {
		if (oKart.aishortcuts[aiId] && hasShortcutItem(oKart, oKart.aishortcuts[aiId]) && !hasExtraShortcutItem(oKart, oKart.aishortcuts[aiId]))
			return res;
		var nextAiId = aiId + 1;
		if (nextAiId >= oKart.aipoints.length) {
			if (oMap.sections || oKart.tours >= oMap.tours)
				return Infinity;
			nextAiId = 0;
		}
		var nextAi = oKart.aipoints[nextAiId];
		res += Math.hypot(nextAi[0]-currentAi[0], nextAi[1]-currentAi[1]);
		aiId = nextAiId;
		currentAi = oKart.aipoints[aiId];
		if (aiId == oKart.aipoint)
			return Infinity;
	}
}

function hasShortcutItem(oKart, aishortcut) {
	if (oKart.using.length) return false;
	if (oKart.roulette != 25) return false;
	return isShortcutItem(oKart.arme, aishortcut);
}
function isShortcutItem(arme, aishortcut) {
	var itemKey = arme;
	/*switch (arme) {
	case "champi":
	case "champiX2":
	case "champiX3":
	case "champior":
		itemKey = "champi";
		break;
	case "megachampi":
		itemKey = "megachampi";
		break;
	case "etoile":
		itemKey = "etoile";
		break;
	case "billball":
		itemKey = "billball";
		break;
	}*/
	return isShortcutItemKey(itemKey, aishortcut);
}
function isShortcutItemKey(itemKey, aishortcut) {
	if (!itemKey) return false;
	return aishortcut ? aishortcut[2].itemsDict[itemKey] : true;
}
function hasExtraShortcutItem(oKart, aishortcut) {
	if (oKart.roulette2 == 25) {
		if (isShortcutItem(oKart.stash, aishortcut))
			return true;
	}
	if (isShortcutItemKey("champi", aishortcut)) {
		switch (oKart.arme) {
		case "champiX2":
		case "champiX3":
			return true;
		case "champior":
			if (oKart.champior)
				return true;
		}
	}
	return false;
}

var fMaxRotInCp = 10;
function ai(oKart) {
	var simpleBattle = (isBattle && simplified);
	var completeBattle = (isBattle && complete);
	var completeCircuit = (!isBattle && complete);
	if (oKart.aipoint == undefined) {
		delete oKart.aishortcut;
		if (course != "BB") {
			var minDist = Infinity;
			for (var i=0;i<oKart.aipoints.length;i++) {
				var iPt = oKart.aipoints[i];
				var diffX = iPt[0]-oKart.x, diffY = iPt[1]-oKart.y;
				var gDist = Math.sqrt(diffX*diffX + diffY*diffY), aDist = gDist*(Math.abs(nearestAngle(Math.atan2(diffX,diffY)-oKart.rotation*Math.PI/180,0,2*Math.PI)));
				var pDist = gDist*2 + aDist;
				if (pDist < minDist) {
					oKart.aipoint = i;
					oKart.lastAItime = 0;
					minDist = pDist;
				}
			}
		}
		else if (simpleBattle) {
			oKart.aipoint = Math.floor(oKart.x/100)+Math.floor(oKart.y/100)*6;
			oKart.lastAItime = 0;
			oKart.lastAI = -1;
		}
	}
	if (oKart.billball)
		return;
	if (oKart.tombe)
		return;
	if ((oMap.sections && oKart.tours > oMap.tours) || (oKart.ballons && !oKart.ballons.length && !oKart.loose)) {
		oKart.speedinc = 0;
		oKart.rotinc = 0;
		oKart.rotincdir = 0;
		return;
	}
	if (oKart.tourne) {
		oKart.speedinc = (!oKart.z&&(oKart.speed>1)) ? 1:0;
		oKart.rotinc = 0;
		oKart.rotincdir = 0;
		return;
	}
	if (!oKart.aipoints.length) return;

	var distToAim = 0, angleToAim = 2*Math.PI, speedToAim = 0; // used for item
	collisionLap = getCurrentLapId(oKart);

	for (var f=0;f<oKart.aipoints.length;f++) {
		var lastAi, currentAi, nextAi;
		var aiId = oKart.aipoint;
		if (course != "BB") {
			if (oKart.aishortcut != null && !oKart.aishortcuts[oKart.aipoint])
				delete oKart.aishortcut;
			if (oKart.aishortcut != null) {
				var aishortcuts = oKart.aishortcuts[oKart.aipoint];
				var sRoute = aishortcuts[0];
				if ((oKart.aishortcut > 0) && (oKart.aishortcut <= sRoute.length))
					lastAi = sRoute[oKart.aishortcut-1];
				else
					lastAi = oKart.aipoints[aiId];
				var nextAiId;
				if (oKart.aishortcut < sRoute.length) {
					currentAi = sRoute[oKart.aishortcut];
					if ((oKart.aishortcut+1) < sRoute.length)
						nextAi = sRoute[oKart.aishortcut+1];
					else
						nextAiId = aishortcuts[1];
				}
				else {
					aiId = aishortcuts[1];
					currentAi = oKart.aipoints[aiId];
					nextAiId = aiId+1;
				}
				if (nextAiId != null) {
					if (nextAiId >= oKart.aipoints.length) nextAiId = 0;
					nextAi = oKart.aipoints[nextAiId];
				}
			}
			else {
				var lastAiId = aiId-1;
				if (lastAiId < 0) lastAiId += oKart.aipoints.length;
				var nextAiId = aiId+1;
				if (nextAiId >= oKart.aipoints.length) nextAiId = 0;
				lastAi = oKart.aipoints[lastAiId];
				currentAi = oKart.aipoints[aiId];
				nextAi = oKart.aipoints[nextAiId];
			}
		}
		else {
			if (simpleBattle) {
				lastAi = [(oKart.lastAI%6)*100+50,Math.floor(oKart.lastAI/6)*100+50];
				currentAi = [(oKart.aipoint%6)*100+50,Math.floor(oKart.aipoint/6)*100+50];
				nextAi = [lastAi[0] + (currentAi[0]-lastAi[0])*2, lastAi[1] + (currentAi[1]-lastAi[1])*2];
				var nbPos = Math.floor(oKart.x/100)+Math.floor(oKart.y/100)*6;
				if (nbPos != oKart.lastAI) {
					var shouldChangeAi = true;
					if (oKart.speed >= 0 && !oKart.tombe) {
						var distToAi2 = ((currentAi[0]-oKart.x)*(currentAi[0]-oKart.x) + (currentAi[1]-oKart.y)*(currentAi[1]-oKart.y));
						switch (oMap.skin) {
						case 27:
							shouldChangeAi = (distToAi2 < 1500);
							break;
						case 48:
							shouldChangeAi = (distToAi2 < 900);
						}
					}
					if (shouldChangeAi) {
						var chemins = oKart.aipoints[nbPos];
						if (!chemins || !chemins.length) {
							chemins = [];
							if (nbPos%6)
								chemins.push(nbPos-1);
							if (nbPos%6 < 5)
								chemins.push(nbPos+1);
							if (nbPos >= 6)
								chemins.push(nbPos-6);
							if (nbPos < 30)
								chemins.push(nbPos+6);
							var lastAiC = chemins.indexOf(oKart.lastAI);
							if (lastAiC != -1)
								chemins.splice(lastAiC,1);
						}
						var origine = oKart.lastAI;
						oKart.lastAI = nbPos;
						do {
							oKart.aipoint = chemins[Math.floor(Math.random()*chemins.length)];
						} while ((origine == oKart.aipoint) && (chemins.length > 1));
					}
					oKart.nextAiStop = undefined;
					oKart.randShift = undefined;
				}
			}
			else {
				if (oKart.aipoint == undefined) {
					oKart.lastAI = undefined;
					oKart.nextAI = undefined;
					var minDist = Infinity;
					for (var i=0;i<oKart.aipoints.length;i++) {
						if (i != oKart.lastAI) {
							var iPt = oKart.aipoints[i];
							if (iPt[0] == 0) {
								var diffX = iPt[1]-oKart.x, diffY = iPt[2]-oKart.y;
								var gDist = Math.sqrt(diffX*diffX + diffY*diffY), aDist = gDist*(Math.abs(nearestAngle(Math.atan2(diffX,diffY)-oKart.rotation*Math.PI/180,0,2*Math.PI)));
								var pDist = gDist*2 + aDist;
								if (pDist < minDist) {
									oKart.aipoint = i;
									oKart.lastAItime = 0;
									minDist = pDist;
								}
							}
						}
					}
				}
				currentAi = oKart.aipoints[oKart.aipoint].slice(1);
				var lastAIpt = oKart.aipoints[oKart.lastAI];
				if (lastAIpt)
					lastAi = lastAIpt.slice(1);
				else {
					if (!oKart.lastAIpt)
						oKart.lastAIpt = [oKart.x,oKart.y];
					lastAi = oKart.lastAIpt;
				}
				if (oKart.nextAI === undefined) {
					var chemins = new Array();
					for (var i=0;i<oKart.aipoints.length;i++) {
						var iPt = oKart.aipoints[i];
						if (iPt[0] == 1) {
							if (iPt[1] == oKart.aipoint)
								chemins.push(iPt[2]);
							else if (!iPt[3] && iPt[2] == oKart.aipoint)
								chemins.push(iPt[1]);
						}
					}
					if (chemins.length) {
						do {
							oKart.nextAI = chemins[Math.floor(Math.random()*chemins.length)];
						} while ((oKart.lastAI == oKart.nextAI) && (chemins.length > 1));
					}
					else
						oKart.nextAI = -1;
				}
				if (oKart.aipoints[oKart.nextAI])
					nextAi = oKart.aipoints[oKart.nextAI].slice(1);
				else
					nextAi = lastAi;
			}
		}

		oKart.speedinc = 1;
		oKart.lastAItime++;

		var u = currentAi[0]-lastAi[0], v = currentAi[1]-lastAi[1], w = Math.hypot(u,v);
		var u2 = nextAi[0]-currentAi[0], v2 = nextAi[1]-currentAi[1];
		var maxOmega = fMaxRotInCp*Math.PI/180;
		var hMargin = 20;
		if (completeBattle)
			hMargin = 15;

		if (!oKart.nextAiStop) {
			oKart.nextAiStop = nextAiStop(lastAi[0],lastAi[1], u,v, currentAi[0],currentAi[1], u2,v2, oKart.maxspeed/maxOmega);
			var minAiStop = 1-50/w;
			if (oKart.nextAiStop < minAiStop)
				oKart.nextAiStop = minAiStop;
		}
		if (oKart.randShift == null) {
			oKart.randShift = Math.random()*10-5;
			if (oMap.randshift != undefined)
				oKart.randShift *= oMap.randshift;
			if (completeBattle)
				oKart.randShift /= 1.5;
			else if (completeCircuit || (oKart.aishortcut!=null)) {
				var maxShift = w/10;
				if (Math.abs(oKart.randShift) > maxShift)
					oKart.randShift = maxShift*Math.sign(oKart.randShift);
			}
			if (isActivelyGrinding(oKart))
				oKart.randShift = 0;
		}
		var l = projete(oKart.x,oKart.y, lastAi[0],lastAi[1], currentAi[0],currentAi[1]);
		var projX = lastAi[0] + l*(currentAi[0]-lastAi[0]), projY = lastAi[1] + l*(currentAi[1]-lastAi[1]);
		var h = Math.hypot(oKart.x-projX,oKart.y-projY);
		if (!u && !v) {
			h = 0;
			oKart.nextAiStop = 0;
			l = 1;
		}
		if (l >= oKart.nextAiStop) {
			if (h < hMargin) {
				if (!simpleBattle) {
					if (course != "BB") {
						if (!inTeleport(currentAi[0],currentAi[1])) {
							if ((oKart.aishortcut!=null) && oKart.aishortcuts[oKart.aipoint]) {
								var aishortcuts = oKart.aishortcuts[oKart.aipoint];
								var sRoute = aishortcuts[0];
								if (oKart.aishortcut < sRoute.length)
									oKart.aishortcut++;
								else
									oKart.aipoint = aishortcuts[1];
							}
							else if (oKart.aishortcuts && oKart.aishortcuts[oKart.aipoint] && hasShortcutItem(oKart, oKart.aishortcuts[oKart.aipoint]))
								oKart.aishortcut = 0;
							else {
								oKart.aipoint++;
								if (oKart.aipoint >= oKart.aipoints.length)
									oKart.aipoint = 0;
							}
						}
					}
					else {
						oKart.lastAI = oKart.aipoint;
						delete oKart.lastAIpt;
						if (oKart.nextAI != -1)
							oKart.aipoint = oKart.nextAI;
						else
							oKart.aipoint = undefined;
						oKart.nextAI = undefined;
					}
					oKart.nextAiStop = undefined;
					oKart.randShift = undefined;
					oKart.lastAItime = 0;
					continue;
				}
			}
		}
		var someCollision = false;
		if (oKart.bounced) {
			if (!oKart.bouncedsince)
				oKart.rotinc = fMaxRotInCp*Math.random();
			else
				oKart.rotinc = 0;
			oKart.bouncedsince++;
			if (oKart.bouncedsince == 10) {
				delete oKart.bouncedsince;
				delete oKart.bounced;
			}
			someCollision = true;
		}
		else if (oKart.collided) {
			delete oKart.recovering;
			delete oKart.minDecor;
			if (!oKart.recovertime)
				oKart.recovertime = 21+Math.floor(Math.random()*10);
			if (!oKart.collidesince) {
				oKart.collidesince = 1;
				if (!oKart.decision) {
					var xp = direction(0,oKart.rotation), yp = direction(1,oKart.rotation);
					var xc = oKart.horizontality[0], yc = oKart.horizontality[1];
					oKart.decision = (xp*xc+yp*yc>0)!=(xp*yc-yp*xc>0) ? 1:-1;
				}
			}
			else if (oKart.collidesince > oKart.recovertime) {
				oKart.randShift = Math.random()*oKart.recovertime/2-oKart.recovertime/4;
				oKart.recovertime += 30;
				oKart.decision = -oKart.decision;
				oKart.collidesince = 1;
				if (simpleBattle)
					oKart.lastAI = oKart.aipoint;
			}
			oKart.collidesince++;
			if (oKart.horizontality) {
				var xp = direction(0,oKart.rotation), yp = direction(1,oKart.rotation);
				var xc = oKart.horizontality[0], yc = oKart.horizontality[1];
				if ((Math.abs(xp*yc-yp*xc) > 0.1) || (oKart.lastAItime > 200))
					oKart.rotinc = oKart.decision*fMaxRotInCp;
			}
			else
				oKart.rotinc = oKart.decision*fMaxRotInCp;
			someCollision = true;
		}
		else {
			distToAim = (oKart.nextAiStop-l)*w;
			if (oKart.collidesince) {
				if (!oKart.recovering)
					oKart.recovering = 1;
				oKart.recovering++;
				someCollision = true;
				if (oKart.recovering >= 20) {
					delete oKart.recovering;
					delete oKart.recovertime;
					delete oKart.decision;
					delete oKart.collidesince;
				}
			}
			var aimX, aimY, nTheta;
			if (h < hMargin) {
				aimX = currentAi[0]+oKart.randShift*v/w;
				aimY = currentAi[1]-oKart.randShift*u/w;
				nTheta = Math.atan2(aimX-oKart.x, aimY-oKart.y);
			}
			else {
				var aimCircle = followCircleWithAngle(oKart.x,oKart.y,currentAi[0],currentAi[1],u,v);
				var xH = lastAi[0]+(oKart.x-projX)*hMargin/h, yH = lastAi[1]+(oKart.y-projY)*hMargin/h;
				var aimPoint = intersectionLineCircle(aimCircle[0],aimCircle[1],aimCircle[2],xH,yH,u,v);
				aimX = xH+aimPoint*u;
				aimY = yH+aimPoint*v;
				var uAim = aimCircle[1]-oKart.y, vAim = oKart.x-aimCircle[0];
				if (uAim*(projX-oKart.x) + vAim*(projY-oKart.y) < 0) {
					uAim = -uAim;
					vAim = -vAim;
				}
				nTheta = Math.atan2(uAim,vAim);
				var maxRelThetaFactor = 5, maxRelThetaOffset = 0.15;
				var nTheta0 = Math.atan2(currentAi[0]-oKart.x, currentAi[1]-oKart.y);
				var diffTheta = normalizeAngle(nTheta - nTheta0, 2*Math.PI);
				var maxDiffTheta = 0.3;
				if (Math.abs(diffTheta) > maxDiffTheta)
					nTheta = nTheta0 + maxDiffTheta*Math.sign(diffTheta);
			}
			var decorT = 16;
			var oX = oKart.x, oY = oKart.y, gX = aimX, gY = aimY;
			var gD = Math.hypot(gX-oX, gY-oY);
			var vX = (gX-oX)*oKart.speed/gD, vY = (gY-oY)*oKart.speed/gD;
			var minDecor, minT = 1;
			if (!isCup) {
				var lDecorPos = decorPos[collisionLap];
				for (var type in lDecorPos) {
					var hitboxSize = decorBehaviors[type].hitbox||DEFAULT_DECOR_HITBOX;
					hitboxSize *= 1.1;
					for (var i=0;i<lDecorPos[type].length;i++) {
						var iDecor = lDecorPos[type][i];
						var decorLines = [
							[iDecor.x-hitboxSize,iDecor.y-hitboxSize,hitboxSize*2,0],
							[iDecor.x-hitboxSize,iDecor.y-hitboxSize,0,hitboxSize*2],
							[iDecor.x-hitboxSize,iDecor.y+hitboxSize,hitboxSize*2,0],
							[iDecor.x+hitboxSize,iDecor.y-hitboxSize,0,hitboxSize*2]
						];
						var uX = vX-iDecor.vX, uY = vY-iDecor.vY;
						for (var j=0;j<decorLines.length;j++) {
							var decorLine = decorLines[j];
							var inter = secants(oX,oY,oX+uX*decorT,oY+uY*decorT,decorLine[0],decorLine[1],decorLine[0]+decorLine[2],decorLine[1]+decorLine[3]);
							if (inter && (inter[0] < minT)) {
								minDecor = {
									type: type,
									i: i,
									line: decorLine,
									inter: inter,
									box: [decorLine[0]+iDecor.vX*decorT*inter[1],decorLine[1]+iDecor.vY*decorT*inter[1],decorLine[2],decorLine[3]]
								};
								minT = inter[0];
							}
						}
					}
				}
			}
			if (minDecor) {
				var aimX1 = minDecor.box[0], aimY1 = minDecor.box[1];
				var aimX2 = minDecor.box[0]+minDecor.box[2], aimY2 = minDecor.box[1]+minDecor.box[3];
				var d1 = closestAiSegment(aimX1,aimY1, oKart.aipoints).distance2;
				var d2 = closestAiSegment(aimX2,aimY2, oKart.aipoints).distance2;
				aimX1 -= minDecor.box[2]/1.5;
				aimY1 -= minDecor.box[3]/1.5;
				aimX2 += minDecor.box[2]/1.5;
				aimY2 += minDecor.box[3]/1.5;
				if (d1 < d2) {
					aimX = aimX1;
					aimY = aimY1;
				}
				else {
					aimX = aimX2;
					aimY = aimY2;
				}
				nTheta = Math.atan2(aimX-oKart.x,aimY-oKart.y);
				oKart.minDecor = {
					x: aimX,
					y: aimY,
					t: 10
				}
			}
			else if (oKart.minDecor) {
				var nAimX = oKart.minDecor.x;
				var nAimY = oKart.minDecor.y;
				oKart.minDecor.t--;
				if (oKart.minDecor.t < 0)
					delete oKart.minDecor;
				else if ((oKart.x-nAimX)*(oKart.x-nAimX) + (oKart.y-nAimY)*(oKart.y-nAimY) < 300)
					delete oKart.minDecor;
				else {
					var cosTheta = direction(0,oKart.rotation), sinTheta = direction(1,oKart.rotation);
					var dirX = nAimX-oKart.x, dirY = nAimY-oKart.y;
					if (dirX*cosTheta + dirY*sinTheta < 0)
						delete oKart.minDecor;
				}
				if (oKart.minDecor) {
					aimX = nAimX;
					aimY = nAimY;
				}
			}
			var actualTheta = oKart.rotation, actualSpeed = oKart.speed;
			if (oKart.shift && !isCup) {
				var actualShift = flowShift(oKart.x,oKart.y);
				if (actualShift) {
					var fMoveDir = kartInstantSpeed(oKart);
					if (actualShift[2])
						actualSpeed = Math.min(actualSpeed,Math.hypot(fMoveDir[0],fMoveDir[1]));
					else {
						actualTheta = Math.atan2(fMoveDir[0],fMoveDir[1])*180/Math.PI;
						var relSpeed2 = Math.pow(cappedRelSpeed(oKart),-2);
						if (actualShift[0]*actualShift[0] + actualShift[1]*actualShift[1] >= 10*relSpeed2)
							actualTheta += (actualTheta-oKart.rotation)*0.15*relSpeed2;
					}
					if (isNaN(actualTheta)) actualTheta = oKart.rotation;
				}
			}
			nTheta = nearestAngle(nTheta*180/Math.PI, actualTheta, 360);
			if (isNaN(nTheta)) nTheta = actualTheta;
			if (isNaN(aimX)) aimX = currentAi[0];
			if (isNaN(aimY)) aimY = currentAi[1];
			var diffTheta = nTheta-actualTheta;
			oKart.rotinc = Math.max(Math.min(diffTheta, fMaxRotInCp), -fMaxRotInCp);
			var diffThetaAbs = Math.abs(diffTheta);
			angleToAim = diffThetaAbs;
			if (isBattle)
				diffThetaAbs *= Math.pow(diffThetaAbs/10,1.5);
			distToAim = Math.hypot(aimX-oKart.x,aimY-oKart.y);
			var dirToAim = Math.atan2(aimX-lastAi[0],aimY-lastAi[1])-oKart.rotation;
			var rAngle = (Math.abs(Math.sin(dirToAim))+diffThetaAbs*Math.PI/180/2)/maxOmega;
			var speedToAim = distToAim/rAngle;
			if (course == "BB") {
				var rAngle0 = Math.max(5,rAngle/1.57);
				if (rAngle > rAngle0) {
					var maxHoleDist = 40, maxHoleDist2 = maxHoleDist*maxHoleDist;
					var nearestHoleDist = getNearestHoleDist(oKart, maxHoleDist2);
					if (nearestHoleDist < maxHoleDist2)
						speedToAim = distToAim/Math.pow(rAngle0*Math.tan(rAngle/rAngle0),1.5);
					else
						speedToAim = distToAim/Math.pow(rAngle,1.2);
				}
			}
			if (isActivelyGrinding(oKart)) {
				oKart.speedinc = 1;
				oKart.rotincdir = 0;
				var oRail = oKart.rail;
				var canTrick = false;
				if ((oRail.boostcpt >= railGlobalConfig.miniTurboCpt) && ((oKart.difficulty != null ? oKart.difficulty : iDificulty) > 4) && oRail.init) {
					var safeDist = oRail.boostcpt >= railGlobalConfig.superTurboCpt ? 150 : 120;
					if ((distToAim >= safeDist) && (angleToAim <= 10))
						canTrick = true;
				}
				if (canTrick)
					oKart.jump();
				else
					oKart.aipoint = undefined;
			}
			else if (diffThetaAbs > fMaxRotInCp) {
				if (h < hMargin) {
					var marginSpeed = aiMarginLimitSpeed(oKart.x,oKart.y,direction(0,oKart.rotation),direction(1,oKart.rotation),currentAi[0],currentAi[1],u,v,hMargin*2,maxOmega);
					if (marginSpeed < speedToAim) speedToAim = marginSpeed;
				}
				var maxSpeed = speedToAim;
				if (oKart.bloops && oKart.bloops.effective(oKart))
					maxSpeed = Math.min(maxSpeed,3);
				maxSpeed /= 0.9;
				if (!maxSpeed)
					maxSpeed = 0.01;
				if ((oMap.skin == 32) && (actualSpeed > 6) && (maxSpeed < (actualSpeed-1))) {
					oKart.speed = Math.max(maxSpeed,oKart.speed-2);
					oKart.speedinc = 0;
				}
				else
					oKart.speedinc = Math.max(Math.min(maxSpeed-actualSpeed,1),-1);
				if (oKart.speedinc < 0)
					oKart.rotinc = -oKart.rotinc;
			}
		}
		if (someCollision && (oKart.lastAItime > 250+Math.random()*50) && !simpleBattle)
			oKart.aipoint = undefined;
		break;
	}
	if ((oKart.roulette == 25 || oKart.using[0]) && !oKart.tourne && !oKart.cannon) {
		var useRandomly = false;
		function isPlayerTargetable(minDist,maxDist,minAngle,maxAngle, reverse) {
			var minDist2 = minDist*minDist, maxDist2 = maxDist*maxDist;
			var nbPlayers = isOnline ? aKarts.length : strPlayer.length;
			for (var i=0;i<nbPlayers;i++) {
				var iKart = aKarts[i];
				var iMaxAngle = maxAngle*Math.max(0.2,Math.min(Math.abs(iKart.speed)/5, 1));
				if (!iKart.loose && !iKart.protect && !iKart.cpu) {
					var dDist2 = (iKart.x-oKart.x)*(iKart.x-oKart.x) + (iKart.y-oKart.y)*(iKart.y-oKart.y);
					if ((dDist2 >= minDist2) && (dDist2 < maxDist2)) {
						var iAngle = Math.atan2(iKart.x-oKart.x, iKart.y-oKart.y)*180/Math.PI;
						if (reverse)
							iAngle += 180;
						var dAngle = Math.abs(nearestAngle(iAngle-oKart.rotation, 0,360));
						if ((dAngle >= minAngle) && (dAngle < iMaxAngle))
							return true;
					}
				}
			}
			return false;
		}
		if (!isOnline || oKart.controller == identifiant) {
			if (oKart.using.length) {
				switch(oKart.using[0].type) {
				case "carapace-rouge":
					if ((course == "BB") && (oKart.using.length < 2)) {
						if (isPlayerTargetable(15,100, 0,30))
							arme(aKarts.indexOf(oKart));
					}
					else
						useRandomly = true;
					break;
				case "carapace":
					if ((course == "BB") && (oKart.using.length < 2)) {
						if (isPlayerTargetable(0,20, 0,30) || isPlayerTargetable(0,150, 0,15))
							arme(aKarts.indexOf(oKart));
						if (isPlayerTargetable(0,20, 0,30, true) || isPlayerTargetable(0,80, 0,15, true))
							arme(aKarts.indexOf(oKart), true);
					}
					else
						useRandomly = true;
					break;
				default:
					useRandomly = true;
				}
			}
			else {
				var shouldWait = false, isCutting = false;
				if (oKart.aishortcuts) {
					var shouldWaitItemCache;
					if (hasShortcutItem(oKart)) {
						if (oKart.aishortcut != null) {
							isCutting = true;
							if (!oKart.champi && (((speedToAim >= 8) || (speedToAim-oKart.speed >= 5)) && (angleToAim <= 10)))
								arme(aKarts.indexOf(oKart));
						}
						else {
							shouldWaitItemCache = oKart.shouldWaitItemCache;
							if (!(shouldWaitItemCache && shouldWaitItemCache.isValid())) {
								if (distToNextShortcut(oKart) < 1000)
									shouldWaitItemCache = { value: true, isValid: function() { return true }};
								else {
									var currentAiPt = oKart.aipoint;
									shouldWaitItemCache = { value: false, isValid: function() { return (oKart.aipoint === currentAiPt); }};
								}
							}
							shouldWait = shouldWaitItemCache.value;
						}
					}
					oKart.shouldWaitItemCache = shouldWaitItemCache;
				}
				if (!shouldWait && !isCutting) {
					switch (oKart.arme) {
					case "megachampi":
					case "etoile":
						if ((speedToAim >= 11) && (distToAim >= 100) && (angleToAim <= 10))
							arme(aKarts.indexOf(oKart));
						break;
					case "champi":
					case "champiX2":
					case "champiX3":
						if (!oKart.champi && (speedToAim >= 11) && (distToAim >= 100) && (angleToAim <= 10))
							arme(aKarts.indexOf(oKart));
						break;
					case "champior":
						if (oKart.champior) {
							if (((speedToAim >= 8) || (speedToAim-oKart.speed >= 5)) && (angleToAim <= 10))
								arme(aKarts.indexOf(oKart));
						}
						else {
							if ((speedToAim >= 11) && (distToAim >= 100) && (angleToAim <= 10))
								arme(aKarts.indexOf(oKart));
						}
						break;
					default:
						useRandomly = true;
					}
				}
			}
		}
		if (useRandomly) {
			if (Math.random() > 0.98) {
				var behind = true;
				if (oKart.using.length) {
					switch(oKart.using[0].type) {
					case "banane":
					case "fauxobjet":
					case "poison":
						behind = false;
						break;
					}
				}
				var reverse = (((behind?oKart.place<oPlayers[0].place:oKart.place>oPlayers[0].place)||(course=="BB")) && (Math.random() > 0.5));
				var backwards = reverse && behind, forwards = reverse && !behind;
				arme(aKarts.indexOf(oKart), backwards, forwards);
			}
		}
	}
	if (oMap.jumpable && ((oKart.difficulty != null ? oKart.difficulty : iDificulty) > 4)) {
		if (oKart.z && !oKart.jumped && !oKart.billball && !oKart.figstate && !oKart.figuring && !oKart.tourne && (oKart.heightinc > 0)) {
			if (speedToAim >= 8) {
				if (!oMap.jumpexc || oMap.jumpexc.indexOf(oKart.aipoint) == -1)
					oKart.figstate = 21;
			}
		}
	}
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
// The Bullet Bill group follows the CPU routes and can overlap the shell group.
// Older tracks have no shell count and use the CPU routes for both shells.
function getShellRouteStart(lMap) {
	return lMap.aipoints.length - (lMap.airoutesmeta?.shell || 0);
}
function getBillRouteEnd(lMap) {
	var meta = lMap.airoutesmeta;
	return meta?.bill == null ? getShellRouteStart(lMap) : meta.cpu + meta.bill;
}
function getBillRoutes(lMap) {
	var end = getBillRouteEnd(lMap);
	var start = lMap.airoutesmeta.cpu < end ? lMap.airoutesmeta.cpu : 0;
	return lMap.aipoints.slice(start, end);
}
function isUsableShellPath(points) {
	return points.some(function(pt) {
		return pt[0] !== points[0][0] || pt[1] !== points[0][1];
	});
}
// A legacy shell count without shellTypes applies to both colors.
// Keep absolute indices for item sync, even when the colors are interleaved.
function getShellRouteIndices(lMap, color) {
	var start = getShellRouteStart(lMap);
	var types = lMap.airoutesmeta.shellTypes;
	var indices = [];
	for (var i=start;i<lMap.aipoints.length;i++) {
		var type = types?.[i - start];
		if ((!type || type === "both" || type === color) && isUsableShellPath(lMap.aipoints[i]))
			indices.push(i);
	}
	if (!indices.length) {
		for (var i=0;i<lMap.airoutesmeta.cpu;i++) {
			if (!lMap.airoutesmeta.shell || isUsableShellPath(lMap.aipoints[i]))
				indices.push(i);
		}
	}
	return indices;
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
