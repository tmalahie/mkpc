function isHitSound(oBox) {
	if (collisionTest==COL_OBJ)
		return true;
	if (collisionTeam==oBox.team)
		return {x:oBox.x,y:oBox.y};
	return false;
}
function handleHit(oBox) {
	if (!clLocalVars.currentKart) return;
	if (clLocalVars.currentKart.tourne || clLocalVars.currentKart.protect) return;
	if (clLocalVars.currentKart.frminv && itemBehaviors[oBox.type] && itemBehaviors[oBox.type].frminv) return;
	if (clLocalVars.hitItems && (clLocalVars.currentKart == oPlayers[0]))
		incItemHits(oBox.type);
	if (clLocalVars.myItems && clLocalVars.currentKart && (clLocalVars.currentKart != oPlayers[0]) && (clLocalVars.myItems.indexOf(oBox) != -1))
		incChallengeHits(clLocalVars.currentKart);
}
function handleHit2(oKart,kart) {
	if (kart == oPlayers[0]) {
		if (clLocalVars.hitItems) {
			if (oKart.billball)
				incItemHits("billball");
			if (oKart.etoile)
				incItemHits("etoile");
			if (oKart.megachampi)
				incItemHits("megachampi");
			if (oKart.champiType === CHAMPI_TYPE_ITEM)
				incItemHits("champi");
		}
	}
	else if (oKart == oPlayers[0])
		incChallengeHits(kart);
}
function handleItemHit(oKart, itemKey) {
	if ((oKart === oPlayers[0]) && clLocalVars.hitItems)
		incItemHits(itemKey);
}
function incItemHits(type) {
	var itemKey;
	switch (type) {
	case "carapace-rouge":
		itemKey = "carapacerouge";
		break;
	case "carapace-bleue":
		itemKey = "carapacebleue";
		break;
	default:
		itemKey = type;
	}
	clLocalVars.hitItems[itemKey] = true;
}
function touche_banane(posX, posY, ignore, movementX, movementY) {
	if (!ignore)
		ignore = [];

	const size = 4;

	for (let i = 0; i < items.banane.length; i++) {
		const oBox = items.banane[i];
		if (itemInteractionsDisabled(oBox))
			continue;

		const rect = [oBox.x - size, oBox.y - size, size * 2, size * 2];

		if ((ignore.indexOf(oBox) == -1) && oBox.z === 0) {
			const inHitbox = pointInRectangle(posX, posY, rect);
			const crossHitbox = movementX !== undefined && movementY !== undefined ? pointCrossRectangle(posX, posY, movementX, movementY, rect) : false;

			if (inHitbox || crossHitbox) {
				handleHit(oBox);
				detruit(oBox, isHitSound(oBox));
				return (collisionTeam !== oBox.team);
			}
		}
	}

	return false;
}
function touche_poison(iX, iY, iP) {
	if (!iP) iP = [];
	for (var i=0;i<items["poison"].length;i++) {
		var oBox = items["poison"][i];
		if ((iP.indexOf(oBox) == -1) && !oBox.z) {
			const size = 4;
			if (iX > oBox.x-size && iX < oBox.x+size && iY > oBox.y-size && iY < oBox.y+size) {
				if (itemInteractionsDisabled(oBox)) continue;
				handleHit(oBox);
				detruit(oBox,isHitSound(oBox));
				return (collisionTeam!=oBox.team);
			}
		}
	}
	return false;
}
function touche_champi(iX, iY, iI, iJ) {
	for (var i=0;i<items["champi"].length;i++) {
		var oBox = items["champi"][i];
		const hitbox = [oBox.x-4, oBox.y-4, 8, 8];
		if (pointCrossRectangle(iX, iY, iI, iJ, hitbox) || pointInRectangle(iX, iY, hitbox)) {
			detruit(oBox);
			return true;
		}
	}
	return false;
}

function touche_etoile(iX, iY, iI, iJ) {
	for (var i=0;i<items["etoile"].length;i++) {
		var oBox = items["etoile"][i];
		const hitbox = [oBox.x-4, oBox.y-4, 8, 8];
		if (pointCrossRectangle(iX, iY, iI, iJ, hitbox) || pointInRectangle(iX, iY, hitbox)) {
			detruit(oBox);
			return true;
		}
	}
	return false;
}

function touche_fauxobjet(iX, iY, iP) {
	if (!iP) iP = [];
	for (var i=0;i<items["fauxobjet"].length;i++) {
		var oBox = items["fauxobjet"][i];
		if ((iP.indexOf(oBox) == -1) && !oBox.z) {
			const size = 4;
			if (iX > oBox.x-size && iX < oBox.x+size && iY > oBox.y-size && iY < oBox.y+size) {
				if (itemInteractionsDisabled(oBox)) continue;
				handleHit(oBox);
				detruit(oBox,isHitSound(oBox));
				return (collisionTeam!=oBox.team);
			}
		}
	}
	return false;
}

function touche_cverte(posX, posY, ignore, movementX, movementY) {
	if (!ignore)
		ignore = [];

	for (let i = 0; i < items.carapace.length; i++) {
		const oBox = items.carapace[i];

		if ((ignore.indexOf(oBox) == -1) && oBox.z === 0) {
			if (touche_cverte_aux(posX, posY, oBox, movementX, movementY))
				return (collisionTeam !== oBox.team);
		}
	}

	return false;
}
function touche_cverte_aux(posX, posY, oBox, movementX, movementY) {
	if (itemInteractionsDisabled(oBox))
		return false;

	const size = 4;
	const rect = [oBox.x - size, oBox.y - size, size * 2, size * 2];

	const inHitbox = pointInRectangle(posX, posY, rect);
	const crossHitbox = movementX !== undefined && movementY !== undefined ? pointCrossRectangle(posX, posY, movementX, movementY, rect) : false;

	if (inHitbox || crossHitbox) {
		handleHit(oBox);
		detruit(oBox, isHitSound(oBox));
		return true;
	}
	return false;
}

function touche_cverte_future(iX, iY, iP) {
	if (!iP) iP = [];
	var steps = 4;
	var relSpeed = cappedRelSpeed()/steps;
	for (var i=0;i<items["carapace"].length;i++) {
		var oBox = items["carapace"][i];
		if ((iP.indexOf(oBox) == -1) && !oBox.z) {
			for (var j=1;j<=steps;j++) {
				var fMoveX = oBox.vx*j*relSpeed, fMoveY = oBox.vy*j*relSpeed;
				var fNewPosX = iX - fMoveX, fNewPosY = iY - fMoveY;
				if (touche_cverte_aux(fNewPosX,fNewPosY, oBox))
					return (collisionTeam!=oBox.team);
			}
		}
	}
	return false;
}

function touche_crouge(posX, posY, ignore, movementX, movementY) {
	if (!ignore)
		ignore = [];

	for (let i = 0; i < items["carapace-rouge"].length; i++) {
		const oBox = items["carapace-rouge"][i];

		if ((ignore.indexOf(oBox) == -1)) {
			if (touche_crouge_aux(posX, posY, oBox, movementX, movementY))
				return (collisionTeam !== oBox.team);
		}
	}
	
	return false;
}
function touche_crouge_future(iX, iY, iP) {
	if (!iP) iP = [];
	for (var i=0;i<items["carapace-rouge"].length;i++) {
		var oBox = items["carapace-rouge"][i];
		if ((iP.indexOf(oBox) == -1) && !oBox.z && (oBox.owner == 0) && (oBox.aipoint == -2)) {
			var fMoveX = oBox.vx/2, fMoveY = oBox.vy/2;
			var fNewPosX = iX - fMoveX, fNewPosY = iY - fMoveY;
			if (touche_crouge_aux(fNewPosX,fNewPosY, oBox))
				return (collisionTeam!=oBox.team);
		}
	}
	return false;
}
function touche_crouge_aux(posX, posY, oBox, movementX, movementY) {
	if (itemInteractionsDisabled(oBox))
		return false;

	const size = 4;
	const rect = [oBox.x - size, oBox.y - size, size * 2, size * 2];
	const isHitbox = ((oBox.owner === -1) || (oBox.aipoint === -2));
	const inHitbox = isHitbox ? pointInRectangle(posX, posY, rect) : (posX === oBox.x && posY === oBox.y && oBox.z < 1.2);
	const crossHitbox = movementX !== undefined && movementY !== undefined ? pointCrossRectangle(posX, posY, movementX, movementY, rect) : false;

	if (inHitbox || crossHitbox) {
		handleHit(oBox);
		detruit(oBox,isHitSound(oBox));
		return true;
	}

	return false;
}
function touche_bobomb(iX, iY, iP, opts) {
	if (!iP) iP = [];
	for (var i=0;i<items["bobomb"].length;i++) {
		var oBox = items["bobomb"][i];
		if (!oBox.z && (iP.indexOf(oBox) == -1)) {
			if (oBox.theta != -1) {
				// put on track / thrown
				if (touche_bobomb_aux(iX,iY, oBox, opts)) {
					if (oBox.cooldown <= 0) {
						var res = (collisionTeam!=oBox.team) ? (oBox.cooldown < -5 ? 20 : 62):false;
						if (res) handleHit(oBox);
						return res;
					}
					else {
						oBox.cooldown = 1;
						if (isOnline)
							syncItems.push(oBox);
					}

					if (opts && opts.isBoomerang)
						return true;
				}
			}
			else {
				// trailed
				const size = 5;
				if (iX > oBox.x-size && iX < oBox.x+size && iY > oBox.y-size && iY < oBox.y+size) {
					for (j=0;j<aKarts.length;j++) {
						var jKart = aKarts[j];
						var k = jKart.using.indexOf(oBox);
						if (k != -1) {
							throwItem(jKart, {theta:1,countdown:0,cooldown:1},k);
							if (!jKart.using.length)
								consumeItemIfDouble(j);
							break;
						}
					}
				}
			}
		}
	}
	return false;
}
function touche_bobomb_aux(iX,iY, oBox, opts) {
	var hitboxW = 18;
	if (oBox.cooldown >= 38)
		hitboxW = 0;
	else if (oBox.cooldown >= 30)
		hitboxW = 5;
	else if (opts && opts.transparent)
		hitboxW = 5;
	if (!oBox.countdown && ((oBox.x-iX)*(oBox.x-iX) + (oBox.y-iY)*(oBox.y-iY)) < (hitboxW*hitboxW)) {
		if (itemInteractionsDisabled(oBox)) return false;
		return true;
	}
	return false;
}

function touche_cbleue(iX, iY) {
	for (var i=0;i<items["carapace-bleue"].length;i++) {
		var oBox = items["carapace-bleue"][i];
		if (touche_cbleue_aux(iX,iY, oBox)) {
			var res = (collisionTeam!=oBox.team) ? (oBox.cooldown < -5 ? 20 : 62):false;
			if (res) handleHit(oBox);
			return res;
		}
	}
	for (var i=0;i<items["carapace-noire"].length;i++) {
		var oBox = items["carapace-noire"][i];
		if (touche_cbleue_aux(iX,iY, oBox)) {
			var res = (collisionTeam!=oBox.team) ? (oBox.cooldown < -5 ? 20 : 62):false;
			if (res) handleHit(oBox);
			return res;
		}
	}
	return false;
}
function touche_cbleue_aux(iX,iY, oBox) {
	if (oBox.cooldown <= 0 && oBox.cooldown >= -10) {
		var hitboxW = 24;
		if (!oBox.countdown && ((oBox.x-iX)*(oBox.x-iX) + (oBox.y-iY)*(oBox.y-iY) < (hitboxW*hitboxW))) {
			if (itemInteractionsDisabled(oBox)) return false;
			return true;
		}
	}
	return false;
}

function touche_boomerang(pos, movement, toIgnore, ownerId, breakBoomerangHit, hitStarOrBill) {
	toIgnore ??= [];

	for (let i = 0; i < items.boomerang.length; i++) {
		const boomerang = items.boomerang[i];

		if (boomerang.owner === ownerId || toIgnore.includes(boomerang))
			continue;

		const hitOtherBoomerang = touche_boomerang_aux(pos, movement, boomerang);
		
		if (hitOtherBoomerang) {
			const res = collisionTeam !== boomerang.team;

			// destroy this boomerang if hit a player in star / bill
			if (hitStarOrBill)
				detruit(boomerang);

			// if another boomerang is hit, destroy it
			if (breakBoomerangHit)
				detruit(hitOtherBoomerang);

			return res;
		}
	}

	return false;
}

function touche_boomerang_aux(pos, movement, boomerang) {
	if (itemInteractionsDisabled(boomerang))
		return false;

	const size = 6;
	const rect = [boomerang.x - size, boomerang.y - size, size * 2, size * 2];
	const inHitbox = pointInRectangle(pos.x, pos.y, rect);
	const crossHitbox = movement ? pointCrossRectangle(pos.x, pos.y, movement.x, movement.y, rect) : false;
	const inHeight = pos.z === null ? true : Math.abs(boomerang.z - pos.z) < 5;

	if (inHeight && (inHitbox || crossHitbox)) {
		handleHit(boomerang);
		return boomerang;
	}

	return false;
}

function powCpuDodge(oKart) {
	let dodgeZ = oKart.z;
	let kartDif = oKart.difficulty != null ? oKart.difficulty : iDificulty;

	if (!oKart.jumped) {
		let n = Math.pow(2, -(kartDif - 4)) * 0.5;

		if (Math.random() < n)
			return;

		else {
			dodgeZ = 1 - n + Math.random() * (kartDif / 12);
			if (dodgeZ < 0) dodgeZ = 0.1;
			else if (dodgeZ > 1) dodgeZ = 1;
		}

		hopKart(oKart, dodgeZ);
	}
}

function powEffect(i, oKart, fSprite) {
	let fullHit = oKart.z == 0;
	let spinPower = fullHit ? 42 : Math.floor(Math.abs((oKart.z - 1.2) * 25) + 20);
	if (spinPower % 2 === 1) spinPower++;

	oKart.spin(spinPower);
	oKart.champi = 0;
	delete oKart.champiType;
	stopDrifting(i);

	if (fullHit) {
		hopKart(oKart);
		handleItemHit(oKart, "pow");

		if (course === "BB") {
			if (clLocalVars.myItems && (clLocalVars.myItems.indexOf(fSprite) != -1))
				incChallengeHits(oKart);
			popBalloon(oKart);
		}
	}
}

function playPow(i, oKart, oKartOwner, fSprite) {
    const isOwner = oKart === oKartOwner,
          isCpu = oKart.cpu,
          isInAir = oKart.z >= 1.2,
          isSpinning = oKart.tourne,
          isInv = oKart.protect,
          isIFrames = oKart.frminv;

	if (isOwner || isInAir || isInv || friendlyFire(oKart, oKartOwner))
		return;

    if (fSprite.countstate === 5 && fSprite.countdown === 10)
        if (isCpu && !isSpinning)
            powCpuDodge(oKart);

    if (fSprite.countstate === 6 && fSprite.countdown === 1) {
        if ((!isOnline || !i || oKart.controller == identifiant)) {
            if (!isIFrames) {
                loseUsingItems(oKart);
                dropCurrentItem(oKart);
                powEffect(i, oKart, fSprite);
            }
			if (oKart.z === 0)
	            hopKart(oKart);
        }
    }
}

function otherPlayerItems(includingItems) {
	return {
		indexOf: function(iObj) {
			var res = includingItems.indexOf(iObj);
			if (res !== -1) return res;
			for (var i=1;i<aKarts.length;i++) {
				var oKart = aKarts[i];
				if (oKart.controller != identifiant) {
					if (oKart.using.indexOf(iObj) !== -1)
						return includingItems.length;
				}
			}
			return -1;
		}
	}
}
function onlyThisItems(includingItems) {
	return {
		indexOf: function(iObj) {
			var res = includingItems.indexOf(iObj);
			if (res !== -1) return -1;
			return 0;
		}
	}
}

if(!Math.hypot)Math.hypot=function(x,y){return Math.sqrt(x*x+y*y)};
