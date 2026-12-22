var myPersosCache;
function selectPlayerScreen(IdJ,newP,nbSels,additionalOptions) {
	if (typeof MK_DEV !== "undefined" && MK_DEV) mkDevLog("screen", {name: "characterSelect", player: IdJ});
	var isCustomSel = (nbSels !== undefined);
	var force = (IdJ === -1);
	if (force) IdJ = 0;
	if (!IdJ) {
		strPlayer = [];
		aPlayers = [];
		for (joueurs in cp)
			aPlayers.push(joueurs);
		updateCommandSheet();
	}
	var itemMode = getItemMode();
	var modeItemDistributions = itemDistributions[itemMode].concat(customItemDistrib[itemMode]);
	var modePtDistributions = ptDistributions.concat(customPtDistrib);
	if (!fInfos)
		fInfos = {};
	var selectedOpponents;

	var oScr = document.createElement("div");
	if (newP)
		oScr.style.visibility = "hidden";

	var oStyle = oScr.style;

	oStyle.width = (iWidth*iScreenScale)+"px";
	oStyle.height = (iHeight*iScreenScale)+"px";
	oStyle.border = "solid 1px black";
	oStyle.backgroundColor = "black";

	var shrinkAll = ((course == "VS") || (course == "BB")) && !clSelected;

	var oTitle;
	if (isCustomSel) {
		var oMsg;
		if (isOnline)
			oMsg = toLanguage("Choose CPU", "Choisissez ordi") + " "+ (IdJ-1);
		else if (IdJ >= oContainers.length)
			oMsg = toLanguage("Choose CPU", "Choisissez ordi") + " "+ (IdJ+1-oContainers.length);
		else if (oContainers.length == 1)
			oMsg = toLanguage("Choose player", "Choisissez joueur");
		else
			oMsg = toLanguage("Choose player ", "Choisissez joueur ") + (IdJ+1);
		oTitle = toTitle(oMsg, -1);
		oTitle.style.color = "#F90";
	}
	else
		oTitle = toTitle(toLanguage("Select a player", "Choisissez un joueur"), -1);
	if (shrinkAll)
		oTitle.style.fontSize = Math.round(7.5*iScreenScale)+"px";
	oScr.appendChild(oTitle);

	var baseY = shrinkAll ? 8:10;
	var customCharsEnabled = (cupOpts.customchars !== 0);

	var cTable = document.createElement("table");
	cTable.style.display = "none";
	cTable.style.position = "absolute";
	cTable.style.zIndex = 2;
	cTable.style.top = (36*iScreenScale+16)+"px";
	cTable.style.left = (25*iScreenScale-60)+"px";
	cTable.style.textAlign = "left";
	cTable.style.fontSize = 2*iScreenScale+"px";
	cTable.style.color = "white";
	cTable.style.backgroundColor = "black";
	cTable.style.backgroundColor = "rgba(0,0,0, 0.8)";
	cTable.setAttribute("cellpadding", 2);
	cTable.setAttribute("cellspacing", 2);
	document.body.appendChild(cTable);

	var hTr = document.createElement("tr");
	var hTd1 = document.createElement("td");
	hTd1.innerHTML = "&nbsp;";
	hTr.appendChild(hTd1);
	var hTd2 = document.createElement("td");
	hTd2.innerHTML = "&nbsp;";
	hTd2.style.fontWeight = "bold";
	hTr.appendChild(hTd2);
	cTable.appendChild(hTr);

	var sCaracteristiques = [toLanguage("Acceleration", "Accélération"), toLanguage("Max speed", "Vitesse max"), toLanguage("Handling", "Maniabilité"), toLanguage("Weight", "Poids")];
	var dCaracteristiques = new Array();

	for (var i=0;i<sCaracteristiques.length;i++) {
		var oTr = document.createElement("tr");
		var oTd1 = document.createElement("td");
		oTd1.className = "rgt";
		oTd1.innerHTML = sCaracteristiques[i] + toLanguage(":", " :");
		oTr.appendChild(oTd1);
		var oTd2 = document.createElement("td");
		dCaracteristiques[i] = document.createElement("div");
		dCaracteristiques[i].style.backgroundColor = "#838057";
		dCaracteristiques[i].style.border = "solid 1px silver";
		dCaracteristiques[i].style.height = 2*iScreenScale+"px";
		dCaracteristiques[i].innerHTML = "&nbsp;";
		oTd2.appendChild(dCaracteristiques[i]);
		oTr.appendChild(oTd2);
		cTable.appendChild(oTr);
	}

	var rotateHandler;
	var jScreenScale = iScreenScale;
	var oItemSelect, oPointSelect, oClassSelect, oDoubleItemCheckbox, oRaceModeSelect;
	function tourner(kart) {
		var size = Math.round(jScreenScale*5*(kart.naturalWidth/768));
		var rotation = parseFloat(kart.style.left);
		if (rotation > -21*size)
			kart.style.left = (rotation - size) +"px";
		else if (kart.naturalWidth) {
			var cWidth = Math.min(5*kart.naturalWidth/768,5.8);
			kart.style.left = -Math.round(jScreenScale*(5*kart.naturalWidth/768-cWidth)/2) +"px";
		}
		else
			kart.style.left = "0px";
		rotateHandler = setTimeout(function() {
			tourner(kart);
		}, 100);
	}

	function createPersoSelector(oJoueur) {
		var oDiv = document.createElement("div");
		oDiv.style.backgroundColor = "#78D0F8";
		oDiv.style.position = "absolute";
		oDiv.style.width = (5 * jScreenScale) + "px";
		oDiv.style.height = (5 * jScreenScale) + "px";
		oDiv.style.borderTop = "double 4px black";
		oDiv.style.borderLeft = "double 4px #F8F8F8";
		oDiv.style.borderRight = "double 4px #F8F8F8";
		oDiv.style.borderBottom = "solid 5px #00B800";
		oDiv.style.cursor = "pointer";
		oDiv.id = "perso-selector-"+oJoueur;

		var cDiv = document.createElement("div");
		cDiv.style.position = "absolute";
		cDiv.style.display = "inline-block";
		cDiv.style.width = (5 * jScreenScale) + "px";
		cDiv.style.height = (5 * jScreenScale) + "px";
		cDiv.style.overflow = "hidden";

		var oPImg = new Image();
		oPImg.style.height = (5 * jScreenScale) +"px";
		oPImg.style.position = "absolute";
		oPImg.className = "pixelated";
		if (pUnlockMap[oJoueur]) {
			var libre = true;
			for (var j=0;j<strPlayer.length;j++) {
				if (strPlayer[j] == oJoueur) {
					libre = false;
					break;
				}
			}
			oPImg.src = (libre ? getSpriteSrc(oJoueur):getStarSrc(oJoueur));
			oPImg.alt = oJoueur;
			oPImg.style.left = -(30 * jScreenScale) +"px";
			oPImg.j = IdJ;
			oPImg.onload = function() {
				var cWidth = Math.min(5*this.naturalWidth/768,5.8);
				var cHeight = Math.min(5*this.naturalHeight/32,5.8);
				cDiv.style.width = Math.round(cWidth*jScreenScale)+"px";
				cDiv.style.height = Math.round(cHeight*jScreenScale)+"px";
				this.style.width = (24*Math.round(5*this.naturalWidth/768*jScreenScale))+"px";
				this.style.height = Math.round(5*this.naturalHeight/32*jScreenScale)+"px";
				this.style.left = -Math.round(6*Math.round(5*jScreenScale*this.naturalWidth/768) + jScreenScale*(5*this.naturalWidth/768-cWidth)/2) +"px";
				this.style.top = Math.round((cHeight-5*this.naturalHeight/32)*jScreenScale/2)+"px";
				cDiv.style.left = Math.round((5-cWidth)/2*jScreenScale)+"px";
				cDiv.style.top = Math.round(1+(5-cHeight)/2*jScreenScale)+"px";
			}
			oDiv.onmouseover = function() {
				cTable.style.display = "block";
				var cImg = cDiv.firstChild;
				hTd2.innerHTML = toPerso(cImg.alt);
				for (var i=0;i<dCaracteristiques.length;i++)
					dCaracteristiques[i].style.width = (5*iScreenScale)*(cp[cImg.alt][i]*8+1)+"px";
				clearTimeout(rotateHandler);
				tourner(cImg);
			}
			oDiv.onmouseout = function() {
				cTable.style.display = "none";
				var cImg = cDiv.firstChild;
				if (cImg.naturalWidth) {
					var cWidth = Math.min(5*cImg.naturalWidth/768,5.8);
					cImg.style.left = -Math.round(6*Math.round(5*jScreenScale*cImg.naturalWidth/768) + jScreenScale*(5*cImg.naturalWidth/768-cWidth)/2) +"px";
				}
				else
					cImg.style.left = -(30 * jScreenScale) +"px";
				clearTimeout(rotateHandler);
			}
			oDiv.onclick = function() {
				clearTimeout(rotateHandler);
				var cImg = oDiv.firstChild.firstChild;
				strPlayer[cImg.j] = cImg.alt;
				var newOptions = ""; // will be used later
				if (!isOnline) {
					if (course == "VS") {
						iDificulty = 4+selectedDifficulty*0.5;
						newOptions = "difficulty="+ selectedDifficulty +"&players="+ fInfos.nbPlayers +"&team="+ fInfos.teams;
					}
					else
						newOptions = "players="+ fInfos.nbPlayers +"&team="+ fInfos.teams;
				}
				oScr.innerHTML = "";
				cImg.j++;
				oContainers[0].removeChild(oScr);
				document.body.removeChild(cTable);
				addMyPersos = function(){};
				if (oItemSelect) {
					selectedItemDistrib = modeItemDistributions[oItemSelect.value];
					localStorage.setItem("itemset."+itemMode, +oItemSelect.value);
				}
				else
					selectedItemDistrib = modeItemDistributions[0];
				if (oPointSelect) {
					selectedPtDistrib = modePtDistributions[oPointSelect.value];
					localStorage.setItem("ptset", +oPointSelect.value);
				}
				else
					selectedPtDistrib = modePtDistributions[0];
				if (oDoubleItemCheckbox) {
					oDoubleItemsEnabled = !oDoubleItemCheckbox.checked;
					selectedDoubleItems = oDoubleItemsEnabled;
					if (oDoubleItemsEnabled)
						localStorage.removeItem("doubleitems");
					else
						localStorage.setItem("doubleitems", "0");
				}
				else
					oDoubleItemsEnabled = true;
				if (oRaceModeSelect) {
					localStorage.setItem("knockoutOpts", JSON.stringify(knockoutOptions));
					if (oRaceModeSelect.value === "knockout") {
						selectedKnockout = knockoutOptions;
						localStorage.setItem("knockout", "1");
					}
					else {
						selectedKnockout = null;
						localStorage.removeItem("knockout");
					}
				}
				if (oClassSelect) {
					selectedCc = parseInt(oClassSelect.value);
					selectedMirror = oClassSelect.value.endsWith("m");
					fSelectedClass = getRelSpeedFromCc(+selectedCc);
					bSelectedMirror = selectedMirror;
					if (oClassSelect.type !== "hidden") {
						localStorage.setItem("cc", selectedCc);
						if (selectedMirror)
							localStorage.setItem("mirror", 1);
						else
							localStorage.removeItem("mirror");
					}
				}
				else if (cupOpts && cupOpts.gp && cupOpts.gp.cc != null) {
					fSelectedClass = getRelSpeedFromCc(cupOpts.gp.cc);
					bSelectedMirror = !!cupOpts.gp.mirror;
				}
				else {
					fSelectedClass = 1;
					bSelectedMirror = false;
				}
				if (cImg.j == (isCustomSel ? nbSels:oContainers.length)) {
					if (isOnline) {
						if (isCustomSel) {
							var bChars = document.querySelector("[data-cpu-chars]");
							strPlayer.splice(0,2);
							bChars.loadCpuChars(strPlayer);
							strPlayer.length = 0;
							return;
						}
						aPlayers = [strPlayer[0]];
						iRaceCount = 0;
					}
					else if (course == "CM")
						aPlayers = [];
					else {
						aPlayers = [];
						var waitBeforeStart;
						gpDefaultRoster = false;
						if (isCustomSel) {
							for (var i=strPlayer.length-1;i>=oContainers.length;i--)
								aPlayers.push(strPlayer[i]);
							strPlayer.splice(oContainers.length);
						}
						else if (selectedOpponents) {
							for (var i=0;i<selectedOpponents.length;i++)
								aPlayers.push(selectedOpponents[i]);
							waitBeforeStart = function(resolve) {
								var callbackCount = 0, isReady = false;
								var callback = function() {
									if (!callbackCount && isReady)
										resolve();
									callbackCount--;
								}
								for (var i=0;i<selectedOpponents.length;i++) {
									var selectedOpponent = selectedOpponents[i];
									if (isCustomPerso(selectedOpponent, { callback: callback }))
										callbackCount++;
									else if (!cp[selectedOpponent] && baseCp0[selectedOpponent])
										cp[selectedOpponent] = baseCp0[selectedOpponent];
								}
								isReady = true;
								callback();
							};
						}
						else {
							gpDefaultRoster = true;
							buildCpuRoster();
						}
						aPlaces = [];
						aTeams = [];
						resetScores();
						if (course != "GP") {
							selectedPlayers = fInfos.nbPlayers;
							selectedTeams = fInfos.teams;
							xhr("updateCourseOptions.php", newOptions, function(reponse) {
								return (reponse == 1);
							});
						}
					}
					if (isOnline && isRanked && !shareLink.key)
						openLoungeOverlay({ perso: strPlayer[0] });
					else if (isOnline) {
						var shownOptions = {};
						var autoAcceptedRules = {
							nbTeams:1,
							minPlayers:1,
							maxPlayers:1,
							localScore:1,
							ptDistrib:1,
							friendly:1,
							cpu:1,
							cpuLevel:1,
							cpuNames:1,
							cpuChars:1,
							doubleItems:1
						};
						for (var key in shareLink.options) {
							if (!autoAcceptedRules[key])
								shownOptions[key] = shareLink.options[key];
						}
						// ranked players accepted the lounge rules by queueing up
						if (!isRanked && !enableSpectatorMode && isCustomOptions(shownOptions) && !shareLink.accepted && (shareLink.player != identifiant))
							acceptRulesScreen();
						else {
							searchCourse({
								enableSpectatorMode: enableSpectatorMode
							});
						}
					}
					else {
						function proceed() {
							if (isTeamPlay())
								selectTeamScreen(0);
							else
								selectTrackScreen();
						}
						if (waitBeforeStart)
							waitBeforeStart(proceed);
						else
							proceed();
					}
				}
				else
					selectPlayerScreen(cImg.j,undefined,nbSels);
				var cpId = /^cp-\w+-(\d+)$/g.exec(cImg.alt);
				if (cpId && !oDiv.dataset.autoset)
					xhr("selectPerso.php", "id="+cpId[1], function(){return true});
			}
		}
		else
			oPImg.src = "images/kart_locked.png";
		cDiv.appendChild(oPImg);
		oDiv.appendChild(cDiv);
		return oDiv;
	}

	var maxCharsPerPage = 24;
	var charsPerLine = 8;
	var maxShownChars = Math.min(nBasePersos, maxCharsPerPage);
	var minPersoX = 8, maxPersoX = 58.4;
	if (!customCharsEnabled) {
		var shiftX = 5;
		minPersoX += shiftX;
		maxPersoX += shiftX;
	}
	if (nBasePersos > maxCharsPerPage) {
		minPersoX += 3;
		maxPersoX += 3;
	}
	var minPersoY = baseY, maxPersoY = baseY + 14;
	var midPersoX = (minPersoX + maxPersoX) / 2;
	var midPersoY = (minPersoY + maxPersoY) / 2;
	var lines = Math.ceil(maxShownChars/charsPerLine);
	charsPerLine = Math.ceil(maxShownChars/lines);
	var tilePersoX = Math.min(9,(maxPersoX-minPersoX)/(charsPerLine-1));
	var tilePersoY = Math.min(8,(maxPersoY-minPersoY)/(lines-1));
	tilePersoX = Math.min(tilePersoX,tilePersoY*1.2);

	var charSelectors = [];
	var curPage = 0;
	var myPersosOffset = nBasePersos > maxCharsPerPage ? 73 : 67;
    var pages=Math.ceil(nBasePersos / 24);

    function showCharacters(page) {
		for (var i=0;i<charSelectors.length;i++)
			charSelectors[i].remove();
		charSelectors = [];

		var persosPage = Math.min(nBasePersos - (page * maxCharsPerPage), maxCharsPerPage);
        for (var i=0;i<persosPage;i++) {
            var x = i%charsPerLine, y = Math.floor(i/charsPerLine);
            if (y < (lines-1))
                x -= (charsPerLine-1)/2;
            else
                x -= ((persosPage-1)%charsPerLine)/2;
            y -= (lines-1)/2;
            var oDiv = createPersoSelector(aPlayers[i+(page*maxCharsPerPage)]);
            oDiv.style.left = Math.round((midPersoX + x*tilePersoX) * iScreenScale) +"px";
            oDiv.style.top = Math.round((midPersoY + y*tilePersoY) * iScreenScale - 8) +"px";
			charSelectors.push(oDiv);
            oScr.appendChild(oDiv);
        }
    }
    showCharacters(curPage);

	if (customCharsEnabled) {
		var pDiv = document.createElement("div");
		pDiv.style.backgroundColor = "#78D0F8";
		pDiv.style.position = "absolute";
		pDiv.style.width = (5 * iScreenScale) + "px";
		pDiv.style.height = (5 * iScreenScale) + "px";
		pDiv.style.left = (myPersosOffset * iScreenScale) +"px";
		pDiv.style.top = ((baseY+14) * iScreenScale - 8)+"px";
		pDiv.style.borderTop = "double 4px black";
		pDiv.style.borderLeft = "double 4px #F8F8F8";
		pDiv.style.borderRight = "double 4px #F8F8F8";
		pDiv.style.borderBottom = "solid 5px #00B800";
		pDiv.style.overflow = "hidden";

		var pPImg = new Image();
		pPImg.style.height = (5 * iScreenScale) +"px";
		pPImg.style.position = "absolute";
		pPImg.src = "images/kart_persos.png";
		pPImg.style.cursor = "pointer";
		pPImg.title = language ? "Character editor" : "Éditeur de personnages";
		pPImg.className = "pixelated";
		pPImg.onclick = function() {
			window.open('choosePerso.php','chose','scrollbars=1, resizable=1, width=500, height=500');
		}

		pDiv.appendChild(pPImg);
		oScr.appendChild(pDiv);
	}

	oContainers[0].appendChild(oScr);

	if (isOnline) {
		if (isCustomSel) {
		}
		else {
			var aDeconnexion = document.createElement("a");
			aDeconnexion.style.color = "white";
			aDeconnexion.style.fontSize = (iScreenScale*2) +"px";
			aDeconnexion.style.position = "absolute";
			aDeconnexion.style.left = (iScreenScale*24) +"px";
			aDeconnexion.style.top = (iScreenScale*34) +"px";
			aDeconnexion.innerHTML = toLanguage("Log out", "Déconnexion");
			aDeconnexion.href = "#null";
			aDeconnexion.onclick = function() {
				oScr.innerHTML = "";
				oContainers[0].removeChild(oScr);
				document.body.removeChild(cTable);
				displayCommands();
				mPseudo = "";
				mCode = "";
				connexion();
				xhr('deco.php', null, function() {
					return true;
				});
				return false;
			};
			oScr.appendChild(aDeconnexion);

			var eClassement = document.createElement("a");
			eClassement.style.fontSize = (iScreenScale*2) +"px";
			eClassement.style.position = "absolute";
			eClassement.style.left = (iScreenScale*41) +"px";
			eClassement.style.top = (iScreenScale*34) +"px";
			eClassement.innerHTML = toLanguage("Rankings", "Classement");
			eClassement.onclick = function() {};
			if (isRanked) {
				eClassement.title = toLanguage("CT Lounge leaderboard","Classement du CT Lounge");
				eClassement.style.color = "white";
				eClassement.setAttribute("href", "#null");
				eClassement.onclick = function() {
					openLoungeOverlay({ tab: "leaderboard" });
					return false;
				};
			}
			else if (shareLink.options && shareLink.options.localScore) {
				eClassement.title = toLanguage("Private game ranking","Classement partie privée");
				eClassement.style.color = "#CF8";
				eClassement.setAttribute("href", "localscores.php"+window.location.search);
			}
			else {
				eClassement.style.color = "white";
				eClassement.setAttribute("href", "bestscores.php" + ((course=="BB")?"?battle":""));
			}
			oScr.appendChild(eClassement);

			if (shareLink.key) {
				if (shareLink.player == identifiant || shareLink.canEdit) {
					var oPInput = document.createElement("input");
					oPInput.type = "button";
					oPInput.value = toLanguage("Private game options...", "Options partie privée...");
					oPInput.style.fontSize = (2*iScreenScale)+"px";
					oPInput.style.position = "absolute";
					oPInput.style.left = (56*iScreenScale)+"px";
					oPInput.style.top = (34*iScreenScale)+"px";
					oPInput.onclick = function() {
						oScr.innerHTML = "";
						oContainers[0].removeChild(oScr);
						privateGameOptions(shareLink.options, function(options) {
							if (options && (isCustomOptions(options)||isCustomOptions(shareLink.options))) {
								xhr("privateGameOptions.php", "key="+shareLink.key+"&options="+encodeURIComponent(JSON.stringify(options)), function(res) {
									if (res != 1) return false;
									if (!shareLink.options) shareLink.options = {};
									shareLink.options.team = options.team;
									shareLink.options.manualTeams = options.manualTeams;
									shareLink.options.friendlyFire = options.friendlyFire;
									shareLink.options.nbTeams = options.nbTeams;
									shareLink.options.teamOpts = options.teamOpts;
									shareLink.options.localScore = options.localScore;
									shareLink.options.friendly = options.friendly;
									shareLink.options.minPlayers = options.minPlayers;
									shareLink.options.maxPlayers = options.maxPlayers;
									shareLink.options.cc = options.cc;
									shareLink.options.mirror = options.mirror;
									shareLink.options.itemDistrib = options.itemDistrib;
									shareLink.options.ptDistrib = options.ptDistrib;
									shareLink.options.cpu = options.cpu;
									shareLink.options.cpuCount = options.cpuCount;
									shareLink.options.cpuLevel = options.cpuLevel;
									shareLink.options.cpuNames = options.cpuNames;
									shareLink.options.cpuChars = options.cpuChars;
									shareLink.options.timeTrial = options.timeTrial;
									shareLink.options.noBumps = options.noBumps;
									shareLink.options.noJump = options.noJump;
									shareLink.options.noRd = options.noRd;
									shareLink.options.doubleItems = options.doubleItems;
									selectedTeams = options.team;
									selectPlayerScreen(0);
									return true;
								});
							}
							else
								selectPlayerScreen(0);
						});
					}
					oScr.appendChild(oPInput);
				}
			}
			else if (isRanked)
				oScr.appendChild(discordButton());
			else {
				// Ranked is hidden from anyone who could not enter it anyway: online VS points
				// and account age are checked server-side and handed over as loungeEligible.
				if (document.location.pathname.split("/").pop() == "online.php" && !document.location.search
					&& (typeof loungeEligible !== "undefined") && loungeEligible) {
					var oPInput = document.createElement("input");
					oPInput.type = "button";
					oPInput.value = toLanguage("Ranked game...", "Partie classée...");
					oPInput.title = toLanguage(
						"Play ranked mogis: you are matched with players of your level, and every race moves your MMR on the CT Lounge ladder.",
						"Jouez des mogis classés : vous êtes placé face à des joueurs de votre niveau, et chaque course fait bouger votre MMR au classement du CT Lounge."
					);
					oPInput.style.fontSize = (2*iScreenScale)+"px";
					oPInput.style.position = "absolute";
					oPInput.style.left = (62*iScreenScale)+"px";
					oPInput.style.top = (30*iScreenScale)+"px";
					oPInput.style.color = "white";
					oPInput.onclick = function() {
						document.location.href = "ranked.php";
					}
					oScr.appendChild(oPInput);
					if ((typeof loungeUnlockBanner !== "undefined") && loungeUnlockBanner)
						rankedUnlockBanner(oPInput);
				}

				var oPInput = document.createElement("input");
				oPInput.type = "button";
				oPInput.value = toLanguage("Private game...", "Partie privée...");
				oPInput.style.fontSize = (2*iScreenScale)+"px";
				oPInput.style.position = "absolute";
				oPInput.style.left = (62*iScreenScale)+"px";
				oPInput.style.top = (34*iScreenScale)+"px";
				oPInput.onclick = function() {
					oScr.innerHTML = "";
					oContainers[0].removeChild(oScr);
					privateGame();
				}
				oScr.appendChild(oPInput);
			}
		}
	}

	var enableSpectatorMode = false;
	var oTeamsDiv, oParticipantsDiv, oNbPlayersSelect;
	if (isOnline && !isCustomSel) {
		if (additionalOptions && additionalOptions.enableSpectatorMode)
			enableSpectatorMode = true;

		// watching without playing only makes sense on a private game: the public lobby and a
		// ranked room both put you in the race
		if (shareLink.key && !isRanked) {
			var $spectatorModeCtn = document.createElement("div");
			$spectatorModeCtn.style.position = "absolute";
			$spectatorModeCtn.style.left = (toLanguage(24,21)*iScreenScale)+"px";
			$spectatorModeCtn.style.top = (29*iScreenScale)+"px";
			$spectatorModeCtn.style.fontSize = Math.round(2*iScreenScale)+"px";
			$spectatorModeCtn.style.display = "flex";
			$spectatorModeCtn.style.alignItems = "center";

			var $spectatorModeLabel = document.createElement("label");
			$spectatorModeLabel.style.display = "inline-flex";
			$spectatorModeLabel.style.alignItems = "center";
			$spectatorModeLabel.style.cursor = "pointer";
			$spectatorModeLabel.style.gap = Math.round(iScreenScale*0.5) +"px";
			$spectatorModeLabel.style.marginRight = iScreenScale +"px";
			var $spectatorModeCheckbox = document.createElement("input");
			$spectatorModeCheckbox.type = "checkbox";
			$spectatorModeCheckbox.checked = enableSpectatorMode;
			$spectatorModeCheckbox.style.transform = "scale("+ (iScreenScale/8) +")";
			$spectatorModeCheckbox.style.transformOrigin = "center";
			$spectatorModeCheckbox.style.marginRight = (iScreenScale-5) +"px";
			$spectatorModeCheckbox.onclick = function() {
				enableSpectatorMode = this.checked;
			}
			$spectatorModeLabel.appendChild($spectatorModeCheckbox);
			var $spectatorModeCheckboxText = document.createElement("span");
			$spectatorModeCheckboxText.innerHTML = toLanguage("Join in spectator mode", "Rejoindre en mode spectateur");
			$spectatorModeLabel.appendChild($spectatorModeCheckboxText);
			$spectatorModeCtn.appendChild($spectatorModeLabel);

			var $spectatorModeHelp = document.createElement("a");
			$spectatorModeHelp.href = "#null";
			$spectatorModeHelp.style.color = "#CCF";
			$spectatorModeHelp.innerHTML = "[?]";
			$spectatorModeHelp.style.cursor = "help";
			$spectatorModeHelp.onclick = function() {
				return false;
			}
			$spectatorModeHelp.dataset.noselect = "1";
			$spectatorModeCtn.appendChild($spectatorModeHelp);

			addFancyTitle({
				elt: $spectatorModeHelp,
				title: toLanguage("Check this to see races<br />without playing on them", "Cochez cette case pour voir<br />les courses sans y participer"),
				style: function(rect) {
					return {
						left: (rect.left - iScreenScale*10)+"px",
						top: (rect.top + iScreenScale*4)+"px",
						backgroundColor: "rgba(51,51,160, 0.95)"
					};
				}
			});

			oScr.appendChild($spectatorModeCtn);
		}
	}
	else if (course == "VS" || course == "BB") {
		var oForm = document.createElement("form");
		oForm.onsubmit = function(){return false};
		oForm.style.position = "absolute";
		oForm.style.top = ((baseY+21)*iScreenScale-5) +"px";
		oForm.style.left = (18*iScreenScale) +"px";
		oForm.style.fontSize = (2*iScreenScale) +"px";
		oForm.style.zIndex = 2;
		if (!IdJ && !newP) {
			iDificulty = selectedDifficulty;
			fInfos.nbPlayers = selectedPlayers;
			fInfos.teams = selectedTeams;
			fInfos.nbteams = +selectedNbTeams;
			fInfos.friendlyFire = !!selectedFriendlyFire;
		}
		if (course == "VS") {
			var oDiffDiv = document.createElement("label");
			oDiffDiv.appendChild(document.createTextNode(toLanguage("Difficulty: ", "Difficulté : ")));
			var iDifficulties = [toLanguage("Easy", "Facile"), toLanguage("Medium", "Moyen"), toLanguage("Difficult", "Difficile"), toLanguage("Extreme", "Extrême"), toLanguage("Impossible", "Impossible")];
			var oSelect = document.createElement("select");
			oSelect.name = "difficulty";
			oSelect.style.width = "auto";
			oSelect.style.fontSize = iScreenScale*2 +"px";
			oSelect.style.marginRight = "10px";
			oSelect.onchange = function() {
				selectedDifficulty = this.selectedIndex;
			};
			for (var i=0;i<iDifficulties.length;i++) {
				var oOption = document.createElement("option");
				oOption.value = i;
				oOption.innerHTML = iDifficulties[i];
				if (selectedDifficulty == i)
					oOption.selected = "selected";
				oSelect.appendChild(oOption);
			}
			oDiffDiv.appendChild(oSelect);
			oForm.appendChild(oDiffDiv);
		}
		else
			iDificulty = 4.5;
		oTeamsDiv = document.createElement("label");
		oTeamsDiv.appendChild(document.createTextNode(toLanguage("Teams: ", "Équipes : ")));
		var oSelect = document.createElement("select");
		oSelect.name = "difficulty";
		oSelect.style.width = (iScreenScale*15+15) +"px";
		oSelect.style.fontSize = iScreenScale*2 +"px";
		oSelect.onchange = function() {
			fInfos.teams = this.selectedIndex;
		};
		var iTeams = [toLanguage("No teams", "Chacun pour soi"), toLanguage("Team Game", "Match par équipes")];
		for (var i=0;i<iTeams.length;i++) {
			var oOption = document.createElement("option");
			oOption.value = i;
			oOption.innerHTML = iTeams[i];
			if (selectedTeams == i)
				oOption.selected = "selected";
			oSelect.appendChild(oOption);
		}
		oTeamsDiv.appendChild(oSelect);
		oForm.appendChild(oTeamsDiv);

		oParticipantsDiv = document.createElement("label");
		oParticipantsDiv.style.display = "block";
		oParticipantsDiv.appendChild(document.createTextNode(toLanguage("Number of participants", "Nombre de participants ")+ ": "));
		var oSelect = document.createElement("select");
		oSelect.name = "nbj";
		oSelect.style.width = (iScreenScale*3+20) +"px";
		oSelect.style.fontSize = iScreenScale*2 +"px";
		function setCustomValue(oSelect, customNb, customText) {
			if (customText === undefined) customText = customNb;
			var oOptions = oSelect.getElementsByTagName("option");
			for (var i=0;i<oOptions.length;i++) {
				var oValue = oOptions[i].value;
				if (oValue == customNb) {
					oSelect.selectedIndex = i;
					break;
				}
				else if ((oValue == -1) || (parseInt(oValue) > parseInt(customNb))) {
					var oOption = document.createElement("option");
					oOption.value = customNb;
					oOption.innerHTML = customText;
					oSelect.insertBefore(oOption, oOptions[i]);
					oSelect.selectedIndex = i;
					break;
				}
			}
			oSelect.value = customNb;
		}
		for (var i=2;i<=8;i++) {
			var oOption = document.createElement("option");
			oOption.value = i;
			oOption.innerHTML = i;
			oSelect.appendChild(oOption);
		}
		var oOption = document.createElement("option");
		oOption.value = -1;
		oOption.innerHTML = toLanguage("More...","Plus...");
		oSelect.appendChild(oOption);
		setCustomValue(oSelect,fInfos.nbPlayers);
		function handleNbPlayersChange(oSelect, minPlayers) {
			if (oSelect.value == -1) {
				var customNb = parseInt(prompt(toLanguage("Number of players:", "Nombre de joueurs :")));
				if (!isNaN(customNb) && (customNb >= minPlayers))
					setCustomValue(oSelect,Math.min(customNb,999));
				else {
					if (!isNaN(customNb))
						alert(toLanguage("Invalid value", "Valeur invalide"));
					setCustomValue(oSelect,fInfos.nbPlayers);
				}
			}
			fInfos.nbPlayers = parseInt(oSelect.value);
		}
		oSelect.onchange = function() {
			handleNbPlayersChange(this, 2);
		};
		oParticipantsDiv.appendChild(oSelect);
		oNbPlayersSelect = oSelect;
		var oChoosePerso = document.createElement("a");
		oChoosePerso.innerHTML = toLanguage("Choose characters...", "Choix des persos...");
		oChoosePerso.href = "#null";
		oChoosePerso.style.display = "inline-block";
		oChoosePerso.style.marginLeft = (iScreenScale*2) +"px";
		oChoosePerso.style.color = "white";
		oChoosePerso.onclick = function() {
			iDificulty = selectedDifficulty;
			selectedPlayers = fInfos.nbPlayers;
			selectedTeams = fInfos.teams;
			if (oItemSelect)
				localStorage.setItem("itemset."+itemMode, +oItemSelect.value);
			clearTimeout(rotateHandler);
			oScr.innerHTML = "";
			oContainers[0].removeChild(oScr);
			selectPlayerScreen(IdJ,false,fInfos.nbPlayers);
			return false;
		};
		oParticipantsDiv.appendChild(oChoosePerso);
		oForm.appendChild(oParticipantsDiv);

		if (!clSelected) {
			var oClassDiv = document.createElement("label");
			oClassDiv.style.display = "block";
			oClassDiv.appendChild(document.createTextNode(toLanguage("Class", "Cylindrée ")+ ": "));

			oClassSelect = document.createElement("select");
			oClassSelect.name = "cc";
			oClassSelect.style.width = (iScreenScale*10) +"px";
			oClassSelect.style.fontSize = iScreenScale*2 +"px";
			var oClasses = [50,100,150,150,200];
			var oMirrors = [false,false,false,true,false];
			var isSelectedCc = false;
			for (var i=0;i<oClasses.length;i++) {
				var oClass = oClasses[i];
				var oMirror = oMirrors[i];
				var oClassOption = document.createElement("option");
				oClassOption.value = oClass+(oMirror ? "m":"");
				oClassOption.innerHTML = oClass+"cc"+ (oMirror ? toLanguage(" mirror", " miroir") : "");
				if (selectedCc == oClass && selectedMirror == oMirror) {
					oClassOption.setAttribute("selected", true);
					isSelectedCc = true;
				}
				oClassSelect.appendChild(oClassOption);
			}
			oClassSelect.style.marginRight = "10px";
			var oClassOption = document.createElement("option");
			oClassOption.value = -1;
			oClassOption.innerHTML = toLanguage("More...", "Plus...");
			oClassSelect.appendChild(oClassOption);
			function setCustomCcValue(oSelect, customNb, customMirror) {
				setCustomValue(oSelect,customNb+(customMirror ? "m":""),customNb+"cc"+(customMirror ? toLanguage(" mirror"," miroir"):""));
			}
			oClassSelect.onchange = function() {
				handleCcSelectChange(this,oScr, function(oSelect, customNb,customMirror) {
					setCustomCcValue(oSelect, customNb,customMirror);
				});
			};
			if (!isSelectedCc)
				setCustomCcValue(oClassSelect, selectedCc,selectedMirror);
			oClassSelect.currentValue = oClassSelect.value;
			oClassDiv.appendChild(oClassSelect);

			var moreOptions = document.createElement("a");
			moreOptions.href = "#null";
			moreOptions.style.color = "white";
			moreOptions.innerHTML = toLanguage("More options...", "Plus d'options...");
			moreOptions.style.marginLeft = (iScreenScale*1) +"px";
			var oKnockoutBadge = document.createElement("span");
			oKnockoutBadge.innerHTML = toLanguage("Knockout Tour", "Survie");
			oKnockoutBadge.style.display = "none";
			oKnockoutBadge.style.marginLeft = iScreenScale +"px";
			oKnockoutBadge.style.padding = "0 "+ Math.round(iScreenScale*0.75) +"px";
			oKnockoutBadge.style.borderRadius = Math.round(iScreenScale*0.5) +"px";
			oKnockoutBadge.style.backgroundColor = "#F90";
			oKnockoutBadge.style.color = "black";
			oKnockoutBadge.style.fontSize = "0.85em";
			oKnockoutBadge.style.fontWeight = "bold";
			moreOptions.appendChild(oKnockoutBadge);
			function updateMoreOptionsLabel() {
				var isKnockout = oRaceModeSelect && (oRaceModeSelect.value === "knockout");
				oKnockoutBadge.style.display = isKnockout ? "inline-block" : "none";
			}
			moreOptions.onclick = function(e) {
				oMoreOptionsScreen.style.display = "block";
				return false;
			}
			oClassDiv.appendChild(moreOptions);
			oForm.appendChild(oClassDiv);

			var oMoreOptionsScreen = document.createElement("div");
			oMoreOptionsScreen.style.position = "absolute";
			oMoreOptionsScreen.style.width = "100%";
			oMoreOptionsScreen.style.height = "100%";
			oMoreOptionsScreen.style.left = "0px";
			oMoreOptionsScreen.style.top = "0px";
			oMoreOptionsScreen.style.backgroundColor = "#000";
			if (!additionalOptions || !additionalOptions.openOptions)
				oMoreOptionsScreen.style.display = "none";
			oMoreOptionsScreen.style.zIndex = 3;
			var oMoreOptionsTitle = toTitle(toLanguage("More options", "Plus d'options"), 2);
			oMoreOptionsScreen.appendChild(oMoreOptionsTitle);
			oScr.appendChild(oMoreOptionsScreen);

			var oScroll = document.createElement("div");
			oScroll.style.maxHeight = (24*iScreenScale) +"px";
			oScroll.style.overflow = "auto";
			oScroll.style.position = "absolute";
			oScroll.style.left = "0px";
			oScroll.style.top = (12*iScreenScale) +"px";
			oScroll.style.width = (iWidth*iScreenScale) +"px";

			var oTable = document.createElement("table");
			oTable.style.marginLeft = "auto";
			oTable.style.marginRight = "auto";
			oScroll.appendChild(oTable);

			var oTr = document.createElement("tr");
			var oTd = document.createElement("td");
			oTd.setAttribute("colspan", 2);

			var cDiv = document.createElement("div");
			cDiv.style.display = "flex";
			cDiv.style.flexDirection = "row";
			cDiv.style.alignItems = "center";
			var tDiv = document.createElement("div");
			tDiv.style.paddingLeft = (iScreenScale*3) +"px";
			tDiv.style.paddingRight = (iScreenScale*3) +"px";
			var oLabel = document.createElement("label");
			oLabel.style.cursor = "pointer";
			oLabel.setAttribute("for", "option-itemDistrib");

			var oH1 = document.createElement("h1");
			oH1.style.fontSize = Math.round(2.5*iScreenScale) +"px";
			oH1.innerHTML = toLanguage("Item distribution:", "Distribution des objets :");
			oH1.style.marginTop = Math.round(0.75*iScreenScale) +"px";
			oH1.style.marginBottom = "0px";
			oLabel.appendChild(oH1);
			tDiv.appendChild(oLabel);
			cDiv.appendChild(tDiv);

			var tDiv = document.createElement("div");
			tDiv.style.display = "inline-block";

			oItemSelect = document.createElement("select");
			oItemSelect.id = "option-itemDistrib";
			oItemSelect.name = "option-itemDistrib";
			oItemSelect.style.backgroundColor = "black";
			oItemSelect.style.width = (iScreenScale*24) +"px";
			oItemSelect.style.fontSize = Math.round(iScreenScale*2.2) +"px";
			oItemSelect.style.marginTop = iScreenScale +"px";
			for (var i=0;i<modeItemDistributions.length;i++) {
				var oItemOption = document.createElement("option");
				oItemOption.value = i;
				oItemOption.innerHTML = modeItemDistributions[i].name;
				oItemSelect.appendChild(oItemOption);
			}
			var oItemOption = document.createElement("option");
			oItemOption.value = -1;
			oItemOption.innerHTML = toLanguage("Custom...", "Personnalisé...");
			oItemSelect.appendChild(oItemOption);
			oItemSelect.currentValue = oItemSelect.value;
			oItemSelect.onchange = function() {
				if (this.value == -1) {
					this.value = this.currentValue;
					selectedItemDistrib = modeItemDistributions[this.currentValue];
					selectItemScreen(oScr, function(newDistribution) {
						customItemDistrib[itemMode].push(newDistribution);
						localStorage.setItem("itemsets", JSON.stringify(customItemDistrib));
						localStorage.setItem("itemset."+itemMode, modeItemDistributions.length);
						oScr.innerHTML = "";
						oContainers[0].removeChild(oScr);
						selectPlayerScreen(IdJ,newP,nbSels,{openOptions:true});
					});
				}
				else {
					this.currentValue = this.value;
					selectedItemDistrib = modeItemDistributions[this.value];
					oItemCustomActions.style.display = (this.value >= itemDistributions[itemMode].length) ? "inline-block" : "none";
				}
			}
			tDiv.appendChild(oItemSelect);

			var oItemCustomActions = document.createElement("div");
			oItemCustomActions.style.display = "none";
			oItemCustomActions.style.marginLeft = (iScreenScale*1) +"px";

			var oItemCustomEdit = document.createElement("input");
			oItemCustomEdit.type = "button";
			oItemCustomEdit.style.backgroundColor = "rgb(51, 160, 51)";
			oItemCustomEdit.style.color = "white";
			oItemCustomEdit.style.fontSize = Math.round(iScreenScale*2.2) +"px";
			oItemCustomEdit.value = "\u270E";
			oItemCustomEdit.onclick = function() {
				selectItemScreen(oScr, function(newDistribution) {
					customItemDistrib[itemMode][oItemSelect.value-itemDistributions[itemMode].length] = newDistribution;
					localStorage.setItem("itemsets", JSON.stringify(customItemDistrib));
					localStorage.setItem("itemset."+itemMode, +oItemSelect.value);
					oScr.innerHTML = "";
					oContainers[0].removeChild(oScr);
					selectPlayerScreen(IdJ,newP,nbSels,{openOptions:true});
				}, modeItemDistributions[oItemSelect.value]);
			};
			oItemCustomActions.appendChild(oItemCustomEdit);

			var oItemCustomDel = document.createElement("input");
			oItemCustomDel.type = "button";
			oItemCustomDel.style.marginLeft = Math.round(iScreenScale*0.5) +"px";
			oItemCustomDel.style.backgroundColor = "rgb(204, 51, 51)";
			oItemCustomDel.style.color = "white";
			oItemCustomDel.value = "\xD7";
			oItemCustomDel.style.fontSize = Math.round(iScreenScale*2.2) +"px";
			oItemCustomDel.onclick = function() {
				var itemSetName = modeItemDistributions[oItemSelect.value].name;
				if (confirm(toLanguage('Delete item set "'+ itemSetName +'"?', 'Supprimer le set "'+ itemSetName +'" ?'))) {
					customItemDistrib[itemMode].splice(oItemSelect.value-itemDistributions[itemMode].length, 1);
					localStorage.setItem("itemsets", JSON.stringify(customItemDistrib));
					localStorage.setItem("itemset."+itemMode, 0);
					oScr.innerHTML = "";
					oContainers[0].removeChild(oScr);
					selectPlayerScreen(IdJ,newP,nbSels,{openOptions:true});
				}
			}
			oItemCustomActions.appendChild(oItemCustomDel);

			tDiv.appendChild(oItemCustomActions);

			var selectedItemSetId = localStorage.getItem("itemset."+itemMode);
			if (selectedItemSetId) {
				oItemSelect.selectedIndex = selectedItemSetId;
				oItemSelect.onchange();
			}

			cDiv.appendChild(tDiv);
			oTd.appendChild(cDiv);
			oTr.appendChild(oTd);
			oTable.appendChild(oTr);

			var oTable = document.createElement("table");
			oTable.style.marginLeft = "auto";
			oTable.style.marginRight = "auto";
			oScroll.appendChild(oTable);

			if (course != "BB") {
				var oTr = document.createElement("tr");
				var oTd = document.createElement("td");
				oTd.setAttribute("colspan", 2);

				var cDiv = document.createElement("div");
				cDiv.style.display = "flex";
				cDiv.style.flexDirection = "row";
				cDiv.style.alignItems = "center";
				var tDiv = document.createElement("div");
				tDiv.style.paddingLeft = (iScreenScale*3) +"px";
				tDiv.style.paddingRight = (iScreenScale*3) +"px";
				var oLabel = document.createElement("label");
				oLabel.style.cursor = "pointer";
				oLabel.setAttribute("for", "option-ptDistrib");

				var oH1 = document.createElement("h1");
				oH1.style.fontSize = Math.round(2.5*iScreenScale) +"px";
				oH1.innerHTML = toLanguage("Point distribution:", "Distribution des points :");
				oH1.style.marginTop = Math.round(0.75*iScreenScale) +"px";
				oH1.style.marginBottom = "0px";
				oLabel.appendChild(oH1);
				tDiv.appendChild(oLabel);
				cDiv.appendChild(tDiv);

				var tDiv = document.createElement("div");
				tDiv.style.display = "inline-block";

				oPointSelect = document.createElement("select");
				oPointSelect.id = "option-ptDistrib";
				oPointSelect.name = "option-ptDistrib";
				oPointSelect.style.backgroundColor = "black";
				oPointSelect.style.width = (iScreenScale*24) +"px";
				oPointSelect.style.fontSize = Math.round(iScreenScale*2.2) +"px";
				oPointSelect.style.marginTop = iScreenScale +"px";
				for (var i=0;i<modePtDistributions.length;i++) {
					var oPtOption = document.createElement("option");
					oPtOption.value = i;
					oPtOption.innerHTML = modePtDistributions[i].name;
					oPointSelect.appendChild(oPtOption);
				}
				var oPtOption = document.createElement("option");
				oPtOption.value = -1;
				oPtOption.innerHTML = toLanguage("Custom...", "Personnalisé...");
				oPointSelect.appendChild(oPtOption);
				oPointSelect.currentValue = oPointSelect.value;
				oPointSelect.onchange = function() {
					if (this.value == -1) {
						this.value = this.currentValue;
						selectedPtDistrib = modePtDistributions[this.currentValue];
						selectPtScreen(oScr, function(newDistribution) {
							customPtDistrib.push(newDistribution);
							localStorage.setItem("ptsets", JSON.stringify(customPtDistrib));
							localStorage.setItem("ptset", modePtDistributions.length);
							oScr.innerHTML = "";
							oContainers[0].removeChild(oScr);
							selectedPlayers = newDistribution.value.length;
							selectPlayerScreen(IdJ,newP,nbSels,{openOptions:true});
						}, {
							value: getDefaultPointDistribution(fInfos.nbPlayers)
						});
					}
					else {
						this.currentValue = this.value;
						selectedPtDistrib = modePtDistributions[this.value];
						oPtCustomActions.style.display = (this.value >= ptDistributions.length) ? "inline-block" : "none";
					}
				}
				tDiv.appendChild(oPointSelect);

				var oPtCustomActions = document.createElement("div");
				oPtCustomActions.style.display = "none";
				oPtCustomActions.style.marginLeft = (iScreenScale*1) +"px";

				var oPtCustomEdit = document.createElement("input");
				oPtCustomEdit.type = "button";
				oPtCustomEdit.style.backgroundColor = "rgb(51, 160, 51)";
				oPtCustomEdit.style.color = "white";
				oPtCustomEdit.style.fontSize = Math.round(iScreenScale*2.2) +"px";
				oPtCustomEdit.value = "\u270E";
				oPtCustomEdit.onclick = function() {
					selectPtScreen(oScr, function(newDistribution) {
						customPtDistrib[oPointSelect.value-ptDistributions.length] = newDistribution;
						localStorage.setItem("ptsets", JSON.stringify(customPtDistrib));
						localStorage.setItem("ptset", +oPointSelect.value);
						oScr.innerHTML = "";
						oContainers[0].removeChild(oScr);
						selectPlayerScreen(IdJ,newP,nbSels,{openOptions:true});
					}, modePtDistributions[oPointSelect.value]);
				};
				oPtCustomActions.appendChild(oPtCustomEdit);

				var oPtCustomDel = document.createElement("input");
				oPtCustomDel.type = "button";
				oPtCustomDel.style.marginLeft = Math.round(iScreenScale*0.5) +"px";
				oPtCustomDel.style.backgroundColor = "rgb(204, 51, 51)";
				oPtCustomDel.style.color = "white";
				oPtCustomDel.value = "\xD7";
				oPtCustomDel.style.fontSize = Math.round(iScreenScale*2.2) +"px";
				oPtCustomDel.onclick = function() {
					var ptSetName = modePtDistributions[oPointSelect.value].name;
					if (confirm(toLanguage('Delete point set "'+ ptSetName +'"?', 'Supprimer le set "'+ ptSetName +'" ?'))) {
						customPtDistrib.splice(oPointSelect.value-ptDistributions.length, 1);
						localStorage.setItem("ptsets", JSON.stringify(customPtDistrib));
						localStorage.setItem("ptset", 0);
						oScr.innerHTML = "";
						oContainers[0].removeChild(oScr);
						selectPlayerScreen(IdJ,newP,nbSels,{openOptions:true});
					}
				}
				oPtCustomActions.appendChild(oPtCustomDel);

				tDiv.appendChild(oPtCustomActions);

				var selectedPtSetId = localStorage.getItem("ptset");
				if (selectedPtSetId) {
					oPointSelect.selectedIndex = selectedPtSetId;
					oPointSelect.onchange();
				}

				cDiv.appendChild(tDiv);
				oTd.appendChild(cDiv);
				oTr.appendChild(oTd);
				oTable.appendChild(oTr);
			}

			if ((course == "VS") && !isOnline && knockoutAvailable) {
				var oTr = document.createElement("tr");
				var oTd = document.createElement("td");
				oTd.setAttribute("colspan", 2);

				var cDiv = document.createElement("div");
				cDiv.style.display = "flex";
				cDiv.style.flexDirection = "row";
				cDiv.style.alignItems = "center";
				var tDiv = document.createElement("div");
				tDiv.style.paddingLeft = (iScreenScale*3) +"px";
				tDiv.style.paddingRight = Math.round(iScreenScale*1.5) +"px";
				var oLabel = document.createElement("label");
				oLabel.style.cursor = "pointer";
				oLabel.setAttribute("for", "option-raceMode");

				var oH1 = document.createElement("h1");
				oH1.style.fontSize = Math.round(2.5*iScreenScale) +"px";
				oH1.innerHTML = toLanguage("Race mode:", "Mode de course :");
				oH1.style.marginTop = Math.round(0.75*iScreenScale) +"px";
				oH1.style.marginBottom = "0px";
				oLabel.appendChild(oH1);
				tDiv.appendChild(oLabel);
				tDiv.style.display = "flex";
				tDiv.style.alignItems = "center";
				var knockoutHelp = toLanguage(
					"Knockout Tour: mode based on Mario Kart World - at the end of each lap, the racers at the back are eliminated. Stay ahead to reach the final lap and fight for first place!",
					"Survie : mode inspiré de Mario Kart World - à la fin de chaque tour, les derniers joueurs sont éliminés. Restez devant pour atteindre le dernier tour et viser la 1re place !"
				);
				var oRaceModeHelp = document.createElement("a");
				oRaceModeHelp.href = "#null";
				oRaceModeHelp.innerHTML = "?";
				oRaceModeHelp.title = knockoutHelp;
				oRaceModeHelp.style.display = "inline-block";
				oRaceModeHelp.style.width = oRaceModeHelp.style.height = oRaceModeHelp.style.lineHeight = Math.round(iScreenScale*2.4) +"px";
				oRaceModeHelp.style.marginLeft = iScreenScale +"px";
				oRaceModeHelp.style.marginTop = Math.round(0.75*iScreenScale) +"px";
				oRaceModeHelp.style.borderRadius = "50%";
				oRaceModeHelp.style.border = "solid 1px white";
				oRaceModeHelp.style.color = "white";
				oRaceModeHelp.style.textAlign = "center";
				oRaceModeHelp.style.textDecoration = "none";
				oRaceModeHelp.style.fontSize = Math.round(iScreenScale*1.8) +"px";
				oRaceModeHelp.style.fontWeight = "bold";
				oRaceModeHelp.onclick = function() {
					alert(knockoutHelp);
					return false;
				};
				tDiv.appendChild(oRaceModeHelp);
				cDiv.appendChild(tDiv);

				var tDiv = document.createElement("div");
				tDiv.style.display = "flex";
				tDiv.style.alignItems = "center";
				oRaceModeSelect = document.createElement("select");
				oRaceModeSelect.id = "option-raceMode";
				oRaceModeSelect.name = "option-raceMode";
				oRaceModeSelect.style.backgroundColor = "black";
				oRaceModeSelect.style.width = (iScreenScale*14) +"px";
				oRaceModeSelect.style.fontSize = Math.round(iScreenScale*2.2) +"px";
				oRaceModeSelect.style.marginTop = iScreenScale +"px";
				var raceModes = [
					["normal", toLanguage("Normal", "Normal")],
					["knockout", toLanguage("Knockout Tour", "Survie"), knockoutHelp]
				];
				for (var i=0;i<raceModes.length;i++) {
					var oRaceModeOption = document.createElement("option");
					oRaceModeOption.value = raceModes[i][0];
					oRaceModeOption.innerHTML = raceModes[i][1];
					if (raceModes[i][2])
						oRaceModeOption.title = raceModes[i][2];
					oRaceModeSelect.appendChild(oRaceModeOption);
				}
				oRaceModeSelect.value = selectedKnockout ? "knockout" : "normal";
				tDiv.appendChild(oRaceModeSelect);

				var oKnockoutOptionsLink = document.createElement("a");
				oKnockoutOptionsLink.href = "#null";
				oKnockoutOptionsLink.style.color = "white";
				oKnockoutOptionsLink.style.fontSize = Math.round(iScreenScale*2.2) +"px";
				oKnockoutOptionsLink.style.marginLeft = Math.round(iScreenScale*1.5) +"px";
				oKnockoutOptionsLink.style.marginTop = iScreenScale +"px";
				oKnockoutOptionsLink.innerHTML = toLanguage("Options...", "Options...");
				oKnockoutOptionsLink.onclick = function() {
					if (oKnockoutPlayersSelect)
						setCustomValue(oKnockoutPlayersSelect, fInfos.nbPlayers);
					oKnockoutOptionsScreen.style.display = "block";
					return false;
				};
				tDiv.appendChild(oKnockoutOptionsLink);

				oRaceModeSelect.onchange = function() {
					oKnockoutOptionsLink.style.visibility = (this.value === "knockout") ? "visible" : "hidden";
					updateMoreOptionsLabel();
				};
				oRaceModeSelect.onchange();

				cDiv.appendChild(tDiv);
				oTd.appendChild(cDiv);
				oTr.appendChild(oTd);
				oTable.appendChild(oTr);

				var oKnockoutOptionsScreen = document.createElement("div");
				oKnockoutOptionsScreen.style.position = "absolute";
				oKnockoutOptionsScreen.style.width = "100%";
				oKnockoutOptionsScreen.style.height = "100%";
				oKnockoutOptionsScreen.style.left = "0px";
				oKnockoutOptionsScreen.style.top = "0px";
				oKnockoutOptionsScreen.style.backgroundColor = "#000";
				oKnockoutOptionsScreen.style.display = "none";
				oKnockoutOptionsScreen.style.zIndex = 4;
				oKnockoutOptionsScreen.appendChild(toTitle(toLanguage("Knockout Tour", "Survie"), 2));

				var oKnockoutTable = document.createElement("table");
				oKnockoutTable.style.position = "absolute";
				oKnockoutTable.style.left = "0px";
				oKnockoutTable.style.right = "0px";
				oKnockoutTable.style.top = (12*iScreenScale) +"px";
				oKnockoutTable.style.marginLeft = "auto";
				oKnockoutTable.style.marginRight = "auto";
				oKnockoutTable.style.borderSpacing = Math.round(iScreenScale*1.5) +"px "+ iScreenScale +"px";
				function addKnockoutOptionRow(id, label, options, value, onchange) {
					var oTr = document.createElement("tr");
					var oTd = document.createElement("td");
					var oLabel = document.createElement("label");
					oLabel.style.cursor = "pointer";
					oLabel.setAttribute("for", id);
					var oH1 = document.createElement("h1");
					oH1.style.fontSize = Math.round(2.5*iScreenScale) +"px";
					oH1.style.margin = "0px";
					oH1.innerHTML = label;
					oLabel.appendChild(oH1);
					oTd.appendChild(oLabel);
					oTr.appendChild(oTd);
					var oTd = document.createElement("td");
					var oSelect = document.createElement("select");
					oSelect.id = id;
					oSelect.style.backgroundColor = "black";
					oSelect.style.width = (iScreenScale*22) +"px";
					oSelect.style.fontSize = Math.round(iScreenScale*2.2) +"px";
					for (var i=0;i<options.length;i++) {
						var oOption = document.createElement("option");
						oOption.value = options[i][0];
						oOption.innerHTML = options[i][1];
						oSelect.appendChild(oOption);
					}
					oSelect.value = value;
					if (oSelect.selectedIndex == -1)
						oSelect.selectedIndex = 0;
					oSelect.onchange = onchange;
					oTd.appendChild(oSelect);
					oTr.appendChild(oTd);
					oKnockoutTable.appendChild(oTr);
					return oSelect;
				}
				function addKnockoutSettingRow(id, label, options, key) {
					addKnockoutOptionRow(id, label, options, knockoutOptions[key], function() {
						knockoutOptions[key] = +this.value;
					});
				}
				var oKnockoutPlayersSelect;
				if (oNbPlayersSelect && (oParticipantsDiv.style.display != "none")) {
					var playerOptions = [];
					var playerCounts = [4,6,8,12,16,20,24];
					for (var i=0;i<playerCounts.length;i++)
						playerOptions.push([playerCounts[i], playerCounts[i]]);
					playerOptions.push([-1, toLanguage("More...", "Plus...")]);
					oKnockoutPlayersSelect = addKnockoutOptionRow("option-knockoutPlayers", toLanguage("Number of participants:", "Nombre de participants :"), playerOptions, null, function() {
						handleNbPlayersChange(this, 3);
						setCustomValue(oNbPlayersSelect, fInfos.nbPlayers);
					});
					setCustomValue(oKnockoutPlayersSelect, fInfos.nbPlayers);
				}
				var lapOptions = [[0, toLanguage("Auto (track default)", "Auto (selon le circuit)")]];
				for (var i=2;i<=9;i++)
					lapOptions.push([i, i+" "+toLanguage("laps", "tours")]);
				addKnockoutSettingRow("option-knockoutLaps", toLanguage("Number of laps:", "Nombre de tours :"), lapOptions, "laps");
				var intervalOptions = [[1, toLanguage("Every lap", "À chaque tour")]];
				for (var i=2;i<=4;i++)
					intervalOptions.push([i, toLanguage("Every "+ i +" laps", "Tous les "+ i +" tours")]);
				addKnockoutSettingRow("option-knockoutInterval", toLanguage("Elimination rate:", "Période d'élimination :"), intervalOptions, "interval");
				var elimOptions = [[0, toLanguage("Auto", "Auto")]];
				for (var i=1;i<=6;i++)
					elimOptions.push([i, i]);
				addKnockoutSettingRow("option-knockoutElims", toLanguage("Players eliminated:", "Nb joueurs éliminés :"), elimOptions, "elims");
				oKnockoutOptionsScreen.appendChild(oKnockoutTable);

				var oKnockoutBack = document.createElement("input");
				oKnockoutBack.type = "button";
				oKnockoutBack.value = toLanguage("Back", "Retour");
				oKnockoutBack.style.fontSize = (2*iScreenScale)+"px";
				oKnockoutBack.style.position = "absolute";
				oKnockoutBack.style.left = (4*iScreenScale)+"px";
				oKnockoutBack.style.top = (32*iScreenScale)+"px";
				oKnockoutBack.onclick = function() {
					oKnockoutOptionsScreen.style.display = "none";
				};
				oKnockoutOptionsScreen.appendChild(oKnockoutBack);
				oMoreOptionsScreen.appendChild(oKnockoutOptionsScreen);
			}

			var oTr = document.createElement("tr");
			var oTd = document.createElement("td");
			oTd.style.textAlign = "center";
			oTd.style.width = (iScreenScale*6) +"px";
			oTd.style.paddingLeft = (iScreenScale*2) +"px";
			var oDoubleItemCheckbox = document.createElement("input");
			oDoubleItemCheckbox.style.transform = oDoubleItemCheckbox.style.WebkitTransform = oDoubleItemCheckbox.style.MozTransform = "scale("+ Math.round(iScreenScale/4) +")";
			oDoubleItemCheckbox.id = "option-doubleItems";
			oDoubleItemCheckbox.name = "option-doubleItems";
			oDoubleItemCheckbox.type = "checkbox";
			oDoubleItemCheckbox.checked = !selectedDoubleItems;
			oTd.appendChild(oDoubleItemCheckbox);
			oTr.appendChild(oTd);

			var oTd = document.createElement("td");
			var oLabel = document.createElement("label");
			oLabel.style.cursor = "pointer";
			oLabel.setAttribute("for", "option-doubleItems");
			var oH1 = document.createElement("h1");
			oH1.style.fontSize = Math.round(2.5*iScreenScale) +"px";
			oH1.style.margin = Math.round(0.5*iScreenScale) +"px auto";
			oH1.innerHTML = toLanguage("Disable double items", "Désactiver les double objets");
			oLabel.appendChild(oH1);
			oTd.appendChild(oLabel);
			oTd.style.padding = Math.round(iScreenScale*0.75) +"px 0";
			oTr.appendChild(oTd);
			oTable.appendChild(oTr);

			oMoreOptionsScreen.appendChild(oScroll);

			var oPInput = document.createElement("input");
			oPInput.type = "button";
			oPInput.value = toLanguage("Back", "Retour");
			oPInput.style.fontSize = (2*iScreenScale)+"px";
			oPInput.style.position = "absolute";
			oPInput.style.left = (4*iScreenScale)+"px";
			oPInput.style.top = (32*iScreenScale)+"px";
			oPInput.onclick = function() {
				oMoreOptionsScreen.style.display = "none";
			}
			oMoreOptionsScreen.appendChild(oPInput);
		}
		else {
			var ccConstraint = getCcConstraint(clSelected);
			if (ccConstraint) {
				oClassSelect = document.createElement("input");
				oClassSelect.type = "hidden";
				oClassSelect.value = ccConstraint;
			}
		}

		oScr.appendChild(oForm);

		if (isCustomSel)
			oForm.style.display = "none";
	}
	else if (course == "CM") {
		if (!clSelected) {
			var oDiv = document.createElement("div");
			oDiv.style.position = "absolute";
			oDiv.style.left = (10*iScreenScale-10)+"px";
			oDiv.style.top = (32*iScreenScale)+"px";
			oDiv.style.width = (60*iScreenScale)+"px";
			oDiv.style.fontSize = (iScreenScale*3) +"px";
			oDiv.style.textAlign = "center";
			var oLabel = document.createElement("label");
			oLabel.innerHTML = toLanguage("Class: ", "Cylindrée : ");
			oClassSelect = document.createElement("select");
			oClassSelect.name = "cc";
			oClassSelect.style.width = (iScreenScale*12) +"px";
			oClassSelect.style.fontSize = (iScreenScale*3) +"px";
			var oClasses = [150,200];
			for (var i=0;i<oClasses.length;i++) {
				var oClass = oClasses[i];
				var oClassOption = document.createElement("option");
				oClassOption.value = oClass;
				oClassOption.innerHTML = oClass+"cc";
				if (selectedCc == oClass)
					oClassOption.setAttribute("selected", true);
				oClassSelect.appendChild(oClassOption);
			}
			oLabel.appendChild(oClassSelect);
			oDiv.appendChild(oLabel);
			oScr.appendChild(oDiv);
		}
		else {
			var ccConstraint = getCcConstraint(clSelected);
			if (ccConstraint == 150 || ccConstraint == 200) {
				oClassSelect = document.createElement("input");
				oClassSelect.type = "hidden";
				oClassSelect.value = ccConstraint;
			}
		}

		if (isSingle) {
			var oClassement = document.createElement("input");
			oClassement.type = "button";
			oClassement.value = toLanguage("Rankings", "Classement");
			oClassement.style.position = "absolute";
			oClassement.style.left = (57*iScreenScale)+"px";
			oClassement.style.top = Math.round(32.25*iScreenScale)+"px";
			oClassement.style.fontSize = Math.round(2.5*iScreenScale)+"px";
			oClassement.style.position = "absolute";
			oClassement.style.width = (18*iScreenScale)+"px";
			oClassement.onclick = function() {
				fSelectedClass = getRelSpeedFromCc(+oClassSelect.value);
				openRankings();
			};
			oScr.appendChild(oClassement);
		}
	}

	if (isCustomSel) {
		var oStepCtn = document.createElement("div");
		oStepCtn.style.position = "absolute";
		oStepCtn.style.left = "0px";
		oStepCtn.style.width = (iWidth*iScreenScale) +"px";
		oStepCtn.style.textAlign = "center";
		oStepCtn.style.top = ((baseY+22)*iScreenScale) +"px";
		var oStepBack = document.createElement("input");
		oStepBack.type = "button";
		oStepBack.style.fontSize = (3*iScreenScale) + "px";
		var progress = IdJ, lastProgress = nbSels;
		if (isOnline) {
			progress -= 2;
			lastProgress -= 2;
		}
		if (progress) {
			oStepBack.value = "\u25C4";
			oStepBack.style.marginRight = (3*iScreenScale) + "px";
		}
		else {
			oStepBack.style.width = "0px";
			oStepBack.value = "\xA0";
			oStepBack.style.visibility = "hidden";
		}
		oStepBack.onclick = function() {
			clearTimeout(rotateHandler);
			oScr.innerHTML = "";
			oContainers[0].removeChild(oScr);
			strPlayer.pop();
			selectPlayerScreen(IdJ-1,false,nbSels);
		};
		oStepCtn.appendChild(oStepBack);
		var oStepValue = document.createElement("span");
		oStepValue.style.fontSize = (3*iScreenScale) + "px";
		oStepValue.innerHTML = toLanguage("Character", "Perso") +" "+ (progress+1) +"/"+ lastProgress;
		oStepCtn.appendChild(oStepValue);
		oStepBack.style.color = oStepValue.style.color = "#F90";
		oScr.appendChild(oStepCtn);
	}

	if (nBasePersos > maxCharsPerPage) {
		var lastPageButton = document.createElement("input");
		lastPageButton.type = "button";
        lastPageButton.value = "\u25C4";
		lastPageButton.style.position = "absolute";
		lastPageButton.style.padding = 0;
		lastPageButton.style.left = Math.round((minPersoX - 4) * iScreenScale) +"px";
		lastPageButton.style.top = Math.round(midPersoY * iScreenScale - 8) +"px";
		lastPageButton.style.width = Math.round(iScreenScale * 3) + "px";
		lastPageButton.style.height = Math.round(5 * jScreenScale) + 8 + "px";
        lastPageButton.style.fontSize = Math.round(2.5*iScreenScale - 4)+"px";
        lastPageButton.style.textAlign = "center";
		oScr.appendChild(lastPageButton);

		lastPageButton.onclick = function() {
			curPage = (curPage-1) % pages;
            if (curPage < 0)
                curPage += pages;
			showCharacters(curPage);
		};

		var nextPageButton = document.createElement("input");
		nextPageButton.type = "button";
        nextPageButton.value = "\u25BA";
		nextPageButton.style.position = "absolute";
		nextPageButton.style.padding = 0;
		nextPageButton.style.left = Math.round((maxPersoX + 6) * iScreenScale) + 8 +"px";
		nextPageButton.style.top = Math.round(midPersoY * iScreenScale - 8) +"px";
		nextPageButton.style.width = Math.round(iScreenScale * 3) + "px";
		nextPageButton.style.height = Math.round(5 * jScreenScale) + 8 + "px";
        nextPageButton.style.fontSize = Math.round(2.5*iScreenScale - 4)+"px";
        nextPageButton.style.textAlign = "center";
		oScr.appendChild(nextPageButton);

		nextPageButton.onclick = function() {
			curPage = (curPage+1) % pages;
			showCharacters(curPage);
		};
	}
	var oPInput = document.createElement("input");
	oPInput.type = "button";
	oPInput.value = toLanguage("Back", "Retour");
	oPInput.style.fontSize = (2*iScreenScale)+"px";
	oPInput.style.position = "absolute";
	oPInput.style.left = (2*iScreenScale)+"px";
	oPInput.style.top = (35*iScreenScale)+"px";
	if (isOnline)
		oPInput.style.top = (34*iScreenScale)+"px";
	function goBack() {
		oScr.innerHTML = "";
		oContainers[0].removeChild(oScr);
		document.body.removeChild(cTable);
		if (isCustomSel) {
			if (isOnline) {
				strPlayer.length = 0;
				var bChars = document.querySelector("[data-cpu-chars]");
				bChars.loadCpuChars(null);
			}
			else
				selectPlayerScreen(0);
		}
		else {
			displayCommands();
			if (isOnline)
				quitter();
			else if (course == "VS" || course == "BB") {
				for (var i=1;i<oContainers.length;i++)
					oContainers.splice(i,1);
				selectNbJoueurs(true);
			}
			else
				selectTypeScreen();
		}
	}
	oPInput.onclick = goBack;
	if (isCustomSel)
		oPInput.style.color = "#F90";
	oScr.appendChild(oPInput);

	if (clSelected && clSelected.autoset) {
		if (clSelected.autoset.selectedOpponents) {
			selectedOpponents = clSelected.autoset.selectedOpponents;
			if (oParticipantsDiv)
				oParticipantsDiv.style.display = "none";
		}
		if (clSelected.autoset.selectedTeams === 0) {
			if (oTeamsDiv)
				oTeamsDiv.style.display = "none";
		}
		if (clSelected.autoset.selectedPerso) {
			if (force) {
				goBack();
				return;
			}
			var customCharCb;
			var persoKey = clSelected.autoset.selectedPerso;
			if (isCustomPerso(persoKey, {
				forceReload: true,
				callback: function() { customCharCb() }
			})) {
				customCharCb = function() {
					pUnlockMap[persoKey] = 1;
					var oDiv = createPersoSelector(persoKey);
					oDiv.dataset.autoset = 1;
					oDiv.onclick();
				}
				oScr.style.visibility = "hidden";
				return;
			}
			var persoSelector = document.getElementById("perso-selector-"+persoKey);
			if (persoSelector && persoSelector.onclick) {
				persoSelector.onclick();
				return;
			}
		}
	}

	if (rankedPerso && !force && !isCustomSel) {
		var rankedPersoKey = rankedPerso;
		rankedPerso = null;
		var rankedCharCb;
		if (isCustomPerso(rankedPersoKey, {
			forceReload: true,
			own: true,
			callback: function() { rankedCharCb() }
		})) {
			rankedCharCb = function() {
				pUnlockMap[rankedPersoKey] = 1;
				var oDiv = createPersoSelector(rankedPersoKey);
				oDiv.dataset.autoset = 1;
				oDiv.onclick();
			}
			oScr.style.visibility = "hidden";
			return;
		}
		var rankedSelector = document.getElementById("perso-selector-"+rankedPersoKey);
		if (rankedSelector && rankedSelector.onclick) {
			rankedSelector.onclick();
			return;
		}
	}

	function addMyPersos(newPersos) {
		var lastCp = cp;
		cp = {};
		for (var joueurs in baseCp)
			cp[joueurs] = baseCp[joueurs];
		customPersos = baseCustomPersos();
		for (var i=0;i<newPersos.length;i++) {
			var newPerso = newPersos[i];
			var persoKey = newPerso["sprites"];
			if (!cp[persoKey])
				cp[persoKey] = [];
			cp[persoKey][0] = newPerso["acceleration"];
			cp[persoKey][1] = newPerso["speed"];
			cp[persoKey][2] = newPerso["handling"];
			cp[persoKey][3] = newPerso["mass"];
			customPersos[persoKey] = newPerso;
		}
		aPlayers = [];
		for (joueurs in cp)
			aPlayers.push(joueurs);
		for (var joueurs in lastCp) {
			if (!cp[joueurs])
				cp[joueurs] = lastCp[joueurs];
		}
		for (var i=0;i<newPersos.length;i++) {
			var persoKey = newPersos[i].sprites;
			pUnlockMap[persoKey] = 1;
			var oDiv = createPersoSelector(persoKey);
			if (newP && !i && oDiv.onclick) {
				oDiv.onclick();
				return;
			}
			oDiv.style.left = myPersosOffset*iScreenScale +"px";
			oDiv.style.top = ((baseY+i*7)*iScreenScale - 8)+"px";
			oScr.insertBefore(oDiv,pDiv);
		}
		oScr.style.visibility = "visible";
	}

	if (newP)
		myPersosCache = undefined;
	if (customCharsEnabled) {
		if (myPersosCache)
			addMyPersos(myPersosCache);
		else {
			xhr("myPersos.php", null, function(res) {
				var newPersos = [];
				try {
					newPersos = eval(res);
				}
				catch (e) {
				}
				if (!newPersos.length) {
					oScr.style.visibility = "visible";
					return true;
				}
				addMyPersos(newPersos);
				myPersosCache = newPersos;
				return true;
			});
		}
	}

	selectPerso = function(persoId) {
		clearTimeout(rotateHandler);
		oScr.innerHTML = "";
		oContainers[0].removeChild(oScr);
		xhr("selectPerso.php", "id="+persoId, function(res) {
			selectPlayerScreen(IdJ,true,nbSels);
			return true;
		});
	};

	updateMenuMusic(isOnline ? 0:1);
}
function handleCcSelectChange(oSelect,oScr, onSubmit) {
	if (oSelect.value == -1) {
		var oForm = showGamePopup({
			container: oScr,
			elements: [
				'<label>'+toLanguage("Class", "Cylindrée&nbsp;")+': <input type="number" style="font-size: '+ Math.round(iScreenScale*2.5) +'px" name="cc" value="'+ parseInt(oSelect.currentValue) +'" style="width: 3em" required min="1" max="999" /></label>',
				'<label><input type="checkbox" style="transform: scale('+ Math.round(iScreenScale/4) +')" name="mirror" '+ (oSelect.currentValue.endsWith("m") ? ' checked="checked"':'') +' />&nbsp;'+ toLanguage("Mirror", "Miroir") +'</label>',
			],
			submitVal: toLanguage("Confirm", "Valider"),
			submit: function(e) {
				var customNb = +e.target.elements["cc"].value;
				var customMirror = +e.target.elements["mirror"].checked;
				onSubmit(oSelect, customNb,customMirror);
				oSelect.currentValue = oSelect.value;
			},
			close: function() {
				oSelect.value = oSelect.currentValue;
			}
		});
		oForm.querySelector('input[name="cc"]').select();
	}
	else
		oSelect.currentValue = oSelect.value;
}
const secretCodes = {
	"darkshell": ["carapacenoire", ["the dark shell", "la carapace noire"], false]
};
function selectItemScreen(oScr, callback, options) {
	options = options || {};
	var oScr2 = document.createElement("div");
	oScr2.style.position = "absolute";
	oScr2.style.width = "100%";
	oScr2.style.height = "100%";
	oScr2.style.left = "0px";
	oScr2.style.top = "0px";
	oScr2.style.zIndex = 4;
	oScr2.style.backgroundColor = "#000";

	var oTableItems = document.createElement("table");
	oTableItems.style.color = "white";
	oTableItems.style.textAlign = "center";
	oTableItems.style.position = "absolute";
	oTableItems.style.left = (iScreenScale*5) +"px";
	oTableItems.setAttribute("cellpadding", 0);
	oTableItems.setAttribute("cellspacing", 0);
	
	var itemMode = getItemMode();
	var oItemDistributions = itemDistributions[itemMode].concat(customItemDistrib[itemMode]);
	if (selectedItemDistrib.value && oItemDistributions.indexOf(selectedItemDistrib) == -1)
		oItemDistributions.push(selectedItemDistrib);
	
	const distribOrder = ["fauxobjet", "banane", "bananeX3", "carapace", "carapacerouge", "champi", "poison", "carapaceX3", "bloops", "bobomb", "boomerang", "carapacerougeX3", "pow", "carapacebleue", "champiX3", "megachampi", "etoile", "champior", "billball", "eclair"];
	const possibleItems = distribOrder.slice();
	const battleForbidden = ["billball", "eclair"];

	// remove battle forbidden items
	if (itemMode == "BB") {
		battleForbidden.forEach(function(item) {
			const idx = possibleItems.indexOf(item);
			if (idx !== -1)
				possibleItems.splice(idx, 1);
		});
	}

	// add typed secret items
	for (const code in secretCodes) {
		const data = secretCodes[code];

		const name = data[0];
		const typed = data[2];

		if (typed && !(possibleItems.includes(name)))
			possibleItems.push(name);
	}

	// add secret items that are already in any distrib
	oItemDistributions.forEach(function(distrib) {
		distrib.value.forEach(function(spot) {
			for (const item in spot) {
				if (!possibleItems.includes(item)) {
					for (const code in secretCodes) {
						const data = secretCodes[code];
						const name = data[0];
						possibleItems.push(item);
						if (name === item)
							secretCodes[code][2] = true;
					}
				}
			}
		});
	});

	var itemDistribution0 = oItemDistributions[0].value;
	var currentDistribution = selectedItemDistrib;
	if (currentDistribution.value)
		currentDistribution = currentDistribution.value;
	if (!currentDistribution.length)
		currentDistribution = itemDistribution0;
	var oTr = document.createElement("tr");
	oTr.appendChild(document.createElement("td"));
	for (var i=0;i<possibleItems.length;i++) {
		var oTd = document.createElement("td");
		var oImg = document.createElement("img");
		oImg.src = "images/items/"+possibleItems[i]+".png";
		oImg.alt = possibleItems[i];
		oImg.style.width = (iScreenScale*2) +"px";
		oTd.appendChild(oImg);
		oTr.appendChild(oTd);
	}
	oTr.appendChild(document.createElement("td"));
	oTableItems.appendChild(oTr);
	var oItemDistribTrs = oTableItems.getElementsByClassName("item-distrib");
	function createDistribRow(i) {
		var oTr = document.createElement("tr");
		oTr.className = "item-distrib";
		var oTd = document.createElement("td");
		oTd.style.paddingRight = (iScreenScale) +"px";
		oTd.style.fontSize = (iScreenScale*2) +"px";
		oTd.innerHTML = "#"+(i+1);
		oTr.appendChild(oTd);
		var jDistribution = currentDistribution[i];
		if (!jDistribution) jDistribution = itemDistribution0[i];
		for (var j=0;j<possibleItems.length;j++) {
			var itemName = possibleItems[j];
			var oTd = document.createElement("td");
			oTd.style.padding = "0px";
			var oInput = document.createElement("input");
			oInput.type = "number";
			oInput.value = jDistribution[itemName] || "";

			// reduce row width if too many items in distribution
			let mult = 3.4;
			if (possibleItems.length > 19)
				mult = 3.4 - (possibleItems.length - 19) * 0.14;
			oInput.style.width = Math.round(iScreenScale*mult) +"px";

			oInput.className = "noarrow";
			oInput.style.backgroundColor = "black";
			oInput.style.color = "white";
			oInput.style.textAlign = "center";
			oInput.style.border = "solid 1px white";
			oInput.style.fontSize = Math.round(iScreenScale*1.8) +"px";
			oInput.style.maxHeight = Math.round(iScreenScale*2.5+1) +"px";
			oInput.setAttribute("min", 0);
			oInput.setAttribute("max", 99);
			oInput.setAttribute("step", 1);
			oInput.setAttribute("form", "iten-distribution-form");
			oInput.disabled = options.readOnly;
			oTd.style.padding = "0px";
			oTd.appendChild(oInput);
			oTr.appendChild(oTd);
		}
		var oTd = document.createElement("td");
		oTd.style.paddingRight = (iScreenScale) +"px";
		var oButton = document.createElement("input");
		oButton.type = "button";
		oButton.value = "\xD7";
		oButton.style.fontSize = (iScreenScale*2) +"px";
		oButton.style.lineHeight = (iScreenScale*2) +"px";
		oButton.style.padding = Math.round(iScreenScale/4 - 1) +" "+ Math.round(iScreenScale/2 + 2) +"px"
		oButton.onclick = function() {
			if (oItemDistribTrs.length <= 1) return;
			oTableItems.removeChild(oTr);
			for (var i=0;i<oItemDistribTrs.length;i++)
				oItemDistribTrs[i].querySelector("td").innerHTML = "#"+(i+1);
			oTrLineAdd.style.display = "";
		};
		if (options.readOnly)
			oButton.style.display = "none";
		oTd.appendChild(oButton);
		oTr.appendChild(oTd);
		return oTr;
	}
	for (var i=0;i<currentDistribution.length;i++) {
		oTableItems.appendChild(createDistribRow(i));
	}
	var oTrLineAdd = document.createElement("tr");
	if (oItemDistribTrs.length >= itemDistribution0.length)
		oTrLineAdd.style.display = "none";
	var oTd = document.createElement("td");
	oTd.setAttribute("colspan", possibleItems.length + 1);
	oTrLineAdd.appendChild(oTd);
	oTd = document.createElement("td");
	oTd.style.paddingRight = (iScreenScale) +"px";
	var oButton = document.createElement("input");
	oButton.type = "button";
	oButton.value = "+";
	oButton.style.fontSize = (iScreenScale*2) +"px";
	oButton.style.lineHeight = (iScreenScale*2) +"px";
	oButton.style.padding = Math.round(iScreenScale/4 - 1) +" "+ Math.round(iScreenScale/2 + 2) +"px"
	oButton.onclick = function() {
		oTableItems.insertBefore(createDistribRow(oItemDistribTrs.length), oTrLineAdd);
		if (oItemDistribTrs.length >= itemDistribution0.length)
			oTrLineAdd.style.display = "none";
	};
	if (options.readOnly)
		oButton.style.display = "none";
	oTd.appendChild(oButton);
	oTrLineAdd.appendChild(oTd);
	oTableItems.appendChild(oTrLineAdd);
	oScr2.appendChild(oTableItems);

	var oPInput = document.createElement("input");
	oPInput.type = "button";
	if (options.readOnly)
		oPInput.value = toLanguage("Back", "Retour");
	else {
		oPInput.style.color = "#f90";
		oPInput.value = toLanguage("Cancel", "Annuler");
	}
	oPInput.style.position = "absolute";
	oPInput.style.left = (2*iScreenScale)+"px";
	oPInput.style.top = (36*iScreenScale)+"px";
	oPInput.style.fontSize = (2*iScreenScale)+"px";
	oPInput.onclick = function() {
		oScr.removeChild(oScr2);
	}
	oScr2.appendChild(oPInput);

	function getDistributionValue(checkValidity) {
		var res = [];
		if (checkValidity && !oItemDistribTrs.length) {
			alert(toLanguage("You must have at least 1 row in your table", "Votre table doit comporter au moins 1 ligne"));
			return null;
		}
		for (var i=0;i<oItemDistribTrs.length;i++) {
			var iDistrib = {};
			var isOneItem = false;
			var oInputs = oItemDistribTrs[i].querySelectorAll('.item-distrib input[type="number"]');
			for (var j=0;j<possibleItems.length;j++) {
				var oInput = oInputs[j];
				if (oInput.value > 0) {
					iDistrib[possibleItems[j]] = +oInput.value;
					isOneItem = true;
				}
			}
			if (checkValidity && !isOneItem) {
				alert(toLanguage("You must enter at least 1 item for rank #" + (i+1), "Vous devez spécifier au moins 1 objet pour la position #" + (i+1)));
				return null;
			}
			res.push(iDistrib);
		}
		return res;
	}

	var oSetForm = document.createElement("form");
	oSetForm.style.position = "absolute";
	oSetForm.id = "iten-distribution-form";
	oSetForm.style.right = (5*iScreenScale)+"px";
	oSetForm.style.top = (35*iScreenScale+4)+"px";
	oSetForm.style.fontSize = Math.round(iScreenScale*2.5) +"px";
	oSetForm.onsubmit = function() {
		var newDistribution = {
			"value": getDistributionValue(true)
		};
		if (!newDistribution.value)
			return false;
		if (!options.untitled) {
			var dName;
			if (options.name)
				dName = options.name;
			else {
				var distribNames = {};
				var modeItemDistrib = customItemDistrib[itemMode];
				for (var i=0;i<modeItemDistrib.length;i++)
					distribNames[modeItemDistrib[i].name] = 1;
				var d;
				for (d=1;distribNames["Distribution "+d];d++);
				dName = "Distribution "+ d;
			}
			newDistribution.name = prompt(toLanguage("Set name", "Nom du set"), dName);
			if (!newDistribution.name)
				return false;
		}
		applyAdvancedOptions(newDistribution);
		oScr.removeChild(oScr2);
		try {
			callback(newDistribution);
		}
		catch (e) {
			console.error(e);
		}
		return false;
	}

	var advancedOptions = {
		"algorithm": options.algorithm || "",
		"lightning-rank": options.lightningrank == 1,
		"prevent-pow-x2": options.powx2 != 1,
		"prevent-blueshell-x2": options.blueshellx2 != 1,
		"prevent-lightning-x2": options.lightningx2 != 1,
		"pow-cooldown": options.powdelay != 0,
		"blueshell-cooldown": options.blueshelldelay != 0,
		"lightning-cooldown": options.lightningdelay != 0,
		"pow-start": options.powstart != 1,
		"blueshell-start": options.blueshellstart != 1,
		"lightning-start": options.lightningstart != 1,
		"lightning-last": options.lightninglast != 0,
		"prevent-doubleitem-x2": options.doubleitemx2 != 1
	};

	function hasAdvancedOptions() {
		var newDistribution = {};
		applyAdvancedOptions(newDistribution);
		for (var key in newDistribution)
			return true;
		return false;
	}

	function applyAdvancedOptions(newDistribution) {
		if (advancedOptions["algorithm"])
			newDistribution.algorithm = advancedOptions["algorithm"];
		if (advancedOptions["lightning-rank"] && (advancedOptions["algorithm"] != "rank"))
			newDistribution.lightningrank = 1;
		if (!advancedOptions["prevent-pow-x2"])
			newDistribution.powx2 = 1;
		if (!advancedOptions["prevent-blueshell-x2"])
			newDistribution.blueshellx2 = 1;
		if (!advancedOptions["prevent-lightning-x2"])
			newDistribution.lightningx2 = 1;
		if (!advancedOptions["pow-cooldown"])
			newDistribution.powdelay = 0;
		if (!advancedOptions["blueshell-cooldown"])
			newDistribution.blueshelldelay = 0;
		if (!advancedOptions["lightning-cooldown"])
			newDistribution.lightningdelay = 0;
		if (!advancedOptions["pow-start"])
			newDistribution.powstart = 1;
		if (!advancedOptions["blueshell-start"])
			newDistribution.blueshellstart = 1;
		if (!advancedOptions["lightning-start"])
			newDistribution.lightningstart = 1;
		if (!advancedOptions["lightning-last"])
			newDistribution.lightninglast = 0;
		if (!advancedOptions["prevent-doubleitem-x2"])
			newDistribution.doubleitemx2 = 1;
	}

	if (!options.readOnly || hasAdvancedOptions()) {
		var oMoreOptions = document.createElement("a");
		oMoreOptions.innerHTML = options.readOnly ? toLanguage("Advanced options...", "Options avancées...") : toLanguage("More options...", "Plus d'options...");
		oMoreOptions.href = "#null";
		oMoreOptions.style.color = "white";
		oMoreOptions.style.position = "relative";
		oMoreOptions.style.marginRight = (iScreenScale*6) +"px";
		oMoreOptions.style.top = -Math.round(iScreenScale/4)+"px";
		oMoreOptions.style.fontSize = Math.round(iScreenScale*2) +"px";
		oMoreOptions.onclick = function(e) {
			e.preventDefault();
			var oOptionsScreen = document.createElement("div");
			oOptionsScreen.className = "fsmask item-options-screen";
			oOptionsScreen.style.fontSize = (iScreenScale*2) +"px";
			oOptionsScreen.innerHTML = '<form>'+
				'<div class="item-options">'+
					'<div class="item-optgroup">'+
						'<div class="item-option">'+
							'<label for="item-options-algorithm">'+ toLanguage("Distribution based on", "Distribution basée sur") +'</label>'+
							'<div>'+
								'<select id="item-options-algorithm" name="algorithm">'+
									'<option value="rank">'+ toLanguage("Player rank", "Position du joueur") +'</option>'+
									'<option value="dist">'+ toLanguage("Distance to 1st", "Distance au 1er") +'</option>'+
									'<option value="">'+ toLanguage("Rank+distance", "Position+distance") +'</option>'+
								'</select>'+
							'</div>'+
						'</div>'+
						'<div class="item-option item-option-lightning-rank">'+
							'<div>'+
								'<input type="checkbox" id="item-options-lightning-rank" name="lightning-rank" />'+
							'</div>'+
							'<label for="item-options-lightning-rank">'+ toLanguage("Lightning item always based on player rank", "Éclair toujours basé sur la position du joueur") +'</label>'+
						'</div>'+
					'</div>'+
					'<div class="item-optgroup">'+
						'<h2>'+ toLanguage("Concurrent items", "Objets simultanés") +'</h2>'+
						'<div class="item-option">'+
							'<div>'+
								'<input type="checkbox" id="item-options-pow" name="prevent-pow-x2" />'+
							'</div>'+
							'<label for="item-options-pow">'+ toLanguage("Prevent 2 players from having a POW block", "Empêcher 2 joueurs d'avoir un block POW") +'</label>'+
						'</div>'+
						'<div class="item-option">'+
							'<div>'+
								'<input type="checkbox" id="item-options-blueshell" name="prevent-blueshell-x2" />'+
							'</div>'+
							'<label for="item-options-blueshell">'+ toLanguage("Prevent 2 players from having a blue shell", "Empêcher 2 joueurs d'avoir une carapace bleue") +'</label>'+
						'</div>'+
						'<div class="item-option">'+
							'<div>'+
								'<input type="checkbox" id="item-options-lightning" name="prevent-lightning-x2" />'+
							'</div>'+
							'<label for="item-options-lightning">'+ toLanguage("Prevent 2 players from having a lightning item", "Empêcher 2 joueurs d'avoir un éclair") +'</label>'+
						'</div>'+
						'<div class="item-option">'+
							'<div>'+
								'<input type="checkbox" id="item-options-lightning-1" name="lightning-last" />'+
							'</div>'+
							'<label for="item-options-lightning-1">'+ toLanguage("Only player in last position can get a lightning item", "Seul le dernier joueur peut avoir un éclair") +'</label>'+
						'</div>'+
					'</div>'+
					'<div class="item-optgroup">'+
						'<h2>'+ toLanguage("Cooldown", "Cooldown") +'</h2>'+
						'<div class="item-option">'+
							'<div>'+
								'<input type="checkbox" id="item-options-pow2" name="pow-cooldown" />'+
							'</div>'+
							'<label for="item-options-pow2">'+ toLanguage("Min time frame of 30s between 2 POW blocks", "Empêcher 2 blocks POW à moins de 30s d'intervalle") +'</label>'+
						'</div>'+
						'<div class="item-option">'+
							'<div>'+
								'<input type="checkbox" id="item-options-blueshell2" name="blueshell-cooldown" />'+
							'</div>'+
							'<label for="item-options-blueshell2">'+ toLanguage("Min time frame of 30s between 2 blue shells", "Empêcher 2 carapaces bleues à moins de 30s d'intervalle") +'</label>'+
						'</div>'+
						'<div class="item-option">'+
							'<div>'+
								'<input type="checkbox" id="item-options-lightning2" name="lightning-cooldown" />'+
							'</div>'+
							'<label for="item-options-lightning2">'+ toLanguage("Min time frame of 30s between 2 lightnings", "Empêcher 2 éclairs à moins de 30s d'intervalle") +'</label>'+
						'</div>'+
						'<div class="item-option">'+
							'<div>'+
								'<input type="checkbox" id="item-options-pow0" name="pow-start" />'+
							'</div>'+
							'<label for="item-options-pow0">'+ toLanguage("No POW block before 25s of race", "Pas de block POW avant 25s de course") +'</label>'+
						'</div>'+
						'<div class="item-option">'+
							'<div>'+
								'<input type="checkbox" id="item-options-blueshell0" name="blueshell-start" />'+
							'</div>'+
							'<label for="item-options-blueshell0">'+ toLanguage("No blue shell before 25s of race", "Pas de carapace bleue avant 25s de course") +'</label>'+
						'</div>'+
						'<div class="item-option">'+
							'<div>'+
								'<input type="checkbox" id="item-options-lightning0" name="lightning-start" />'+
							'</div>'+
							'<label for="item-options-lightning0">'+ toLanguage("No lightning item before 25s of race", "Pas d'éclair avant 25s de course") +'</label>'+
						'</div>'+
					'</div>'+
					'<div class="item-optgroup">'+
						'<h2>'+ toLanguage("Double items", "Double objets") +'</h2>'+
						'<div class="item-option">'+
							'<div>'+
								'<input type="checkbox" id="item-options-doubleitem" name="prevent-doubleitem-x2" />'+
							'</div>'+
							'<label for="item-options-doubleitem">'+ toLanguage("Prevent a player from having twice the same item", "Empêcher un joueur d'avoir le même objet en double") +'</label>'+
						'</div>'+
					'</div>'+
				'</div>'+
				'<div class="item-submit">'+
					'<a href="#null">'+ toLanguage("Back", "Retour") +'</a>'+
					'<input type="submit" value="'+ toLanguage("Confirm", "Valider") +'" />'+
				'</siv>'+
			'</form>';
			oOptionsScreen.querySelector(".item-submit a").onclick = function() {
				oScr2.removeChild(oOptionsScreen);
				return false;
			};
			var $form = oOptionsScreen.querySelector("form");
			$form.onsubmit = function(e) {
				e.preventDefault();
				for (var key in advancedOptions) {
					var $input = $form.elements[key];
					if ($input.type === "checkbox")
						advancedOptions[key] = $input.checked;
					else
						advancedOptions[key] = $input.value;
				}
				oScr2.removeChild(oOptionsScreen);
			};
			for (var key in advancedOptions) {
				var $input = $form.elements[key];
				if (options.readOnly)
					$input.disabled = true;
				if ($input.type === "checkbox")
					$input.checked = !!advancedOptions[key];
				else
					$input.value = advancedOptions[key];
			}
			var $algorithm = $form.elements["algorithm"];
			var $lightningRankOption = oOptionsScreen.querySelector(".item-option-lightning-rank");
			$algorithm.onchange = function() {
				$lightningRankOption.style.display = (this.value === "rank") ? "none" : "";
			};
			$algorithm.onchange();
			if (options.readOnly)
				oOptionsScreen.querySelector('.item-submit input[type="submit"]').style.display = "none";
			oScr2.appendChild(oOptionsScreen);
		}
		oSetForm.appendChild(oMoreOptions);
	}
	if (!options.readOnly) {
		var oVInput = document.createElement("input");
		oVInput.type = "submit";
		oVInput.style.fontSize = (iScreenScale*2) +"px";
		oVInput.value = toLanguage("Confirm!","Valider !");
		oVInput.style.marginLeft = iScreenScale +"px";
		oSetForm.appendChild(oVInput);

		var oLink = document.createElement("a");
		oLink.href = "#null";
		oLink.style.color = "#CCF";
		oLink.innerHTML = toLanguage("Export/Import...", "Exporter/importer");
		oLink.style.fontSize = Math.round(iScreenScale*1.6) +"px";
		oLink.style.marginLeft = Math.round(2.5*iScreenScale)+"px";
		oLink.style.position = "relative";
		oLink.style.top = -Math.round(iScreenScale/2)+"px";
		oLink.onclick = function(e) {
			e.preventDefault();
			var oExportScreen = document.createElement("div");
			oExportScreen.className = "fsmask item-export-screen";
			oExportScreen.style.fontSize = (iScreenScale*2) +"px";
			oExportScreen.innerHTML = '<div>'+
				'<div class="tab-buttons">'+
					'<div class="tab-button tab-button-selected">'+ toLanguage("Export", "Exporter") +'</div>'+
					'<div class="tab-button">'+ toLanguage("Import", "Importer") +'</div>'+
				'</div>'+
				'<div class="tabs">'+
					'<form class="tab tab-export tab-selected">'+
						'<div class="tab-export-desc">'+
							toLanguage("<strong>Export:</strong> Copy this text to share this distribution with other players.", "<strong>Exporter :</strong> Copiez ce texte pour partager cette distribution avec d'autres joueurs.")+
						'</div>'+
						'<div class="tab-export-input">'+
							'<textarea disabled>'+ JSON.stringify(getDistributionValue()) +'</textarea>'+
						'</div>'+
						'<div class="tab-export-submit">'+
							'<a href="#null">'+ toLanguage("Back", "Retour") +'</a>'+
							'<input type="submit" value="'+ toLanguage("Copy", "Copier") +'" />'+
						'</div>'+
					'</form>'+
					'<form class="tab tab-import">'+
						'<div class="tab-export-desc">'+
							toLanguage("<strong>Import:</strong> Paste a new text to import distribution shared by another player.", "<strong>Importer :</strong> Collez un texte pour importer la distribution d'un autre joueur.")+
						'</div>'+
						'<div class="tab-export-input">'+
							'<textarea></textarea>'+
						'</div>'+
						'<div class="tab-export-submit">'+
							'<a href="#null">'+ toLanguage("Back", "Retour") +'</a>'+
							'<input type="submit" value="'+ toLanguage("Confirm", "Valider") +'" />'+
						'</div>'+
					'</form>'+
				'</div>'+
			'</div>';
			var $tabButtons = oExportScreen.querySelectorAll(".tab-buttons .tab-button");
			var $tabScreens = oExportScreen.querySelectorAll(".tabs .tab");
			for (var i=0;i<$tabButtons.length;i++) {
				(function(i) {
					$tabButtons[i].onclick = function() {
						oExportScreen.querySelector(".tab-buttons .tab-button-selected").classList.remove("tab-button-selected");
						$tabButtons[i].classList.add("tab-button-selected");

						oExportScreen.querySelector(".tabs .tab-selected").classList.remove("tab-selected");
						$tabScreens[i].classList.add("tab-selected");
					};
				})(i);
			}
			oExportScreen.querySelector('.tab-export .tab-export-submit a').onclick = function(e) {
				e.preventDefault();
				oScr2.removeChild(oExportScreen);
			};
			oExportScreen.querySelector('.tab-import .tab-export-submit a').onclick = function(e) {
				e.preventDefault();
				oScr2.removeChild(oExportScreen);
			};
			oExportScreen.querySelector('.tab.tab-export').onsubmit = function(e) {
				e.preventDefault();
				var $form = e.currentTarget;

				var $textarea = $form.querySelector("textarea");
				$textarea.disabled = false;
				$textarea.select();
				document.execCommand('copy');
				$textarea.disabled = true;

				var $submit = $form.querySelector('input[type="submit"]');
				var oldValue = $submit.value;
				$submit.disabled = true;
				$submit.value = toLanguage("Copied", "Copié \u2714");
				setTimeout(function() {
					$submit.value = oldValue;
					$submit.disabled = false;
				}, 500);
			};
			oExportScreen.querySelector('.tab.tab-import').onsubmit = function(e) {
				e.preventDefault();
				var $form = e.currentTarget;

				var $textarea = $form.querySelector("textarea");

				try {
					importedDistrib = JSON.parse($textarea.value);
				}
				catch (e) {
					alert(toLanguage("The item distribution text is not formatted correctly!", "Le texte de la distribution des objets n'est pas formaté correctement !"));
					return;
				}
					
				oScr2.removeChild(oExportScreen);

				for (var i=0;i<importedDistrib.length;i++) {
					if (i >= oItemDistribTrs.length)
						oTableItems.insertBefore(createDistribRow(oItemDistribTrs.length), oTrLineAdd);
					var jDistribution = importedDistrib[i];
					var oInputs = oItemDistribTrs[i].querySelectorAll('.item-distrib input[type="number"]');
					for (var j=0;j<possibleItems.length;j++) {
						var itemName = possibleItems[j];
						oInputs[j].value = jDistribution[itemName] || "";
					}
				}
				while (oItemDistribTrs.length > importedDistrib.length)
					oTableItems.removeChild(oItemDistribTrs[oItemDistribTrs.length-1]);
				if (oItemDistribTrs.length >= itemDistribution0.length)
					oTrLineAdd.style.display = "none";
				else
					oTrLineAdd.style.display = "";
			};
			oScr2.appendChild(oExportScreen);
		}
		oSetForm.appendChild(oLink);
		oScr2.tabIndex = 0;
		oScr2.style.outline = "none";

		let typedCode = "";

		oScr2.onkeydown = function(e) {
			var key = e.key;
			if (key.length === 1) {
				key = key.toLowerCase();
				typedCode += key;
				
				let validCode = false;
				for (const code in secretCodes) {
					if (code.startsWith(typedCode)) {
						validCode = true;
						break;
					}
				}

				if (!validCode) {
					typedCode = "";
					return;
				}

				for (const code in secretCodes) {
					if (typedCode === code && !secretCodes[code][2]) {
						if (confirm(toLanguage("Enable "+ secretCodes[code][1][0] +" item?", "Ajouter "+ secretCodes[code][1][1] +"?"))) {
							possibleItems.push(secretCodes[code][0]);
							secretCodes[code][2] = true;
							oScr.removeChild(oScr2);
							selectItemScreen(oScr, callback, options);
							return;
						}
					}
				}
			}
		};
		setTimeout(function() {
			oScr2.focus();
		}, 1);
	}

	oScr2.appendChild(oSetForm);

	oScr.appendChild(oScr2);
}
function selectPtScreen(oScr, callback, options) {
	options = options || {};
	var oScr2 = document.createElement("div");
	oScr2.style.position = "absolute";
	oScr2.style.width = "100%";
	oScr2.style.height = "100%";
	oScr2.style.left = "0px";
	oScr2.style.top = "0px";
	oScr2.style.zIndex = 4;
	oScr2.style.backgroundColor = "#000";

	var oForm = document.createElement("form");
	oForm.onsubmit = function() {
		var ptElts = this.elements["pt[]"];
		if (!ptElts.length) ptElts = [ptElts];
		var pts = [];
		for (var i=0;i<ptElts.length;i++)
			pts.push(+ptElts[i].value);

		var newDistribution = {
			"value": pts
		};
		if (!options.untitled) {
			var dName;
			if (options.name)
				dName = options.name;
			else {
				var distribNames = {};
				for (var i=0;i<customPtDistrib.length;i++)
					distribNames[customPtDistrib[i].name] = 1;
				var d;
				for (d=1;distribNames["Distribution "+d];d++);
				dName = "Distribution "+ d;
			}
			newDistribution.name = prompt(toLanguage("Set name", "Nom du set"), dName);
			if (!newDistribution.name)
				return false;
		}
		oScr.removeChild(oScr2);
		callback(newDistribution);
		return false;
	}
	oForm.style.textAlign = "center";

	var oPlayerCount = document.createElement("label");
	oPlayerCount.style.display = "block";
	oPlayerCount.style.marginTop = Math.round(iScreenScale*0.5) +"px";
	oPlayerCount.style.marginBottom = iScreenScale +"px";
	var oPlayerCountLabel = document.createElement("span");
	oPlayerCountLabel.innerHTML = toLanguage("Number of participants:", "Nombre de participants :");
	oPlayerCountLabel.style.marginRight = iScreenScale +"px";
	oPlayerCountLabel.style.fontSize = Math.round(iScreenScale*2.25) +"px";
	oPlayerCount.appendChild(oPlayerCountLabel);
	var oPlayerCountInput = document.createElement("input");
	oPlayerCountInput.type = "number";
	oPlayerCountInput.setAttribute("max", 999);
	oPlayerCountInput.setAttribute("min", 2);
	oPlayerCountInput.style.fontSize = (iScreenScale*2) +"px";
	oPlayerCountInput.style.width = (iScreenScale*5 + 8) +"px";
	oPlayerCountInput.value = options.value.length;
	oPlayerCountInput.onchange = function() {
		var nCount = +this.value;
		var oRankLines = oRankDiv.childNodes;
		while (nCount > oRankLines.length) {
			addRankLine(oRankLines.length);
		}
		while (nCount < oRankLines.length) {
			oRankDiv.removeChild(oRankLines[oRankLines.length-1]);
		}
	};
	oPlayerCount.appendChild(oPlayerCountInput);
	oForm.appendChild(oPlayerCount);

	var oScroll = document.createElement("div");
	oScroll.style.maxHeight = (30*iScreenScale) +"px";
	oScroll.style.overflowX = "hidden";
	oScroll.style.overflowY = "auto";
	oScroll.style.fontSize = Math.round(iScreenScale*2) +"px";

	var oRankDiv = document.createElement("div");
	oRankDiv.style.display = "table";
	oRankDiv.style.marginTop = Math.round(iScreenScale*0.5) +"px";
	oRankDiv.style.marginBottom = Math.round(iScreenScale*0.5) +"px";
	oRankDiv.style.marginLeft = oRankDiv.style.marginRight = "auto";
	oRankDiv.style.borderSpacing = iScreenScale +"px";

	function addRankLine(i) {
		var oLabel = document.createElement("label");
		oLabel.style.display = "table-row";
		var oDiv1 = document.createElement("div");
		oDiv1.innerHTML = toLanguage("Rank #"+ (i+1), "Position #"+ (i+1));
		oDiv1.style.display = "table-cell";
		oDiv1.style.verticalAlign = "middle";
		oDiv1.style.textAlign = "right";
		oLabel.appendChild(oDiv1);
		var oDiv2 = document.createElement("div");
		oDiv2.style.display = "table-cell";
		oDiv2.style.verticalAlign = "middle";
		var oInput1 = document.createElement("input");
		oInput1.style.fontSize = Math.round(iScreenScale*1.5) +"px";
		oInput1.name = "pt[]";
		oInput1.type = "number";
		oInput1.style.width = (iScreenScale*8) +"px";
		oInput1.setAttribute("max", 9999);
		oInput1.setAttribute("min", 0);
		if (options.value[i] != null)
			oInput1.value = options.value[i];
		else
			oInput1.value = 0;
		oInput1.setAttribute("required", "required");
		oDiv2.appendChild(oInput1);
		oLabel.appendChild(oDiv2);
		oRankDiv.appendChild(oLabel);
	}
	for (var i=0;i<options.value.length;i++) {
		addRankLine(i);
	}
	oScroll.appendChild(oRankDiv);
	oForm.appendChild(oScroll);

	var oSubmit = document.createElement("input");
	oSubmit.type = "submit";
	oSubmit.style.fontSize = Math.round(2.5*iScreenScale)+"px";
	oSubmit.style.marginTop = iScreenScale+"px";
	oSubmit.value = toLanguage("Confirm", "Valider");
	oForm.appendChild(oSubmit);

	oScr2.appendChild(oForm);

	var oPInput = document.createElement("input");
	oPInput.type = "button";
	oPInput.value = toLanguage("Back", "Retour");
	oPInput.style.fontSize = (2*iScreenScale)+"px";
	oPInput.style.position = "absolute";
	oPInput.style.left = (2*iScreenScale)+"px";
	oPInput.style.top = (35*iScreenScale)+"px";
	oPInput.onclick = function() {
		oScr.removeChild(oScr2);
	}
	oScr2.appendChild(oPInput);

	oScr.appendChild(oScr2);

	oScroll.querySelector('[name="pt[]"]').select();
}
function selectCpuNamesScreen(oScr, callback, options) {
	options = options || {};
	var oScr2 = document.createElement("div");
	oScr2.style.position = "absolute";
	oScr2.style.width = "100%";
	oScr2.style.height = "100%";
	oScr2.style.left = "0px";
	oScr2.style.top = "0px";
	oScr2.style.zIndex = 2;
	oScr2.style.backgroundColor = "#000";

	var oScroll = document.createElement("form");
	oScroll.style.height = (35*iScreenScale) +"px";
	oScroll.style.overflowX = "hidden";
	oScroll.style.overflowY = "auto";
	oScroll.style.fontSize = Math.round(iScreenScale*2.5) +"px";
	oScroll.style.textAlign = "center";
	oScroll.onsubmit = function() {
		oScr.removeChild(oScr2);
		var nameElts = this.elements["cpu[]"];
		if (!nameElts.length) nameElts = [nameElts];
		var names = [];
		for (var i=0;i<nameElts.length;i++)
			names.push(nameElts[i].value);
		callback(names);
		return false;
	}

	var oDiv = document.createElement("div");
	oDiv.style.display = "table";
	oDiv.style.marginTop = Math.round(iScreenScale*0.5) +"px";
	oDiv.style.marginBottom = Math.round(iScreenScale*0.5) +"px";
	oDiv.style.marginLeft = oDiv.style.marginRight = "auto";
	oDiv.style.borderSpacing = iScreenScale +"px";

	for (var i=0;i<options.count;i++) {
		var oLabel = document.createElement("label");
		oLabel.style.display = "table-row";
		var oDiv1 = document.createElement("div");
		oDiv1.innerHTML = toLanguage("CPU "+ (i+1) +" name", "Nom ordi "+ (i+1));
		oDiv1.style.display = "table-cell";
		oDiv1.style.verticalAlign = "middle";
		oDiv1.style.textAlign = "right";
		oLabel.appendChild(oDiv1);
		var oDiv2 = document.createElement("div");
		oDiv2.style.display = "table-cell";
		oDiv2.style.verticalAlign = "middle";
		var oInput1 = document.createElement("input");
		oInput1.style.fontSize = (iScreenScale*2) +"px";
		oInput1.name = "cpu[]";
		oInput1.type = "text";
		oInput1.setAttribute("size", 10);
		oInput1.setAttribute("maxlength", 30);
		if (options.names[i] != null)
			oInput1.value = options.names[i];
		else
			oInput1.value = "CPU " + (i+1);
		oInput1.setAttribute("required", "required");
		oDiv2.appendChild(oInput1);
		oLabel.appendChild(oDiv2);
		oDiv.appendChild(oLabel);
	}
	oScroll.appendChild(oDiv);

	var oSubmit = document.createElement("input");
	oSubmit.type = "submit";
	oSubmit.style.fontSize = (3*iScreenScale)+"px";
	oSubmit.value = toLanguage("Confirm", "Valider");
	oScroll.appendChild(oSubmit);

	oScr2.appendChild(oScroll);

	var oPInput = document.createElement("input");
	oPInput.type = "button";
	oPInput.value = toLanguage("Back", "Retour");
	oPInput.style.fontSize = (2*iScreenScale)+"px";
	oPInput.style.position = "absolute";
	oPInput.style.left = (2*iScreenScale)+"px";
	oPInput.style.top = (35*iScreenScale)+"px";
	oPInput.onclick = function() {
		oScr.removeChild(oScr2);
	}
	oScr2.appendChild(oPInput);

	oScr.appendChild(oScr2);

	oScroll.querySelector('[name="cpu[]"]').select();
}
var defaultGameOptions = {
	team: false,
	manualTeams: false,
	friendlyFire: false,
	nbTeams: 2,
	teamOpts: 0,
	localScore: false,
	friendly: false,
	minPlayers: 2,
	maxPlayers: 12,
	cc: 150,
	mirror: false,
	itemDistrib: 0,
	ptDistrib: 0,
	cpu: false,
	cpuCount: 2,
	cpuLevel: 0,
	cpuNames: null,
	cpuChars: null,
	timeTrial: false,
	noBumps: false,
	noJump: false,
	noRd: false,
	doubleItems: true
};
function isCustomOptions(linkOptions) {
	if (linkOptions) {
		for (var key in defaultGameOptions) {
			if ((linkOptions[key] !== undefined) && (linkOptions[key] != defaultGameOptions[key]))
				return true;
		}
	}
	return false;
}
function hasChallenges() {
	for (var type in challenges) {
		for (var cid in challenges[type])
			return true;
	}
}
function isTeamPlay() {
	switch (course) {
		case "BB":
		case "VS":
			return selectedTeams;
	}
	return 0;
}
function setupTeamColors() {
	if (!selectedTeamOpts)
		selectedTeamOpts = [];
	for (var i=0;i<selectedNbTeams;i++) {
		if (!selectedTeamOpts[i])
			selectedTeamOpts[i] = {color:i};
	}
	cTeamColors = {};
	for (var key in oTeamColors) {
		cTeamColors[key] = [];
		for (var i=0;i<selectedTeamOpts.length;i++)
			cTeamColors[key][i] = oTeamColors[key][selectedTeamOpts[i].color];
	}
	for (var i=0;i<selectedTeamOpts.length;i++) {
		if (selectedTeamOpts[i].name)
			cTeamColors.name[i] = escapeSpecialChars(selectedTeamOpts[i].name);
	}
}
