function byteType(key) {
	return {key:key,type:"byte"};
}
function shortType(key) {
	return {key:key,type:"short"};
}
function floatType(key) {
	return {key:key,type:"float"};
}
function intType(key) {
	return {key:key,type:"int"};
}
function lapIdType(key) {
	return {
		key: key,
		type: "custom",
		encode: function(value) {
			if (value < 0)
				return "F";
			var lMap = getCurrentLMap(value);
			if (lMap.conditionOverrideIds) {
				var parentLapId = lMap.parentOverrideId;
				if (parentLapId === undefined) parentLapId = value;
				return parentLapId + "A" + lMap.conditionOverrideIds.join("B") + "F";
			}
			return value + "F";
		},
		decode: function(value) {
			var endPos = value.indexOf("F");
			var curSize = endPos+1;
			if (!endPos) {
				return {
					data: -1,
					curSize: curSize
				}
			}
			var lapParts = value.substring(0,endPos).split("A");
			var lapId = +lapParts[0];
			if (lapParts.length === 1) {
				return {
					data: lapId,
					curSize: curSize
				}
			}
			else {
				var lMap = getCurrentLMap(lapId);
				var conditionOverrides = lapParts[1].split("B").map(function(x) { return +x });
				lapId = getSubOverride(lMap, conditionOverrides);
				return {
					data: lapId,
					curSize: curSize
				}
			}
		}
	};
}
var maxItemHitboxZ = 5;
var itemBehaviors = {
	"banane": {
		size: 0.67,
		sync: [byteType("team"),floatType("x"),floatType("y"),floatType("z"),floatType("theta"),byteType("countdown")],
		fadedelay: 100,
		frminv: true,
		move: function(fSprite) {
			if (fSprite.countdown)
				handleSpriteLaunch(fSprite, 12,0.2);
		}
	},
	"fauxobjet": {
		size: 1,
		sync: [byteType("team"),floatType("x"),floatType("y"),floatType("z"),floatType("theta"),byteType("countdown")],
		fadedelay: 100,
		frminv: true,
		move: function(fSprite) {
			if (fSprite.countdown)
				handleSpriteLaunch(fSprite, 12,0.2);
		}
	},
	"poison": {
		size: 0.54,
		sync: [byteType("team"),floatType("x"),floatType("y"),floatType("z"),floatType("theta"),byteType("countdown")],
		fadedelay: 100,
		frminv: true,
		move: function(fSprite) {
			if (fSprite.countdown)
				handleSpriteLaunch(fSprite, 12,0.2);
		}
	},
	"champi": {
		size: 0.54,
		sync: [floatType("x"),floatType("y"),floatType("z")],
		fadedelay: 100
	},
	"etoile": {
		size: 0.54,
		sync: [floatType("x"),floatType("y"),floatType("z")],
		fadedelay: 100
	},
	"eclair": {
		size: 1,
		sync: [intType("owner")],
		fadedelay: 0,
		sprite: false,
		onlineResync: false,
		move: function(fSprite) {
			if (fSprite.countdown === undefined) {
				fSprite.countdown = 20;
				var oKart = aKarts.find(function(oKart) {
					return oKart.id == fSprite.owner;
				});
				if (oKart) {
					if (iSfx && !finishing && !oPlayers[0].cpu)
						playSoundEffect("musics/events/lightning.mp3");
					$mkScreen.style.opacity = 0.7;
					for (var i=0;i<aKarts.length;i++) {
						var kart = aKarts[i];
						if (!friendlyFire(kart,oKart)) {
							if (!kart.protect) {
								if (!isOnline || !i || kart.controller == identifiant)
									kart.size = 0.6;
								kart.mini = Math.round(Math.max(kart.mini, 110-(kart.place-1)*35/(aKarts.length-1)));
								loseUsingItems(kart);
								kart.champi = 0;
								delete kart.champiType;
								kart.spin(20);
								stopDrifting(i);
								dropCurrentItem(kart);
								handleItemHit(kart, "eclair");
							}
							else {
								if (kart.megachampi && !kart.etoile) {
									if (kart.megachampi > 8)
										playIfShould(kart, "musics/events/megamushroom_end.mp3");

									kart.megachampi = Math.min(kart.megachampi, 8);
									kart.size = Math.pow(1.05, kart.megachampi);
								}
							}
						}
					}
				}
			}
			if (!isOnline || fSprite.id) {
				var itemCooldown =  (itemDistribution.lightningdelay != 0) ? -450 : -50;
				fSprite.countdown--;
				if (fSprite.countdown <= 0) {
					if (fSprite.countdown < itemCooldown)
						detruit(fSprite);
					else if (!fSprite.disabled) {
						fSprite.disabled = true;
						$mkScreen.style.opacity = 1;
					}
				}
			}
		},
		"del": function(item) {
			if (!item.disabled)
				$mkScreen.style.opacity = 1;
		}
	},
	"pow": {
		size: 1,
		sync: [intType("owner")],
		sprite: false,
		countdowns: [
			2, // 0: appear
			1, // 1: scale up (boom 1)
			12, // 2: scale to normal + wait
			1, // 3: scale up, move (boom 2)
			1, // 4: scale to normal, move again
			12, // 5: wait
			1, // 6: scale up, move, damage (boom 3)
			1, // 7: move
			3, // 8: disappear
			15*3 // 9: wait to prevent early removal (should fix the effectless pow glitch)
		],
		onlineResync: false,
		move: function(fSprite) {
			if (!fSprite.affect) {
				let oKartOwner = aKarts.find(function(oKartOwner) {
					return oKartOwner.id == fSprite.owner;
				});
				fSprite.affect = new Array(aKarts.length);
				for (let i = 0; i < aKarts.length; i++) {
					let oKart = aKarts[i];
					fSprite.affect[i] = oKart.place < oKartOwner.place && oKart != oKartOwner;
				}
			}

			if (!fSprite.sprites) {
				// don't remove pow if previous pow is in its waiting animation
				const shouldDelete = (items.pow.length > 1 && itemDistribution.powx2 != 1) ||
									 (items.pow.length === 2 && items.pow[0].countstate < 9);

				if (shouldDelete) {
					detruit(fSprite);
					return;
				}
				fSprite.countdown = 0;
				fSprite.countstate = 0;
				let oKartOwner = aKarts.find(function(oKartOwner) {
					return oKartOwner.id == fSprite.owner;
				});
				if (!oKartOwner) return false;
				fSprite.sprites = new Array(oPlayers.length);
				for (var i=0;i<aKarts.length;i++) {
					var oKart = aKarts[i];

					if (!iTime && iSfx && !finishing && oKart === oPlayers[0])
						playSoundEffect("musics/events/pow.mp3");

					if (oKart === oKartOwner || !friendlyFire(oKart,oKartOwner)) {
						if (!onlineSpectatorId) { // i < oPlayers.length
							var oSprites = {
								"pow": {
									elt: document.createElement("img"),
									owner: fSprite.owner
								}
							};
							if (i < oPlayers.length) {
								var oPow = oSprites.pow.elt;
								oPow.src = "images/sprites/sprite_pow.png";
								oPow.className = "pixelated";
								oPow.style.position = "absolute";
								oPow.style.width = (iScreenScale*7) +"px";
								oSprites.pow.x = 36;
								oSprites.pow.y = 14;
								oPow.style.zIndex = 19003;
								oPow.style.transition = "left "+ (SPF/1000) +"s ease-out, top "+ (SPF/1000) +"s ease-out, transform "+ (SPF/1000) +"s ease, height "+ (SPF/1000) +"s ease";
								oPow.style.opacity = friendlyFire(oKart,oKartOwner) ? 1 : 0;
								oContainers[i].appendChild(oPow);
								fSprite.sprites[i] = oSprites;
							}
						}
						oKart.pow = fSprite;
					}
				}
			}

			var itemBehavior = itemBehaviors["pow"];
			var sTime = itemBehavior.countdowns[fSprite.countstate];
			var iTime = fSprite.countdown/sTime;
			fSprite.countdown++;
			var jTime = fSprite.countdown/sTime;

			let oKartOwner = aKarts.find(function(oKartOwner) {
				return oKartOwner.id == fSprite.owner;
			});
			if (!oKartOwner) return false;

			for (var i=0;i<fSprite.sprites.length;i++) {
				var iSprite = fSprite.sprites[i];
				var oKart = aKarts[i];

				if (iSprite && (fSprite.affect[i] || oKart == oKartOwner)) {
					var oPow = iSprite.pow;
					if (!oPow) continue;
					switch (fSprite.countstate) {

					case 0:
						oPow.elt.style.opacity = jTime;
						oPow.elt.style.transform = "scale(" + jTime + ")";
						break;
					case 1:
						oPow.elt.style.transform = "scale(1.4)";
						break;
					case 2:
						oPow.elt.style.transform = "scale(1.0)";
						break;
					case 3:
						oPow.elt.style.transform = "scale(1.6)";
						oPow.elt.style.height = (iScreenScale*5)+"px";
						oPow.y += 0.75;
						break;
					case 4:
						oPow.elt.style.transform = "scale(1.0)";
						oPow.elt.style.height = (iScreenScale*4)+"px";
						oPow.y += 0.75;
						break;
					case 5:
						break;
					case 6:
						oPow.elt.style.transform = "scale(1.8)";
						oPow.elt.style.height = (iScreenScale*3)+"px";
						oPow.y += 0.75;
						break;
					case 7:
						oPow.elt.style.height = (iScreenScale*2)+"px";
						oPow.y += 0.75;
						break;
					case 8:
						oPow.elt.style.transform = "scale(" + (1 - jTime) + ")";
						oPow.elt.style.opacity = 1 - jTime;
						break;
					}

					oPow.elt.style.left = (iScreenScale*oPow.x) +"px";
					oPow.elt.style.top = (iScreenScale*oPow.y) +"px";
				}
			}

			for (let i = 0; i < aKarts.length; i++) {
				if (fSprite.affect[i])
					playPow(i, aKarts[i], oKartOwner, fSprite);
			}

			if (fSprite.countdown >= sTime) {
				fSprite.countstate++;
				fSprite.countdown = 0;
				if (fSprite.countstate >= itemBehavior.countdowns.length)
					detruit(fSprite);
			}
		},
		"del": function(fSprite) {
			if (itemDistribution.powdelay != 0)
				nextPowCooldown = 450;
			if (!fSprite.sprites) return;
			for (var i=0;i<fSprite.sprites.length;i++) {
				var iSprite = fSprite.sprites[i];
				if (iSprite)
					if (iSprite.pow)
						oContainers[i].removeChild(iSprite.pow.elt);
			}
			for (var i=0;i<aKarts.length;i++) {
				if (aKarts[i].pow === fSprite) {
					for (var j=0;j<oPlayers.length;j++)
						aKarts[i].sprite[j].img.style.filter = "";
					delete aKarts[i].pow;
				}
			}
		}
	},
	"bloops": {
		size: 1,
		sync: [intType("owner")],
		fadedelay: 0,
		sprite: false,
		countdowns: [5,5,15,3,2,3,3,2,2,13,7,5,5,100,15],
		onlineResync: false,
		move: function(fSprite) {
			if (!fSprite.sprites) {
				if (items.bloops.length > 1) {
					detruit(fSprite);
					return;
				}
				fSprite.countdown = 0;
				fSprite.countstate = 0;
				var oKart = aKarts.find(function(oKart) {
					return oKart.id == fSprite.owner;
				});
				if (!oKart) return false;
				fSprite.sprites = new Array(oPlayers.length);
				for (var i=0;i<aKarts.length;i++) {
					var kart = aKarts[i];
					if ((kart === oKart) || (!friendlyFire(kart,oKart) && !kart.protect)) {
						if ((i < oPlayers.length) && !onlineSpectatorId) {
							var oSprites = {
								"bloops": {
									elt: document.createElement("img"),
									mine: (kart === oKart)
								}
							};
							var oBloops = oSprites.bloops.elt;
							oBloops.src = "images/sprites/sprite_blooper.png";
							oBloops.className = "pixelated";
							oBloops.style.position = "absolute";
							oBloops.style.width = (iScreenScale*7) +"px";
							oSprites.bloops.x = 36;
							oSprites.bloops.y = oSprites.bloops.mine ? 18:12;
							oBloops.style.zIndex = 19001;
							oBloops.style.opacity = oSprites.bloops.mine ? 1:0;
							if (nbFrames > 1) {
								var transitionS = (SPF/1000);
								oBloops.style.transition = "left "+ transitionS +"s ease-out, top "+ transitionS +"s ease-out";
							}
							oContainers[i].appendChild(oBloops);
							fSprite.sprites[i] = oSprites;
						}
						kart.bloops = fSprite;
					}
				}
				fSprite.effective = function(oKart) {
					return (this.countstate == 13) && !oKart.unbloop && this.owner !== oKart.id;
				}
			}
			var itemBehavior = itemBehaviors["bloops"];
			var sTime = itemBehavior.countdowns[fSprite.countstate];
			var iTime = fSprite.countdown/sTime;
			fSprite.countdown++;
			var jTime = fSprite.countdown/sTime;
			for (var i=0;i<fSprite.sprites.length;i++) {
				var iSprite = fSprite.sprites[i];
				var oKart = aKarts[i];
				if (iSprite) {
					var oBloops = iSprite.bloops;
					if (!oBloops) continue;
					switch (fSprite.countstate) {
					case 0:
						if (oBloops.mine) {
							oBloops.y -= 2;
							if (!iTime && iSfx && !finishing)
								playSoundEffect("musics/events/bloops0.mp3");
						}
						break;
					case 1:
						if (oBloops.mine) {
							oBloops.y -= 0.5*Math.cos(Math.PI*iTime/2);
							oBloops.elt.style.opacity = 1-jTime;
							if (fSprite.countdown == sTime) {
								oContainers[i].removeChild(oBloops.elt);
								delete iSprite.bloops;
							}
						}
						break;
					case 3:
						oBloops.elt.style.opacity = jTime;
						break;
					case 4:
						if (!iTime && iSfx && !finishing && !i)
							playSoundEffect("musics/events/bloops.mp3");
						oBloops.y += 2;
						break;
					case 5:
						oBloops.y -= 2*Math.cos(Math.PI*iTime/2);
						break;
					case 6:
						var iTime0 = 0.2;
						oBloops.x += 2;
						oBloops.y -= 2*Math.cos(Math.PI*(iTime+iTime0)/(1+iTime0));
						break;
					case 7:
						oBloops.x += 2;
						oBloops.y += 2;
						break;
					case 8:
						oBloops.x += 2;
						oBloops.y += 2;
						break;
					case 9:
						var oBackoff = Math.pow(Math.cos(Math.PI*iTime*0.45),1.2);
						oBloops.x -= 6*Math.sin(Math.PI*1.5*iTime)*oBackoff;
						oBloops.y -= 4*Math.cos(Math.PI*1.5*iTime)*oBackoff;
						break;
					case 10:
						oBloops.x += 2;
						oBloops.y -= 2.5*Math.cos(Math.PI*iTime);
						break;
					case 11:
						oBloops.x -= Math.sin(Math.PI*jTime/2);
						oBloops.y -= 1;
						break;
					case 12:
						oBloops.elt.style.opacity = 1-jTime;
						if (!iSprite.ink) {
							var inkSizes = [];
							var totalInkSize = 3000;
							var minInkSize = 100, maxInkSize = 500;
							while (totalInkSize > 0) {
								var inkSize = minInkSize + Math.random()*(maxInkSize-minInkSize);
								if (inkSize > totalInkSize) {
									inkSize = totalInkSize;
									if (inkSize < minInkSize)
										inkSize = minInkSize;
								}
								inkSizes.push(inkSize);
								totalInkSize -= inkSize;
							}
							iSprite.ink = [];
							var r = iWidth/iHeight, a = Math.sqrt(inkSizes.length*r), b = a/r;
							var b0 = Math.ceil(b);
							var aStep = iWidth/a;
							var bStep = iHeight/b0;
							var jStep = (a*b0)/inkSizes.length;
							function centeredRandom(bias) {
								return Math.random()-bias;
							}
							for (var j=0;j<inkSizes.length;j++) {
								var jnc = (j+0.5)*jStep;
								var jnc0 = jnc/a;
								var x0 = (jnc%a)*aStep;
								var y0 = (Math.floor(jnc0)+0.5)*bStep;
								var xs = jnc0%1, ys = (Math.floor(jnc0)+0.5)/b0;
								xs = 0.5 + (xs-0.5)/2;
								ys = 0.5 + (ys-0.5)/2;
								var r0 = Math.sqrt(inkSizes[j]);
								var oInk = {
									x: x0 + 0.6*r0*centeredRandom(xs),
									y: y0 + 0.5*r0*centeredRandom(ys),
									theta: 360*Math.random(),
									w: r0*(1 + centeredRandom(0.5)*0.1),
									h: r0*(1 + centeredRandom(0.5)*0.1),
									margin: 1.25
								};
								oInk.y -= 1075/(oInk.w*oInk.h);
								iSprite.ink.push(oInk);
							}
							for (var j=0;j<iSprite.ink.length;j++) {
                                (function(oInk) {
                                    var oImg, oImg2;
									oImg = document.createElement("canvas");
									oImg.style.opacity = 0.95;
									var oImg2 = document.createElement("img");
									oImg2.src = "images/sprites/sprite_ink.png";
									oImg2.className = "pixelated";
									if (!oImg2.dataset) this.dataset = {};
									oImg.draw = function(jTime) {
										oImg2.dataset.jTime = jTime;
										if (!oImg2.dataset.loaded)
											return;
										var oCtx = oImg.getContext("2d");
										oCtx.setTransform(1, 0, 0, 1, 0, 0);
										oCtx.clearRect(0,0, oImg.width,oImg.height);
										var oR = jTime/oInk.margin;
										oCtx.translate(oImg.width/2,oImg.height/2);
										oCtx.rotate(oInk.theta*Math.PI/180);
										oCtx.translate(oImg.width*(1-oR)/2,oImg.height*(1-oR)/2);
										oCtx.drawImage(oImg2, -oImg.width/2,-oImg.height/2, oImg.width*oR,oImg.height*oR);
									};
									oImg2.onload = function() {
										this.dataset.loaded = 1;
										if (this.dataset.jTime)
											oImg.draw(+this.dataset.jTime);
									}
                                    oImg.style.zIndex = 19000;
                                    oImg.style.position = "absolute";
									oImg.style.left = Math.round((oInk.x-(oInk.w+oInk.margin-1)/2)*iScreenScale) +"px";
									oImg.style.top = Math.round((oInk.y-(oInk.h+oInk.margin-1)/2)*iScreenScale) +"px";
									oImg.width = Math.round(oInk.w*iScreenScale*oInk.margin);
									oImg.height = Math.round(oInk.h*iScreenScale*oInk.margin);
                                    oContainers[i].appendChild(oImg);
                                    oInk.elt = oImg;
                                })(iSprite.ink[j]);
							}
						}
						for (var j=0;j<iSprite.ink.length;j++) {
							var oInk = iSprite.ink[j];
							oInk.elt.draw(jTime);
						}
						break;
					case 13:
						for (var j=0;j<iSprite.ink.length;j++) {
							var oInk = iSprite.ink[j];
							var oImg = oInk.elt;
							oInk.y += 20/(oInk.w*oInk.h);
							oImg.style.top = Math.round((oInk.y-oInk.h/2)*iScreenScale) +"px";
						}
						break;
					case 14:
						for (var j=0;j<iSprite.ink.length;j++) {
							var oInk = iSprite.ink[j];
							var oImg = oInk.elt;
							oInk.y += 10/(oInk.w*oInk.h);
							oImg.style.top = Math.round((oInk.y-oInk.h/2)*iScreenScale) +"px";
							if (!oKart.unbloop)
								oImg.style.opacity = 0.95*(1-iTime);
						}
					}
					oBloops.elt.style.left = (iScreenScale*oBloops.x) +"px";
					oBloops.elt.style.top = (iScreenScale*oBloops.y) +"px";
				}
			}
			if (fSprite.countstate >= 12) {
				for (var i=0;i<aKarts.length;i++) {
					var oKart = aKarts[i];
					if (!oKart.unbloop && (oKart.protect || oKart.champi || oKart.tombe))
						oKart.unbloop = ((fSprite.countstate == 12) && oKart.protect) ? 5:1;
					if (oKart.unbloop) {
						if (oKart.unbloop <= 5) {
							var uTime = oKart.unbloop/5;
							if ((oKart.bloops === fSprite) && (fSprite.owner !== oKart.id)) {
								for (var j=0;j<oPlayers.length;j++)
									oKart.sprite[j].img.style.filter = "brightness("+ (0.15+0.85*uTime) +")";
							}
							var iSprite = fSprite.sprites[i];
							if (iSprite && iSprite.ink) {
								for (var j=0;j<iSprite.ink.length;j++) {
									var oInk = iSprite.ink[j];
									var oImg = oInk.elt;
									oImg.style.opacity = 0.95*(1-uTime);
								}
							}
							oKart.unbloop++;
						}
					}
				}
			}
			switch (fSprite.countstate) {
			case 12:
				for (var i=0;i<aKarts.length;i++) {
					var oKart = aKarts[i];
					if (!oKart.unbloop && (oKart.bloops === fSprite) && (fSprite.owner !== oKart.id)) {
						for (var j=0;j<oPlayers.length;j++)
							oKart.sprite[j].img.style.filter = "brightness("+ (1-0.85*jTime) +")";
					}
				}
				break;
			case 14:
				for (var i=0;i<aKarts.length;i++) {
					var oKart = aKarts[i];
					if (!oKart.unbloop && (oKart.bloops === fSprite) && (fSprite.owner !== oKart.id)) {
						for (var j=0;j<oPlayers.length;j++)
							oKart.sprite[j].img.style.filter = "brightness("+ (0.15+0.85*jTime) +")";
					}
				}
				break;
			}
			if (fSprite.countdown >= sTime) {
				fSprite.countstate++;
				fSprite.countdown = 0;
				if (fSprite.countstate >= itemBehavior.countdowns.length)
					detruit(fSprite);
			}
		},
		"del": function(fSprite) {
			if (!fSprite.sprites) return;
			for (var i=0;i<fSprite.sprites.length;i++) {
				var iSprite = fSprite.sprites[i];
				if (iSprite) {
					if (iSprite.bloops)
						oContainers[i].removeChild(iSprite.bloops.elt);
					var oInk = iSprite.ink;
					if (oInk) {
						for (var j=0;j<oInk.length;j++)
							oContainers[i].removeChild(oInk[j].elt);
					}
				}
			}
			for (var i=0;i<aKarts.length;i++) {
				if (aKarts[i].bloops === fSprite) {
					for (var j=0;j<oPlayers.length;j++)
						aKarts[i].sprite[j].img.style.filter = "";
					delete aKarts[i].bloops;
					delete aKarts[i].unbloop;
				}
			}
		}
	},
	"carapace": {
		size: 0.67,
		sync: [byteType("team"),floatType("x"),floatType("y"),floatType("z"),floatType("vx"),floatType("vy"),intType("owner"),byteType("lives")],
		fadedelay: 300,
		frminv: true,
		move: function(fSprite, ctx) {
			var fNewPosX;
			var fNewPosY;

			var relSpeed = cappedRelSpeed();

			var steps = 4;
			for (var i=0;i<steps;i++) {
				var z0;
				if (fSprite.rail) {
					var oRail = fSprite.rail;
					var fSpeed = Math.hypot(fSprite.vx,fSprite.vy);
					var oRes = {
						x: fSprite.x,
						y: fSprite.y,
						speed: fSpeed/steps
					};
					followRail(oRail,oRes);
					fSprite.x = oRes.x;
					fSprite.y = oRes.y;
					z0 = oRail.z0;
					if (oRes.rotation != null) {
						fSprite.vx = fSpeed*direction(0,oRes.rotation);
						fSprite.vy = fSpeed*direction(1,oRes.rotation);
					}
					if (oRail.exiting)
						delete fSprite.rail;
				}

				var fMoveX = fSprite.vx*relSpeed/steps, fMoveY = fSprite.vy*relSpeed/steps;
				if (fMoveX || fMoveY) {
					fNewPosX = fSprite.x + fMoveX;
					fNewPosY = fSprite.y + fMoveY;

					if (!i) {
						for (var k=0;k<oPlayers.length;k++)
							fSprite.sprite[k].setState(1-fSprite.sprite[k].getState());
					}
				}
				else {
					fNewPosX = fSprite.x;
					fNewPosY = fSprite.y;
				}

				var roundX1 = fSprite.x;
				var roundY1 = fSprite.y;
				var roundX2 = fNewPosX;
				var roundY2 = fNewPosY;

				var fSpriteExcept = [fSprite];
				var oSpriteExcept;
				if (ctx && ctx.onlineSync) {
					fSpriteExcept = otherPlayerItems(fSpriteExcept);
					oSpriteExcept = otherPlayerItems([]);
				}
				collisionFloor = null;
				collisionDecorHit = null;
				collisionItem = fSprite;
				collisionLap = getItemCollisionLap(fSprite);
				var isMoving = (fSprite.owner != -1);
				var fTeleport, oRail;
				if (isMoving && fSprite.sender) {
					z0 = fSprite.sender.z0;
					delete fSprite.sender;
				}
				if (isMoving && (fTeleport=inTeleport(roundX1, roundY1))) {
					fSprite.x = fTeleport[0];
					fSprite.y = fTeleport[1];
					var theta = fTeleport[2]*Math.PI/2;
					var cSpeed = Math.hypot(fSprite.vx,fSprite.vy);
					fSprite.vx = cSpeed * Math.sin(theta);
					fSprite.vy = cSpeed * Math.cos(theta);
					delete fSprite.rail;
				}
				else if ((isMoving && tombe(roundX1, roundY1) && fSprite.z == 0) || touche_banane(roundX1, roundY1, oSpriteExcept) || touche_banane(roundX2, roundY2, oSpriteExcept) || touche_crouge(roundX1, roundY1, oSpriteExcept) || touche_crouge(roundX2, roundY2, oSpriteExcept) || touche_cverte(roundX1, roundY1, fSpriteExcept) || touche_cverte(roundX2, roundY2, fSpriteExcept) || touche_bobomb(roundX1, roundY1, oSpriteExcept, {transparent:true}) || touche_bobomb(roundX2, roundY2, oSpriteExcept, {transparent:true})) {
					detruit(fSprite,true);
					break;
				}
				else if (isMoving && !fSprite.rail && (oRail=inRail(fSprite.x,fSprite.y,fSprite.z, fNewPosX,fNewPosY,getNextHeight(fSprite),z0))) {
					fSprite.rail = {
						polyline: oRail.lines,
						line: oRail.line,
						dir: oRail.dir,
						z0: oRail.z0
					};
				}
				else if (!isMoving || canMoveTo(fSprite.x,fSprite.y,fSprite.z, fMoveX,fMoveY, false, z0)) {
					if (ctx && ctx.checkCollisions) {
						ctx.checkCollisions(fSprite);
						if (fSprite.deleted)
							break;
					}
					fSprite.x = fNewPosX;
					fSprite.y = fNewPosY;
					if (!i)
						tendsToSpeed(fSprite, 12, 0.2);
					if (isMoving)
						checkItemLap(fSprite, { aPos: [roundX1, roundY1] });
				}
				else {
					fSprite.lives--;
					if (collisionDecorHit)
						fSprite.lives = 0;
					if (fSprite.lives > 0) {
						var horizontality = getHorizontality(fSprite.x,fSprite.y,collisionFloor?collisionFloor.z:fSprite.z, fMoveX,fMoveY);
						var ux = horizontality[0], uy = horizontality[1];
						var vx = fSprite.vx, vy = fSprite.vy;
						var m_u = vx*ux + vy*uy;
						var l = 0.7;
						fSprite.vx = l*(2*m_u*ux - vx);
						fSprite.vy = l*(2*m_u*uy - vy);
						delete fSprite.rail;
					}
					else
						detruit(fSprite);
					break;
				}

				if (isMoving && (i%2) && !fSprite.z && handleJump(fSprite, sauts(fSprite.x,fSprite.y, fMoveX,fMoveY)))
					handleHeightInc(fSprite);

				if ((fSprite.z || fSprite.heightinc) && !(i%2) && isMoving) {
					if (!fSprite.heightinc)
						fSprite.heightinc = 0;
					handleHeightInc(fSprite);
				}
			}
		},
		checkCollisions: function(fSprite, getId) {
			var oKart = aKarts[getId];
			if ((oKart.z < maxItemHitboxZ) && touche_cverte_aux(oKart.x,oKart.y, fSprite)) {
				if (!friendlyHit(oKart.team, fSprite.team))
					handleHardHit(getId);
			}
		}
	},
	"bobomb": {
		size: 1,
		sync: [byteType("team"),floatType("x"),floatType("y"),floatType("z"),floatType("theta"),byteType("countdown"),byteType("cooldown")],
		fadedelay: 0,
		move: function(fSprite) {
			if (fSprite.theta != -1) {
				if (fSprite.countdown)
					handleSpriteLaunch(fSprite, 15,0.2);
				else {
					fSprite.z = 0;
					collisionLap = getItemCollisionLap(fSprite);
					if (tombe(fSprite.x, fSprite.y))
						detruit(fSprite);
					if (--fSprite.cooldown == 30)
						fSprite.cooldown -= 12;
					if (fSprite.cooldown < -10)
						detruit(fSprite);
					else if (fSprite.cooldown < 0)
						handleDecorExplosions(fSprite, touche_bobomb_aux);
				}
			}
		},
		checkCollisions: function(fSprite, getId) {
			var oKart = aKarts[getId];
			if (touche_bobomb_aux(oKart.x,oKart.y, fSprite)) {
				if (!friendlyHit(oKart.team, fSprite.team)) {
					if (fSprite.cooldown <= 0) {
						var pExplose = fSprite.cooldown < -5 ? 20 : 62;
						handleExplosionHit(getId, pExplose);
					}
				}
			}
		},
		render: function(fSprite,i) {
			if (fSprite.cooldown <= 0) {
				if (!i && (fSprite.size == 1)) {
					var fLoad;
					for (var k=0;k<strPlayer.length;k++) {
						makeSpriteExplode(fSprite,"",k);
						if (fSprite.sprite[k].div.style.display == "block")
							fLoad = k;
					}
					if (!isOnline && (fLoad != undefined)) {
						fSprite.sprite[fLoad].img.onload = function() {
							bCounting = false;
							fSprite.sprite[fLoad].img.onload = undefined;
							fSprite.size = 6;
							reprendre(false);
							playDistSound({x:fSprite.x,y:fSprite.y},"musics/events/boom.mp3",200);
						}
						bCounting = true;
						interruptGame();
					}
					else {
						fSprite.size = 6;
						playDistSound({x:fSprite.x,y:fSprite.y},"musics/events/boom.mp3",200);
					}
				}
				fSprite.sprite[i].div.style.opacity = 1+fSprite.cooldown/10;
			}
		},
		drop: function(fSprite, oKart) {
			fSprite.theta = oKart.rotation+180;
			fSprite.cooldown = 60;
			fSprite.countdown = 1;
		}
	},
	"carapace-rouge": {
		size: 0.67,
		sync: [byteType("team"),floatType("x"),floatType("y"),floatType("z"),floatType("theta"),intType("owner"),shortType("aipoint"),byteType("aimap"),lapIdType("ailap"),byteType("ailapt"),intType("target"),byteType("ailapm")],
		fadedelay: 300,
		frminv: true,
		move: function(fSprite, ctx) {
			function canTarget(fSprite, oKart) {
				if (!oKart) return false;
				const isOwner = oKart.id == fSprite.owner;
				const isHurt = oKart.tourne;
				const fellOff = oKart.fell;
				const inCannon = oKart.cannon;
				const isDead = oKart.loose;
				return (!isOwner && !friendlyHit(fSprite.team, oKart.team) && !isHurt && !fellOff && !inCannon && !isDead);
			}

			var fNewPosX;
			var fNewPosY;

			var steps = 5;
			for (var l=0;l<steps;l++) {
				var fSpeed = 14/steps;
				var dSpeed = fSpeed*cappedRelSpeed();
				var fTeleport, z0;
				if (fSprite.owner != -1) {
					if (fSprite.cannon) {
						fSprite.z = (fSprite.z*3+4)/4;
						var x0 = fSprite.cannon[0]-fSprite.x, y0 = fSprite.cannon[1]-fSprite.y;
						var d0 = Math.hypot(x0,y0);
						dSpeed = 20/steps;
						if (dSpeed < d0) {
							fSprite.x += x0*dSpeed/d0;
							fSprite.y += y0*dSpeed/d0;
						}
						else {
							fSprite.x = fSprite.cannon[0];
							fSprite.y = fSprite.cannon[1];
							delete fSprite.cannon;
						}
						continue;
					}
					else if (fSprite.rail) {
						var oRail = fSprite.rail;
						var oRes = {
							x: fSprite.x,
							y: fSprite.y,
							speed: fSpeed
						};
						followRail(oRail,oRes);
						fSprite.x = oRes.x;
						fSprite.y = oRes.y;
						z0 = oRail.z0;
						if (oRes.rotation != null) {
							fSprite.theta = oRes.rotation;
							if (fSprite.aipoint >= 0)
								fSprite.aipoint = -1;
						}
						if (oRail.exiting)
							delete fSprite.rail;
					}
					else if (fSprite.sender) {
						z0 = fSprite.sender.z0;
						delete fSprite.sender;
					}

					if (!l) {
						for (var k=0;k<oPlayers.length;k++)
							fSprite.sprite[k].setState(1-fSprite.sprite[k].getState());
					}

					if (fSprite.target >= 0) {
						var tCible = aKarts.find(function(oKart) {
							return oKart.id == fSprite.target;
						});
						if (!canTarget(fSprite, tCible)) {
							fSprite.target = -1;
							return;
						}
						var fDist = Math.pow(tCible.x-fSprite.x, 2) + Math.pow(tCible.y-fSprite.y, 2);
						if (fDist < 500) {
							fNewPosX = tCible.x;
							fNewPosY = tCible.y;
							fSprite.ailap = getCurrentLapId(tCible);
							delete fSprite.ailapt;
							delete fSprite.ailapc;
							delete fSprite.ailapm;
							if (tCible.using.length && (tCible.using[0].type != "fauxobjet")) {
								var rAngle = Math.atan2(fSprite.y-fNewPosY,fSprite.x-fNewPosX) - (90-tCible.rotation)*Math.PI/180;
								var pi2 = Math.PI*2;
								while (rAngle < 0)
									rAngle += pi2;
								while (rAngle > pi2)
									rAngle -= pi2;
								if (rAngle > Math.PI)
									rAngle = pi2-rAngle;
								if (Math.abs(rAngle) > Math.PI/2) {
									fNewPosX = tCible.using[0].x;
									fNewPosY = tCible.using[0].y;
									fSprite.x = fNewPosX;
									fSprite.y = fNewPosY;
									collisionLap = fSprite.ailap;
									if (tCible.using[0].type === "bobomb" && touche_bobomb(fNewPosX, fNewPosY, onlyThisItems([tCible.using[0]])))
										return;
									detruit(fSprite);
									if (tCible.using[0])
										detruit(tCible.using[0],true);
									return;
								}
								else {
									tCible.using[0].x -= 2 * direction(0,tCible.rotation);
									tCible.using[0].y -= 2 * direction(1,tCible.rotation);
								}
							}
							fSprite.x = fNewPosX;
							fSprite.y = fNewPosY;
							fSprite.z = tCible.z;
							l = steps-1;
						}
						else {
							fDist = Math.sqrt(fDist);
							var fMoveX = (tCible.x-fSprite.x)*dSpeed/fDist;
							var fMoveY = (tCible.y-fSprite.y)*dSpeed/fDist;
							fNewPosX = fSprite.x + fMoveX;
							fNewPosY = fSprite.y + fMoveY;
							if (fDist > 75) {
								fSprite.target = -1;
								fSprite.aipoint	= -1;
								fSprite.aimap = -1;
							}
						}
					}
					else {
						var fMoveX, fMoveY, oBox;
						if (fSprite.aipoint >= 0) {
							var lMap = getCurrentLMap(fSprite.ailap);
							var iLocal = lMap.aipoints[fSprite.aimap];
							oBox = iLocal[fSprite.aipoint];
							if (!oBox) fSprite.aipoint = -1;
						}
						if (fSprite.aipoint >= 0) {
							fMoveX = oBox[0] - fSprite.x;
							fMoveY = oBox[1] - fSprite.y;
							var fDist2 = fMoveX*fMoveX + fMoveY*fMoveY;
							if (fDist2 < 100) {
								if (fSprite.aipoint < iLocal.length - 1) fSprite.aipoint++;
								else fSprite.aipoint = 0;
							}
							var fNewMove = Math.sqrt(fMoveX*fMoveX + fMoveY*fMoveY)/dSpeed;
							fMoveX /= fNewMove;
							fMoveY /= fNewMove;
						}
						else {
							if (fSprite.aipoint == -1) {
								if ((course != "BB") && !fSprite.rail) {
									var minDist = 2000;
									var lMap = getCurrentLMap(fSprite.ailap);
									for (var j of getShellRouteIndices(lMap, "red")) {
										var iLocal = lMap.aipoints[j];
										for (var k=0;k<iLocal.length;k++) {
											var oBox = iLocal[k];
											var knc = (k+1)%iLocal.length;
											var nBox = iLocal[knc];
											var h = projete(fSprite.x,fSprite.y, oBox[0],oBox[1], nBox[0],nBox[1]);
											if ((h > 0) && (h < 1)) {
												var oBoxX = oBox[0] + h*(nBox[0] - oBox[0]);
												var oBoxY = oBox[1] + h*(nBox[1] - oBox[1]);
												var fDist2 = (oBoxX-fSprite.x)*(oBoxX-fSprite.x) + (oBoxY-fSprite.y)*(oBoxY-fSprite.y);
												if (fDist2 < minDist) {
													fSprite.aimap = j;
													fSprite.aipoint = knc;
													minDist = fDist2;
												}
											}
										}
									}
								}
								fMoveX = dSpeed * direction(0, fSprite.theta);
								fMoveY = dSpeed * direction(1, fSprite.theta);
							}
							else {
								fMoveX = dSpeed/2 * direction(0, fSprite.theta);
								fMoveY = dSpeed/2 * direction(1, fSprite.theta);
							}
						}

						fNewPosX = fSprite.x + fMoveX;
						fNewPosY = fSprite.y + fMoveY;

						var oRail;
						if (!fSprite.rail && (oRail = inRail(fSprite.x,fSprite.y,fSprite.z, fNewPosX,fNewPosY,getNextHeight(fSprite), z0))) {
							fSprite.rail = {
								polyline: oRail.lines,
								line: oRail.line,
								dir: oRail.dir,
								z0: oRail.z0
							};
						}
						if (fSprite.aipoint != -2) {
							var maxDist = 4000;
							var tCible = null;

							for (var k=0;k<aKarts.length;k++) {
								var pCible = aKarts[k];
								if (canTarget(fSprite, pCible)) {
									var fDirX = pCible.x-fNewPosX, fDirY = pCible.y-fNewPosY;
									var fDist = Math.pow(fDirX, 2) + Math.pow(fDirY, 2);
									if (fDist < maxDist) {
										var dAngle = fMoveX*fDirX + fMoveY*fDirY;
										dAngle /= Math.sqrt(fDist*(fMoveX*fMoveX + fMoveY*fMoveY));
										if (dAngle > 0.4) {
											var lapId = getCurrentLapId(pCible);
											if (lapInteractionsDisabled(fSprite.ailap, lapId)) continue;
											maxDist = fDist;
											tCible = pCible;
										}
									}
								}
							}
							if (tCible) {
								fSprite.target = tCible.id;
								delete fSprite.rail;
								if (isOnline && (isOwnKart(tCible) || isControlledByPlayer(fSprite.owner)))
									syncItems.push(fSprite);
							}
						}
					}
				}
				else {
					fNewPosX = fSprite.x;
					fNewPosY = fSprite.y;
				}

				var fMoveX = fNewPosX-fSprite.x, fMoveY = fNewPosY-fSprite.y;
				var isMoving = (fMoveX || fMoveY);
				var inTarget = (fSprite.target >= 0) && !isMoving;
				var fSpriteExcept = [fSprite];
				if (inTarget) {
					for (var i=0;i<items["carapace-rouge"].length;i++) {
						var oBox = items["carapace-rouge"][i];
						if (oBox !== fSprite && oBox.x === fSprite.x && oBox.y === fSprite.y)
							fSpriteExcept.push(oBox);
					}
				}
				var oSpriteExcept;
				if (ctx && ctx.onlineSync) {
					fSpriteExcept = otherPlayerItems(fSpriteExcept);
					oSpriteExcept = otherPlayerItems([]);
				}
				if (fSprite.owner != -1) {
					if (handleCannon(fSprite, inCannon(fSprite.x,fSprite.y, fNewPosX,fNewPosY)))
						delete fSprite.rail;
					fTeleport = inTeleport(fSprite.x, fSprite.y);
					if (fTeleport) {
						fNewPosX = fTeleport[0];
						fNewPosY = fTeleport[1];
						fSprite.theta = fTeleport[2]*90;
						delete fSprite.rail;
						if (fSprite.aipoint >= 0) {
							var lMap = getCurrentLMap(fSprite.ailap);
							var aipoints = lMap.aipoints[fSprite.aimap];
							var aipoint = aipoints[fSprite.aipoint];
							if (aipoint && fTeleport === inTeleport(aipoint[0],aipoint[1])) {
								fSprite.aipoint++;
								if (fSprite.aipoint >= aipoints.length)
									fSprite.aipoint = 0;
							}
						}
					}
					else if (!fSprite.z) {
						if (isMoving && ((fSprite.aipoint >= 0) || (fSprite.target >= 0)) && !(fSprite.stuckSince > 5)) {
							for (var k=0;k<4;k++) {
								var h = getHorizontality(fSprite.x,fSprite.y,fSprite.z0||0, fMoveX,fMoveY, {nullableRes:true,holes:true,skipDecor:true});
								if (h) {
									var u = h[0]*fMoveX + h[1]*fMoveY;
									var uD = 1.5-0.5*Math.min(Math.abs(u)/dSpeed,1);
									fMoveX = h[0]*Math.sign(u)*dSpeed*uD;
									fMoveY = h[1]*Math.sign(u)*dSpeed*uD;
									fNewPosX = fSprite.x + fMoveX;
									fNewPosY = fSprite.y + fMoveY;
								}
								else {
									if (k) {
										if (!fSprite.stuckSince)
											fSprite.stuckSince = 0;
										fSprite.stuckSince++;
									}
									else
										delete fSprite.stuckSince;
									break;
								}
							}
						}

						if (handleJump(fSprite, sauts(fSprite.x,fSprite.y, fMoveX,fMoveY)) && (l%5))
							handleHeightInc(fSprite);
					}
					if ((fSprite.z || fSprite.heightinc) && !(l%5)) {
						if (!fSprite.heightinc)
							fSprite.heightinc = 0;
						handleHeightInc(fSprite);
					}
				}
				collisionItem = fSprite;
				collisionFloor = null;
				collisionLap = getItemCollisionLap(fSprite);
				if (((fSprite.owner == -1) || fTeleport || ((fSprite.z || !tombe(fNewPosX, fNewPosY)) && canMoveTo(fSprite.x,fSprite.y,fSprite.z, fMoveX,fMoveY, null, z0))) && !touche_banane(fNewPosX, fNewPosY, oSpriteExcept) && !touche_banane(fSprite.x, fSprite.y, oSpriteExcept) && !touche_crouge(fNewPosX, fNewPosY, fSpriteExcept) && !touche_crouge(fSprite.x, fSprite.y, fSpriteExcept) && !touche_cverte(fNewPosX, fNewPosY, oSpriteExcept) && !touche_cverte(fSprite.x, fSprite.y, oSpriteExcept) && !touche_bobomb(fNewPosX, fNewPosY, oSpriteExcept, {transparent:true}) && !touche_bobomb(fSprite.x, fSprite.y, oSpriteExcept, {transparent:true})) {
					var aPos = [fSprite.x,fSprite.y];
					fSprite.x = fNewPosX;
					fSprite.y = fNewPosY;
					fSprite.vx = fMoveX*steps;
					fSprite.vy = fMoveY*steps;
					if (fSprite.owner != -1 && fSprite.aipoint != -2)
						checkItemLap(fSprite, { aPos: aPos });
					if (collisionFloor)
						fSprite.z0 = collisionFloor.z;
					else
						delete fSprite.z0;
				}
				else {
					detruit(fSprite);
					return;
				}
			}
		},
		checkCollisions: function(fSprite, getId) {
			var oKart = aKarts[getId];
			if ((oKart.z < maxItemHitboxZ) && touche_crouge_aux(oKart.x,oKart.y, fSprite)) {
				if (!friendlyHit(oKart.team, fSprite.team))
					handleHardHit(getId);
			}
		}
	},
	"carapace-bleue": {
		size: 1,
		sync: [byteType("team"),floatType("x"),floatType("y"),floatType("z"),intType("target"),byteType("cooldown"),shortType("aipoint"),byteType("aimap"),lapIdType("ailap"),byteType("ailapt"),byteType("ailapm")],
		fadedelay: 0,
		cooldown0: 20,
		cooldown1: 2,
		orbitEnd: 6,
		move: function(fSprite) {
			var cible = -1;
			if (fSprite.target != -1) {
				for (var k=0;k<aKarts.length;k++) {
					if (aKarts[k].id == fSprite.target) {
						cible = k;
						break;
					}
				}
			}
			const spdMult = 4/3;
			var relSpeed = cappedRelSpeed();
			var relSpeed2 = relSpeed*relSpeed;
			var fTeleport = inTeleport(fSprite.x,fSprite.y);
			if (fTeleport) {
				fSprite.x = fTeleport[0];
				fSprite.y = fTeleport[1];
				if (fSprite.aipoint != -1) {
					var lMap = getCurrentLMap(fSprite.ailap);
					var aipoints = lMap.aipoints[fSprite.aimap];
					var aipoint = aipoints[fSprite.aipoint];
					if (aipoint && fTeleport === inTeleport(aipoint[0],aipoint[1])) {
						fSprite.aipoint++;
						if (fSprite.aipoint >= aipoints.length)
							fSprite.aipoint = 0;
					}
				}
			}
			var aPos = [fSprite.x,fSprite.y];
			if (fSprite.aipoint == -1) {
				if (fSprite.cooldown > 0) {
					var oKart = aKarts[cible];
					if (oKart) {
						var fMoveX = fSprite.x - oKart.x;
						var fMoveY = fSprite.y - oKart.y;
						var fMove2 = fMoveX*fMoveX + fMoveY*fMoveY;
						var itemBehavior = itemBehaviors["carapace-bleue"];
						if (fSprite.cooldown == itemBehavior.cooldown0) {
							var dSpeed = 10*relSpeed * spdMult;
							if (fMove2 > dSpeed*dSpeed) {
								var fNewMove = Math.sqrt(fMove2)/dSpeed;
								fMoveX /= fNewMove;
								fMoveY /= fNewMove;

								for (var k=0;k<oPlayers.length;k++)
									fSprite.sprite[k].setState(1-(fSprite.sprite[k].getState()&1));
							}
							else
								fSprite.cooldown--;
						}
						else {
							if (fSprite.cooldown < 5) {
								var maxSpeed2 = 32;
								if (oKart.champi > 0) {
									if ((oKart.champi < (oKart.champior ? 8:16)) || (oKart.champiType !== CHAMPI_TYPE_ITEM))
										maxSpeed2 = 200;
								}
								else if (oKart.turbodrift)
									maxSpeed2 = 64;
								maxSpeed2 *= relSpeed2*relSpeed2;
								if (fMove2 > maxSpeed2) {
									var fNewMove = Math.sqrt(fMove2/maxSpeed2);
									fMoveX /= fNewMove;
									fMoveY /= fNewMove;
								}
							}
							var pTheta = oKart.rotation*Math.PI/180;
							var orbitRadiusH = 6;
							var orbitRadiusV = 8;
							var orbitBaseZ = 23;
							if (fSprite.cooldown > itemBehavior.orbitEnd) {
								var orbitR = (itemBehavior.cooldown0 - 1 - fSprite.cooldown)/(itemBehavior.cooldown0 - 2 - itemBehavior.orbitEnd);
								var angle = (orbitR * 1.5)*Math.PI;
								var spiralRampTicks = 3;
								var orbitTicksElapsed = itemBehavior.cooldown0 - fSprite.cooldown;
								var rampScale = Math.min(1, orbitTicksElapsed/spiralRampTicks);
								var hOff = orbitRadiusH*rampScale*Math.cos(angle);
								fMoveX += hOff*Math.cos(pTheta);
								fMoveY -= hOff*Math.sin(pTheta);
								var initialZ = 15;
								fSprite.z = initialZ + rampScale*(orbitBaseZ + orbitRadiusV*Math.sin(angle) - initialZ);
								if ((itemBehavior.cooldown0-fSprite.cooldown-1) % 3 === 0) {
									for (var k=0;k<oPlayers.length;k++)
										fSprite.sprite[k].setState(1 - fSprite.sprite[k].getState());
								}
							}
							else {
								var bounceR = (itemBehavior.orbitEnd - fSprite.cooldown)/(itemBehavior.orbitEnd - itemBehavior.cooldown1);
								if (bounceR < 0) bounceR = 0;
								if (bounceR > 1) bounceR = 1;
								var bounceLow = orbitBaseZ - orbitRadiusV;
								var bouncePeak = orbitBaseZ + orbitRadiusV;
								fSprite.z = bounceLow + (bouncePeak - bounceLow)*Math.sin(Math.PI*bounceR);
								var spriteFrame = (bounceR < 0.75) ? 2 : 3;
								for (var k=0;k<oPlayers.length;k++)
									fSprite.sprite[k].setState(spriteFrame);
							}
							fSprite.cooldown--;
							if (!fSprite.cooldown) {
								for (var k=0;k<oPlayers.length;k++) {
									(function(k) {
										var oSpriteImg = fSprite.sprite[k].img;
										function resetOnChange() {
											fSprite.sprite[k].setState(0);
											oSpriteImg.removeEventListener('load', resetOnChange);
										}
										oSpriteImg.addEventListener('load', resetOnChange);
									})(k);
								}
							}
						}

						fSprite.x -= fMoveX;
						fSprite.y -= fMoveY;
						fSprite.ailap = getCurrentLapId(oKart);
					}
					else if (cible == -1) {
						cible = findFirstRacingPlayer(fSprite);
						fSprite.target = aKarts[cible].id;
					}
				}
				else {
					fSprite.z = 0;
					if (isOnline && isControlledByPlayer(fSprite.target) && (fSprite.cooldown < -10))
						fSprite.cooldown = 0;
					fSprite.cooldown--;
					var delLimit = (isOnline&&!isControlledByPlayer(fSprite.target)) ? -120:-10;
					if (fSprite.cooldown < delLimit)
						detruit(fSprite);
					else {
						collisionLap = getItemCollisionLap(fSprite);
						handleDecorExplosions(fSprite, touche_cbleue_aux);
					}
				}
			}
			else {
				var isBB = (course == "BB");
				if (!isBB) {
					var lMap = getCurrentLMap(fSprite.ailap);
					var aipoints = lMap.aipoints[fSprite.aimap];
					if (!aipoints) {
						fSprite.aimap = 0;
						aipoints = lMap.aipoints[fSprite.aimap] || [];
					}
					var noRoute = !aipoints.length;
					var dSpeed = 15*relSpeed * spdMult;
					var aX = fSprite.x, aY = fSprite.y;
					while (dSpeed > 0 && !noRoute) {
						var target = aipoints[fSprite.aipoint];
						if (!target) {
							fSprite.aipoint = 0;
							target = aipoints[fSprite.aipoint];
						}
						if (!target) break;
						var dist = Math.hypot(target[0]-fSprite.x, target[1]-fSprite.y);
						if (dist > dSpeed) {
							fSprite.x += (target[0]-fSprite.x)*dSpeed/dist;
							fSprite.y += (target[1]-fSprite.y)*dSpeed/dist;
							dSpeed = 0;
						}
						else {
							dSpeed -= dist;
							fSprite.x = target[0];
							fSprite.y = target[1];
							fSprite.aipoint++;
							if (fSprite.aipoint === aipoints.length)
								fSprite.aipoint = 0;
						}
					}
				}
				checkItemLap(fSprite, { aPos: aPos, fast: true });
				if (cible == -1)
					cible = findFirstRacingPlayer(fSprite);
				var oKart = aKarts[cible];
				var fDist2 = (oKart.x-fSprite.x)*(oKart.x-fSprite.x) + (oKart.y-fSprite.y)*(oKart.y-fSprite.y);
				if ((fDist2 < 20000) || isBB || noRoute) {
					if ((fSprite.target == -1) && (!isOnline || isOwnKart(oKart)) || isBB || noRoute) {
						fSprite.target = oKart.id;
						if (isOnline)
							syncItems.push(fSprite);
					}
					if (fSprite.target != -1) {
						var aDist2 = (oKart.x-aX)*(oKart.x-aX) + (oKart.y-aY)*(oKart.y-aY);
						if ((fDist2 < 5000) || (fDist2 > aDist2) || isBB || noRoute)
							fSprite.aipoint = -1;
					}
				}
				for (var k=0;k<oPlayers.length;k++)
					fSprite.sprite[k].setState(1-(fSprite.sprite[k].getState()&1));
			}
		},
		checkCollisions: function(fSprite, getId) {
			var oKart = aKarts[getId];
			if (touche_cbleue_aux(oKart.x,oKart.y, fSprite)) {
				if (!friendlyHit(oKart.team, fSprite.team)) {
					var pExplose = fSprite.cooldown < -5 ? 20 : 62;
					handleExplosionHit(getId, pExplose);
				}
			}
		},
		render: function(fSprite,i) {
			if (fSprite.cooldown <= 0) {
				if (!i && (fSprite.size == 1)) {
					var fLoad;
					for (var k=0;k<strPlayer.length;k++) {
						makeSpriteExplode(fSprite,"0",k);
						if (fSprite.sprite[k].div.style.display == "block")
							fLoad = k;
					}
					var cible = -1;
					for (var k=0;k<aKarts.length;k++) {
						if (aKarts[k].id == fSprite.target) {
							cible = k;
							break;
						}
					}
					if (!isOnline && (fLoad != undefined)) {
						fSprite.sprite[fLoad].img.onload = function() {
							bCounting = false;
							fSprite.sprite[fLoad].img.onload = undefined;
							fSprite.size = 8;
							reprendre(false);
							playDistSound(aKarts[cible],"musics/events/boom.mp3",200);
						}
						bCounting = true;
						interruptGame();
					}
					else {
						fSprite.size = 8;
						playDistSound(aKarts[cible],"musics/events/boom.mp3",200);
					}
				}
				fSprite.sprite[i].div.style.opacity = Math.max(1+fSprite.cooldown/10,0);
			}
		},
		"init": function(item) {
			nextBlueShellCooldown = 450;
		}
	},
	"carapace-noire": {
		size: 1,
		sync: [byteType("team"),floatType("x"),floatType("y"),floatType("z"),intType("target"),byteType("cooldown"),shortType("aipoint"),byteType("aimap")],
		fadedelay: 0,
		cooldown0: 15,
		cooldown1: 2,
		move: function(fSprite) {
			var cible = -1;
			if (fSprite.target != -1) {
				for (var k=0;k<aKarts.length;k++) {
					if (aKarts[k].id == fSprite.target) {
						cible = k;
						break;
					}
				}
			}
			const spdMult = 4/3;
			var relSpeed = cappedRelSpeed();
			var relSpeed2 = relSpeed*relSpeed;
			if (fSprite.aipoint == -1) {
				if (fSprite.cooldown > 0) {
					var oKart = aKarts[cible];
					if (oKart) {
						var fMoveX = fSprite.x - oKart.x;
						var fMoveY = fSprite.y - oKart.y;
						var fMove2 = fMoveX*fMoveX + fMoveY*fMoveY;
						var itemBehavior = itemBehaviors["carapace-noire"];
						if (fSprite.cooldown == itemBehavior.cooldown0) {
							var dSpeed = 10*relSpeed * spdMult;
							if (fMove2 > dSpeed*dSpeed) {
								var fNewMove = Math.sqrt(fMove2)/dSpeed;
								fMoveX /= fNewMove;
								fMoveY /= fNewMove;

								for (var k=0;k<oPlayers.length;k++)
									fSprite.sprite[k].setState(1-fSprite.sprite[k].getState());
							}
							else
								fSprite.cooldown--;
						}
						else {
							if (fSprite.cooldown < 5) {
								var maxSpeed2 = 32;
								if (oKart.champi > 0)
									maxSpeed2 = 200;
								else if (oKart.turbodrift)
									maxSpeed2 = 64;
								maxSpeed2 *= relSpeed2*relSpeed2;
								if (fMove2 > maxSpeed2) {
									var fNewMove = Math.sqrt(fMove2/maxSpeed2);
									fMoveX /= fNewMove;
									fMoveY /= fNewMove;
								}
							}
							var r = (fSprite.cooldown-itemBehavior.cooldown1)/(itemBehavior.cooldown0-itemBehavior.cooldown1);
							if (r < 0) r = 0;
							var rX0 = 8, rX = rX0*r, rZ0 = 8, rZ = rZ0*r;
							var theta = 2*Math.PI*r;
							var pTheta = oKart.rotation*Math.PI/180;
							var z0 = (15 + rZ0);
							fSprite.z = z0 - rZ*Math.cos(theta);
							fMoveX -= rX*Math.sin(theta)*Math.cos(pTheta);
							fMoveY += rX*Math.sin(theta)*Math.sin(pTheta);
							for (var k=0;k<oPlayers.length;k++)
								fSprite.sprite[k].setState(Math.round(Math.random()));
							fSprite.cooldown--;
							if (!fSprite.cooldown) {
								for (var k=0;k<oPlayers.length;k++)
									fSprite.sprite[k].setState(0);
							}
						}

						fSprite.x -= fMoveX;
						fSprite.y -= fMoveY;
					}
				}
				else {
					fSprite.z = 0;
					if (isOnline && isControlledByPlayer(fSprite.target) && (fSprite.cooldown < -10))
						fSprite.cooldown = 0;
					fSprite.cooldown--;
					var delLimit = (isOnline&&!isControlledByPlayer(fSprite.target)) ? -70:-10;
					if (fSprite.cooldown < delLimit)
						detruit(fSprite);
				}
			}
			else {
				var isBB = (course == "BB");
				if (!isBB) {
					var aipoints = oMap.aipoints[fSprite.aimap] || [];
					var noRoute = !aipoints.length;
					var dSpeed = 15*relSpeed * spdMult;
					var aX = fSprite.x, aY = fSprite.y;
					while (dSpeed > 0 && !noRoute) {
						var target = aipoints[fSprite.aipoint];
						var dist = Math.hypot(target[0]-fSprite.x, target[1]-fSprite.y);
						if (dist > dSpeed) {
							fSprite.x += (target[0]-fSprite.x)*dSpeed/dist;
							fSprite.y += (target[1]-fSprite.y)*dSpeed/dist;
							dSpeed = 0;
						}
						else {
							dSpeed -= dist;
							fSprite.x = target[0];
							fSprite.y = target[1];
							fSprite.aipoint++;
							if (fSprite.aipoint === aipoints.length)
								fSprite.aipoint = 0;
						}
					}
				}
				if (cible == -1) {
					cible = 0;
					for (var cPlace=aKarts.length;cPlace>0;cPlace--) {
						for (var k=0;k<aKarts.length;k++) {
							if (aKarts[k].place == cPlace && !aKarts[k].loose) {
								if (!friendlyHit(fSprite.team,aKarts[k].team)) {
									cible = k;
									cPlace = 0;
								}
								break;
							}
						}
					}
				}
				var oKart = aKarts[cible];
				var fDist2 = (oKart.x-fSprite.x)*(oKart.x-fSprite.x) + (oKart.y-fSprite.y)*(oKart.y-fSprite.y);
				if ((fDist2 < 20000) || isBB || noRoute) {
					if ((fSprite.target == -1) && (!isOnline || isOwnKart(oKart)) || isBB || noRoute) {
						fSprite.target = oKart.id;
						if (isOnline)
							syncItems.push(fSprite);
					}
					if (fSprite.target != -1) {
						var aDist2 = (oKart.x-aX)*(oKart.x-aX) + (oKart.y-aY)*(oKart.y-aY);
						if ((fDist2 < 5000) || (fDist2 > aDist2) || isBB || noRoute)
							fSprite.aipoint = -1;
					}
				}
				for (var k=0;k<oPlayers.length;k++)
					fSprite.sprite[k].setState(1-fSprite.sprite[k].getState());
			}
		},
		checkCollisions: function(fSprite, getId) {
			var oKart = aKarts[getId];
			if (touche_cbleue_aux(oKart.x,oKart.y, fSprite)) {
				if (!friendlyHit(oKart.team, fSprite.team)) {
					var pExplose = fSprite.cooldown < -5 ? 20 : 62;
					handleExplosionHit(getId, pExplose);
				}
			}
		},
		render: function(fSprite,i) {
			if (fSprite.cooldown <= 0) {
				if (!i && (fSprite.size == 1)) {
					var fLoad;
					for (var k=0;k<strPlayer.length;k++) {
						makeSpriteExplode(fSprite,"D",k);
						if (fSprite.sprite[k].div.style.display == "block")
							fLoad = k;
					}
					var cible = -1;
					for (var k=0;k<aKarts.length;k++) {
						if (aKarts[k].id == fSprite.target) {
							cible = k;
							break;
						}
					}
					if (!isOnline && (fLoad != undefined)) {
						fSprite.sprite[fLoad].img.onload = function() {
							bCounting = false;
							fSprite.sprite[fLoad].img.onload = undefined;
							fSprite.size = 8;
							reprendre(false);
							playDistSound(aKarts[cible],"musics/events/boom.mp3",200);
						}
						bCounting = true;
						interruptGame();
					}
					else {
						fSprite.size = 8;
						playDistSound(aKarts[cible],"musics/events/boom.mp3",200);
					}
				}
				fSprite.sprite[i].div.style.opacity = Math.max(1+fSprite.cooldown/10,0);
			}
		},
		"init": function(item) {
			nextBlueShellCooldown = 450;
		}
	},
	"boomerang": {
		size: 0.85,
		sync: [floatType("x"), floatType("y"), floatType("z"), floatType("vx"), floatType("vy"), intType("owner"), byteType("team"), byteType("throw"), intType("frame"), intType("maxSpeed")],
		fadedelay: 200,
		frminv: true,
		
		MAX_USES: 3,
		FRAME_SLOWDOWN: 5,
		FRAME_BACK: 12,
		FRAME_BACK_Z: 7,
		UPDATE_STEPS: 4,

		move: function(fSprite, ctx) {
			const frameSlowdown = itemBehaviors[fSprite.type].FRAME_SLOWDOWN;
			const frameBack = itemBehaviors[fSprite.type].FRAME_BACK;
			const frameBackZ = itemBehaviors[fSprite.type].FRAME_BACK_Z;
			const steps = itemBehaviors[fSprite.type].UPDATE_STEPS;

			const shouldCollideWalls = fSprite.frame < frameBack || fSprite.throw === 1;
			const isSlowdown = fSprite.frame >= frameSlowdown && fSprite.frame < frameBack && fSprite.throw > 1;
			const isGoBackSender = fSprite.frame >= frameBack && fSprite.throw > 1;

			let speedX, speedY;
			fSprite.frame++;

			// find owner
			const owner = aKarts.find(function(kart) {
				return kart.id === fSprite.owner;
			});

			for (let step = 0; step < steps; step++) {
				collisionFloor = null;
				collisionDecorHit = null;
				collisionItem = fSprite;
				collisionLap = getItemCollisionLap(fSprite);

				// decor & wall collisions
				const relSpeed = cappedRelSpeed();
				const moveX = fSprite.vx * relSpeed / steps;
				const moveY = fSprite.vy * relSpeed / steps;
				const isCollide = !canMoveTo(fSprite.x, fSprite.y, fSprite.z - 2, moveX, moveY);

				// destroy if last throw and second wall hit
				if (isCollide && fSprite.throw === 1 && fSprite.collideFrame !== null && fSprite.frame > fSprite.collideFrame) {
					detruit(fSprite);
					break;
				}

				// wall bounce
				if (shouldCollideWalls && isCollide && !collisionDecorHit) {
					const [ux, uy] = getHorizontality(fSprite.x, fSprite.y, fSprite.z - 2, moveX, moveY);
					const m_u = fSprite.vx * ux + fSprite.vy * uy;
					fSprite.vx = 2 * m_u * ux - fSprite.vx;
					fSprite.vy = 2 * m_u * uy - fSprite.vy;
					fSprite.collideFrame = fSprite.frame;
				}

				// handle teleports
				const tp = inTeleport(fSprite.x, fSprite.y);
				if (tp) {
					fSprite.x = tp[0];
					fSprite.y = tp[1];
					const theta = tp[2] * Math.PI / 2;
					const speed = Math.hypot(fSprite.vx, fSprite.vy);
					fSprite.vx = speed * Math.sin(theta);
					fSprite.vy = speed * Math.cos(theta);
				}

				// slow down after throw
				if (isSlowdown) {
					const friction = Math.pow(0.80, 1 / steps);
					fSprite.vx *= friction;
					fSprite.vy *= friction;
				}

				// go back to sender
				if (isGoBackSender) {
					const speed = fSprite.maxSpeed * (fSprite.frame - frameBack - 1) * 0.2;
					const cappedSpeed = Math.min(speed, cappedRelSpeed() * 18);

					// apply movement
					const angle = Math.atan2(owner.y - fSprite.y, owner.x - fSprite.x);
					speedX = Math.cos(angle) * cappedSpeed;
					speedY = Math.sin(angle) * cappedSpeed;
					fSprite.x += speedX / steps;
					fSprite.y += speedY / steps;

					// height
					if (frameBack - fSprite.frame < fSprite.frame + frameBackZ) {
						let speedZ = (owner.z - fSprite.z) / frameBackZ * 2;
						speedZ = speedZ < 0 ? Math.max(-8, speedZ) : Math.min(8, speedZ);
						fSprite.z += speedZ / steps;
					}
					else
						fSprite.z = owner.z;

					fSprite.z = Math.max(0, fSprite.z);

					if (touche_boomerang_aux({x: owner.x, y: owner.y, z: null}, {x: -speedX, y: -speedY}, fSprite) && step === 0) {
						// give back to owner
						let key;
						if (!owner.arme)
							key = "arme";
						else if (!owner.stash && oDoubleItemsEnabled)
							key = "stash";

						// give back item
						if (key && (owner.tours <= oMap.tours || course === "BB")) {
							owner[key] = "boomerang";
							owner[key === "arme" ? "boomerangArme" : "boomerangStash"] = fSprite.throw - 1;
							owner["roulette" + (key === "arme" ? "" : "2")] = 25;

							if (kartIsPlayer(owner))
								updateObjHud(oPlayers.indexOf(owner));
						}
						
						detruit(fSprite);
					}
				}
				// apply regular movement
				else {
					fSprite.x += fSprite.vx / steps;
					fSprite.y += fSprite.vy / steps;
					speedX = fSprite.vx / steps;
					speedY = fSprite.vy / steps;
				}
				
				// handle override change
				checkItemLap(fSprite, {aPos: [fSprite.x, fSprite.y]});

				// pierce ground items
				if (fSprite.z < 12) {
					while (touche_banane(fSprite.x, fSprite.y, owner.using, speedX, speedY));
					while (touche_cverte(fSprite.x, fSprite.y, owner.using, fSprite.vx, fSprite.vy));
					while (touche_crouge(fSprite.x, fSprite.y, owner.using, fSprite.vx, fSprite.vy));
				}

				// refresh SFX sound
				if (fSprite.sfx) {
					var oPlayer = getPlayerAtScreen(0);
					var distToPlayer = Math.hypot(fSprite.x-oPlayer.x, fSprite.y-oPlayer.y);
					if (fSprite.sfx.volume || distToPlayer < 100) {
						if (distToPlayer < 150)
							fSprite.sfx.volume = Math.min(1, 20/distToPlayer)*vSfx;
						else
							fSprite.sfx.volume = 0;
					}
				}

				// break on explosions / boomerangs
				let oSpriteExcept;
				if (ctx && ctx.onlineSync)
					oSpriteExcept = otherPlayerItems([]);

				const bobombCol = fSprite.z < 12 && touche_bobomb(fSprite.x, fSprite.y, oSpriteExcept, {transparent: true, isBoomerang: true});
				const blueShellCol = fSprite.z < 12 && touche_cbleue(fSprite.x, fSprite.y);
				const boomerangCol = touche_boomerang({x: fSprite.x, y: fSprite.y, z: fSprite.z}, null, [fSprite], null, true, false);

				if (bobombCol || blueShellCol || boomerangCol) {
					if (kartIsPlayer(owner))
						clLocalVars.boomerangBreak = true;

					detruit(fSprite);
				}	
			}

			// last throw: destroy if max lifetime reached
			if (fSprite.frame > 15 * 2.5 && fSprite.throw <= 1)
				detruit(fSprite);

			// sprite animation
			for (let i = 0; i < oPlayers.length; i++)
				fSprite.sprite[i].setState((fSprite.sprite[i].getState() + 1) % 4);
		},

		checkCollisions: function(fSprite, getId) {
			const oKart = aKarts[getId];

			if (oKart === oPlayers[0] || friendlyHit(oKart.team, fSprite.team))
				return;

			const moveDir = kartInstantSpeed(oKart);
			const movement = {
				x: moveDir[0],
				y: moveDir[1]
			};

			if (touche_boomerang_aux({x: oKart.x, y: oKart.y, z: oKart.z}, movement, fSprite))
				handleHardHit(getId);
		},

		init: function(fSprite) {
			fSprite.sfx = playIfShould(oPlayers[0], "musics/events/boomerang.mp3");
			if (fSprite.sfx) {
				fSprite.sfx.volume = 0;
				fSprite.sfx.loop = true;
			}
		},

		del: function(fSprite) {
			removeIfExists(fSprite.sfx);
		}
	}
}
var itemTypes = ["banane","fauxobjet","carapace","bobomb","poison","carapace-rouge","carapace-bleue","carapace-noire","eclair","bloops","pow","champi","etoile","boomerang"];
var items = {};
