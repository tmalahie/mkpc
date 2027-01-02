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
function getCustomDecorData(customData,callback) {
	var id = customData.id, type = customData.type;
	var retreivingData = false;
	if (customDecorData[id]) {
		if (customDecorData[id].data !== undefined) {
			callback(customDecorData[id].data);
			return;
		}
		retreivingData = true;
	}
	else {
		customDecorData[id] = {
			callbacks: []
		};
	}
	customDecorData[id].callbacks.push(callback);
	if (retreivingData) return;
	xhr("getDecorData.php?id="+id+"&full", null, function(res) {
		var data;
		try {
			data = JSON.parse(res);
		}
		catch (e) {
			data = {
				"id":id,
				"hd":"images/sprites/sprite_"+type+".png",
				"map":"images/map_icons/"+type+".png",
				"size":{"hd":{"w":32,"h":32}},
				"original_size":{"hd":{"w":32,"h":32}}
			};
			if (type.startsWith("assets/"))
				data.hd = data.map;
		};
		customDecorData[id].data = data;
		var customDecorCallbacks = customDecorData[id].callbacks;
		for (var i=0;i<customDecorCallbacks.length;i++)
			customDecorData[id].callbacks[i](data);
		customDecorCallbacks.length = 0;
		return true;
	});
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
function applyCustomDecorOptions(decorBehavior, options) {
	if (options.hitbox === 0)
		decorBehavior.transparent = true;
	else if (options.hitbox === 1)
		delete decorBehavior.transparent;

	if (options.hitboxW != null) {
		decorBehavior.hitboxW = options.hitboxW;
		decorBehavior.hitbox = decorBehavior.hitboxW/2;
	}
	if (options.hitboxL != null)
		decorBehavior.hitboxL = options.hitboxL;

	if (options.spin === 1 && !decorBehavior.spin)
		decorBehavior.spin = 20;
	else if (options.spin === 0)
		delete decorBehavior.spin;

	if (options.unbreaking === 1) {
		decorBehavior.unbreaking = true;
		delete decorBehavior.breaking;
	}
	else if (options.unbreaking === 0)
		delete decorBehavior.unbreaking;

	if (options.breaking === 1) {
		decorBehavior.breaking = true;
		delete decorBehavior.unbreaking;
	}
	else if (options.breaking === 0)
		delete decorBehavior.breaking;

	if (options.items) {
		decorBehavior.damagingItems = {};
		for (var i=0;i<options.items.length;i++)
			decorBehavior.damagingItems[options.items[i]] = true;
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
function moveDecor() {
	decorPos = [];
	var tau = 2*Math.PI;
	foreachLMap(function(lMap,pMap, lapId) {
		var lDecorPos = {};
		if (pMap.decor) {
			for (var type in lMap.decor) {
				if (decorBehaviors[type].dodgable) {
					lDecorPos[type] = [];
					var decor = lMap.decor[type];
					for (var i=0;i<decor.length;i++)
						lDecorPos[type].push({aX:decor[i][0],aY:decor[i][1],x:decor[i][0],y:decor[i][1],vX:0,vY:0});
				}
			}
			for (var type in decorBehaviors)
				decorBehaviors[type].ctx.lMap = lMap;
			var decorIncs = {};
			for (var type in lMap.decor) {
				var decor = lMap.decor[type];
				var decorBehavior = decorBehaviors[type];
				if (decorBehavior.move) {
					var actualType = getDecorActualType(decorBehavior);
					var inc = 0;
					if (decorIncs[actualType])
						inc = decorIncs[actualType];
					else
						decorIncs[actualType] = 0;

					for (var i=0;i<decor.length;i++)
						decorBehavior.move(decor[i],i,i+inc,decorBehavior.scope);

					decorIncs[actualType] += decor.length;
				}
			}
			for (var type in lDecorPos) {
				var decor = lMap.decor[type];
				for (var i=0;i<decor.length;i++) {
					lDecorPos[type][i].x = decor[i][0];
					lDecorPos[type][i].y = decor[i][1];
					lDecorPos[type][i].rotation = getDecorHitboxRotation(decorBehaviors[type], decor[i]);
					lDecorPos[type][i].vX = lDecorPos[type][i].x - lDecorPos[type][i].aX;
					lDecorPos[type][i].vY = lDecorPos[type][i].y - lDecorPos[type][i].aY;
				}
			}
		}
		decorPos[lapId] = lDecorPos;
		if (pMap.pointers) {
			for (var i=0;i<lMap.pointers.length;i++) {
				var pointer = lMap.pointers[i];
				pointer[2][2] += pointer[2][3];
				pointer[2][2] %= tau;
				pointer[0].redraw(pointer);
			}
		}
		if (pMap.flippers) {
			for (var i=0;i<lMap.flippers.length;i++) {
				var flipper = lMap.flippers[i];
				var state = flipper[3][0];
				switch (state) {
				case 0:
					if (--flipper[3][1] <= 0) {
						flipper[3][0] = 1;
						flipper[3][1] = flipper[2][2];
						flipper[2][3] = flipper[2][4]*0.13;
					}
					break;
				case 1:
				case 2:
					var aim = (state==1) ? flipper[3][1]+flipper[2][4] : flipper[3][1];
					flipper[2][2] += flipper[2][3];
					if (flipper[2][2]*flipper[2][3] >= aim*flipper[2][3]) {
						flipper[2][2] = aim;
						if (state == 1) {
							flipper[3][0] = 2;
							flipper[2][3] = -flipper[2][3];
						}
						else {
							flipper[3][0] = 0;
							flipper[2][3] = 0;
							flipper[3][1] = 1 + Math.floor(Math.random()*50);
						}
					}
					break;
				}
				if (state)
					flipper[0].redraw(flipper);
			}
		}
		if (pMap.bumpers) {
			for (var i=0;i<lMap.bumpers.length;i++) {
				var bumper = lMap.bumpers[i];
				if (bumper[2][5]) {
					if (!bumper[3]) {
						var distanceToCenter = Math.hypot(bumper[1][0]-bumper[2][3],bumper[1][1]-bumper[2][4]);
						var angleToCenter = Math.atan2(bumper[1][1]-bumper[2][4],bumper[1][0]-bumper[2][3]);
						bumper[3] = [distanceToCenter,angleToCenter];
					}
					bumper[3][1] += bumper[2][5];
					bumper[3][1] %= tau;
					bumper[1][0] = bumper[2][3] + bumper[3][0]*Math.cos(bumper[3][1]);
					bumper[1][1] = bumper[2][4] + bumper[3][0]*Math.sin(bumper[3][1]);
					bumper[0].redraw(bumper);
				}
			}
		}
		if (pMap.sea) {
			var oSea = lMap.sea;
			var lastProgress = oSea.progress;
			var tLow = 120, tHigh = tLow, tTransition = 30, tTransition2 = tTransition, tTotal = tLow+tHigh+tTransition+tTransition2;
			var ti = (timer+tLow/2)%tTotal;
			if (ti < tLow)
				oSea.progress = 1;
			else if (ti < (tLow+tTransition))
				oSea.progress = 0.5-Math.sin(Math.PI*((ti-tLow)/tTransition-0.5))*0.5;
			else if (ti < (tLow+tHigh+tTransition))
				oSea.progress = 0;
			else
				oSea.progress = 0.5+Math.sin(Math.PI*((ti-tLow-tHigh-tTransition)/tTransition2-0.5))*0.5;
			if (oSea.progress !== lastProgress) {
				lMap.horspistes.eau.polygon = oSea.offroad0.slice();
				if (oSea.progress) {
					var waterL = oSea.progress*0.99;
					for (var i=0;i<oSea.waves.length;i++)
						lMap.horspistes.eau.polygon.push(oSea.polygon(i, 0,waterL));
				}
			}
		}
	}, {
		subOverrides: false
	});
	if (oMap.coins) {
		for (var i=0;i<oMap.coins.length;i++) {
			var oCoin = oMap.coins[i];
			oCoin.theta += 0.25;
			if (oCoin.theta >= tau)
				oCoin.theta -= tau;
		}
	}
}
function isBreakingItem(decorBehavior) {
	if (!decorBehavior.damagingItems) return true;
	if (decorBehavior.damagingItems.megachampi && collisionPlayer.megachampi) return true;
	if (decorBehavior.damagingItems.billball && collisionPlayer.billball) return true;
	if (decorBehavior.damagingItems.etoile && collisionPlayer.etoile) return true;
	if (decorBehavior.damagingItems.champi && collisionPlayer.champi && collisionPlayer.champiType === CHAMPI_TYPE_ITEM) return true;
}
// A decor collides as a square of ±hitbox around its centre. A custom decor can set a length (hitboxL)
// to get a hitboxW×hitboxL rectangle instead, its length along the heading of a decor that turns.
function getDecorHitboxHalfWidth(decorBehavior) {
	return decorBehavior.hitbox||DEFAULT_DECOR_HITBOX;
}
function getDecorHitboxHalfLength(decorBehavior) {
	return decorBehavior.hitboxL ? decorBehavior.hitboxL/2 : getDecorHitboxHalfWidth(decorBehavior);
}
function getDecorHitboxRotation(decorBehavior, decorData) {
	return (decorBehavior.hitboxL && decorBehavior.heading) ? decorBehavior.heading(decorData) : 0;
}
function pointInDecorHitbox(decorBehavior, decorData, x,y) {
	var hw = getDecorHitboxHalfWidth(decorBehavior), hl = getDecorHitboxHalfLength(decorBehavior);
	var rotation = getDecorHitboxRotation(decorBehavior, decorData);
	if (!rotation)
		return (x > decorData[0]-hw && x < decorData[0]+hw && y > decorData[1]-hl && y < decorData[1]+hl);
	var theta = rotation*Math.PI/180;
	var uX = Math.sin(theta), uY = Math.cos(theta);
	var dX = x-decorData[0], dY = y-decorData[1];
	return (Math.abs(dX*uY - dY*uX) < hw) && (Math.abs(dX*uX + dY*uY) < hl);
}
function getDecorHitboxLines(decorBehavior, x,y, rotation, margin) {
	var hw = getDecorHitboxHalfWidth(decorBehavior)*margin, hl = getDecorHitboxHalfLength(decorBehavior)*margin;
	var uX = 0, uY = 1;
	if (rotation) {
		var theta = rotation*Math.PI/180;
		uX = Math.sin(theta);
		uY = Math.cos(theta);
	}
	var aX = uY, aY = -uX;
	return [
		getDecorHitboxLine(x,y, hw,hl, aX,aY, uX,uY, -1,-1, 1,-1),
		getDecorHitboxLine(x,y, hw,hl, aX,aY, uX,uY, -1,-1, -1,1),
		getDecorHitboxLine(x,y, hw,hl, aX,aY, uX,uY, -1,1, 1,1),
		getDecorHitboxLine(x,y, hw,hl, aX,aY, uX,uY, 1,-1, 1,1)
	];
}
function getDecorHitboxLine(x,y, hw,hl, aX,aY, uX,uY, s1,t1, s2,t2) {
	return {
		x1: x + s1*hw*aX + t1*hl*uX,
		y1: y + s1*hw*aY + t1*hl*uY,
		x2: x + s2*hw*aX + t2*hl*uX,
		y2: y + s2*hw*aY + t2*hl*uY,
		dx: (s2-s1)*hw*aX + (t2-t1)*hl*uX,
		dy: (s2-s1)*hw*aY + (t2-t1)*hl*uY
	};
}
function handleDecorHit(i,type, lMap) {
	collisionDecorHit = true;
	lMap.decor[type][i][2][0].suppr();
	lMap.decor[type].splice(i,1);

	//if (clLocalVars.decorsHit && (collisionPlayer == oPlayers[0]))
	//	clLocalVars.decorsHit[type] = true;
	if (clLocalVars.nbDecorHits && (clLocalVars.nbDecorHits[type] != undefined)) {
		clLocalVars.nbDecorHits[type]++;
		updateChallengeHud("decors."+type, clLocalVars.nbDecorHits[type]);
		challengeCheck("each_decor_hit");
	}
}

function handleDecorExplosions(fSprite, callback) {
	foreachLMap(function(lMap,pMap) {
		if (!pMap.decor) return;
		for (var type in lMap.decor) {
			var decorBehavior = decorBehaviors[type];

			if (decorBehavior.unbreaking)
				continue;

			if (decorBehavior.damagingItems && decorBehavior.damagingItems[fSprite.type]) {
				for (var i=0;i<lMap.decor[type].length;i++) {
					var oBox = lMap.decor[type][i];
					if (callback(oBox[0],oBox[1], fSprite))
						handleDecorHit(i,type, lMap);
				}
			}
		}
	}, {
		subOverrides: false
	});
}

function dropBoxDecorLoot(obj, pos, distrib) {
	// default drop distribution
	if (!distrib)
		distrib = course == "CM" ? {"champi": 1} : {"champi": 0.5, "banane": 0.5};

	// get total probability
	let total = 0;
	for (const item in distrib)
		total += distrib[item];

	// pick random item in distrib
	const rng = Math.random() * total;
	let sum = 0;
	let item;
	
	for (const itemType in distrib) {
		sum += distrib[itemType];
		if (rng < sum) {
			// if obj is not a player, find it
			if (!obj.personnage) {
				obj = aKarts.find(oKart => oKart.id === obj.owner);
			}

			item = {
				type: itemType,
				owner: obj.id,
				team: obj.team,
				x: pos.x,
				y: pos.y,
				z: 0
			};

			if (itemType === "bobomb")
				item.cooldown = 30;

			dropNewItem(obj, item);
			return;
		}
	}
}

function touche_asset(aPosX,aPosY,aPosZ, iX,iY) {
	var lMap = getCurrentLMap(collisionLap);
	var turningAssets = ["pointers", "flippers"];
	for (var i=0;i<turningAssets.length;i++) {
		var key = turningAssets[i];
		if (lMap[key]) {
			var tau = 2*Math.PI;
			for (var j=0;j<lMap[key].length;j++) {
				var asset = lMap[key][j];
				var cX = asset[1][0], cY = asset[1][1], cR = asset[1][2]*(1-asset[2][0]);
				var r2 = (aPosX-cX)*(aPosX-cX) + (aPosY-cY)*(aPosY-cY);
				if (r2 < (cR*cR)) {
					var theta0 = asset[2][2], theta1 = Math.atan2(aPosY-cY,aPosX-cX);
					var omega = asset[2][3];
					if (((iX-cX)*(iX-cX) + (iY-cY)*(iY-cY)) < (cR*cR)) {
						var theta2 = Math.atan2(iY-cY,iX-cX);
						theta2 -= tau*Math.round((theta2-theta1)/tau);
						omega -= (theta2-theta1);
					}
					var r = Math.sqrt(r2), cL = r/cR, cH = asset[1][3]*(asset[1][4]*(1-cL) + asset[1][5]*cL);
					var cA = cH/r;
					var collides;
					if (omega > 0) {
						theta1 -= tau*Math.floor((theta1-theta0)/tau);
						collides = (theta1 < theta0+omega+cA);
					}
					else {
						theta1 -= tau*Math.ceil((theta1-theta0)/tau);
						collides = (theta1 > theta0+omega-cA);
					}
					if (collides)
						return [key,asset];
				}
			}
		}
	}

	{
		var key = "bumpers";
		if (lMap[key]) {
			for (var i=0;i<lMap[key].length;i++) {
				var asset = lMap[key][i];
				var cX = asset[1][0], cY = asset[1][1], cR = asset[1][2]/2;
				if ((iX-cX)*(iX-cX) + (iY-cY)*(iY-cY) < (cR*cR)) {
					if (!asset[2][5]) {
						var aR = (aPosX-cX)*(aPosX-cX) + (aPosY-cY)*(aPosY-cY);
						var iR = (iX-cX)*(iX-cX) + (iY-cY)*(iY-cY);
						if (aR <= iR)
							continue;
					}
					return [key,asset];
				}
			}
		}
	}

	{
		var key = "oils";
		if (lMap[key]) {
			for (var i=0;i<lMap[key].length;i++) {
				var asset = lMap[key][i];
				var cX = asset[1][0], cY = asset[1][1], cW = Math.max(4,asset[1][2]/2), cH = Math.max(4,asset[1][3]/2);
				if ((Math.abs(iX-cX) < cW) && (Math.abs(iY-cY) < cH) && aPosZ == 0)
					return [key,asset];
			}
		}
	}


	{
		var key = "flowers";
		if (lMap[key]) {
			for (var i=0;i<lMap[key].length;i++) {
				var asset = lMap[key][i];
				var flower = asset[1];
				var x = flower[0], y = flower[1], w = Math.round(flower[2]/2), h = Math.round(flower[3]/2);
				var oRect = [x-w,y-w,2*w,2*h];
				if (pointInRectangle(iX,iY, oRect) && aPosZ == 0)
					return [key,asset];
			}
		}
	}
	return false;
}
