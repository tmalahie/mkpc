var lambdaReturnsTrue = function(scope){return true};
var challengeRules = {
	"finish_circuit": {
		"verify": "end_game",
		"is_tt_compatible": true,
		"reset_on_fail": true,
		"success": lambdaReturnsTrue
	},
	"finish_circuit_first": {
		"verify": "end_game",
		"is_tt_compatible": true,
		"reset_on_fail": true,
		"success": function(scope) {
			return (course != "CM") && (oPlayers[0].place == 1);
		}
	},
	"finish_circuit_time": {
		"verify": "end_game",
		"is_tt_compatible": true,
		"reset_on_fail": true,
		"initSelected": function(scope) {
			setChallengeCountdown(scope.value, false);
		},
		"success": function(scope) {
			return (getActualGameTime() <= scope.value);
		}
	},
	"finish_arena": {
		"verify": "end_game",
		"reset_on_fail": true,
		"success": lambdaReturnsTrue
	},
	"finish_arena_first": {
		"verify": "end_game",
		"reset_on_fail": true,
		"success": function(scope) {
			return (oPlayers[0].place == 1);
		}
	},
	"hit": {
		"verify": "each_hit",
		"initLocalVars": function(scope) {
			clLocalVars.myItems = [];
			clLocalVars.nbHits = 0;
		},
		"initSelected": function(scope) {
			addChallengeHud("hits", {
				title: toLanguage("Hits","Touchés"),
				value: clLocalVars.nbHits,
				out_of: scope.value
			});
		},
		"success": function(scope) {
			if (clLocalVars.nbHits >= scope.value)
				return true;
		}
	},
	"eliminate": {
		"verify": "each_kill",
		"initLocalVars": function(scope) {
			clLocalVars.myItems = [];
			clLocalVars.killed = [];
			clLocalVars.nbKills = 0;
			clLocalVars.nbHits = 0;
		},
		"initSelected": function(scope) {
			addChallengeHud("kills", {
				title: toLanguage("Defeated","Eliminés"),
				value: clLocalVars.nbKills,
				out_of: scope.value
			});
		},
		"success": function(scope) {
			if (clLocalVars.nbKills >= scope.value)
				return true;
		}
	},
	"survive": {
		"verify": "each_frame",
		"initSelected": function(scope) {
			setChallengeCountdown(scope.value, true);
		},
		"success": function(scope) {
			if (getActualGameTime() >= scope.value)
				return true;
		}
	},
	"reach_zone": {
		"verify": "each_frame",
		"initLocalVars": function(scope) {
			if (!scope.zones) scope.zones = classifyByShape(scope.value);
		},
		"success": function(scope) {
			var zones = scope.zones;
			var posX = oPlayers[0].x;
			var posY = oPlayers[0].y;
			var oRectangles = zones.rectangle;
			for (var i=0;i<oRectangles.length;i++) {
				if (pointInRectangle(posX,posY, oRectangles[i]))
					return true;
			}
			var oPolygons = zones.polygon;
			for (var i=0;i<oPolygons.length;i++) {
				if (pointInPolygon(posX,posY, oPolygons[i]))
					return true;
			}
		}
	},
	"reach_zones": {
		"verify": "each_frame",
		"initLocalVars": function(scope) {
			if (!scope.zones) scope.zones = classifyByShape(scope.value);
			clLocalVars.reached = [];
			clLocalVars.reached.length = scope.value.length;
			for (var i=0;i<clLocalVars.reached.length;i++)
				clLocalVars.reached[i] = false;
			clLocalVars.nbPass = 0;
		},
		"initSelected": function(scope) {
			addChallengeHud("zones", {
				title: toLanguage("Zones","Zones"),
				value: clLocalVars.nbPass,
				out_of: scope.value.length
			});
		},
		"success": function(scope,ruleVars,challenge) {
			var zones = scope.zones;
			var allZones = scope.value;
			var posX = oPlayers[0].x;
			var posY = oPlayers[0].y;
			var oRectangles = zones.rectangle;
			var reachedZones = [];
			for (var i=0;i<oRectangles.length;i++) {
				if (pointInRectangle(posX,posY, oRectangles[i]))
					reachedZones.push(allZones.indexOf(oRectangles[i]));
			}
			var oPolygons = zones.polygon;
			for (var i=0;i<oPolygons.length;i++) {
				if (pointInPolygon(posX,posY, oPolygons[i]))
					reachedZones.push(allZones.indexOf(oPolygons[i]));
			}
			reachedZones.sort();
			for (var i=0;i<reachedZones.length;i++) {
				var reachedZone = reachedZones[i];
				if (clLocalVars.reached[reachedZone]) continue;
				if (scope.ordered) {
					if (reachedZone && !clLocalVars.reached[reachedZone-1])
						break;
				}
				clLocalVars.reached[reachedZone] = true;
				clLocalVars.nbPass++;
				if (iSfx) {
					if (challenge === clSelected)
						playSoundEffect("musics/events/clpass.mp3");
				}
				updateChallengeHud("zones", clLocalVars.nbPass);
				if (clLocalVars.nbPass >= allZones.length)
					return true;
			}
		}
	},
	"complete_laps": {
		"verify": "end_lap",
		"success": function(scope) {
			if (oPlayers[0].tours > scope.value)
				return true;
		}
	},
	"hit_items": {
		"verify": "each_item",
		"initLocalVars": function(scope) {
			clLocalVars.nbItems = 0;
			clLocalVars.itemsHit = {};
			clLocalVars.totalItems = countInLMap(function(pMap) {
				return pMap.arme && pMap.arme.length;
			});
			setTimeout(function() {
				var totalItems = 0;
				foreachLMap(function(lMap,pMap, lapId) {
					var lapItemsHit = [];
					if (pMap.arme) {
						lapItemsHit.length = pMap.arme.length;
						totalItems += pMap.arme.length;
					}
					else {
						var pArme = lMap.arme;
						for (var i=0;i<lapId;i++) {
							if (lMaps[i].arme === pArme) {
								lapItemsHit = clLocalVars.itemsHit[i];
								break;
							}
						}
					}
					clLocalVars.itemsHit[lapId] = lapItemsHit;
				});
				clLocalVars.totalItems = totalItems;
			});
		},
		"initSelected": function(scope) {
			setTimeout(function() {
				addChallengeHud("items", {
					title: toLanguage("Items","Objets"),
					value: clLocalVars.nbItems,
					out_of: scope.nb || clLocalVars.totalItems
				});
			});
		},
		"success": function(scope) {
			if (clLocalVars.nbItems >= (scope.nb || clLocalVars.totalItems))
				return true;
		}
	},
	"collect_coins": {
		"verify": "each_coin",
		"initLocalVars": function(scope) {
			clLocalVars.nbCoins = 0;
			if (!scope.nb)
				scope.nb = scope.value.length;
		},
		"initSelected": function(scope) {
			if (!oMap.coins) {
				var oCoins = [];
				for (var i=0;i<scope.value.length;i++) {
					var oCoin = scope.value[i];
					var mCoin = {
						x: oCoin[0],
						y: oCoin[1],
						theta: 2*Math.PI*Math.random(),
						sprite: new Sprite("coin")
					};
					for (var j=0;j<oPlayers.length;j++) {
						mCoin.sprite[j].img.style.width = "100%";
						mCoin.sprite[j].w = 24;
						mCoin.sprite[j].h = 24;
					}
					oCoins.push(mCoin);
				}
				foreachLMap(function(lMap) {
					lMap.coins = oCoins;
				});
			}
			addChallengeHud("coins", {
				title: toLanguage("Coins","Pièces"),
				value: clLocalVars.nbCoins,
				out_of: scope.nb
			});
		},
		"success": function(scope) {
			if (clLocalVars.nbCoins >= scope.nb)
				return true;
		}
	},
	"destroy_decors": {
		"verify": "each_decor_hit",
		"initLocalVars": function(scope) {
			if (!clLocalVars.nbDecorHits)
				clLocalVars.nbDecorHits = {};
			var allDecors = scope.value;
			if (typeof allDecors === "string") {
				allDecors = [{
					key: scope.value,
					nb: scope.nb
				}]
				scope.value = allDecors;
			}
			allDecors.forEach(function(decorData) {
				clLocalVars.nbDecorHits[decorData.key] = 0;
				if (!decorData.nb) {
					decorData.nb = countInLMap(function(pMap) {
						return pMap.decor && pMap.decor[decorData.key] && pMap.decor[decorData.key].length;
					});
					decorData.shouldInitToAll = true;
				}
				if (decorData.shouldInitToAll) {
					setTimeout(function() {
						decorData.nb = countInLMap(function(pMap) {
							return pMap.decor && pMap.decor[decorData.key] && pMap.decor[decorData.key].length;
						});
					});
				}
			});
		},
		"initSelected": function(scope) {
			setTimeout(function() {
				var allDecors = scope.value;
				allDecors.forEach(function(decorData) {
					var hudKey = "decors."+decorData.key;
					addChallengeHud(hudKey, {
						title: toLanguage("Destroyed","Détruit"),
						value: 0,
						out_of: decorData.nb
					});
					var decorBehavior = decorBehaviors[decorData.key];
					if (!decorBehavior) return;
					var decorExtra = getDecorExtra(decorBehavior);
					if (!decorExtra) return;
					var customDecor = decorExtra.custom;
					function addDecorIcon(src) {
						var dIcon = document.createElement("img");
						dIcon.src = src;
						dIcon.style.position = "relative";
						dIcon.style.top = Math.round(iScreenScale*0.15) +"px";
						dIcon.style.height = Math.round(iScreenScale*1.6) +"px";
						dIcon.style.marginRight = Math.round(iScreenScale/2) +"px";
						clHud[hudKey].$cpt.insertBefore(dIcon, clHud[hudKey].$label.firstNode);
					}
					if (customDecor) {
						getCustomDecorData(customDecor, function(res) {
							addDecorIcon(res.map);
						});
					}
					else
						addDecorIcon("images/map_icons/"+decorData.key+".png");
				});
			});
		},
		"success": function(scope) {
			var allDecors = scope.value;
			for (var i=0;i<allDecors.length;i++) {
				var decorData = allDecors[i];
				var success = (clLocalVars.nbDecorHits[decorData.key] >= decorData.nb);
				if (!success) return;
			}
			return true;
		}
	},
	"gold_cup": {
		"verify": "end_gp",
		"initRuleVars": function() {
			return {nbcircuits: 0};
		},
		success: function(scope, ruleVars) {
			if (clLocalVars.endGP && (ruleVars.nbcircuits == 4))
				return (oPlayers[0].place == 1);
		},
		"next_circuit": function(ruleVars) {
			ruleVars.nbcircuits++;
		}
	},
	"gold_cups": {
		"verify": "end_gp",
		"initRuleVars": function(challenge) {
			return {challenge: challenge, nbcircuits: 0};
		},
		"success": function(scope, ruleVars) {
			if (clLocalVars.endGP && (ruleVars.nbcircuits == 4))
				return (oPlayers[0].place == 1);
		},
		"post_success": function(scope, ruleVars) {
			var succeededCups = getSessionStorage("cl"+ruleVars.challenge.id+".gold_cups");
			if (!succeededCups) succeededCups = '{}';
			succeededCups = JSON.parse(succeededCups);
			if (ruleVars.challenge.data.constraints.every(c => (c.type === "cc"))) {
				for (var i=0;i<ptsGP.length;i++) {
					if (ptsGP.charAt(i) == 3)
						succeededCups[cupIDs[i]] = true;
				}
			}
			var iCup = cupIDs[oMap.ref/4-1];
			succeededCups[iCup] = true;
			var won = true;
			for (var i=0;i<cupIDs.length;i++) {
				var cupID = cupIDs[i];
				if (!succeededCups[cupID]) {
					won = false;
					break;
				}
			}
			if (won) {
				deleteSessionStorage("cl"+ruleVars.challenge.id+".gold_cups");
				return true;
			}
			setSessionStorage("cl"+ruleVars.challenge.id+".gold_cups", JSON.stringify(succeededCups));
			showChallengePartialSuccess(ruleVars.challenge, {nb:Object.keys(succeededCups).length,total:cupIDs.length});
			return false;
		},
		"next_circuit": function(ruleVars) {
			ruleVars.nbcircuits++;
		}
	},
	"gold_cups_n": {
		"verify": "end_gp",
		"initRuleVars": function(challenge) {
			return {challenge: challenge, nbcircuits: 0};
		},
		"success": function(scope, ruleVars) {
			if (clLocalVars.endGP && (ruleVars.nbcircuits == 4))
				return (oPlayers[0].place == 1);
		},
		"post_success": function(scope, ruleVars) {
			var succeededCups = getSessionStorage("cl"+ruleVars.challenge.id+".gold_cups");
			if (!succeededCups) succeededCups = '{}';
			succeededCups = JSON.parse(succeededCups);
			if (ruleVars.challenge.data.constraints.every(c => (c.type === "cc"))) {
				for (var i=0;i<ptsGP.length;i++) {
					if (ptsGP.charAt(i) == 3)
						succeededCups[cupIDs[i]] = true;
				}
			}
			var iCup = cupIDs[oMap.ref/4-1];
			succeededCups[iCup] = true;
			var nbWon = 0;
			for (var i=0;i<cupIDs.length;i++) {
				var cupID = cupIDs[i];
				if (succeededCups[cupID])
					nbWon++;
			}
			if (nbWon >= scope.value) {
				deleteSessionStorage("cl"+ruleVars.challenge.id+".gold_cups");
				return true;
			}
			setSessionStorage("cl"+ruleVars.challenge.id+".gold_cups", JSON.stringify(succeededCups));
			showChallengePartialSuccess(ruleVars.challenge, {nb:Object.keys(succeededCups).length,total:scope.value});
			return false;
		},
		"next_circuit": function(ruleVars) {
			ruleVars.nbcircuits++;
		}
	},
	"finish_circuits_first": {
		"verify": "end_game",
		"initRuleVars": function() {
			return {nbcircuits: 1};
		},
		"initSelected": function(scope, ruleVars) {
			if (ruleVars && ruleVars.nbcircuits) {
				addChallengeHud("races", {
					title: (course == "BB") ? toLanguage("Battle","Bataille") : toLanguage("Race","Course"),
					value: ruleVars.nbcircuits,
					out_of: scope.value
				});
			}
		},
		"success": function(scope, ruleVars) {
			if (oPlayers[0].place != 1) return false;
			if (ruleVars.nbcircuits >= scope.value) return true;
		},
		"next_circuit": function(ruleVars) {
			ruleVars.nbcircuits++;
		}
	},
	"pts_greater": {
		"verify": "end_game",
		"initRuleVars": function() {
			if (clGlobalVars.nbcircuits) return {};
			return {nbcircuits: 1, initialscore: 0};
		},
		"initSelected": function(scope, ruleVars) {
			if (ruleVars && ruleVars.nbcircuits) {
				addChallengeHud("races", {
					title: (course == "BB") ? toLanguage("Battle","Bataille") : toLanguage("Race","Course"),
					value: ruleVars.nbcircuits,
					out_of: scope.value
				});
			}
		},
		"success": function(scope, ruleVars) {
			if ((ruleVars.nbcircuits == scope.value) && (aScores[0] >= scope.pts))
				return true;
		},
		"next_circuit": function(ruleVars) {
			ruleVars.nbcircuits++;
		}
	},
	"pts_equals": {
		"verify": "end_game",
		"initRuleVars": function() {
			if (clGlobalVars.nbcircuits) return {};
			return {nbcircuits: 1};
		},
		"initSelected": function(scope, ruleVars) {
			if (ruleVars && ruleVars.nbcircuits) {
				addChallengeHud("races", {
					title: (course == "BB") ? toLanguage("Battle","Bataille") : toLanguage("Race","Course"),
					value: ruleVars.nbcircuits,
					out_of: scope.value
				});
			}
		},
		"success": function(scope, ruleVars) {
			if ((ruleVars.nbcircuits == scope.value) && (aScores[0] == scope.pts))
				return true;
		},
		"next_circuit": function(ruleVars) {
			ruleVars.nbcircuits++;
		}
	},
	"game_mode": {
		"success": function(scope) {
			if (scope.value == KNOCKOUT_GAME_MODE)
				return isKnockoutRaceMatching(scope);
			var courseValues = ['VS','CM'];
			return (course == courseValues[scope.value]);
		}
	},
	"game_mode_cup": {
		"success": function(scope) {
			if (scope.value == KNOCKOUT_GAME_MODE)
				return isKnockoutRaceMatching(scope);
			var courseValues = ['GP','VS'];
			return (course == courseValues[scope.value]);
		}
	},
	"difficulty": {
		"success": function(scope) {
			return (iDificulty == 4+(2-scope.value)*0.5);
		}
	},
	"no_teams": {
		"success": function(scope) {
			return !iTeamPlay;
		}
	},
	"participants": {
		"success": function(scope) {
			return (aKarts.length == scope.value);
		}
	},
	"cc": {
		"initRuleVars": function(challenge, scope) {
			return {relSpeed: getRelSpeedFromCc(+scope.value)};
		},
		"success": function(scope, ruleVars) {
			if (ruleVars)
				return (ruleVars.relSpeed === fSelectedClass) && ((scope.mirror === null) || (!scope.mirror === !bSelectedMirror));
		}
	},
	"balloons": {
		"success": function(scope) {
			if (oPlayers[0].lost && clLocalVars.gagnant != oPlayers[0])
				return false;
			return (oPlayers[0].ballons.length+oPlayers[0].reserve >= scope.value);
		}
	},
	"balloons_lost": {
		"initSelected": function(scope, ruleVars) {
			addChallengeHud("balloons", {
				title: toLanguage("Balloons","Ballons"),
				value: clLocalVars.lostBalloons,
				out_of: scope.value
			});
		},
		"success": function(scope) {
			if (oPlayers[0].loose && clLocalVars.gagnant != oPlayers[0])
				return false;
			return (clLocalVars.lostBalloons <= scope.value);
		}
	},
	"balloons_inflate": {
		"initSelected": function(scope, ruleVars) {
			addChallengeHud("inflated", {
				title: toLanguage("Inflated","Gonflés"),
				value: clLocalVars.inflatedBalloons,
				out_of: scope.value
			});
		},
		"success": function(scope) {
			return (clLocalVars.inflatedBalloons <= scope.value);
		}
	},
	"balloons_player": {
		"initRuleVars": function() {
			return {};
		},
		"initSelected": function(scope, ruleVars) {
			ruleVars.selected = true;
			clLocalVars.isSetup = true;
			oPlayers[0].reserve = scope.value - oPlayers[0].ballons.length;
			updateBalloonHud(document.getElementById("compteur0"),oPlayers[0]);
		},
		"success": function(scope, ruleVars) {
			if (ruleVars)
				return !!ruleVars.selected;
		}
	},
	"balloons_cpu": {
		"initRuleVars": function() {
			return {};
		},
		"initSelected": function(scope, ruleVars) {
			ruleVars.selected = true;
			clLocalVars.isSetup = true;
			for (var i=oPlayers.length;i<aKarts.length;i++) {
				var oKart = aKarts[i];
				oKart.reserve = scope.value - oKart.ballons.length;
			}
		},
		"success": function(scope, ruleVars) {
			if (ruleVars)
				return !!ruleVars.selected;
		}
	},
	"no_drift": {
		"success": function(scope) {
			return !clLocalVars.drifted;
		}
	},
	"no_rd": {
		"initSelected": function(scope) {
			clLocalVars.rdDisabled = true;
		},
		"success": function(scope) {
			return !clLocalVars.revDrifted;
		}
	},
	"avoid_items": {
		"success": function(scope) {
			return !clLocalVars.itemsGot;
		}
	},
	"avoid_item": {
		"initLocalVars": function(scope) {
			if (!clLocalVars.hitItems)
				clLocalVars.hitItems = {};
		},
		"success": function(scope) {
			for (var i=0;i<scope.value.length;i++) {
				var key = scope.value[i];
				if (clLocalVars.hitItems[key])
					return false;
			}
			return true;
		}
	},
	"avoid_boomerang_break": {
		"success": function(scope) {
			return !clLocalVars.boomerangBreak;
		}
	},
	"no_item": {
		"success": function(scope) {
			return !clLocalVars.itemsUsed;
		}
	},
	"no_item_box": {
		"initRuleVars": function() {
			return {};
		},
		"initSelected": function(scope, ruleVars) {
			ruleVars.selected = true;
			clLocalVars.isSetup = true;
			foreachLMap(function(lMap) {
				lMap.arme = [];
			});
		},
		"success": function(scope, ruleVars) {
			if (ruleVars)
				return !!ruleVars.selected;
		}
	},
	"avoid_decors": {
		"preinitSelected": function(scope) {
			const fireballsDecors = ["fire3star", "firering"];
			const fireballDecors = ["fireplant"];

			for (let decorType in scope.value) {
				if (decorType.startsWith("custom-")) {
					const customData = getDecorCustomData(decorType, oMap);
					if (customData)
						decorType = customData.type;
					else
						continue;
				}

				if (fireballsDecors.includes(decorType) && !scope.value.fireballs)
					scope.value.fireballs = {};

				if (fireballDecors.includes(decorType) && !scope.value.fireball)
					scope.value.fireball = {};
			}
		},
		"initLocalVars": function(scope) {
			if (!clLocalVars.decorsHit)
				clLocalVars.decorsHit = {};
		},
		"success": function(scope) {
			for (var key in scope.value) {
				if (clLocalVars.decorsHit[key])
					return false;
			}
			return true;
		}
	},
	"avoid_zones": {
		"initRuleVars": function() {
			return {
				hit: false
			};
		},
		"initLocalVars": function(scope,ruleVars) {
			if (!clLocalVars.zonesHit)
				clLocalVars.zonesHit = [];
			clLocalVars.zonesHit.push({
				ruleVars: ruleVars,
				floor: scope.floor,
				zones: classifyByShape(scope.value)
			});
		},
		"success": function(scope, ruleVars) {
			if (ruleVars)
				return !ruleVars.hit;
		}
	},
	"avoid_offroads": {
		"initLocalVars": function(scope) {
			if (!clLocalVars.offroadsHit)
				clLocalVars.offroadsHit = {};
		},
		"success": function(scope) {
			var anyOffroad = true;
			for (var key in scope.value) {
				anyOffroad = false;
				if (clLocalVars.offroadsHit[key])
					return false;
			}
			if (anyOffroad) {
				for (var key in clLocalVars.offroadsHit)
					return false;
			}
			return true;
		}
	},
	"no_rails": {
		"success": function(scope) {
			return !clLocalVars.railed;
		}
	},
	"avoid_walls": {
		"success": function(scope) {
			return !clLocalVars.touchedWalls;
		}
	},
	"init_item": {
		"initRuleVars": function() {
			return {};
		},
		"initSelected": function(scope, ruleVars) {
			ruleVars.selected = true;
			clLocalVars.isSetup = true;
			if (scope.value) {
				oPlayers[0].arme = scope.value;
				oPlayers[0].roulette = 25;
				updateObjHud(0);
			}
			else
				supprArme(0);
		},
		"success": function(scope, ruleVars) {
			if (ruleVars)
				return !!ruleVars.selected;
		}
	},
	"item_distribution": {
		"initRuleVars": function() {
			return {};
		},
		"initSelected": function(scope, ruleVars) {
			ruleVars.selected = true;
			clLocalVars.isSetup = true;
			var newDistrib = {};
			for (var i=0;i<scope.value.length;i++)
				newDistrib[scope.value[i]] = 1;
			itemDistribution.value = [newDistrib];
			itemDistribution.isSetup = true;
		},
		"success": function(scope, ruleVars) {
			if (ruleVars)
				return !!ruleVars.selected;
		}
	},
	"custom_music": {
		"preinitSelected": function(scope) {
			foreachLMap(function(lMap,pMap) {
				delete lMap.music;
				delete lMap.yt;
				delete lMap.yt_opts;
				delete pMap.music;
				delete pMap.yt;
				delete pMap.yt_opts;
			});
			oMap.music = scope.value;
			oMap.yt = scope.yt;
		},
		"success": function() {
			return true;
		}
	},
	"character": {
		"initRuleVars": function() {
			return {};
		},
		"initSelected": function(scope, ruleVars) {
			ruleVars.selected = true;
		},
		"success": function(scope, ruleVars, challenge) {
			var persoKey = oPlayers[0].personnage;
			if (scope.custom_id)
				return ruleVars.selected && challenge.autoset && persoKey === challenge.autoset.selectedPerso;
			return (persoKey == scope.value);
		}
	},
	"falls": {
		"initRuleVars": function() {
			return {falls: 0};
		},
		"initSelected": function(scope, ruleVars) {
			if (ruleVars) {
				addChallengeHud("falls", {
					title: toLanguage("Falls","Chutes"),
					value: clLocalVars.falls+ruleVars.falls,
					out_of: scope.value
				});
			}
		},
		"success": function(scope, ruleVars) {
			if (ruleVars)
				return ((clLocalVars.falls+ruleVars.falls) <= scope.value);
		},
		"next_circuit": function(ruleVars) {
			if (ruleVars)
				ruleVars.falls += clLocalVars.falls;
		}
	},
	"max_jumps": {
		"initRuleVars": function() {
			return {jumps: 0};
		},
		"initSelected": function(scope, ruleVars) {
			if (ruleVars) {
				addChallengeHud("jumps", {
					title: toLanguage("Jumps","Sauts"),
					value: clLocalVars.jumps+ruleVars.jumps,
					out_of: scope.value
				});
			}
		},
		"success": function(scope, ruleVars) {
			if (ruleVars)
				return ((clLocalVars.jumps+ruleVars.jumps) <= scope.value);
		},
		"next_circuit": function(ruleVars) {
			if (ruleVars)
				ruleVars.jumps += clLocalVars.jumps;
		}
	},
	"max_cannons": {
		"initRuleVars": function() {
			return {cannons: 0};
		},
		"initSelected": function(scope, ruleVars) {
			if (ruleVars) {
				addChallengeHud("cannons", {
					title: toLanguage("Cannons","Canons"),
					value: clLocalVars.cannons+ruleVars.cannons,
					out_of: scope.value
				});
			}
		},
		"success": function(scope, ruleVars) {
			if (ruleVars)
				return ((clLocalVars.cannons+ruleVars.cannons) <= scope.value);
		},
		"next_circuit": function(ruleVars) {
			if (ruleVars)
				ruleVars.cannons += clLocalVars.cannons;
		}
	},
	"no_stunt": {
		"success": function(scope) {
			return !clLocalVars.stunted;
		}
	},
	"backwards": {
		"initSelected": function(scope) {
			clLocalVars.backwardsStart = true;
		},
		"success": function(scope) {
			return !clLocalVars.forwards;
		}
	},
	"without_turning": {
		"success": function(scope) {
			if ((scope.value !== "right") && clLocalVars.leftTurn)
				return false;
			if ((scope.value !== "left") && clLocalVars.rightTurn)
				return false;
			return true;
		}
	},
	"forwards": {
		"success": function(scope) {
			return !clLocalVars.backwards;
		}
	},
	"auto_accelerate": {
		"initSelected": function(scope) {
			clLocalVars.autoAccelerate = true;
		},
		"success": function(scope) {
			return !!clLocalVars.autoAccelerate;
		}
	},
	"no_bumps": {
		"initSelected": function(scope) {
			clLocalVars.noBumps = true;
		},
		"success": function(scope) {
			return !!clLocalVars.noBumps;
		}
	},
	"invert_dirs": {
		"initSelected": function(scope) {
			clLocalVars.invertDirs = true;
		},
		"success": function(scope) {
			return !!clLocalVars.invertDirs;
		}
	},
	"rear_view": {
		"initSelected": function(scope) {
			clLocalVars.rearView = true;
		},
		"success": function(scope) {
			return !!clLocalVars.rearView;
		}
	},
	"no_minimap": {
		"initSelected": function(scope) {
			clLocalVars.noMap = true;
		},
		"success": function(scope) {
			return !!clLocalVars.noMap;
		}
	},
	"time": {
		"initSelected": function(scope) {
			setChallengeCountdown(scope.value, false);
		},
		"success": function(scope) {
			return (getActualGameTime() <= scope.value);
		}
	},
	"time_delay": {
		"initSelected": function(scope) {
			clLocalVars.delayedStart = scope.value;
		},
		"success": function(scope) {
			if (!clLocalVars.startedAt) return true;
			var seconds = (clLocalVars.startedAt-1)*SPF/1000;
			return (seconds >= scope.value);
		}
	},
	"start_pos": {
		"initSelected": function(scope) {
			clLocalVars.startPos = scope.value;
			clLocalVars.isSetup = true;
			if (scope.no_cpu) {
				aKarts.length = strPlayer.length;
				for (var i=0;i<strPlayer.length;i++)
					document.getElementById("infoPlace"+i).style.display = "none";
			}
		},
		"success": function(scope) {
			if (!clLocalVars.startPos) return false;
			return true;
		}
	},
	"with_opponents": {
		"initRuleVars": function() {
			return {};
		},
		"initSelected": function(scope, ruleVars) {
			ruleVars.selected = true;
			clLocalVars.isSetup = true;
		},
		"success": function(scope, ruleVars) {
			if (ruleVars)
				return !!ruleVars.selected;
		}
	},
	"extra_items": {
		"initRuleVars": function() {
			return {};
		},
		"initSelected": function(scope, ruleVars) {
			ruleVars.selected = true;
			clLocalVars.isSetup = true;
			foreachLMap(function(lMap,pMap) {
				var pArme = pMap.arme;
				if ((lMap !== oMap) && (lMap.arme === oMap.arme)) return;
				if (scope.clear_other) {
					if (lMap !== oMap) {
						delete pMap.arme;
						lMap.arme = oMap.arme;
						return;
					}
					for (var i=0;i<lMap.arme.length;i++) {
						var oBoxes = lMap.arme[i][2].box;
						for (var j=0;j<oBoxes.length;j++) {
							var oBox = oBoxes[j];
							oBox[0].suppr();
						}
					}
					lMap.arme.length = 0;
				}
				if (!pArme) return;
				for (var i=0;i<scope.value.length;i++) {
					var oArme = scope.value[i].slice(0);
					initItemSprite(oArme);
					lMap.arme.push(oArme);
				}
			});
		},
		"success": function(scope, ruleVars) {
			if (ruleVars)
				return !!ruleVars.selected;
		}
	},
	"extra_decors": {
		"initRuleVars": function() {
			return {};
		},
		"initSelected": function(scope, ruleVars) {
			ruleVars.selected = true;
			clLocalVars.isSetup = true;
			var customDecors = scope.custom_decors || {};

			foreachLMap(function(lMap,pMap) {
				if (!pMap.decor)
					return;

				if (scope.clear_other) {
					const remKeys = ["oils", "pointers", "flippers", "bumpers"];
					for (let i = 0; i < remKeys.length; i++) {
						const key = remKeys[i];
	
						if (key in lMap)
							delete lMap[key];
					}
	
					Object.keys(lMap.decor).forEach(function(key) {
						delete lMap.decor[key];
					});

					if (pMap.decorparams) {
						Object.keys(lMap.decorparams).forEach(function(key) {
							delete lMap.decorparams[key];
						});
					}
				}

				for (var i=0;i<scope.value.length;i++) {
					var decorData = scope.value[i];
					var type = decorData.src;
					var actualType = type;
					var customDecor = customDecors[actualType];
					if (customDecor) {
						actualType = customDecor.type;
						if (!lMap.decorparams) {
							lMap.decorparams = {};
							foreachDMap(lMap,pMap,function(nMap) {
								nMap.decorparams = lMap.decorparams;
							});
						}
						if (!lMap.decorparams.extra)
							lMap.decorparams.extra = {};
						if (!lMap.decorparams.extra[type])
							lMap.decorparams.extra[type] = {};
						if (!lMap.decorparams.extra[type].custom)
							lMap.decorparams.extra[type].custom = customDecor;
					}
					var isAsset = actualType.startsWith("assets/");
					if (isAsset) {
						let assetParams, assetKey;
						switch (actualType) {
							case "assets/pivothand":
								assetParams = ["hand",[decorData.pos[0],decorData.pos[1],47,8,0.5,0.5],[0,0.5,0,-0.038]];
								assetKey = "pointers";
								break;
							case "assets/flipper":
								assetParams = ["flipper",[decorData.pos[0],decorData.pos[1],40,15,1,0.15],[0.1875,0.5,0.59,0,-1.19]];
								assetKey = "flippers";
								break;
							case "assets/oil1":
							case "assets/oil2":
								var typeSrc = actualType.substring(7);
								assetParams = [typeSrc,[decorData.pos[0],decorData.pos[1],7,7,0.5,0.5],[0.5,0.5,0]];
								assetKey = "oils";
								break;
							case "assets/bumper":
								var typeSrc = actualType.substring(7);
								assetParams = [typeSrc,[decorData.pos[0],decorData.pos[1],24,24],[0.5,0.5,0]];
								assetKey = "bumpers";
								break;
						}
						if (assetParams) {
							if (!pMap[assetKey]) {
								lMap[assetKey] = [];
								foreachDMap(lMap,pMap,function(nMap) {
									nMap[assetKey] = lMap[assetKey];
								});
							}
							if (customDecor)
								assetParams[0] = type;
							lMap[assetKey].push(assetParams);
						}
					}
					else {
						if (!lMap.decor[type])
							lMap.decor[type] = [];
						lMap.decor[type].push(decorData.pos.slice(0));
					}
				}
			});
		},
		"success": function(scope, ruleVars) {
			if (ruleVars)
				return !!ruleVars.selected;
		}
	},
	"extra_walls": {
		"initRuleVars": function() {
			return {};
		},
		"preinitSelected": function(scope, ruleVars) {
			foreachLMap(function(lMap) {
				if (lMap.collision) lMap.collision = lMap.collision.slice(0);
				else lMap.collision = [];
				if (!lMap.collisionProps) lMap.collisionProps = {};
				var wallHeight = scope.height || 1000;
				for (var i=0;i<scope.value.length;i++) {
					var wallData = scope.value[i];
					lMap.collisionProps[lMap.collision.length] = {z: wallHeight};
					lMap.collision.push(wallData.slice(0));
				}
			});
		},
		"initSelected": function(scope, ruleVars) {
			ruleVars.selected = true;
			clLocalVars.isSetup = true;
		},
		"success": function(scope, ruleVars) {
			if (ruleVars)
				return !!ruleVars.selected;
		}
	},
	"place_items": {
		"initRuleVars": function() {
			return {};
		},
		"initSelected": function(scope, ruleVars) {
			ruleVars.selected = true;
			clLocalVars.isSetup = true;
			for (var i=0;i<scope.value.length;i++) {
				var oItem = scope.value[i];
				dropNewItem(null, {type: oItem.src, team:-1, x:oItem.pos[0], y:oItem.pos[1], z:0});
			}
		},
		"success": function(scope, ruleVars) {
			if (ruleVars)
				return !!ruleVars.selected;
		}
	},
	"mini_turbo": {
		"initRuleVars": function() {
			return {miniTurbo: 0};
		},
		"initSelected": function(scope, ruleVars) {
			if (ruleVars) {
				addChallengeHud("miniTurbo", {
					title: "Mini Turbos",
					value: clLocalVars.miniTurbo+ruleVars.miniTurbo,
					out_of: scope.value
				});
			}
		},
		"success": function(scope, ruleVars) {
			if (ruleVars) {
				if ((ruleVars.miniTurbo+clLocalVars.miniTurbo) >= scope.value)
					return true;
			}
		},
		"next_circuit": function(ruleVars) {
			if (ruleVars)
				ruleVars.miniTurbo += clLocalVars.miniTurbo;
		}
	},
	"super_turbo": {
		"initRuleVars": function() {
			return {superTurbo: 0};
		},
		"initSelected": function(scope, ruleVars) {
			if (ruleVars) {
				addChallengeHud("superTurbo", {
					title: "Super Turbos",
					value: clLocalVars.superTurbo+ruleVars.superTurbo,
					out_of: scope.value
				});
			}
		},
		"success": function(scope, ruleVars) {
			if (ruleVars) {
				if ((ruleVars.superTurbo+clLocalVars.superTurbo) >= scope.value)
					return true;
			}
		},
		"next_circuit": function(ruleVars) {
			if (ruleVars)
				ruleVars.superTurbo += clLocalVars.superTurbo;
		}
	},
	"stunts": {
		"initRuleVars": function() {
			return {stunts: 0};
		},
		"initSelected": function(scope, ruleVars) {
			if (ruleVars) {
				addChallengeHud("stunts", {
					title: toLanguage("Tricks","Figures"),
					value: clLocalVars.stunts+ruleVars.stunts,
					out_of: scope.value
				});
			}
		},
		"success": function(scope, ruleVars) {
			if (ruleVars) {
				if ((ruleVars.stunts+clLocalVars.stunts) >= scope.value)
					return true;
			}
		},
		"next_circuit": function(ruleVars) {
			if (ruleVars)
				ruleVars.stunts += clLocalVars.stunts;
		}
	},
	"position": {
		"success": function(scope) {
			if (oPlayers[0].place == scope.value)
				return true;
		}
	},
	"position_lower": {
		"success": function(scope) {
			if (oPlayers[0].place <= scope.value)
				return true;
		}
	},
	"with_pts": {
		"verify": "end_game",
		"initRuleVars": function() {
			if (clGlobalVars.nbcircuits) return {};
			return {firstAttempt:true};
		},
		"success": function(scope, ruleVars) {
			if (ruleVars.firstAttempt && (aScores[0] >= scope.value))
				return true;
		}
	},
	"different_circuits": {
		"initRuleVars": function() {
			return {played_circuits: {}};
		},
		"success": function(scope, ruleVars) {
			if (ruleVars.played_circuits[oMap.ref])
				return false;
			return true;
		},
		"next_circuit": function(ruleVars) {
			ruleVars.played_circuits[oMap.ref] = true;
		}
	}
};
challengeRules.different_arenas = challengeRules.different_circuits;
function isKnockoutChallenge(challengeData) {
	var chRules = listChallengeRules(challengeData);
	for (var i=0;i<chRules.length;i++) {
		var chRule = chRules[i];
		if (((chRule.type === "game_mode") || (chRule.type === "game_mode_cup")) && (chRule.value == KNOCKOUT_GAME_MODE))
			return true;
	}
	return false;
}
function isKnockoutRaceMatching(scope) {
	if ((course != "VS") || !knockoutState || (knockoutState.elims != (scope.elims||0)) || (knockoutState.interval != (scope.interval||1)))
		return false;
	return !!oMap.sections || (oMap.tours == getKnockoutLaps(scope.laps));
}
function listChallengeRules(challengeData) {
	var res = challengeData.constraints.slice(0);
	res.unshift(challengeData.goal);
	return res;
}
function initChallengeRule(challenge, rule) {
	if (challengeRules[rule.type].initRuleVars) {
		if (!clRuleVars[challenge.id])
			clRuleVars[challenge.id] = {};
		if (!clRuleVars[challenge.id][rule.type])
			clRuleVars[challenge.id][rule.type] = challengeRules[rule.type].initRuleVars(challenge,rule);
	}
}
function challengeRulesSatisfied(challenge, chRules) {
	var allOk = true;
	for (var i=0;i<chRules.length;i++) {
		var status = challengeRuleSatisfied(challenge,chRules[i]);
		if (false === status)
			return false;
		else if (true !== status)
			allOk = false;
	}
	if (allOk)
		return true;
	return null;
}
function challengeRuleSatisfied(challenge,rule) {
	var ruleVars = clRuleVars[challenge.id] ? clRuleVars[challenge.id][rule.type] : undefined;
	return challengeRules[rule.type].success(rule,ruleVars,challenge);
}
