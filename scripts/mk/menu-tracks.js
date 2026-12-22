var ccInterpolations = [
	[0,0],
	[50,0.7],
	[100,0.85],
	[150,1],
	[200,1.5],
	[1000,10]
];
function getRelSpeedFromCc(cc) {
	for (var i=0;i<ccInterpolations.length;i++) {
		if (cc < ccInterpolations[i][0])
			return (ccInterpolations[i-1][1] + (ccInterpolations[i][1]-ccInterpolations[i-1][1]) * (cc - ccInterpolations[i-1][0]) / (ccInterpolations[i][0]-ccInterpolations[i-1][0]));
	}
	return ccInterpolations[ccInterpolations.length-1][1];
}
function getCcConstraint(cl) {
	var clConstraints = cl.data.constraints;
	for (var i=0;i<clConstraints.length;i++) {
		var clConstraint = clConstraints[i];
		if (clConstraint.type === "cc")
			return clConstraint.value + (clConstraint.mirror ? "m":"");
	}
}
function getActualCc() {
	for (var i=0;i<ccInterpolations.length;i++) {
		if (fSelectedClass < ccInterpolations[i][1])
			return Math.round((ccInterpolations[i-1][0] + (ccInterpolations[i][0]-ccInterpolations[i-1][0]) * (fSelectedClass - ccInterpolations[i-1][1]) / (ccInterpolations[i][1]-ccInterpolations[i-1][1])));
	}
	return ccInterpolations[ccInterpolations.length-1][0];
}
function cappedRelSpeed(oKart) {
	var fSize = (oKart && oKart.size!==undefined) ? sizeSpeedRatio(oKart) : 1;
	return Math.min(Math.max(fSelectedClass*fSize, 0.37), 2.7);
}
function getMirrorFactor() {
	return bSelectedMirror ? -1 : 1;
}

function selectTeamScreen(IdJ) {
	if (!IdJ)
		aTeams.length = 0;

	var oScr = document.createElement("div");
	var oStyle = oScr.style;

	oStyle.width = (iWidth*iScreenScale)+"px";
	oStyle.height = (iHeight*iScreenScale)+"px";
	oStyle.border = "solid 1px black";
	oStyle.backgroundColor = "black";

	var sTitle = toLanguage("Select team", "Sélectionner équipe");
	if (strPlayer.length > 1)
		sTitle += " ("+ toLanguage("P","J") + (IdJ+1) +")";
	var oTitle = toTitle(sTitle, 0.5);
	if (strPlayer.length > 1)
		oTitle.style.fontSize = Math.round(7*iScreenScale)+"px";
	oScr.appendChild(oTitle);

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
		selectPlayerScreen(-1);
	}
	oScr.appendChild(oPInput);

	var teamColors = oTeamColors.name.map(function(name) {
		return toLanguage(name + " team", "Équipe " + name.toLowerCase());
	});
	var nbRows = Math.max(2, Math.round(fInfos.nbteams/2));
	var nbCols = Math.ceil(fInfos.nbteams/nbRows);
	for (i=0;i<fInfos.nbteams;i++) {
		var oPInput = document.createElement("input");
		oPInput.type = "button";
		oPInput.value = teamColors[i];
		oPInput.style.color = oTeamColors.light[i];

		oPInput.i = i;
		oPInput.style.fontSize = ((nbRows<=2 ? 4:3)*iScreenScale)+"px";
		oPInput.style.position = "absolute";
		var x = i%nbCols;
		var y = Math.floor(i/nbCols);
		var iNbCols = Math.min(i+nbCols-i%nbCols,fInfos.nbteams) - (i-i%nbCols);
		oPInput.style.left = ((25 + (x-(iNbCols-1)/2)*32)*iScreenScale)+"px";
		oPInput.style.top = (((nbRows<=2 ? 12+y*8 : 11+y*6))*iScreenScale)+"px";
		oPInput.style.width = (30*iScreenScale)+"px";

		oPInput.onclick = function() {
			oScr.innerHTML = "";
			oContainers[0].removeChild(oScr);
			var i = +this.i;
			aTeams.push(i);
			selectedNbTeams = fInfos.nbteams;
			selectedFriendlyFire = fInfos.friendlyFire;
			localStorage.setItem("nbTeams", selectedNbTeams);
			if (selectedFriendlyFire)
				localStorage.setItem("friendlyFire", selectedFriendlyFire);
			else
				localStorage.removeItem("friendlyFire");
			if (aTeams.length >= strPlayer.length) {
				var nbByTeam = new Array(selectedNbTeams).fill(0);
				for (var i=0;i<strPlayer.length;i++)
					nbByTeam[aTeams[i]]++;
				while (true) {
					var oMin = Math.min(...nbByTeam);
					var oMax = Math.max(...nbByTeam);
					if (oMin === oMax)
						break;
					var oMinId = nbByTeam.indexOf(oMin);
					aTeams.push(oMinId);
					nbByTeam[oMinId]++;
				}
				var aLength = aTeams.length;
				aTeams.length = strPlayer.length+aPlayers.length;
				for (var k=aLength;k<aTeams.length;k++)
					aTeams[k] = (k+i+aPlayers.length)%selectedNbTeams;
				selectTrackScreen();
			}
			else
				selectTeamScreen(IdJ+1);
		};
		oScr.appendChild(oPInput);
	}

	var oDiv = document.createElement("label");
	oDiv.style.position = "absolute";
	oDiv.style.left = (iScreenScale*5) +"px";
	oDiv.style.top = (iScreenScale*29) +"px";
	oDiv.style.width = (iScreenScale*70) +"px";
	oDiv.style.textAlign = "center";
	oDiv.style.fontSize = Math.round(iScreenScale*2.2) +"px";
	oDiv.innerHTML = toLanguage("Number of teams: ", "Nombre d'équipes : ");
	var oSelectNb = document.createElement("select");
	oSelectNb.style.width = (iScreenScale*5) +"px";
	oSelectNb.style.fontSize = Math.round(iScreenScale*2.2) +"px";
	for (var i=2;i<=teamColors.length;i++) {
		var oOption = document.createElement("option");
		oOption.value = i;
		oOption.innerHTML = i;
		oSelectNb.appendChild(oOption);
	}
	oSelectNb.value = fInfos.nbteams;
	oSelectNb.onchange = function() {
		fInfos.nbteams = +this.value;
		oScr.innerHTML = "";
		oContainers[0].removeChild(oScr);
		selectTeamScreen(0);
	}
	oDiv.appendChild(oSelectNb);
	oScr.appendChild(oDiv);

	var oDiv = document.createElement("label");
	oDiv.style.position = "absolute";
	oDiv.style.left = (iScreenScale*5) +"px";
	oDiv.style.top = Math.round(iScreenScale*32.5) +"px";
	oDiv.style.width = (iScreenScale*70) +"px";
	oDiv.style.textAlign = "center";
	oDiv.style.fontSize = Math.round(iScreenScale*2.2) +"px";

	var oCheckbox = document.createElement("input");
	oCheckbox.type = "checkbox";
	oCheckbox.checked = fInfos.friendlyFire;
	oCheckbox.onchange = function() {
		fInfos.friendlyFire = this.checked;
	}
	oCheckbox.style.width = Math.round(iScreenScale*2.2) +"px";
	oCheckbox.style.height = Math.round(iScreenScale*2.2) +"px";
	oCheckbox.style.position = "relative";
	oCheckbox.style.top = Math.round(iScreenScale*0.35) +"px";
	oCheckbox.style.marginRight = iScreenScale +"px";
	oDiv.appendChild(oCheckbox);

	var oSpan = document.createElement("span");
	oSpan.innerHTML = toLanguage("Friendly fire ", "Friendly fire ");
	oDiv.appendChild(oSpan);

	var oLink = document.createElement("a");
	oLink.href = "#null";
	oLink.style.textDecoration = "none";
	oLink.style.color = "white";
	oLink.innerHTML = "[?]";
	oLink.onclick = function() {
		alert(toLanguage("If enabled, your items can hit your teammates", "Si activé, vos objets peuvent toucher les joueurs de votre équipe"));
		return false;
	}
	oDiv.appendChild(oLink);

	oScr.appendChild(oDiv);
	oContainers[0].appendChild(oScr);

	updateMenuMusic(1);
}
function selectTrackScreen() {
	selectMapScreen();
}
function selectGamersScreen() {
	if (!isOnline && isTeamPlay())
		selectTeamScreen(0);
	else
		selectPlayerScreen(-1);
}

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

function selectChallengesScreen() {
	var oScr = document.createElement("div");

	var oStyle = oScr.style;

	oStyle.width = (iWidth*iScreenScale)+"px";
	oStyle.height = (iHeight*iScreenScale)+"px";
	oStyle.border = "solid 1px black";
	oStyle.backgroundColor = "black";

	var oTitle = toTitle(toLanguage("Challenges", "Défis"), 0);
	oTitle.style.fontSize = (7*iScreenScale)+"px";
	oScr.appendChild(oTitle);

	var oForm = document.createElement("div");
	oForm.style.position = "absolute";
	oForm.style.left = "0px";
	oForm.style.top = (9*iScreenScale) +"px";
	oForm.style.width = (iWidth*iScreenScale) +"px";

	var oScroll = document.createElement("div");
	oScroll.style.maxHeight = (24*iScreenScale) +"px";
	oScroll.style.overflowX = "hidden";
	oScroll.style.overflowY = "auto";

	var mainClId;

	var aChallenge = hasChallenges();
	if (aChallenge) {
		if (document.getElementById("comment-connect")) {
			var oNoConnect = document.createElement("div");
			oNoConnect.style.width = ((iWidth-5)*iScreenScale) +"px";
			oNoConnect.style.marginLeft = "auto";
			oNoConnect.style.marginRight = "auto";
			oNoConnect.style.marginBottom = Math.round(iScreenScale*1.5) +"px";
			oNoConnect.style.textAlign = "center";
			oNoConnect.innerHTML = language ? 'You are not connected. The challenges you complete will not be saved. <a href="forum.php" target="_blank" style="color:white">Click here</a> to log in or register.' : 'Vous n\'êtes pas connecté. Les défis réussis ne seront pas sauvegardés. <a href="forum.php" target="_blank" style="color:white">Cliquez ici</a> pour vous connecter ou vous inscrire.';
			oNoConnect.style.fontSize = Math.round(iScreenScale*1.8) +"px";
			oScroll.appendChild(oNoConnect);
		}

		var oTable = document.createElement("table");
		oTable.style.width = ((iWidth-3)*iScreenScale) +"px";
		oTable.style.marginLeft = "auto";
		oTable.style.marginRight = "auto";
		oTable.style.borderCollapse = "collapse";

		var challengesOrdered = [];
		var challengesUnordered = [];
		for (var type in challenges) {
			for (var cid in challenges[type]) {
				var creationChallenges = challenges[type][cid];
				var challengesList = creationChallenges.list;
				for (var i=0;i<challengesList.length;i++) {
					var challenge = challengesList[i];
					var challengePayload = {
						creation: creationChallenges,
						challenge: challenge,
						type: type,
						cid: cid
					}
					if (challenge.order != null)
						challengesOrdered.push(challengePayload);
					else
						challengesUnordered.push(challengePayload);
				}
			}
		}
		challengesOrdered.sort(function(a,b) {
			return a.challenge.order - b.challenge.order;
		});
		challengesOrdered = challengesOrdered.concat(challengesUnordered);

		var prevCreationChallenges;
		for (var i=0;i<challengesOrdered.length;i++) {
			var challengePayload = challengesOrdered[i];
			var creationChallenges = challengePayload.creation;
			var type = challengePayload.type, cid = challengePayload.cid;
			var challenge = challengePayload.challenge;
			if (creationChallenges.main && !prevCreationChallenges) {
				mainClId = creationChallenges.id;
			}
			else if (creationChallenges !== prevCreationChallenges) {
				prevCreationChallenges = creationChallenges;
				var oTr = document.createElement("tr");
				oTr.style.border = "solid 1px white";
				var oTd = document.createElement("td");
				oTd.setAttribute("colspan", 2);
				var oH1 = document.createElement("h1");
				var trackType = "";
				switch (type) {
					case "mcup":
						trackType = toLanguage("Multicup", "Multicoupe");
						break;
					case "cup":
						trackType = toLanguage("Cup", "Coupe");
						break;
					case "track":
						trackType = isBattle ? toLanguage("Arena", "Arène") : toLanguage("Track", "Circuit");
						break;
				}
				oH1.innerHTML = trackType + ' <span style="color:#FDB">'+ escapeSpecialChars(creationChallenges.name) +'</span>';
				oH1.style.textAlign = "center";
				oH1.style.margin = "0px";
				oH1.style.fontSize = Math.round(iScreenScale*4)+"px";
				oH1.style.paddingTop = Math.round(iScreenScale*0.5)+"px";
				oH1.style.paddingBottom = Math.round(iScreenScale*0.5)+"px";
				oH1.style.backgroundColor = "#fa7c1b";
				oH1.style.color = "white";
				oTd.appendChild(oH1);
				oTr.appendChild(oTd);
				oTable.appendChild(oTr);
			}
			var challengeComplete = (challenge.status == "active" && challenge.succeeded);
			var challengeColor = challengeComplete ? "#9E9":"white";
			var oTr = document.createElement("tr");
			oTr.style.border = "solid 1px "+challengeColor;
			if (challengeComplete)
				oTr.style.backgroundColor = "#031";
			var oTd = document.createElement("td");
			oTd.style.padding = (iScreenScale)+" "+(iScreenScale) +"px";
			if (challenge.name) {
				var oH1 = document.createElement("h1");
				oH1.style.fontSize = (3*iScreenScale) +"px";
				oH1.style.marginTop = "0px";
				oH1.style.marginBottom = "0px";
				oH1.innerText = challenge.name;
				oTd.appendChild(oH1);
			}
			var oDiv = document.createElement("div");
			if (challenge.name || challenge.description.extra)
				oDiv.style.fontSize = (2*iScreenScale) +"px";
			else
				oDiv.style.fontSize = Math.round(2.5*iScreenScale) +"px";
			oDiv.style.color = challengeColor;
			oDiv.style.fontWeight = "bold";
			oDiv.innerHTML = challenge.description.main;
			oTd.appendChild(oDiv);
			if (challenge.description.extra) {
				var oDiv = document.createElement("div");
				oDiv.style.fontSize = Math.round(1.6*iScreenScale) +"px";
				oDiv.style.color = challengeColor;
				oDiv.innerHTML = challenge.description.extra;
				oTd.appendChild(oDiv);
			}
			if (challenge.status != "active") {
				var oDiv = document.createElement("div");
				oDiv.style.fontSize = Math.round(1.6*iScreenScale) +"px";
				oDiv.style.color = "#FC0";
				switch (challenge.status) {
				case 'pending_completion':
					oDiv.innerHTML = toLanguage('This challenge is pending completion. Succeed it to publish it.', 'Ce défi est en attente de réussite. Réussissez-le pour le publier.');
					break;
				case 'pending_publication':
					oDiv.innerHTML = toLanguage('This challenge is pending publication. Click on &quot;Manage challenges&quot; to publish it.', 'Ce défi est en attente de publication. Cliquez sur &quot;Gérer les défis&quot; pour le publier.');
					break;
				case 'pending_moderation':
					oDiv.innerHTML = toLanguage('This challenge is pending moderation. It will be published once a validator validates it.', 'Ce défi est en attente de modération. Il sera publié dès qu\'un modérateur l\'aura validé.');
					break;
				}
				oDiv.style.fontWeight = "bold";
				oTd.appendChild(oDiv);
			}
			oTr.appendChild(oTd);
			var oTd = document.createElement("td");
			oTd.style.padding = (iScreenScale)+" "+(iScreenScale) +"px";
			oTd.style.width = (iScreenScale*12) +"px";
			oTd.style.textAlign = "center";

			if (challenge.succeeded) {
				var oSuccess = document.createElement("div");
				oSuccess.innerHTML = '<span style="color:#CFC;display:inline-block;margin-right:2px">\u2714</span>'+ toLanguage("Completed","Réussi");
				oSuccess.style.whiteSpace = "nowrap";
				oSuccess.style.fontSize = Math.round(iScreenScale*(language ? 2:2.2)) +"px";
				oSuccess.style.backgroundColor = "#33A033";
				oSuccess.style.display = "inline-block";
				oSuccess.style.padding = "0px "+Math.round(iScreenScale*0.8)+"px";
				oSuccess.style.borderRadius = Math.round(iScreenScale*0.6)+"px";
				oSuccess.style.color = "white";
				oSuccess.style.marginBottom = Math.round(iScreenScale*0.5) +"px";
				oSuccess.style.marginTop = Math.round(iScreenScale*0.5) +"px";
				oTd.appendChild(oSuccess);
			}

			var oIcons = document.createElement("div");
			oIcons.style.display = "flex";
			oIcons.style.alignItems = "center";
			oIcons.style.justifyContent = "center";
			oIcons.style.marginBottom = Math.round(iScreenScale/2)+"px";
			oIcons.style.gap = Math.round(iScreenScale/8)+"px";

			var oIconDifficulty = document.createElement("img");
			oIconDifficulty.src = "images/challenges/difficulty-"+ challenge.difficulty.level +".png";
			oIconDifficulty.alt = "D";
			oIconDifficulty.style.height = (iScreenScale*2.2) +"px";
			oIcons.appendChild(oIconDifficulty);

			var oSpan = document.createElement("span");
			oSpan.style.color = challenge.difficulty.color;
			oSpan.style.fontSize = Math.round(iScreenScale*1.7) +"px";
			oSpan.style.marginLeft = Math.round(iScreenScale*0.4)+"px";
			oSpan.innerHTML = " "+ challenge.difficulty.name;
			oIcons.appendChild(oSpan);
			
			oTd.appendChild(oIcons);

			if (challenge.winners.length) {
				var oIcons = document.createElement("div");
				oIcons.style.cursor = "help";
				var oIconWinners = document.createElement("img");
				if (!challenge.succeeded)
					oIcons.style.marginBottom = Math.round(iScreenScale*0.5) +"px";
				oIconWinners.src = "images/cups/cup1.png";
				oIconWinners.alt = "W";
				oIconWinners.style.width = (iScreenScale*2) +"px";
				oIcons.appendChild(oIconWinners);
				var oSpan = document.createElement("span");
				oSpan.style.color = "white";
				oSpan.style.fontSize = Math.round(iScreenScale*1.7) +"px";
				oSpan.style.position = "relative";
				oSpan.style.top = "-2px";
				oSpan.innerHTML = " "+ challenge.winners.length;
				var iconTitle = '<small style="color:#CFC">'+toLanguage("Succeeded by:", "Réussi par :")+'</small>';
				for (var j=0;j<challenge.winners.length;j++)
					iconTitle += '<br /><span style="color:#CFC;display:inline-block;margin-right:2px">\u2714</span>'+challenge.winners[j].nick;
				if (!oIcons.dataset) oIcons.dataset = {};
				oIcons.dataset.title = iconTitle;
				oIcons.appendChild(oSpan);
				var $fancyTitle;
				oIcons.onmouseover = function(e) {
					if ($fancyTitle) return;
					$fancyTitle = document.createElement("div");
					$fancyTitle.className = "ranking_activeplayertitle";
					$fancyTitle.innerHTML = this.dataset.title;
					$fancyTitle.style.position = "fixed";
					$fancyTitle.style.padding = Math.round(iScreenScale/2)+"px "+iScreenScale+"px";
					$fancyTitle.style.borderRadius = iScreenScale+"px";
					$fancyTitle.style.zIndex = 10;
					$fancyTitle.style.backgroundColor = "rgba(51,160,51, 0.95)";
					$fancyTitle.style.color = "white";
					$fancyTitle.style.fontSize = Math.round(iScreenScale*1.8) +"px";
					$fancyTitle.style.lineHeight = Math.round(iScreenScale*2) +"px";
					$fancyTitle.style.visibility = "hidden";
					$mkScreen.appendChild($fancyTitle);
					var rect = this.getBoundingClientRect();
					$fancyTitle.style.left = Math.round(rect.left + (this.scrollWidth-$fancyTitle.scrollWidth)/2)+"px";
					$fancyTitle.style.top = (rect.top + this.scrollHeight + 5)+"px";
					$fancyTitle.style.visibility = "visible";
				};
				oIcons.onmouseout = function() {
					if (!$fancyTitle) return;
					$mkScreen.removeChild($fancyTitle);
					$fancyTitle = undefined;
				};
				oTd.appendChild(oIcons);
			}

			function selectChallenge(challenge,trackId,trackType) {
				oScr.innerHTML = "";
				oContainers[0].removeChild(oScr);
				clSelected = challenge;
				clSelected.trackId = trackId;
				clSelected.trackType = trackType;
				localStorage.removeItem("itemset."+getItemMode());
				xhr("challengeTry.php", "challenge="+challenge.id, function(res) {
					if (!res)
						return false;
					try {
						res = JSON.parse(res);
					}
					catch (e) {
						return false;
					}
					clSelected.autoset = res;
					course = "";
					for (var k in res)
						window[k] = res[k];
					if (course)
						selectPlayerScreen(0);
					else
						selectMainPage();
					delete window.selectedPerso;
					showClSelectedPopup();
					return true;
				});
			}

			if (challenge.succeeded) {
				var oLink = document.createElement("a");
				oLink.href = "#null";
				oLink.innerHTML = toLanguage("Replay","Rejouer");
				oLink.style.color = "white";
				oLink.style.fontSize = Math.round(iScreenScale*1.7) +"px";
				(function(challenge,trackId,trackType) {
					oLink.onclick = function() {
						selectChallenge(challenge,trackId,trackType);
						return false;
					};
				})(challenge,cid,type);
				oTd.appendChild(oLink);
			}
			else {
				var oInput = document.createElement("input");
				oInput.type = "button";
				oInput.value = toLanguage("Take up", "Relever");
				oInput.style.width = (iScreenScale*11) +"px";
				oInput.style.fontSize = Math.round(iScreenScale*2.4) +"px";
				(function(challenge,trackId,trackType) {
					oInput.onclick = function() {
						selectChallenge(challenge,trackId,trackType);
					};
				})(challenge,cid,type);
				oTd.appendChild(oInput);
			}
			oTr.appendChild(oTd);
			oTable.appendChild(oTr);
		}

		oScroll.appendChild(oTable);
	}
	else {
		oScroll.style.textAlign = "center";
		var oDiv = document.createElement("div");
		oDiv.style.fontSize = (iScreenScale*3) +"px";
		oDiv.style.marginTop = (iScreenScale*3) +"px";
		oDiv.style.marginBottom = (iScreenScale*2) +"px";
		oDiv.style.marginLeft = "auto";
		oDiv.style.marginRight = "auto";
		oDiv.style.width = (iScreenScale*60) +"px";
		oDiv.style.color = "white";
		oDiv.innerHTML = toLanguage("This circuit has no challenges. Create some right now, it's fast and easy!", "Ce circuit ne comporte aucun défi. Créez-en dès maintenant, c'est facile et rapide !")
		oScroll.appendChild(oDiv);

		var oChallengeCreate = document.createElement("input");
		oChallengeCreate.type = "button";
		oChallengeCreate.style.fontSize = (iScreenScale*3) +"px";
		oChallengeCreate.style.paddingLeft = (iScreenScale*2) +"px";
		oChallengeCreate.style.paddingRight = (iScreenScale*2) +"px";
		oChallengeCreate.value = toLanguage("Go to challenge editor", "Accéder à l'éditeur de défis");
		oChallengeCreate.onclick = function() {
			openChallengeEditor();
		}
		oScroll.appendChild(oChallengeCreate);
	}

	oForm.appendChild(oScroll);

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
		selectMainPage();
	}
	oScr.appendChild(oPInput);

	if (aChallenge) {
		if (canManageChallenges) {
			var oPInput = document.createElement("input");
			oPInput.type = "button";
			oPInput.value = toLanguage("Manage challenges...", "Gérer les défis...");
			oPInput.style.fontSize = (2*iScreenScale)+"px";
			oPInput.style.position = "absolute";
			oPInput.style.right = (2*iScreenScale)+"px";
			oPInput.style.top = (35*iScreenScale)+"px";
			oPInput.onclick = function() {
				openChallengeEditor();
			}
			oScr.appendChild(oPInput);
		}
		if (clRewards.length) {
			var oLink = document.createElement("a");
			if (mainClId)
				oLink.href = "persoLocked.php?cl="+mainClId;
			else if (typeof commentType !== "undefined" && typeof commentCircuit !== "undefined")
				oLink.href = "persoLocked.php?cltype="+commentType+"&clrace="+commentCircuit;
			oLink.target = "_blank";
			oLink.style.color = "white";
			oLink.style.textDecoration = "none";
			oLink.onclick = function() {
				window.open(this.href,'persoLock','scrollbars=1, resizable=1, width=500, height=500');
				return false;
			}
			var oImg = document.createElement("img");
			oImg.src = "images/challenges/unlocking.png";
			oImg.alt = toLanguage("Unlocking characters", "Persos à débloquer");
			oImg.style.height = (2*iScreenScale) +"px";
			oImg.style.marginRight = Math.round(0.55*iScreenScale)+"px";
			oImg.style.position = "relative";
			oImg.style.top = Math.round(0.2*iScreenScale)+"px";
			oLink.appendChild(oImg);
			var nbUnlocked = 0;
			if (myCircuit)
				oLink.innerHTML += clRewards.length;
			else {
				for (var i=0;i<clRewards.length;i++) {
					if (clRewards[i].unlocked)
						nbUnlocked++;
				}
				oLink.innerHTML += nbUnlocked+"/"+clRewards.length;
			}
			oLink.style.fontSize = (2*iScreenScale)+"px";
			oLink.style.position = "absolute";
			oLink.style.right = ((canManageChallenges ? 22:2)*iScreenScale)+"px";
			oLink.style.top = (35*iScreenScale)+"px";
			if (!oLink.dataset)
				oLink.dataset = {};
			var remainingLocks = clRewards.length-nbUnlocked;
			var charsS = (remainingLocks>1) ? "s":"";
			if (remainingLocks <= 0) {
				oLink.dataset.title = toLanguage("All characters unlocked,<br />congratulations!","Tous les persos ont été<br />débloqués, félicitations !");
				oLink.style.color = "#0F8";
				oLink.style.fontWeight = "bold";
			}
			else if (nbUnlocked)
				oLink.dataset.title = toLanguage(remainingLocks, "Plus que " + remainingLocks) + " " + toLanguage("character"+charsS+" left to unlock", "perso"+charsS+" à débloquer");
			else
				oLink.dataset.title = remainingLocks + " " + toLanguage("character"+charsS+" to unlock", "perso"+charsS+" à débloquer");
			var $fancyTitle;
			oLink.onmouseover = function() {
				this.style.opacity = 0.7;
				if ($fancyTitle) return;
				$fancyTitle = document.createElement("div");
				$fancyTitle.className = "ranking_activeplayertitle";
				$fancyTitle.style.textAlign = "center";
				$fancyTitle.innerHTML = this.dataset.title;
				$fancyTitle.style.position = "fixed";
				$fancyTitle.style.padding = Math.round(iScreenScale/2)+"px "+iScreenScale+"px";
				$fancyTitle.style.borderRadius = iScreenScale+"px";
				$fancyTitle.style.zIndex = 10;
				$fancyTitle.style.backgroundColor = "rgba(102,153,160, 0.95)";
				$fancyTitle.style.color = "white";
				$fancyTitle.style.fontSize = Math.round(iScreenScale*1.8) +"px";
				$fancyTitle.style.lineHeight = Math.round(iScreenScale*2) +"px";
				$fancyTitle.style.visibility = "hidden";
				$mkScreen.appendChild($fancyTitle);
				var rect = this.getBoundingClientRect();
				$fancyTitle.style.left = Math.round(rect.left + (this.scrollWidth-$fancyTitle.scrollWidth)/2)+"px";
				$fancyTitle.style.top = (rect.top - $fancyTitle.scrollHeight - 5)+"px";
				$fancyTitle.style.visibility = "visible";
			}
			oLink.onmouseout = function() {
				this.style.opacity = "";
				if (!$fancyTitle) return;
				$mkScreen.removeChild($fancyTitle);
				$fancyTitle = undefined;
			}
			oScr.appendChild(oLink);
		}
	}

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
function addFancyTitle(options) {
	var $elt = options.elt;
	var $fancyTitle;
	var fancyInterval;
	$elt.onmouseover = function() {
		if ($fancyTitle) return;
		$elt.style.opacity = 0.9;
		$fancyTitle = document.createElement("div");
		$fancyTitle.className = "ranking_activeplayertitle";
		$fancyTitle.innerHTML = options.title;
		$fancyTitle.style.position = "fixed";
		$fancyTitle.style.padding = Math.round(iScreenScale/2)+"px "+iScreenScale+"px";
		$fancyTitle.style.borderRadius = iScreenScale+"px";
		$fancyTitle.style.zIndex = 10;
		$fancyTitle.style.color = "white";
		$fancyTitle.style.fontSize = Math.round(iScreenScale*1.8) +"px";
		$fancyTitle.style.lineHeight = Math.round(iScreenScale*2) +"px";
		$fancyTitle.style.visibility = "hidden";
		$mkScreen.appendChild($fancyTitle);
		if (options.style) {
			var rect = $elt.getBoundingClientRect();
			Object.assign($fancyTitle.style, options.style(rect));
		}
		$fancyTitle.style.visibility = "visible";

		clearInterval(fancyInterval);
		fancyInterval = setInterval(function() {
			if (!$fancyTitle) return;
			if (document.body.contains($elt)) return;
			$mkScreen.removeChild($fancyTitle);
			clearInterval(fancyInterval);
			$fancyTitle = undefined;
		}, 1000);

		if (options.onShow)
			options.onShow($fancyTitle);
	};
	$elt.onmouseout = function() {
		if (!$fancyTitle) return;
		$elt.style.opacity = "";
		$mkScreen.removeChild($fancyTitle);
		clearInterval(fancyInterval);
		$fancyTitle = undefined;
	};
}

function chooseRandMap() {
	if (page == "MK") {
		if (course != "BB")
			chooseWithin(0, NBCIRCUITS);
		else
			chooseWithin(NBCIRCUITS, 12);
	}
	else if (isSingle)
		choose(1);
	else if (isBattle) {
		if (isCup)
			chooseWithin(0, aAvailableMaps.length);
		else
			chooseWithin(NBCIRCUITS, 12);
	}
	else
		chooseWithin(0, NBCIRCUITS);
}
// Rule 4c: a course may only be played once per mogi. Ranked only for now.
function noRepeatTracks() {
	return isOnline && (typeof shareLink !== "undefined") && shareLink.options && !!shareLink.options.lounge;
}
var aLockedTracks = [];
function isTrackLocked(ref) {
	return aLockedTracks.indexOf(+ref) >= 0;
}
function isTrackUnavailable(ref) {
	return noRepeatTracks() && ((aTracksHist.indexOf(ref) >= 0) || isTrackLocked(ref));
}
function chooseWithin(min,range) {
	var max = min+range;
	var availableTracks = {};
	for (var i=min+1;i<=max;i++)
		availableTracks[i] = 1;
	for (var i=0;i<aTracksHist.length;i++)
		delete availableTracks[aTracksHist[i]];
	if (noRepeatTracks()) {
		for (var i=min+1;i<=max;i++) {
			if (isTrackLocked(i))
				delete availableTracks[i];
		}
	}
	availableTracks = Object.keys(availableTracks);
	if (!availableTracks.length && aTracksHist.length && !noRepeatTracks()) {
		aTracksHist = aTracksHist.slice(aTracksHist.length-Math.floor(range/2));
		return chooseWithin(min,range);
	}
	return choose(availableTracks[Math.floor(Math.random()*availableTracks.length)], true);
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
function selectMapScreen(opts) {
	if (exitIfRaceLimitReached())
		return;
	if (!opts) opts = {};
	if (typeof shareLink !== "undefined")
		bSelectedMirror = (shareLink.options && shareLink.options.mirror);
	if (isOnline) {
		setSRest();
		document.getElementById("waitrace").style.visibility = "visible";
		if (opts.racecountdown != null)
			document.getElementById("racecountdown").innerHTML = opts.racecountdown;
		announceRankedTrackVote();
	}
	if ((isCup&&!isMCups)) {
		selectRaceScreen(0);
		return;
	}
	else {
		if (clSelected && !opts.force) {
			switch (clSelected.trackType) {
			case "cup":
				var cupId = cupIDs.indexOf(clSelected.trackId);
				if (cupId !== -1) {
					selectRaceScreen(cupId*4);
					return;
				}
				break;
			case "track":
				var oMapId = aAvailableMaps.find(function(circuitId) {
					var m = oMaps[circuitId];
					var mId = (page === "CI") ? m.id:m.map;
					return (mId == clSelected.trackId);
				});
				if (oMapId) {
					var oMap = oMaps[oMapId];
					var cupId = Math.floor((oMap.ref-1)/4);
					selectRaceScreen(cupId*4);
					return;
				}
				break;
			}
		}
		if (typeof MK_DEV !== "undefined" && MK_DEV) mkDevLog("screen", {name: "cupSelect"});
		var oScr = document.createElement("div");
		var oStyle = oScr.style;

		var forceClic4 = true;

		oStyle.width = (iWidth*iScreenScale)+"px";
		oStyle.height = (iHeight*iScreenScale)+"px";
		oStyle.border = "solid 1px black";
		oStyle.backgroundColor = "black";

		if (course != "BB")
			oScr.appendChild(toTitle(toLanguage("Choose cup", "Choisissez la coupe"), 0.5));
		else
			oScr.appendChild(toTitle(toLanguage("Choose stage", "Choisissez une arène"), 0.5));

		var oPInput = document.createElement("input");
		oPInput.type = "button";
		oPInput.value = toLanguage("Back", "Retour");
		oPInput.style.fontSize = (2*iScreenScale)+"px";
		oPInput.style.position = "absolute";
		oPInput.style.left = (2*iScreenScale)+"px";
		if (!isOnline)
			oPInput.style.top = (35*iScreenScale)+"px";
		else
			oPInput.style.top = (30*iScreenScale)+"px";
		oPInput.onclick = function() {
			if (pause && !isOnline) {
				removeMenuMusic(false);
				quitter();
			}
			else {
				forceClic4 = false;
				hadInputDuringRace = true;
				clearMapScreen();
				if (isOnline)
					document.getElementById("waitrace").style.visibility = "hidden";
				chatting = false;
				hideSpectatorLink();
				selectGamersScreen();
			}
		}

		var oCupName = document.createElement("div");
		oCupName.style.position = "absolute";
		oCupName.style.zIndex = 20002;
		oCupName.style.top = Math.round(35.5 * iScreenScale - 6) +"px";
		oCupName.style.left = (25 * iScreenScale - 5) +"px";
		oCupName.style.width = (25 * iScreenScale + 6) +"px";
		oCupName.style.height = Math.round(3.9 * iScreenScale) +"px";
		oCupName.style.border = "solid 1px white";
		oCupName.style.color = "white";
		oCupName.style.backgroundColor = "black";
		oCupName.style.borderBottom = "none";
		oCupName.style.textAlign = "center";
		oCupName.style.display = "none";
		oCupName.style.flexDirection = "column";
		oCupName.style.justifyContent = "center";
		var oCupNameDiv = document.createElement("div");
		oCupNameDiv.style.maxHeight = Math.round(3.9 * iScreenScale) +"px";
		oCupNameDiv.style.overflow = "hidden";
		oCupName.appendChild(oCupNameDiv);
		oScr.appendChild(oCupName);

		oScr.appendChild(oPInput);
		if (course != "GP")
			oContainers[0].appendChild(oScr);

		document.getElementById("dMaps").style.top = 40 * iScreenScale +"px";
		document.getElementById("dMaps").style.left = (7 + 25*iScreenScale) +"px";
		document.getElementById("dMaps").style.width = (25 * iScreenScale) +"px";
		document.getElementById("dMaps").style.height = (10 * iScreenScale) +"px";

		function defileMaps(mScreenScale, fMap) {
			if (document.getElementById("maps") && document.getElementById("maps").alt == fMap) {
				if (fMap % 4 != 0)
					fMap++;
				else
					fMap -= 3;
				var dMaps = document.getElementById("dMaps");
				var oMapName = mapNameOf(mScreenScale, fMap-1);
				dMaps.appendChild(oMapName);
				document.getElementById("maps").alt = fMap;
				document.getElementById("maps").src = getMapSelectorSrc(fMap-1);
				setTimeout(function() {
					try {
						dMaps.removeChild(oMapName);
					} catch (e) {
						return;
					}
					defileMaps(mScreenScale, fMap);
				}, 1000);
			}
		}

		function clearMapScreen() {
			document.getElementById("dMaps").style.display = "none";
			document.getElementById("dMaps").innerHTML = "";
			oScr.innerHTML = "";
			oContainers[0].removeChild(oScr);
		}

		var coupes = ["champi", "etoile", "carapace", "carapacebleue", "speciale", "carapacerouge", "banane", "feuille", "megachampi", "eclair", "upchampi", "fireflower", "bobomb", "minichampi", "egg", "iceflower", "plume", "cloudchampi"];
		var nbcoupes;
		var cups_per_line = 6;
		if (course == "BB") {
			nbcoupes = (aAvailableMaps.length-NBCIRCUITS)/4;
			if (!isCup)
				coupes = ["snes","gba","ds"];
		}
		else
			nbcoupes = NBCIRCUITS/4;
		var nb_lines = Math.ceil(nbcoupes/cups_per_line);
		var nbCupInPage = nbcoupes;
		var beginPage = 0, endPage = nb_lines;
		var cupLines = cupOpts.lines;
		if (cupLines) {
			if (cupOpts.pages) {
				if (!opts.page) {
					opts.page = 0;
					if (opts.cup) {
						opts.cup /= 4;
						var cupLine = 0, cupLineTot = 0;
						while (cupLineTot+cupLines[cupLine] <= opts.cup) {
							cupLineTot += cupLines[cupLine];
							cupLine++;
						}
						while (cupOpts.pages[opts.page] <= cupLine)
							opts.page++;
						delete opts.cup;
					}
				}
				var cPage = opts.page;
				beginPage = (cPage>0) ? cupOpts.pages[cPage-1] : 0;
				endPage = (cPage<cupOpts.pages.length) ? cupOpts.pages[cPage] : cupLines.length;
				nbCupInPage = 0;
				for (var i=beginPage;i<endPage;i++)
					nbCupInPage += cupLines[i];
			}
			else
				endPage = cupLines.length;
			nb_lines = endPage - beginPage;
		}
		cups_per_line = Math.ceil(nbCupInPage/nb_lines);
		var max_cups_per_line = cups_per_line;
		if (cupLines) {
			max_cups_per_line = 0;
			for (var i=0;i<cupLines.length;i++)
				max_cups_per_line = Math.max(max_cups_per_line,cupLines[i]);
		}
		var cup_width = Math.min(Math.round(10.5/Math.pow(Math.max(nbCupInPage/5,nb_lines,0.5),0.6)),16/nb_lines,60/max_cups_per_line);
		var cup_margin_x = Math.min(4,20/max_cups_per_line), cup_margin_y = (4/nb_lines);
		var cup_offset_x = 1, cup_offset_y = 38;
		if (!isCup && (course == "BB")) {
			cup_width = Math.round(cup_width*1.5);
			cup_margin_x = Math.round(cup_margin_x*2);
			cup_offset_y -= 3;
		}
		var currentLine = 0, currentRow = 0;
		for (var i=0;i<nbcoupes;i++) {
			var cup_i, cup_j, cups_in_line;
			if (cupLines) {
				cups_in_line = cupLines[currentRow];
				cup_i = currentLine;
				cup_j = currentRow;
				currentLine++;
				if (currentLine >= cupLines[currentRow]) {
					currentLine = 0;
					currentRow++;
				}
			}
			else {
				cups_in_line = Math.min(cups_per_line, nbcoupes-(i-i%cups_per_line));
				cup_i = i%cups_per_line;
				cup_j = Math.floor(i/cups_per_line);
			}

			if (cup_j >= endPage) break;
			cup_j -= beginPage;
			if (cup_j < 0) continue;

			var oPImg = document.createElement("img");
			oPImg.className = "pixelated";

			oPImg.style.width = (cup_width * iScreenScale) + "px";
			oPImg.style.height = (cup_width * iScreenScale) + "px";
			oPImg.style.cursor = "pointer";
			oPImg.style.position = "absolute";
			var cup_x = ((iWidth+cup_margin_x+cup_offset_x)/2+((cup_i-cups_in_line/2)*(cup_width+cup_margin_x)));
			var cup_y = ((cup_margin_y+cup_offset_y)/2+((cup_j-nb_lines/2)*(cup_width+cup_margin_y)));
			oPImg.style.left = Math.round(cup_x*iScreenScale)+"px";
			oPImg.style.top = Math.round(cup_y*iScreenScale)+"px";
			if (cupOpts.icons) {
				if (typeof cupOpts.icons[i] === "number")
					oPImg.src = "images/cups/"+ coupes[cupOpts.icons[i]] +".gif";
				else {
					(function(cup_x,cup_y) {
						oPImg.onload = function() {
							if (this.naturalWidth > this.naturalHeight) {
								this.style.width = (cup_width * iScreenScale) + "px";
								this.style.top = Math.round((cup_y + cup_width*(1-this.naturalHeight/this.naturalWidth)/2)*iScreenScale)+"px";
								this.style.height = "auto";
							}
							else {
								this.style.width = "auto";
								this.style.height = (cup_width * iScreenScale) + "px";
								this.style.left = Math.round((cup_x + cup_width*(1-this.naturalWidth/this.naturalHeight)/2)*iScreenScale)+"px";
							}
						}
						oPImg.src = cupOpts.icons[i];
					})(cup_x,cup_y);
				}
			}
			else
				oPImg.src = "images/cups/"+ coupes[i%coupes.length] +".gif";

			if (course == "BB")
				oPImg.alt = i+(NBCIRCUITS/4);
			else
				oPImg.alt = i;

			var mScreenScale = iScreenScale;

			oPImg.onmouseover = function() {
				this.style.filter = 'brightness(0.5)';

				var oDefMap = new Image();
				oDefMap.src = getMapSelectorSrc(i);
				oDefMap.alt = this.alt*4+4;
				oDefMap.style.border = "double 4px white";
				oDefMap.style.width = "100%";
				oDefMap.style.height = "100%";
				oDefMap.className = "pixelated";
				if (bSelectedMirror)
					oDefMap.className += " mirrored";
				oDefMap.id = "maps";
				document.getElementById("dMaps").appendChild(oDefMap);

				document.getElementById("dMaps").style.display = "block";
				defileMaps(mScreenScale, this.alt*4+4);
				var cupPayload = cupPayloads[this.alt];
				if (cupPayload) {
					oCupNameDiv.innerHTML = "";
					var cupName = cupPayload.name;
					if (cupName) {
						var cupPrefix = cupPayload.prefix;
						if (cupPrefix) {
							var oCupPrefixSpan = document.createElement("span");
							oCupPrefixSpan.innerText = cupPrefix;
							oCupPrefixSpan.style.fontSize = "0.7em";
							oCupNameDiv.appendChild(oCupPrefixSpan);
						}
						var oCupNameSpan = document.createElement("span");
						oCupNameSpan.innerText = cupName;
						oCupNameDiv.appendChild(oCupNameSpan);

						var fullCupName = cupPrefix ? cupPrefix + cupName : cupName;
						var cupFS = Math.min(Math.max(8/Math.sqrt(fullCupName.length), 1.45), 3);
						oCupName.style.fontSize = Math.round(cupFS*iScreenScale) +"px";
						oCupName.style.display = "flex";
						oCupNameDiv.style.display = "flex";
						oCupNameDiv.style.alignItems = "center";
						oCupNameDiv.style.justifyContent = "center";
						oCupNameDiv.style.gap = "0.25em";
					}
				}
			}

			oPImg.onmouseout = function() {
				document.getElementById("dMaps").style.display = "none";
				document.getElementById("dMaps").innerHTML = "";
				oCupName.style.display = "none";
				this.style.filter = 'brightness(1)';
			}

			oPImg.onclick = function() {
				applyMulticupCupOpts(this.alt);
				clearMapScreen();
				hadInputDuringRace = true;
				selectRaceScreen(this.alt*4);
			}

			if (!isCup && (course == "BB")) {
				var labels = [toLanguage("SNES Stages", "Arènes SNES"), toLanguage("GBA Stages", "Arènes GBA"), toLanguage("DS Stages", "Arènes DS")];
				var oLabel = document.createElement("div");
				oLabel.style.position = "absolute"
				oLabel.style.left = Math.round((cup_x-cup_margin_x/2)*iScreenScale)+"px";
				oLabel.style.top = Math.round((cup_y+cup_width*0.9)*iScreenScale)+"px";
				oLabel.style.width = ((cup_width+cup_margin_x) * iScreenScale) + "px";
				oLabel.style.fontSize = (iScreenScale*3) +"px";
				oLabel.style.color = "white";
				oLabel.style.textAlign = "center";
				oLabel.innerHTML = labels[i];
				oScr.appendChild(oLabel);
			}

			oScr.appendChild(oPImg);

			if (course == "GP") {
				var iPtsGP = ptsGP.charAt(i)*1;
				if (iPtsGP) {
					var oCup = new Image();
					oCup.src = "images/cups/cup"+ (4-iPtsGP) +".png";
					oCup.style.width = Math.round(4*iScreenScale*cup_width/7) + "px";
					oCup.style.height = Math.round(4*iScreenScale*cup_width/7) + "px";
					oCup.style.position = "absolute"
					oCup.style.left = Math.round((cup_x+cup_width*4/7)*iScreenScale)+"px";
					oCup.style.top = Math.round((cup_y+cup_width*4/7)*iScreenScale)+"px";
					oCup.className = "pixelated";
					oScr.appendChild(oCup);
				}
			}
			else if (isMCups && !isOnline) {
				var mLink = document.createElement("a");
				mLink.style.position = "absolute";
				mLink.style.left = Math.round((cup_x+cup_width*5/7)*iScreenScale)+"px";
				mLink.style.top = Math.round((cup_y+cup_width*5/7)*iScreenScale)+"px";
				mLink.style.backgroundColor = "rgba(0,50,128, 0.5)";
				mLink.style.padding = "4px";
				mLink.style.borderRadius = "50%";
				mLink.href = "?cid="+cupIDs[i];
				mLink.title = toLanguage("Link to this cup", "Lien vers cette coupe");
				mLink.onmouseover = function() {
					this.style.backgroundColor = "rgba(0,102,153, 0.8)";
				}
				mLink.onmouseout = function() {
					this.style.backgroundColor = "rgba(0,50,128, 0.5)";
				}
				var iLink = document.createElement("img");
				iLink.src = "images/clink.png";
				iLink.style.width = Math.round(cup_width*iScreenScale*2/7) +"px";
				mLink.appendChild(iLink);
				oScr.appendChild(mLink);
			}
		}

		if (course == "VS" || course == "BB") {
			var oPInput = document.createElement("input");
			oPInput.type = "button";
			oPInput.value = toLanguage("Random", "Aléatoire");
			oPInput.style.fontSize = (3*iScreenScale)+"px";
			oPInput.style.position = "absolute";
			oPInput.style.left = (34*iScreenScale-10)+"px";
			oPInput.style.top = (30*iScreenScale)+"px";

			oPInput.onclick = function() {
				forceClic4 = false;
				hadInputDuringRace = true;
				clearMapScreen();
				chooseRandMap();
			};
			oScr.appendChild(oPInput);
		}
		else if (course == "GP")
			oContainers[0].appendChild(oScr);
		else if (course == "CM") {
			var oPInput = document.createElement("input");
			oPInput.type = "button";
			oPInput.value = toLanguage("Rankings", "Classement");
			oPInput.style.fontSize = (3*iScreenScale)+"px";
			oPInput.style.position = "absolute";
			oPInput.style.left = (33*iScreenScale-10)+"px";
			oPInput.style.top = (30*iScreenScale)+"px";
			oPInput.onclick = openRankings;
			oScr.appendChild(oPInput);
		}

		var paginationEnabled = cupOpts.pages && cupOpts.pages.length;
		showRaceCountIfRelevant(oScr, { paginationEnabled: paginationEnabled });

		if (paginationEnabled) {
			var oPrevInput = document.createElement("input");
			oPrevInput.type = "button";
			oPrevInput.value = "\u25C4";
			oPrevInput.style.fontSize = Math.round(2.5*iScreenScale)+"px";
			oPrevInput.style.position = "absolute";
			oPrevInput.style.left = (72*iScreenScale)+"px";
			oPrevInput.style.top = ((isOnline ? 31 : 34)*iScreenScale)+"px";
			oPrevInput.className = "disablable";
			oPrevInput.onclick = function() {
				opts.page--;
				clearMapScreen();
				selectMapScreen(opts);
			};
			oPrevInput.disabled = (opts.page <= 0);

			oScr.appendChild(oPrevInput);

			var oNextInput = document.createElement("input");
			oNextInput.type = "button";
			oNextInput.value = "\u25BA";
			oNextInput.style.fontSize = Math.round(2.5*iScreenScale)+"px";
			oNextInput.style.position = "absolute";
			oNextInput.style.left = (76*iScreenScale)+"px";
			oNextInput.style.top = ((isOnline ? 31 : 34)*iScreenScale)+"px";
			oNextInput.className = "disablable";
			oNextInput.onclick = function() {
				opts.page++;
				clearMapScreen();
				selectMapScreen(opts);
			};
			oNextInput.disabled = (opts.page >= cupOpts.pages.length);

			oScr.appendChild(oNextInput);
		}

		if (isOnline) {
			handleSpectatorLink(function() {
				forceClic4 = false;
				hadInputDuringRace = true;
				clearMapScreen();
			});

			setTimeout(function() {
				if (forceClic4) {
					if (!hadInputDuringRace) {
						var $spectatorLink = document.getElementById("enable-spectator-mode");
						if ($spectatorLink) {
							if (typeof MK_DEV !== "undefined" && MK_DEV) mkDevLog("afkSpectator", {});
							$spectatorLink.click();
							return;
						}
					}
					clearMapScreen();
					hadInputDuringRace = false;
					chooseRandMap();
				}
			}, document.getElementById("racecountdown").innerHTML*1000);
		}
	}

	updateMenuMusic(1);
}

function setMapSrc(oPImg,cup,i,src) {
	if (isCup) {
		setTimeout(function() {
			oPImg.src = src;
		}, 100*(i-cup));
	}
	else
		oPImg.src = src;
}

function rankingsLink(oMap) {
	var cc = getActualCc();
	switch (page) {
	case "MK":
		return "classement.php?map="+ oMap.map +"&cc="+ cc;
	case "CI":
		return "classement.php?circuit="+ oMap.id +"&cc="+ cc;
	case "MA":
		return "classement.php?draw="+ oMap.map +"&cc="+ cc;
	}
}
function globalRankingsLink() {
	var cc = getActualCc();
	if (isMCups)
		return "classement.php?mcup="+ nid +"&cc="+ cc;
	else {
		switch (page) {
		case "MK":
			return "classement.php?cc="+ cc;
		case "CI":
			return "classement.php"+ (isSingle ? "?circuit="+nid : "?scup="+nid) +"&cc="+ cc;
		case "MA":
			return "classement.php"+ (isSingle ? "?draw="+nid : "?ccup="+nid) +"&cc="+ cc;
		}
	}
}
function openRankings() {
	open(globalRankingsLink());
}
function exitCircuit() {
	var changeRace = document.getElementById("changeRace");
	var deleteRace = document.getElementById("deleteRace");
	if (changeRace && !deleteRace)
		changeRace.click();
	else
		document.location.href = "index.php";
}

function getRaceLimit() {
	if (isOnline && shareLink.options && shareLink.options.raceLimit)
		return +shareLink.options.raceLimit;
	return 0;
}

function goToLoungeResults() {
	window.onbeforeunload = undefined;
	document.location.href = "lounge.php?key=" + encodeURIComponent(shareLink.key);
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

function appendContainers() {
	for (var i=1;i<oContainers.length;i++)
		$mkScreen.appendChild(oContainers[i]);
}

function selectRaceScreen(cup) {
	if (exitIfRaceLimitReached())
		return;
	if (isOnline || (!isSingle && course != "GP")) {
		if (typeof MK_DEV !== "undefined" && MK_DEV) mkDevLog("screen", {name: "trackSelect", cup: cup});
		var oScr = document.createElement("div");
		var oStyle = oScr.style;

		var forceClic4 = true;

		oStyle.width = (iWidth*iScreenScale)+"px";
		oStyle.height = (iHeight*iScreenScale)+"px";
		oStyle.border = "solid 1px black";
		oStyle.backgroundColor = "black";

		oContainers[0].appendChild(oScr);

		if (course != "BB")
			oScr.appendChild(toTitle(toLanguage("Choose track", "Choisissez un circuit"), (isSingle?2.5:0.5)));
		else
			oScr.appendChild(toTitle(toLanguage("Choose stage", "Choisissez une arène"), (isSingle?2.5:0.5)));

		var oPInput = document.createElement("input");
		oPInput.type = "button";
		oPInput.value = toLanguage("Back", "Retour");
		oPInput.style.fontSize = (2*iScreenScale)+"px";
		oPInput.style.position = "absolute";
		oPInput.style.left = (2*iScreenScale)+"px";
		if (!isOnline)
			oPInput.style.top = (35*iScreenScale)+"px";
		else
			oPInput.style.top = (30*iScreenScale)+"px";
		oPInput.onclick = function() {
			forceClic4 = false;
			hadInputDuringRace = true;
			oScr.innerHTML = "";
			oContainers[0].removeChild(oScr);
			if (isOnline && isCup && !isMCups) {
				document.getElementById("waitrace").style.visibility = "hidden";
				chatting = false;
				hideSpectatorLink();
				selectPlayerScreen(0);
			}
			else {
				if (course != "BB") {
					if (isCup && !isMCups) {
						if (!pause)
							selectGamersScreen();
						else {
							removeMenuMusic(false);
							quitter();
						}
					}
					else
						selectMapScreen({force:true,cup:cup});
				}
				else if (!isCup || isMCups)
					selectMapScreen({force:true,cup:cup});
				else if (!pause) selectGamersScreen();
				else {removeMenuMusic(false);quitter();}
			}
		}
		oScr.appendChild(oPInput);

		var mScreenScale = iScreenScale;

		var trackSelected = clSelected && (clSelected.trackType === "track") ? clSelected.trackId : null;
		var divSelected;
		var lCup = isSingle ? cup+1:cup+4;
		for (var i=cup;i<lCup;i++) {
			var mDiv = document.createElement("div");
			mDiv.style.width = (25 * iScreenScale) + "px";
			mDiv.style.height = (10 * iScreenScale) + "px";
			mDiv.style.cursor = "pointer";
			mDiv.style.position = "absolute"
			var j = i - cup;
			if (isSingle) {
				mDiv.style.left = (iScreenScale*27)+"px";
				mDiv.style.top = (iScreenScale*15)+"px";
			}
			else {
				mDiv.style.left = (((iWidth-113)/2+(j-Math.floor(j/2)*2)*25+(j-Math.floor(j/2)*2))*iScreenScale)+iScreenScale*30+"px";
				mDiv.style.top = (10*iScreenScale)+11*iScreenScale*Math.floor(j/2)+"px";
			}
			mDiv.map = aAvailableMaps[i];
			mDiv.ref = i+1;
			if (isTrackUnavailable(mDiv.ref)) {
				mDiv.style.cursor = "default";
				mDiv.style.opacity = 0.35;
				if (isTrackLocked(mDiv.ref))
					mDiv.title = toLanguage("Not available in ranked for now", "Pas disponible en classé pour le moment");
				else
					mDiv.title = toLanguage("Already played in this mogi", "Déjà jouée dans ce mogi");
			}

			var oPImg = new Image();
			setMapSrc(oPImg, cup,i, getMapSelectorSrc(i));
			oPImg.style.width = "100%";
			oPImg.style.height = "100%";
			oPImg.style.border = "double 4px silver";
			oPImg.className = "pixelated";
			if (bSelectedMirror)
				oPImg.className += " mirrored";
			mDiv.appendChild(oPImg);

			mDiv.appendChild(mapNameOf(mScreenScale, i));
			if (isCup && !isOnline) {
				var mLink = document.createElement("a");
				mLink.style.position = "absolute";
				mLink.style.right = "-3px";
				mLink.style.top = "5px";
				mLink.style.backgroundColor = "rgba(0,50,128, 0.5)";
				mLink.style.padding = "4px";
				mLink.style.borderRadius = "50%";
				var iMap = oMaps[aAvailableMaps[i]];
				mLink.href = complete ? "?i="+iMap.map : "?id="+iMap.id;
				mLink.title = toLanguage("Link to this " + (isBattle ? "arena":"circuit"), "Lien vers " + (isBattle ? "cette arène":"ce circuit"));
				mLink.onclick = function(e) {
					e.stopPropagation();
				}
				mLink.onmouseover = function() {
					this.style.backgroundColor = "rgba(0,102,153, 0.8)";
				}
				mLink.onmouseout = function() {
					this.style.backgroundColor = "rgba(0,50,128, 0.5)";
				}
				mLink.dataset.noselect = "1";
				var iLink = document.createElement("img");
				iLink.src = "images/clink.png";
				iLink.style.width = (2*iScreenScale) +"px";
				mLink.appendChild(iLink);
				mDiv.appendChild(mLink);
			}

			mDiv.onclick = function() {
				if (isTrackUnavailable(this.ref))
					return;
				forceClic4 = false;
				hadInputDuringRace = true;
				oScr.innerHTML = "";
				oContainers[0].removeChild(oScr);
				if (!isOnline) {
					if (course != "CM") {
						appendContainers();
						resetGame(this.map);
					}
					else
						loadGhostScreen(this.map);
				}
				else
					choose(this.ref);
			}
			var oMap = oMaps[mDiv.map];
			var mId = (page === "CI") ? oMap.id : oMap.map;
			if (mId == trackSelected)
				divSelected = mDiv;
			oScr.appendChild(mDiv);
		}

		if (isCup && !isSingle && !isMCups) {
			var oPInput = document.createElement("input");
			oPInput.type = "button";
			if (course != "CM")
				oPInput.value = toLanguage("Random", "Aléatoire");
			else
				oPInput.value = toLanguage("Rankings", "Classement");
			oPInput.style.position = "absolute";
			if (!isOnline) {
				oPInput.style.fontSize = (3*iScreenScale)+"px";
				oPInput.style.left = (34*iScreenScale-10)+"px";
				oPInput.style.top = (34*iScreenScale)+"px";
			}
			else {
				oPInput.style.fontSize = (2*iScreenScale)+"px";
				oPInput.style.left = (67*iScreenScale)+"px";
				oPInput.style.top = (30*iScreenScale)+"px";
			}
			oPInput.onclick = function() {
				if (course != "CM") {
					forceClic4 = false;
					hadInputDuringRace = true;
					oScr.innerHTML = "";
					oContainers[0].removeChild(oScr);
					chooseRandMap();
				}
				else
					openRankings();
			}
			oScr.appendChild(oPInput);
		}

		showRaceCountIfRelevant(oScr);

		if (isOnline) {
			setSRest();
			handleSpectatorLink(function() {
				forceClic4 = false;
				hadInputDuringRace = true;
				oScr.innerHTML = "";
				oContainers[0].removeChild(oScr);
			});
			setTimeout(function() {
				if (forceClic4) {
					if (!hadInputDuringRace) {
						var $spectatorLink = document.getElementById("enable-spectator-mode");
						if ($spectatorLink) {
							if (typeof MK_DEV !== "undefined" && MK_DEV) mkDevLog("afkSpectator", {});
							$spectatorLink.click();
							return;
						}
					}
					oScr.innerHTML = "";
					oContainers[0].removeChild(oScr);
					hadInputDuringRace = false;
					chooseRandMap();
				}
			}, document.getElementById("racecountdown").innerHTML*1000);
		}

		if (divSelected) {
			divSelected.click();
			return;
		}
	}
	else {
		if (course == "GP") {
			if (cupOpts && cupOpts.gp && cupOpts.gp.difficulty != null)
				iDificulty = 4 + cupOpts.gp.difficulty * 0.5;
			else if (page != "MK")
				iDificulty = 5;
			else {
				var cupNb = Math.floor(cup/4)%5;
				if (cup < 40)
					iDificulty = Math.min(4.5+cupNb/7,5);
				else
					iDificulty = Math.min(4.6+cupNb/7,5);
			}
		}
		cup++;
		strMap = "map"+ cup;
		if (course == "CM") {
			loadGhostScreen(strMap);
			return;
		}
		appendContainers();
		resetGame(strMap);
		return;
	}

	updateMenuMusic(1);
}

