var oPlanDiv,oPlanDiv2, oPlanCtn,oPlanCtn2, oPlanImg,oPlanImg2;

var oPlanWidth, oPlanSize, oPlanRealSize, oCharWidth, oObjWidth, oCoinWidth, oExpWidth, oExpBWidth;
var oPlanWidth2, oPlanSize2, oCharWidth2, oObjWidth2, oCoinWidth2, oExpWidth2, oExpBWidth2;
var oCharRatio, oPlanRatio;
var oPlanCharacters = new Array(), oPlanObjects = new Array(), oPlanCoins = new Array(), oPlanPoisons = new Array(), oPlanDecor = {}, oPlanAssets = {}, oPlanSea,
	oPlanFauxObjets = new Array(), oPlanBananes = new Array(), oPlanBobOmbs = new Array(), oPlanChampis = new Array(), oPlanEtoilesDrop = new Array(), oPlanBoomerangs = new Array(),
	oPlanCarapaces = new Array(), oPlanCarapacesRouges = new Array(), oPlanCarapacesBleues = new Array(), oPlanCarapacesNoires = new Array(),
	oPlanEtoiles = new Array(), oPlanMegas = new Array(), oPlanBillballs = new Array(), oPlanTeams = new Array();
var oPlanCharacters2 = new Array(), oPlanObjects2 = new Array(), oPlanCoins2 = new Array(), oPlanDecor2 = {}, oPlanAssets2 = {}, oPlanSea2,
	oPlanFauxObjets2 = new Array(), oPlanBananes2 = new Array(), oPlanBobOmbs2 = new Array(), oPlanPoisons2 = new Array(), oPlanChampis2 = new Array(), oPlanEtoilesDrop2 = new Array(), oPlanBoomerangs2 = new Array(),
	oPlanCarapaces2 = new Array(), oPlanCarapacesRouges2 = new Array(), oPlanCarapacesBleues2 = new Array(), oPlanCarapacesNoires2 = new Array(),
	oPlanEtoiles2 = new Array(), oPlanMegas2 = new Array(), oPlanBillballs2 = new Array(), oPlanTeams2 = new Array();
var customDecorFetchHandlers = [{plan:oPlanDecor,list:{}},{plan:oPlanDecor2,list:{}}];
var planDecorLayers = [{plan:oPlanDecor},{plan:oPlanDecor2}];

function posImg(elt, eltX,eltY,eltR, eltW, mapW) {
	return posImgRel(elt, eltX,eltY,eltR, eltW, mapW, 0,0);
}
function posImgRel(elt, eltX,eltY,eltR, eltW, mapW, relX,relY) {
	if (bSelectedMirror) {
		eltX = oMap.w - eltX;
		eltR = -eltR;
	}
	var fRelX = eltX/oPlanRealSize, fRelY = eltY/oPlanRealSize;
	var posX = Math.round(relX)+Math.round(mapW*fRelX - eltW/2), posY = Math.round(relY)+Math.round(mapW*fRelY - eltW/2), rotation = Math.round(180-eltR);
	elt.planPos = [posX,posY,rotation];
	elt.style.transform = elt.style.WebkitTransform = elt.style.MozTransform = "translate("+ posX +"px, "+ posY +"px) rotate("+ rotation +"deg)";
	return elt;
}

// Minimap icons of static decors are drawn on one canvas: hundreds of <img> icons get repainted every frame.
// The <img> elements stay off-DOM as the icons' model, so the code that updates them is unchanged.
function getPlanDecorLayer(iPlanDecor, iPlanCtn) {
	var layer = planDecorLayers.find(function(l) {return l.plan === iPlanDecor});
	if (!layer.canvas) {
		layer.canvas = document.createElement("canvas");
		layer.canvas.className = "pixelated";
		layer.canvas.style.position = "absolute";
		iPlanCtn.appendChild(layer.canvas);
		layer.types = [];
		layer.dirty = true;
		layer.markDirty = function() {
			layer.dirty = true;
		};
		layer.observer = new MutationObserver(layer.markDirty);
	}
	return layer;
}
function createPlanDecorIcon(layer, src, eltW) {
	var res = document.createElement("img");
	res.addEventListener("load", layer.markDirty);
	res.addEventListener("error", layer.markDirty);
	res.src = "images/map_icons/"+ src +".png";
	res.style.width = eltW+"px";
	layer.observer.observe(res, {attributes:true, attributeFilter:["src","style"]});
	return res;
}
function drawPlanDecorLayers() {
	for (var i=0;i<planDecorLayers.length;i++) {
		var layer = planDecorLayers[i];
		if (!layer.canvas) continue;
		if (layer.observer.takeRecords().length)
			layer.dirty = true;
		if (layer.dirty)
			drawPlanDecorLayer(layer);
	}
}
function drawPlanDecorLayer(layer) {
	layer.dirty = false;
	var icons = [];
	var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
	for (var i=0;i<layer.types.length;i++) {
		var elts = layer.plan[layer.types[i]];
		for (var j=0;j<elts.length;j++) {
			var elt = elts[j];
			if (!elt.planPos || (elt.style.display === "none") || !elt.complete || !elt.naturalWidth)
				continue;
			var w = parseFloat(elt.style.width) || elt.naturalWidth;
			var h = parseFloat(elt.style.height) || w*elt.naturalHeight/elt.naturalWidth;
			var cX = elt.planPos[0] + w/2, cY = elt.planPos[1] + h/2;
			var r = Math.hypot(w,h)/2;
			minX = Math.min(minX, cX-r);
			minY = Math.min(minY, cY-r);
			maxX = Math.max(maxX, cX+r);
			maxY = Math.max(maxY, cY+r);
			icons.push([elt, cX,cY, w,h, elt.planPos[2]]);
		}
	}
	var canvas = layer.canvas;
	if (!icons.length) {
		canvas.width = canvas.height = 0;
		return;
	}
	var left = Math.floor(minX), top = Math.floor(minY);
	var cssW = Math.ceil(maxX) - left, cssH = Math.ceil(maxY) - top;
	var dpr = window.devicePixelRatio || 1;
	canvas.width = Math.round(cssW*dpr);
	canvas.height = Math.round(cssH*dpr);
	canvas.style.left = left +"px";
	canvas.style.top = top +"px";
	canvas.style.width = cssW +"px";
	canvas.style.height = cssH +"px";
	var ctx = canvas.getContext("2d");
	ctx.imageSmoothingEnabled = false;
	ctx.setTransform(canvas.width/cssW,0,0,canvas.height/cssH, 0,0);
	ctx.translate(-left,-top);
	for (var i=0;i<icons.length;i++) {
		var icon = icons[i];
		ctx.save();
		ctx.translate(icon[1],icon[2]);
		ctx.rotate(icon[5]*Math.PI/180);
		ctx.drawImage(icon[0], -icon[3]/2,-icon[4]/2, icon[3],icon[4]);
		ctx.restore();
	}
}
var oTeamColors = {
	primary: ["blue","red","green","#db1","#f80","magenta"],
	secondary: ["#ccf", "#fcc", "#cfc", "#ff8", "#fc8", "#f9f"],
	light: ["#69f", "#f96", "#9f6", "#ff7", "#fa4", "#f8f"],
	dark: ["navy","brown","#030","#330","#630","#303"],
	contrast: ["#abf", "#fba", "#bfa", "#eea", "#fd9", "#ebe"],
	name: [toLanguage("Blue","Bleue"),toLanguage("Red","Rouge"),toLanguage("Green","Verte"),toLanguage("Yellow","Jaune"),toLanguage("Orange","Orange"),toLanguage("Magenta","Magenta")],
	name2: [toLanguage("blue","bleu"),toLanguage("red","rouge"),toLanguage("green","vert"),toLanguage("yellow","jaune"),toLanguage("orange","orange"),toLanguage("magenta","magenta")]
}
var cTeamColors = oTeamColors;
function setPlanPos(frameState, lMap) {
	var oPlayer = frameState.players[0];
	if (oSpecCam)
		oPlayer = frameState.karts[oSpecCam.playerId];
	if (oPlayer.teleport > 3 || oPlayer.tombe > 10) return;
	var frameItems = frameState.items;
	var oCamera = oPlayer;
	if (oSpecCam)
		oCamera = oSpecCam.pos;
	var fRotation = Math.round(oCamera.rotation-180);
	if (bSelectedMirror)
		fRotation = -fRotation;
	var fCosR = direction(1,fRotation), fSinR = direction(0,fRotation);
	function createObject(src, eltW, iPlanCtn, before) {
		var res = document.createElement("img");
		res.src = "images/map_icons/"+ src +".png";
		res.style.position = "absolute";
		res.style.width = eltW+"px";
		res.className = "pixelated";
		iPlanCtn.insertBefore(res, before||null);
		return res;
	}
	function setObject(elt, eltX,eltY, eltW,mapW, iTeam,hallowSize) {
		posImg(elt, eltX,eltY,oCamera.rotation, eltW,mapW);
		if ((iTeam >= 0) && (elt.team != iTeam)) {
			var iColor = cTeamColors.primary[iTeam];
			elt.team = iTeam;
			elt.style.background = "radial-gradient(ellipse at center, "+ iColor +" 0%,transparent "+hallowSize+"%)";
		}
		return elt;
	}
	function syncObjects(elts,objs,src, eltW,iPlanCtn, iPlanLayer) {
		if (elts.length != objs.length) {
			while (elts.length < objs.length)
				elts.push(iPlanLayer ? createPlanDecorIcon(iPlanLayer, src, eltW) : createObject(src, eltW,iPlanCtn));
			while (elts.length > objs.length) {
				if (iPlanLayer)
					iPlanLayer.dirty = true;
				else
					iPlanCtn.removeChild(elts[0]);
				elts.shift();
			}
		}
	}
	var fRelX = oCamera.x/oPlanRealSize, fRelY = oCamera.y/oPlanRealSize;
	if (bSelectedMirror)
		fRelX = 1-fRelX;
	oPlanCtn.style.transform = oPlanCtn.style.WebkitTransform = oPlanCtn.style.MozTransform = "translate("+ -Math.round(oPlanSize*(fRelX*fCosR - fRelY*fSinR) - oPlanWidth/2) +"px, "+ -Math.round(oPlanSize*(fRelX*fSinR + fRelY*fCosR) - oPlanWidth/2) +"px) rotate("+ fRotation +"deg)";

	function setAssetPos(iPlanAssets,iPlanCtn,iPlanSize,iPlanObjects) {
		for (var type in iPlanAssets) {
			if (lMap[type]) {
				if (iPlanAssets[type].length < lMap[type].length) {
					for (var i=iPlanAssets[type].length;i<lMap[type].length;i++) {
						var pointer = lMap[type][i];
						var iAssetWidth = pointer[1][2]*iPlanSize/lMap.w, iAssetHeight = pointer[1][3]*iPlanSize/lMap.w;
						var img = createObject(pointer[0].src, iAssetWidth,iPlanCtn, iPlanObjects[0]);
						var customData = pointer[0].custom;
						if (customData) {
							img.src = "images/map_icons/empty.png";
							(function(img,type) {
								getCustomDecorData(customData, function(res) {
									if (res.map)
										img.src = res.map;
									else
										img.style.display = "none";
									var newW, newH;
									switch (type) {
									case "flippers":
									case "pointers":
										newH = res.size.hd.h;
										break;
									case "oils":
										newW = res.size.hd.w;
										newH = res.size.hd.h;
										break;
									default:
										return;
									}
									if (newW) {
										iAssetWidth = newW*iPlanSize/lMap.w;
										img.style.width = iAssetWidth +"px";
									}
									if (newH) {
										iAssetHeight = newH*iPlanSize/lMap.w;
										img.style.height = iAssetHeight +"px";
									}
								});
							})(img,type);
						}
						img.style.height = iAssetHeight+"px";
						var oX = pointer[2][0], oY = pointer[2][1];
						if (bSelectedMirror) {
							oX = 1-oX;
							var oDiv = document.createElement("div");
							oDiv.style.position = "absolute";
							oDiv.style.display = "flex";
							img.style.position = "static";
							img.className = "mirrored";
							oDiv.appendChild(img);
							iPlanCtn.appendChild(oDiv);
							img = oDiv;
						}
						img.style.transformOrigin = img.style.WebkitTransformOrigin = img.style.MozTransformOrigin = Math.round(oX*100)+"% "+Math.round(oY*100)+"%";
						iPlanAssets[type].push(img);
					}
				}
				for (var i=0;i<lMap[type].length;i++) {
					var pointer = lMap[type][i];
					var iAssetWidth = pointer[1][2]*iPlanSize/lMap.w;
					posImg(iPlanAssets[type][i], pointer[1][0]+pointer[1][2]*(0.5-pointer[2][0]),pointer[1][1]+pointer[1][2]/2-pointer[1][3]*pointer[2][1],Math.round((Math.PI-pointer[2][2])*180/Math.PI), iAssetWidth,iPlanSize);
				}
			}
		}
	}
	setAssetPos(oPlanAssets,oPlanCtn,oPlanSize,oPlanObjects);
	setAssetPos(oPlanAssets2,oPlanCtn2,oPlanSize2,oPlanObjects2);

	function setSeaPos(iPlanSea,iPlanSize) {
		var oViewContext = iPlanSea.getContext("2d");
		oViewContext.clearRect(0, 0, iPlanSea.width, iPlanSea.height);
		lMap.sea.render(oViewContext,[0,0],iPlanSize/lMap.w);
	}
	if (lMap.sea) {
		setSeaPos(oPlanSea,oPlanSize);
		setSeaPos(oPlanSea2,oPlanSize2);
	}

	function setKartsPos(iPlanCharacters, iCharWidth, iMapW) {
		for (var i=0;i<frameState.karts.length;i++) {
			var oKart = frameState.karts[i];
			var updatePos = true;
			if (oKart.ref.loose) {
				if ((isOnline && !finishing) || (oKart == oPlayer))
					iPlanCharacters[i].style.opacity = 0.25;
				else {
					iPlanCharacters[i].style.display = "none";
					if (iTeamPlay && (iCharWidth==oCharWidth)) {
						oPlanTeams[i].style.display = "none";
						oPlanTeams2[i].style.display = "none";
					}
					updatePos = false;
				}
			}
			if (updatePos) {
				var iCharR = oKart.ref.billball ? 1.5:oKart.size;
				var iCharW = Math.round(iCharWidth*iCharR);
				iPlanCharacters[i].style.width = iCharW +"px";
				posImg(iPlanCharacters[i], oKart.x,oKart.y,oKart.rotation-oKart.tourne*360/21, iCharW, iMapW);
				if (iTeamPlay && (iCharWidth==oCharWidth)) {
					var iCharW2 = Math.round(oCharWidth2*iCharR);
					var iTeamW = Math.round(oTeamWidth*iCharR);
					var iTeamW2 = Math.round(oTeamWidth2*iCharR);
					posImgRel(oPlanTeams[i],oKart.x,oKart.y, Math.round(oCamera.rotation), iCharW,oPlanSize, (iCharW-iTeamW)/2,(iCharW-iTeamW)/2);
					oPlanTeams[i].style.width = iTeamW +"px";
					oPlanTeams[i].style.height = iTeamW +"px";
					posImgRel(oPlanTeams2[i],oKart.x,oKart.y, Math.round(oCamera.rotation), iCharW2,oPlanSize2, (iCharW2-iTeamW2)/2,(iCharW2-iTeamW2)/2);
					oPlanTeams2[i].style.width = iTeamW2 +"px";
					oPlanTeams2[i].style.height = iTeamW2 +"px";
				}
			}
		}
	}
	setKartsPos(oPlanCharacters, oCharWidth, oPlanSize);
	setKartsPos(oPlanCharacters2, oCharWidth2, oPlanSize2);

	var frameStateArme = (frameState.arme && (frameState.arme[0])) || null;
	function setObjPos(iPlanObjects,iObjWidth,iPlanSize) {
		for (var i=0;i<lMap.arme.length;i++) {
			if (lMap.arme[i][2].active)
				iPlanObjects[i].style.display = "block";
			else
				iPlanObjects[i].style.display = "none";
			if (lMap.arme[i][3] != null) {
				var fArme = frameStateArme && frameStateArme[i];
				var aX = fArme ? fArme.x : lMap.arme[i][0];
				var aY = fArme ? fArme.y : lMap.arme[i][1];
				posImg(iPlanObjects[i], aX,aY,180, iObjWidth, iPlanSize);
			}
		}
	}
	setObjPos(oPlanObjects,oObjWidth,oPlanSize);
	setObjPos(oPlanObjects2,oObjWidth2,oPlanSize2);

	function setCoinPos(iPlanCoins,iObjWidth,iPlanCtn,iPlanSize) {
		if (iPlanCoins.length != lMap.coins.length) {
			syncObjects(iPlanCoins,lMap.coins,"coin", iObjWidth,iPlanCtn);
			for (var i=0;i<iPlanCoins.length;i++)
				posImg(iPlanCoins[i], lMap.coins[i].x,lMap.coins[i].y,Math.round(oCamera.rotation), iObjWidth, iPlanSize);
		}
	}
	if (lMap.coins) {
		setCoinPos(oPlanCoins,oCoinWidth,oPlanCtn,oPlanSize);
		setCoinPos(oPlanCoins2,oCoinWidth2,oPlanCtn2,oPlanSize2);
	}

	function setDecorPos(iPlanDecor,iObjWidth,iPlanCtn,iPlanSize) {
		var iFetchHandler = customDecorFetchHandlers.find(function(h) {return h.plan === iPlanDecor}).list || {};
		for (var type in decorBehaviors)
			decorBehaviors[type].ctx.lMap = lMap;
		var frameStateDecor = frameState.decor[0];
		for (var type in frameStateDecor) {
			var frameDecorType = frameStateDecor[type];
			var decorBehavior = decorBehaviors[type];
			var decorExtra = getDecorExtra(decorBehavior);
			var customDecor = decorExtra.custom;
			if (!decorBehavior.hidden) {
				if ((frameDecorType.length!=iPlanDecor[type].length) || decorBehavior.movable) {
					var tObjWidth = iObjWidth;
					if (decorBehavior.size_ratio) tObjWidth *= decorBehavior.size_ratio.w;
					var iPlanLayer = null;
					if (!decorBehavior.movable) {
						iPlanLayer = getPlanDecorLayer(iPlanDecor, iPlanCtn);
						if (iPlanLayer.types.indexOf(type) === -1)
							iPlanLayer.types.push(type);
					}
					syncObjects(iPlanDecor[type],frameDecorType,type, tObjWidth,iPlanCtn, iPlanLayer);
					if (customDecor && (iFetchHandler[type] !== iPlanDecor[type].length)) {
						iFetchHandler[type] = iPlanDecor[type].length;
						for (var i=0;i<iPlanDecor[type].length;i++) {
							var iDecor = iPlanDecor[type][i];
							iDecor.src = "images/map_icons/empty.png";
						}
						(function(type,decorBehavior,frameDecorType,iPlanLayer) {
							getCustomDecorData(customDecor, function(res) {
								tObjWidth = iObjWidth*decorBehavior.size_ratio.w;
								syncObjects(iPlanDecor[type],frameDecorType,type, tObjWidth,iPlanCtn, iPlanLayer);
								for (var i=0;i<iPlanDecor[type].length;i++) {
									var iDecor = iPlanDecor[type][i];
									if (res.map) {
										iDecor.style.display = "";
										iDecor.src = res.map;
									}
									else {
										iDecor.removeAttribute("src");
										iDecor.style.display = "none";
									}
									iDecor.style.width = tObjWidth +"px";
								}
							});
						})(type,decorBehavior,frameDecorType,iPlanLayer);
					}
					var rotatable = decorBehavior.rotatable;
					var relY;
					if (rotatable) {
						var iPlanDecor0 = iPlanDecor[type][0];
						if (iPlanDecor0 && iPlanDecor0.naturalWidth)
							relY = Math.round(tObjWidth*(iPlanDecor0.naturalWidth-iPlanDecor0.naturalHeight)/(2*iPlanDecor0.naturalWidth));
					}
					for (var i=0;i<frameDecorType.length;i++) {
						if (rotatable)
							posImgRel(iPlanDecor[type][i], frameDecorType[i].x,frameDecorType[i].y,Math.round(frameDecorType[i].ref[4]), tObjWidth,iPlanSize, 0,relY);
						else
							setObject(iPlanDecor[type][i],frameDecorType[i].x,frameDecorType[i].y, tObjWidth,iPlanSize);
					}
				}
			}
		}
	}
	setDecorPos(oPlanDecor, oObjWidth, oPlanCtn, oPlanSize);
	setDecorPos(oPlanDecor2, oObjWidth2, oPlanCtn2, oPlanSize2);
	drawPlanDecorLayers();

	syncObjects(oPlanFauxObjets,frameItems["fauxobjet"],"objet", oObjWidth,oPlanCtn);
	syncObjects(oPlanFauxObjets2,frameItems["fauxobjet"],"objet", oObjWidth2,oPlanCtn2);
	for (var i=0;i<frameItems["fauxobjet"].length;i++) {
		var fauxobjet = frameItems["fauxobjet"][i];
		setObject(oPlanFauxObjets[i],fauxobjet.x,fauxobjet.y, oObjWidth,oPlanSize, fauxobjet.ref.team,200);
		setObject(oPlanFauxObjets2[i],fauxobjet.x,fauxobjet.y, oObjWidth2,oPlanSize2, fauxobjet.ref.team,200);
		oPlanFauxObjets[i].style.zIndex = oPlanFauxObjets2[i].style.zIndex = 2;
	}
	syncObjects(oPlanBananes,frameItems["banane"],"banane", oObjWidth,oPlanCtn);
	syncObjects(oPlanBananes2,frameItems["banane"],"banane", oObjWidth2,oPlanCtn2);
	for (var i=0;i<frameItems["banane"].length;i++) {
		var banane = frameItems["banane"][i];
		setObject(oPlanBananes[i],banane.x,banane.y, oObjWidth,oPlanSize, banane.ref.team,100);
		setObject(oPlanBananes2[i],banane.x,banane.y, oObjWidth2,oPlanSize2, banane.ref.team,100);
		oPlanBananes[i].style.zIndex = oPlanBananes2[i].style.zIndex = 2;
	}
	syncObjects(oPlanPoisons,frameItems["poison"],"poison", oObjWidth,oPlanCtn);
	syncObjects(oPlanPoisons2,frameItems["poison"],"poison", oObjWidth2,oPlanCtn2);
	for (var i=0;i<frameItems["poison"].length;i++) {
		var poison = frameItems["poison"][i];
		setObject(oPlanPoisons[i],poison.x,poison.y, oObjWidth,oPlanSize, poison.ref.team,100);
		setObject(oPlanPoisons2[i],poison.x,poison.y, oObjWidth2,oPlanSize2, poison.ref.team,100);
		oPlanPoisons[i].style.zIndex = oPlanPoisons2[i].style.zIndex = 2;
	}
	syncObjects(oPlanChampis,frameItems["champi"],"champi", oObjWidth,oPlanCtn);
	syncObjects(oPlanChampis2,frameItems["champi"],"champi", oObjWidth2,oPlanCtn2);
	for (var i=0;i<frameItems["champi"].length;i++) {
		var champi = frameItems["champi"][i];
		setObject(oPlanChampis[i],champi.x,champi.y, oObjWidth,oPlanSize, -1,100);
		setObject(oPlanChampis2[i],champi.x,champi.y, oObjWidth2,oPlanSize2, -1,100);
		oPlanChampis[i].style.zIndex = oPlanChampis2[i].style.zIndex = 2;
	}
	syncObjects(oPlanEtoilesDrop,frameItems["etoile"],"etoile", oObjWidth,oPlanCtn);
	syncObjects(oPlanEtoilesDrop2,frameItems["etoile"],"etoile", oObjWidth2,oPlanCtn2);
	for (var i=0;i<frameItems["etoile"].length;i++) {
		var etoile = frameItems["etoile"][i];
		setObject(oPlanEtoilesDrop[i],etoile.x,etoile.y, oObjWidth,oPlanSize, -1,100);
		setObject(oPlanEtoilesDrop2[i],etoile.x,etoile.y, oObjWidth2,oPlanSize2, -1,100);
		oPlanEtoilesDrop[i].style.zIndex = oPlanEtoilesDrop2[i].style.zIndex = 2;
	}
	syncObjects(oPlanBoomerangs,frameItems["boomerang"],"boomerang", oObjWidth,oPlanCtn);
	syncObjects(oPlanBoomerangs2,frameItems["boomerang"],"boomerang", oObjWidth2,oPlanCtn2);
	for (var i=0;i<frameItems["boomerang"].length;i++) {
		var boomerang = frameItems["boomerang"][i];
		setObject(oPlanBoomerangs[i],boomerang.x,boomerang.y, oObjWidth,oPlanSize, boomerang.ref.team,100);
		setObject(oPlanBoomerangs2[i],boomerang.x,boomerang.y, oObjWidth2,oPlanSize2, boomerang.ref.team,100);
		oPlanBoomerangs[i].style.zIndex = oPlanBoomerangs2[i].style.zIndex = 2;
	}

	function getExplosionSrc(src,team,defaultTeam) {
		if (team != -1)
			src += team;
		else
			src += defaultTeam;
		return "images/map_icons/"+src+".png";
	}

	function setBobombPos(iPlanBobOmbs, iObjWidth,iPlanCtn, iPlanSize, iExpWidth) {
		syncObjects(iPlanBobOmbs,frameItems["bobomb"],"bobomb", iObjWidth,iPlanCtn);
		for (var i=0;i<frameItems["bobomb"].length;i++) {
			var bobomb = frameItems["bobomb"][i];
			if (bobomb.ref.cooldown <= 0) {
				posImg(iPlanBobOmbs[i], bobomb.x,bobomb.y,Math.round(oCamera.rotation), iExpWidth,iPlanSize).src = getExplosionSrc("explosion",bobomb.ref.team,"");
				iPlanBobOmbs[i].style.width = iExpWidth +"px";
				iPlanBobOmbs[i].style.opacity = Math.max(1+bobomb.ref.cooldown/10, 0);
				iPlanBobOmbs[i].style.background = "";
			}
			else
				setObject(iPlanBobOmbs[i],bobomb.x,bobomb.y, iObjWidth,iPlanSize, bobomb.ref.team,100).style.zIndex = 2;
		}
	}
	setBobombPos(oPlanBobOmbs, oObjWidth,oPlanCtn, oPlanSize, oExpWidth);
	setBobombPos(oPlanBobOmbs2, oObjWidth2,oPlanCtn2, oPlanSize2, oExpWidth2);

	syncObjects(oPlanCarapaces,frameItems["carapace"],"carapace", oObjWidth,oPlanCtn);
	syncObjects(oPlanCarapaces2,frameItems["carapace"],"carapace", oObjWidth2,oPlanCtn2);
	for (var i=0;i<frameItems["carapace"].length;i++) {
		var carapace = frameItems["carapace"][i];
		setObject(oPlanCarapaces[i],carapace.x,carapace.y, oObjWidth,oPlanSize, carapace.ref.team,200);
		setObject(oPlanCarapaces2[i],carapace.x,carapace.y, oObjWidth2,oPlanSize2, carapace.ref.team,200).style.zIndex = 2;
	}

	syncObjects(oPlanCarapacesRouges,frameItems["carapace-rouge"],"carapace-rouge", oObjWidth,oPlanCtn);
	syncObjects(oPlanCarapacesRouges2,frameItems["carapace-rouge"],"carapace-rouge", oObjWidth2,oPlanCtn2);
	for (var i=0;i<frameItems["carapace-rouge"].length;i++) {
		var carapaceRouge = frameItems["carapace-rouge"][i];
		setObject(oPlanCarapacesRouges[i],carapaceRouge.x,carapaceRouge.y, oObjWidth,oPlanSize, carapaceRouge.ref.team,200);
		setObject(oPlanCarapacesRouges2[i],carapaceRouge.x,carapaceRouge.y, oObjWidth2,oPlanSize2, carapaceRouge.ref.team,200).style.zIndex = 2;
		if (carapaceRouge.ref.owner)
			oPlanCarapacesRouges[i].style.zIndex = 2;
	}

	function setCarapacesBleuesPos(iPlanCarapacesBleues, iObjWidth,iPlanSize,iExpWidth,iPlanCtn) {
		syncObjects(iPlanCarapacesBleues,frameItems["carapace-bleue"],"carapace-bleue",iObjWidth,iPlanCtn);
		for (var i=0;i<frameItems["carapace-bleue"].length;i++) {
			var carapaceBleue = frameItems["carapace-bleue"][i];
			if (carapaceBleue.ref.cooldown <= 0) {
				posImg(iPlanCarapacesBleues[i], carapaceBleue.x,carapaceBleue.y,Math.round(oCamera.rotation), iExpWidth,iPlanSize).src = getExplosionSrc("explosion",carapaceBleue.ref.team,"0");
				iPlanCarapacesBleues[i].style.width = iExpWidth +"px";
				iPlanCarapacesBleues[i].style.opacity = Math.max(1+carapaceBleue.ref.cooldown/10, 0);
				iPlanCarapacesBleues[i].style.background = "";
			}
			else
				setObject(iPlanCarapacesBleues[i],carapaceBleue.x,carapaceBleue.y, iObjWidth,iPlanSize, carapaceBleue.ref.team,200).style.zIndex = 2;
		}
	}
	setCarapacesBleuesPos(oPlanCarapacesBleues, oObjWidth,oPlanSize,oExpBWidth,oPlanCtn);
	setCarapacesBleuesPos(oPlanCarapacesBleues2, oObjWidth2,oPlanSize2,oExpBWidth2,oPlanCtn2);

	function setCarapacesNoiresPos(iPlanCarapacesBleues, iObjWidth,iPlanSize,iExpWidth,iPlanCtn) {
		syncObjects(iPlanCarapacesBleues,frameItems["carapace-noire"],"carapace-noire",iObjWidth,iPlanCtn);
		for (var i=0;i<frameItems["carapace-noire"].length;i++) {
			var carapaceNoire = frameItems["carapace-noire"][i];
			if (carapaceNoire.ref.cooldown <= 0) {
				posImg(iPlanCarapacesBleues[i], carapaceNoire.x,carapaceNoire.y,Math.round(oCamera.rotation), iExpWidth,iPlanSize).src = getExplosionSrc("explosion",carapaceNoire.ref.team,"D");
				iPlanCarapacesBleues[i].style.width = iExpWidth +"px";
				iPlanCarapacesBleues[i].style.opacity = Math.max(1+carapaceNoire.ref.cooldown/10, 0);
				iPlanCarapacesBleues[i].style.background = "";
			}
			else
				setObject(iPlanCarapacesBleues[i],carapaceNoire.x,carapaceNoire.y, iObjWidth,iPlanSize, carapaceNoire.ref.team,200).style.zIndex = 2;
		}
	}
	setCarapacesNoiresPos(oPlanCarapacesNoires, oObjWidth,oPlanSize,oExpBWidth,oPlanCtn);
	setCarapacesNoiresPos(oPlanCarapacesNoires2, oObjWidth2,oPlanSize2,oExpBWidth2,oPlanCtn2);

	var oStars = new Array(), oMegas = new Array(), oBillBalls = new Array();
	for (var i=0;i<frameState.karts.length;i++) {
		var oKart = frameState.karts[i];
		if (oKart.ref.etoile)
			oStars.push(oKart);
		else if (oKart.ref.megachampi)
			oMegas.push(oKart);
		else if (oKart.ref.billball)
			oBillBalls.push(oKart);
	}
	syncObjects(oPlanEtoiles,oStars,"etoile", oObjWidth,oPlanCtn);
	syncObjects(oPlanEtoiles2,oStars,"etoile", oObjWidth2,oPlanCtn2);
	for (var i=0;i<oStars.length;i++) {
		setObject(oPlanEtoiles[i],oStars[i].x,oStars[i].y, oObjWidth,oPlanSize);
		setObject(oPlanEtoiles2[i],oStars[i].x,oStars[i].y, oStarWidth2,oPlanSize2).style.width = oStarWidth2+"px";
		oPlanEtoiles[i].style.zIndex = oPlanEtoiles2[i].style.zIndex = 2;
	}
	syncObjects(oPlanMegas,oMegas,"megachampi", oObjWidth,oPlanCtn);
	syncObjects(oPlanMegas2,oMegas,"megachampi", oObjWidth2,oPlanCtn2);
	for (var i=0;i<oMegas.length;i++) {
		setObject(oPlanMegas[i],oMegas[i].x,oMegas[i].y, oMegaWidth,oPlanSize).style.width = oMegaWidth+"px";
		setObject(oPlanMegas2[i],oMegas[i].x,oMegas[i].y, oMegaWidth2,oPlanSize2).style.width = oMegaWidth2+"px";
		oPlanMegas[i].style.zIndex = oPlanMegas2[i].style.zIndex = 2;
	}
	syncObjects(oPlanBillballs,oBillBalls,"billball", oObjWidth,oPlanCtn);
	syncObjects(oPlanBillballs2,oBillBalls,"billball", oObjWidth2,oPlanCtn2);
	for (var i=0;i<oBillBalls.length;i++) {
		posImg(oPlanBillballs[i],oBillBalls[i].x,oBillBalls[i].y, Math.round(oCamera.rotation), oBBWidth,oPlanSize).style.width = oBBWidth +"px";
		posImg(oPlanBillballs2[i],oBillBalls[i].x,oBillBalls[i].y, Math.round(oCamera.rotation), oBBWidth2,oPlanSize2).style.width = oBBWidth2 +"px";
		oPlanBillballs[i].style.zIndex = oPlanBillballs2[i].style.zIndex = 2;
	}
}
function initPlan(lMap) {
	oPlanWidth = Math.round(iScreenScale*19.4);
	oPlanWidth2 = (lMap.w>=lMap.h) ? oPlanWidth : oPlanWidth*(lMap.w/lMap.h);
	var oPlanHeight2 = (lMap.w<=lMap.h) ? oPlanWidth : oPlanWidth*(lMap.h/lMap.w);
	if (lMap.iW && lMap.iH) {
		var mapRatio = Math.min(lMap.w/lMap.iW,lMap.h/lMap.iH);
		oPlanWidth2 *= mapRatio;
		oPlanHeight2 *= mapRatio;
	}
	oPlanWidth2 = Math.round(oPlanWidth2);
	oPlanHeight2 = Math.round(oPlanHeight2);
	oPlanSize = iScreenScale*59;
	oPlanSize2 = oPlanWidth2;
	oPlanRealSize = lMap.w;
	oCharRatio = 0.8;
	oPlanRatio = 0.5;

	oPlanDiv = document.createElement("div");
	oPlanDiv.className = "mkplan mkplanzoom";
	oPlanDiv.style.backgroundColor = "rgb("+ lMap.bgcolor +")";
	oPlanDiv.style.left = (15 + iScreenScale*iWidth) +"px";
	oPlanDiv.style.top = "9px";
	oPlanDiv.style.width = oPlanWidth +"px";
	oPlanDiv.style.height = oPlanWidth +"px";

	oPlanDiv2 = document.createElement("div");
	oPlanDiv2.className = "mkplan mkplanfull";
	oPlanDiv2.style.backgroundColor = "rgb("+ lMap.bgcolor +")";
	oPlanDiv2.style.width = oPlanWidth +"px";
	oPlanDiv2.style.height = oPlanWidth +"px";

	oPlanCtn = document.createElement("div");
	oPlanCtn.style.position = "absolute";
	oPlanCtn.style.transformOrigin = oPlanCtn.style.WebkitTransformOrigin = oPlanCtn.style.MozTransformOrigin = "left";

	oPlanCtn2 = document.createElement("div");
	oPlanCtn2.style.position = "absolute";
	oPlanCtn2.style.left = Math.round((oPlanWidth-oPlanWidth2)/2) +"px";
	oPlanCtn2.style.top = Math.round((oPlanWidth-oPlanHeight2)/2) +"px";
	oPlanCtn2.style.width = oPlanWidth2 +"px";
	oPlanCtn2.style.height = oPlanHeight2 +"px";

	function drawPlanImg(oPlanCanvas) {
		var ctx = oPlanCanvas.getContext("2d");
		ctx.imageSmoothingQuality = "high";
		ctx.drawImage(oMapImg, 0,0, oPlanSize,oPlanHeight);
	}
	var oMapImg = lMap.mapImg;
	if (oMapImg.src) {
		oPlanImg = document.createElement("img");
		oPlanImg.src = oMapImg._originalSrc || oMapImg.src;
		oPlanImg.style.width = oPlanSize +"px";
	}
	else {
		var oPlanHeight = Math.round(oPlanSize*lMap.h/lMap.w);
		oPlanImg = document.createElement("canvas");
		oPlanImg.width = oPlanSize;
		oPlanImg.height = oPlanHeight;
		drawPlanImg(oPlanImg);
	}
	oPlanImg.className = "mkplanimg";
	oPlanCtn.appendChild(oPlanImg);

	if (oMapImg.src) {
		oPlanImg2 = document.createElement("img");
		oPlanImg2.src = oMapImg._originalSrc || oMapImg.src;
	}
	else {
		oPlanImg2 = document.createElement("canvas");
		oPlanImg2.width = oPlanSize;
		oPlanImg2.height = oPlanHeight;
		drawPlanImg(oPlanImg2);
	}
	oPlanImg2.className = "mkplanimg";
	oPlanImg2.style.width = oPlanWidth2 +"px";
	oPlanCtn2.appendChild(oPlanImg2);

	if (bSelectedMirror)
		oPlanImg.className = oPlanImg2.className = "mkplanimg mirrored";

	if (lMap.decor) {
		for (var type in lMap.decor) {
			oPlanDecor[type] = new Array();
			oPlanDecor2[type] = new Array();
		}
	}

	if (lMap.sea) {
		oPlanSea = document.createElement("canvas");
		oPlanSea.style.position = "absolute";
		oPlanSea.style.left = "0px";
		oPlanSea.style.top = "0px";
		oPlanSea.setAttribute("width", oPlanSize +"px");
		oPlanSea.setAttribute("height", oPlanSize +"px");
		oPlanCtn.appendChild(oPlanSea);

		oPlanSea2 = document.createElement("canvas");
		oPlanSea2.style.position = "absolute";
		oPlanSea2.style.left = "0px";
		oPlanSea2.style.top = "0px";
		oPlanSea2.setAttribute("width", oPlanWidth2 +"px");
		oPlanSea2.setAttribute("height", oPlanWidth2 +"px");
		oPlanCtn2.appendChild(oPlanSea2);

		if (bSelectedMirror)
			oPlanSea.className = oPlanSea2.className = "mirrored";
	}
	for (var i=0;i<assetKeys.length;i++) {
		var key = assetKeys[i];
		if (lMap[key]) {
			oPlanAssets[key] = new Array();
			oPlanAssets2[key] = new Array();
		}
	}

	oPlanImg.onload = function() {
		if (oMapImg.seekFrame)
			oMapImg.seekFrame(2);
	};

	oCharWidth = iScreenScale*2;
	oTeamWidth = Math.round(iScreenScale*2.4);
	oBBWidth = iScreenScale*2;
	oStarWidth2 = Math.round(iScreenScale*1.5);
	oMegaWidth = Math.round(iScreenScale*2.5);
	oMegaWidth2 = Math.round(iScreenScale*2.0);
	oObjWidth = Math.round(iScreenScale*1.5);
	oCoinWidth = Math.round(iScreenScale*1.2);
	oExpWidth = Math.round(iScreenScale*4.2);
	oExpBWidth = Math.round(iScreenScale*5.6);

	oCharWidth2 = Math.round(oCharRatio*oCharWidth);
	oTeamWidth2 = Math.round(oCharRatio*oTeamWidth);
	oBBWidth2 = Math.round(oCharRatio*oBBWidth);
	oObjWidth2 = Math.round(oPlanRatio*oObjWidth);
	oCoinWidth2 = Math.round(oPlanRatio*oCoinWidth);
	oExpWidth2 = Math.round(oPlanRatio*oExpWidth);
	oExpBWidth2 = Math.round(oPlanRatio*oExpBWidth);
	if (iTeamPlay) {
		for (var i=0;i<aTeams.length;i++) {
			var oTeam = document.createElement("div");
			oTeam.style.position = "absolute";
			oTeam.style.zIndex = 1;
			oTeam.style.width = oTeamWidth +"px";
			oTeam.style.height = oTeamWidth +"px";
			oTeam.style.borderRadius = Math.round(oTeamWidth/2) +"px";
			oTeam.style.opacity = 0.5;
			oTeam.style.backgroundColor = cTeamColors.primary[aTeams[i]];
			oPlanTeams.push(oTeam);
			oPlanCtn.appendChild(oTeam);

			var oTeam2 = document.createElement("div");
			oTeam2.style.position = "absolute";
			oTeam2.style.zIndex = 1;
			oTeam2.style.width = oTeamWidth2 +"px";
			oTeam2.style.height = oTeamWidth2 +"px";
			oTeam2.style.borderRadius = Math.round(oTeamWidth2/2) +"px";
			oTeam2.style.opacity = 0.5;
			oTeam2.style.backgroundColor = cTeamColors.primary[aTeams[i]];
			oPlanTeams2.push(oTeam2);
			oPlanCtn2.appendChild(oTeam2);
		}
	}
	for (var i=0;i<aKarts.length;i++) {
		var oCharacter = document.createElement("img");
		oCharacter.style.position = "absolute";
		oCharacter.style.zIndex = 1;
		oCharacter.style.width = oCharWidth +"px";
		oCharacter.src = getMapIcSrc(aKarts[i].personnage);
		oCharacter.className = "pixelated";
		oPlanCharacters.push(oCharacter);

		var oCharacter2 = document.createElement("img");
		oCharacter2.style.position = "absolute";
		oCharacter2.style.zIndex = 1;
		oCharacter2.style.width = oCharWidth2 +"px";
		oCharacter2.src = getMapIcSrc(aKarts[i].personnage);
		oCharacter2.className = "pixelated";
		oPlanCharacters2.push(oCharacter2);
	}
	if (timeTrialMode() && (oPlanCharacters.length > 1)) {
		for (var i=0;i<oPlanCharacters.length;i++) {
			if (i) oPlanCharacters[i].style.opacity = (jTrajets && iTrajet === jTrajets[i-1]) ? 0:0.5;
			oPlanCtn.appendChild(oPlanCharacters[i]);
		}
		for (var i=0;i<oPlanCharacters2.length;i++) {
			if (i) oPlanCharacters2[i].style.opacity = (jTrajets && iTrajet === jTrajets[i-1]) ? 0:0.5;
			oPlanCtn2.appendChild(oPlanCharacters2[i]);
		}
	}
	else {
		for (var i=oPlanCharacters.length-1;i>=0;i--)
			oPlanCtn.appendChild(oPlanCharacters[i]);
		for (var i=oPlanCharacters2.length-1;i>=0;i--)
			oPlanCtn2.appendChild(oPlanCharacters2[i]);
	}

	for (var i=0;i<lMap.arme.length;i++) {
		fSprite = lMap.arme[i];
		var oObject = document.createElement("img");
		oObject.src = "images/map_icons/objet.png";
		oObject.style.position = "absolute";
		oObject.style.display = "none";
		oObject.style.width = oObjWidth +"px";
		oObject.className = "pixelated";
		posImg(oObject, fSprite[0],fSprite[1],Math.round(oPlayers[0].rotation), oObjWidth, oPlanSize);
		oPlanCtn.appendChild(oObject);
		oPlanObjects.push(oObject);

		var oObject2 = document.createElement("img");
		oObject2.src = "images/map_icons/objet.png";
		oObject2.style.position = "absolute";
		oObject2.style.display = "none";
		oObject2.style.width = oObjWidth2 +"px";
		oObject2.className = "pixelated";
		posImg(oObject2, fSprite[0],fSprite[1],Math.round(oPlayers[0].rotation), oObjWidth2, oPlanSize2);
		oPlanCtn2.appendChild(oObject2);
		oPlanObjects2.push(oObject2);
	}

	oPlanDiv.appendChild(oPlanCtn);
	document.body.appendChild(oPlanDiv);

	oPlanDiv2.appendChild(oPlanCtn2);
	updatePlanFullScreen();
}
function resetPlan(lMap) {
	oPlanCharacters.length = 0;
	oPlanObjects.length = 0;
	oPlanCoins.length = 0;
	oPlanPoisons.length = 0;
	oPlanDecor = {};
	oPlanAssets = {};
	oPlanFauxObjets.length = 0;
	oPlanBananes.length = 0;
	oPlanBobOmbs.length = 0;
	oPlanChampis.length = 0;
	oPlanEtoilesDrop.length = 0;
	oPlanBoomerangs.length = 0;

	oPlanCarapaces.length = 0;
	oPlanCarapacesRouges.length = 0;
	oPlanCarapacesBleues.length = 0;
	oPlanCarapacesNoires.length = 0;

	oPlanEtoiles.length = 0;
	oPlanMegas.length = 0;
	oPlanBillballs.length = 0;
	oPlanTeams.length = 0;

	oPlanCharacters2.length = 0;
	oPlanObjects2.length = 0;
	oPlanCoins2.length = 0;
	oPlanDecor2 = {};
	oPlanAssets2 = {};
	oPlanFauxObjets2.length = 0;
	oPlanBananes2.length = 0;
	oPlanBobOmbs2.length = 0;
	oPlanPoisons2.length = 0;
	oPlanChampis2.length = 0;
	oPlanEtoilesDrop2.length = 0;
	oPlanBoomerangs2.length = 0;

	oPlanCarapaces2.length = 0;
	oPlanCarapacesRouges2.length = 0;
	oPlanCarapacesBleues2.length = 0;
	oPlanCarapacesNoires2.length = 0;

	oPlanEtoiles2.length = 0;
	oPlanMegas2.length = 0;
	oPlanBillballs2.length = 0;
	oPlanTeams2.length = 0;
	customDecorFetchHandlers = [{plan:oPlanDecor,list:{}},{plan:oPlanDecor2,list:{}}];
	planDecorLayers = [{plan:oPlanDecor},{plan:oPlanDecor2}];

	removePlan();
	initPlan(lMap);
	initCustomDecorsSprites(lMap);
}
function removePlan() {
	try {
		oPlanDiv.parentNode.removeChild(oPlanDiv);
	}
	catch (e) {
	}
	try {
		oPlanDiv2.parentNode.removeChild(oPlanDiv2);
	}
	catch (e) {
	}
}

