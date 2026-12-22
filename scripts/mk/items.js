function getItemDistributionRange(oKart, algorithm) {
	var nbRacingKarts = getNbRacingKarts();
	var a = (oKart.place-1)/nbRacingKarts, b = oKart.place/nbRacingKarts;
	if (course != "BB") {
		var x, d;
		if (oKart.place == 1) {
			var distToSecond = -distanceToSecond(oKart);
			x = 0;
			d = 0.18*Math.exp(distToSecond/150);
		}
		else {
			var distToFirst = distanceToFirst(oKart);
			x = Math.pow(distToFirst/metaItemRange,0.75);
			d = 0.07;
		}
		var a2 = Math.min(1,x), b2 = Math.min(1,x+d);
		a = getItemAvgRange(a2,a,algorithm);
		b = getItemAvgRange(b2,b,algorithm);
	}
	else {
		var maxBalloons = 0;
		for (var i=0;i<aKarts.length;i++)
			maxBalloons = Math.max(maxBalloons, aKarts[i].ballons.length+aKarts[i].reserve);
		var myBalloons = oKart.ballons.length+oKart.reserve;
		var x = (maxBalloons-myBalloons)/2.5;
		var d = 0.07;
		var a2 = x, b2 = x+d;
		a = getItemAvgRange(a2,a,algorithm);
		b = getItemAvgRange(b2,b,algorithm);
	}
	return [a*itemDistribution.value.length,b*itemDistribution.value.length];
}
function getItemAvgRange(x1,x2,algorithm) {
	var res;
	switch (algorithm) {
	case "dist":
		res = x1;
		break;
	case "rank":
		res = x2;
		break;
	default:
		res = Math.pow(x1,1-metaItemPosition)*Math.pow(x2,metaItemPosition);
	}
	return Math.min(0.99999, res);
}
function isLightningRankBased() {
	return (itemDistribution.lightningrank == 1) && (itemDistribution.algorithm != "rank") && (course != "BB");
}
function randObj(oKart) {
	var distrib = getItemDistributionRange(oKart, itemDistribution.algorithm);
	if (isLightningRankBased()) {
		var rankObj = randObjInRange(getItemDistributionRange(oKart, "rank"));
		if ((rankObj === "eclair") || !hasObjsInRange(distrib, {eclair:1}))
			return rankObj;
		var iObj;
		do {
			iObj = randObjInRange(distrib);
		} while (iObj === "eclair");
		return iObj;
	}
	return randObjInRange(distrib);
}
function randObjInRange(distrib) {
	var a = distrib[0], b = distrib[1];
	/*if (oKart == oPlayers[0]) { // Uncomment to test item distribution
		var pdf = {};
		var a_ = Math.floor(a), b_ = Math.ceil(b);
		for (var i=a_;i<b_;i++) {
			var x = 1;
			if (i == a_)
				x -= (a-a_);
			if (i == b_-1)
				x -= (b_-b);
			var distribution = itemDistribution.value[i];
			for (var key in distribution) {
				if (!pdf[key]) pdf[key] = 0;
				pdf[key] += x*distribution[key];
			}
		}
		var totalProb = 0;
		for (var key in pdf)
			totalProb += pdf[key];
		for (var key in pdf)
			pdf[key] = Math.round(pdf[key]*100/totalProb);
		alert(JSON.stringify(pdf,null,2));
	}*/
	var i = Math.floor(a + (b-a)*Math.random());
	var distribution = itemDistribution.value[i];
	var nbObjs = 0;
	for (var key in distribution)
		nbObjs += distribution[key];
	var randId = Math.floor(Math.random()*nbObjs);
	nbObjs = 0;
	for (var key in distribution) {
		nbObjs += distribution[key];
		if (nbObjs > randId)
			return key;
	}
}
function possibleObjs(oKart, except) {
	var distrib = getItemDistributionRange(oKart, itemDistribution.algorithm);
	if (isLightningRankBased()) {
		var rankObjs = objsInRange(getItemDistributionRange(oKart, "rank"), {});
		var objs = objsInRange(distrib, {eclair:1});
		if (!hasKeys(objs))
			objs = rankObjs;
		else {
			if (rankObjs.eclair && (Object.keys(rankObjs).length === 1))
				objs = {};
			if (rankObjs.eclair)
				objs.eclair = true;
		}
		var res = {};
		for (var key in objs) {
			if (!except[key])
				res[key] = true;
		}
		return res;
	}
	return objsInRange(distrib, except);
}
function hasObjsInRange(distrib, except) {
	return hasKeys(objsInRange(distrib, except));
}
function hasKeys(obj) {
	for (var key in obj)
		return true;
	return false;
}
function objsInRange(distrib, except) {
	var d = 0.005; // Safety belt to avoid infinite loops
	var a = Math.floor(distrib[0]+d), b = Math.ceil(distrib[1]-d);
	var res = {};
	if (a >= itemDistribution.value.length) {
		a = itemDistribution.value.length-1;
		b = itemDistribution.value.length;
	}
	for (var i=a;i<b;i++) {
		var distribution = itemDistribution.value[i];
		for (var key in distribution) {
			if (!except[key])
				res[key] = true;
		}
	}
	return res;
}
function otherObjects(oKart, blackList) {
	var pObjs = possibleObjs(oKart, blackList);
	return Object.getOwnPropertyNames(pObjs).length>0;
}

function friendlyFire(kart,oKart) {
	return (kart == oKart || (iTeamPlay && !selectedFriendlyFire && (kart.team==oKart.team)));
}
function sameTeam(team1,team2) {
	if (team1 == -1)
		return false;
	return (team1 == team2);
}
function friendlyHit(team1,team2) {
	if (!selectedFriendlyFire && sameTeam(team1,team2))
		return true;
	return false;
}

function addNewBalloon(oKart,team) {
	oKart.ballons.push(createBalloonSprite(oKart,team));
}
function popBalloon(oKart) {
	let lg = oKart.ballons.length - 1;
	if (lg < 0) return;
	oKart.ballons[lg][0].suppr();
	oKart.ballons.pop();
}
function inflateNewBalloons(oKart) {
	var f = 1+Math.round(Math.random());
	for (var i=0;(i<f)&&(oKart.reserve);i++) {
		addNewBalloon(oKart);
		oKart.reserve--;
	}
}
function createBalloonSprite(oKart,team) {
	if (team === undefined) team = oKart.team;
	return new Sprite("ballon" + ((team!=-1) ? team:""));
}
function balloonSrc(team) {
	return 'images/sprites/sprite_'+(team==-1?'ballon':('ballon'+team))+'.png';
}
function updateBalloonHud(oCompteur,oPlayer) {
	var oSrc = balloonSrc(oPlayer.team);
	oCompteur.innerHTML = "";
	for (var i=0;i<oPlayer.reserve;i++)
		oCompteur.innerHTML += '<img src="'+oSrc+'" style="width:'+(iScreenScale*3)+'px;margin:0 '+Math.round(iScreenScale*0.5)+'px 0 '+Math.round(iScreenScale*0.2)+'px" />';
}

var syncItems = [];
function detruit(item, sound) {
	if (isOnline) {
		item = getItemToDestroy(item);
		item.deleted = 1;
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

function stopDrifting(i, opts) {
	opts = opts || {};
	var oKart = aKarts[i];
	oKart.driftinc = 0;
	oKart.driftcpt = 0;
	if (!opts.preserveTurbo)
		oKart.turbodrift = 0;
	resetDriftSprite(oKart);
	if (!opts.preserveGrinding)
		resetGrindingSprite(oKart);
	if (oKart.driftSound) {
		oKart.driftSound.pause();
		oKart.driftSound = undefined;
	}
	if (oKart.sparkSound && !oKart.rail) {
		oKart.sparkSound.pause();
		oKart.sparkSound = undefined;
	}
}
function stopGrinding(i) {
	var oKart = aKarts[i];
	if (!oKart.rail) return;
	resetGrindingSprite(oKart);
	if (oKart.sparkSound) {
		oKart.sparkSound.pause();
		oKart.sparkSound = undefined;
	}
}
function resetDriftSprite(oKart) {
	for (var i=0;i<oPlayers.length;i++) {
		var driftSprite = oKart.driftSprite[i];
		driftSprite.div.style.display = "none";
		driftSprite.setState(0);
	}
}
function resetGrindingSprite(oKart) {
	if (oKart.rail) {
		for (var i=0;i<oPlayers.length;i++) {
			oKart.sprite[i].div.style.transform = "";
			oKart.sprite[i].div.style.transformOrigin = "";
		}
		oKart.rail.boostSprite[0].suppr();
		delete oKart.rail;
	}
}
function releaseDriftTurbo(oKart) {
	if (oKart.driftcpt < fTurboDriftCpt) return;
	oKart.turbodrift = 15;
	if (oKart.driftcpt >= fTurboDriftCpt2)
		oKart.turbodrift += 15;
	oKart.turbodrift0 = oKart.turbodrift;
	resetDriftSprite(oKart);
	if (oKart === oPlayers[0]) {
		clLocalVars.miniTurbo++;
		var ruleVars;
		if (clSelected && clRuleVars[clSelected.id] && (ruleVars = clRuleVars[clSelected.id].mini_turbo))
			updateChallengeHud("miniTurbo", clLocalVars.miniTurbo+ruleVars.miniTurbo);
		if (oKart.driftcpt >= fTurboDriftCpt2) {
			clLocalVars.superTurbo++;
			if (clSelected && clRuleVars[clSelected.id] && (ruleVars = clRuleVars[clSelected.id].super_turbo))
				updateChallengeHud("superTurbo", clLocalVars.superTurbo+ruleVars.superTurbo);
		}
	}
}

function isJumpEnabled() {
    return !(isOnline && shareLink.options && shareLink.options.noJump);
}
function isRdDisabled() {
	if (clLocalVars.rdDisabled) return true;
    if (isOnline && shareLink.options && shareLink.options.noRd) return true;
	return false;
}
function isLocalScore() {
	if (isOnline)
		return (shareLink.options && shareLink.options.localScore);
	return true;
}

function showRearView(getId) {
	var oPlayer = oPlayers[getId];
	var nView = 180 - oPlayer.changeView;
	oPlayer.changeView = nView;
	oPlayer.sprite[0].setState(11);
	if (bCounting) {
		var oCount = document.getElementById("oCounts"+getId);
		if (oCount)
			oCount.style.visibility = oPlayer.changeView ? "hidden":"visible";
	}
}

function resetSpriteHeight(sprite) {
	sprite.lastW = sprite.w;
	sprite.lastH = sprite.h;
	sprite.w = 32;
	sprite.h = 32;
}
function resumeSpriteSize(sprite) {
	if (sprite.lastW) {
		sprite.w = sprite.lastW;
		delete sprite.lastW;
	}
	if (sprite.lastH) {
		sprite.h = sprite.lastH;
		delete sprite.lastH;
	}
}

