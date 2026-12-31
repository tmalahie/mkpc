function getDecorParams(self,i) {
	var params = self.set.params[self.type];
	return (params && params[i]) || {};
}
function getDecorExtraParams(type, params) {
	return (params && params.extra && params.extra[type]) || {};
}
// Those of the original type for a custom decor
function getDecorExtra(self) {
	return getDecorExtraParams(getDecorActualType(self), self.set.params);
}
function getDecorCustomData(type, params) {
	return getDecorExtraParams(type, params).custom;
}

function getDecorActualType(self) {
	return self.custom ? self.custom.type : self.type;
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

function initCustomDecorSprites(self) {
	if (!self.linkedSprite) return;
	var linkedType = self.linkedSprite.type;
	var extra = self.extra;
	if (!extra || !extra[linkedType]) return;
	var linkedData = extra[linkedType];
	var sizeRatio = {
		w: linkedData.size.hd.w/linkedData.original_size.hd.w,
		h: linkedData.size.hd.h/linkedData.original_size.hd.h
	};
	var tObjWidth = oObjWidth*sizeRatio.w;
	var tObjWidth2 = oObjWidth2*sizeRatio.w;
	self.linkedSprite.items.forEach(function(oDecor) {
		updateCustomDecorSprites(oDecor, linkedData, sizeRatio);
	});
	function syncMapIcons() {
		if (self.set !== oPlanDecorSet) return;
		self.linkedSprite.items.forEach(function(oDecor) {
			var i = self.set.decor[linkedType].indexOf(oDecor);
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
		});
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
			var decorBehavior = getSetBehavior(lMap.decorSet, type);
			if (decorBehavior.initcustom)
				decorBehavior.initcustom();
		}
	});
}
function moveDecor() {
	decorPos = [];
	var tau = 2*Math.PI;
	decorSets.forEach(function(set) {
		moveDecorItems(set);
		moveDecorAssets(set.assets);
	});
	foreachLMap(function(lMap,pMap, lapId) {
		decorPos[lapId] = pMap.decorSet ? pMap.decorSet.positions : {};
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
function moveDecorItems(set) {
	var positions = {};
	set.positions = positions;
	for (var type in set.decor) {
		if (getSetBehavior(set, type).dodgable) {
			positions[type] = set.decor[type].map(function(decorData) {
				return {aX:decorData[0],aY:decorData[1],x:decorData[0],y:decorData[1],vX:0,vY:0};
			});
		}
	}
	foreachDecorType(set, function(decorBehavior, decorsData, nbPrev) {
		if (!decorBehavior.move) return;
		for (var i=0;i<decorsData.length;i++)
			decorBehavior.move(decorsData[i],i,i+nbPrev,decorBehavior.scope);
	});
	for (var type in positions) {
		var decorsData = set.decor[type];
		for (var i=0;i<decorsData.length;i++) {
			var position = positions[type][i];
			position.x = decorsData[i][0];
			position.y = decorsData[i][1];
			position.vX = position.x - position.aX;
			position.vY = position.y - position.aY;
		}
	}
}
function moveDecorAssets(assets) {
	var tau = 2*Math.PI;
	if (assets.pointers) {
		for (var i=0;i<assets.pointers.length;i++) {
			var pointer = assets.pointers[i];
			pointer[2][2] += pointer[2][3];
			pointer[2][2] %= tau;
			pointer[0].redraw(pointer);
		}
	}
	if (assets.flippers) {
		for (var i=0;i<assets.flippers.length;i++) {
			var flipper = assets.flippers[i];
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
	if (assets.bumpers) {
		for (var i=0;i<assets.bumpers.length;i++) {
			var bumper = assets.bumpers[i];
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
}
function isBreakingItem(decorBehavior) {
	if (!decorBehavior.damagingItems) return true;
	if (decorBehavior.damagingItems.megachampi && collisionPlayer.megachampi) return true;
	if (decorBehavior.damagingItems.billball && collisionPlayer.billball) return true;
	if (decorBehavior.damagingItems.etoile && collisionPlayer.etoile) return true;
	if (decorBehavior.damagingItems.champi && collisionPlayer.champi && collisionPlayer.champiType === CHAMPI_TYPE_ITEM) return true;
}
function handleDecorHit(type, decorData) {
	collisionDecorHit = true;
	removeDecorItem(type, decorData);

	//if (clLocalVars.decorsHit && (collisionPlayer == oPlayers[0]))
	//	clLocalVars.decorsHit[type] = true;
	if (clLocalVars.nbDecorHits && (clLocalVars.nbDecorHits[type] != undefined)) {
		clLocalVars.nbDecorHits[type]++;
		updateChallengeHud("decors."+type, clLocalVars.nbDecorHits[type]);
		challengeCheck("each_decor_hit");
	}
}

function handleDecorExplosions(fSprite, callback) {
	decorSets.forEach(function(set) {
		for (var type in set.decor) {
			var decorBehavior = decorBehaviors[type];

			if (decorBehavior.unbreaking)
				continue;

			if (decorBehavior.damagingItems && decorBehavior.damagingItems[fSprite.type]) {
				for (var i=0;i<set.decor[type].length;i++) {
					var oBox = set.decor[type][i];
					if (callback(oBox[0],oBox[1], fSprite))
						handleDecorHit(type, oBox);
				}
			}
		}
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
