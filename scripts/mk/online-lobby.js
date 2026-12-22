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

var onlineSpectatorState;
function setSpectatorId(id) {
	if (typeof MK_DEV !== "undefined" && MK_DEV && id != onlineSpectatorId) mkDevLog(id ? "spectatorOn" : "spectatorOff", {id: id});
	onlineSpectatorId = id;
	if (!onlineSpectatorId)
		onlineSpectatorState = undefined;
	if (rtcService)
		rtcService.setSpectatorId(onlineSpectatorId);
}

function selectOnlineTeams(strMap,choixJoueurs,selecter) {
	var oScr = document.createElement("div");

	var oStyle = oScr.style;

	oStyle.width = (iWidth*iScreenScale)+"px";
	oStyle.height = (iHeight*iScreenScale)+"px";
	oStyle.border = "solid 1px black";
	oStyle.backgroundColor = "black";

	var showTeamNames = (selectedTeamOpts && selectedTeamOpts.some(function(opt){return opt.name}));

	var oTitle = toTitle(toLanguage("Team selection", "Sélection des équipes"), 0.5);
	if (showTeamNames) {
		oTitle.style.top = "0px";
		oTitle.style.fontSize = Math.round(5*iScreenScale)+"px";
	}
	else
		oTitle.style.fontSize = Math.round(7*iScreenScale)+"px";
	oScr.appendChild(oTitle);

	var oTableCtn = document.createElement("div");
	oTableCtn.style.display = "none";
	oTableCtn.style.position = "absolute";
	oTableCtn.style.zIndex = 50000;
	oTableCtn.style.left = iScreenScale +"px";
	oTableCtn.style.top = (iScreenScale*10) +"px";
	oTableCtn.style.width = ((iWidth-2)*iScreenScale) +"px";
	oTableCtn.style.height = (iScreenScale*(iHeight-10)) +"px";
	oTableCtn.style.overflow = "auto";
	oTableCtn.style.textAlign = "center";

	if (showTeamNames) {
		oTableCtn.style.top = (iScreenScale*7.5) +"px";
		oTableCtn.style.paddingTop = (iScreenScale*2.5) +"px";

		var oDiv = document.createElement("div");
		oDiv.style.position = "absolute";
		oDiv.style.left = iScreenScale +"px";
		oDiv.style.top = "0px";
		oDiv.style.width = ((iWidth-2)*iScreenScale) +"px";
		oDiv.style.textAlign = "center";
		oDiv.style.fontSize = (iScreenScale*2) +"px";
		oDiv.style.whiteSpace = "nowrap";
		oDiv.style.color = "white";
		for (var i=0;i<selectedNbTeams;i++)	{
			var iDiv = document.createElement("div");
			if (selectedNbTeams > 2)
				iDiv.style.width = Math.round(iScreenScale*18.5) +"px";
			else
				iDiv.style.width = (iScreenScale*22) +"px";
			iDiv.style.display = "inline-block";
			iDiv.style.overflow = "hidden";
			iDiv.style.whiteSpace = "nowrap";
			iDiv.style.textOverflow = "ellipsis";
			iDiv.style.textAlign = "center";
			iDiv.innerHTML = cTeamColors.name[i];
			oDiv.appendChild(iDiv);
		}
		oTableCtn.appendChild(oDiv);
	}

	var teamsTable = document.createElement("table");
	teamsTable.style.marginLeft = "auto";
	teamsTable.style.marginRight = "auto";
	if (selectedNbTeams > 2)
		teamsTable.style.fontSize = (iScreenScale*2) +"px";
	else
		teamsTable.style.fontSize = Math.round(iScreenScale*2.4) +"px";

	var oMoreOptions = document.createElement("div");
	oMoreOptions.style.zIndex = 50002;
	oMoreOptions.style.display = "none";
	oMoreOptions.style.position = "absolute";
	oMoreOptions.style.right = (3*iScreenScale)+"px";
	oMoreOptions.style.bottom = (5*iScreenScale)+"px";

	var oNoTeams = document.createElement("input");
	oNoTeams.type = "button";
	oNoTeams.style.display = "block";
	oNoTeams.style.marginTop = Math.round(iScreenScale/2)+"px";
	oNoTeams.value = toLanguage("No teams", "Chacun pour soi");
	oNoTeams.style.fontSize = (2*iScreenScale)+"px";
	oNoTeams.style.width = (18*iScreenScale)+"px";
	oNoTeams.style.textAlign = "center";
	oNoTeams.onclick = function() {
		confirmCustomOption(toLanguage("No teams?","Jouer sans équipes ?"),
			toLanguage("Please confirm that you want to play without teams", "Confirmez que vous souhaitez jouer en mode <em>chacun pour soi</em>."),
			function() {
				clearTimeout(forceTeamHandler);
				var teamsPayload = "noteams";
				if (isBattle) teamsPayload += "&battle";
				if (isSingle) teamsPayload += "&single";
				removeTeamSelectionUI();
				xhr("chooseTeams.php", teamsPayload, function(res) {
					if (!res) return false;
					var gTeams;
					try {
						gTeams = JSON.parse(res);
					}
					catch (e) {
						return false;
					}
					onTeamsSelected(gTeams);
					return true;
				});
			}
		);
	}
	oMoreOptions.appendChild(oNoTeams);

	var oNoGame = document.createElement("input");
	oNoGame.type = "button";
	oNoGame.style.display = "block";
	oNoGame.style.marginTop = Math.round(iScreenScale/2)+"px";
	oNoGame.value = toLanguage("Cancel game", "Annuler la partie");
	oNoGame.style.fontSize = (2*iScreenScale)+"px";
	oNoGame.style.width = (18*iScreenScale)+"px";
	oNoGame.style.color = "#F60";
	oNoGame.style.textAlign = "center";
	oNoGame.onclick = function() {
		confirmCustomOption(toLanguage("Cancel game?","Annuler la partie ?"),
			toLanguage("Caution, you're about to cancel the game <strong style=\"color:#FEB\">for all players</strong>. Use this option if you're waiting for more players for example.", "Attention, vous êtes sur le point d'annuler la partie <strong style=\"color:#FEB\">pour tous les joueurs</strong>. Utilisez cette option si vous attendez plus de joueurs par exemple."),
			function() {
				clearTimeout(forceTeamHandler);
				var teamsPayload = "cancel";
				if (isBattle) teamsPayload += "&battle";
				removeTeamSelectionUI();
				xhr("chooseTeams.php", teamsPayload, function(res) {
					if (!res) return false;
					var gTeams;
					try {
						gTeams = JSON.parse(res);
					}
					catch (e) {
						return false;
					}
					onTeamsCanceled();
					return true;
				});
			}
		);
	}
	oMoreOptions.appendChild(oNoGame);
	oScr.appendChild(oMoreOptions);

	function confirmCustomOption(title,msg, onConfirm) {
		var oMask = document.createElement("div");
		oMask.id = "online-teams-confirm";
		oMask.style.position = "absolute";
		oMask.style.left = 0;
		oMask.style.top = 0;
		oMask.style.width = (iWidth*iScreenScale)+"px";
		oMask.style.height = (iHeight*iScreenScale)+"px";
		oMask.style.backgroundColor = "rgba(0,0,0, 0.5)";
		oMask.style.zIndex = 60000;
		var oDialog = document.createElement("div");
		oDialog.style.position = "absolute";
		oDialog.style.zIndex = 60000;
		oDialog.style.left = Math.round(iScreenScale*iWidth/2) +"px";
		oDialog.style.top = Math.round(iScreenScale*iHeight/2) +"px";
		oDialog.style.width = (iScreenScale*40) +"px";
		oDialog.style.transform = oDialog.style.WebkitTransform = oDialog.style.MozTransform = "translate(-50%, -50%)";
		oDialog.style.backgroundColor = "gray";
		oDialog.style.border = "solid 1px silver";
		oDialog.onclick = function(event) {
			event.stopPropagation();
		}
		var oTitle = document.createElement("div");
		oTitle.style.marginTop = iScreenScale +"px";
		oTitle.style.marginBottom = Math.round(iScreenScale/2) +"px";
		oTitle.style.fontSize = Math.round(iScreenScale*2.5) +"px";
		oTitle.style.textAlign = "center";
		oTitle.style.marginLeft = (iScreenScale*2) +"px";
		oTitle.style.marginRight = (iScreenScale*2) +"px";
		oTitle.style.color = "#FE9";
		oTitle.innerHTML = title;
		oDialog.appendChild(oTitle);
		var oMessage = document.createElement("div");
		oMessage.style.marginBottom = iScreenScale +"px";
		oMessage.style.textAlign = "center";
		oMessage.style.marginLeft = Math.round(iScreenScale*1.5) +"px";
		oMessage.style.marginRight = Math.round(iScreenScale*1.5) +"px";
		oMessage.style.fontSize = Math.round(iScreenScale*1.8) +"px";
		oMessage.style.color = "white";
		oMessage.innerHTML = msg;
		oDialog.appendChild(oMessage);
		var oButtonCtn = document.createElement("div");
		oButtonCtn.style.textAlign = "center";
		oButtonCtn.style.marginBottom = iScreenScale +"px";
		var oValid = document.createElement("input");
		oValid.type = "button";
		oValid.style.marginRight = Math.round(iScreenScale/2) +"px";
		oValid.value = "Ok";
		oValid.style.fontSize = Math.round(iScreenScale*2) +"px";
		oValid.onclick = function() {
			oScr.removeChild(oMask);
			onConfirm();
			return false;
		};
		oButtonCtn.appendChild(oValid);
		var oCancel = document.createElement("input");
		oCancel.type = "button";
		oCancel.value = toLanguage("Cancel", "Annuler");
		oCancel.style.marginLeft = Math.round(iScreenScale/2) +"px";
		oCancel.style.fontSize = Math.round(iScreenScale*2) +"px";
		oCancel.onclick = oMask.onclick = function() {
			oScr.removeChild(oMask);
			return false;
		};
		oButtonCtn.appendChild(oCancel);
		oDialog.appendChild(oButtonCtn);
		oMask.appendChild(oDialog);
		oScr.appendChild(oMask);
		setTimeout(function() {
			oValid.focus();
		}, 1);
		return oMask;
	}

	function updateTeamsTable(editable) {
		teamsTable.innerHTML = "";
		var nbRows = teams.reduce(function(acc, team) {
			return Math.max(acc, team.length);
		}, 0);
		for (var i=0;i<nbRows;i++) {
			var oTr = document.createElement("tr");
			for (var j=0;j<selectedNbTeams;j++) {
				var oTd = document.createElement("td");
				var player = teams[j][i];
				if (player) {
					if (selectedTeams) {
						oTd.style.backgroundColor = cTeamColors.contrast[j];
						oTd.style.color = cTeamColors.primary[j];
					}
					else {
						oTd.style.backgroundColor = "#ccc";
						oTd.style.color = "#222";
					}
					if (selectedNbTeams > 2) {
						oTd.style.paddingLeft = Math.round(iScreenScale*2.5) +"px";
						oTd.style.paddingRight = Math.round(iScreenScale*2.5) +"px";
					}
					else {
						oTd.style.paddingLeft = (iScreenScale*3) +"px";
						oTd.style.paddingRight = (iScreenScale*3) +"px";
					}
					oTd.style.position = "relative";
					oTd.style.textAlign = "center";
					oTd.style.userSelect = "none";
					var oPlayerName = document.createElement("span");
					oPlayerName.style.display = "block";
					oPlayerName.style.top = "1px";
					oPlayerName.style.position = "relative";
					oPlayerName.innerHTML = player[5];
					oPlayerName.style.whiteSpace = "nowrap";
					oPlayerName.style.textOverflow = "ellipsis";
					oPlayerName.style.overflow = "hidden";
					if (selectedNbTeams > 2)
						oPlayerName.style.width = Math.round(iScreenScale*13.5) +"px";
					else
						oPlayerName.style.width = (iScreenScale*16) +"px";
					oTd.appendChild(oPlayerName);
					if (editable) {
						for (var k=0;k<2;k++) {
							var oArrow = document.createElement("span");
							oArrow.innerHTML = k ? "\u25C0":"\u25B6";
							oArrow.style.position = "absolute";
							if (k)
								oArrow.style.left = "0px";
							else
								oArrow.style.right = "0px";
							oArrow.style.top = "48%";
							oArrow.style.color = "#F80";
							oArrow.style.padding = Math.round(iScreenScale/2) +"px";
							oArrow.style.transform = oArrow.style.WebkitTransform = oArrow.style.MozTransform = "translateY(-50%)";
							oArrow.style.cursor = "pointer";
							oArrow.style.opacity = 0.9;
							oArrow.onmouseover = function() {
								this.style.opacity = 0.45;
							}
							oArrow.onmouseout = function() {
								this.style.opacity = 0.9;
							}
							if (!oArrow.dataset) oArrow.dataset = {};
							oArrow.dataset.i = i;
							oArrow.dataset.j = j;
							oArrow.dataset.k = k;
							oArrow.onclick = moveTeamPlayer;
							oTd.appendChild(oArrow);
						}
					}
				}
				else {
					var oDiv = document.createElement("div");
					oDiv.style.width = (iScreenScale*20) +"px";
					oTd.appendChild(oDiv);
				}
				oTr.appendChild(oTd);
			}
			teamsTable.appendChild(oTr);
		}
		var nbTeams = teams.reduce(function(acc, team) {
			return acc + (team.length ? 1:0);
		}, 0);
		if (nbTeams >= selectedNbTeams) {
			oSubmit.style.opacity = 1;
			oSubmit.disabled = false;
			oSubmit.style.cursor = "";
		}
		else {
			oSubmit.style.opacity = 0.4;
			oSubmit.disabled = true;
			oSubmit.style.cursor = "not-allowed";
		}
	}
	function moveTeamPlayer() {
		var oMask = document.createElement("div");
		oMask.style.position = "absolute";
		oMask.style.left = "0px";
		oMask.style.top = "0px";
		oMask.style.width = (iScreenScale*iWidth) +"px";
		oMask.style.height = (iScreenScale*iWidth) +"px";
		oMask.style.zIndex = 50000;
		oScr.appendChild(oMask);
		var i = +this.dataset.i, j = +this.dataset.j, k = +this.dataset.k ? -1:1;
		var player = teams[j][i];
		teams[j].splice(i,1);
		var jnc = (j+k+selectedNbTeams) % selectedNbTeams;
		teams[jnc].splice(Math.min(i,teams[jnc].length),0,player);
		var oTd = this.parentNode;
		oTd.style.backgroundColor = "#ccc";
		function smoothTeamMove(t,T,dt) {
			var aT = t;
			t += dt;
			if (t > T) {
				oScr.removeChild(oMask);
				updateTeamsTable(true);
			}
			else {
				oTd.style.left = Math.round(iScreenScale*20*t/T*k) +"px";
				var T_2 = T/2;
				if ((aT < T_2) && (t >= T_2)) {
					oTd.style.backgroundColor = cTeamColors.contrast[jnc];
					oTd.style.color = cTeamColors.primary[jnc];
				}
				var oTrs = teamsTable.getElementsByTagName("tr");
				for (var j_=0;j_<selectedNbTeams;j_++) {
					if (j_ !== j && j_ !== jnc)
						continue;
					var down = (j_==j);
					for (var i_=down?i+1:i;i_<oTrs.length;i_++) {
						var oTds = oTrs[i_].getElementsByTagName("td");
						oTds[j_].style.top = Math.round(iScreenScale*3*t/T*(down?-1:1)) +"px";
					}
				}
				changeTeamHandler = setTimeout(function() {
					smoothTeamMove(t,T,dt);
				}, dt);
			}
		}
		smoothTeamMove(0,150,20);
	}
	function onTeamsSelected(res) {
		tnCourse = new Date().getTime()+res.time;

		var choosedTeams = res.teams;
		var playersTeams = {};
		for (var i=0;i<selectedNbTeams;i++) {
			for (var j=0;j<teams[i].length;j++)
				playersTeams[teams[i][j][0]] = teams[i][j];
		}
		for (var i=0;i<choosedTeams.length;i++)
			playersTeams[choosedTeams[i].id][6] = choosedTeams[i].team;
		var nbPlayers = strPlayer.length;
		if (onlineSpectatorId) nbPlayers = 0;
		for (var i=0;i<nbPlayers;i++)
			aTeams[i] = playersTeams[identifiant][6];
		for (var i=0;i<aPlayers.length;i++) {
			var id = aIDs[i];
			var inc = i+nbPlayers;
			aTeams[inc] = playersTeams[id][6];
		}
		selectedTeams = (aTeams.indexOf(-1) == -1);
		for (var i=0;i<selectedNbTeams;i++)
			teams[i].length = 0;
		if (selectedTeams) {
			for (var i=0;i<choosedTeams.length;i++)
				teams[choosedTeams[i].team].push(playersTeams[choosedTeams[i].id]);
		}
		else {
			for (var i=0;i<choosedTeams.length;i++)
				teams[i%selectedNbTeams].push(playersTeams[choosedTeams[i].id]);
		}

		updateTeamsTable(false);
		oTableCtn.removeChild(oSubmit);
		oScr.removeChild(oMoreOptions);
		var oTeamsSelected = document.createElement("div");
		oTeamsSelected.style.textAlign = "center";
		oTeamsSelected.style.fontSize = (iScreenScale*3) +"px";
		oTeamsSelected.style.marginTop = iScreenScale +"px";
		oTeamsSelected.style.color = "#DFC";
		if (selectedTeams)
			oTeamsSelected.innerHTML = toLanguage("Teams have been selected!", "Les équipes ont été sélectionnées !");
		else
			oTeamsSelected.innerHTML = toLanguage("Mode &quot;no teams&quot; selected. In this game, you're playing for yourself!", "Mode &quot;Chacun pour soi&quot; sélectionné. Cette partie se déroulera sans équipes");
		oTableCtn.appendChild(oTeamsSelected);
		oTableCtn.style.display = "block";

		connecte = res.connect+1;

		var tnCountdown = tnCourse-new Date().getTime();
		setTimeout(function() {
			oScr.innerHTML = "";
			oContainers[0].removeChild(oScr);
			resetGame(strMap);
		}, onlineSpectatorState ? 0 : Math.min(res.previewTime,tnCountdown-1000));
	}
	function onTeamsCanceled() {
		oContainers[0].removeChild(oScr);
		oScr.innerHTML = "";

		var oDiv = document.createElement("div");
		oDiv.style.position = "absolute";
		oDiv.style.left = (iScreenScale*10+10) +"px";
		oDiv.style.top = (iScreenScale*15+10) +"px";
		oDiv.style.fontSize = (iScreenScale*2) +"pt";
		oDiv.innerHTML = toLanguage("The game has been cancelled by the teams selector.", "Partie annulée par le sélectionneur des équipes.");

		oDiv.appendChild(document.createElement("br"));

		var nSearch = document.createElement("a");
		nSearch.style.color = "white";
		nSearch.innerHTML = toLanguage("Search for new players", "Rechercher de nouveaux joueurs");
		nSearch.setAttribute("href", "#null");
		nSearch.onclick = function() {
			$mkScreen.removeChild(oDiv);
			leaveRaceWheelScreen();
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

		clearInterval(startMusicHandler);

		window.onbeforeunload = undefined;
	}
	function removeTeamSelectionUI() {
		oTableCtn.style.display = "none";
		oMoreOptions.style.display = "none";
		var oMask = document.getElementById("online-teams-confirm");
		if (oMask) oScr.removeChild(oMask);
		document.getElementById("waitteam").style.visibility = "hidden";
	}

	var teams = new Array(selectedNbTeams);
	for (var i=0;i<selectedNbTeams;i++)
		teams[i] = [];
	for (var i=0;i<choixJoueurs.length;i++)
		teams[choixJoueurs[i][6]].push(choixJoueurs[i]);

	var oSubmit = document.createElement("input");
	oSubmit.type = "button";
	oSubmit.style.fontSize = (iScreenScale*3) +"px";
	oSubmit.style.marginTop = iScreenScale +"px";
	oSubmit.value = toLanguage("Confirm","Valider");
	oSubmit.onclick = function() {
		clearTimeout(forceTeamHandler);
		var teamsPayload = "";
		var inc = 0;
		for (var i=0;i<selectedNbTeams;i++) {
			for (var j=0;j<teams[i].length;j++) {
				if (inc) teamsPayload += "&";
				teamsPayload += "j"+(teams[i][j][0])+"="+i;
				inc++;
			}
		}
		if (isBattle) teamsPayload += "&battle";
		if (isSingle) teamsPayload += "&single";
		removeTeamSelectionUI();
		xhr("chooseTeams.php", teamsPayload, function(res) {
			if (!res) return false;
			var gTeams;
			try {
				gTeams = JSON.parse(res);
			}
			catch (e) {
				return false;
			}
			onTeamsSelected(gTeams);
			return true;
		});
	};
	oTableCtn.appendChild(teamsTable);
	oTableCtn.appendChild(oSubmit);
	oScr.appendChild(oTableCtn);

	var forceTeamHandler, changeTeamHandler;

	var curTime = new Date().getTime();
	var tnCountdown = tnCourse-curTime-2000;
	if (selecter) {
		setSRest("team");
		document.getElementById("teamcountdown").innerHTML = Math.round(tnCountdown/1000);
		document.getElementById("waitteam").style.visibility = "visible";
		dRest("team");
		forceTeamHandler = setTimeout(function() {
			clearTimeout(changeTeamHandler);
			var teamsPayload = "";
			if (isBattle) teamsPayload = "battle";
			removeTeamSelectionUI();
			xhr("chooseTeams.php", teamsPayload, function(res) {
				if (!res) return false;
				var gTeams;
				try {
					gTeams = JSON.parse(res);
				}
				catch (e) {
					return false;
				}
				onTeamsSelected(gTeams);
				return true;
			});
		}, document.getElementById("teamcountdown").innerHTML*1000);

		updateTeamsTable(true);
		oTableCtn.style.display = "block";
		oMoreOptions.style.display = "block";
	}
	else {
		oScr.style.visibility = "hidden";

		var oDiv = document.createElement("div");
		oDiv.style.position = "absolute";
		oDiv.style.left = (iScreenScale*6) + "px";
		oDiv.style.top = (iScreenScale*12) + "px";
		oDiv.style.fontSize = Math.round(iScreenScale*2.5) + "px";
		oDiv.style.color = "#DFC";
		oDiv.innerHTML = language ? " &nbsp; Teams are being selected... Please don't leave the game":"Les équipes sont en cours de sélection... Ne pas quitter la partie.";
		oScr.appendChild(oDiv);

		var ratio = 41;
		var mLeft = 0;

		var oLoadBar = document.createElement("div");
		oLoadBar.style.position = "absolute";
		oLoadBar.style.left = "0px";
		oLoadBar.style.top = (iScreenScale*19) +"px";
		oLoadBar.style.width = (iScreenScale*ratio*2) +"px";
		oLoadBar.style.height = Math.round(iScreenScale*8.5) +"px";
		oLoadBar.style.overflow = "hidden";
		for (var i=0;i<ratio;i++) {
			var oImg = document.createElement("img");
			oImg.src = "images/cLoading.png";
			oImg.className = "pixelated";
			oImg.style.width = (iScreenScale*2) +"px";
			oImg.style.position = "absolute";
			oImg.style.left = (i*iScreenScale*2) +"px";
			oImg.style.top = "0px";
			oImg.style.opacity = 0.5;
			oLoadBar.appendChild(oImg);
		}
		oScr.appendChild(oLoadBar);

		var loadBarInc = 0;
		function fillLoadBar() {
			var oImgs = oLoadBar.getElementsByTagName("img");
			var t1 = new Date().getTime();
			var i1 = Math.round(ratio*Math.min((t1-curTime)/tnCountdown,1));
			while (loadBarInc < i1) {
				oImgs[loadBarInc].style.opacity = 1;
				loadBarInc++;
			}
		}

		function waitForSelection() {
			xhr("getTeams.php", (onlineSpectatorId ? "spectator="+onlineSpectatorId : ""), function(res) {
				oScr.style.visibility = "";
				if (!res) return false;
				var gTeams;
				try {
					gTeams = JSON.parse(res);
				}
				catch (e) {
					return false;
				}
				switch (gTeams.state) {
				case "selecting_teams":
					fillLoadBar();
					setTimeout(waitForSelection, 1000);
					break;
				case "teams_selected":
					oScr.removeChild(oDiv);
					oScr.removeChild(oLoadBar);
					onTeamsSelected(gTeams);
					break;
				default:
					oScr.removeChild(oDiv);
					oScr.removeChild(oLoadBar);
					onTeamsCanceled();
				}
				return true;
			});
		}
		waitForSelection();
	}

	if (onlineSpectatorState) {
		oScr.style.opacity = 0;
		setTimeout(function() {
			oScr.style.opacity = "";
		}, 1000);
	}
	oContainers[0].appendChild(oScr);
}

function iDeco() {
	if (typeof MK_DEV !== "undefined" && MK_DEV) mkDevLog("disconnected", {});
	var oDiv = document.createElement("div");
	oDiv.style.position = "absolute";
	oDiv.style.left = (iScreenScale*15) +"px";
	oDiv.style.top = (iScreenScale*8) +"px";
	oDiv.style.width = (iScreenScale*50) +"px";
	oDiv.style.height = (iScreenScale*15) +"px";
	oDiv.style.fontSize = (iScreenScale*3) +"px";
	oDiv.style.backgroundColor = "gray";
	oDiv.style.color = "white";
	oDiv.style.border = "solid 1px silver";
	oDiv.style.fontWeight = "bold";
	oDiv.style.textAlign = "center";
	oDiv.style.paddingTop = (iScreenScale*5) +"px";
	oDiv.style.zIndex = 20000;
	oDiv.innerHTML = toLanguage("You have been disconnected", "Vous avez &eacute;t&eacute; d&eacute;connect&eacute;");
	for (var i=0;i<2;i++)
		oDiv.appendChild(document.createElement("br"));
	var oQuit = document.createElement("input");
	oQuit.type = "button";
	oQuit.value = toLanguage("Back", "Retour");
	oQuit.style.fontSize = (iScreenScale*3) +"px";
	oQuit.onclick = function() {
		if (typeof MK_DEV !== "undefined" && MK_DEV) mkDevLog("redirect", {reason: "disconnected"});
		location.reload();
	}
	oDiv.appendChild(oQuit);
	$mkScreen.appendChild(oDiv);
	chatting = false;
	hideSpectatorLink();
	var $waitRace = document.getElementById("waitrace");
	if ($waitRace) $waitRace.style.visibility = "hidden";
	window.onbeforeunload = undefined;
	oQuit.focus();
}

var dRestHandlers = {};
function dRest(type) {
	if (!type) type = "race";
	if (isOnline) {
		var tRest = document.getElementById(type+"countdown").innerHTML - 1;
		document.getElementById(type+"countdown").innerHTML = tRest;
		if (tRest && (document.getElementById("wait"+type).style.visibility == "visible")) {
			if (!dRestHandlers[type])
				dRestHandlers[type] = setInterval(function(){dRest(type)}, 1000);
			return;
		}
	}
	if (dRestHandlers[type]) {
		clearTimeout(dRestHandlers[type]);
		delete dRestHandlers[type];
	}
}
function setSRest(type) {
	if (!type) type = "race";
	if (isOnline) {
		var $wait = document.getElementById("wait"+type);
		if (!$wait) {
			var defaultMessages = {
				race: toLanguage('There are <strong id="racecountdown">30</strong> seconds left to choose the next race', 'Il vous reste <span id="racecountdown">30</span> secondes pour choisir la prochaine course'),
				team: toLanguage('There are <strong id="teamcountdown">10</strong> seconds left to choose the teams', 'Il vous reste <span id="teamcountdown">10</span> secondes pour choisir les équipes')
			};
			$wait = document.createElement("div");
			$wait.id = "wait"+type;
			$wait.className = "wait";
			$wait.innerHTML = defaultMessages[type];
			document.getElementById("mariokartcontainer").appendChild($wait);
		}
		$wait.style.left = (iScreenScale*2+10) +"px";
		$wait.style.top = (iScreenScale*35+10) +"px";
		$wait.style.minWidth = (iScreenScale*(iWidth-4)) +"px";
		$wait.style.fontSize = (iScreenScale*3) +"px";
	}
}

function showSpectatorLink(opts) {
	hideSpectatorLink();

	var $spectatorLinkCtn = document.createElement("div");
	$spectatorLinkCtn.id = "spectatormode";
	$spectatorLinkCtn.style.left = (iScreenScale*2+10) +"px";
	$spectatorLinkCtn.style.top = (iScreenScale*38+15) +"px";
	$spectatorLinkCtn.style.width = (iScreenScale*(iWidth-4)) +"px";
	$spectatorLinkCtn.style.fontSize = Math.round(iScreenScale*2.25) +"px";

	var $spectatorImg = document.createElement("img");
	$spectatorImg.src = "images/ic_spectator.png";
	$spectatorImg.alt = "Toggle";
	$spectatorImg.style.height = Math.round(iScreenScale*1.75) +"px";
	$spectatorImg.style.marginRight = Math.round(iScreenScale/4) +"px";
	$spectatorLinkCtn.appendChild($spectatorImg);

	var $spectatorLink = document.createElement("a");
	$spectatorLink.href = "#null";
	var switchingSpectator = false;
	if (opts.toggled) {
		$spectatorLink.innerHTML = toLanguage('Exit spectator mode', 'Quitter le mode spectateur');
		$spectatorLink.onclick = function(e) {
			e.preventDefault();
			if (switchingSpectator) return;
			switchingSpectator = true;

			opts.click();
			xhr("getCourse.php", getOnlineCourseParams({
				spectator: onlineSpectatorId
			}), function(reponse) {
				if (!reponse)
					return false;
				try {
					reponse = JSON.parse(reponse);
				}
				catch (e) {
					return false;
				}
				if (reponse.found) {
					clearRaceWheenScreen();
					setSpectatorId(undefined);
					handleMatchmakingSuccess(reponse);
				}
				else {
					choose();
					hideSpectatorLink();

					showExitSpectatorFailMessage();
				}
				return true;
			});
		};
	}
	else {
		$spectatorLink.title = toLanguage("You'll see games but not play on it", "Vous verrez les parties mais ne jouerez pas dedans");
		$spectatorLink.innerHTML = toLanguage('Switch to spectator mode', 'Passer en mode spectateur');
		$spectatorLink.id = "enable-spectator-mode";
		$spectatorLink.onclick = function(e) {
			e.preventDefault();
			if (switchingSpectator) return;
			switchingSpectator = true;

			opts.click();
			xhr("spectatorMode.php", "", function(res) {
				if (res > 0) {
					setSpectatorId(+res);
					switchingSpectator = false;
					choose();
					return true;
				}
				iDeco();
				return true;
			});
		};
	}
	$spectatorLinkCtn.appendChild($spectatorLink);

	document.getElementById("mariokartcontainer").appendChild($spectatorLinkCtn);
}
function hideSpectatorLink() {
	var $spectatorLinkCtn = document.getElementById("spectatormode");
	if ($spectatorLinkCtn) {
		document.getElementById("mariokartcontainer").removeChild($spectatorLinkCtn);
	}
}
function handleSpectatorLink(callback) {
	if (onlineSpectatorId) {
		callback();
		document.getElementById("waitrace").style.visibility = "hidden";
		xhr("spectatorMode.php", "spectator="+onlineSpectatorId + (onlineSpectatorState ? "&state="+onlineSpectatorState : ""), function(res) {
			choose();
			return true;
		});
		return;
	}
	showSpectatorLink({
		click: callback
	});
}
function showExitSpectatorFailMessage() {
	var oFailMessage = document.createElement("div");
	oFailMessage.style.position = "absolute";
	oFailMessage.style.left = (10 + 2*iScreenScale) +"px";
	oFailMessage.style.width = ((iWidth-4) * iScreenScale) +"px";
	oFailMessage.style.top = (iScreenScale*38+15) +"px";
	oFailMessage.style.fontSize = (2*iScreenScale) +"px";
	oFailMessage.style.textAlign = "center";

	var oFailMessageDiv = document.createElement("div");
	oFailMessageDiv.style.color = "#dc7";
	oFailMessageDiv.style.backgroundColor = "#430";
	oFailMessageDiv.style.display = "inline-block";
	oFailMessageDiv.style.padding = Math.round(0.5*iScreenScale) +" "+ (iScreenScale) +"px"
	oFailMessageDiv.style.borderRadius = (iScreenScale) +"px"
	oFailMessageDiv.innerHTML = toLanguage("Sorry, it's too late to join the race", "Désolé, il est trop tard pour rejoindre la course");
	oFailMessage.appendChild(oFailMessageDiv);

	document.body.appendChild(oFailMessage);

	var fadeOpacity = 1;
	function fadeMessageOut() {
		fadeOpacity -= 0.05;
		if (fadeOpacity <= 0) {
			document.body.removeChild(oFailMessage);
			return;
		}
		oFailMessage.style.opacity = fadeOpacity;
		setTimeout(fadeMessageOut, 100);
	}
	setTimeout(fadeMessageOut, 1500);
}

function connexion() {
	var oScr = document.createElement("div");

	var oStyle = oScr.style;

	oStyle.width = (iWidth*iScreenScale)+"px";
	oStyle.height = (iHeight*iScreenScale)+"px";
	oStyle.border = "solid 1px black";
	oStyle.backgroundColor = "black";

	oScr.appendChild(toTitle(toLanguage("Connection", "Connexion"), -0.5));

	var iPseudo, iCode, oConnect;

	var oForm = document.createElement("form");
	oForm.style.position = "absolute";
	oForm.style.left = (iScreenScale*16) +"px";
	oForm.style.top = (iScreenScale*10) +"px";
	oForm.onsubmit = function() {
		aError.style.visibility = "hidden";
		oConnect.disabled = true;
		xhr("testcode.php", "pseudo="+ iPseudo.value +"&code="+ iCode.value,  function(reponse) {
			if (!reponse || isNaN(reponse))
				return false;
			var rep = reponse*1;
			if (rep) {
				identifiant = rep;
				mId = rep;
				mPseudo = iPseudo.value;
				mCode = iCode.value;
				oScr.innerHTML = "";
				oContainers[0].removeChild(oScr);
				selectPlayerScreen(0);
			}
			else {
				aError.style.visibility = "visible";
				oConnect.disabled = false;
			}
			return true;
		});
		return false;
	}
	var oTable = document.createElement("table");
	oTable.border = 2;
	oTable.setAttribute("cellpadding", 1);
	oTable.setAttribute("cellspacing", 2);
	var oTr1 = document.createElement("tr");
	var oTd11 = document.createElement("td");
	oTd11.style.textAlign = "right";
	var oPseudo = document.createElement("label");
	oPseudo.style.fontSize = (iScreenScale*3) +"px";
	oPseudo.setAttribute("for", "iPseudo");
	oPseudo.innerHTML = toLanguage("&nbsp; Username:", "&nbsp; Pseudo :");
	oTd11.appendChild(oPseudo);
	var oTd12 = document.createElement("td");
	iPseudo = document.createElement("input");
	iPseudo.type = "text";
	iPseudo.name = "iPseudo";
	iPseudo.id = "iPseudo";
	iPseudo.value = mPseudo;
	iPseudo.style.fontSize = (iScreenScale*3) +"px";
	iPseudo.style.backgroundColor = "#FE7";
	oTd12.appendChild(iPseudo);
	oTr1.appendChild(oTd11);
	oTr1.appendChild(oTd12);
	var oTr2 = document.createElement("tr");
	var oTd21 = document.createElement("td");
	oTd21.style.textAlign = "right";
	var oCode = document.createElement("label");
	oCode.style.fontSize = (iScreenScale*3) +"px";
	oCode.setAttribute("for", "iCode");
	oCode.innerHTML = toLanguage("Password:", "Code :");
	oTd21.appendChild(oCode);
	var oTd22 = document.createElement("td");
	iCode = document.createElement("input");
	iCode.type = "password";
	iCode.name = "iCode";
	iCode.id = "iCode";
	iCode.value = mCode;
	iCode.style.fontSize = (iScreenScale*3) +"px";
	iCode.style.backgroundColor = "#FE7";
	oTd22.appendChild(iCode);
	oTr2.appendChild(oTd21);
	oTr2.appendChild(oTd22);
	var oTr3 = document.createElement("tr");
	var oTd3 = document.createElement("td");
	oTd3.setAttribute("colspan", 2);
	oTd3.style.textAlign = "center";
	oConnect = document.createElement("input");
	oConnect.type = "submit";
	oConnect.style.fontSize = (iScreenScale*4) +"px";
	oConnect.value = toLanguage("Submit", "Valider");
	oTd3.appendChild(oConnect);
	oTr3.appendChild(oTd3);
	oTable.appendChild(oTr1);
	oTable.appendChild(oTr2);
	oTable.appendChild(oTr3);
	oForm.appendChild(oTable);
	oScr.appendChild(oForm);

	var aError = document.createElement("div");
	aError.style.color = "red";
	aError.style.fontSize = (iScreenScale*2) +"pt";
	aError.style.position = "absolute";
	aError.style.left = (iScreenScale*21) +"px";
	aError.style.top = (iScreenScale*31) +"px";
	aError.innerHTML = toLanguage("Incorrect username or password", "Pseudo ou mot de passe incorrect");
	aError.style.visibility = "hidden";
	oScr.appendChild(aError);

	var aInscription = document.createElement("a");
	aInscription.style.color = "white";
	aInscription.style.fontSize = (iScreenScale*2) +"pt";
	aInscription.style.position = "absolute";
	aInscription.style.left = (iScreenScale*20) +"px";
	aInscription.style.top = (iScreenScale*35) +"px";
	aInscription.innerHTML = toLanguage("Register", "Inscription");
	// come back to this exact online page after registering, so a ranked or multicup
	// entry point is not lost on the way through the signup form
	var sPage = document.location.pathname.split("/").pop();
	var sReturn = (sPage == "online.php") ? sPage + document.location.search : "";
	aInscription.setAttribute("href", "inscription.php" + (sReturn ? "?" + sReturn : ((course=="BB")?"?battle":"")));
	oScr.appendChild(aInscription);

	var eClassement = document.createElement("a");
	eClassement.style.color = "white";
	eClassement.style.fontSize = (iScreenScale*2) +"pt";
	eClassement.style.position = "absolute";
	eClassement.style.left = (iScreenScale*45) +"px";
	eClassement.style.top = (iScreenScale*35) +"px";
	eClassement.innerHTML = toLanguage("Rankings", "Classement");
	eClassement.setAttribute("href", "bestscores.php" + ((course=="BB")?"?battle":""));
	oScr.appendChild(eClassement);

	var oPInput = document.createElement("input");
	oPInput.type = "button";
	oPInput.value = toLanguage("Back", "Retour");
	oPInput.style.fontSize = (2*iScreenScale)+"px";
	oPInput.style.position = "absolute";
	oPInput.style.left = (2*iScreenScale)+"px";
	oPInput.style.top = (35*iScreenScale)+"px";
	oPInput.onclick = quitter;
	oScr.appendChild(oPInput);

	oContainers[0].appendChild(oScr);

	updateMenuMusic(0);
}
