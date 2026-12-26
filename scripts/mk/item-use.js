iScreenScale = optionOf("screenscale");

function throwItem(oKart,newItem,k) {
	var lastItem = oKart.using[k||0];
	if (lastItem) {
		for (var key in newItem)
			lastItem[key] = newItem[key];
		if (isOnline)
			syncItems.push(lastItem);
		oKart.using.shift();
		updateUsingItemsHud(oKart);
	}
	return lastItem;
}

function setStarState(oKart, duration) {
	for (var i=0;i<strPlayer.length;i++)
		oKart.sprite[i].img.src = getStarSrc(oKart.personnage);
	if (!oKart.cpu && !oKart.etoile) {
		if (!isOnline) {
			oKart.sprite[0].img.onload = function() {
				bCounting = false;
				this.onload = undefined;
				reprendre(false);
			}
			interruptGame();
			bCounting = true;
		}
		if (shouldPlaySound(oKart) && !oPlayers[1])
			postStartMusic("musics/events/starman.mp3");
	}
	if (oKart.speedinc > 0)
		oKart.speedinc *= 5;
	delete oKart.shift;
	oKart.protect = true;
	oKart.etoile = duration;
}

var CHAMPI_TYPE_ITEM = 1, CHAMPI_TYPE_BOOST = 2;
function arme(ID, backwards, forwards) {
	var oKart = aKarts[ID];
	if (!oKart.using.length) {
		if (oKart.roulette != 25) return;
		if (oKart == oPlayers[0])
			clLocalVars.itemsUsed = true;
		var tpsUse, itemKey = oKart.arme;
		switch(oKart.arme) {
			case "champi" :
			case "champiX2" :
			case "champiX3" :
			itemKey = "champi";
			tpsUse = 20;
			oKart.champiType = CHAMPI_TYPE_ITEM;
			oKart.maxspeed = 11;
			oKart.speed = oKart.maxspeed*cappedRelSpeed(oKart);
			playIfShould(oKart,"musics/events/boost.mp3");
			break;

			case "champior" :
			itemKey = "champi";
			tpsUse = 20;
			oKart.champiType = CHAMPI_TYPE_ITEM;
			oKart.maxspeed = 11;
			oKart.speed = oKart.maxspeed*cappedRelSpeed(oKart);

			if (!oKart.champiorSound || timer - oKart.champiorSound >= 8) {
				oKart.champiorSound = timer;
				playIfShould(oKart,"musics/events/boost.mp3");
			}

			if (!oKart.champior) {
				oKart.champior = 70;
				oKart.champior0 = oKart.champior;
			}
			break;

			case "etoile" :
			tpsUse = 80;
			setStarState(oKart, tpsUse);
			break;

			case "billball" :
			if (oKart.billball)
				break;
			if (oKart.jumped) {
				oKart.ctrled = false;
				oKart.jumped = false;
			}
			tpsUse = Math.max(Math.min(Math.round(distanceToFirst(oKart)/(9*cappedRelSpeed())), 120), 40);
			oKart.billball0 = tpsUse;
			for (var i=0;i<strPlayer.length;i++) {
				oKart.sprite[i].img.src = "images/sprites/sprite_billball.png";
				resetSpriteHeight(oKart.sprite[i]);
			}
			if (!oKart.cpu && !isOnline) {
				oKart.sprite[0].img.onload = function() {
					bCounting = false;
					this.onload = undefined;
					reprendre(false);
				}
				interruptGame();
				bCounting = true;
			}
			oKart.rotinc = 0;
			oKart.size = 2.5;
			oKart.mini = 0;
			oKart.z = 2;
			oKart.heightinc = 0;
			oKart.protect = true;
			oKart.champi = 0;
			delete oKart.champiType;
			delete oKart.shift;
			resetPowerup(oKart);
			playIfShould(oKart,"musics/events/boost.mp3");
			stopDrifting(ID);
			break;

			case "megachampi" :
			tpsUse = 80;
			oKart.size = 1;
			oKart.mini = 0;
			oKart.protect = true;
			playIfShould(oKart, "musics/events/megamushroom_start.mp3");
			if (!oKart.megachampi && shouldPlaySound(oKart) && !oPlayers[1])
				postStartMusic("musics/events/megamushroom.mp3");
			break;

			case "banane" :
			loadNewItem(oKart, {type: "banane", team:oKart.team, x:(oKart.x-5*direction(0,oKart.rotation)), y:(oKart.y-5*direction(1,oKart.rotation)), z:oKart.z});
			playIfShould(oKart,"musics/events/item_store.mp3");
			break;

			case "bananeX3" :
			for (var i=0;i<3;i++)
				loadNewItem(oKart, {type: "banane", team:oKart.team, x:(oKart.x-5*direction(0,oKart.rotation)), y:(oKart.y-5*direction(1,oKart.rotation)), z:oKart.z});
			oKart.rotitem = 0;
			playIfShould(oKart,"musics/events/item_store.mp3");
			break;

			case "fauxobjet" :
			loadNewItem(oKart, {type: "fauxobjet", team:oKart.team, x:(oKart.x-5*direction(0, oKart.rotation)), y:(oKart.y-5*direction(1, oKart.rotation)), z:oKart.z});
			playIfShould(oKart,"musics/events/item_store.mp3");
			break;

			case "poison" :
			loadNewItem(oKart, {type: "poison", team:oKart.team, x:(oKart.x-5*direction(0,oKart.rotation)), y:(oKart.y-5*direction(1,oKart.rotation)), z:oKart.z});
			playIfShould(oKart,"musics/events/item_store.mp3");
			break;

			case "carapace" :
			loadNewItem(oKart, {type: "carapace", team:oKart.team, x:(oKart.x-5*direction(0, oKart.rotation)), y:(oKart.y-5*direction(1, oKart.rotation)), z:oKart.z, vx:0, vy:0, owner: -1, lives:10});
			playIfShould(oKart,"musics/events/item_store.mp3");
			break;

			case "carapaceX3" :
			for (var i=0;i<3;i++)
				loadNewItem(oKart, {type: "carapace", team:oKart.team, x:(oKart.x-5*direction(0, oKart.rotation)), y:(oKart.y-5*direction(1, oKart.rotation)), z:oKart.z, vx:0, vy:0, owner: -1, lives:10});
			oKart.rotitem = 0;
			playIfShould(oKart,"musics/events/item_store.mp3");
			break;

			case "carapacerouge" :
			loadNewItem(oKart, {type: "carapace-rouge", team:oKart.team, x:(oKart.x-5*direction(0, oKart.rotation)), y:(oKart.y-5*direction(1, oKart.rotation)), z:oKart.z, theta:-1, owner:-1, aipoint:-1, aimap:-1, ailap: -1, target:-1});
			playIfShould(oKart,"musics/events/item_store.mp3");
			break;

			case "carapacerougeX3" :
			for (var i=0;i<3;i++)
				loadNewItem(oKart, {type: "carapace-rouge", team:oKart.team, x:(oKart.x-5*direction(0, oKart.rotation)), y:(oKart.y-5*direction(1, oKart.rotation)), z:oKart.z, theta:-1, owner:-1, aipoint:-1, aimap:-1, ailap: -1, target:-1});
			oKart.rotitem = 0;
			playIfShould(oKart,"musics/events/item_store.mp3");
			break;

			case "carapacebleue" :
			var minDist = Infinity, minAiPt = 0, minAiMap = 0, lapId = 0, lMap;
			if (course != "BB") {
				lapId = getCurrentLapId(oKart);
				lMap = getCurrentLMap(lapId);
				var demitour = oKart.demitours+1;
				if (demitour >= lMap.checkpoint.length)
					demitour = 0;
				var routes = getShellRouteRange(lMap);
				for (var i=routes.start;i<routes.end;i++) {
					var aipoints = lMap.aipoints[i];
					if (lMap.airoutesmeta.shell && !isUsableShellPath(aipoints)) continue;
					for (var j=0;j<aipoints.length;j++) {
						var aipoint = aipoints[j];
						var lastAipoint = aipoints[(j?j:aipoints.length)-1];
						var dist = Math.hypot(aipoint[0]-oKart.x,aipoint[1]-oKart.y);
						var isFront = ((aipoint[0]-oKart.x)*(aipoint[0]-lastAipoint[0]) + (aipoint[1]-oKart.y)*(aipoint[1]-lastAipoint[1]) > 0);
						if (!isFront)
							dist += lMap.w+lMap.h;
						var nextCp = lMap.checkpointCoords[demitour];
						if (nextCp) {
							var cpX = nextCp.O[0], cpY = nextCp.O[1];
							var ddist = Math.hypot(cpX-oKart.x,cpY-oKart.y)*Math.hypot(aipoint[0]-lastAipoint[0],aipoint[1]-lastAipoint[1]);
							if (ddist)
								dist -= 150*((cpX-oKart.x)*(aipoint[0]-lastAipoint[0]) + (cpY-oKart.y)*(aipoint[1]-lastAipoint[1]))/ddist;
						}
						if (dist < minDist) {
							minAiMap = i;
							minAiPt = j;
							minDist = dist;
						}
					}
				}
			}
			var item = {type: "carapace-bleue", team:oKart.team, x:oKart.x,y:oKart.y,z:15, target:-1, aipoint:minAiPt, aimap:minAiMap, ailap:lapId, ailapt:oKart.tours, ailapc:1, cooldown:itemBehaviors["carapace-bleue"].cooldown0};
			addNewItem(oKart, item);
			playDistSound(oKart,"musics/events/throw.mp3",50);
			break;

			case "carapacenoire" :
			var minDist = Infinity, minAiPt = 0, minAiMap = 0;
			if (course != "BB") {
				for (var i=0;i<oMap.airoutesmeta.cpu;i++) {
					var aipoints = oMap.aipoints[i];
					for (var j=0;j<aipoints.length;j++) {
						var aipoint = aipoints[j];
						var lastAipoint = aipoints[(j?j:aipoints.length)-1];
						var dist = Math.hypot(aipoint[0]-oKart.x,aipoint[1]-oKart.y);
						var isFront = ((aipoint[0]-oKart.x)*(aipoint[0]-lastAipoint[0]) + (aipoint[1]-oKart.y)*(aipoint[1]-lastAipoint[1]) > 0);
						if (!isFront)
							dist += oMap.w+oMap.h;
						var demitour = oKart.demitours+1;
						if (demitour >= oMap.checkpoint.length)
							demitour = 0;
						var nextCp = oMap.checkpointCoords[demitour];
						if (nextCp) {
							var cpX = nextCp.O[0], cpY = nextCp.O[1];
							var ddist = Math.hypot(cpX-oKart.x,cpY-oKart.y)*Math.hypot(aipoint[0]-lastAipoint[0],aipoint[1]-lastAipoint[1]);
							if (ddist)
								dist -= 150*((cpX-oKart.x)*(aipoint[0]-lastAipoint[0]) + (cpY-oKart.y)*(aipoint[1]-lastAipoint[1]))/ddist;
						}
						if (dist < minDist) {
							minAiMap = i;
							minAiPt = j;
							minDist = dist;
						}
					}
				}
			}
			addNewItem(oKart, {type: "carapace-noire", team:oKart.team, x:oKart.x,y:oKart.y,z:15, target:-1, aipoint:minAiPt, aimap:minAiMap, cooldown:itemBehaviors["carapace-noire"].cooldown0});
			playDistSound(oKart,"musics/events/throw.mp3",50);
			break;

			case "bobomb" :
			loadNewItem(oKart, {type: "bobomb", team:oKart.team, x:(oKart.x-5*direction(0,oKart.rotation)), y:(oKart.y-5*direction(1,oKart.rotation)), z:oKart.z,theta:-1,countdown:15,cooldown:30});
			playIfShould(oKart,"musics/events/item_store.mp3");
			break;

			case "eclair" :
			addNewItem(oKart, {type:"eclair", owner:oKart.id});
			break;

			case "bloops" :
			addNewItem(oKart, {type:"bloops", owner:oKart.id});
			break;

			case "pow" :
			addNewItem(oKart, {type:"pow", owner:oKart.id});
			break;

			case "boomerang" :
			const [velX, velY] = dirShoot(oKart, backwards, 6.7 * (fSelectedClass + 0.5));
			const [shiftX, shiftY] = dirShoot(oKart, backwards, 3.2);

			const uL = Math.hypot(shiftX, shiftY) || 1;
			const shiftDist = backwards ? 0 : (6 + uL);
			
			const boomerang = {
				type: "boomerang",
				owner: oKart.id,
				team: oKart.team,
				x: oKart.x + shiftDist * shiftX / uL,
				y: oKart.y + shiftDist * shiftY / uL,
				z: oKart.z + 2,
				vx: velX,
				vy: velY,
				throw: oKart.boomerangArme ?? itemBehaviors.boomerang.MAX_USES,
				frame: 0,
				collideFrame: null,
				maxSpeed: Math.sqrt(velX * velX + velY * velY)
			};
			delete oKart.boomerangArme;

			addNewItem(oKart, boomerang);
			playDistSound(oKart, "musics/events/throw.mp3", 50);
			break;
		}

		if (tpsUse)
			oKart[itemKey] = tpsUse;

		var newItem;
		switch(oKart.arme) {
		case "champiX2":
			newItem = "champi";
			break;
		case "champiX3":
			newItem = "champiX2";
			break;
		case "champior":
			newItem = "champior";
			break;
		case "billball":
			newItem = "billball";
			break;
		}
		if (newItem) {
			if (oKart.arme !== newItem) {
				oKart.arme = newItem;
				if (kartIsPlayer(oKart))
					updateObjHud(ID);
			}
			else {
				if (kartIsPlayer(oKart)) {
					switch (newItem) {
					case "champior":
						var $img = document.getElementById("roulette"+ID).getElementsByTagName("img")[0];
						var t = 0;
						function rescale() {
							t++;
							var tx = (t-3)/3;
							var scale = 0.8 + 0.2*tx*tx;
							if (scale >= 1) {
								$img.style.transform = "";
								return;
							}
							$img.style.transform = "scale("+scale+")";
							setTimeout(rescale, SPF);
						}
						rescale();
						updateItemCountdownHud(ID,oKart.champior/oKart.champior0);
						break;
					case "billball":
						updateItemCountdownHud(ID,oKart.billball/oKart.billball0);
						break;
					}
				}
			}
		}
		else if (!oKart.using.length || !oDoubleItemsEnabled)
			consumeItem(ID);
	}
	else {
		var posX = oKart.x;
		var posY = oKart.y;
		collisionLap = getCurrentLapId(oKart);

		switch(oKart.using[0].type) {
			case "banane" :
			case "fauxobjet" :
			case "poison" :
			if (forwards) {
				throwItem(oKart, {x:posX,y:posY,z:0.01,theta:oKart.rotation,countdown:15});
				playDistSound(oKart,"musics/events/throw.mp3",50);
			}
			else {
				var decalage = 30/(oKart.speed+5);
				var item = throwItem(oKart, {x:posX-decalage*direction(0,oKart.rotation), y:posY-decalage*direction(1,oKart.rotation), z:0});
				playIfShould(oKart,"musics/events/put.mp3");
				if (tombe(item.x,item.y))
					detruit(item);
			}
			break;

			case "carapace" :
			var uDir = dirShoot(oKart, backwards, 3.2);
			var oAngleView = angleShoot(oKart, backwards);
			var uX = uDir[0], uY = uDir[1], uL = Math.hypot(uX,uY);
			if (!uL) uL = 1;
			var shiftDist = backwards?7.5:(6+uL);
			if (oKart.using.length > 1)
				shiftDist += 5;
			var itemPayload = throwItem(oKart, {x:posX+shiftDist*uX/uL,y:posY+shiftDist*uY/uL,z:oKart.z,vx:uX,vy:uY,owner:oKart.id,lives:10});
			checkItemLap(itemPayload, { aPos: [posX,posY], fast: true });
			playDistSound(oKart,"musics/events/throw.mp3",50);
			break;

			case "carapace-rouge" :
			var oAngleView = angleShoot(oKart, backwards);
			var shiftDist = 7.5;
			if (backwards) {
				if (oKart.using.length > 1)
					shiftDist *= 1.5;
			}
			else {
				shiftDist *= 1.5;
				shiftDist += oKart.speed;
				if (oKart.using.length > 1)
					shiftDist *= 4/3;
			}
			var lapId = getCurrentLapId(oKart);
			var itemPayload;
			if (backwards)
				itemPayload = {x:posX+shiftDist*direction(0,oAngleView),y:posY+shiftDist*direction(1,oAngleView),z:oKart.z,theta:oAngleView,owner:oKart.id,aipoint:-2,aimap:-1,ailap:lapId,ailapt:oKart.tours,target:-1};
			else
				itemPayload = {x:posX+shiftDist*direction(0, oAngleView), y:posY+shiftDist*direction(1,oAngleView),z:oKart.z,theta:oAngleView,owner:oKart.id,aipoint:-1,aimap:-1,ailap:lapId,ailapt:oKart.tours,ailapc:1,target:-1};
			checkItemLap(itemPayload, { aPos: [posX,posY], fast: true });
			throwItem(oKart, itemPayload);
			playDistSound(oKart,"musics/events/throw.mp3",50);
			break;

			case "bobomb" :
			var oAngleView = angleShoot(oKart, backwards);
			if (backwards)
				throwItem(oKart, {x:posX+5*direction(0,oAngleView),y:posY+5*direction(1,oAngleView),z:0,theta:oAngleView,countdown:2,cooldown:42});
			else
				throwItem(oKart, {x:posX,y:posY,z:0,theta:oAngleView,countdown:15,cooldown:30});
			playDistSound(oKart,"musics/events/throw.mp3",50);
			break;

			default :
			break;
		}
		if (!oKart.using.length)
			consumeItemIfDouble(ID);
	}
}


function consumeItem(i) {
	var oKart = aKarts[i];
	passBoomerangThrows(oKart);
	oKart.arme = oKart.stash;
	oKart.stash = false;
	oKart.roulette = oKart.roulette2;
	oKart.roulette2 = 0;
	if (kartIsPlayer(oKart)) {
		updateObjHud(i);
		updateItemCountdownHud(i, null);
	}
}
function consumeItemIfDouble(i) {
	if (oDoubleItemsEnabled)
		consumeItem(i);
}
function loseUsingItems(oKart) {
	if (oKart.using.length) {
		for (var i=0;i<oKart.using.length;i++) {
			var oItem = oKart.using[i];
			// space rotating shells to prevent instant breaking
			if (oKart.rotitem && (oItem.type == "carapace" || oItem.type == "carapace-rouge")) {
				oItem.x += (oKart.x - oItem.x) * 3.5;
				oItem.y += (oKart.y - oItem.y) * 3.5;
			}
			if (oItem.z)
				oItem.z = 0;

			if (tombe(oItem.x, oItem.y))
				detruit(oItem);

			var itemBehavior = itemBehaviors[oItem.type];
			if (itemBehavior.drop)
				itemBehavior.drop(oItem,oKart);
			if (isOnline)
				syncItems.push(oItem);
		}
		oKart.using.length = 0;
		consumeItemIfDouble(aKarts.indexOf(oKart));
	}
}
function loseUsingItem(oKart) {
	if (oKart.rotitem === undefined)
		loseUsingItems(oKart);
}
function dropCurrentItem(oKart) {
	delete oKart.champiType;
	delete oKart.champior;
	delete oKart.champior0;
	delete oKart.boomerangArme;
	delete oKart.boomerangStash;
	var iKart = aKarts.indexOf(oKart);
	for (let j = 0; j < 2; j++) {
		var sArme = j == 0 ? oKart.arme : oKart.stash; 
		if (!sArme) continue;
		var sRoulette = j == 0 ? oKart.roulette : oKart.roulette2;
		if (sRoulette < 25) continue;
		if (isOnline && !isOwnKart(oKart)) continue;
		var itemCount = 1;
		var sArmeCountRegex = sArme.match(/^(.+)X(\d+)$/);
		if (sArmeCountRegex) {
			sArme = sArmeCountRegex[1];
			itemCount = +sArmeCountRegex[2];
		}
		var itemType;
		switch (sArme) {
		case "champi":
		case "etoile":
		case "banane":
		case "carapace":
		case "poison":
		case "fauxobjet":
			itemType = sArme;
			break;
		case "carapacerouge":
			itemType = "carapace-rouge";
			break;
		default:
			continue;
		}
		if (itemType) {
			for (var i=0;i<itemCount;i++) {
				var rAngle = oKart.rotation*Math.PI/180 + i/itemCount*2*Math.PI + (Math.random()-0.5)*0.5*Math.PI;
				let rDist = 8 + Math.random()*5;
				var item = {type: itemType, team:oKart.team, x:oKart.x - rDist*Math.sin(rAngle), y:oKart.y - rDist*Math.cos(rAngle), z:0};
				dropNewItem(oKart, item);
				if (item.sprite)
					item.sprite[0].fadein(200);
			}
		}
	}
	consumeItem(iKart);
	consumeItemIfDouble(iKart);
}
function deleteUsingItems(oKart) {
	for (var i=oKart.using.length-1;i>=0;i--)
		detruit(oKart.using[i]);
}
function moveUsingItems(oKart, triggered) {
	if (oKart.using.length) {
		var rotItem = 0;
		var l = 5;
		var dtheta = 360/oKart.using.length;
		var isBanana = (oKart.using[0].type === "banane");
		if (oKart.rotitem !== undefined) {
			rotItem = oKart.rotitem;
			if (isBanana)
				l = 4;
			else
				l = 4.5;
			if (!triggered)
				oKart.rotitem -= 30;
		}
		for (var i=0;i<oKart.using.length;i++) {
			var oArme = oKart.using[i];
			if (isBanana) {
				oArme.x = (oKart.x - l * (0.7+(oKart.using.length-i)*0.35) * direction(0, oKart.rotation));
				oArme.y = (oKart.y - l * (0.7+(oKart.using.length-i)*0.35) * direction(1, oKart.rotation));
			}
			else {
				oArme.x = (oKart.x - l * direction(0, oKart.rotation+rotItem+i*dtheta));
				oArme.y = (oKart.y - l * direction(1, oKart.rotation+rotItem+i*dtheta));
			}
			oArme.z = oKart.z;
		}
	}
	else
		delete oKart.rotitem;
}
function hasOnHoldItem(oKart) {
	if (!oKart.using.length)
		return false;
	if (oKart.rotitem !== undefined)
		return false;
	return true;
}

// transfers boomerang throws from stash to arme
function passBoomerangThrows(oKart) {
	if (oKart.stash === "boomerang") {
		oKart.boomerangArme = oKart.boomerangStash;
		delete oKart.boomerangStash;
	}
}
