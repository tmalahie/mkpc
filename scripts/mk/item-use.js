var timer = 0;
var timerMS;
var lapTimers = new Array();
iScreenScale = optionOf("screenscale");

var oLapTimeDiv;

var fMaxRotInc = 6;
var fTurboDriftCpt = 80, fTurboDriftCpt2 = 160;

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
				for (var i=0;i<lMap.airoutesmeta.cpu;i++) {
					var aipoints = lMap.aipoints[i];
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

