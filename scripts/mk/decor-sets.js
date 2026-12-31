function initDecorSets() {
	foreachLMap(function(lMap,pMap) {
		if (!pMap.decor) {
			if (!lMap.assets) lMap.assets = [];
			return;
		}
		for (var type in lMap.decor) {
			if (!decorBehaviors[type])
				decorBehaviors[type] = {type:type,ctx:{}};
		}
		for (var type in decorBehaviors)
			decorBehaviors[type].ctx.lMap = lMap;
		for (var type in lMap.decor) {
			var decorBehavior = decorBehaviors[type];
			var decorExtra = getDecorExtra(decorBehavior);
			var customDecor = decorExtra.custom;
			if (customDecor) {
				if (decorBehaviors[customDecor.type]) {
					Object.assign(decorBehavior, decorBehaviors[customDecor.type]);
					decorBehavior.type = type;
					decorBehavior.ctx = Object.assign({}, decorBehavior.ctx);
				}
				(function(decorBehavior) {
					getCustomDecorData(customDecor, function(res) {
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
						if (decorBehavior.initcustom) {
							decorBehavior.ctx.extra = res.extra;
							setTimeout(function() {
								decorBehavior.initcustom(lMap);
							});
						}
					});
				})(decorBehavior);
			}
			if (decorBehavior.preinit)
				decorBehavior.preinit(lMap.decor[type],decorBehavior);
		}
		var decorIncs = {};
		for (var type in lMap.decor) {
			var decorBehavior = decorBehaviors[type];
			var decorExtra = getDecorExtra(decorBehavior);
			var customDecor = decorExtra.custom;
			var actualType = customDecor ? customDecor.type:type;

			var inc = 0;
			if (decorIncs[actualType])
				inc = decorIncs[actualType];
			else
				decorIncs[actualType] = 0;

			var decorsData = lMap.decor[type];
			for (var i=0;i<decorsData.length;i++) {
				var decorData = decorsData[i];
				decorData[2] = new Sprite(type);
				for (var j=0;j<strPlayer.length;j++)
					decorData[2][j].cullOffscreen = true;
				if (decorBehavior.init)
					decorBehavior.init(decorData,i,i+inc);
				if (gameSettings.ld && decorBehavior.hidable)
					decorData[2][0].unshow();
				else {
					if (customDecor) {
						(function(decorData,decorBehavior) {
							for (var j=0;j<oPlayers.length;j++)
								decorData[2][j].img.src = "images/map_icons/empty.png";
							getCustomDecorData(customDecor, function(res) {
								updateCustomDecorSprites(decorData, res, decorBehavior.size_ratio);
							});
						})(decorData,decorBehavior);
					}
				}
			}
			decorIncs[actualType] += decorsData.length;
		}
		lMap.assets = [];
		foreachDMap(lMap,pMap,function(nMap) {
			nMap.assets = lMap.assets;
		});
		for (var i=0;i<assetKeys.length;i++) {
			let key = assetKeys[i];
			if (pMap[key]) {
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
				function setupAsset(key,asset) {
					var canvas = document.createElement("canvas");
					canvas.width = canvas.height = Math.hypot(asset[1][2],asset[1][3]);
					var img = new Image();
					var assetKey = asset[0];
					var customData = getDecorCustomData(assetKey, lMap);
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
					lMap.assets.push(asset0);
				}
				for (var j=0;j<lMap[key].length;j++)
					setupAsset(key,lMap[key][j]);
			}
			else {
				delete lMap[key];
				foreachDMap(lMap,pMap,function(nMap,qMap) {
					delete nMap[key];
					if (qMap) delete qMap[key];
				});
			}
		}
	});
}
