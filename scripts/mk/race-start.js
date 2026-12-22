function handleEndRace() {
	if (typeof MK_DEV !== "undefined" && MK_DEV) mkDevLog("raceEnd", {race: iRaceCount, online: false});
	if (typeof MK_DEV !== "undefined" && MK_DEV) mkDevLog("screen", {name: "results"});
	if (bMusic||iSfx)
		startEndMusic();
	var events = ["next_circuit"];
	challengeCheck("end_game", events);
	challengeCheck("end_gp", events);
	clGlobalVars.nbcircuits++;

	if (raceLog.items.length > 0) {
		let text = "";

		// single items
		for (let spot = 1; spot <= aKarts.length; spot++) {
			if (Object.keys(raceLog.getDefinedItemAtSpot(spot)).length === 0) {
				text += `${spot}: -\n`;
				continue;
			}

			text += `${spot}: `;
			for (const itemName in raceLog.getDefinedItemAtSpot(spot)) {
				const itemCount = raceLog.getItemSpot(spot, itemName);
				const spotTotal = raceLog.getTotalSpot(spot);
				const percent = ((itemCount / spotTotal) * 100).toFixed(2);
				text += `${itemName}(${itemCount} / ${spotTotal} -> ${percent}%)  `;
			}
			text += "\n";
		}

		// totals
		text += "\nTotal:\n";
		for (let i = 0; i < raceLog.items.length; i++) {
			const itemName = raceLog.items[i];
			const itemTotal = raceLog.getItemTotal(itemName);
			const allTotal = raceLog.data.total.all;
			const percent = ((itemTotal / allTotal) * 100).toFixed(2);
			text += `${itemName}: ${itemTotal} / ${allTotal} -> ${percent}%\n`;
		}

		alert(text);
	}
	raceLog.reset();
}

function startGame() {
	resetScreen();

	var nbKarts = strPlayer.length+aPlayers.length;
	if (!isOnline) {
		if (course == "BB") {
			for (var i=0;i<nbKarts;i++)
				aPlaces[i] = i+1;
		}
		else if (course == "CM")
			aPlaces = [1];
	}
	if (isTeamPlay())
		setupTeamColors();

	var cp0 = oMap.sections ? oMap.checkpoint.length-1:0;
	var rot0 = (oMap.startrotation==undefined)?180:oMap.startrotation;
	var dir0 = oMap.startdirection||0;

	var startRotation = rot0*Math.PI/180;
	var cosStart = Math.cos(startRotation), sinStart = Math.sin(startRotation);
	var wKarts = 27, hKarts = 130;
	var nbKartsPerLine = Math.max(2,Math.round((1+Math.sqrt((hKarts+4*(nbKarts-1)*wKarts)/hKarts))/2));
	function posKart(oKart, oPlace) {
		var shiftX = (((oPlace+1)%nbKartsPerLine)-(nbKartsPerLine-1)/2)*wKarts/(nbKartsPerLine-0.5), shiftY = oPlace*Math.min(12,hKarts/nbKarts);
		if (!dir0)
			shiftX = -shiftX;
		shiftX += 9;
		oKart.x -= shiftX*cosStart + shiftY*sinStart;
		oKart.y += shiftX*sinStart - shiftY*cosStart;
	}
	function realKartStats(normalizedStats) {
		return {
			acceleration: 0.2+Math.pow(normalizedStats[0],2)*0.8,
			speed: 0.875+normalizedStats[1]*0.25,
			handling: 0.2+normalizedStats[2]*0.8,
			mass: 0.5+normalizedStats[3]
		}
	}
	var isTT = timeTrialMode();
	var nbPlayers = strPlayer.length;
	if (onlineSpectatorId) nbPlayers = 0;
	for (var i=0;i<nbPlayers;i++) {
		var joueur = strPlayer[i];
		var oPlace = aPlaces[i];
		var oPlayer = {
			id : i,

			x : oMap.startposition[0],
			y : oMap.startposition[1],
			z : 0,

			personnage : joueur,

			speed : 0,
			speedinc : 0,
			heightinc : 0,
			stats : realKartStats(cp[joueur]),

			rotation : rot0,
			rotincdir : 0,
			rotinc : 0,
			changeView : 0,

			size : 1,
			sprite : new Sprite(joueur),
			cpu : false,
			aipoints : oMap.aipoints[0] || [],
			conditionOverrides : [],

			tourne : 0,
			tombe : 0,
			protect : false,

			roulette : 0,
			roulette2 : 0,
			arme : false,
			stash: false,
			maxspeed : 5.7,

			driftinc : 0,
			driftcpt : 0,
			drift : 0,
			turbodrift : 0,
			driftSprite: new Sprite("drift"),
			jumped : false,

			champi : 0,
			etoile : 0,
			megachampi : 0,
			mini : 0,
			using : []
		};
		if (isOnline)
			oPlayer.id = identifiant;
		if (isOnline)
			oPlayer.nick = aPseudos[i];
		if (iTeamPlay)
			oPlayer.team = aTeams[i];
		else
			oPlayer.team = -1;
		if (course != "BB") {
			posKart(oPlayer, isTT ? 1:oPlace);
			oPlayer.time = 0;
			oPlayer.tours = 1;
			oPlayer.demitours = cp0;
			//oPlayer.tours = oMap.tours;
			//oPlayer.demitours = cp0 ? oMap.checkpoint.length-2:oMap.checkpoint.length-1;
			//oPlayer.arme = "bloops";
			//oPlayer.roulette = 24;
			oPlayer.billball = 0;
			oPlayer.place = oPlace;
		}
		else {
			var iAI = isOnline ? oPlace-1:i;
			var iAIc = iAI%oMap.startposition.length;
			oPlayer.x = oMap.startposition[iAIc][0];
			oPlayer.y = oMap.startposition[iAIc][1];
			oPlayer.rotation = oMap.startposition[iAIc][2]*90;
			oPlayer.loose = false;
			oPlayer.ballons = [createBalloonSprite(oPlayer)];
			oPlayer.reserve = 4;
			oPlayer.place = oPlace;
		}
		oPlayer.lastcp = {
			x: oPlayer.x,
			y: oPlayer.y,
			rotation: oPlayer.rotation
		};
		oPlayer.initialPlace = oPlayer.place;
		oPlayers.push(oPlayer);
		aKarts.push(oPlayer);
	}

	for (i=0;i<aPlayers.length;i++) {
		var joueur = aPlayers[i];
		var inc = i+nbPlayers;
		var oPlace = aPlaces[inc];
		var kartDifficulty = iDificulty;
		if (course == "GP" && cupOpts && cupOpts.gp && cupOpts.gp.cpus && cupOpts.gp.cpus[i] && cupOpts.gp.cpus[i].difficulty != null)
			kartDifficulty = 4 + cupOpts.gp.cpus[i].difficulty * 0.5;
		var depart = (kartDifficulty-4)*2+Math.round(Math.random());
		if (course == "BB")
			depart = 2;
		var oEnemy = {
			id : inc,
			difficulty : kartDifficulty,

			speed : 0,
			speedinc : 0.5,
			heightinc : 0,
			stats : realKartStats([0.5,0.5,0.5,cp[joueur][3]]),

			rotation : rot0,
			rotincdir : 0,
			rotinc : 0,

			x : oMap.startposition[0],
			y : oMap.startposition[1],
			z : 0,

			size : 1,
			personnage : joueur,
			sprite : new Sprite(joueur),

			tourne : 0,
			tombe : 0,
			protect : false,

			roulette : 0,
			roulette2 : 0,
			arme : false,

			drift : 0,
			driftinc: 0,
			driftcpt: 0,
			driftSprite: new Sprite("drift"),

			champi : 0,
			etoile : 0,
			megachampi : 0,
			mini : 0,
			using : [],

			cpu : true,
			aipoint : 0,
			lastAItime : 0,
			aipoints : oMap.aipoints[0] || [],
			maxspeed : 5.7,
			maxspeed0: 5.7,
			conditionOverrides: oMap.initialConditionOverrides ? oMap.initialConditionOverrides.slice() : [],
			conditionOverridesHash: oMap.initialConditionOverridesHash
		};
		if (isOnline) {
			oEnemy.id = aIDs[i];
			if (aControllers[i])
				oEnemy.controller = aControllers[i];
			else
				oEnemy.cpu = false;
		}

		initAiPoints(oMap, oEnemy, inc);

		if (isOnline)
			oEnemy.nick = aPseudos[inc];
		if (iTeamPlay)
			oEnemy.team = aTeams[inc];
		else
			oEnemy.team = -1;
		if ((oEnemy.team != -1) || oEnemy.nick)
			oEnemy.marker = createMarker(oEnemy);
		if (course != "BB") {
			posKart(oEnemy, isTT ? 1:oPlace);
			oEnemy.tours = 1;
			oEnemy.demitours = cp0;
			//oEnemy.tours = oMap.tours;
			//oEnemy.demitours = oMap.checkpoint.length-1;
			oEnemy.billball = 0;
			if (!isOnline) {
				oEnemy.speed = (depart<2) ? 0 : 5.7;
				oEnemy.tourne = depart ? 0 : 42;
			}
			oEnemy.place = oPlace;
		}
		else {
			var corDir = [-6, -1, 6, 1];
			var iAI = isOnline ? oPlace-1:inc;
			var iAIc = iAI%oMap.startposition.length;
			oEnemy.x = oMap.startposition[iAIc][0];
			oEnemy.y = oMap.startposition[iAIc][1];
			oEnemy.rotation = oMap.startposition[iAIc][2]*90;
			oEnemy.loose = false;
			oEnemy.aipoint = oMap.startposition[iAIc][3];
			if (simplified)
				oEnemy.lastAI = oMap.startposition[iAIc][3] + corDir[oMap.startposition[iAIc][2]];
			oEnemy.ballons = [createBalloonSprite(oEnemy)];
			oEnemy.reserve = 4;
			oEnemy.place = iAI+1;
			if (!simplified && !isOnline)
				oEnemy.speed = oEnemy.maxspeed;
		}
		oEnemy.initialPlace = oEnemy.place;
		oEnemy.lastcp = {
			x: oEnemy.x,
			y: oEnemy.y,
			rotation: oEnemy.rotation
		};

		aKarts.push(oEnemy);
	}
	if (onlineSpectatorId) {
		oPlayers.push(aKarts[0]);
		oSpecCam = {
			playerId: 0,
			pos: {},
			aim: {},
			lastReset: 0,
			isSetup() {
				return !isNaN(this.pos.x)
			},
			move: function() {
				var smoothFactor = 0.3;
				this.pos.x = interpolateRaw(this.pos.x,this.aim.x, smoothFactor);
				this.pos.y = interpolateRaw(this.pos.y,this.aim.y, smoothFactor);
				this.pos.rotation = interpolateRaw(nearestAngle(this.pos.rotation,this.aim.rotation,360), this.aim.rotation, smoothFactor);
				this.lastReset++;

				var oKart = aKarts[this.playerId];
				smoothFactor = 2/(1+this.lastReset);
				this.aim.x = interpolateRaw(this.aim.x,oKart.x, smoothFactor);
				this.aim.y = interpolateRaw(this.aim.y,oKart.y, smoothFactor);
				this.aim.rotation = interpolateRaw(nearestAngle(this.aim.rotation,oKart.rotation, 360),oKart.rotation, smoothFactor);
			},
			reset: function(opts) {
				if (!opts) opts = {};
				this.resetAim();
				this.lastReset = opts.since || 0;
				if (!opts.smooth || !this.isSetup())
					this.resetPos();
			},
			resetAim: function() {
				var oKart = aKarts[this.playerId];
				this.aim.x = oKart.x;
				this.aim.y = oKart.y;
				this.aim.rotation = oKart.rotation;
			},
			resetPos: function() {
				this.pos.x = this.aim.x;
				this.pos.y = this.aim.y;
				this.pos.rotation = this.aim.rotation;
				if (lastState && lastState.cam) {
					lastState.cam.x = this.pos.x;
					lastState.cam.y = this.pos.y;
					lastState.cam.rotation = this.pos.rotation;
				}
				oContainers[0].style.opacity = 1;
				resetRenderState();
			}
		};
		getPlayerAtScreen = function(i) {
			return aKarts[oSpecCam.playerId];
		};
		getScreenPlayerIndex = function(getId) {
			var oKart = aKarts[getId];
			for (var i=0;i<oPlayers.length;i++) {
				if (getPlayerAtScreen(i) === oKart)
					return i;
			}
			return oPlayers.length;
		};
		if (!onlineSpectatorState || ((tnCourse+3000) > new Date().getTime()))
			oSpecCam.reset();
	}
	function accelerateKart() {
		this.speedinc = this.stats.acceleration*this.size;
		if (this.etoile) this.speedinc *= 5;
	}
	function turnKart(dir) {
		dir *= getMirrorFactor();
		if (clLocalVars.invertDirs)
			dir = -dir;
		this.rotincdir = this.stats.handling*dir;
		if (!this.driftinc && !this.tourne && !this.fell && this.ctrl && !this.cannon && (!this.rail || this.rail.exitCooldown)) {
			if (this.jumped)
				this.driftinc = dir;
		}
	}
	function spinKart(nb) {
		if (!this.tourne) {
			if (isOnline)
				playIfShould(this,"musics/events/spin.mp3");
			else
				playDistSound(this,"musics/events/spin.mp3",(course=="BB")?80:50);
		}
		this.frminv = 10;
		this.tourne = nb;
		resetWrongWay(this);
		fallRail(this);
	}
	function jumpKart() {
		this.ctrl = true;
		if (this.rail && this.rail.exitReason !== 'end') {
			if (!this.ctrled && !this.rail.exiting) {
				hopKart(this, 2);
				railTrick(this);
			}
		}
		else if (!this.z && !this.heightinc) {
			if (!this.driftinc && !this.tourne) {
				hopKart(this);
				if (this.rotincdir)
					this.driftinc = (this.rotincdir>0) ? 1:-1;
			}
		}
		else if (canTrick(this))
			stuntKart(this);
	}
	function actualKartSpeed() {
		return this.speed*sizeSpeedRatio(this)*fSelectedClass;
	}

	itemDistribution = selectedItemDistrib;
	if (course == "GP" && cupOpts && cupOpts.gp && cupOpts.gp.items) {
		var pickedItems = cupOpts.gp.items;
		if (pickedItems.index != null)
			itemDistribution = itemDistributions[getItemMode()][pickedItems.index];
		else if (pickedItems.value)
			itemDistribution = { name: pickedItems.name, value: pickedItems.value };
	}
	if (!itemDistribution)
		itemDistribution = itemDistributions[getItemMode()][0];
	if (!itemDistribution.value)
		itemDistribution = { value: itemDistribution };
	ptsDistribution = selectedPtDistrib;
	if (course == "GP" && cupOpts && cupOpts.gp && cupOpts.gp.points && cupOpts.gp.points.length)
		ptsDistribution = { value: cupOpts.gp.points.slice() };

	if (!isTT) {
		foreachLMap(function(lMap,pMap) {
			if (itemDistribution.value.length && pMap.arme) {
				for (var i=0;i<lMap.arme.length;i++)
					initItemSprite(lMap.arme[i]);
			}
			else if (pMap.arme) {
				delete pMap.arme;
				lMap.arme = [];
			}
		});
	}
	else {
		foreachLMap(function(lMap,pMap) {
			delete pMap.arme;
			lMap.arme = [];
		});
		for (var i=0;i<aKarts.length;i++) {
			aKarts[i].arme = "champiX3";
			aKarts[i].maxspeed0 = aKarts[i].maxspeed;
		}
		aKarts[0].roulette = 25;
		if (course == "CM") {
			for (var i=0;i<gPersos.length;i++) {
				var gPerso = gPersos[i];
				aKarts.push({
					speed : (depart<2) ? 0 : 5.7,
					speedinc : 0.5,
					heightinc : 0,
					stats : realKartStats(cp[gPerso]),

					rotation : rot0,
					rotincdir : 0,
					rotinc : 0,

					x : aKarts[0].x,
					y : aKarts[0].y,
					z : 0,

					size : 1,
					personnage : gPerso,
					sprite : new Sprite(gPerso),

					tourne : 0,
					tombe : 0,
					protect : false,

					roulette : 0,
					roulette2 : 0,
					arme : false,

					drift : 0,
					driftinc: 0,
					driftcpt: 0,
					driftSprite: new Sprite("drift"),

					champi : 0,
					etoile : 0,
					megachampi : 0,
					using : [],

					tours : 1,
					demitours: 0,

					cpu : false,
					aipoint : 0,
					aipoints : oMap.aipoints[0] || [],
					maxspeed : 5.7,
					maxspeed0 : 5.7,
					conditionOverrides: oMap.initialConditionOverrides ? oMap.initialConditionOverrides.slice() : [],
					conditionOverridesHash: oMap.initialConditionOverridesHash,

					place : 1
				});
			}
		}
		for (var i=oPlayers.length;i<aKarts.length;i++) {
			var jTrajet = jTrajets ? jTrajets[i-1] : [];
			var opacity = (iTrajet === jTrajet) ? 0:0.5;
			for (var j=0;j<oPlayers.length;j++) {
				aKarts[i].sprite[j].div.style.opacity = opacity;
				aKarts[i].driftSprite[j].div.style.opacity = opacity;
			}
		}
		var iTrajets = [iTrajet];
		for (var i=0;i<aKarts.length;i++) {
			(function(getId) {
				var aStunted = false, aJumped = false, aSmallJump = false;
				var oKart = aKarts[getId];
				oKart.stopDrifting = function() {
					oKart.tourne = 0;
					oKart.driftcpt = 0;
					oKart.driftinc = 0;
					resetDriftSprite(oKart);
				};
				oKart.stopStunt = function() {
					if (aStunted) {
						aStunted = false;
						oKart.tourne = 0;
					}
					var oSprite = oKart.sprite[0];
					if (oSprite.div.ahallowed) {
						oSprite.div.ahallowed = false;
						oSprite.div.style.backgroundColor = "";
						oSprite.div.style.backgroundImage = "";
						oSprite.div.style.backgroundRepeat = "";
						oSprite.div.style.backgroundSize = "";
						oSprite.img.style.opacity = 1;
					}
				}
				oKart.moveGhost = function(getInfos) {
					var oKart = aKarts[getId];
					if (oKart.tombe) {
						oKart.tombe--;
						if (!oKart.tombe)
							resetFall(oKart);
						if (!getId) {
							if (oKart.tombe === 19)
								oKart.sprite[getId].img.style.opacity = 1;
							oContainers[0].style.opacity = Math.abs(oKart.tombe-10)/10;
						}
					}
					var aX = oKart.x;
					var aY = oKart.y;
					var aZ = oKart.z;
					var aRotation = oKart.rotation;
					oKart.x = getInfos[0];
					oKart.y = getInfos[1];
					oKart.z = getInfos[2];
					oKart.rotation = getInfos[3];
					var getFlags = (getInfos[4]||"0000").split("");
					for (var j=0;j<4;j++)
						getFlags[j] = +getFlags[j];
					var rotincdir = 0;
					if (getFlags[2])
						rotincdir = 1;
					else if (getFlags[3])
						rotincdir = -1;
					oKart.rotincdir = oKart.stats.handling*rotincdir;
					var aTours = oKart.tours, aDemitours = oKart.demitours;
					if (checkpoint(oKart, oKart.x-aX,oKart.y-aY)) {
						oKart.tours++;
						oKart.demitours = getNextCp(oKart);
					}
					var effRotation = oKart.rotation-angleDrift(oKart);
					var ux = direction(0,effRotation), uy = direction(1,effRotation);
					oKart.speed = (oKart.x-aX)*ux + (oKart.y-aY)*uy;
					if (oKart.rail) {
						var bX = oKart.x, bY = oKart.y, bZ = oKart.z, bR = oKart.rotation, bL = oKart.rail.line;
						handleKartRail(getId,aX,aY,aZ);
						if (((oKart.x-bX)*(oKart.x-bX) + (oKart.y-bY)*(oKart.y-bY)) > 5) {
							if (isActivelyGrinding(oKart) && !oKart.z && (bL === oKart.rail.line)) {
								stopGrinding(getId);
								oKart.x = bX;
								oKart.y = bY;
								oKart.z = bZ;
								oKart.rotation = bR;
							}
						}
						if (!oKart.rail)
							delete oKart.z0;
					}
					else if (!oKart.rail && !(oKart.z>aZ))
						checkRailEnter(getId, aX,aY,aZ);
					handleCpChange(aTours,aDemitours, getId);
					handleConditionalOverrides(aX,aY, getId);
					if (oKart.z) {
						if (!aJumped) {
							aJumped = true;
							aSmallJump = true;
							oKart.stopDrifting();
						}
						if (oKart.z > 1.18)
							aSmallJump = false;
						var activeRail = isActivelyGrinding(oKart);
						if (activeRail)
							aSmallJump = false;
						if (aSmallJump) {
							if (getFlags[1]) {
								if (!oKart.driftinc && rotincdir)
									oKart.driftinc = rotincdir;
							}
						}
						else {
							if (aStunted) {
								oKart.tourne -= 1 + Math.round((11-Math.abs(11-oKart.tourne))*0.5);
								if (oKart.tourne < 8) {
									var oSprite = oKart.sprite[0];
									if (!oSprite.div.ahallowed) {
										oSprite.div.ahallowed = true;
										oSprite.div.style.backgroundImage = "url('images/halo.png')";
										oSprite.div.style.backgroundRepeat = "no-repeat";
										oSprite.div.style.backgroundSize = "contain";
										oSprite.img.style.opacity = 0.7;
									}
									if (oKart.tourne < 0)
										oKart.tourne = 0;
								}
							}
							else if ((getFlags[1] || activeRail) && !oKart.driftinc && !oKart.tombe) {
								aStunted = true;
								oKart.stopDrifting();
								oKart.tourne = 19;
								if (oKart.rail && !oKart.rail.exiting) {
									railTrick(oKart);
									oKart.figstate = 0;
									if (oKart.rail.shiftTilt)
										oKart.tourne = 0;
								}
							}
						}
						if (getFlags[0]) {
							oKart.tombe = 20;
							oKart.aX = aX;
							oKart.aY = aY;
							oKart.aRotation = aRotation;
							oKart.sprite[0].img.style.display = "none";
							oKart.stopStunt();
						}
					}
					else {
						if (aJumped) {
							aJumped = false;
							oKart.stopStunt();
						}
					}
					if (oKart.driftinc) {
						if (!getFlags[1])
							oKart.stopDrifting();
					}
					handleDriftCpt(getId);
				}
			})(i);
		}
		updateObjHud(0);
	}
	for (var i=0;i<aKarts.length;i++) {
		var oKart = aKarts[i];
		oKart.accelerate = accelerateKart;
		oKart.turn = turnKart;
		oKart.spin = spinKart;
		oKart.jump = jumpKart;
		oKart.actualSpeed = actualKartSpeed;
		for (var j=0;j<strPlayer.length;j++) {
			(function(sprite, driftSprite) {
				sprite.nbSprites = 24;
				driftSprite.nbSprites = 3;
				driftSprite.w = 63;
				driftSprite.h = 22;
				driftSprite.z = -0.544;
				sprite.img.onload = function() {
					sprite.w = this.naturalWidth/sprite.nbSprites;
					sprite.h = this.naturalHeight;
					driftSprite.z = -0.017 * sprite.h;
					delete this.onload;
				}
			})(oKart.sprite[j], oKart.driftSprite[j]);
		}
	}
	if (course != "CM") {
		for (var i=0;i<oPlayers.length;i++) {
			document.getElementById("infoPlace"+i).innerHTML = oPlayers[i].place;
			document.getElementById("infoPlace"+i).style.display = "block";
			var oColor = (oPlayers[i].team != -1) ? cTeamColors.light[oPlayers[i].team]:"";
			document.getElementById("infoPlace"+i).style.color = oColor;
			if ((course != "BB") && !onlineSpectatorId)
				document.getElementById("compteur"+i).style.color = oColor;
		}
	}
	gameControls = getGameControls();
	for (var i=0;i<oPlayers.length;i++)
		previouslyPressedBtns[i] = new Array();
	initKnockout();

	challengesForCircuit = {
		"end_game": [],
		"each_frame": [],
		"each_hit": [],
		"each_decor_hit": [],
		"each_kill": [],
		"each_item": [],
		"each_coin": [],
		"end_lap": [],
		"end_gp": []
	};
	if (!clGlobalVars) {
		clGlobalVars = {
			nbcircuits: 0
		};
	}
	var circuitId = getMapId(oMap);
	addCreationChallenges("track",circuitId);
	if (isCup) {
		if (isMCups) {
			var cupId = cupIDs[Math.floor((oMap.ref-1)/4)];
			addCreationChallenges("cup",cupId);
			for (var cupId in challenges["mcup"])
				addCreationChallenges("mcup",cupId);
		}
		else {
			for (var cupId in challenges["cup"])
				addCreationChallenges("cup",cupId);
		}
	}
	var challengesUsed = {};
	for (var verifType in challengesForCircuit) {
		var challengesForType = challengesForCircuit[verifType];
		for (var i=0;i<challengesForType.length;i++) {
			var challenge = challengesForType[i];
			challengesUsed[challenge.id] = true;
		}
	}
	for (var cid in clRuleVars) {
		if (!challengesUsed[cid])
			delete clRuleVars[cid];
	}
	if (clSelected && !challengesUsed[clSelected.id])
		clSelected = undefined;
	reinitLocalVars();
	if (clLocalVars.startPos) {
		oPlayers[0].x = clLocalVars.startPos.pos[0];
		oPlayers[0].y = clLocalVars.startPos.pos[1];
		oPlayers[0].rotation = 90 - clLocalVars.startPos.angle*180/Math.PI;
	}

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

	if ((strPlayer.length == 1) && !gameSettings.nomap && !clLocalVars.noMap) {
		initPlan(oMap);
		oPlanDiv.style.opacity = 0.01;
		oPlanDiv2.style.opacity = 0.01;
	}

	setTimeout(function() {
		if (oPlanDiv) oPlanDiv.style.opacity = "";
		if (oPlanDiv2) oPlanDiv2.style.opacity = "";
		render();
	}, 300);

	if (bMusic && !onlineSpectatorState) {
		var startingMusic = playSoundEffect("musics/events/"+ (course!="BB"?"start":"startbb") +".mp3");
		startingMusic.volume = vMusic;
		startingMusic.pause();
		setTimeout(function() {
			startingMusic.play();
		}, 300);
		startingMusic.blur();
	}

	bCounting = true;

	var oCounts = new Array();
	for (var i=0;i<strPlayer.length;i++) {
		oCounts[i] = [document.createElement("div"), new Image()];
		oCounts[i][0].id = "oCounts"+i;
		oCounts[i][0].style.position = "absolute";
		oCounts[i][0].style.width = (12*iScreenScale)+"px";
		oCounts[i][0].style.height = (12*iScreenScale)+"px";
		oCounts[i][0].style.overflow = "hidden";
		oCounts[i][0].style.top = (4*iScreenScale)+"px";
		oCounts[i][0].style.left = (8*iScreenScale)+"px";
		oCounts[i][0].style.zIndex = 10000;

		oCounts[i][1].src = "images/lakitu_depart.png";
		oCounts[i][1].style.position = "absolute";
		oCounts[i][1].style.left = "0px";
		oCounts[i][1].height = 12*iScreenScale;
		oCounts[i][1].className = "pixelated";

		oCounts[i][0].appendChild(oCounts[i][1]);
		oContainers[i].appendChild(oCounts[i][0]);

		oCounts[i].scrollLeft = 0;

		if (onlineSpectatorState)
			oCounts[i][0].style.display = "none";
	}

	var iCntStep = 0;
	var redrawCanvasHandler;
	var refreshGamepadHandler;

	var countDownMusic, goMusic;
	if ((bMusic || iSfx) && !onlineSpectatorState) {
		var vOpts = { vSnd: bMusic ? vMusic : vSfx };
		countDownMusic = loadMusic("musics/events/countdown.mp3", false, vOpts);
		countDownMusic.removeAttribute("loop");
		document.body.appendChild(countDownMusic);
		goMusic = loadMusic("musics/events/go.mp3", false, vOpts);
		goMusic.removeAttribute("loop");
		document.body.appendChild(goMusic);
		goMusic.blur();
		if (!isMobile() && !isChatting()) {
			var oDebug = document.createElement("input");
			document.body.appendChild(oDebug);
			oDebug.focus();
			oDebug.blur();
			document.body.removeChild(oDebug);
		}
	}

	// race counter before race starts
	var oRaceCounts;
	if ((course != "CM") && isLocalScore()) {
		oRaceCounts = new Array();
		for (var i=0;i<strPlayer.length;i++) {
			var oRaceCount = document.createElement("div");
			oRaceCount.style.position = "absolute";
			oRaceCount.style.right = Math.round(iScreenScale*0.6+1) +"px";
			oRaceCount.style.top = Math.round(iScreenScale*0.4-3) +"px";
			oRaceCount.style.color = "white";
			oRaceCount.style.zIndex = 30000;
			oRaceCount.style.fontFamily = '"MuseoModerno", Arial';
			oRaceCount.style.fontSize = Math.round(iScreenScale*2.4) +"px";
			var shadowShift = Math.round(iScreenScale/8) +"px";
			var shadowShift2 = Math.round(iScreenScale/4) +"px";
			oRaceCount.style.textShadow = "-"+shadowShift2+" 0 black, 0 "+shadowShift2+" black, "+shadowShift2+" 0 black, 0 -"+shadowShift2+" black, -"+shadowShift+" -"+shadowShift+" black, -"+shadowShift+" "+shadowShift+" black, "+shadowShift+" -"+shadowShift+" black, "+shadowShift+" "+shadowShift+" black";
			var sRaceLabel = (course == "BB") ? toLanguage("Battle", "Bataille") : toLanguage("Race", "Course");
			oRaceCount.innerHTML = sRaceLabel + " " + iRaceCount;
			hudScreens[i].appendChild(oRaceCount);
			oRaceCounts.push(oRaceCount);
		}
	}

	var willReplay = (fInfos && fInfos.replay);
	var fncCount = function() {
		if (iCntStep) {
			for (var i=0;i<strPlayer.length;i++)
				oCounts[i][0].scrollLeft = iCntStep * 12 * iScreenScale;
			if (iCntStep < 3) {
				for (var i=0;i<strPlayer.length;i++) {
					document.getElementById("decompte"+i).innerHTML--;
					oPlayers[i].speed += oPlayers[i].speedinc;
				}
				if (bMusic || iSfx) {
					countDownMusic.currentTime = 0;
					countDownMusic.play();
				}
			}
			else {
				clearTimeout(fncHandler);
				if (typeof MK_DEV !== "undefined" && MK_DEV) mkDevLog("raceStart", {race: iRaceCount, map: oMap.ref, replay: !!willReplay});
				if (typeof MK_DEV !== "undefined" && MK_DEV) mkDevLog("screen", {name: "race"});
				var currentPressedKeys = {};
				if (oPlayers[0].speedinc > 0)
					currentPressedKeys.up = true;
				for (var i=0;i<strPlayer.length;i++) {
					if (oRaceCounts)
						hudScreens[i].removeChild(oRaceCounts[i]);
					document.getElementById("decompte"+i).innerHTML = toLanguage('GO!', 'PARTEZ !');
					document.getElementById("decompte"+i).style.fontSize = iScreenScale * 12 + "px";
					document.getElementById("decompte"+i).style.top = Math.round(12.5*iScreenScale - 7) + "px";
					if (oPlayers[i].speed == 1) {
						oPlayers[i].speed = 11;
						clLocalVars.forwards = true;
					}
					else if (oPlayers[i].speed > 1) {
						oPlayers[i].spin(42);
						oPlayers[i].speed = 0;
					}
				}
				oChallengeCpts.style.visibility = "visible";
				for (var i=0;i<$speedometers.length;i++)
					$speedometers[i].style.visibility = "visible";
				if (course == "BB") {
					for (var i=0;i<aKarts.length;i++) {
						var oKart = aKarts[i];
						if (oKart.cpu)
							inflateNewBalloons(oKart);
					}
				}
				if (bMusic || iSfx) {
					if (onlineSpectatorId)
						iSfx = false;
					if (goMusic) {
						goMusic.play();
						goMusic.onended = function() {
							document.body.removeChild(countDownMusic);
							document.body.removeChild(goMusic);
						};
					}
				};
				forcePrepareEnding = true;
				setTimeout(
					function() {
						var stillRacing = (((kartIsPlayer(oPlayers[0]) && !oPlayers[0].loose) || onlineSpectatorId) && !finishing) || willReplay;
						for (var i=0;i<strPlayer.length;i++) {
							oContainers[i].removeChild(oCounts[i][0]);
							if (stillRacing||i)
								document.getElementById("infos"+i).style.display = "none";
						}
						var oInfos = document.getElementById("infos0");
						if (oInfos) {
							oInfos.style.fontFamily = "";
							oInfos.style.textStroke = oInfos.style.WebkitTextStroke = oInfos.style.MozTextStroke = "";
							oInfos.style.width = "";
							oInfos.style.top = iScreenScale * 7 + 10 +"px";
							oInfos.style.left = Math.round(iScreenScale*25+10 + (strPlayer.length-1)/2*(iWidth*iScreenScale+2)) +"px";
							oInfos.style.fontSize = iScreenScale * 4 +"px";
							oInfos.style.pointerEvents = "";
						}
						var $virtualPauseBtn = document.getElementById("virtualbtn-pause");
						if ($virtualPauseBtn)
							$virtualPauseBtn.style.display = "block";
						if (stillRacing) {
							var limitedOptions = (course != "CM" || isSingle);
							var btnFontSize = limitedOptions ? (iScreenScale*3):Math.round(iScreenScale*2.5);
							oInfos.innerHTML =
								'<tr><td><input type="button" style="font-size: '+ btnFontSize +'pt; width: 100%;" value=" &nbsp; '+ toLanguage('  RESUME  ', 'REPRENDRE') +' &nbsp; " id="reprendre" /></td></tr>'+
								'<tr><td style="font-size:'+ (iScreenScale*2) +'px">&nbsp;</td></tr>'+
								'<tr><td><input type="button" style="font-size: '+ btnFontSize +'pt; width: 100%;" value=" &nbsp; '+ toLanguage('  RETRY  ', 'RÉESSAYER') +' &nbsp; " id="recommencer" /></td></tr>'+
								(limitedOptions ? '':
									'<tr><td style="font-size:'+ (iScreenScale*2) +'px">&nbsp;</td></tr>'+
									'<tr><td><input type="button" style="font-size: '+ btnFontSize +'pt; width: 100%;" value="'+ toLanguage('  CHANGE RACE  ', 'CHANGER CIRCUIT') +'" id="changecircuit" /></td></tr>'
								)+
								'<tr><td style="font-size:'+ (iScreenScale*2) +'px">&nbsp;</td></tr>'+
								'<tr><td><input type="button" id="quitter" value=" &nbsp; '+ toLanguage('QUIT', 'QUITTER') +' &nbsp; " style="font-size: '+ btnFontSize +'pt; width: 100%;" /></td></tr>';
							oInfos.onkeydown = function(e) {
								var btnDir;
								switch (e.keyCode) {
								case 38:
									btnDir = -1;
									break;
								case 40:
									btnDir = 1;
									break;
								case 13:
									var focusingElt = document.activeElement;
									if (focusingElt && focusingElt.onclick && oInfos.contains(focusingElt) && iSfx) {
										setTimeout(function() {
											if (!document.onkeydown)
												playSoundEffect("musics/events/select.mp3");
										});
									}
									break;
								}
								if (btnDir) {
									var focusingElt = document.activeElement;
									if (focusingElt) {
										var inputs = Array.prototype.slice.call(document.querySelectorAll("#infos0 input, #infos0 button"));
										var nextElt = focusingElt;
										var currentId = inputs.indexOf(focusingElt);
										if (currentId != -1) {
											var i = currentId;
											do {
												i += btnDir;
												if (i < 0) i += inputs.length;
												if (i >= inputs.length) i = 0;
												var nextElt = inputs[i];
												if (nextElt && (nextElt.style.display != "none") && (nextElt.style.visibility != "hidden")) {
													nextElt.focus();
													if (iSfx)
														playSoundEffect("musics/events/move.mp3");
													break;
												}
											} while (i != currentId);
										}
									}
								}
							};
							document.getElementById("reprendre").onclick = reprendre;
							document.getElementById("recommencer").onclick = function() {
								interruptGame();
								removeGameMusics();
								removeHUD();
								clearResources();
								for (var i=0;i<oContainers.length;i++)
									$mkScreen.removeChild(oContainers[i]);
								fInfos = {
									player:strPlayer,
									distribution:itemDistribution,
									ptsdistrib:ptsDistribution,
									cc:fSelectedClass,
									mirror:bSelectedMirror,
									double_items:oDoubleItemsEnabled,
									map:oMap.ref,
									difficulty:iDificulty,
									cl:clSelected
								};
								if (course == "CM") {
									fInfos.perso = gPersos;
									fInfos.cpu_route = jTrajets;
									fInfos.my_record = gRecord;
									fInfos.ow_record = gOverwriteRecord;
									fInfos.lap_times = iLapTimes;
								}
								document.getElementById("infos0").style.display = "none";
								if (strPlayer.length == 1)
									removePlan();
								oBgLayers.length = 0;
								if (resetScores()) {
									if (course == "GP")
										fInfos.map -= (oMap.ref+3)%4;
									else if (course != "CM")
										delete fInfos.map;
								}
								resetEvents();
								resetApp();
							};
							if (!limitedOptions) {
								document.getElementById("changecircuit").onclick = function() {
									interruptGame();
									removeGameMusics();
									removeHUD();
									clearResources();
									$mkScreen.removeChild(oContainers[0]);
									fInfos = {
										player:strPlayer,
										distribution:itemDistribution,
										ptsdistrib:ptsDistribution,
										cc:fSelectedClass,
										mirror:bSelectedMirror,
										double_items:oDoubleItemsEnabled,
										perso:new Array(),
										cl:clSelected
									};
									document.getElementById("infos0").style.display = "none";
									if (strPlayer.length == 1)
										removePlan();
									oBgLayers.length = 0;
									resetEvents();
									resetApp();
								};
							}
							document.getElementById("quitter").onclick = quitter;
							if (onlineSpectatorId) {
								oInfos.innerHTML =
									'<tbody style="text-align: left; color: white; font-weight: normal; text-shadow: black -1px -1px, black -1px 1px, black 1px -1px, black 1px 1px">'
									  + '<tr><td style="font-weight: bold; text-decoration: underline; font-size: 1.1em; text-shadow: #030 -1px -1px, #030 -1px 1px, #030 1px -1px, #030 1px 1px">'+ toLanguage("Spectator mode", "Mode spectateur") +'</td></tr>'
									  + '<tr><td>'+ toLanguage("Switch player:", "Changer de joueur :") +' <strong style="font-size: 1.4em; line-height: 1.1em">&larr; &rarr;</strong></td></tr>'
									  + '<tr><td>'+ toLanguage("Exit: Escape", "Quitter : Echap") +'</td></tr>'
									+ '</tbody>';
								oInfos.style.left = (10 + iScreenScale) +"px";
								oInfos.style.top = (10 + iScreenScale) +"px";
								oInfos.style.fontSize = Math.round(iScreenScale * 1.75) +"px";
								oInfos.style.display = "";
								oInfos.style.visibility = "";
								document.body.style.cursor = "default";
							}
						}
						bCounting = false;
					}
				);
				setTimeout(function() {
					for (var i=0;i<strPlayer.length;i++) {
						var oStarter = document.getElementById('decompte'+i);
						if (oStarter)
							hudScreens[i].removeChild(oStarter);
					}
					if (bMusic && !oMusicEmbed) {
						unpauseMusic(mapMusic);
						forceStartMusic = true;
					}
				}, onlineSpectatorState ? 1 : 1000);

				if (!pause || !fInfos.replay) {
					function handleInputPressed(gameAction) {
						switch (gameAction) {
							case "up":
								currentPressedKeys[gameAction] = true;
								oPlayers[0].accelerate();
								break;
							case "left":
								currentPressedKeys[gameAction] = true;
								oPlayers[0].turn(1);
								break;
							case "right":
								currentPressedKeys[gameAction] = true;
								oPlayers[0].turn(-1);
								break;
							case "down":
								currentPressedKeys[gameAction] = true;
								if (isRdDisabled() && oPlayers[0].driftinc)
									oPlayers[0].speedinc = 0;
								else {
									oPlayers[0].speedinc = -0.2;
									if (oPlayers[0].driftinc)
										clLocalVars.revDrifted = true;
								}
								break;
							case "jump":
								if (pause) break;
								if (!isJumpEnabled()) break;
								oPlayers[0].jump();
								break;
							case "pause":
								if (isOnline) break;
								if (!pause) {
									if (!bCounting) {
										document.getElementById("infos0").style.display = "";
										interruptGame();
										pauseSounds();
										var retryButton = document.getElementById("recommencer");
										if (retryButton && ((course == "CM") || clSelected))
											retryButton.focus();
										else {
											var resumeButton = document.getElementById("reprendre");
											if (resumeButton)
												resumeButton.focus();
										}
									}
								}
								else
									reprendre(true);
								break;
							case "balloon" :
								if (pause) return;
								if (course == "BB") {
									if ((oPlayers[0].tourne<5) && oPlayers[0].reserve && oPlayers[0].ballons.length && oPlayers[0].ballons.length < 3 && !oPlayers[0].sprite[0].div.style.opacity) {
										oPlayers[0].ballons[oPlayers[0].ballons.length] = createBalloonSprite(oPlayers[0]);
										oPlayers[0].reserve--;
										updateBalloonHud(document.getElementById("compteur0"),oPlayers[0]);
										clLocalVars.inflatedBalloons++;
										updateChallengeHud("inflated", clLocalVars.inflatedBalloons);
										playIfShould(oPlayers[0],"musics/events/balloon.mp3");
									}
								}
								break;
							case "quit":
								if (!bCounting)
									quitter();
								break;
							case "cheat":
								if (!isOnline && (course != "GP") && (course != "CM"))
									openCheats();
								break;
							case "up_p2":
								if (!oPlayers[1]) return;
								oPlayers[1].accelerate();
								break;
							case "left_p2":
								if (!oPlayers[1]) return;
								oPlayers[1].turn(1);
								break;
							case "right_p2":
								if (!oPlayers[1]) return;
								oPlayers[1].turn(-1);
								break;
							case "down_p2":
								if (!oPlayers[1]) return;
								oPlayers[1].speedinc = -0.2;
								break;
							case "jump_p2":
								if (pause) break;
								if (!oPlayers[1]) return;
								oPlayers[1].jump();
								return false;
							case "balloon_p2":
								if (pause) return;
								if (!oPlayers[1]) return;
								if (course == "BB") {
									if ((oPlayers[0].tourne<5) && oPlayers[1].reserve && oPlayers[1].ballons.length && oPlayers[1].ballons.length < 3 && !oPlayers[1].sprite[0].div.style.opacity) {
										oPlayers[1].ballons[oPlayers[1].ballons.length] = createBalloonSprite(oPlayers[1]);
										oPlayers[1].reserve--;
										updateBalloonHud(document.getElementById("compteur1"),oPlayers[1]);
									}
								}
								break;
						}
					}
					function handleInputReleased(gameAction) {
						switch (gameAction) {
							case "item":
							case "item_back":
							case "item_fwd":
								if (!oPlayers[0].tourne && !oPlayers[0].cannon && !pause)
									arme(0, ("item_back" === gameAction), ("item_fwd" === gameAction));
								break;
							case "up":
								currentPressedKeys.up = false;
								oPlayers[0].speedinc = 0;
								retriggerInputIfPressed("down");
								break;
							case "left":
								currentPressedKeys.left = false;
								oPlayers[0].rotincdir = 0;
								retriggerInputIfPressed("right");
								break;
							case "right":
								currentPressedKeys.right = false;
								oPlayers[0].rotincdir = 0;
								retriggerInputIfPressed("left");
								break;
							case "down":
								currentPressedKeys.down = false;
								oPlayers[0].speedinc = 0;
								retriggerInputIfPressed("up");
								break;
							case "jump":
								if (pause) break;
								delete oPlayers[0].ctrl;
								if (oPlayers[0].driftinc) {
									oPlayers[0].driftinc = 0;
									releaseDriftTurbo(oPlayers[0]);
									oPlayers[0].driftcpt = 0;
									if (oPlayers[0].driftSound) {
										oPlayers[0].driftSound.pause();
										oPlayers[0].driftSound = undefined;
									}
								}
								oPlayers[0].ctrled = false;
								if (oPlayers[0].jumped) {
									if (oPlayers[0].z || oPlayers[0].heightinc)
										oPlayers[0].ctrled = true;
								}
								break;
							case "rear":
								if (!clLocalVars.rearView)
									showRearView(0);
								break;
							case "item_p2":
							case "item_back_p2":
							case "item_fwd_p2":
								if (!oPlayers[1].tourne && !oPlayers[1].cannon && !pause)
									arme(1, ("item_back_p2" === gameAction), ("item_fwd_p2" === gameAction));
								break;
							case "up_p2":
								if (!oPlayers[1]) return;
								oPlayers[1].speedinc = 0;
								break;
							case "left_p2":
								if (!oPlayers[1]) return;
								oPlayers[1].rotincdir = 0;
								break;
							case "right_p2":
								if (!oPlayers[1]) return;
								oPlayers[1].rotincdir = 0;
								break;
							case "down_p2":
								if (!oPlayers[1]) return;
								oPlayers[1].speedinc = 0;
								break;
							case "jump_p2":
								if (pause) break;
								if (!oPlayers[1]) return;
								delete oPlayers[1].ctrl;
								if (oPlayers[1].driftinc) {
									oPlayers[1].driftinc = 0;
									releaseDriftTurbo(oPlayers[1]);
									oPlayers[1].driftcpt = 0;
									if (oPlayers[1].driftSound) {
										oPlayers[1].driftSound.pause();
										oPlayers[1].driftSound = undefined;
									}
								}
								oPlayers[1].ctrled = false;
								if (oPlayers[1].jumped) {
									if (oPlayers[1].z || oPlayers[1].heightinc)
										oPlayers[1].ctrled = true;
								}
								break;
							case "rear_p2":
								if (!oPlayers[1]) return;
								showRearView(1);
						}
					}
					function retriggerInputIfPressed(gameAction) {
						if (currentPressedKeys[gameAction])
							handleInputPressed(gameAction);
					}
					document.onkeydown = function(e) {
						if (forceStartMusic) {
							try {
								if (mapMusic.yt)
									mapMusic.yt.playVideo();
								forceStartMusic = false;
							}
							catch (e2) {
							}
						}
						else if (forcePrepareEnding) {
							try {
								if (endingMusic.yt) {
									endingMusic.yt.setVolume(0);
									endingMusic.yt.playVideo();
									setTimeout(function() {
										endingMusic.yt.seekTo(0,true);
										endingMusic.yt.setVolume(100*vMusic);
										endingMusic.yt.pauseVideo();
									}, 1000);
								}
								forcePrepareEnding = false;
							}
							catch (e2) {
							}
						}
						if (clLocalVars.fastForward) return;
						if (onlineSpectatorId)
							return handleSpectatorInput(e);
						var gameAction = getGameAction(e);
						if (!gameAction) return;
						hadInputDuringRace = true;
						var aElt = document.activeElement;
						if (aElt && (aElt.tagName == "INPUT") && (aElt.type != "button") && (aElt.type != "submit") && e.keyCode) return;
						if (e.preventDefault)
							e.preventDefault();
						handleInputPressed(gameAction, e.keyIntensity);
					}
					document.onkeyup = function(e) {
						if (onlineSpectatorId) return;
						var gameAction = getGameAction(e);
						if (!gameAction) return;
						var aElt = document.activeElement;
						if (aElt && (aElt.tagName == "INPUT") && (aElt.type != "button") && (aElt.type != "submit") && e.keyCode) return;
						handleInputReleased(gameAction);
					}
					window.releaseOnBlur = function() {
						if (onlineSpectatorId) return;
						currentPressedKeys = {};
						for (var i=0;i<oPlayers.length;i++) {
							if (!ctrlSettings.autoacc)
								oPlayers[i].speedinc = 0;
							oPlayers[i].rotincdir = 0;
							stopDrifting(i, { preserveGrinding: true });
						}
					};
					window.addEventListener("blur", window.releaseOnBlur);
					if (isMobile()) {
						if (ctrlSettings.autoacc) {
							var $accButton = document.getElementById("virtualbtn-accelerate");
							if ($accButton && $accButton.dataset) {
								$accButton.ontouchend = undefined;
								if (!$accButton.dataset.pressed) {
									var e = new Event('touchstart');
									$accButton.dispatchEvent(e);
								}
							}
							else
								doPressKey("up");
						}
					}
					if (!window.onbeforeunload)
						window.onbeforeunload = logGameTime;
					pause = false;
					if (course == "CM")
						iTrajet = new Array();
					clearInterval(redrawCanvasHandler);
					clearInterval(refreshGamepadHandler);
					if (clLocalVars.delayedStart) {
						oPlayers[0].speed = 0;
						var aSpeedInc = oPlayers[0].speedinc;
						oPlayers[0].speedinc = 0;
						var tUntil = clLocalVars.delayedStart*1000/67;
						nbFrames = 1;
						function fastCycle() {
							if (pause) {
								if (timer < tUntil) {
									setTimeout(fastCycle,1);
									runOneFrame();
								}
								else {
									delete clLocalVars.fastForward;
									oPlayers[0].speedinc = aSpeedInc;
									nbFrames = iFps;
									reprendre = resume;
									reprendre(false);
								}
							}
						}
						pause = true;
						clLocalVars.fastForward = true;
						var resume = reprendre;
						reprendre = function(){};
						fastCycle();
					}
					else
						cycle();
					bRunning = true;
				}
				else {
					pause = false;
					function revoir() {
						if (pause)
							return;
						for (var i=0;i<iTrajets.length;i++) {
							var oKart = aKarts[i];
							var getInfos = iTrajets[i][timer];
							if (getInfos) {
								var aPosX = oKart.x, aPosY = oKart.y;
								oKart.moveGhost(getInfos);
								updateSpeedometer(i, aPosX,aPosY);
							}
							else {
								if (oKart.aipoint == undefined) {
									oKart.aipoint = 0;
									oKart.lastAItime = 0;
									oKart.arme = false;
									oKart.maxspeed = 5.7;
									if (!i) {
										oKart.tourne = 0;
										oKart.stopDrifting();
										oKart.stopStunt();
									}
								}
								if (oKart.demitours === undefined) {
									var tours = oKart.tours, demitours = oKart.demitours;
									oKart.tours = oMap.tours+1;
									oKart.demitours = 0;
									handleCpChange(tours,demitours, i);
								}
								ai(oKart);
								var aSfx = iSfx;
								iSfx = false;
								move(i);
								iSfx = aSfx;
							}
						}
						timer++;
						showTimer(timer*SPF);
						//if (!(timer%100))
						//	oKart.changeView = Math.floor(Math.random()*21)*(360/21);

						oPlayers[0].cpu = false;
						moveDecor();
						oPlayers[0].cpu = true;
						setTimeout((timer != iTrajet.length) ? revoir : function(){var oKart=aKarts[0];var tours=oKart.tours,demitours=oKart.demitours;oKart.tours=oMap.tours+1;oKart.demitours=0;handleCpChange(tours,demitours,0);oKart.aipoint=0;oKart.changeView=180;oKart.maxspeed=5.7;oKart.speed=5.7;oKart.tourne=0;oKart.stopDrifting();oKart.stopStunt();if($speedometers[0])$speedometers[0].style.display="none";document.onkeyup=undefined;document.getElementById("infos0").style.display="";var firstButton = document.getElementById("infos0").getElementsByTagName("input")[0];if (firstButton)firstButton.focus();timerMS=iRecord;showTimer(timerMS);if(bMusic||iSfx){startEndMusic()}cycle()},SPF);
						render();
					}
					for (i=0;i<aKarts.length;i++) {
						aKarts[i].cpu = true;
						aKarts[i].tours = 1;
						aKarts[i].demitours = 0;
					}
					for (i=0;i<gPersos.length;i++)
						iTrajets.push(jTrajets[i]);
					clearInterval(redrawCanvasHandler);
					clearInterval(refreshGamepadHandler);
					revoir();
					pause = false;
					setTimeout(function() {
						continuer();
						document.querySelector("#enregistrer input").style.display = "none";
					});
					document.onkeyup = function(e) {
						var gameAction = getGameAction(e);
						if (gameAction == "pause" && !bCounting) {
							document.getElementById("infos0").style.display = (document.getElementById("infos0").style.display == "none") ? "" : "none";
							var firstButton = document.getElementById("infos0").getElementsByTagName("input")[0];
							if (firstButton)
								firstButton.focus();
						}
						else if (gameAction == "quit")
							quitter();
					}
				}
				fInfos = undefined;
				return;
			}
		}
		else {
			for (var i=0;i<strPlayer.length;i++)
				document.getElementById("decompte"+i).style.visibility = "";
			if (bMusic || iSfx)
				countDownMusic.play();
			document.body.style.cursor = "default";
			if (typeof MK_DEV !== "undefined" && MK_DEV) mkDevLog("screen", {name: "countdown", race: iRaceCount});
			fncHandler = setInterval(fncCount,(typeof MK_DEV !== "undefined" && MK_DEV ? mkDevTime(1000):1000));
		}
		iCntStep++;
	}
	var fncHandler;
	function showTeam(tnCountdown) {
		var oTeam = oPlayers[0].team;
		var oDiv = document.createElement("div");
		oDiv.style.position = "absolute";
		oDiv.style.zIndex = 10000;
		oDiv.style.left = "0px";
		oDiv.style.top = (iScreenScale*12) +"px";
		oDiv.style.width = (iScreenScale*iWidth) +"px";
		oDiv.style.textAlign = "center";
		oDiv.style.fontSize = (iScreenScale*6) +"px";
		oDiv.style.fontWeight = "bold";
		oDiv.style.color = cTeamColors.light[oTeam];
		oDiv.innerHTML = toLanguage("You are ", "Vous êtes ") + cTeamColors.name2[oTeam];
		var dispDelay = Math.min(1500,tnCountdown-1000);
		if (dispDelay > 500) {
			setTimeout(function() {
				oContainers[0].appendChild(oDiv);
				setTimeout(function() {
					oContainers[0].removeChild(oDiv);
				}, dispDelay);
			}, 500);
		}
	}

	if (iSfx && !fInfos.replay && !onlineSpectatorId)
		setTimeout(startEngineSound,bMusic ? 2600:1100);
	if (isOnline) {
		var tnCountdown = tnCourse-new Date().getTime();
		if (onlineSpectatorState) {
			iCntStep = 3;
			tnCountdown += 4000;
			for (var i=0;i<aKarts.length;i++)
				aKarts[i].speedinc = 0;
			if (tnCountdown < 0) tnCountdown = 0;
		}
		else {
			if (iTeamPlay && !onlineSpectatorId)
				showTeam(tnCountdown);
		}
		setTimeout(fncCount,tnCountdown);
	}
	else
		setTimeout(fncCount,(typeof MK_DEV !== "undefined" && MK_DEV ? mkDevTime(bMusic?3000:1500):bMusic?3000:1500));
	if (isMobile()) {
		if (onlineSpectatorId)
			showSpectatorKeyboard();
		else {
			switch (ctrlSettings.mode) {
			case "gestures":
				setupGestureEvents();
				break;
			case "external":
				break;
			default:
				showVirtualKeyboard();
			}

			setupCommonMobileControls();
		}
	}
	if (gameControls.gamepad) {
		refreshGamepadHandler = setInterval(handleGamepadEvents, SPF);
	}
	var oMapImg = oMap.mapImg;
	if (oMapImg.image) {
		redrawCanvasHandler = setTimeout(function() {
			redrawCanvasHandler = setInterval(function() {
				for (var i=0;i<oPlayers.length;i++) {
					var oPlayer = oPlayers[i];
					redrawCanvas(i, oPlayer, oMap);
				}
			}, 100);
		}, 100);
	}
	if (clLocalVars.backwardsStart || clLocalVars.rearView)
		showRearView(0);
	if (!isOnline)
		document.body.style.cursor = "default";
}

