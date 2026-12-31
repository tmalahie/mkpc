// The decor of a track is held by sets: one for the base track, and one for each override that has
// its own decor. A set owns its items and all they need to run, so each item moves, breaks and
// counts once, however many maps show it. Its items run from the start of the race, even before the
// override is active: online, every player computes them from the timer and their place in the list.
// - decor: the items by type, in the same lists as the maps where this set is active
// - params: their decorparams
// - behaviors: decorBehaviors[type], with what the items of this type share in this set only
// - assets: the oils, flippers... by key, and canvases: what they draw on the track
// - positions: where the items that CPUs avoid are, and their speed
// - lMap, lapId: the map of the set. Its items follow the routes and bounce on the walls of this one
var decorSets = [];

// Before the maps are built, so that each one inherits its set along with its decor
function linkDecorSet(trackData) {
	if (trackData.decor)
		trackData.decorSet = {decor:trackData.decor,behaviors:{},assets:{},canvases:[]};
}
function createDecorSets() {
	decorSets = [];
	foreachLMap(function(lMap,pMap, lapId) {
		var set = pMap.decorSet;
		if (!set || decorSets.includes(set)) return;
		set.lMap = lMap;
		set.lapId = lapId;
		set.params = lMap.decorparams || {};
		assetKeys.forEach(function(key) {
			if (pMap[key])
				set.assets[key] = pMap[key];
		});
		decorSets.push(set);
	}, {
		subOverrides: false
	});
}
// Once the challenge rules have changed the decor
function initDecorSets() {
	decorSets.forEach(initDecorSet);
	foreachLMap(showDecorAssets);
}
function showDecorAssets(lMap) {
	var set = lMap.decorSet;
	if (!set) {
		lMap.assets = [];
		return;
	}
	lMap.assets = set.canvases;
	assetKeys.forEach(function(key) {
		if (set.assets[key])
			lMap[key] = set.assets[key];
		else
			delete lMap[key];
	});
}

function getSetBehavior(set, type) {
	if (!set.behaviors[type]) {
		set.behaviors[type] = Object.create(decorBehaviors[type]);
		set.behaviors[type].set = set;
	}
	return set.behaviors[type];
}
// nbPrev: number of items of the same kind in the previous types (a decor and its custom versions)
function foreachDecorType(set, callback) {
	var nbItems = {};
	for (var type in set.decor) {
		var decorBehavior = getSetBehavior(set, type);
		var actualType = getDecorActualType(decorBehavior);
		var nbPrev = nbItems[actualType] || 0;
		callback(decorBehavior, set.decor[type], nbPrev);
		nbItems[actualType] = nbPrev + set.decor[type].length;
	}
}
function countDecorItems(type) {
	return decorSets.reduce(function(res, set) {
		return res + (set.decor[type] ? set.decor[type].length : 0);
	}, 0);
}
function removeDecorItem(type, decorData) {
	decorData[2][0].suppr();
	lMaps.forEach(function(lMap) {
		var decorsData = lMap.decor && lMap.decor[type];
		var i = decorsData ? decorsData.indexOf(decorData) : -1;
		if (i !== -1)
			decorsData.splice(i,1);
	});
}

function initDecorSet(set) {
	for (var type in set.decor) {
		if (!decorBehaviors[type])
			decorBehaviors[type] = {type:type};
	}
	for (var type in set.decor) {
		var decorBehavior = getSetBehavior(set, type);
		var customDecor = getDecorCustomData(type, set.params);
		if (customDecor)
			initCustomDecorType(decorBehavior, customDecor);
		if (decorBehavior.preinit)
			decorBehavior.preinit(set.decor[type],decorBehavior);
	}
	foreachDecorType(set, function(decorBehavior, decorsData, nbPrev) {
		for (var i=0;i<decorsData.length;i++)
			initDecorItem(decorBehavior, decorsData[i],i,i+nbPrev);
	});
	assetKeys.forEach(function(key) {
		(set.assets[key] || []).forEach(function(asset) {
			initDecorAsset(set, key,asset);
		});
	});
}
function initCustomDecorType(setBehavior, customDecor) {
	var type = setBehavior.type;
	var decorBehavior = decorBehaviors[type];
	Object.assign(decorBehavior, decorBehaviors[customDecor.type], {type:type,custom:customDecor});
	getCustomDecorData(customDecor, function(res) {
		applyCustomDecorOptions(decorBehavior, res);
		if (decorBehavior.initcustom) {
			setBehavior.extra = res.extra;
			setTimeout(function() {
				setBehavior.initcustom();
			});
		}
	});
}
function applyCustomDecorOptions(decorBehavior, res) {
	if (!decorBehavior.size_ratio) {
		var sizeRatio = {
			w: res.size.hd.w/res.original_size.hd.w,
			h: res.size.hd.h/res.original_size.hd.h
		}
		decorBehavior.size_ratio = sizeRatio;
		if (sizeRatio.w !== 1) {
			var hitboxSize = decorBehavior.hitbox||DEFAULT_DECOR_HITBOX;
			var hitboxConst = 1;
			if (decorBehavior.hitboxW == null)
				decorBehavior.hitbox = hitboxConst + (hitboxSize-hitboxConst)*sizeRatio.w;
		}
		if (sizeRatio.h !== 1) {
			var hitboxHeight = decorBehavior.hitboxH||DEFAULT_DECOR_HITBOX_H;
			var hitboxConst = 0.8;
			decorBehavior.hitboxH = hitboxConst + (hitboxHeight-hitboxConst)*sizeRatio.h;
		}
	}
	if (res.options) {
		if (res.options.hitbox === 0)
			decorBehavior.transparent = true;
		else if (res.options.hitbox === 1)
			delete decorBehavior.transparent;
		
		if (res.options.hitboxW != null) {
			decorBehavior.hitboxW = res.options.hitboxW;
			decorBehavior.hitbox = decorBehavior.hitboxW/2;
		}

		if (res.options.spin === 1 && !decorBehavior.spin)
			decorBehavior.spin = 20;
		else if (res.options.spin === 0)
			delete decorBehavior.spin;

		if (res.options.unbreaking === 1) {
			decorBehavior.unbreaking = true;
			delete decorBehavior.breaking;
		}
		else if (res.options.unbreaking === 0)
			delete decorBehavior.unbreaking;

		if (res.options.breaking === 1) {
			decorBehavior.breaking = true;
			delete decorBehavior.unbreaking;
		}
		else if (res.options.breaking === 0)
			delete decorBehavior.breaking;

		if (res.options.items) {
			decorBehavior.damagingItems = {};
			for (var i=0;i<res.options.items.length;i++)
				decorBehavior.damagingItems[res.options.items[i]] = true;
		}
	}
}
function initDecorItem(decorBehavior, decorData,i,iG) {
	decorData[2] = new Sprite(decorBehavior.type);
	for (var j=0;j<strPlayer.length;j++)
		decorData[2][j].cullOffscreen = true;
	if (decorBehavior.init)
		decorBehavior.init(decorData,i,iG);
	if (gameSettings.ld && decorBehavior.hidable)
		decorData[2][0].unshow();
	else if (decorBehavior.custom) {
		for (var j=0;j<oPlayers.length;j++)
			decorData[2][j].img.src = "images/map_icons/empty.png";
		getCustomDecorData(decorBehavior.custom, function(res) {
			updateCustomDecorSprites(decorData, res, decorBehavior.size_ratio);
		});
	}
}
function initDecorAsset(set, key,asset) {
	var canvas = document.createElement("canvas");
	canvas.width = canvas.height = Math.hypot(asset[1][2],asset[1][3]);
	var img = new Image();
	var assetKey = asset[0];
	var customData = getDecorCustomData(assetKey, set.params);
	var asset0 = {img:img,canvas:canvas,custom:customData,redraw:redrawAsset,x:asset[1][0],y:asset[1][1],w:asset[1][2],h:asset[1][3]};
	if (customData) {
		asset0.src = customData.type;
		img.src = "images/map_icons/empty.png";
		getCustomDecorData(customData, function(res) {
			loadImageWithCorsProxyFallback(img, res.hd);
			switch (key) {
			case "flippers":
			case "pointers":
				asset0.h = res.size.hd.h;
				break;
			case "oils":
				asset0.w = res.size.hd.w;
				asset0.h = res.size.hd.h;
				break;
			default:
				return;
			}
			asset[1][2] = asset0.w;
			asset[1][3] = asset0.h;
			canvas.width = canvas.height = Math.hypot(asset[1][2],asset[1][3]);
		});
	}
	else {
		asset0.src = "assets/"+assetKey;
		img.src = "images/map_icons/"+asset0.src+".png";
	}
	img.onload = function() {
		asset0.redraw(asset);
	};
	asset[0] = asset0;
	switch (key) {
	case "flippers":
		asset[3] = [0,16+Math.floor(Math.random()*16)];
	}
	set.canvases.push(asset0);
}
function redrawAsset(asset) {
	var ctx = this.canvas.getContext("2d");
	if (ctx.resetTransform)
		ctx.resetTransform();
	else
		ctx.setTransform(1, 0, 0, 1, 0, 0);
	ctx.clearRect(0,0, this.canvas.width,this.canvas.height);
	var iW = asset[1][2], iH = asset[1][3];
	var cW = Math.hypot(iW,iH);
	var theta = asset[2][2];
	ctx.translate(cW/2,cW/2);
	ctx.rotate(theta);
	ctx.translate(-cW/2,-cW/2);
	try {
		ctx.drawImage(this.img, (cW-iW)/2,(cW-iH)/2, iW,iH);
	}
	catch (e) {
	}
	var cosTheta = Math.cos(theta), sinTheta = Math.sin(theta);
	var u = 0.5-asset[2][0], v = 0.5-asset[2][1];
	this.x = asset[1][0]-cW/2+u*iW*cosTheta-v*iH*sinTheta;
	this.y = asset[1][1]-cW/2+v*iH*cosTheta+u*iW*sinTheta;
}
