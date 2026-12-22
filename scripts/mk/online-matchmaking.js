function acceptRulesScreen() {
	var oScr = document.createElement("div");

	var oStyle = oScr.style;

	oStyle.width = (iWidth*iScreenScale)+"px";
	oStyle.height = (iHeight*iScreenScale)+"px";
	oStyle.border = "solid 1px black";
	oStyle.backgroundColor = "black";

	var oTitle;
	if (shareLink.options["public"])
		oTitle = toTitle(toLanguage("Game rules", "Règles parties"), 0);
	else
		oTitle = toTitle(toLanguage("Private game rules", "Règles partie privée"), 0);
	oTitle.style.fontSize = (7*iScreenScale)+"px";
	oScr.appendChild(oTitle);

	var oForm = document.createElement("div");
	oForm.style.position = "absolute";
	oForm.style.left = "0px";
	oForm.style.top = (9*iScreenScale) +"px";
	oForm.style.width = (iWidth*iScreenScale) +"px";

	var oScroll = document.createElement("div");
	oScroll.style.maxHeight = (24*iScreenScale) +"px";
	oScroll.style.overflow = "auto";

	var oDiv = document.createElement("div");
	oDiv.style.textAlign = "center";
	oDiv.style.color = "#F90";
	oDiv.style.fontSize = (iScreenScale*2) +"px";
	oDiv.style.lineHeight = (iScreenScale*3) +"px";
	if (shareLink.options["public"])
		oDiv.innerHTML = "\u26A0 " + toLanguage("Games from this mode have special rules", "Les parties de ce mode utilisent des règles spécifiques");
	else
		oDiv.innerHTML = "\u26A0 " + toLanguage("Games from this private link have special rules", "Les parties de ce lien privé utilisent des règles spécifiques");
	oScroll.appendChild(oDiv);

	var oTable = document.createElement("table");
	oTable.style.marginLeft = "auto";
	oTable.style.marginRight = "auto";

	if (shareLink.options.team) {
		var oTr = document.createElement("tr");
		var oTd = document.createElement("td");
		var oLabel = document.createElement("label");
		oLabel.setAttribute("for", "option-teams");
		var oH1 = document.createElement("h1");
		oH1.style.fontSize = (3*iScreenScale) +"px";
		oH1.style.marginTop = "0px";
		oH1.style.marginBottom = "0px";
		oH1.innerHTML = toLanguage("Team games","Parties par équipe");
		oLabel.appendChild(oH1);
		var oDiv = document.createElement("div");
		oDiv.style.fontSize = (2*iScreenScale) +"px";
		oDiv.style.color = "white";
		var nbTeams = shareLink.options.nbTeams || defaultGameOptions.nbTeams;
		oDiv.innerHTML = toLanguage(nbTeams + " teams are selected in each game. Your objective: defeat the opposing team"+ (nbTeams>2 ? "s":"") +".", nbTeams + " équipes sont sélectionnées à chaque partie. Votre objectif : vaincre "+ (nbTeams>2 ? "les équipes adverses":"l'équipe adverse") + ".");
		oLabel.appendChild(oDiv);
		oTd.appendChild(oLabel);
		oTr.appendChild(oTd);
		oTable.appendChild(oTr);
	}

	if (shareLink.options.manualTeams) {
		var oTr = document.createElement("tr");
		var oTd = document.createElement("td");
		var oLabel = document.createElement("label");
		oTd.appendChild(oLabel);

		var oH1 = document.createElement("h1");
		oH1.style.fontSize = (3*iScreenScale) +"px";
		oH1.innerHTML = toLanguage("Manual selection", "Sélection manuelle");
		oH1.style.marginBottom = "0px";
		oLabel.appendChild(oH1);
		var oDiv = document.createElement("div");
		oDiv.style.fontSize = (2*iScreenScale) +"px";
		oDiv.style.color = "white";
		oDiv.innerHTML = toLanguage("Teams are selected manually by one of the players.", "Les équipes sont sélectionnées manuellement par l'un des joueurs.");
		oLabel.appendChild(oDiv);
		oTd.appendChild(oLabel);
		oTr.appendChild(oTd);
		oTable.appendChild(oTr);
	}

	if (shareLink.options.friendlyFire) {
		var oTr = document.createElement("tr");
		var oTd = document.createElement("td");
		var oLabel = document.createElement("label");
		oTd.appendChild(oLabel);

		var oH1 = document.createElement("h1");
		oH1.style.fontSize = (3*iScreenScale) +"px";
		oH1.innerHTML = toLanguage("Friendly fire", "Friendly fire");
		oH1.style.marginBottom = "0px";
		oLabel.appendChild(oH1);
		var oDiv = document.createElement("div");
		oDiv.style.fontSize = (2*iScreenScale) +"px";
		oDiv.style.color = "white";
		oDiv.innerHTML = toLanguage("Your items can hit your teammates", "Vos objets peuvent toucher les joueurs de votre équipe");
		oLabel.appendChild(oDiv);
		oTd.appendChild(oLabel);
		oTr.appendChild(oTd);
		oTable.appendChild(oTr);
	}

	if (shareLink.options.cc || shareLink.options.mirror) {
		var oTr = document.createElement("tr");
		var oTd = document.createElement("td");
		var oLabel = document.createElement("label");
		oTd.appendChild(oLabel);

		var oH1 = document.createElement("h1");
		oH1.style.fontSize = (3*iScreenScale) +"px";
		oH1.innerHTML = toLanguage("Class", "Cylindrée");
		oH1.style.marginBottom = "0px";
		oLabel.appendChild(oH1);
		var oDiv = document.createElement("div");
		oDiv.style.fontSize = (2*iScreenScale) +"px";
		oDiv.style.color = "white";
		oDiv.innerHTML = (shareLink.options.cc||150) +"cc"+ (shareLink.options.mirror ? toLanguage(" mirror"," miroir"):"");
		oLabel.appendChild(oDiv);
		oTd.appendChild(oLabel);
		oTr.appendChild(oTd);
		oTable.appendChild(oTr);
	}

	if (shareLink.options.itemDistrib) {
		var oTr = document.createElement("tr");
		var oTd = document.createElement("td");
		var oLabel = document.createElement("label");
		oTd.appendChild(oLabel);

		var oH1 = document.createElement("h1");
		oH1.style.fontSize = (3*iScreenScale) +"px";
		oH1.innerHTML = toLanguage("Item distribution", "Distribution des objets");
		oH1.style.marginBottom = "0px";
		oLabel.appendChild(oH1);
		var oDiv = document.createElement("div");
		oDiv.style.fontSize = (2*iScreenScale) +"px";
		oDiv.style.color = "white";
		if (isNaN(shareLink.options.itemDistrib)) {
			var itemDistrib = shareLink.options.itemDistrib;
			if (!itemDistrib.value)
				itemDistrib = { value: itemDistrib };
			oDiv.innerHTML = toLanguage('Custom distribution <a href="#null">[Show]</a>', 'Distribution personnalisée <a href="#null">[Voir]</a>');
			var oLink = oDiv.querySelector("a");
			oLink.style.color = "#CCF";
			oLink.onclick = function() {
				selectedItemDistrib = itemDistrib;
				selectItemScreen(oScr, function() {}, Object.assign({}, itemDistrib, {
					readOnly: true
				}));
				return false;
			}
		}
		else {
			var itemMode = getItemMode();
			var itemDistrib = itemDistributions[itemMode][shareLink.options.itemDistrib];
			if (itemDistrib.value.length)
				oDiv.innerHTML = itemDistrib.name;
			else
				oDiv.innerHTML = toLanguage("No item", "Aucun objet");
		}
		oLabel.appendChild(oDiv);
		oTd.appendChild(oLabel);
		oTr.appendChild(oTd);
		oTable.appendChild(oTr);
	}

	if (shareLink.options.cpuCount) {
		var oTr = document.createElement("tr");
		var oTd = document.createElement("td");
		var oLabel = document.createElement("label");
		oTd.appendChild(oLabel);

		var oH1 = document.createElement("h1");
		oH1.style.fontSize = (3*iScreenScale) +"px";
		oH1.innerHTML = toLanguage("Possible addition of bots", "Ajout possible de bots");
		oH1.style.marginBottom = "0px";
		oLabel.appendChild(oH1);
		var oDiv = document.createElement("div");
		oDiv.style.fontSize = (2*iScreenScale) +"px";
		oDiv.style.color = "white";
		oDiv.innerHTML = toLanguage("If there are not enough players, some bots will be added to the game so that there are at least <strong>"+ shareLink.options.cpuCount +"</strong> participants.", "S'il n'y a pas assez de joueurs, des bots seront ajoutés à la partie pour qu'il y ait au minimum <strong>"+ shareLink.options.cpuCount +"</strong> participants");
		oLabel.appendChild(oDiv);
		oTd.appendChild(oLabel);
		oTr.appendChild(oTd);
		oTable.appendChild(oTr);
	}

	if (shareLink.options.timeTrial) {
		var oTr = document.createElement("tr");
		var oTd = document.createElement("td");
		var oLabel = document.createElement("label");
		oTd.appendChild(oLabel);

		var oH1 = document.createElement("h1");
		oH1.style.fontSize = (3*iScreenScale) +"px";
		oH1.innerHTML = toLanguage("Time trial mode", "Mode Contre-le-montre");
		oH1.style.marginBottom = "0px";
		oLabel.appendChild(oH1);
		var oDiv = document.createElement("div");
		oDiv.style.fontSize = (2*iScreenScale) +"px";
		oDiv.style.color = "white";
		oDiv.innerHTML = toLanguage("Games are played like in time trial: no item boxes, no collisions with other players (they are ghosts), and you start with 3 shrooms.", "Les parties se déroulent comme en CLM : pas de boîtes à objets, pas de collisions avec les autres joueurs (ce sont des fantômes), et vous commencez avec 3 champis.");
		oLabel.appendChild(oDiv);
		oTd.appendChild(oLabel);
		oTr.appendChild(oTd);
		oTable.appendChild(oTr);
	}

	if (shareLink.options.noBumps) {
		var oTr = document.createElement("tr");
		var oTd = document.createElement("td");
		var oLabel = document.createElement("label");
		oTd.appendChild(oLabel);

		var oH1 = document.createElement("h1");
		oH1.style.fontSize = (3*iScreenScale) +"px";
		oH1.innerHTML = toLanguage("No collisions between karts", "Pas de collisions entre les karts");
		oH1.style.marginBottom = "0px";
		oLabel.appendChild(oH1);
		var oDiv = document.createElement("div");
		oDiv.style.fontSize = (2*iScreenScale) +"px";
		oDiv.style.color = "white";
		oDiv.innerHTML = toLanguage("Karts are not impacted when they hit each other", "Les karts ne sont pas impactés lorsqu'ils se rentrent dedans");
		oLabel.appendChild(oDiv);
		oTd.appendChild(oLabel);
		oTr.appendChild(oTd);
		oTable.appendChild(oTr);
	}

	if (shareLink.options.noJump) {
		var oTr = document.createElement("tr");
		var oTd = document.createElement("td");
		var oLabel = document.createElement("label");
		oTd.appendChild(oLabel);

		var oH1 = document.createElement("h1");
		oH1.style.fontSize = (3*iScreenScale) +"px";
		oH1.innerHTML = toLanguage("No kart jumps", "Sauts désactivés");
		oH1.style.marginBottom = "0px";
		oLabel.appendChild(oH1);
		var oDiv = document.createElement("div");
		oDiv.style.fontSize = (2*iScreenScale) +"px";
		oDiv.style.color = "white";
		oDiv.innerHTML = toLanguage("It's impossible to perform a jump, drift or trick", "Il est impossible de faire des sauts, dérapages ou figures");
		oLabel.appendChild(oDiv);
		oTd.appendChild(oLabel);
		oTr.appendChild(oTd);
		oTable.appendChild(oTr);
	}

	if (shareLink.options.noRd) {
		var oTr = document.createElement("tr");
		var oTd = document.createElement("td");
		var oLabel = document.createElement("label");
		oTd.appendChild(oLabel);

		var oH1 = document.createElement("h1");
		oH1.style.fontSize = (3*iScreenScale) +"px";
		oH1.innerHTML = toLanguage("No Reverse Drift", "Pas de Reverse Drift");
		oH1.style.marginBottom = "0px";
		oLabel.appendChild(oH1);
		var oDiv = document.createElement("div");
		oDiv.style.fontSize = (2*iScreenScale) +"px";
		oDiv.style.color = "white";
		oDiv.innerHTML = toLanguage("The famous MKPC drifting technique is blocked", "La fameuse technique de dérapage de MKPC est bloquée");
		oLabel.appendChild(oDiv);
		oTd.appendChild(oLabel);
		oTr.appendChild(oTd);
		oTable.appendChild(oTr);
	}

	oScroll.appendChild(oTable);

	oForm.appendChild(oScroll);

	var oDiv = document.createElement("div");
	oDiv.style.textAlign = "center";
	oDiv.style.marginTop = (2*iScreenScale)+"px";
	var oSubmit = document.createElement("input");
	oSubmit.type = "button";
	oSubmit.value = toLanguage("Accept and play", "Accepter et jouer");
	oSubmit.style.fontSize = (3*iScreenScale)+"px";
	oSubmit.onclick = function() {
		oScr.innerHTML = "";
		oContainers[0].removeChild(oScr);
		shareLink.accepted = true;
		searchCourse();
	}
	oDiv.appendChild(oSubmit);
	oForm.appendChild(oDiv);

	oScr.appendChild(oForm);

	var oPInput = document.createElement("input");
	oPInput.type = "button";
	oPInput.value = toLanguage("Back", "Retour");
	oPInput.style.fontSize = (2*iScreenScale)+"px";
	oPInput.style.position = "absolute";
	oPInput.style.left = (2*iScreenScale)+"px";
	oPInput.style.top = (35*iScreenScale)+"px";
	oPInput.onclick = function() {
		oScr.innerHTML = "";
		oContainers[0].removeChild(oScr);
		selectPlayerScreen(0);
	}
	oScr.appendChild(oPInput);

	oContainers[0].appendChild(oScr);
}

function searchCourse(opts) {
	if (typeof MK_DEV !== "undefined" && MK_DEV) mkDevLog("screen", {name: "lobby"});
	opts = opts || {};

	var oScr = document.createElement("div");

	var oStyle = oScr.style;

	oStyle.width = (iWidth*iScreenScale)+"px";
	oStyle.height = (iHeight*iScreenScale)+"px";
	oStyle.border = "solid 1px black";
	oStyle.backgroundColor = "black";

	var oDiv = document.createElement("div");
	oDiv.style.position = "absolute";
	oDiv.style.left = "0px";
	oDiv.style.top = (iScreenScale*4) +"px";
	oDiv.style.width = (iScreenScale*iWidth) +"px";
	oDiv.style.fontSize = (iScreenScale*4) +"";
	oDiv.style.textAlign = "center";
	oDiv.innerHTML = toLanguage("Searching for other players<br />Please wait...", "Recherche d'autres joueurs<br />Veuillez patienter...");

	oScr.appendChild(oDiv);

	var oAlertCtn = document.createElement("label");
	oAlertCtn.style.position = "absolute";
	oAlertCtn.style.left = "0px";
	oAlertCtn.style.top = (iScreenScale*15-9) +"px";
	oAlertCtn.style.width = (iScreenScale*iWidth) +"px";
	oAlertCtn.style.textAlign = "center";

	var oAlert = document.createElement("input");
	oAlert.type = "checkbox";
	oAlert.id = "iAlert";
	oAlert.onchange = function() {
		if (this.checked) mkNotify.request();
	};
	oAlert.style.transform = oAlert.style.WebkitTransform = oAlert.style.MozTransform = "scale("+ (iScreenScale/6) +") translateY(8%)";
	oAlert.style.transformOrigin = oAlert.style.WebkitTransformOrigin = oAlert.style.MozTransformOrigin = "bottom right";
	oAlertCtn.appendChild(oAlert);

	var oLabel = document.createElement("span");
	oLabel.setAttribute("for", "iAlert");
	oLabel.style.fontSize = (iScreenScale*2) +"pt";
	oLabel.style.marginLeft = "5px";
	oLabel.innerHTML = toLanguage("Notify me when opponents have been found", "M'alerter lorsque des adversaires ont été trouvés");
	oAlertCtn.appendChild(oLabel);

	oScr.appendChild(oAlertCtn);

	var ratio = 41;
	var mLeft = 0;

	var oLoadBar = document.createElement("div");
	oLoadBar.style.position = "absolute";
	oLoadBar.style.left = "0px";
	oLoadBar.style.top = (iScreenScale*21) +"px";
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
		oLoadBar.appendChild(oImg);
	}
	oScr.appendChild(oLoadBar);

	var oActivePlayers = document.createElement("div");
	oActivePlayers.style.position = "absolute";
	oActivePlayers.style.left = "0px";
	oActivePlayers.style.top = Math.round(iScreenScale*17.5) +"px";
	oActivePlayers.style.width = (iScreenScale*iWidth) +"px";
	oActivePlayers.style.textAlign = "center";
	oActivePlayers.style.fontSize = (iScreenScale*2) +"px";
	oActivePlayers.style.color = "#0B0";
	oActivePlayers.style.display = "none";
	oActivePlayers.style.backgroundColor = "rgba(0,0,0, 0.7)";
	oActivePlayers.innerHTML = toLanguage('<span id="nb-active-players" style="color:#0E0;text-decoration:underline;cursor:pointer"></span> currently online. You\'ll join them as soon as they finish their '+ (isBattle ? 'battle':'race'), '<span id="nb-active-players" style="color:#0E0;text-decoration:underline;cursor:pointer"></span> actuellement en ligne. Vous les rejoindrez une fois leur partie terminée');

	oScr.appendChild(oActivePlayers);

	var oRequiredPlayers = document.createElement("div");
	oRequiredPlayers.style.position = "absolute";
	oRequiredPlayers.style.left = "0px";
	oRequiredPlayers.style.top = Math.round(iScreenScale*17.5) +"px";
	oRequiredPlayers.style.width = (iScreenScale*iWidth) +"px";
	oRequiredPlayers.style.textAlign = "center";
	oRequiredPlayers.style.fontSize = (iScreenScale*2) +"px";
	oRequiredPlayers.style.color = "#0B0";
	oRequiredPlayers.style.display = "none";
	oRequiredPlayers.style.backgroundColor = "rgba(0,0,0, 0.7)";
	oRequiredPlayers.innerHTML = toLanguage('<span id="nb-pending-players" style="color:#0E0;text-decoration:underline;cursor:pointer"></span> currently waiting, <span id="nb-missing-players" style="color:#0E0"></span> left before the game begins...', '<span id="nb-pending-players" style="color:#0E0;text-decoration:underline;cursor:pointer"></span> actuellement en attente. Plus que <span id="nb-missing-players" style="color:#0E0"></span> pour que la partie commence');

	oScr.appendChild(oRequiredPlayers);

	var rCount = 1;
	var mLoadX = iScreenScale/2;

	var courseParams = getOnlineCourseParams(opts);
	var courseParamsSpectator = courseParams + (courseParams ? "&":"") + "nojoin";
	var enableSpectatorMode = !!opts.enableSpectatorMode;
	function rSearchCourse() {
		if (rCount) {
			rCount--;
			if (!rCount) {
				xhr("getCourse.php", enableSpectatorMode ? courseParamsSpectator : courseParams, function(reponse) {
					if (!reponse)
						return false;
					try {
						reponse = JSON.parse(reponse);
					}
					catch (e) {
						return false;
					}
					if (!reponse.found) {
						if (reponse.loungeVoided) {
							goToLoungeResults();
							return true;
						}
						rCount = 10;
						if (reponse.nb_players) {
							if (reponse.nb_players < 2)
								reponse.nb_players = 2;
							document.getElementById("nb-active-players").innerHTML = reponse.nb_players +" "+ toLanguage("players","joueurs");
							oRequiredPlayers.style.display = "none";
							oActivePlayers.style.display = "block";
						}
						else if (reponse.pending_players) {
							var $pendingPlayersNb = document.getElementById("nb-pending-players");
							$pendingPlayersNb.dataset.pendingCourse = reponse.pending_course;
							$pendingPlayersNb.innerHTML = reponse.pending_players +" "+ toLanguage("player","joueur") + (reponse.pending_players>1 ? "s":"");
							var missingPlayers = reponse.min_players-reponse.pending_players;
							if (missingPlayers < 1) missingPlayers = 1;
							document.getElementById("nb-missing-players").innerHTML = missingPlayers +" "+ toLanguage("player","joueur") + (missingPlayers>1 ? "s":"");
							oActivePlayers.style.display = "none";
							oRequiredPlayers.style.display = "block";
						}
						else {
							oActivePlayers.style.display = "none";
							oRequiredPlayers.style.display = "none";
						}
					}
					else {
						var isAlert = oAlert.checked;
						oScr.innerHTML = "";
						oContainers[0].removeChild(oScr);
						if (isAlert) {
							// alert() stays deferred while the tab is in the background, so the
							// notification is what actually reaches a player who looked away.
							mkNotify.fire({
								title: toLanguage("Opponents have been found!", "Des adversaires ont \xE9t\xE9 trouv\xE9s !"),
								body: toLanguage("Your online race is starting. Good luck!", "Votre course en ligne commence. Bonne chance !"),
								flash: "\u25B6 " + toLanguage("Opponents found!", "Adversaires trouv\xE9s !"),
								tag: "mkpc-online",
								sound: "musics/mkalert.wav",
								volume: vSfx
							});
							var sTime = new Date().getTime();
							alert(toLanguage("Opponents have been found!\nGood luck!", "Des adversaires ont \xE9t\xE9 trouv\xE9s !\nBonne chance !"));
							mkNotify.clear();
							reponse.time -= Math.round((new Date().getTime()-sTime)/1000);
						}
						handleMatchmakingSuccess(reponse);
					}
					return true;
				});
			}
		}
		mLeft--;
		if (mLeft <= -4)
			mLeft = 0;
		oLoadBar.style.left = Math.round(mLeft*mLoadX) +"px";
		setTimeout(rSearchCourse, 100);
	}
	rSearchCourse();

	function addPlayerDetails($elt, paramKey) {
		var titleRect;
		if (!$elt.dataset) $elt.dataset = {};
		addFancyTitle({
			elt: $elt,
			title: "...",
			style: function(rect) {
				titleRect = rect;
				return {
					left: (rect.left + iScreenScale)+"px",
					top: (rect.bottom + iScreenScale)+"px",
					backgroundColor: "rgba(51,160,51, 0.95)"
				};
			},
			onShow: function($fancyTitle) {
				var courseDetailsParams = courseParams;
				if ($elt.dataset.pendingCourse)
					courseDetailsParams += (courseDetailsParams ? "&":"") + "&course="+ $elt.dataset.pendingCourse;
				xhr("getCourseDetails.php", courseDetailsParams, function(reponse) {
					if (!$mkScreen.contains($fancyTitle))
						return true;
					var reponseJson = JSON.parse(reponse);
					var oPlayerNames = reponseJson[paramKey].map(function(player) {
						return player.name
					});
					if (oPlayerNames.length) {
						var oPlayerNamesString = oPlayerNames.join("<br />");
						$fancyTitle.innerHTML = oPlayerNamesString;
						$fancyTitle.style.left = Math.max(iScreenScale,Math.round(titleRect.left + (titleRect.width-$fancyTitle.scrollWidth)/2))+"px";
					}
					else
						$fancyTitle.style.visibility = "hidden";
					return true;
				});
			}
		});
	}
	addPlayerDetails(oActivePlayers.querySelector("#nb-active-players"), "active_players");
	addPlayerDetails(oRequiredPlayers.querySelector("#nb-pending-players"), "pending_players");

	if (!shareLink.key) {
		xhr("sendCourseNotifs.php", null, function(reponse) {
			return true;
		});
	}

	var oPInput = document.createElement("input");
	oPInput.type = "button";
	oPInput.value = toLanguage("Back", "Retour");
	oPInput.style.fontSize = (2*iScreenScale)+"px";
	oPInput.style.position = "absolute";
	oPInput.style.left = (2*iScreenScale)+"px";
	oPInput.style.top = (35*iScreenScale)+"px";
	oPInput.onclick = function() {
		rSearchCourse = function(){};
		oScr.innerHTML = "";
		oContainers[0].removeChild(oScr);
		selectPlayerScreen(0, undefined,undefined, {
			enableSpectatorMode: enableSpectatorMode
		});
	}
	oScr.appendChild(oPInput);

	oContainers[0].appendChild(oScr);

	var $spectatorModeCtn = document.createElement("div");
	$spectatorModeCtn.style.position = "absolute";
	$spectatorModeCtn.style.left = (28*iScreenScale)+"px";
	$spectatorModeCtn.style.top = (34*iScreenScale)+"px";
	$spectatorModeCtn.style.fontSize = Math.round(2.5*iScreenScale)+"px";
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
	$spectatorModeCheckbox.style.transform = "scale("+ (iScreenScale/6) +")";
	$spectatorModeCheckbox.style.transformOrigin = "center";
	$spectatorModeCheckbox.style.marginRight = Math.round(iScreenScale*1.5-6) +"px";
	$spectatorModeCheckbox.onclick = function() {
		enableSpectatorMode = this.checked;
	}
	$spectatorModeLabel.appendChild($spectatorModeCheckbox);
	var $spectatorModeCheckboxText = document.createElement("span");
	$spectatorModeCheckboxText.innerHTML = toLanguage("Spectator mode", "Mode spectateur");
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
				top: (rect.top - iScreenScale*6)+"px",
				backgroundColor: "rgba(51,51,160, 0.95)"
			};
		}
	});

	oScr.appendChild($spectatorModeCtn);

	updateMenuMusic(0);
}
function getOnlineCourseParams(opts) {
	var courseParams = "";
	if (isCup) {
		if (isMCups)
			courseParams += "mid=" + nid;
		else if (isSingle)
			courseParams += (complete ? 'i':'id') + '='+ nid + (isBattle ? '&battle':'');
		else
			courseParams += (complete ? 'c':'s') + 'id='+ nid;
	}
	else if (isBattle)
		courseParams += 'battle';
	if (shareLink.key)
		courseParams += (courseParams ? '&':'') + 'key='+ shareLink.key;
	if (opts.spectator)
		courseParams += (courseParams ? '&':'') + 'spectator='+ opts.spectator;
	else if (opts.course)
		courseParams += (courseParams ? '&':'') + 'course='+ opts.course;
	return courseParams;
}
function handleMatchmakingSuccess(reponse) {
	if (reponse.time < 1)
		reponse.time = 1;
	if (reponse.spectator) {
		setSpectatorId(reponse.spectator);
		if (reponse.spectatorState)
			onlineSpectatorState = reponse.spectatorState;
	}
	// seeded before the selection screen, so a player joining mid-game sees which courses
	// are already used up on their very first pick, and counts the races already run rather
	// than from zero - which is what would hand a whole extra race to anyone reloading the
	// page once the mogi is over.
	if (reponse.tracks)
		aTracksHist = reponse.tracks.slice();
	aLockedTracks = reponse.lockedTracks || [];
	if (reponse.raceCount >= 0)
		iRaceCount = reponse.raceCount;
	selectMapScreen({ racecountdown: reponse.time-5 });
	dRest();
	setTimeout(setChat, 1);
}

// A ranked player who misses the first track vote - the mogi starting while they look at
// another tab - is replaced by a bot and struck, so that vote is announced. Only once: Back
// from the race list comes through here again. It follows the lounge's "Match alerts" switch
// rather than the game's sound settings.
var rankedTrackVoteAnnounced = false;
function announceRankedTrackVote() {
	if (!isRanked || onlineSpectatorId || rankedTrackVoteAnnounced || (iRaceCount !== 0))
		return;
	rankedTrackVoteAnnounced = true;
	try {
		if (localStorage.getItem("lounge.alerts") === "0")
			return;
	}
	catch (e) {}
	var title = toLanguage("Choose the next track!", "Choisissez le prochain circuit !");
	mkNotify.fire({
		title: "CT Lounge \u2014 " + title,
		body: toLanguage("The track vote has started - pick a track before the timer runs out.", "Le vote du circuit a commencé - choisissez un circuit avant la fin du chrono."),
		flash: "\u25B6 " + title,
		tag: "lounge-track-vote",
		sound: "musics/events/ctalert.mp3",
		volume: Math.max(vSfx, 0.3)
	});
}

function getRaceLimit() {
	if (isOnline && shareLink.options && shareLink.options.raceLimit)
		return +shareLink.options.raceLimit;
	return 0;
}

function exitIfRaceLimitReached() {
	var iLimit = getRaceLimit();
	if (!iLimit || (iRaceCount < iLimit))
		return false;
	if (shareLink.options.lounge)
		goToLoungeResults();
	else
		document.location.href = "localscores.php?key=" + encodeURIComponent(shareLink.key);
	return true;
}

// race counter in track selection
function showRaceCountIfRelevant(oScr, opts) {
	if ((course != "CM") && isLocalScore() && iRaceCount > 0) {
		var oRaceCount = document.createElement("div");
		var sRaceLabel = (course == "BB") ? toLanguage("Battle", "Bataille") : toLanguage("Race", "Course");
		oRaceCount.innerHTML = sRaceLabel + " " + (iRaceCount+1);
		oRaceCount.style.fontSize = (2*iScreenScale)+"px";
		oRaceCount.style.position = "absolute";
		oRaceCount.style.color = "#ccc";
		var paginationEnabled = opts && opts.paginationEnabled;
		oRaceCount.style.right = ((paginationEnabled?10:3)*iScreenScale)+"px";
		oRaceCount.style.top = ((isOnline?((isSingle||isMCups||!isCup)?31:27):35)*iScreenScale)+"px";
		oScr.appendChild(oRaceCount);
	}
}

function onlineModeLink() {
	return "online.php?"+(isMCups?"mid="+nid:(isSingle?(complete?"i":"id"):(complete?"cid":"sid"))+"="+nid)+(isBattle?"&battle":"");
}
function openOnlineMode(isBattle, options) {
	if (options) {
		xhr("onlineOptions.php", "options="+encodeURIComponent(JSON.stringify(options)), function(res) {
			if (res) {
				document.location.href = "online.php?"+ (isBattle ? "battle&":"")+("key="+ res);
				return true;
			}
			return false;
		});
	}
	else
		document.location.href = "online.php"+ (isBattle ? "?battle":"");
}

function onlineExitLink() {
	// ranked.php and the lounge both build their links as online.php?mid=...&ranked, so the
	// way back is spelled the same rather than going through onlineModeLink(), whose param
	// depends on the cup shape
	if (isRanked)
		return (shareLink && shareLink.key) ? ("online.php?mid=" + nid + "&ranked") : "mariokart.php";
	if (!isCup)
		return "index.php";
	var exitPage = isBattle ? (complete ? "battle" : "arena") : (complete ? "map" : "circuit");
	var idParam;
	if (isMCups)
		idParam = "mid";
	else if (isSingle)
		idParam = complete ? "i" : "id";
	else
		idParam = "cid";
	return exitPage + ".php?" + idParam + "=" + nid;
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
