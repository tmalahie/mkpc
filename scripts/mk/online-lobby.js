var startMusicHandler;
function choose(map,rand) {
	if (!isOnline) {
		appendContainers();
		resetGame("map"+map);
		return;
	}
	if (typeof MK_DEV !== "undefined" && MK_DEV) mkDevLog("screen", {name: "trackVote", map: map, random: !!rand});
	var choixJoueurs = [];
	var oTable = document.createElement("table");
	oTable.className = "online-track-sel";
	oTable.border = 1;
	oTable.setAttribute("cellspacing", 2);
	oTable.setAttribute("cellpadding", 2);
	oTable.style.position = "absolute";
	oTable.style.fontSize = (iScreenScale*2) +"pt";
	oTable.style.textAlign = "center";
	oTable.style.left = (iScreenScale*41) +"px";
	oTable.style.top = (iScreenScale*2) +"px";
	oTable.style.transform = oTable.style.WebkitTransform = oTable.style.MozTransform = "translateX(-50%)";
	if (onlineSpectatorState)
		oTable.style.display = "none";
	var oTBody = document.createElement("tbody");
	function refreshTab(reponse) {
		if (waitHandler == null) return;
		if (reponse) {
			if (reponse != -1) {
				var rCode;
				try {
					rCode = eval(reponse);
				}
				catch(e) {
					return false;
				}
				choixJoueurs = rCode[0];
				if (typeof MK_DEV !== "undefined" && MK_DEV) mkDevLog("chooseResponse", {selected: rCode[1], track: choixJoueurs[rCode[1]] ? choixJoueurs[rCode[1]][2] : null, players: choixJoueurs.length, rules: rCode[4]});
				// a voided mogi has nothing left to race: everyone still in the room is sent
				// to its results, which say why
				if (rCode[4] && rCode[4].loungeVoided) {
					if (typeof MK_DEV !== "undefined" && MK_DEV) mkDevLog("redirect", {reason: "loungeVoided"});
					goToLoungeResults();
					return true;
				}
				var trs = oTBody.getElementsByTagName("tr");
				while (trs.length)
					oTBody.removeChild(trs[0]);
				var nbChoices = 0;
				// Which kart each row of the table stands for: substitutes and CPUs have
				// nothing to pick, so they hold no row, and the two lists are not the same
				// length any more.
				var rowChoices = [];
				for (i=0;i<choixJoueurs.length;i++) {
					// A substitute races in its member's place, so the lineup is not short of
					// them - it just has nothing to pick, so it stays out of the track table.
					if (choixJoueurs[i][8])
						nbChoices++;
					if (!choixJoueurs[i][7]) {
						rowChoices.push(i);
						var oTr = document.createElement("tr");

						let nameCell = document.createElement("td");
						var nameDiv = document.createElement("div");
						nameDiv.style.maxWidth = (iScreenScale*20) + "px";
						nameDiv.style.overflow = "hidden";
						nameDiv.style.textOverflow = "ellipsis";
						nameDiv.style.marginLeft = iScreenScale +"px";
						nameDiv.style.marginRight = iScreenScale +"px";
						nameDiv.style.color = "#ccc";
						nameDiv.style.fontSize = "0.8em";
						nameDiv.innerHTML = choixJoueurs[i][5];
						nameCell.appendChild(nameDiv);

						var oTd = document.createElement("td");
						var isChoix = choixJoueurs[i][2];
						var isRandom = choixJoueurs[i][3];
						var trackDiv = document.createElement("div");
						trackDiv.style.marginLeft = iScreenScale +"px";
						trackDiv.style.marginRight = iScreenScale +"px";
						trackDiv.style.minWidth = (iScreenScale*15) +"px";
						trackDiv.style.maxWidth = (iScreenScale*35) + "px";
						trackDiv.style.overflow = "hidden";
						trackDiv.style.whiteSpace = "nowrap";
						trackDiv.style.textOverflow = "ellipsis";
						trackDiv.innerHTML += isChoix ? (isRandom ? "???":dCircuits[isChoix-1]) : toLanguage("Not chosen","Non choisi");
						oTd.appendChild(trackDiv);

						if (onlineSpectatorId && (choixJoueurs[i][0] == identifiant)) {
							if (isChoix) {
								setSpectatorId(undefined);
								hideSpectatorLink();
							}
							else
								oTr.style.display = "none";
						}
						oTr.appendChild(nameCell);
						oTr.appendChild(oTd);
						oTBody.appendChild(oTr);
						nbChoices++;
					}
				}

				function backToSearch() {
					$mkScreen.removeChild(oTable);
					leaveRaceWheelScreen();
				}
				if (rCode[1] == -1) {
					if (onlineSpectatorState) {
						setSpectatorId(undefined);
						backToSearch();
						return true;
					}
					rePosSpectatorLink();
					waitHandler = setTimeout(waitForChoice, 1000);
				}
				else {
					hideSpectatorLink();
					var gameRules = rCode[4];
					if (nbChoices >= gameRules.minPlayers) {
						aPlayers = new Array();
						aIDs = new Array();
						aPlaces = new Array();
						aPseudos = new Array();
						aControllers = new Array();
						if (shareLink.options && shareLink.options.cpu) {
							var cpuLevel = shareLink.options.cpuLevel || 0;
							cpuLevel = 2-cpuLevel;
							iDificulty = 4+cpuLevel*0.5;
							if (isBattle)
								iDificulty = 4.5;
						}
						if (gameRules.cc)
							fSelectedClass = getRelSpeedFromCc(gameRules.cc);
						else
							fSelectedClass = 1;
						if (gameRules.mirror)
							bSelectedMirror = true;
						else
							bSelectedMirror = false;
						if (gameRules.raceCount >= 0)
							iRaceCount = gameRules.raceCount;
						if (gameRules.tracks && gameRules.tracks.length)
							aTracksHist = gameRules.tracks.slice();
						aTeams = new Array();
						for (i=0;i<choixJoueurs.length;i++) {
							var aID = choixJoueurs[i][0];
							// a member's substitute carries their id, but it is a bot driven by
							// someone else: the member watching it is a spectator, not its driver
							if ((aID != identifiant) || choixJoueurs[i][7]) {
								aIDs.push(aID);
								var sPlayerName = choixJoueurs[i][1];
								aPlayers.push(sPlayerName);
								isCustomPerso(sPlayerName);
								if (!cp[sPlayerName]) cp[sPlayerName] = [0.5,0.5,0.5,0.5];
								aPlaces.push(choixJoueurs[i][4]);
								aPseudos.push(choixJoueurs[i][5]);
								aTeams.push(choixJoueurs[i][6]);
								aControllers.push(choixJoueurs[i][7]);
							}
							else {
								aPlaces.unshift(choixJoueurs[i][4]);
								aPseudos.unshift(choixJoueurs[i][5]);
								aTeams.unshift(choixJoueurs[i][6]);
							}
						}
						selectedTeams = (aTeams.indexOf(-1) == -1);
						if (!selectedTeams)
							aTeams.length = 0;
						if (shareLink.options && shareLink.options.itemDistrib) {
							if (isNaN(shareLink.options.itemDistrib))
								selectedItemDistrib = shareLink.options.itemDistrib;
							else {
								var itemMode = getItemMode();
								selectedItemDistrib = itemDistributions[itemMode][shareLink.options.itemDistrib].value;
							}
						}
						if (shareLink.options && shareLink.options.ptDistrib)
							selectedPtDistrib = shareLink.options.ptDistrib;
						else
							selectedPtDistrib = ptDistributions[0];
						if (shareLink.options && shareLink.options.doubleItems == 0)
							oDoubleItemsEnabled = false;
						else
							oDoubleItemsEnabled = true;
						var tNow = new Date().getTime();
						if (typeof MK_DEV !== "undefined" && MK_DEV) rCode[2] = mkDevTime(rCode[2]);
						tnCourse = tNow+rCode[2];
						if (isSingle)
							rCode[2] = 0;
						else {
							if (gameRules.manualTeams) {
								if (playerIsSelecter())
									rCode[2] = 0;
								else
									rCode[2] -= gameRules.selectionTime;
							}
							else
								tnCourse += (typeof MK_DEV !== "undefined" && MK_DEV ? mkDevTime(5000):5000);
						}
						var tThen = tNow+rCode[2];
						connecte = rCode[3]+1;
						var cCursor = 0;
						var cTime = 50;
						function moveCursor() {
							var isInFuckingLoop = true;
							if (rowChoices[cCursor] == rCode[1]) {
								var pTime = 0, iTime = cTime;
								for (var i=0;i<rowChoices.length;i++) {
									iTime = Math.round(iTime*1.05);
									pTime += iTime;
								}
								if (pTime >= (tThen-new Date().getTime()))
									isInFuckingLoop = false;
							}
							if (isInFuckingLoop) {
								trs[cCursor].style.backgroundColor = "";
								trs[cCursor].style.color = "";
								cCursor++;
								if (cCursor == rowChoices.length)
									cCursor = 0;
								trs[cCursor].style.backgroundColor = "#F80";
								trs[cCursor].style.color = "white";
								cTime = Math.round(cTime*1.05);
								setTimeout(moveCursor, cTime);
							}
							else
								clignote(0);
						}
						function clignote(cID) {
							trs[cCursor].style.backgroundColor = (cID%2) ? "":"#F80";
							trs[cCursor].style.color = (cID%2) ? "":"white";
							if (cID < 4)
								setTimeout(function(){clignote(cID+1)}, 100);
							else
								setTimeout(function(){$mkScreen.removeChild(oTable);proceedOnlineRaceSelection(rCode)}, 500);
							if (cID == 1)
								trs[cCursor].getElementsByTagName("td")[1].innerHTML = dCircuits[choixJoueurs[rowChoices[cCursor]][2]-1];
						}
						oMap = oMaps[aAvailableMaps[choixJoueurs[rCode[1]][2]-1]];
						if (onlineSpectatorState) {
							$mkScreen.removeChild(oTable);
							setTimeout(function() {
								proceedOnlineRaceSelection(rCode);
							}, 500);
						}
						else
							moveCursor();
					}
					else {
						if (onlineSpectatorState) {
							setSpectatorId(undefined);
							backToSearch();
							return true;
						}

						var oDiv = document.createElement("div");
						oDiv.style.position = "absolute";
						oDiv.style.left = (iScreenScale*10+10) +"px";
						oDiv.style.top = (iScreenScale*20+10) +"px";
						oDiv.style.fontSize = (iScreenScale*2) +"pt";
						if ((nbChoices > 1) || onlineSpectatorId)
							oDiv.innerHTML = toLanguage("Sorry, there are not enough players to begin the race...", "D&eacute;sol&eacute;, il n'y a pas assez de joueurs pour commencer la course...");
						else
							oDiv.innerHTML = toLanguage("Sorry, all your opponents have left the race...", "D&eacute;sol&eacute;, tous vos adversaires ont quitt&eacute; la course...");

						oDiv.appendChild(document.createElement("br"));

						var nSearch = document.createElement("a");
						nSearch.style.color = "white";
						nSearch.innerHTML = toLanguage("Search for new players", "Rechercher de nouveaux joueurs");
						nSearch.setAttribute("href", "#null");
						nSearch.onclick = function() {
							$mkScreen.removeChild(oDiv);
							backToSearch();
							return false;
						};
						oDiv.appendChild(nSearch);

						oDiv.appendChild(document.createElement("br"));

						var nSearch = document.createElement("a");
						nSearch.style.color = "white";
						nSearch.innerHTML = toLanguage("Back to Mario Kart PC", "Retour \xE0 Mario Kart PC");
						nSearch.setAttribute("href", "index.php");
						oDiv.appendChild(nSearch);

						$mkScreen.appendChild(oDiv);

						if (choixJoueurs.length <= 1) {
							chatting = false;
							stopVocChat();
						}

						clearInterval(startMusicHandler);

						window.onbeforeunload = undefined;
					}
				}
			}
			else
				iDeco();
			return true;
		}
		return false;
	}
	function playerIsSelecter() {
		var poster;
		for (var i=0;i<choixJoueurs.length;i++) {
			if (choixJoueurs[i][0] == shareLink.player) {
				poster = choixJoueurs[i];
				break;
			}
		}
		if (!poster)
			poster = choixJoueurs[0];
		return (poster[0] == identifiant);
	}
	function proceedOnlineRaceSelection(rCode) {
		var options = rCode[4];
		var strMap = aAvailableMaps[choixJoueurs[rCode[1]][2]-1];
		selectedNbTeams = options.nbTeams || defaultGameOptions.nbTeams;
		selectedTeamOpts = options.teamOpts || defaultGameOptions.teamOpts;
		selectedFriendlyFire = !!options.friendlyFire;
		if (selectedNbTeams > choixJoueurs.length) {
			selectedNbTeams = choixJoueurs.length;
			if (selectedTeamOpts)
				selectedTeamOpts.length = selectedNbTeams;
		}
		if (options.manualTeams) {
			setupTeamColors();
			selectOnlineTeams(strMap,choixJoueurs,playerIsSelecter());
		}
		else
			resetGame(strMap);
	}
	function rePosSpectatorLink() {
		var $spectatorLinkCtn = document.getElementById("spectatormode");
		if ($spectatorLinkCtn) {
			var oTableRect = oTable.getBoundingClientRect();
			var scrollY = window.scrollY || 0;
			$spectatorLinkCtn.style.top = Math.max(oTableRect.bottom+scrollY+5, iScreenScale*38+15) +"px";
		}
	}
	if (onlineSpectatorId) {
		waitHandler = setTimeout(waitForChoice, 1);
		if (!onlineSpectatorState) {
			showSpectatorLink({
				toggled: true,
				click: function() {
					clearTimeout(waitHandler);
					waitHandler = null;
					$mkScreen.removeChild(oTable);
				}
			});
		}
	}
	else {
		xhr("chooseMap.php", "joueur="+strPlayer+"&map="+map+(course=="BB"?"&battle":"")+(rand?"&rand":""), refreshTab);

		hideSpectatorLink();
		window.onbeforeunload = function() {
			return language ? "Caution, if you leave the game, you are considered loser" : "Attention, si vous quittez la partie, vous êtes considéré comme perdant";
		}
	}
	var waitHandler = 0;
	function waitForChoice() {
		var xhrParams = [];
		if (onlineSpectatorId)
			xhrParams.push("spectator="+onlineSpectatorId);
		if (course == "BB")
			xhrParams.push("battle");
		xhr("getMap.php", xhrParams.join("&"), refreshTab);
	}
	oTable.appendChild(oTBody);
	$mkScreen.appendChild(oTable);
	document.getElementById("waitrace").style.visibility = "hidden";

	updateMenuMusic(1);

	formulaire.dataset.disabled = 1;

	if (bMusic) {
		startMusicHandler = setInterval(function() {
			if (oMap && oMap.mapImg) {
				loadMapMusic();
				clearInterval(startMusicHandler);
			}
		}, onlineSpectatorState ? 10 : 500);
	}
}

function leaveRaceWheelScreen() {
	clearRaceWheenScreen();
	removeMenuMusic();
	removeGameMusics();
	chatting = false;
	iRaceCount = 0;
	var opts = {
		enableSpectatorMode: !!onlineSpectatorId
	};
	setSpectatorId(undefined);
	searchCourse(opts);
}
function clearRaceWheenScreen() {
	clearInterval(startMusicHandler);
	formulaire.dataset.disabled = "";
	hideSpectatorLink();
}
