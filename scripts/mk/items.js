function detruit(item, sound) {
	if (isOnline) {
		item = getItemToDestroy(item);
		item.deleted = 1;
		markOnlineItemRemoved(item);
		syncItems.push(item);
	}
	supprime(item, sound);
}
function supprime(item, sound) {
	var key = item.type;
	var id = items[key].indexOf(item);
	if (id != -1) {
		var itemBehavior = itemBehaviors[key];
		if (item.sprite) {
			for (var i=0;i<oPlayers.length;i++) {
				var oPlayer = getPlayerAtScreen(i);
				if (!oPlayer.tombe) {
					var fCamera = {
						x: oPlayer.x,
						y: oPlayer.y,
						rotation: getApparentRotation(oPlayer)
					};
					item.sprite[i].render(fCamera, item);
				}
			}
			item.sprite[0].fadeout(itemBehavior.fadedelay);
		}
		if (itemBehavior.del)
			itemBehavior.del(item);
		for (var i=0;i<aKarts.length;i++) {
			var j = aKarts[i].using.indexOf(item);
			if (j != -1) {
				aKarts[i].using.splice(j,1);
				if (aKarts[i].using.length)
					updateUsingItemsHud(aKarts[i]);
				else
					consumeItemIfDouble(i);
				if (sound) {
					if (playIfShould(aKarts[i],"musics/events/hit.mp3"))
						sound = false;
				}
				break;
			}
		}
		if (typeof(sound) == "object")
			playDistSound(sound,"musics/events/hit.mp3",80);
		if (clLocalVars.myItems) {
			var mhId = clLocalVars.myItems.indexOf(item);
			if (mhId != -1)
				clLocalVars.myItems.splice(mhId,1);
		}
		items[key].splice(id,1);
	}
}
function getItemToDestroy(item) {
	for (var i=0;i<aKarts.length;i++) {
		var j = aKarts[i].using.indexOf(item);
		if (j != -1) {
			var res = aKarts[i].using[0];
			if (res.type === item.type)
				return res;
			return item;
		}
	}
	return item;
}


function supprArme(i) {
	var oKart = aKarts[i];
	for (var j=0;j<oRoulettesPrefixes.length;j++) {
		var prefix = oRoulettesPrefixes[j];
		oKart["roulette"+prefix] = 0;
		oKart[oArmeKeys[j]] = false;
	}
	delete oKart.boomerangArme;
	delete oKart.boomerangStash;
	if (kartIsPlayer(oKart)) {
		updateObjHud(i);
		updateItemCountdownHud(i, null);
		removeIfExists(oKart.rouletteSound);
	}
}

function loadNewItem(kart,item) {
	addNewItem(kart,item);
	kart.using.push(item);
}
function dropNewItem(oKart, item) {
	switch (item.type) {
	case "carapace":
		item.vx = 0; item.vy = 0; item.owner = -1; item.lives = 10;
		break;
	case "carapace-rouge":
		item.theta = -1; item.owner = -1; item.aipoint = -2; item.aimap = -1; item.ailap = 0; item.target = -1;
		break;
	}
	if (tombe(item.x, item.y))
		return;
	addNewItem(oKart, item);
}
function addNewItem(kart,item) {
	var collection = item.type;
	var itemBehavior = itemBehaviors[collection];
	if (itemBehavior.sprite !== false) {
		item.sprite = new Sprite(collection);
		item.size = itemBehavior.size;
	}
	if (itemBehavior.init)
		itemBehavior.init(item);
	if (kart)
	if (kart) {
		item.lapId = getCurrentLapId(kart);
		item.sender = kart;
	}
	items[collection].push(item);
	if (isOnline) {
		if (kart && isOwnKart(kart))
			syncItems.push(item);
	}
	else {
		if (kart == oPlayers[0] && clLocalVars.myItems)
			clLocalVars.myItems.push(item);
	}
	if (item.team != -1) {
		var hallowSize;
		switch (collection) {
		case "champi":
		case "etoile":
			break;
		case "banane":
			hallowSize = 50;
			break;
		case "poison":
			hallowSize = 60;
			break;
		case "carapace":
		case "carapace-rouge":
			hallowSize = 60;
			break;
		case "fauxobjet":
			hallowSize = 65;
			break;
		case "carapace-bleue":
		case "carapace-noire":
			hallowSize = 60;
			break;
		case "bobomb":
			hallowSize = 40;
			break;
		default:
			hallowSize = 60;
		}
		if (hallowSize) {
			var hallowLeft = 50-hallowSize, hallowTop = 50-hallowSize;
			switch (collection) {
			case "banane":
				hallowTop += 5;
				break;
			case "poison":
				hallowTop += 5;
				break;
			case "bobomb":
				hallowTop += 5;
				break;
			case "fauxobjet":
				hallowTop -= 5;
			}
			for (var i=0;i<oPlayers.length;i++) {
				var oDiv = document.createElement("div");
				oDiv.className = "sprite-hallow";
				oDiv.style.position = "absolute";
				oDiv.style.left = hallowLeft+"%";
				oDiv.style.top = hallowTop+"%";
				oDiv.style.width = (hallowSize*2)+"%";
				oDiv.style.height = (hallowSize*2)+"%";
				oDiv.style.borderRadius = hallowSize+"%";
				oDiv.style.backgroundColor = cTeamColors.primary[item.team];
				oDiv.style.opacity = 0.25;
				if (item.sprite) {
					var oImg = item.sprite[i].div.firstChild;
					if (oImg)
						item.sprite[i].div.insertBefore(oDiv,oImg);
					else
						item.sprite[i].div.appendChild(oDiv);
				}
			}
		}
	}
}
function initItemSprite(oArme) {
	var aBoxes = [];
	var nbBoxes = oArme[2];
	if (!nbBoxes || !oDoubleItemsEnabled)
		nbBoxes = 1;
	for (var j=0;j<nbBoxes;j++)
		aBoxes[j] = new Sprite("item");
	oArme[2] = {active:true,box:aBoxes};
}
function handleSpriteLaunch(fSprite, fSpeed,fHeight) {
	fSprite.countdown--;
	fSpeed += (cappedRelSpeed()-1)*5;
	var fNewPosX, fNewPosY;
	var fTeleport = inTeleport(fSprite.x,fSprite.y);
	if (fTeleport) {
		fNewPosX = fTeleport[0];
		fNewPosY = fTeleport[1];
		fSprite.theta = fTeleport[2]*90;
	}
	else {
		var fMoveX = fSpeed * direction(0, fSprite.theta);
		var fMoveY = fSpeed * direction(1, fSprite.theta);

		fNewPosX = fSprite.x + fMoveX;
		fNewPosY = fSprite.y + fMoveY;
	}

	var aPos = [fSprite.x, fSprite.y];
	fSprite.x = fNewPosX;
	fSprite.y = fNewPosY;
	fSprite.z = correctZInv((-Math.pow(fSprite.countdown-8,2) + 64) * fHeight);

	if (!fTeleport)
		checkItemLap(fSprite, { aPos: aPos });

	if (!fSprite.countdown && tombe(fNewPosX,fNewPosY))
		detruit(fSprite);
}
function makeSpriteExplode(fSprite,defaultTeam,k) {
	var src = "explosion";
	if (fSprite.team != -1)
		src += fSprite.team;
	else
		src += defaultTeam;
	fSprite.sprite[k].img.src = "images/sprites/sprite_"+src+".png";
	var oDivs = fSprite.sprite[k].div.getElementsByClassName("sprite-hallow");
	if (oDivs.length)
		fSprite.sprite[k].div.removeChild(oDivs[0]);
}
var nextBlueShellCooldown, nextPowCooldown;
function moveItems() {
	collisionTest = COL_OBJ;
	collisionTeam = undefined;
	clLocalVars.currentKart = undefined;
	if (nextBlueShellCooldown)
		nextBlueShellCooldown--;
	if (nextPowCooldown)
		nextPowCooldown--;

	var lapId = getCurrentLapId(getPlayerAtScreen(0));
	for (var key in itemBehaviors) {
		var moveFn = itemBehaviors[key].move;
		if (moveFn) {
			collisionLap = lapId;
			var kItems = items[key];
			for (var i=kItems.length-1;i>=0;i--) {
				if (kItems[i])
					moveFn(kItems[i]);
			}
		}
	}
	foreachLMap(function(lMap,pMap) {
		if (pMap.arme) {
			var paths = lMap.itemparams && lMap.itemparams.path;
			for (var j=0;j<pMap.arme.length;j++) {
				var fSprite = pMap.arme[j];
				var fItems = fSprite[2];
				if (!fItems.active) {
					if (fItems.countdown)
						fItems.countdown--;
					else
						fItems.active = true;
				}
				if (fSprite[3] != null && paths) {
					moveItemBoxAlongPath(fSprite, paths);
				}
			}
		}
	}, {
		subOverrides: false
	});
}
function moveItemBoxAlongPath(fSprite, paths) {
	var trajectIdx = fSprite[3];
	var aipoints = paths[trajectIdx];
	if (!aipoints || aipoints.length < 2) return;
	if (fSprite[5] == null) {
		var minDist = Infinity;
		var bestK = 0;
		for (var k=0;k<aipoints.length;k++) {
			var aipoint = aipoints[k];
			var dist = (aipoint[0]-fSprite[0])*(aipoint[0]-fSprite[0]) + (aipoint[1]-fSprite[1])*(aipoint[1]-fSprite[1]);
			if (dist < minDist) {
				minDist = dist;
				bestK = k;
			}
		}
		var nextK = (bestK+1) % aipoints.length;
		var aimK = aipoints[bestK], aimN = aipoints[nextK];
		var okX = aimK[0]-fSprite[0], okY = aimK[1]-fSprite[1];
		var onX = aimN[0]-fSprite[0], onY = aimN[1]-fSprite[1];
		if (okX*onX + okY*onY < 0)
			bestK = nextK;
		fSprite[5] = bestK;
	}
	var speed = (fSprite[4] != null ? fSprite[4] : 1) * 3;
	var x = fSprite[0], y = fSprite[1];
	var maxSteps = aipoints.length + 1;
	while (speed > 0 && maxSteps-- > 0) {
		var aipoint = aipoints[fSprite[5]];
		var aimX = aipoint[0]-x, aimY = aipoint[1]-y;
		var dist = Math.hypot(aimX,aimY);
		if (dist < speed) {
			x = aipoint[0];
			y = aipoint[1];
			speed -= dist;
			fSprite[5]++;
			if (fSprite[5] >= aipoints.length)
				fSprite[5] = 0;
		}
		else {
			x += aimX*speed/dist;
			y += aimY*speed/dist;
			speed = 0;
		}
	}
	fSprite[0] = x;
	fSprite[1] = y;
}
