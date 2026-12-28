function move(getId, triggered) {
	var oKart = aKarts[getId];
	collisionTest = COL_KART;
	collisionPlayer = oKart;
	collisionTeam = (oKart.team==-1 || selectedFriendlyFire) ? undefined:oKart.team;
	collisionLap = getCurrentLapId(oKart);
	clLocalVars.currentKart = oKart;
	var lMap = getCurrentLMap(collisionLap);
	if ((getId<strPlayer.length)) {
		if ((!oKart.cpu || oKart.autoplay) && !finishing) {
			showTimer(timer * SPF * (oKart.autoplay ? 67 : 1));
			if (!getId)
				timer++;

			if (oKart.time) {
				oKart.time--;

				if (oKart.time && !oPlayers[getId].changeView)
					document.getElementById("lakitu"+getId).style.display = "block";
				else
					document.getElementById("lakitu"+getId).style.display = "none";

				if (oLapTimeDiv) {
					if (oKart.time < 25) {
						if (oKart.time < 5) {
							oContainers[0].removeChild(oLapTimeDiv);
							oLapTimeDiv = undefined;
						}
						else {
							oLapTimeDiv.style.visibility = ((oKart.time%6)<4) ? "visible":"hidden";
						}
					}
				}
			}

			handleWrongWay(oKart);
		}
		else if (oKart.tours == (oMap.tours+1)) {
			if (!oKart.changeView)
				oKart.changeView = 0;
			if (oKart.changeView < 180)
				oKart.changeView += 15;
			oKart.progressiveView = true;
		}
		if (finishing)
			timer++;
	}

	if (oKart.tombe) {
		oKart.tombe--;
		oKart.size = 1;
		oKart.mini = 0;
		if (oKart.tombe == 19) {
			for (var i=0;i<strPlayer.length;i++) {
				oKart.sprite[i].img.style.display = "none";
				oKart.sprite[i].img.style.opacity = "";
				oKart.sprite[i].div.style.backgroundImage = "";
				if (course == "BB") {
					for (var j=0;j<oKart.ballons.length;j++)
						oKart.ballons[j][i].img.style.display = "none";
				}
				if (oKart.marker)
					oKart.marker.div[i].style.display = "none";
			}
			playIfShould(oKart, "musics/events/rescue.mp3");
		}
		else if (oKart.tombe == 2) {
			if (course == "BB") {
				for (var i=0;i<strPlayer.length;i++) {
					for (var j=0;j<oKart.ballons.length;j++)
						oKart.ballons[j][i].img.style.display = "block";
				}
			}
		}
		else if (!oKart.tombe) {
			resetFall(oKart);
			loseBall(getId);
			if (course == "BB") {
				if (oKart.cpu && oKart.ballons.length == 1) {
					if (!isOnline || oKart.controller == identifiant)
						inflateNewBalloons(oKart);
				}
				if (!oKart.ballons.length && !oKart.loose) {
					for (var i=0;i<strPlayer.length;i++)
						oKart.sprite[i].div.style.opacity = 1;
				}
			}
		}
		return;
	}
	if (oKart.teleport) {
		oKart.teleport--;
		if (oKart.teleport == 3) {
			delete oKart.aX;
			delete oKart.aY;
			for (var i=0;i<strPlayer.length;i++) {
				oKart.sprite[i].img.style.display = "";
				if (course == "BB") {
					for (var j=0;j<oKart.ballons.length;j++)
						oKart.ballons[j][i].img.style.display = "";
				}
			}
		}
		if (oKart.teleport >= 2)
			return;
		if (oKart.teleport <= 0) {
			delete oKart.teleport;
			var i = oPlayers.indexOf(oKart);
			if (i !== -1)
				oContainers[i].style.opacity = "";
		}
	}

	if (oKart.rotincdir) {
		oKart.rotinc += 2 * oKart.rotincdir;
		if (oKart.driftinc && ((oKart.driftinc>0)!=(oKart.rotincdir>0))) {
			var maxValue = Math.max(1.1,1.6-Math.max(0,(oKart.driftcpt-20)/80));
			if (oKart.driftinc > 0)
				oKart.rotinc = Math.max(oKart.rotinc,-maxValue);
			else
				oKart.rotinc = Math.min(oKart.rotinc,maxValue);
		}
	}
	else {
		if (oKart.rotinc < 0)
			oKart.rotinc = Math.min(0, oKart.rotinc + 1);
		else if (oKart.rotinc > 0)
			oKart.rotinc = Math.max(0, oKart.rotinc - 1);
	}
	handleDriftCpt(getId);

	if (oKart.cpu) {
		oKart.rotinc = Math.min(oKart.rotinc, fMaxRotInCp);
		oKart.rotinc = Math.max(oKart.rotinc, -fMaxRotInCp);
	}
	else {
		oKart.rotinc = Math.min(oKart.rotinc, fMaxRotInc);
		oKart.rotinc = Math.max(oKart.rotinc, -fMaxRotInc);
	}

	if (oKart.shift)
		oKart.rotation += oKart.shift[2]*180/Math.PI;
	if (oKart.tourne) {
		oKart.figuring = false;
		oKart.figstate = 0;
		if (!oKart.z)
			oKart.speed = (oKart.speed-Math.max(0,oKart.speedinc+0.1))/1.5;
		oKart.tourne -= 2;
		if (!oKart.tourne) {
			if (course == "BB") {
				if (oKart.cpu && oKart.ballons.length == 1) {
					if (!isOnline || oKart.controller == identifiant)
						inflateNewBalloons(oKart);
				}
				if (!oKart.ballons.length && !oKart.loose) {
					for (var i=0;i<strPlayer.length;i++)
						oKart.sprite[i].div.style.opacity = 1;
				}
			}
		}
	}
	else {
		if (oKart.figstate) {
			oKart.figstate -= 1 + Math.round((11-Math.abs(11-oKart.figstate))*0.5);
			if (oKart.figstate < 0)
				oKart.figstate = 0;
			if (!oKart.figuring && oKart.figstate < 8) {
				oKart.figuring = true;
				if (oKart == oPlayers[0]) {
					clLocalVars.stunts++;
					var ruleVars;
					if (clSelected && clRuleVars[clSelected.id] && (ruleVars = clRuleVars[clSelected.id].stunts))
						updateChallengeHud("stunts", ruleVars.stunts+clLocalVars.stunts);
				}
			}
		}
		else if (oKart.speed && !oKart.billball && !oKart.cannon && !isActivelyGrinding(oKart))
			oKart.rotation += angleInc(oKart);
		if (oKart.frminv) {
			oKart.frminv--;
			if (!oKart.frminv)
				delete oKart.frminvIsBill;
		}
	}
	if (oKart.rotation < 0)
		oKart.rotation += 360;
	if (oKart.rotation > 360)
		oKart.rotation -= 360;

	if (kartIsPlayer(oKart)) {
		if (!clLocalVars.startedAt && oKart.speed > 1)
			clLocalVars.startedAt = timer;
		if (!clLocalVars.forwards) {
			if (oKart.speed > 0 && (oKart.speedinc > 0 || oKart.turbodrift))
				clLocalVars.forwards = true;
		}
		if (!clLocalVars.backwards) {
			if (oKart.speed < 0 && oKart.speedinc < 0)
				clLocalVars.backwards = true;
		}
		if (!clLocalVars.rightTurn && oKart.speed) {
			var backwardsSign = (oKart.speedinc||oKart.speed) < 0 ? -getMirrorFactor() : getMirrorFactor();
			if ((oKart.rotinc*backwardsSign < 0) && (oKart.rotincdir*backwardsSign < 0))
				clLocalVars.rightTurn = true;
			else if (oKart.driftinc*backwardsSign < 0)
				clLocalVars.rightTurn = true;
		}
		if (!clLocalVars.leftTurn && oKart.speed) {
			var backwardsSign = (oKart.speedinc||oKart.speed) < 0 ? -getMirrorFactor() : getMirrorFactor();
			if ((oKart.rotinc*backwardsSign > 0) && (oKart.rotincdir*backwardsSign > 0))
				clLocalVars.leftTurn = true;
			else if (oKart.driftinc*backwardsSign > 0)
				clLocalVars.leftTurn = true;
		}
	}

	var fMaxKartSpeed = oKart.maxspeed * sizeSpeedRatio(oKart) * fSelectedClass;

	if (oKart.speed > fMaxKartSpeed)
		oKart.speed = fMaxKartSpeed;
	if (oKart.speed < -fMaxKartSpeed/4)
		oKart.speed = -fMaxKartSpeed/4;

	var fMoveDir = kartInstantSpeed(oKart);
	var fMoveX = fMoveDir[0];
	var fMoveY = fMoveDir[1];

	var fNewPosX = oKart.x + fMoveX;
	var fNewPosY = oKart.y + fMoveY;

	var aPosX = oKart.x, aPosY = oKart.y, aPosZ = oKart.z;

	if (!oKart.z && !oKart.heightinc) {
		if (clLocalVars.autoAccelerate && !oKart.cpu)
			oKart.accelerate();
		if (oKart.hpProps && oKart.hpProps.friction != null && !oKart.tourne) {
			var speedinc = Math.abs(oKart.speedinc);
			if (speedinc >= 0.2)
				oKart.speed += oKart.speedinc*(0.14/speedinc+oKart.hpProps.friction*0.4/speedinc*(1-0.14/speedinc));
			else
				oKart.speed += oKart.speedinc;
		}
		else
			oKart.speed += oKart.speedinc;
		if ((isCup && oMap.skin != 22 && oMap.skin != 30) || (!isCup && oMap.smartjump)) {
			var hpType, hpProps;
			if (oKart.cpu && ((tombe(fNewPosX, fNewPosY) && !sauts(aPosX, aPosY, fMoveX, fMoveY)) || ((hpType=ralenti(fNewPosX, fNewPosY)) && (hpProps=getOffroadProps(oKart,hpType)) && ((oKart.speed-oKart.speedinc*1.01) > hpProps.speed) && (!oKart.protect || offroadAffectsInvincible(oKart, hpType)) && !oKart.champi))) {
			//if (oKart.cpu && ((tombe(fNewPosX, fNewPosY) && !sauts(aPosX, aPosY, fMoveX, fMoveY)))) {
				if (isActivelyGrinding(oKart)) {
					if (!hpType) {
						hopKart(oKart,2);
						oKart.rotincdir = 0;
						railTrick(oKart);
					}
				}
				else
					hopKart(oKart);
			}
		}
	}
	else {
		if (handleHeightInc(oKart)) {
			delete oKart.jumped;
			if (oKart.driftinc) {
				if (oKart === oPlayers[0])
					clLocalVars.drifted = true;
				if (carDrift && !oKart.driftSound && kartIsPlayer(oKart)) {
					carDrift.currentTime = 0;
					carDrift.play();
					oKart.driftSound = carDrift;
				}
			}
		}
	}

	var localKart = (!isOnline || !getId || oKart.controller == identifiant) && !onlineSpectatorId;

	if (localKart && !oKart.loose) {
		var oKartItems = oKart.using;
		if (oKart.tourne) {
			oKartItems = [];
			for (var i=0;i<aKarts.length;i++)
				oKartItems = oKartItems.concat(aKarts[i].using);
		}
		var pExplose = touche_bobomb(fNewPosX, fNewPosY, oKartItems) + touche_cbleue(fNewPosX, fNewPosY);
		if (pExplose && !oKart.tourne && !oKart.protect && !oKart.fell)
			handleExplosionHit(getId, pExplose);
		else if (oKart.z < maxItemHitboxZ) {
			if (!oKart.cannon) {
				while (touche_champi(oKart.x, oKart.y, fNewPosX - oKart.x, fNewPosY - oKart.y) && !oKart.tourne) {
					oKart.champi = 20;
					oKart.champiType = CHAMPI_TYPE_ITEM;
					oKart.maxspeed = 11;
					oKart.speed = oKart.maxspeed*cappedRelSpeed(oKart);
					playIfShould(oKart,"musics/events/boost.mp3");
				}
				while (touche_etoile(oKart.x, oKart.y, fNewPosX - oKart.x, fNewPosY - oKart.y) && !oKart.tourne && !oKart.billball) {
					setStarState(oKart, 80);
				}

				var fMidPosX = (oKart.x+fNewPosX)/2, fMidPosY = (oKart.y+fNewPosY)/2;

				var cc = fSelectedClass;
				if (oKart.rail) cc *= 2;

				if ((touche_fauxobjet(fNewPosX, fNewPosY, oKartItems) || (cc>1.5 && touche_fauxobjet(fMidPosX, fMidPosY, oKartItems)) || (touche_cverte(fNewPosX, fNewPosY, oKartItems) || touche_cverte(oKart.x, oKart.y, oKartItems) || (cc>1 && touche_cverte_future(fNewPosX, fNewPosY, oKartItems)) || (cc>1.5 && touche_cverte(fMidPosX, fMidPosY, oKartItems))) || touche_crouge(oKart.x, oKart.y, oKartItems) || (cc>1.5 && touche_crouge(fMidPosX, fMidPosY, oKartItems)) || (cc>1.5 && touche_crouge(fNewPosX, fNewPosY, oKartItems)) || (cc>1.5 && touche_crouge_future(fNewPosX, fNewPosY, oKartItems))))
					if (!oKart.protect && !oKart.frminv)
						handleHardHit(getId);
				if ((touche_banane(fNewPosX, fNewPosY, oKartItems) || (cc>1.5 && touche_banane(fMidPosX, fMidPosY, oKartItems))))
					if (!oKart.protect && !oKart.frminv)
						handleSoftHit(getId);
				if ((touche_poison(fNewPosX, fNewPosY, oKartItems) || (cc>1.5 && touche_poison(fMidPosX, fMidPosY, oKartItems))))
					if (!oKart.protect && !oKart.frminv)
						handlePoisonHit(getId);
			}

			if (!oKart.tourne && (oKart.z < 1.2)) {
				var hittable = !oKart.protect && !oKart.frminv;
				var asset = touche_asset(aPosX,aPosY,aPosZ,fNewPosX,fNewPosY);
				var stopped = true;
				var decorHit = false;
				if (asset) {
					var decorType = asset[1][0].src;
					var isCustom = asset[1][0].custom;
					if (isCustom) decorType = "custom-"+asset[1][0].custom.id;
					switch (asset[0]) {
					case "oils":
						if (hittable && (Math.abs(oKart.speed)>0.5) && !oKart.tourne && (Math.min(oKart.z,oKart.z+oKart.heightinc) <= 0)) {
							loseBall(getId);
							loseUsingItems(oKart);
							oKart.spin(20);
							stopDrifting(getId);
						}
						stopped = false;
						break;
					case "pointers":
						if (!isCustom) decorType = 'assets/pivothand';
						if (hittable) {
							loseBall(getId);
							loseUsingItems(oKart);
							oKart.spin(42);
							stopDrifting(getId);
							if (oKart.cpu)
								oKart.frminv = 16;
						}
						else
							stopped = false;
						break;
					case "flippers":
						if (hittable) {
							loseBall(getId);
							loseUsingItems(oKart);
							oKart.spin(42);
							stopDrifting(getId);
						}
						oKart.speed *= -1;
						var pushSpeed = 8;
						switch (asset[1][3][0]) {
						case 1:
							pushSpeed = 12;
							break;
						case 2:
							pushSpeed = 4;
							break;
						}
						oKart.shift = [-pushSpeed*direction(0,oKart.rotation),-pushSpeed*direction(1,oKart.rotation),0];
						break;
					case "bumpers":
						hittable = false;
						oKart.speed *= -1;
						var pushSpeed = 8;
						var ux = fMoveX, uy = fMoveY;
						var bumper = asset[1];
						if (bumper[3]) {
							ux += bumper[3][0]*Math.sin(bumper[3][1])*bumper[2][5];
							uy -= bumper[3][0]*Math.cos(bumper[3][1])*bumper[2][5];
						}
						var nPosX = aPosX+ux, nPosY = aPosY+uy;
						var cx = bumper[1][0], cy = bumper[1][1];
						var rx = (aPosX-cx), ry = (aPosY-cy);
						var rr = Math.hypot(rx,ry);
						var nx = rx/rr, ny = ry/rr;
						var un = ux*nx + uy*ny;
						var ax = nPosX-un*nx, ay = nPosY-un*ny;
						ux = aPosX+2*(ax-aPosX)-nPosX;
						uy = aPosY+2*(ay-aPosY)-nPosY;
						var uu = Math.hypot(ux,uy);
						if (uu)
							oKart.shift = [pushSpeed*ux/uu,pushSpeed*uy/uu,0];
						else
							oKart.shift = [-pushSpeed*direction(0,oKart.rotation),-pushSpeed*direction(1,oKart.rotation),0];
						if (oKart.cpu) {
							oKart.bounced = true;
							oKart.bouncedsince = 0;
						}
						break;
					case "flowers":
						stopped = false;
						hittable = false;
						decorHit = true;
						break;
					}
					if (stopped) {
						decorHit = true;
						stopDrifting(getId);
						fNewPosX = aPosX;
						fNewPosY = aPosY;
						if (!oKart.collideSound) {
							oKart.collideSound = playIfShould(oKart, "musics/events/collide.mp3");
							if (oKart.collideSound) {
								oKart.collideSound.onended = function() {
									oKart.collideSound = undefined;
									document.body.removeChild(this);
								}
							}
						}
					}
					if (hittable) {
						decorHit = true;
						loseUsingItem(oKart);
					}
					if (decorHit) {
						if (clLocalVars.decorsHit && !oKart.cpu)
							clLocalVars.decorsHit[decorType] = true;
					}
				}
			}
			if (!oKart.cpu) {
				while (touche_piece(oKart.x, oKart.y, fNewPosX - oKart.x, fNewPosY - oKart.y)) {
					clLocalVars.nbCoins++;
					updateChallengeHud("coins", clLocalVars.nbCoins);
					challengeCheck("each_coin");
					playIfShould(oKart,"musics/events/coin.mp3");
				}
			}
		}
		if (touche_boomerang({x: fNewPosX, y: fNewPosY, z: oKart.z}, {x: fNewPosX - oKart.x, y: fNewPosY - oKart.y}, [], oKart.id, false, oKart.billball || oKart.etoile))
			if (!oKart.protect && !oKart.frminv)
				handleHardHit(getId);
	}

	var rScroller, rHeight, rSize;
	var touchedObject = objet(oKart.x, oKart.y, fNewPosX - oKart.x, fNewPosY - oKart.y);
	if (touchedObject !== -1) {
		if (!oKart.destroySound) {
			oKart.destroySound = playDistSound(oKart, "musics/events/item_destroy.mp3", 80);
			if (oKart.destroySound) {
				oKart.destroySound.onended = function() {
					oKart.destroySound = undefined;
					document.body.removeChild(this);
				}
			}
		}
		var nbItems = lMap.arme[touchedObject][2].box.length;
		for (var it=0;it<nbItems;it++) {
			if ((!oKart.arme || (oDoubleItemsEnabled && !oKart.stash && (it || !oKart.roulette || oKart.roulette > 7))) && (oKart.tours <= oMap.tours || course == "BB") && !finishing) {
				var iObj;
				if (course != "BB") {
					iObj = randObj(oKart);
					var forbiddenItems = {};
					if ((oKart.tours == 1) && (getCpScore(oKart) <= (getCpDiff(oKart)/2))) {
						forbiddenItems["bloops"] = 1;
						forbiddenItems["carapaceX3"] = 1;
						forbiddenItems["carapacerougeX3"] = 1;
					}
					if (timer < 375) {
						if (itemDistribution.powstart != 1)
							forbiddenItems["pow"] = 1;
						if (itemDistribution.lightningstart != 1)
							forbiddenItems["eclair"] = 1;
						if (itemDistribution.blueshellstart != 1) {
							forbiddenItems["carapacebleue"] = 1;
							forbiddenItems["carapacenoire"] = 1;
						}
					}
					if (oKart.place == 1)
						forbiddenItems["carapacebleue"] = 1;

					var preventDuplicateItems = {
						carapacebleue: 1,
						carapacenoire: 1,
						eclair: 1,
						bloops: 1,
						pow: 1,
						bananeX3: 1,
						boomerang: 1
					};
					if (itemDistribution.powx2 == 1) {
						delete preventDuplicateItems["pow"];
					}
					if (itemDistribution.lightningx2 == 1)
						delete preventDuplicateItems["eclair"];
					if (itemDistribution.blueshellx2 == 1) {
						delete preventDuplicateItems["carapacebleue"];
						delete preventDuplicateItems["carapacenoire"];
					}
					for (var i=0;i<aKarts.length;i++) {
						var iKart = aKarts[i];
						for (var j=0;j<oArmeKeys.length;j++) {
							var oArmeKey = oArmeKeys[j];
							if (preventDuplicateItems[iKart[oArmeKey]])
								forbiddenItems[iKart[oArmeKey]] = 1;
						}
					}
					if (items["carapace-bleue"].length)
						forbiddenItems["carapacebleue"] = 1;
					if (items["carapace-noire"].length)
						forbiddenItems["carapacenoire"] = 1;
					else if (nextBlueShellCooldown && (itemDistribution.blueshelldelay != 0))
						forbiddenItems["carapacebleue"] = 1;
					if (((itemDistribution.lightninglast != 0) && (oKart.place < getNbRacingKarts())) || items.eclair.length)
						forbiddenItems["eclair"] = 1;
					if (items.bloops.length)
						forbiddenItems["bloops"] = 1;
					if (items.pow.length || nextPowCooldown > 0)
						forbiddenItems["pow"] = 1;
					if (items.boomerang.length)
						forbiddenItems["boomerang"] = 1;
					if (oKart.arme && (itemDistribution.doubleitemx2 != 1)) {
						if (oKart.arme === "champiX2")
							forbiddenItems["champiX3"] = 1;
						else
							forbiddenItems[oKart.arme] = 1;
					}
					if (forbiddenItems[iObj] && otherObjects(oKart, forbiddenItems)) {
						do {
							iObj = randObj(oKart);
						} while (forbiddenItems[iObj]);
					}
				}
				else {
					if (oKart.ballons.length)
						iObj = randObj(oKart);
					else {
						var ghostItems = ["fauxobjet", "banane", "carapace", "bobomb"];
						iObj = ghostItems[Math.floor(Math.random()*ghostItems.length)];
					}
				}

				raceLog.addTotal();
				raceLog.addTotalSpot(oKart.place);

				if (raceLog.items.includes(iObj)) {
					raceLog.addItemSpot(oKart.place, iObj);
					raceLog.addItemTotal(iObj);
				}

				/*if (oKart === oPlayers[0]) { // Uncomment to test all objs
					if (!window.aaa) {
						window.aaa = [];
						for (var i=0;i<itemDistribution.value.length;i++) {
							for (var key in itemDistribution.value[i]) {
								if (window.aaa.indexOf(key) == -1)
									window.aaa.push(key);
							}
						}
						Array.from(new Set(itemDistribution.value));
						window.bbb = 0;
					}
					iObj = window.aaa[window.bbb];
					window.bbb++;
					if (window.bbb >= window.aaa.length)
						window.bbb = 0;
				}*/
				var oSlotId = oKart.arme ? 1 : 0;
				var oArmeKey = oArmeKeys[oSlotId];
				oKart[oArmeKey] = iObj;
				// oKart.arme = iObj;
				if (shouldPlaySound(oKart) && !oKart.rouletteSound)
					oKart.rouletteSound = playSoundEffect("musics/events/roulette.mp3");
				if (kartIsPlayer(oKart)) {
					var prefix = oRoulettesPrefixes[oSlotId];
					var rScroller = document.getElementById("scroller"+prefix+getId);
					var rTurner = rScroller.getElementsByTagName("div")[0];
					var rHeight = rTurner.offsetHeight;
					var rSize = iScreenScale*7;
					if (!rTurner.dataset)
						rTurner.dataset = {};
					rTurner.dataset.h = rHeight;
					rTurner.dataset.s = rSize;
					rTurner.dataset.v = oSlotId ? 1.2 : 2;
					document.getElementById("scroller"+prefix+getId).getElementsByTagName("div")[0].style.top = -Math.floor(Math.random()*rHeight) +"px";
					updateObjHud(getId);
					clLocalVars.itemsGot = true;

					switch (iObj) {
					case "etoile":
						var eagerLoadImg = document.createElement("img");
						eagerLoadImg.src = getStarSrc(oKart.personnage);
						break;
					case "billball":
						var eagerLoadImg = document.createElement("img");
						eagerLoadImg.src = "images/sprites/sprite_billball.png";
						break;
					}
				}
			}
		}
		if (clLocalVars.itemsHit && clLocalVars.itemsHit[collisionLap] && !oKart.cpu) {
			var lapItemsHit = clLocalVars.itemsHit[collisionLap];
			if (!lapItemsHit[touchedObject]) {
				lapItemsHit[touchedObject] = true;
				clLocalVars.nbItems++;
				updateChallengeHud("items", clLocalVars.nbItems);
				challengeCheck("each_item");
			}
		}
	}
	for (var i=0;i<oRoulettesPrefixes.length;i++) {
		var armeKey = oArmeKeys[i];
		var prefix = oRoulettesPrefixes[i];
		var key = "roulette"+prefix;
		if (oKart[armeKey]) {
			if (oKart[key] < 25) {
				oKart[key]++;
				if (oKart[key] >= 25) {
					oKart[key] = 25;
					if (kartIsPlayer(oKart)) {
						updateObjHud(getId);
						if (oKart.rouletteSound) {
							removeIfExists(oKart.rouletteSound);
							playSoundEffect("musics/events/gotitem.mp3");
							oKart.rouletteSound = undefined;
						}
					}
				}
			}
		}
	}

	collisionDecor = null;
	collisionFloor = null;
	collisionItem = null;
	var kartReplaced = false;
	var nPosZ0;
	if (oKart.cannon || canMoveTo(aPosX,aPosY,oKart.z, fMoveX,fMoveY, oKart.protect, oKart.z0||0) || oKart.billball) {
		oKart.x = fNewPosX;
		oKart.y = fNewPosY;
		if (oKart.cpu)
			delete oKart.collided;
	}
	else {
		if (!oKart.collideSound) {
			oKart.collideSound = playIfShould(oKart, "musics/events/collide.mp3");
			if (oKart.collideSound) {
				oKart.collideSound.onended = function() {
					oKart.collideSound = undefined;
					document.body.removeChild(this);
				}
			}
		}
		var z0 = Math.max(collisionFloor?collisionFloor.z:0, oKart.z+(oKart.z0||0));
		var horizontality = getHorizontality(aPosX,aPosY,z0, fMoveX,fMoveY);
		if (oKart.cpu) {
			oKart.collided = true;
			oKart.horizontality = horizontality;
		}
		var fDirX = fNewPosX-oKart.x, fDirY = fNewPosY-oKart.y;
		var s = (fDirX*horizontality[0] + fDirY*horizontality[1]);
		if (oKart.speed > oKart.speedinc)
			oKart.speed = Math.min(oKart.speed*0.75,oKart.speed+0.5-oKart.speedinc);
		if (!collisionDecor) {
			if ((oKart.speed > 3) && (oKart.driftcpt >= 5) && (oKart.driftcpt < fTurboDriftCpt2)) {
				if ((oKart.driftcpt < fTurboDriftCpt) || (oKart.driftcpt >= (fTurboDriftCpt+5)))
					oKart.driftcpt -= 5;
			}
			if (!oKart.cpu)
				clLocalVars.touchedWalls = true;
		}
		for (var i=5;i>0;i--) {
			oKart.x += horizontality[0]*s*i/5;
			oKart.y += horizontality[1]*s*i/5;
			if (canMoveTo(aPosX,aPosY,oKart.z, oKart.x-aPosX,oKart.y-aPosY, oKart.protect, oKart.z0||0))
				break;
			else {
				oKart.x = aPosX;
				oKart.y = aPosY;
			}
		}
		if (oKart.speedinc <= 0)
			oKart.speed = Math.hypot(oKart.x-aPosX,oKart.y-aPosY);
	}
	if (collisionDecor) {
		if (clLocalVars.decorsHit && !oKart.cpu)
			clLocalVars.decorsHit[collisionDecor] = true;
		var collisionSpin = decorBehaviors[collisionDecor].spin;
		if (collisionSpin && !oKart.tourne && !oKart.protect && !oKart.frminv && localKart) {
			var minSpeed = decorBehaviors[collisionDecor].minSpeedToSpin||2.5;
			if (Math.abs(oKart.speed) > minSpeed) {
				loseBall(getId);
				oKart.spin(collisionSpin);
				stopDrifting(getId);
				oKart.speed = 2.5*Math.sign(oKart.speed);

				// cancel movement to prevent loseUsingItems dropping ahead of the player (transparent decors only)
				if (decorBehaviors[collisionDecor].transparent) {
					const posBackup = {x: oKart.x, y: oKart.y};

					oKart.x = fNewPosX - fMoveX/2;
					oKart.y = fNewPosY - fMoveY/2;
					loseUsingItems(oKart);
					oKart.x = posBackup.x;
					oKart.y = posBackup.y;
				}
				else
					loseUsingItems(oKart);
			}
		}
	}
	if (collisionFloor)
		nPosZ0 = collisionFloor.z;

	if (!oKart.speedinc) {
		if (oKart.hpProps && oKart.hpProps.sliding) {
			var friction = oKart.hpProps.friction;
			if (friction == null)
				oKart.speed *= 0.95;
			else
				oKart.speed *= 0.99 - friction*0.09;
		}
		else
			oKart.speed *= 0.9;
	}

	if (!oKart.cannon) {
		if (handleCannon(oKart, inCannon(aPosX,aPosY, oKart.x,oKart.y))) {
			stopDrifting(getId);
			oKart.protect = true;
			oKart.jumped = true;
			if (oKart.tourne)
				oKart.tourne = 2;
			delete oKart.shift;
			if (!oKart.cpu) {
				clLocalVars.cannons++;
				var ruleVars;
				if (clSelected && clRuleVars[clSelected.id] && (ruleVars = clRuleVars[clSelected.id].max_cannons))
					updateChallengeHud("cannons", clLocalVars.cannons+ruleVars.cannons);
			}
			if (!oKart.boostSound) {
				oKart.boostSound = playIfShould(oKart, "musics/events/boost.mp3");
				if (oKart.boostSound) {
					oKart.boostSound.onended = function() {
						oKart.boostSound = undefined;
						document.body.removeChild(this);
					}
				}
			}
		}
	}
	if (!oKart.teleport && localKart) {
		var fTeleport = inTeleport(oKart.x, oKart.y);
		if (fTeleport) {
			oKart.aX = oKart.x;
			oKart.aY = oKart.y;
			oKart.aRotation = oKart.rotation;
			oKart.x = fTeleport[0];
			oKart.y = fTeleport[1];
			oKart.rotation = fTeleport[2]*90;
			oKart.teleport = 5;
			stopGrinding(getId);
			kartReplaced = true;
			playIfShould(oKart, "musics/events/teleport.mp3");
			if (oKart.speed < 0)
				oKart.speed = 0;
			for (var i=0;i<strPlayer.length;i++) {
				oKart.sprite[i].img.style.display = "none";
				if (course == "BB") {
					for (var j=0;j<oKart.ballons.length;j++)
						oKart.ballons[j][i].img.style.display = "none";
				}
			}
			if (oKart.aipoint !== undefined) {
				if (course == "BB")
					oKart.aipoint = undefined;
				else {
					var aipoint = oKart.aipoints[oKart.aipoint];
					if (aipoint && fTeleport === inTeleport(aipoint[0],aipoint[1])) {
						oKart.aipoint++;
						if (oKart.aipoint >= oKart.aipoints.length)
							oKart.aipoint = 0;
					}
				}
			}
		}
	}
	if (!oKart.rail && !oKart.teleport && !oKart.billball && !oKart.cannon && !(oKart.z > 0 && oKart.heightinc >= 0))
		checkRailEnter(getId, aPosX,aPosY,aPosZ);
	if (oKart.billball && !oKart.cannon && !oKart.rail)
		followFloorUnderBulletBill(oKart);
	if (!oKart.z) {
		oKart.hpProps = undefined;
		if (!oKart.heightinc) {
			if (!isActivelyGrinding(oKart))
				oKart.ctrled = false;
			oKart.fell = false;
			if (nPosZ0)
				oKart.z0 = nPosZ0;
			else if (oKart.z0)
				delete oKart.z0;
		}
		if (oKart.figuring) {
			var nextTurbo;
			if (oKart.rail) {
				var boostcpt = oKart.rail.lastboostcpt || oKart.rail.boostcpt;
				if (boostcpt >= railGlobalConfig.superTurboCpt)
					nextTurbo = railGlobalConfig.superTurboTime;
				else if (boostcpt >= railGlobalConfig.miniTurboCpt)
					nextTurbo = railGlobalConfig.miniTurboTime;
				else
					nextTurbo = 0;
			}
			else {
				nextTurbo = 15;
				oKart.driftcpt = 0;
			}
			if (oKart.turbodrift > nextTurbo);
			else {
				oKart.turbodrift = nextTurbo;
				if (nextTurbo > 1)
					oKart.turbodrift0 = oKart.turbodrift;
				else
					delete oKart.turbodrift0;
			}
		}
		var newShift;
		if (handleJump(oKart, sauts(aPosX,aPosY, fMoveX,fMoveY))) {
			oKart.speed = 11*cappedRelSpeed(oKart);
			oKart.figuring = false;
			oKart.figstate = 0;
			stopGrinding(getId);
			if (!oKart.cpu) {
				clLocalVars.jumps++;
				var ruleVars;
				if (clSelected && clRuleVars[clSelected.id] && (ruleVars = clRuleVars[clSelected.id].max_jumps))
					updateChallengeHud("jumps", clLocalVars.jumps+ruleVars.jumps);
			}
			if (!oKart.bounceSound) {
				oKart.bounceSound = playIfShould(oKart, "musics/events/jump.mp3");
				if (oKart.bounceSound) {
					oKart.bounceSound.onended = function() {
						oKart.bounceSound = undefined;
						document.body.removeChild(this);
					}
				}
			}
		}
		else {
			var hpType;
			var fTombe;
			if (localKart) {
				var iC = 0;
				if (lMap.checkpoint && oKart.demitours)
					iC = lMap.checkpoint[(oKart.demitours+1) % lMap.checkpoint.length][3];
				fTombe = tombe(oKart.x, oKart.y, iC);
				if (fTombe && isActivelyGrinding(oKart)) {
					const { xH, yH } = getRailLineCoords(oKart.rail,oKart,{clamp:1});
					fTombe = tombe(xH,yH, iC);
				}
			}
			if (fTombe) {
				var lastCp;
				if (fTombe == true) {
					if (isBattle && simplified) {
						fTombe = [oKart.x,oKart.y,oKart.rotation];
						if (oKart.x > oMap.w-1) {
							fTombe[0] = oMap.w-50;
							if (oKart.y > oMap.h-1) {
								fTombe[1] = oMap.h-50;
								fTombe[2] = 225;
							}
							else if (oKart.y < 0) {
								fTombe[1] = 50;
								fTombe[2] = 315;
							}
							else {
								fTombe[1] = oKart.y-oKart.y%100+50;
								fTombe[2] = 270;
							}
						}
						else if (oKart.y > oMap.h-1) {
							fTombe[1] = oMap.h-50;
							if (oKart.x < 0) {
								fTombe[0] = 50;
								fTombe[2] = 135;
							}
							else {
								fTombe[0] = oKart.x-oKart.x%100+50;
								fTombe[2] = 180;
							}
						}
						else if (oKart.x < 0) {
							fTombe[0] = 50;
							if (oKart.y < 0) {
								fTombe[1] = 50;
								fTombe[2] = 45;
							}
							else {
								fTombe[1] = oKart.y-oKart.y%100+50;
								fTombe[2] = 90;
							}
						}
						else {
							fTombe[1] = 50;
							fTombe[0] = oKart.x-oKart.x%100+50;
							fTombe[2] = 0;
						}
					}
					else {
						lastCp = oKart.lastcp;
						fTombe = getCpRespawn(lastCp);
					}
				}
				else if (isNaN(fTombe[0]))
					fTombe = oMap.startposition[(oKart.initialPlace-1)%oMap.startposition.length];
				oKart.aX = oKart.x;
				oKart.aY = oKart.y;
				oKart.aRotation = oKart.rotation;
				oKart.x = fTombe[0];
				oKart.y = fTombe[1];
				oKart.rotation = fTombe[2]*90;
				oKart.speed = 0;
				oKart.protect = false;
				oKart.figuring = false;
				oKart.figstate = 0;
				oKart.fell = true;
				oKart.heightinc = 0;
				oKart.champi = 0;
				kartReplaced = true;
				delete oKart.champiType;
				delete oKart.champior;
				delete oKart.champior0;
				delete oKart.boomerangArme;
				delete oKart.boomerangStash;
				if (oKart.cpu) {
					if (lastCp && lastCp.aipoints === oKart.aipoints && oKart.aishortcut == null)
						oKart.aipoint = lastCp.aipoint;
					else
						oKart.aipoint = undefined;
				}
				oKart.tombe = 20;
				oKart.frminv = 10;
				oKart.ctrled = true;
				oKart.z = 10;
				oKart.tourne = 0;
				stopDrifting(getId);
				supprArme(getId);
				deleteUsingItems(oKart);
				var sID = getScreenPlayerIndex(i);
				for (var i=0;i<oPlayers.length;i++) {
					if (i != sID) {
						oKart.sprite[i].img.style.display = "none";
						oKart.sprite[i].div.style.backgroundImage = "";
						if (course == "BB") {
							for (var k=0;k<oKart.ballons.length;k++)
								oKart.ballons[k][0].img.style.display = "none";
						}
					}
					if (oKart.etoile)
						oKart.sprite[i].img.src = getSpriteSrc(oKart.personnage);
				}
				resetPowerup(oKart);
				resetWrongWay(oKart);
				if (!oKart.cpu) {
					clLocalVars.falls++;
					var ruleVars;
					if (clSelected && clRuleVars[clSelected.id] && (ruleVars = clRuleVars[clSelected.id].falls))
						updateChallengeHud("falls", clLocalVars.falls+ruleVars.falls);
				}
				playIfShould(oKart, "musics/events/fall.mp3");
			}
			else {
				if (clLocalVars.offroadsHit && (oKart === oPlayers[0]) && !isActivelyGrinding(oKart)) {
					var touchedOffroad = ralenti(oKart.x, oKart.y);
					if (touchedOffroad)
						clLocalVars.offroadsHit[touchedOffroad] = true;
				}
				if (!oKart.champi && !oKart.figuring && !isActivelyGrinding(oKart) && (hpType=ralenti(fNewPosX, fNewPosY)) && (!oKart.protect || offroadAffectsInvincible(oKart, hpType))) {
					var hpProps = getOffroadProps(oKart,hpType);
					if ((oKart.turbodrift>oKart.turbodrift0*0.8 || oKart.speed <= 1.5) && !hpProps.drifting)
						hpType = undefined;
					else {
						oKart.hpProps = hpProps;
						if (hpProps.sliding && hpProps.drifting) {
							if (oKart.wasSliding) {
								oKart.slidingRamp = (oKart.slidingRamp||0) + 0.2;
								if (oKart.slidingRamp >= 1) {
									oKart.slidingRamp = 1;
									oKart.finishedSliding = true;
								}
							}
							else
								oKart.slidingRamp = Math.max(oKart.slidingRamp||0, 0, 1-Math.abs(oKart.drift)/6-Math.abs(oKart.rotinc)/6);
						}
						var hpSpeed = hpProps.speed * cappedRelSpeed();
						if (oKart.speed > hpSpeed)
							oKart.speed = hpSpeed;
						if (!hpProps.drifting)
							stopDrifting(getId);
					}
				}
				newShift = flowShift(fNewPosX, fNewPosY);
				if (newShift) {
					if (oKart.cpu) {
						if (newShift[0]*newShift[0] + newShift[1]*newShift[1] >= 100) {
							var fNewMoveX = fMoveX+newShift[0], fNewMoveY = fMoveY+newShift[1];
							if (fNewMoveX*fMoveX + fNewMoveY*fMoveY < 0) {
								oKart.collided = true;
								oKart.horizontality = [newShift[1],-newShift[0]];
							}
						}
					}
				}
			}
			oKart.figuring = false;
			oKart.figstate = 0;
		}
		if (newShift) {
			if (!oKart.shift)
				oKart.shift = [0,0,0];
			for (var i=0;i<3;i++)
				oKart.shift[i] = oKart.shift[i]*0.7+newShift[i]*0.3;
			if ((oKart.shift[0]*oKart.shift[0] + oKart.shift[1]*oKart.shift[1] + 300*oKart.shift[2]*oKart.shift[2]) < 0.01)
				delete oKart.shift;
		}
		else
			delete oKart.shift;
		oKart.wasSliding = !!(oKart.hpProps && oKart.hpProps.sliding);
		if (!oKart.wasSliding) {
			oKart.finishedSliding = false;
			delete oKart.slidingRamp;
		}
	}
	else if (oKart.z > (oKart.finishedSliding ? jumpHeight0 : 0)) {
		oKart.hpProps = undefined;
		oKart.wasSliding = false;
		oKart.finishedSliding = false;
		oKart.slidingRamp = 1;
	}
	if (!oKart.cpu && (!kartReplaced || oKart.tombe))
		updateSpeedometer(getId, aPosX,aPosY);
	if (oKart.rail)
		handleKartRail(getId, aPosX,aPosY,aPosZ);

	moveUsingItems(oKart, triggered);
	if (course != "BB") {
		var prevCP = oKart.demitours;
		if (checkpoint(oKart, fMoveX,fMoveY)) {
			var nbjoueurs = aKarts.length;
			oKart.demitours = getNextCp(oKart);
			var prevLap = oKart.tours;
			oKart.tours++;
			collisionLap = handleCpChange(prevLap,prevCP, getId);
			if (knockoutState)
				knockoutGateCrossed(oKart);

			var lastCp = lMap.checkpointCoords[0];
			if (lMap.sections)
				lastCp = lMap.checkpointCoords[lMap.checkpointCoords.length-1];
			var dt = 1;
			var crossPoint = intersectionLineLine(aPosX,aPosY, aPosX+fMoveX,aPosY+fMoveY, lastCp.A[0],lastCp.A[1], lastCp.B[0],lastCp.B[1]);
			if (crossPoint[0] >= 0 && crossPoint[0] < dt)
				dt = crossPoint[0];
			crossPoint = intersectionLineLine(aPosX,aPosY, aPosX+fMoveX,aPosY+fMoveY, lastCp.C[0],lastCp.C[1], lastCp.D[0],lastCp.D[1]);
			if (crossPoint[0] >= 0 && crossPoint[0] < dt)
				dt = crossPoint[0];

			var lapTimer = Math.round((timer+dt-1)*SPF);
			if ((oKart == oPlayers[0]) && !oKart.cpu) {
				var lapTimerSum = 0;
				for (var i=0;i<lapTimers.length;i++)
					lapTimerSum += lapTimers[i];
				lapTimers.push(lapTimer-lapTimerSum);
			}

			lMap = getCurrentLMap(collisionLap);

			var sID = getScreenPlayerIndex(getId);
			if (oKart.tours == (oMap.tours+1)) {
				oKart.place = 0;
				for (var i=0;i<nbjoueurs;i++) {
					if (aKarts[i].tours > oMap.tours)
						oKart.place++;
				}
				if (isOnline && !oKart.finaltime)
					oKart.finaltime = timeTrialMode() ? lapTimer : (new Date().getTime() - tnCourse);
				if (kartIsPlayer(oKart) && !finishing) {
					handlePlayerFinish(getId, lapTimer, lMap);
				}
				else if (onlineSpectatorId && !finishing) {
					if (sID < oPlayers.length)
						document.getElementById("infoPlace0").style.visibility = "hidden";
				}
				if (oMap.sections)
					if (oKart.billball>1) oKart.billball = 1;
			}
			else if (!(isOnline ? (sID||finishing):(oKart.cpu && !oKart.autoplay))) {
				updateLapHud(sID);
				if (!onlineSpectatorId) {
					document.getElementById("lakitu"+sID).getElementsByTagName("div")[0].innerHTML = (oMap.sections ? "Sec":toLanguage("Lap","Tour")) + "<small>&nbsp;</small>" + oKart.tours;
					oKart.time = 40;
					if (bMusic || iSfx) {
						if (oKart.tours == oMap.tours) {
							var firstOne = true;
							for (var i=0;i<oPlayers.length;i++) {
								if ((oPlayers[i] != oKart) && (oPlayers[i].tours >= 3)) {
									firstOne = false;
									break;
								}
							}
							if (firstOne) {
								var cMusicEmbed = postStartMusic("musics/events/lastlap.mp3");
								if (iSfx) {
									fadeOutMusic(carEngine,1,0.6,-1,vSfx);
									fadeOutMusic(carEngine2,1,0.6,-1,vSfx);
								}
								cMusicEmbed.removeAttribute("loop");
								setTimeout(function() {
									if (bMusic) {
										if (willPlayEndMusic || isEndMusicPlayed)
											return;
										if (document.body.contains(cMusicEmbed)) {
											document.body.removeChild(cMusicEmbed);
											startMapMusic(true);
										}
										else if (lastMapMusic) {
											startMapMusic(true);
											forceStartMusic = true;
										}
										else if (!oMap.lastMapSpeed)
											fastenMusic(mapMusic);
									}
									if (iSfx) {
										carEngine.volume = vSfx;
										carEngine2.volume = vSfx;
									}
								}, 2700);
								if (lastMapMusic) {
									firstMapMusic = mapMusic;
									mapMusic = lastMapMusic;
									foreachLMap(function(lMap) {
										if (lMap.mapMusic === firstMapMusic)
											lMap.mapMusic = lastMapMusic;
									});
									bufferMusic(lastMapMusic);
								}
							}
						}
						else if (iSfx)
							playSoundEffect("musics/events/nextlap.mp3");
					}
					if (timeTrialMode()) {
						if (oLapTimeDiv)
							oContainers[0].removeChild(oLapTimeDiv);
						oLapTimeDiv = document.createElement("div");
						oLapTimeDiv.style.position = "absolute";
						oLapTimeDiv.style.zIndex = 20000;
						oLapTimeDiv.style.left = Math.round(iScreenScale*iWidth/2) +"px";
						oLapTimeDiv.style.top = Math.round(iScreenScale*iHeight/2) +"px";
						oLapTimeDiv.style.textAlign = "center";
						oLapTimeDiv.style.transform = oLapTimeDiv.style.WebkitTransform = oLapTimeDiv.style.MozTransform = "translate(-50%, -100%)";
						var oLapTimeText = document.createElement("div");
						oLapTimeText.className = "lap-time";
						oLapTimeText.innerHTML = timeStr(lapTimers[lapTimers.length-1]);
						oLapTimeText.style.fontSize = (iScreenScale*4) +"px";
						oLapTimeText.style.fontFamily = "Courier New";
						oLapTimeText.style.color = "#DDD";
						var sThickness = Math.ceil(iScreenScale/4) +"px";
						var oShadow = "black";
						oLapTimeText.style.textShadow = "-"+sThickness+" 0 "+oShadow+", 0 "+sThickness+" "+oShadow+", "+sThickness+" 0 "+oShadow+", 0 -"+sThickness+" "+oShadow;
						oLapTimeDiv.appendChild(oLapTimeText);

						if (iLapTimes) {
							var timeDiff = 0;
							for (var i=0;i<lapTimers.length;i++)
								timeDiff += lapTimers[i]-iLapTimes[i];
							var oTimeDiffText = document.createElement("div");
							oTimeDiffText.innerHTML = ((timeDiff>=0) ? "+":"-") +" "+ timeStr(Math.abs(timeDiff));
							oTimeDiffText.style.fontSize = Math.round(iScreenScale*2.5) +"px";
							oTimeDiffText.style.fontFamily = "Courier New";
							oTimeDiffText.style.color = (timeDiff>=0) ? "#FDD":"#DFD";
							sThickness = Math.ceil(iScreenScale/8) +"px";
							oShadow = (timeDiff>=0) ? "#C00":"#0A0";
							oTimeDiffText.style.textShadow = "-"+sThickness+" 0 "+oShadow+", 0 "+sThickness+" "+oShadow+", "+sThickness+" 0 "+oShadow+", 0 -"+sThickness+" "+oShadow;
							oLapTimeDiv.appendChild(oTimeDiffText);
						}

						oContainers[0].appendChild(oLapTimeDiv);
					}
				}
			}
			if (oKart === oPlayers[0])
				challengeCheck("end_lap");
		}
		else if (oKart.demitours !== prevCP) {
			collisionLap = handleCpChange(oKart.tours,prevCP, getId);
			lMap = getCurrentLMap(collisionLap);
		}
		if ((oKart.demitours !== prevCP) && !tombe(oKart.x,oKart.y)) {
			oKart.lastcp = {
				id: oKart.demitours,
				lMap: lMap,
				x: oKart.x,
				y: oKart.y,
				rotation: oKart.rotation,
				aipoint: oKart.aipoint,
				aipoints: oKart.aipoints
			};
		}
	}
	else {
		if (!isOnline) {
			var gagnant;
			if (oPlayers[0].loose && (!oPlayers[1] || oPlayers[1].loose)) {
				for (var j=0;j<10000;j++) {
					gagnant = aKarts[Math.floor(Math.random()*(aKarts.length-strPlayer.length))+strPlayer.length];
					if (!gagnant.loose)
						break;
				}
				for (i=strPlayer.length;i<aKarts.length;i++)
					aKarts[i].loose = true;
			}
			else if (aKarts.length > 1) {
				if (iTeamPlay) {
					var EnVie = new Array(selectedNbTeams).fill(false);
					var nEnVie = 0;
					for (i=0;i<aKarts.length;i++) {
						if (!aKarts[i].loose) {
							if (!aKarts[i].cpu)
								gagnant = aKarts[i];
							var oTeam = aKarts[i].team;
							if (!EnVie[oTeam]) {
								EnVie[oTeam] = true;
								nEnVie++;
							}
						}
					}
					if (nEnVie > 1)
						gagnant = undefined;
				}
				else {
					var EnVie = false;
					for (i=0;i<aKarts.length;i++) {
						if (!aKarts[i].loose) {
							if (!EnVie) {
								EnVie = true;
								gagnant = aKarts[i];
							}
							else {
								gagnant = undefined;
								i = aKarts[i].length;
							}
						}
					}
				}
			}
			else if (oPlayers[0].losing) {
				gagnant = oPlayers[0];
				delete gagnant.losing;
			}
			if (gagnant) {
				clLocalVars.gagnant = gagnant;
				for (i=0;i<strPlayer.length;i++) {
					stopDrifting(i);
					supprArme(i);
				}
				var positions = '<tr style="font-size: '+ iScreenScale * 2 +'px; background-color: white; color: black;"><td>Places</td><td>'+ toLanguage('Player','Joueur') +'</td><td>Pts</td></tr>';
				var positions_ = "";
				var iPlace = 1;
				var styleMore = "";
				var styleMore2 = "";
				if (iTeamPlay) {
					styleMore = "; text-shadow: -1px 0 #603, 0 1px #603, 1px 0 #603, 0 -1px #603";
					styleMore2 = ' style="padding: 0 '+ Math.round(iScreenScale/2) +'px"';
				}
				for (var i=0;i<aKarts.length;i++) {
					var oTeam = aKarts[i].team;
					if (oTeam === -1) oTeam = 0;
					var ptsInc = (aKarts[i] == gagnant);
					var joueur = aKarts[i].personnage;
					var actualPlace = ptsInc?0:iPlace;
					var positionsHtml = '<tr id="fJ'+actualPlace+'" style="background-color:'+ rankingColor(i) + styleMore +'"><td>'+ toPlace(actualPlace+1) +' </td><td id="j'+actualPlace+'"'+styleMore2+'>'+ toPerso(joueur) +'</td><td id="pts'+actualPlace+'"'+styleMore2+'>'+ aScores[i] + (!ptsInc ? "" : "<small>+1</small>")+'</td></tr>';
					if (ptsInc)
						positions_ = positionsHtml+positions_;
					else {
						positions_ += positionsHtml;
						iPlace++;
					}
					aScores[i] += ptsInc;
				}
				positions += positions_;

				positions += '<tr><td colspan="3" id="continuer"></td></tr>';
				document.getElementById("infos0").style.border = "solid 1px black";
				document.getElementById("infos0").style.opacity = 0.7;
				document.getElementById("infos0").style.fontSize = Math.round(iScreenScale*1.77-0.5) +"pt";
				document.getElementById("infos0").style.fontFamily = "Courier";
				document.getElementById("infos0").style.top = iScreenScale * 3 +"px";
				document.getElementById("infos0").style.left = Math.round(iScreenScale*24+10 + (strPlayer.length-1)/2*(iWidth*iScreenScale+2)) +"px";
				document.getElementById("infos0").style.backgroundColor = iTeamPlay ? "blue":"#063";
				document.getElementById("infos0").style.color = primaryColor;
				document.getElementById("infos0").innerHTML = positions;
				handleRankingStyle();
				var oContinue = document.createElement("input");
				oContinue.type = "button";
				oContinue.id = "octn";
				oContinue.value = toLanguage("CONTINUE", "CONTINUER");
				oContinue.style.width = "100%";
				oContinue.style.height = "100%";
				oContinue.style.fontSize = iScreenScale*3 +"pt";
				oContinue.onclick = classement;
				document.getElementById("continuer").appendChild(oContinue);
				document.getElementById("infos0").style.display = "";
				var aScroll = document.body.scrollTop;
				oContinue.focus();
				document.body.scrollTop = aScroll;
				for (i=0;i<aKarts.length;i++)
					aKarts[i].loose = true;
				handleEndRace();
				resetEvents();
				window.onbeforeunload = logGameTime;
			}
		}
	}

	if (oKart.cpu) {
		if (course == "BB")
			oKart.maxspeed = 5.7;
		else {
			var oPlayerPlace = oPlayers[0].place, nbPlayers = oPlayers.length;
			var nCpus = aKarts.length-1-nbPlayers;
			var apparentId = getId-nbPlayers;
			var firstCpu = aKarts[nbPlayers];
			if (isOnline) {
				nbPlayers = 0;
				nCpus = -1;
				apparentId = 0;
				firstCpu = null;
				for (var i=0;i<aKarts.length;i++) {
					if (aKarts[i].controller) {
						if (i < getId)
							apparentId++;
						if (!firstCpu)
							firstCpu = aKarts[i];
						nCpus++;
					}
					else {
						nbPlayers++;
						if (aKarts[i].place < oPlayerPlace)
							oPlayerPlace = aKarts[i].place;
					}
				}
			}
			var kartDif = oKart.difficulty != null ? oKart.difficulty : iDificulty;
			var firstCpuDif = firstCpu && firstCpu.difficulty != null ? firstCpu.difficulty : iDificulty;
			var sameDifficulty = (kartDif === firstCpuDif);
			var rSpeed = kartDif, influence = 1;
			if (nCpus > 0 && sameDifficulty) {
				if ((firstCpu.place < oKart.place) && (firstCpu.place < oPlayerPlace)) {
					var distToFirst = oKart.distToFirstCache;
					if (distToFirst) {
						oKart.distToFirstTtl--;
						if (oKart.distToFirstTtl <= 0)
							oKart.distToFirstCache = 0;
					}
					else {
						distToFirst = distanceToKart(oKart,firstCpu);
						oKart.distToFirstCache = distToFirst;
						oKart.distToFirstTtl = 15+Math.floor(15*Math.random());
					}
					var d = 1/(1+distToFirst/(42*nCpus));
					apparentId = d*(1+apparentId) - 1;
				}
				else
					oKart.distToFirstCache = 0;
				influence = Math.pow(0.96, 6*(apparentId/nCpus-0.5));
			}
			else
				oKart.distToFirstCache = 0;
			rSpeed *= influence*kartDif/5;
			var rRatio = 1.25;
			if ((kartDif > 4.75) && (aKarts.length > 8))
				rRatio *= Math.log(1+100*aKarts.length/8)/5.5;
			if (oKart.maxspeed0 > rSpeed*rRatio) oKart.maxspeed0 = rSpeed*rRatio;
			else if (oKart.maxspeed0 < rSpeed) oKart.maxspeed0 = rSpeed;
			if (oKart.place <= oPlayerPlace)
				oKart.maxspeed0 -= (oKart.maxspeed0*influence-rSpeed*sizeSpeedRatio(oKart)*fSelectedClass)/100;
			else
				oKart.maxspeed0 += (rSpeed*rRatio*1.12*sizeSpeedRatio(oKart)*fSelectedClass-oKart.maxspeed0*influence)/100;
		}
		oKart.maxspeed = oKart.maxspeed0;
	}
	else
		oKart.maxspeed = 5.4 * oKart.stats.speed;

	if (isActivelyGrinding(oKart))
		oKart.maxspeed = railGlobalConfig.baseSpeed;
	else if (oKart.rail && (oKart.maxspeed < railGlobalConfig.baseSpeed)) {
		var oRail = oKart.rail;
		switch (oRail.exitReason) {
		case 'stunt':
			oKart.maxspeed = railGlobalConfig.baseSpeed;
			break;
		case 'end':
			var cooldownRamp = Math.max(0, 1-(oRail.exitCooldown||0)/3);
			oKart.maxspeed = oKart.maxspeed*(1-cooldownRamp) + railGlobalConfig.baseSpeed*cooldownRamp;
		}
	}
	if (oKart.turbodrift) {
		var nSpeed = 8;
		if (oKart.turbodrift > 15) {
			var cappedTurbo = Math.min(oKart.turbodrift,30);
			nSpeed += Math.pow(2*(cappedTurbo-15)/(15*sizeSpeedRatio(oKart)),2);
			oKart.turbodrift--;
			oKart.turbodrift0--;
		}
		if (oKart.rail)
			nSpeed = Math.max(nSpeed,railGlobalConfig.turboSpeed);
		else if (oKart.hpProps) {
			var hpProps = oKart.hpProps;
			if (nSpeed > hpProps.speed) {
				var hpStrength = (5-hpProps.speed)/4;
				var hpFactor = 0.2 + 0.8*hpStrength - 0.2*Math.min(oKart.turbodrift,15)/15;
				nSpeed = nSpeed*(1-hpFactor) + hpProps.speed*hpFactor;
			}
		}
		if (oKart.speed > -nSpeed) {
			oKart.maxspeed = nSpeed;
			oKart.speed = Math.max(nSpeed*cappedRelSpeed(oKart), oKart.speed);
		}
		oKart.turbodrift--;
	}
	if (oKart.champi) {
		oKart.maxspeed = 11;
		oKart.champi--;
		if (!oKart.champi)
			delete oKart.champiType;
	}
	if (oKart.billball) {
		oKart.z = 2;
		oKart.heightinc = 0;
		oKart.speed = Math.min(30,13*cappedRelSpeed());

		var iLocalX, iLocalY;
		if (oKart.aipoint != undefined) {
			var aipoint = oKart.aipoints[oKart.aipoint];
			if (aipoint) {
				iLocalX = aipoint[0] - oKart.x;
				iLocalY = aipoint[1] - oKart.y;

				if (iLocalX*iLocalX + iLocalY*iLocalY < 2000) {
					if (!inTeleport(aipoint[0],aipoint[1])) {
						oKart.aipoint++;

						if (oKart.aipoint >= oKart.aipoints.length)
							oKart.aipoint = 0;
					}
				}
			}
			else {
				iLocalX = 0;
				iLocalY = 0;
			}
		}
		else {
			var demitour = oKart.demitours+1;
			if (demitour >= lMap.checkpoint.length)
				demitour = 0;

			var oBox = lMap.checkpointCoords[demitour];
			if (oBox) {
				iLocalX = oBox.O[0] - oKart.x;
				iLocalY = oBox.O[1] - oKart.y;
			}
			else {
				iLocalX = 0;
				iLocalY = 0;
			}

			var aBillPoints = lMap.aipoints;
			if (lMap.airoutesmeta.cpu < aBillPoints.length)
				aBillPoints = aBillPoints.slice(lMap.airoutesmeta.cpu);
			dance: for (var i=0;i<aBillPoints.length;i++) {
				var aipoints = aBillPoints[i];
				for (var j=0;j<aipoints.length;j++) {
					var oBox = aipoints[j];
					if (oKart.x > oBox[0] - 35 && oKart.x < oBox[0] + 35 && oKart.y > oBox[1] - 35 && oKart.y < oBox[1] + 35) {
						var nextAI = j + 1;
						if (nextAI == aipoints.length) nextAI = 0;
						var nPosX = aipoints[nextAI][0], nPosY = aipoints[nextAI][1];
						var angle0 = oKart.rotation*Math.PI/180;
						var angle1 = Math.abs(normalizeAngle(Math.atan2(nPosX-oKart.x,nPosY-oKart.y)-angle0, 2*Math.PI));
						var angle2 = Math.abs(normalizeAngle(Math.atan2(iLocalX,iLocalY)-angle0, 2*Math.PI));
						if ((angle1 < Math.max(angle2,Math.PI/4))) {
							oKart.aipoints = aipoints;
							oKart.aipoint = nextAI;
							iLocalX = nPosX - oKart.x;
							iLocalY = nPosY - oKart.y;
							break dance;
						}
					}
				}
			}
		}

		var iRotatedX = iLocalX * direction(1, oKart.rotation) - iLocalY * direction(0, oKart.rotation);
		var iRotatedY = iLocalX * direction(0, oKart.rotation) + iLocalY * direction(1, oKart.rotation);

		var fAngle = Math.atan2(iRotatedX,iRotatedY) / Math.PI * 180;
		var aAngle = Math.abs(fAngle);
		var mAngle = Math.max(15,15/cappedRelSpeed());
		if (aAngle > mAngle) {
			if (aAngle > 60) {
				oKart.speed = Math.min(oKart.speed, 200/aAngle);
				fAngle = (fAngle > 0) ? 30:-30;
			}
			else
				fAngle = (fAngle > 0) ? mAngle:-mAngle;
		}

		oKart.rotation += fAngle;
		oKart.rotation = oKart.rotation % 360;
		oKart.billball--;
		var cptJumpCheck = 6, cptJumpRevert = 12;
		if (oKart.billjump ? ((oKart.billjump < 4) && (oKart.billball < cptJumpCheck)) : (oKart.billball < cptJumpRevert)) {
			var fMoveX = oKart.speed*direction(0, oKart.rotation);
			var fMoveY = oKart.speed*direction(1, oKart.rotation);
			var customBillRoute = !oKart.cpu && (lMap.airoutesmeta.cpu < lMap.aipoints.length);
			if (sauts(oKart.x,oKart.y, fMoveX,fMoveY) || ((oKart.billball < cptJumpCheck) && (tombe(oKart.x,oKart.y) || tombe(oKart.x+fMoveX,oKart.y+fMoveY) || (customBillRoute && offroadExtendsBill(oKart.x,oKart.y))))) {
				if (!oKart.cannon) {
					oKart.billball0 = Math.floor(oKart.billball0*cptJumpRevert/oKart.billball);
					oKart.billball = cptJumpRevert;
					oKart.billjump = (oKart.billjump || 0) + 1;
				}
			}
		}
		if (!oKart.billball) {
			for (var i=0;i<strPlayer.length;i++) {
				oKart.sprite[i].img.src = getSpriteSrc(oKart.personnage);
				resumeSpriteSize(oKart.sprite[i]);
			}
			oKart.size = 1;
			oKart.mini = 0;
			if (!oKart.cannon)
				oKart.z = 0;
			oKart.jumped = false;
			delete oKart.billjump;
			delete oKart.billball0;
			consumeItem(getId);
			updateProtectFlag(oKart);
			if (!oKart.cpu)
				delete oKart.aipoint;
			oKart.frminv = 5;
			oKart.frminvIsBill = true;
		}
		updateItemCountdownHud(getId, oKart.billball/oKart.billball0);
	}
	if (oKart.champior) {
		oKart.champior--;
		if (oKart.champior <= 0) {
			delete oKart.champior;
			delete oKart.champior0;
			delete oKart.champiorSound;
			consumeItem(getId);
		}
		updateItemCountdownHud(getId, oKart.champior/oKart.champior0);
	}
	if (oKart.etoile) {
		oKart.maxspeed += 2;
		oKart.etoile--;
		if (oKart.etoile < 15) {
			for (var i=0;i<strPlayer.length;i++)
				oKart.sprite[i].img.src = (oKart.etoile % 2 ? getStarSrc(oKart.personnage) : getSpriteSrc(oKart.personnage));
			if (!oKart.etoile) {
				updateProtectFlag(oKart);
				var maxSpeedInc = oKart.cpu ? 1 : oKart.stats.acceleration*oKart.size*fSelectedClass;
				oKart.speedinc = Math.min(oKart.speedinc, maxSpeedInc);
				stopStarMusic(oKart);
			}
		}
	}
	if (oKart.boomerangArme && oKart.arme === "boomerang")
		updateItemCountdownHud(getId, oKart.boomerangArme / itemBehaviors.boomerang.MAX_USES);
	if (oKart.megachampi) {
		oKart.megachampi--;
		if (oKart.megachampi > 71)
			oKart.size *= 1.05;
		else if (oKart.megachampi == 8)
			playIfShould(oKart, "musics/events/megamushroom_end.mp3");
		else if (oKart.megachampi < 8) {
			oKart.size /= 1.05;
			if (!oKart.megachampi) {
				updateProtectFlag(oKart);
				stopMegaMusic(oKart);
			}
		}
	}
	if (oKart.mini) {
		oKart.mini--;
		if (oKart.mini < 1) {
			oKart.mini = 0;
			if (localKart)
				oKart.size = 1;
		}
	}
	if (oKart.cannon) {
		var transitionFactor = 3*Math.pow(cappedRelSpeed(oKart),-2);
		oKart.speed = (oKart.speed*transitionFactor+20)/(transitionFactor+1);
		if (oKart.billball)
			oKart.speed = 20;
		oKart.maxspeed = oKart.speed/(sizeSpeedRatio(oKart)*fSelectedClass);
		if (!oKart.speedinc)
			oKart.speedinc = 0.01;
		oKart.z = (oKart.z*3+4)/4;
		oKart.heightinc = 0;
		oKart.rotinc = 0;
		var x0 = oKart.cannon[2]-oKart.x, y0 = oKart.cannon[3]-oKart.y;
		var x1 = oKart.cannon[0]-oKart.cannon[2], y1 = oKart.cannon[1]-oKart.cannon[3];
		var d1 = Math.hypot(x1,y1);
		var l = Math.hypot(x0,y0)/d1;
		if (l < 0.2) {
			var x2 = oKart.cannon[0]-oKart.x, y2 = oKart.cannon[1]-oKart.y;
			oKart.rotation = nearestAngle(Math.atan2(x2,y2)*180/Math.PI,oKart.rotation, 360);
		}
		else if (l*d1 >= (d1-40)) {
			if (Math.abs(oKart.speedinc) <= 0.01)
				oKart.speedinc = 0;
			delete oKart.cannon;
			oKart.fell = true;
			updateProtectFlag(oKart);
		}
	}

	if (!oKart.z && (!oKart.heightinc || fSelectedClass<=1) && accelere(aPosX, aPosY, fMoveX, fMoveY)) {
		if (!oKart.champi)
			oKart.champiType = CHAMPI_TYPE_BOOST;
		oKart.champi = 20;
		oKart.maxspeed = 11;
		oKart.speed = oKart.maxspeed*cappedRelSpeed(oKart);
		if (!oKart.boostSound) {
			oKart.boostSound = playIfShould(oKart, "musics/events/boost.mp3");
			if (oKart.boostSound) {
				oKart.boostSound.onended = function() {
					oKart.boostSound = undefined;
					document.body.removeChild(this);
				}
			}
		}
	}
	if (!kartReplaced)
		handleConditionalOverrides(aPosX,aPosY, getId);
	if (iSfx && (oKart == oPlayers[0]) && !finishing && !oKart.cpu && (!oKart.loose||isOnline)) {
		if ((bMusic&&(oKart.etoile||oKart.megachampi)) || oKart.tombe || oKart.turbodrift || oKart.turboSound) {
			updateEngineSound();
			if (oKart.turbodrift == (oKart.turbodrift0-1)) {
				carEngine3.currentTime = 0;
				carEngine3.volume = vSfx;
				carEngine3.play();
				oKart.turboSound = carEngine3;
				clearTimeout(oKart.turboHandler);
				oKart.turboHandler = setTimeout(function() {
					if (oKart.turboSound) {
						oKart.turboSound.pause();
						oKart.turboSound = undefined;
					}
				}, 2000);
				if (oKart.sparkSound) {
					fadeOutMusic(oKart.sparkSound, 1,0.8, false, vSfx);
					oKart.sparkSound = undefined;
				}
			}
			if (bMusic && oKart.protect && oKart.turboSound)
				oKart.turboSound.volume = 0;
		}
		else
			updateEngineSound(oKart.speed>3 ? carEngine2:carEngine);
	}
	if (course == "BB" && !oKart.ballons.length && !oKart.tourne && !oKart.loose) {
		var setOpac = oKart.sprite[0].div.style.opacity-0.1;
		for (var i=0;i<strPlayer.length;i++) {
			oKart.sprite[i].div.style.opacity = setOpac;
			oKart.driftSprite[i].div.style.opacity = setOpac;
		}
		var stayVisible = (isOnline && (oKart==oPlayers[0] || onlineSpectatorId));
		var oPacLim = stayVisible ? 0.4:0.01;
		if (setOpac < oPacLim) {
			if (!stayVisible) {
				for (var i=0;i<strPlayer.length;i++) {
					oKart.sprite[i].img.style.display = "none";
					oKart.driftSprite[i].img.style.display = "none";
					if (oKart.marker)
						oKart.marker.div[i].style.display = "none";
				}
			}
			else if (onlineSpectatorId && oKart.marker) {
				for (var i=0;i<strPlayer.length;i++)
					oKart.marker.div[i].style.display = "none";
			}
			if (aKarts.length > 1)
				oKart.loose = true;
			else
				oKart.losing = true;
			challengeCheck("each_kill");
		}
	}
}
