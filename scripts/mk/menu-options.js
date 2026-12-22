function privateGame(options) {
	var oScr = document.createElement("div");

	var oStyle = oScr.style;

	oStyle.width = (iWidth*iScreenScale)+"px";
	oStyle.height = (iHeight*iScreenScale)+"px";
	oStyle.border = "solid 1px black";
	oStyle.backgroundColor = "black";

	oScr.appendChild(toTitle(toLanguage("Private game", "Partie privée"), 0));

	var oDiv = document.createElement("div");
	oDiv.style.position = "absolute";
	oDiv.style.left = (iScreenScale*6) + "px";
	oDiv.style.top = (iScreenScale*12) + "px";
	oDiv.style.fontSize = Math.round(iScreenScale*2.5) + "px";
	oDiv.style.color = "#DFC";
	oDiv.innerHTML = language ? "The &quot;private game&quot; option allows you to play only with people you want.<br />The principle is simple: a private link is generated, you send this link to the concerned members, and you can start playing.":"L'option &quot;partie privée&quot; vous permet de jouer uniquement avec les personnes de votre choix.<br />Le principe est simple : un lien privé est généré, vous envoyez ce lien aux membres concernés, et vous pouvez commencer à jouer.";
	oScr.appendChild(oDiv);

	var oPInput = document.createElement("input");
	oPInput.type = "button";
	oPInput.value = toLanguage("Generate private link", "Générer un lien privé");
	oPInput.style.fontSize = (3*iScreenScale)+"px";
	oPInput.style.position = "absolute";
	oPInput.style.width = (35*iScreenScale)+"px";
	oPInput.style.left = (23*iScreenScale)+"px";
	oPInput.style.top = (28*iScreenScale)+"px";
	oPInput.onclick = function() {
		oScr.innerHTML = "";
		oContainers[0].removeChild(oScr);
		privateLink(options);
	}
	oScr.appendChild(oPInput);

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
		shareLink.options = null;
		selectPlayerScreen(0);
	}
	oScr.appendChild(oPInput);

	var oPInput = document.createElement("input");
	oPInput.type = "button";
	oPInput.value = toLanguage("Private game options...", "Options de la partie privée...");
	oPInput.style.fontSize = (2*iScreenScale)+"px";
	oPInput.style.position = "absolute";
	oPInput.style.left = (52*iScreenScale)+"px";
	oPInput.style.top = (35*iScreenScale)+"px";
	oPInput.onclick = function() {
		oScr.innerHTML = "";
		oContainers[0].removeChild(oScr);
		privateGameOptions(shareLink.options, function(newOptions) {
			if (newOptions) {
				shareLink.options = newOptions;
				options = newOptions;
			}
			privateGame(options);
		});
	}
	oScr.appendChild(oPInput);

	oContainers[0].appendChild(oScr);
}
function privateGameOptions(gameOptions, onProceed) {
	var oScr = document.createElement("div");

	var oStyle = oScr.style;

	oStyle.width = (iWidth*iScreenScale)+"px";
	oStyle.height = (iHeight*iScreenScale)+"px";
	oStyle.border = "solid 1px black";
	oStyle.backgroundColor = "black";

	var oTitle;
	if (isOnline)
		oTitle = toTitle(toLanguage("Private game options", "Options partie privée"), 0);
	else
		oTitle = toTitle(toLanguage("Online game options", "Options mode en ligne"), 0);
	oTitle.style.fontSize = (7*iScreenScale)+"px";
	oScr.appendChild(oTitle);

	var oForm = document.createElement("form");
	oForm.style.position = "absolute";
	oForm.style.left = "0px";
	oForm.style.top = (8*iScreenScale) +"px";
	oForm.style.width = (iWidth*iScreenScale) +"px";
	oForm.onsubmit = function(e) {
		e.preventDefault();
		var team = this.elements["option-teams"].checked ? 1:0;
		var manualTeams = this.elements["option-manualTeams"].checked ? 1:0;
		var friendlyFire = this.elements["option-friendlyFire"].checked ? 1:0;
		var nbTeams = +this.elements["option-nbTeams"].value;
		var teamOpts = JSON.parse(this.elements["option-teamOpts"].value);
		var friendly = this.elements["option-friendly"].checked ? 1:0;
		var localScore = +this.elements["option-localScore"].checked ? 1:0;
		if (!friendly)
			localScore = 0;
		var minPlayers = +this.elements["option-minPlayers"].value;
		var maxPlayers = +this.elements["option-maxPlayers"].value;
		var cc = parseInt(this.elements["option-cc"].value);
		var mirror = this.elements["option-cc"].value.endsWith("m");
		var itemDistrib = JSON.parse(this.elements["option-itemDistrib"].value);
		var ptDistrib = JSON.parse(this.elements["option-ptDistrib"].value);
		var cpu = this.elements["option-cpu"].checked ? 1:0;
		var cpuCount = +this.elements["option-cpuCount"].value;
		var cpuLevel = +this.elements["option-cpuLevel"].value;
		var cpuNames = this.elements["option-cpuNames"].dataset.value;
		if (cpuNames) cpuNames = JSON.parse(cpuNames);
		var cpuChars = this.elements["option-cpuChars"].dataset.value;
		if (cpuChars) cpuChars = JSON.parse(cpuChars);
		var timeTrial = this.elements["option-timeTrial"].checked ? 1:0;
		var noBumps = this.elements["option-noBumps"].checked ? 1:0;
		var noJump = this.elements["option-noJump"].checked ? 1:0;
		var noRd = this.elements["option-noRd"].checked ? 1:0;
		var doubleItems = this.elements["option-doubleItems"].checked ? 0:1;
		if (!team) {
			manualTeams = 0;
			teamOpts = 0;
			friendlyFire = 0;
		}
		if (timeTrial)
			noBumps = 0;
		if (!cpu) {
			cpuCount = defaultGameOptions.cpuCount;
			cpuLevel = defaultGameOptions.cpuLevel;
			cpuNames = defaultGameOptions.cpuNames;
			cpuChars = defaultGameOptions.cpuChars;
		}
		onProceed({
			team: team,
			manualTeams: manualTeams,
			friendlyFire: friendlyFire,
			nbTeams: nbTeams,
			teamOpts: teamOpts,
			friendly: friendly,
			localScore: localScore,
			minPlayers: minPlayers,
			maxPlayers: maxPlayers,
			cc: cc,
			mirror: mirror,
			itemDistrib: itemDistrib,
			ptDistrib: ptDistrib,
			cpu: cpu,
			cpuCount: cpuCount,
			cpuLevel: cpuLevel,
			cpuNames: cpuNames,
			cpuChars: cpuChars,
			timeTrial: timeTrial,
			noBumps: noBumps,
			noJump: noJump,
			noRd: noRd,
			doubleItems: doubleItems
		});
		oScr.innerHTML = "";
		oContainers[0].removeChild(oScr);
	};

	var oScroll = document.createElement("div");
	oScroll.style.height = Math.round(21*iScreenScale + 18) +"px";
	oScroll.style.overflow = "auto";

	var oTable = document.createElement("table");
	oTable.style.marginLeft = "auto";
	oTable.style.marginRight = "auto";

	var oTr = document.createElement("tr");
	var oTd = document.createElement("td");
	oTd.style.textAlign = "center";
	oTd.style.width = (iScreenScale*8) +"px";
	var oCheckbox = document.createElement("input");
	oCheckbox.style.transform = oCheckbox.style.WebkitTransform = oCheckbox.style.MozTransform = "scale("+ Math.round(iScreenScale/3) +")";
	oCheckbox.id = "option-teams";
	oCheckbox.name = "option-teams";
	oCheckbox.type = "checkbox";
	if (gameOptions && gameOptions.team)
		oCheckbox.checked = true;
	oCheckbox.onchange = function() {
		if (this.checked) {
			document.getElementById("option-manualTeams-ctn").style.display = "";
			if (isOnline) {
				document.getElementById("option-nbTeams-ctn").style.display = "";
				document.getElementById("option-friendlyFire-ctn").style.display = "";
			}
		}
		else {
			document.getElementById("option-manualTeams-ctn").style.display = "none";
			document.getElementById("option-nbTeams-ctn").style.display = "none";
			document.getElementById("option-friendlyFire-ctn").style.display = "none";
		}
	}
	oTd.appendChild(oCheckbox);
	oTr.appendChild(oTd);

	var oTd = document.createElement("td");
	var oLabel = document.createElement("label");
	oLabel.style.cursor = "pointer";
	oLabel.setAttribute("for", "option-teams");
	var oH1 = document.createElement("h1");
	oH1.style.fontSize = (3*iScreenScale) +"px";
	oH1.style.marginBottom = "0px";
	oH1.innerHTML = toLanguage("Team games","Parties par équipe");
	oLabel.appendChild(oH1);
	var oDiv = document.createElement("div");
	oDiv.style.fontSize = (2*iScreenScale) +"px";
	oDiv.style.color = "white";
	oDiv.innerHTML = toLanguage("If enabled, 2 teams are selected in each game. Your objective: defeat the opposing team.", "Si activé, 2 équipes sont sélectionnées à chaque partie. Votre objectif : vaincre l'équipe adverse.");
	oLabel.appendChild(oDiv);
	oTd.appendChild(oLabel);
	oTd.style.padding = Math.round(iScreenScale*1.5) +"px 0";
	oTr.appendChild(oTd);
	oTable.appendChild(oTr);

	var oTr = document.createElement("tr");
	oTr.id = "option-manualTeams-ctn";
	if (!gameOptions || !gameOptions.team)
		oTr.style.display = "none";
	var oTd = document.createElement("td");
	oTd.style.textAlign = "center";
	oTd.style.width = (iScreenScale*8) +"px";
	var oCheckbox = document.createElement("input");
	oCheckbox.style.position = "relative";
	oCheckbox.style.left = Math.round(iScreenScale*1.5) +"px";
	oCheckbox.style.transform = oCheckbox.style.WebkitTransform = oCheckbox.style.MozTransform = "scale("+ Math.round(iScreenScale/3) +")";
	oCheckbox.id = "option-manualTeams";
	oCheckbox.name = "option-manualTeams";
	oCheckbox.type = "checkbox";
	if (gameOptions && gameOptions.team && gameOptions.manualTeams)
		oCheckbox.checked = true;
	oTd.appendChild(oCheckbox);
	oTr.appendChild(oTd);

	var oTd = document.createElement("td");
	var oLabel = document.createElement("label");
	oLabel.style.cursor = "pointer";
	oLabel.style.display = "inline-block";
	oLabel.setAttribute("for", "option-manualTeams");
	var oH1 = document.createElement("h1");
	oH1.style.marginTop = 0;
	oH1.style.marginLeft = Math.round(iScreenScale*1.5) +"px";
	oH1.style.fontSize = (3*iScreenScale) +"px";
	oH1.style.marginBottom = "0px";
	oH1.innerHTML = toLanguage("Manual selection","Sélection manuelle");
	oLabel.appendChild(oH1);
	var oDiv = document.createElement("div");
	oDiv.style.paddingLeft = Math.round(iScreenScale*1.5) +"px";
	oDiv.style.fontSize = (2*iScreenScale) +"px";
	oDiv.style.color = "white";
	oDiv.innerHTML = toLanguage("If enabled, teams are selected manually at each game.", "Si activé, les équipes sont sélectionnées manuellement à chaque partie. Sinon, les équipes sont formées automatiquement en fonction du niveau de chaque joueur.");
	oLabel.appendChild(oDiv);
	oTd.appendChild(oLabel);
	oTr.appendChild(oTd);
	if (!isOnline) {
		var oTds = oTr.getElementsByTagName("td");
		for (var i=0;i<oTds.length;i++)
			oTds[i].style.paddingBottom = Math.round(iScreenScale*2) +"px";
	}
	oTable.appendChild(oTr);

	var oTr = document.createElement("tr");
	oTr.id = "option-nbTeams-ctn";
	if (!gameOptions || !gameOptions.team || !isOnline)
		oTr.style.display = "none";
	var oTd = document.createElement("td");
	oTd.setAttribute("colspan", 2);
	oTd.style.paddingLeft = iScreenScale +"px";
	oTd.style.paddingTop = Math.round(iScreenScale*0.5) +"px";
	oTd.style.paddingBottom = iScreenScale +"px";

	var cDiv = document.createElement("div");
	cDiv.style.display = "flex";
	cDiv.style.flexDirection = "row";
	cDiv.style.alignItems = "center";
	var tDiv = document.createElement("div");
	tDiv.style.paddingLeft = (iScreenScale*3) +"px";
	tDiv.style.paddingRight = (iScreenScale*3) +"px";
	var oLabel = document.createElement("label");
	oLabel.style.cursor = "pointer";
	oLabel.setAttribute("for", "option-nbTeams");

	var oH1 = document.createElement("h1");
	oH1.style.fontSize = (3*iScreenScale) +"px";
	oH1.innerHTML = toLanguage("Number of teams", "Nombre d'équipes");
	oH1.style.marginTop = "0px";
	oH1.style.marginBottom = "0px";
	oLabel.appendChild(oH1);
	tDiv.appendChild(oLabel);
	cDiv.appendChild(tDiv);

	var tDiv = document.createElement("div");
	tDiv.style.display = "inline-block";
	var oInput = document.createElement("input");
	oInput.id = "option-nbTeams";
	oInput.name = "option-nbTeams";
	oInput.type = "number";
	oInput.setAttribute("min", 2);
	oInput.setAttribute("max", 6);
	oInput.setAttribute("step", 1);
	oInput.setAttribute("required", true);
	oInput.style.backgroundColor = "#F6F6F6";
	oInput.style.width = (iScreenScale*6) +"px";
	if (gameOptions && gameOptions.nbTeams)
		oInput.value = gameOptions.nbTeams;
	else
		oInput.value = defaultGameOptions.nbTeams;
	oInput.style.fontSize = (iScreenScale*3) +"px";
	oInput.style.marginTop = Math.round(iScreenScale*0.5) +"px";
	oInput.onchange = function() {
		var nbTeams = parseInt(this.value);
		if (nbTeams < this.getAttribute("min")) {
			nbTeams = this.getAttribute("min");
			this.value = nbTeams;
		}
		else if (nbTeams > this.getAttribute("max")) {
			nbTeams = this.getAttribute("max");
			this.value = nbTeams;
		}
		var teamOpts = JSON.parse(document.getElementById("option-teamOpts").value);
		if (teamOpts) {
			teamOpts.length = nbTeams;
			var availableColors = [];
			for (var i=0;i<teamOpts.length;i++)
				availableColors.push(i);
			for (var i=0;i<teamOpts.length;i++) {
				if (teamOpts[i])
					availableColors.splice(availableColors.indexOf(teamOpts[i].color),1);
				else
					teamOpts[i] = {color:availableColors.shift()};
			}
		}
		document.getElementById("option-teamOpts").value = JSON.stringify(teamOpts);
	}
	tDiv.appendChild(oInput);

	var oTInput = document.createElement("input");
	oTInput.type = "hidden";
	oTInput.id = "option-teamOpts";
	oTInput.name = "option-teamOpts";
	if (gameOptions && gameOptions.teamOpts)
		oTInput.value = JSON.stringify(gameOptions.teamOpts);
	else
		oTInput.value = JSON.stringify(defaultGameOptions.teamOpts);
	tDiv.appendChild(oTInput);

	var oLink = document.createElement("a");
	oLink.innerHTML = toLanguage("Set teams color &amp; name...", "Couleur &amp; nom des équipes...");
	oLink.style.fontSize = (iScreenScale*2) +"px";
	oLink.style.marginLeft = Math.round(iScreenScale*2.5) +"px";
	oLink.style.color = "white";
	oLink.style.position = "relative";
	oLink.style.top = Math.round(-iScreenScale/2) +"px";
	oLink.href = "#null";
	oLink.onclick = function() {
		var nbTeams = parseInt(document.getElementById("option-nbTeams").value);
		var teamOpts = JSON.parse(document.getElementById("option-teamOpts").value);

		var oScr2 = document.createElement("form");
		oScr2.style.position = "absolute";
		oScr2.style.width = "100%";
		oScr2.style.height = "100%";
		oScr2.style.left = "0px";
		oScr2.style.top = "0px";
		oScr2.style.zIndex = 2;
		oScr2.style.backgroundColor = "#000";
		oScr2.onsubmit = function() {
			var teamOpts = [];
			var isDefault = true;
			for (var i=0;i<nbTeams;i++) {
				var teamOpt = {
					color: +this.elements["color"+i].value,
					name: this.elements["name"+i].value
				};
				if (teamOpt.color !== i)
					isDefault = false;
				if (teamOpt.name === oTeamColors.name[teamOpt.color])
					delete teamOpt.name;
				else
					isDefault = false;
				teamOpts.push(teamOpt);
			}
			if (isDefault)
				teamOpts = 0;
			document.getElementById("option-teamOpts").value = JSON.stringify(teamOpts);
			oScr.removeChild(oScr2);
			return false;
		}

		oScr2.appendChild(toTitle(toLanguage("Team options", "Option des équipes"), 0));

		var oTeamTableCtn = document.createElement("div");
		oTeamTableCtn.style.position = "absolute";
		oTeamTableCtn.style.width = "100%";
		oTeamTableCtn.style.top = (iScreenScale*(13-nbTeams)) +"px";
		oTeamTableCtn.style.textAlign = "center";

		var oTeamTable = document.createElement("div");
		oTeamTable.style.display = "inline-grid";
		oTeamTable.style.fontSize = (iScreenScale*3) +"px";
		oTeamTable.style.gridTemplateColumns = (iScreenScale*12)+"px "+(iScreenScale*12)+"px "+(iScreenScale*18)+"px";
		oTeamTable.style.gridColumnGap = (iScreenScale*3)+"px";
		oTeamTable.style.gridRowGap = Math.round(iScreenScale*(3-nbTeams*0.5))+"px";
		oTeamTable.style.marginTop = (iScreenScale*2) +"px";

		var oDivH = document.createElement("div");
		oTeamTable.appendChild(oDivH);

		var oDivH = document.createElement("div");
		oDivH.style.color = "white";
		oDivH.innerHTML = toLanguage("Color", "Couleur");
		oTeamTable.appendChild(oDivH);

		var oDivH = document.createElement("div");
		oDivH.style.color = "white";
		oDivH.innerHTML = toLanguage("Name", "Nom");
		oTeamTable.appendChild(oDivH);

		for (var i=0;i<nbTeams;i++) {
			(function(i) {
				var oDiv = document.createElement("div");
				oDiv.innerHTML = toLanguage("Team "+ (i+1), "Équipe "+ (i+1));
				oTeamTable.appendChild(oDiv);

				var teamOpt = teamOpts[i];
				if (!teamOpt)
					teamOpt = {color:i};

				var oSelect = document.createElement("select");
				oSelect.name = "color"+i;
				for (var j=0;j<oTeamColors.name.length;j++) {
					var oOption = document.createElement("option");
					oOption.value = j;
					oOption.innerHTML = oTeamColors.name[j];
					oOption.style.color = oTeamColors.light[j];
					if (teamOpt.color === j)
						oOption.selected = true;
					oSelect.appendChild(oOption);
				}
				oSelect.currentValue = oSelect.value;
				oSelect.onchange = function() {
					if (oInput.value === oTeamColors.name[oSelect.currentValue])
						oInput.value = oTeamColors.name[oSelect.value];
					oSelect.currentValue = oSelect.value;
					var allTeamsDifferent = true;
					for (var i=0;i<nbTeams;i++) {
						var oSelect2 = oScr2.elements["color"+i];
						if ((oSelect2 !== oSelect) && (oSelect2.value === oSelect.value)) {
							allTeamsDifferent = false;
							break;
						}
					}
					if (allTeamsDifferent) {
						oVInput.disabled = false;
						oVInput.style.opacity = 1;
						oVInput.style.cursor = "";
					}
					else {
						oVInput.disabled = true;
						oVInput.style.opacity = 0.4;
						oVInput.style.cursor = "not-allowed";
					}
				};
				oSelect.style.fontSize = (iScreenScale*2) +"px";
				oTeamTable.appendChild(oSelect);

				var oInput = document.createElement("input");
				oInput.name = "name"+i;
				oInput.type = "text";
				oInput.value = teamOpt.name || oTeamColors.name[oSelect.value];
				oInput.style.fontSize = (iScreenScale*2) +"px";
				oInput.required = true;
				oTeamTable.appendChild(oInput);
			})(i);
		}
		oTeamTableCtn.appendChild(oTeamTable);
		oScr2.appendChild(oTeamTableCtn);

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

		var oVInput = document.createElement("input");
		oVInput.style.position = "absolute";
		oVInput.style.right = (6*iScreenScale)+"px";
		oVInput.style.top = (34*iScreenScale+4)+"px";
		oVInput.type = "submit";
		oVInput.style.fontSize = (iScreenScale*3) +"px";
		oVInput.value = toLanguage("Confirm","Valider");
		oVInput.style.marginLeft = iScreenScale +"px";
		oScr2.appendChild(oVInput);

		oScr.appendChild(oScr2);
		return false;
	}
	tDiv.appendChild(oLink);

	cDiv.appendChild(tDiv);
	oTd.appendChild(cDiv);
	oTr.appendChild(oTd);
	oTable.appendChild(oTr);

	var oTr = document.createElement("tr");
	oTr.id = "option-friendlyFire-ctn";
	if (!gameOptions || !gameOptions.team)
		oTr.style.display = "none";
	var oTd = document.createElement("td");
	oTd.style.textAlign = "center";
	oTd.style.width = (iScreenScale*8) +"px";
	var oCheckbox = document.createElement("input");
	oCheckbox.style.position = "relative";
	oCheckbox.style.left = Math.round(iScreenScale*1.5) +"px";
	oCheckbox.style.transform = oCheckbox.style.WebkitTransform = oCheckbox.style.MozTransform = "scale("+ Math.round(iScreenScale/3) +")";
	oCheckbox.id = "option-friendlyFire";
	oCheckbox.name = "option-friendlyFire";
	oCheckbox.type = "checkbox";
	if (gameOptions && gameOptions.team && gameOptions.friendlyFire)
		oCheckbox.checked = true;
	oTd.appendChild(oCheckbox);
	oTr.appendChild(oTd);

	var oTd = document.createElement("td");
	var oLabel = document.createElement("label");
	oLabel.style.cursor = "pointer";
	oLabel.style.display = "inline-block";
	oLabel.setAttribute("for", "option-friendlyFire");
	var oH1 = document.createElement("h1");
	oH1.style.marginTop = 0;
	oH1.style.marginLeft = Math.round(iScreenScale*1.5) +"px";
	oH1.style.fontSize = (3*iScreenScale) +"px";
	oH1.style.marginBottom = "0px";
	oH1.innerHTML = toLanguage("Friendly fire","Friendly fire");
	oLabel.appendChild(oH1);
	var oDiv = document.createElement("div");
	oDiv.style.paddingLeft = Math.round(iScreenScale*1.5) +"px";
	oDiv.style.fontSize = (2*iScreenScale) +"px";
	oDiv.style.color = "white";
	oDiv.innerHTML = toLanguage("If enabled, your items can hit your teammates", "Si activé, vos objets peuvent toucher les joueurs de votre équipe");
	oLabel.appendChild(oDiv);
	oTd.appendChild(oLabel);
	oTr.appendChild(oTd);
	var oTds = oTr.getElementsByTagName("td");
	for (var i=0;i<oTds.length;i++)
		oTds[i].style.paddingBottom = Math.round(iScreenScale*2) +"px";
	oTable.appendChild(oTr);

	var oTr = document.createElement("tr");
	var oTd = document.createElement("td");
	oTd.style.textAlign = "center";
	oTd.style.width = (iScreenScale*8) +"px";
	var oCheckbox = document.createElement("input");
	oCheckbox.id = "option-friendly";
	oCheckbox.name = "option-friendly";
	oCheckbox.type = "checkbox";
	if (gameOptions && gameOptions.friendly)
		oCheckbox.checked = true;
	oCheckbox.onchange = function() {
		if (this.checked && isOnline)
			document.getElementById("option-localScore-ctn").style.display = "";
		else
			document.getElementById("option-localScore-ctn").style.display = "none";
	}
	oCheckbox.style.transform = oCheckbox.style.WebkitTransform = oCheckbox.style.MozTransform = "scale("+ Math.round(iScreenScale/3) +")";
	oTd.appendChild(oCheckbox);
	oTr.appendChild(oTd);

	var oTd = document.createElement("td");
	var oLabel = document.createElement("label");
	oLabel.style.cursor = "pointer";
	oLabel.setAttribute("for", "option-friendly");
	oTd.appendChild(oLabel);

	var oH1 = document.createElement("h1");
	oH1.style.fontSize = (3*iScreenScale) +"px";
	oH1.innerHTML = toLanguage("Friendly game", "Matchs amicaux");
	oH1.style.marginBottom = "0px";
	oLabel.appendChild(oH1);
	var oDiv = document.createElement("div");
	oDiv.style.fontSize = (2*iScreenScale) +"px";
	oDiv.style.color = "white";
	oDiv.innerHTML = toLanguage("If enabled, games won't make you win or lose points in the online mode.", "Si activé, les parties ne vous feront pas gagner ou perdre de points dans le mode en ligne.");
	oLabel.appendChild(oDiv);
	oTd.appendChild(oLabel);
	oTr.appendChild(oTd);
	oTable.appendChild(oTr);

	var oTr = document.createElement("tr");
	oTr.id = "option-localScore-ctn";
	if (!gameOptions || !gameOptions.friendly)
		oTr.style.display = "none";
	var oTd = document.createElement("td");
	oTd.style.textAlign = "center";
	oTd.style.width = (iScreenScale*8) +"px";
	var oCheckbox = document.createElement("input");
	oCheckbox.style.position = "relative";
	oCheckbox.style.left = Math.round(iScreenScale*1.5) +"px";
	oCheckbox.style.transform = oCheckbox.style.WebkitTransform = oCheckbox.style.MozTransform = "scale("+ Math.round(iScreenScale/3) +")";
	oCheckbox.id = "option-localScore";
	oCheckbox.name = "option-localScore";
	oCheckbox.type = "checkbox";
	if (gameOptions && gameOptions.friendly && gameOptions.localScore && isOnline)
		oCheckbox.checked = true;
	oCheckbox.onchange = function() {
		if (this.checked)
			document.getElementById("option-ptDistrib-ctn").style.display = "";
		else
			document.getElementById("option-ptDistrib-ctn").style.display = "none";
	}
	oTd.appendChild(oCheckbox);
	oTr.appendChild(oTd);

	var oTd = document.createElement("td");
	var oLabel = document.createElement("label");
	oLabel.style.cursor = "pointer";
	oLabel.style.display = "inline-block";
	oLabel.setAttribute("for", "option-localScore");
	var oH1 = document.createElement("h1");
	oH1.style.marginTop = 0;
	oH1.style.marginLeft = Math.round(iScreenScale*1.5) +"px";
	oH1.style.fontSize = (3*iScreenScale) +"px";
	oH1.style.marginBottom = "0px";
	oH1.innerHTML = toLanguage("Local scoring","Classement local");
	oLabel.appendChild(oH1);
	var oDiv = document.createElement("div");
	oDiv.style.paddingLeft = Math.round(iScreenScale*1.5) +"px";
	oDiv.style.fontSize = (2*iScreenScale) +"px";
	oDiv.style.color = "white";
	oDiv.innerHTML = toLanguage("If enabled, an ranking internal to this room will be calculated instead of the classic online mode ranking.", "Si activé, un classement interne à la partie privée sera calculé à la place du classement en ligne classique.");
	oLabel.appendChild(oDiv);
	oTd.appendChild(oLabel);
	oTd.style.paddingBottom = Math.round(iScreenScale*1.5) +"px";
	oTr.appendChild(oTd);
	oTable.appendChild(oTr);

	var oTr = document.createElement("tr");
	oTr.id = "option-ptDistrib-ctn";
	if (!gameOptions || !gameOptions.localScore)
		oTr.style.display = "none";
	var oTd = document.createElement("td");
	oTd.setAttribute("colspan", 2);
	oTd.style.paddingBottom = Math.round(iScreenScale*2) +"px";

	var cDiv = document.createElement("div");
	cDiv.style.display = "flex";
	cDiv.style.flexDirection = "row";
	cDiv.style.alignPts = "center";
	var tDiv = document.createElement("div");
	tDiv.style.paddingLeft = (iScreenScale*3) +"px";
	tDiv.style.paddingRight = (iScreenScale*3) +"px";
	var oLabel = document.createElement("label");
	oLabel.style.cursor = "pointer";
	oLabel.setAttribute("for", "option-ptDistrib");

	var oH1 = document.createElement("h1");
	oH1.style.fontSize = (3*iScreenScale) +"px";
	oH1.innerHTML = toLanguage("Point distribution", "Distribution des points");
	oH1.style.marginTop = "0px";
	oH1.style.marginLeft = Math.round(iScreenScale*1.5) +"px";
	oH1.style.marginBottom = "0px";
	oLabel.appendChild(oH1);
	tDiv.appendChild(oLabel);
	cDiv.appendChild(tDiv);

	var tDiv = document.createElement("div");
	tDiv.style.display = "inline-block";
	var oSelect = document.createElement("select");
	oSelect.id = "option-ptDistrib";
	oSelect.name = "option-ptDistrib";
	oSelect.style.backgroundColor = "black";
	oSelect.style.width = (iScreenScale*24) +"px";
	oSelect.style.fontSize = Math.round(iScreenScale*2.5) +"px";

	for (var i=0;i<ptDistributions.length;i++) {
		var oOption = document.createElement("option");
		oOption.value = i;
		oOption.innerHTML = ptDistributions[i].name;
		oSelect.appendChild(oOption);
	}
	for (var i=0;i<customPtDistrib.length;i++) {
		var oOption = document.createElement("option");
		oOption.value = JSON.stringify(customPtDistrib[i]);
		oOption.innerHTML = customPtDistrib[i].name;
		oSelect.appendChild(oOption);
	}
	if (gameOptions && gameOptions.ptDistrib) {
		var oValue = JSON.stringify(gameOptions.ptDistrib);
		oSelect.value = oValue;
		if (oSelect.value !== oValue) {
			var oOption = document.createElement("option");
			oOption.value = oValue;
			oOption.innerHTML = toLanguage("Custom", "Personnalisé");
			oSelect.insertBefore(oOption, oSelect.firstChild);
			oSelect.selectedIndex = 0;
		}
	}
	var oOption = document.createElement("option");
	oOption.value = -1;
	oOption.innerHTML = toLanguage("Custom...", "Personnalisé...");
	oSelect.appendChild(oOption);
	oSelect.currentValue = oSelect.value;
	oSelect.onchange = function() {
		if (this.value == -1) {
			this.value = this.currentValue;
			if (isNaN(this.currentValue))
				selectedPtDistrib = JSON.parse(this.currentValue);
			else
				selectedPtDistrib = ptDistributions[this.currentValue];
			var that = this;
			selectPtScreen(oScr, function(newDistribution) {
				var firstOption = that.querySelector("option");
				if (!isNaN(firstOption.value)) {
					firstOption = document.createElement("option");
					firstOption.innerHTML = toLanguage("Custom", "Personnalisé");
					that.insertBefore(firstOption, that.firstChild);
				}
				firstOption.value = JSON.stringify(newDistribution);
				that.selectedIndex = 0;
				that.currentValue = that.value;
			}, {
				value: getDefaultPointDistribution(6),
				untitled: true
			});
		}
		else
			this.currentValue = this.value;
	}
	tDiv.appendChild(oSelect);
	cDiv.appendChild(tDiv);
	oTd.appendChild(cDiv);
	oTr.appendChild(oTd);
	oTable.appendChild(oTr);

	var oTr = document.createElement("tr");
	if (!isOnline) oTr.style.display = "none";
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
	oLabel.setAttribute("for", "option-minPlayers");

	var oH1 = document.createElement("h1");
	oH1.style.fontSize = (3*iScreenScale) +"px";
	oH1.innerHTML = toLanguage("Minimum number of players", "Nombre de joueurs minimum");
	oH1.style.marginTop = iScreenScale +"px";
	oH1.style.marginBottom = "0px";
	oLabel.appendChild(oH1);
	var oDiv = document.createElement("div");
	oDiv.style.fontSize = (2*iScreenScale) +"px";
	oDiv.style.color = "white";
	oDiv.innerHTML = toLanguage("Minimum number of players before the game begins.", "Nombre minimum de joueurs pour que la partie commence");
	oLabel.appendChild(oDiv);
	tDiv.appendChild(oLabel);
	cDiv.appendChild(tDiv);

	var tDiv = document.createElement("div");
	tDiv.style.display = "inline-block";
	var oInput = document.createElement("input");
	oInput.id = "option-minPlayers";
	oInput.name = "option-minPlayers";
	oInput.type = "number";
	oInput.setAttribute("min", 2);
	oInput.setAttribute("max", 99);
	oInput.setAttribute("step", 1);
	oInput.setAttribute("required", true);
	oInput.style.backgroundColor = "#F6F6F6";
	oInput.style.width = (iScreenScale*6) +"px";
	if (gameOptions && gameOptions.minPlayers)
		oInput.value = gameOptions.minPlayers;
	else
		oInput.value = defaultGameOptions.minPlayers;
	oInput.style.fontSize = (iScreenScale*3) +"px";
	oInput.style.marginTop = Math.round(iScreenScale*1.5) +"px";
	tDiv.appendChild(oInput);
	cDiv.appendChild(tDiv);
	oTd.appendChild(cDiv);
	oTr.appendChild(oTd);
	oTable.appendChild(oTr);

	var oTr = document.createElement("tr");
	if (!isOnline) oTr.style.display = "none";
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
	oLabel.setAttribute("for", "option-maxPlayers");

	var oH1 = document.createElement("h1");
	oH1.style.fontSize = (3*iScreenScale) +"px";
	oH1.innerHTML = toLanguage("Maximum number of players", "Nombre de joueurs maximum");
	oH1.style.marginTop = iScreenScale +"px";
	oH1.style.marginBottom = "0px";
	oLabel.appendChild(oH1);
	var oDiv = document.createElement("div");
	oDiv.style.fontSize = (2*iScreenScale) +"px";
	oDiv.style.color = "white";
	oDiv.innerHTML = toLanguage("Maximum number of players that can join the game.", "Nombre maximum de joueurs qui peuvent rejoindre la partie");
	oLabel.appendChild(oDiv);
	tDiv.appendChild(oLabel);
	cDiv.appendChild(tDiv);

	var tDiv = document.createElement("div");
	tDiv.style.display = "inline-block";
	var oInput = document.createElement("input");
	oInput.id = "option-maxPlayers";
	oInput.name = "option-maxPlayers";
	oInput.type = "number";
	oInput.setAttribute("min", 2);
	oInput.setAttribute("max", 99);
	oInput.setAttribute("step", 1);
	oInput.setAttribute("required", true);
	oInput.style.backgroundColor = "#F6F6F6";
	oInput.style.width = (iScreenScale*6) +"px";
	if (gameOptions && gameOptions.maxPlayers)
		oInput.value = gameOptions.maxPlayers;
	else
		oInput.value = defaultGameOptions.maxPlayers;
	oInput.style.fontSize = (iScreenScale*3) +"px";
	oInput.style.marginTop = Math.round(iScreenScale*1.5) +"px";
	tDiv.appendChild(oInput);
	cDiv.appendChild(tDiv);
	oTd.appendChild(cDiv);
	oTr.appendChild(oTd);
	oTable.appendChild(oTr);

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
	oLabel.setAttribute("for", "option-cc");

	var oH1 = document.createElement("h1");
	oH1.style.fontSize = (3*iScreenScale) +"px";
	oH1.innerHTML = toLanguage("Class", "Cylindrée");
	oH1.style.marginTop = iScreenScale +"px";
	oH1.style.marginBottom = "0px";
	oLabel.appendChild(oH1);
	tDiv.appendChild(oLabel);
	cDiv.appendChild(tDiv);

	var tDiv = document.createElement("div");
	tDiv.style.display = "inline-block";
	var oSelect = document.createElement("select");
	oSelect.id = "option-cc";
	oSelect.name = "option-cc";
	oSelect.style.backgroundColor = "black";
	oSelect.style.width = (iScreenScale*12) +"px";
	oSelect.style.fontSize = Math.round(iScreenScale*2.5) +"px";
	oSelect.style.marginTop = Math.round(iScreenScale*1.5) +"px";

	function getCustomValueOrder(value) {
		return parseFloat(value.replace("m", ".5"));
	}
	function setCustomValue(oSelect, customValue, customMirror) {
		var oNewOption = document.createElement("option");
		var oNewValue = customValue + (customMirror ? "m":"");
		oNewOption.value = oNewValue;
		var oNewValueOrder = getCustomValueOrder(oNewValue);
		oNewOption.innerHTML = customValue+"cc"+ (customMirror ? toLanguage(" mirror"," miroir"):"");
		var oOptions = oSelect.getElementsByTagName("option");
		for (var i=0;i<oOptions.length;i++) {
			var oOption = oOptions[i];
			if (getCustomValueOrder(oOption.value) > oNewValueOrder) {
				oSelect.insertBefore(oNewOption, oOption);
				break;
			}
			else if (oOption.value == oNewOption.value) {
				oNewOption = oOption;
				break;
			}
		}
		if (!oNewOption.parentNode)
			oSelect.insertBefore(oNewOption, oOptions[oOptions.length-1]);
		oSelect.value = oNewValue;
	}

	var oClasses = [50,100,150,150,200];
	var oMirrors = [false,false,false,true,false];
	if (!isOnline) {
		oClasses = [150,150,200];
		oMirrors = [false,true,false];
	}
	var isSelectedCc = false;
	var gameCc = 150;
	if (gameOptions && gameOptions.cc)
		gameCc = gameOptions.cc;
	var gameMirror = false;
	if (gameOptions && gameOptions.mirror)
		gameMirror = true;
	for (var i=0;i<oClasses.length;i++) {
		var oClass = oClasses[i];
		var oMirror = oMirrors[i];
		var oOption = document.createElement("option");
		oOption.value = oClass+(oMirror ? "m":"");
		oOption.innerHTML = oClass+"cc"+ (oMirror ? toLanguage(" mirror", " miroir") : "");
		if ((gameCc == oClass) && (gameMirror == oMirror)) {
			oOption.setAttribute("selected", true);
			isSelectedCc = true;
		}
		oSelect.appendChild(oOption);
	}
	if (isOnline) {
		var oOption = document.createElement("option");
		oOption.value = -1;
		oOption.innerHTML = toLanguage("More...", "Plus...");
		oSelect.appendChild(oOption);
		if (!isSelectedCc)
			setCustomValue(oSelect, gameCc, gameMirror);
		oSelect.currentValue = oSelect.value;
		oSelect.onchange = function() {
			handleCcSelectChange(this,oScr, function(oSelect, customNb,customMirror) {
				setCustomValue(oSelect, customNb,customMirror);
			});
		}
	}
	tDiv.appendChild(oSelect);
	cDiv.appendChild(tDiv);
	oTd.appendChild(cDiv);
	oTr.appendChild(oTd);
	oTable.appendChild(oTr);

	var oTr = document.createElement("tr");
	if (!isOnline) oTr.style.display = "none";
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
	oH1.style.fontSize = (3*iScreenScale) +"px";
	oH1.innerHTML = toLanguage("Item distribution", "Distribution des objets");
	oH1.style.marginTop = iScreenScale +"px";
	oH1.style.marginBottom = "0px";
	oLabel.appendChild(oH1);
	tDiv.appendChild(oLabel);
	cDiv.appendChild(tDiv);

	var tDiv = document.createElement("div");
	tDiv.style.display = "inline-block";
	var oSelect = document.createElement("select");
	oSelect.id = "option-itemDistrib";
	oSelect.name = "option-itemDistrib";
	oSelect.style.backgroundColor = "black";
	oSelect.style.width = (iScreenScale*24) +"px";
	oSelect.style.fontSize = Math.round(iScreenScale*2.5) +"px";
	oSelect.style.marginTop = Math.round(iScreenScale*1.5) +"px";

	var itemMode = getItemMode();
	for (var i=0;i<itemDistributions[itemMode].length;i++) {
		var oOption = document.createElement("option");
		oOption.value = i;
		oOption.innerHTML = itemDistributions[itemMode][i].name;
		oSelect.appendChild(oOption);
	}
	for (var i=0;i<customItemDistrib[itemMode].length;i++) {
		var oOption = document.createElement("option");
		oOption.value = JSON.stringify(customItemDistrib[itemMode][i]);
		oOption.innerHTML = customItemDistrib[itemMode][i].name;
		oSelect.appendChild(oOption);
	}
	if (gameOptions && gameOptions.itemDistrib) {
		var oValue = JSON.stringify(gameOptions.itemDistrib);
		oSelect.value = oValue;
		if (oSelect.value !== oValue) {
			var oOption = document.createElement("option");
			oOption.value = oValue;
			oOption.innerHTML = toLanguage("Custom", "Personnalisé");
			oSelect.insertBefore(oOption, oSelect.firstChild);
			oSelect.selectedIndex = 0;
		}
	}
	var oOption = document.createElement("option");
	oOption.value = -1;
	oOption.innerHTML = toLanguage("Custom...", "Personnalisé...");
	oSelect.appendChild(oOption);
	oSelect.currentValue = oSelect.value;
	oSelect.onchange = function() {
		if (this.value == -1) {
			this.value = this.currentValue;
			if (isNaN(this.currentValue))
				selectedItemDistrib = JSON.parse(this.currentValue);
			else
				selectedItemDistrib = itemDistributions[itemMode][this.currentValue];
			var itemDistribOptions;
			if (selectedItemDistrib.value)
				itemDistribOptions = Object.assign({}, selectedItemDistrib, {untitled: true});
			var that = this;
			selectItemScreen(oScr, function(newDistribution) {
				var firstOption = that.querySelector("option");
				if (!isNaN(firstOption.value)) {
					firstOption = document.createElement("option");
					firstOption.innerHTML = toLanguage("Custom", "Personnalisé");
					that.insertBefore(firstOption, that.firstChild);
				}
				firstOption.value = JSON.stringify(newDistribution);
				that.selectedIndex = 0;
				that.currentValue = that.value;
			}, itemDistribOptions);
		}
		else
			this.currentValue = this.value;
	}
	tDiv.appendChild(oSelect);
	cDiv.appendChild(tDiv);
	oTd.appendChild(cDiv);
	oTr.appendChild(oTd);
	oTable.appendChild(oTr);

	var oTr = document.createElement("tr");
	oTr.id = "option-doubleItems-ctn";
	if (!isOnline)
		oTr.style.display = "none";
	var oTd = document.createElement("td");
	oTd.style.textAlign = "center";
	oTd.style.width = (iScreenScale*8) +"px";
	var oCheckbox = document.createElement("input");
	oCheckbox.style.transform = oCheckbox.style.WebkitTransform = oCheckbox.style.MozTransform = "scale("+ Math.round(iScreenScale/3) +")";
	oCheckbox.id = "option-doubleItems";
	oCheckbox.name = "option-doubleItems";
	oCheckbox.type = "checkbox";
	if (gameOptions && gameOptions.doubleItems == 0)
		oCheckbox.checked = true;
	oTd.appendChild(oCheckbox);
	oTr.appendChild(oTd);

	var oTd = document.createElement("td");
	var oLabel = document.createElement("label");
	oLabel.style.cursor = "pointer";
	oLabel.setAttribute("for", "option-doubleItems");
	var oH1 = document.createElement("h1");
	oH1.style.fontSize = (3*iScreenScale) +"px";
	oH1.style.marginBottom = "0px";
	oH1.innerHTML = toLanguage("Disable double items", "Désactiver les double objets");
	oLabel.appendChild(oH1);
	var oDiv = document.createElement("div");
	oDiv.style.fontSize = (2*iScreenScale) +"px";
	oDiv.style.color = "white";
	oDiv.innerHTML = toLanguage("If checked, you can only hold one item in reserve", "Si coché, vous ne pouvez garder qu'un seul objet en réserve");
	oLabel.appendChild(oDiv);
	oTd.appendChild(oLabel);
	oTd.style.padding = Math.round(iScreenScale*1.5) +"px 0";
	oTr.appendChild(oTd);
	oTable.appendChild(oTr);

	var oTr = document.createElement("tr");
	if (!isOnline) oTr.style.display = "none";
	var oTd = document.createElement("td");
	oTd.style.textAlign = "center";
	oTd.style.width = (iScreenScale*8) +"px";
	var oCheckbox = document.createElement("input");
	oCheckbox.style.transform = oCheckbox.style.WebkitTransform = oCheckbox.style.MozTransform = "scale("+ Math.round(iScreenScale/3) +")";
	oCheckbox.id = "option-cpu";
	oCheckbox.name = "option-cpu";
	oCheckbox.type = "checkbox";
	if (gameOptions && gameOptions.cpu)
		oCheckbox.checked = true;
	oCheckbox.onchange = function() {
		if (this.checked) {
			document.getElementById("option-cpuCount-ctn").style.display = "";
			if (!isBattle)
				document.getElementById("option-cpuLevel-ctn").style.display = "";
			document.getElementById("option-cpuNames-ctn").style.display = "";
			document.getElementById("option-cpuChars-ctn").style.display = "";
			var $cpuCount = document.getElementById("option-cpuCount");
			$cpuCount.value = Math.max($cpuCount.value,3);
			var oTr = this.parentNode.parentNode;
			setTimeout(function() {
				$cpuCount.select();
				oScroll.scrollTop = oTr.offsetTop;
			}, 1);
		}
		else {
			document.getElementById("option-cpuCount-ctn").style.display = "none";
			document.getElementById("option-cpuLevel-ctn").style.display = "none";
			document.getElementById("option-cpuNames-ctn").style.display = "none";
			document.getElementById("option-cpuChars-ctn").style.display = "none";
		}
	}
	oTd.appendChild(oCheckbox);
	oTr.appendChild(oTd);

	var oTd = document.createElement("td");
	var oLabel = document.createElement("label");
	oLabel.style.cursor = "pointer";
	oLabel.setAttribute("for", "option-cpu");
	var oH1 = document.createElement("h1");
	oH1.style.fontSize = (3*iScreenScale) +"px";
	oH1.style.marginBottom = "0px";
	oH1.innerHTML = toLanguage("Add CPUs","Ajouter des ordis");
	oLabel.appendChild(oH1);
	var oDiv = document.createElement("div");
	oDiv.style.fontSize = (2*iScreenScale) +"px";
	oDiv.style.color = "white";
	oDiv.innerHTML = toLanguage("If enabled, bots will be added to the game if there is not enough players", "Si activé, des bots seront ajoutés à la partie s'il n'y a pas assez de joueurs");
	oLabel.appendChild(oDiv);
	oTd.appendChild(oLabel);
	oTd.style.padding = Math.round(iScreenScale*1.5) +"px 0";
	oTr.appendChild(oTd);
	oTable.appendChild(oTr);

	var oTr = document.createElement("tr");
	oTr.id = "option-cpuCount-ctn";
	if (!gameOptions || !gameOptions.cpu)
		oTr.style.display = "none";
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
	oLabel.setAttribute("for", "option-cpuCount");

	var oH1 = document.createElement("h1");
	oH1.style.marginLeft = Math.round(iScreenScale*1.5) +"px";
	oH1.style.fontSize = (3*iScreenScale) +"px";
	oH1.innerHTML = toLanguage("Total number of participants", "Nombre total de participants");
	oH1.style.marginTop = iScreenScale +"px";
	oH1.style.marginBottom = "0px";
	oLabel.appendChild(oH1);
	var oDiv = document.createElement("div");
	oDiv.style.paddingLeft = Math.round(iScreenScale*1.5) +"px";
	oDiv.style.fontSize = (2*iScreenScale) +"px";
	oDiv.style.color = "white";
	oDiv.innerHTML = toLanguage("If there isn't enough players, bots will be added to match the specified number of participants", "S'il n'y a pas assez de joueurs, des bots seront ajoutés pour matcher le nombre de participants spécifié");
	oLabel.appendChild(oDiv);
	tDiv.appendChild(oLabel);
	cDiv.appendChild(tDiv);

	var tDiv = document.createElement("div");
	tDiv.style.display = "inline-block";
	tDiv.style.marginRight = (iScreenScale*3) +"px";
	var oInput = document.createElement("input");
	oInput.id = "option-cpuCount";
	oInput.name = "option-cpuCount";
	oInput.type = "number";
	oInput.setAttribute("min", 2);
	oInput.setAttribute("max", 12);
	oInput.setAttribute("step", 1);
	oInput.setAttribute("required", true);
	oInput.style.backgroundColor = "#F6F6F6";
	oInput.style.width = (iScreenScale*6) +"px";
	if (gameOptions && gameOptions.cpuCount)
		oInput.value = gameOptions.cpuCount;
	else
		oInput.value = defaultGameOptions.cpuCount;
	oInput.style.fontSize = (iScreenScale*3) +"px";
	oInput.style.marginTop = Math.round(iScreenScale*1.5) +"px";
	tDiv.appendChild(oInput);
	cDiv.appendChild(tDiv);
	oTd.appendChild(cDiv);
	oTr.appendChild(oTd);
	oTable.appendChild(oTr);

	var oTr = document.createElement("tr");
	oTr.id = "option-cpuLevel-ctn";
	if (!gameOptions || !gameOptions.cpu || isBattle)
		oTr.style.display = "none";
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
	oLabel.setAttribute("for", "option-cpuLevel");

	var oH1 = document.createElement("h1");
	oH1.style.fontSize = (3*iScreenScale) +"px";
	oH1.innerHTML = toLanguage("CPU difficulty", "Difficulté des ordis");
	oH1.style.marginLeft = Math.round(iScreenScale*1.5) +"px";
	oH1.style.marginTop = iScreenScale +"px";
	oH1.style.marginBottom = "0px";
	oLabel.appendChild(oH1);
	tDiv.appendChild(oLabel);
	cDiv.appendChild(tDiv);

	var tDiv = document.createElement("div");
	tDiv.style.display = "inline-block";
	var oSelect = document.createElement("select");
	oSelect.id = "option-cpuLevel";
	oSelect.name = "option-cpuLevel";
	oSelect.style.backgroundColor = "black";
	oSelect.style.width = (iScreenScale*14) +"px";
	oSelect.style.fontSize = Math.round(iScreenScale*2.5) +"px";
	oSelect.style.marginTop = Math.round(iScreenScale*1.5) +"px";

	var iDifficulties = [toLanguage("Impossible", "Impossible"), toLanguage("Extreme", "Extrême"), toLanguage("Difficult", "Difficile"), toLanguage("Medium", "Moyen"), toLanguage("Easy", "Facile")];
	for (var i=0;i<iDifficulties.length;i++) {
		var oOption = document.createElement("option");
		oOption.value = i-2;
		oOption.innerHTML = iDifficulties[i];
		oSelect.appendChild(oOption);
	}
	if (gameOptions && gameOptions.cpuLevel)
		oSelect.value = gameOptions.cpuLevel;
	else
		oSelect.value = 0;

	tDiv.appendChild(oSelect);
	cDiv.appendChild(tDiv);
	oTd.appendChild(cDiv);
	oTr.appendChild(oTd);
	oTable.appendChild(oTr);

	var oTr = document.createElement("tr");
	oTr.id = "option-cpuNames-ctn";
	if (!gameOptions || !gameOptions.cpu)
		oTr.style.display = "none";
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
	oLabel.setAttribute("for", "option-cpuNames");

	var oH1 = document.createElement("h1");
	oH1.style.fontSize = (3*iScreenScale) +"px";
	oH1.innerHTML = toLanguage("CPU names", "Noms des ordis");
	oH1.style.marginLeft = Math.round(iScreenScale*1.5) +"px";
	oH1.style.marginTop = iScreenScale +"px";
	oH1.style.marginBottom = "0px";
	oLabel.appendChild(oH1);
	tDiv.appendChild(oLabel);
	cDiv.appendChild(tDiv);

	var tDiv = document.createElement("div");
	tDiv.style.display = "inline-block";
	var oButton = document.createElement("input");
	oButton.type = "button";
	oButton.id = "option-cpuNames";
	oButton.name = "option-cpuNames";
	oButton.value = toLanguage("Set...", "Spécifier...");
	oButton.style.backgroundColor = "black";
	oButton.style.width = (iScreenScale*14) +"px";
	oButton.style.padding = Math.round(iScreenScale*0.2) +"px " + Math.round(iScreenScale*1) + "px";
	oButton.style.fontSize = Math.round(iScreenScale*2) +"px";
	oButton.style.marginTop = Math.round(iScreenScale*1.5) +"px";
	if (gameOptions && gameOptions.cpuNames)
		oButton.dataset.value = JSON.stringify(gameOptions.cpuNames);
	oButton.onclick = function() {
		var cpuCount = +this.form.elements["option-cpuCount"].value;
		if (cpuCount > 2) {
			var that = this;
			var initialValue = this.dataset.value ? JSON.parse(this.dataset.value) : [];
			selectCpuNamesScreen(oScr, function(value) {
				that.dataset.value = JSON.stringify(value);
			}, {
				names: initialValue,
				count: cpuCount-2,
			});
		}
	}

	tDiv.appendChild(oButton);
	cDiv.appendChild(tDiv);
	oTd.appendChild(cDiv);
	oTr.appendChild(oTd);
	oTable.appendChild(oTr);

	var oTr = document.createElement("tr");
	oTr.id = "option-cpuChars-ctn";
	if (!gameOptions || !gameOptions.cpu)
		oTr.style.display = "none";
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
	oLabel.setAttribute("for", "option-cpuChars");

	var oH1 = document.createElement("h1");
	oH1.style.fontSize = (3*iScreenScale) +"px";
	oH1.innerHTML = toLanguage("CPU characters", "Persos des ordis");
	oH1.style.marginLeft = Math.round(iScreenScale*1.5) +"px";
	oH1.style.marginTop = iScreenScale +"px";
	oH1.style.marginBottom = "0px";
	oLabel.appendChild(oH1);
	tDiv.appendChild(oLabel);
	cDiv.appendChild(tDiv);

	var tDiv = document.createElement("div");
	tDiv.style.display = "inline-block";
	var oButton = document.createElement("input");
	oButton.type = "button";
	oButton.id = "option-cpuChars";
	oButton.name = "option-cpuChars";
	oButton.value = toLanguage("Set...", "Spécifier...");
	oButton.style.backgroundColor = "black";
	oButton.style.width = (iScreenScale*14) +"px";
	oButton.style.padding = Math.round(iScreenScale*0.2) +"px " + Math.round(iScreenScale*1) + "px";
	oButton.style.fontSize = Math.round(iScreenScale*2) +"px";
	oButton.style.marginTop = Math.round(iScreenScale*1.5) +"px";
	if (gameOptions && gameOptions.cpuChars)
		oButton.dataset.value = JSON.stringify(gameOptions.cpuChars);
	oButton.loadCpuChars = function(data) {
		if (data)
			this.dataset.value = JSON.stringify(data);
		oScr.style.visibility = "";
	}
	oButton.onclick = function() {
		var cpuCount = +this.form.elements["option-cpuCount"].value;
		if (cpuCount > 2) {
			this.dataset.cpuChars = 1;
			oScr.style.visibility = "hidden";
			selectPlayerScreen(2,false,cpuCount);
		}
	}

	tDiv.appendChild(oButton);
	cDiv.appendChild(tDiv);
	oTd.appendChild(cDiv);
	oTr.appendChild(oTd);
	oTable.appendChild(oTr);

	var oTr = document.createElement("tr");
	var oTd = document.createElement("td");
	oTd.style.textAlign = "center";
	oTd.style.width = (iScreenScale*8) +"px";
	var oCheckbox = document.createElement("input");
	oCheckbox.style.transform = oCheckbox.style.WebkitTransform = oCheckbox.style.MozTransform = "scale("+ Math.round(iScreenScale/3) +")";
	oCheckbox.id = "option-timeTrial";
	oCheckbox.name = "option-timeTrial";
	oCheckbox.type = "checkbox";
	if (gameOptions && gameOptions.timeTrial)
		oCheckbox.checked = true;
	if (!isOnline || isBattle)
		oTr.style.display = "none";
	else {
		oCheckbox.onclick = function() {
			document.getElementById("option-noBumps-ctn").style.display = this.checked ? "none":"";
		};
		(function(cb) {
			setTimeout(function() {
				cb.onclick();
			}, 1);
		})(oCheckbox);
	}
	oTd.appendChild(oCheckbox);
	oTr.appendChild(oTd);

	var oTd = document.createElement("td");
	var oLabel = document.createElement("label");
	oLabel.style.cursor = "pointer";
	oLabel.setAttribute("for", "option-timeTrial");
	var oH1 = document.createElement("h1");
	oH1.style.fontSize = (3*iScreenScale) +"px";
	oH1.style.marginBottom = "0px";
	oH1.innerHTML = toLanguage("Time Trial mode","Mode Contre-la-montre");
	oLabel.appendChild(oH1);
	var oDiv = document.createElement("div");
	oDiv.style.fontSize = (2*iScreenScale) +"px";
	oDiv.style.color = "white";
	oDiv.innerHTML = toLanguage("If enabled, the game is played like a time trial: no item boxes, no collisions with other players (they are ghosts), and you start with 3 shrooms.", "Si activé, la partie se déroule comme en CLM : pas de boîtes à objets, pas de collisions avec les autres joueurs (ce sont des fantômes), et vous commencez avec 3 champis.");
	oLabel.appendChild(oDiv);
	oTd.appendChild(oLabel);
	oTd.style.padding = Math.round(iScreenScale*1.5) +"px 0";
	oTr.appendChild(oTd);
	oTable.appendChild(oTr);

	var oTr = document.createElement("tr");
	oTr.id = "option-noBumps-ctn";
	if (!isOnline)
		oTr.style.display = "none";
	var oTd = document.createElement("td");
	oTd.style.textAlign = "center";
	oTd.style.width = (iScreenScale*8) +"px";
	var oCheckbox = document.createElement("input");
	oCheckbox.style.transform = oCheckbox.style.WebkitTransform = oCheckbox.style.MozTransform = "scale("+ Math.round(iScreenScale/3) +")";
	oCheckbox.id = "option-noBumps";
	oCheckbox.name = "option-noBumps";
	oCheckbox.type = "checkbox";
	if (gameOptions && gameOptions.noBumps)
		oCheckbox.checked = true;
	oTd.appendChild(oCheckbox);
	oTr.appendChild(oTd);

	var oTd = document.createElement("td");
	var oLabel = document.createElement("label");
	oLabel.style.cursor = "pointer";
	oLabel.setAttribute("for", "option-noBumps");
	var oH1 = document.createElement("h1");
	oH1.style.fontSize = (3*iScreenScale) +"px";
	oH1.style.marginBottom = "0px";
	oH1.innerHTML = toLanguage("Disable kart bumps", "Désactiver la collisions entre karts");
	oLabel.appendChild(oH1);
	var oDiv = document.createElement("div");
	oDiv.style.fontSize = (2*iScreenScale) +"px";
	oDiv.style.color = "white";
	oDiv.innerHTML = toLanguage("If checked, karts are not impacted when they hit each other (bumps)", "Si coché, les karts ne sont pas impactés lorsqu'ils se rentrent dedans (bumps)");
	oLabel.appendChild(oDiv);
	oTd.appendChild(oLabel);
	oTd.style.padding = Math.round(iScreenScale*1.5) +"px 0";
	oTr.appendChild(oTd);
	oTable.appendChild(oTr);

	var oTr = document.createElement("tr");
	oTr.id = "option-noJump-ctn";
	if (!isOnline)
		oTr.style.display = "none";
	var oTd = document.createElement("td");
	oTd.style.textAlign = "center";
	oTd.style.width = (iScreenScale*8) +"px";
	var oCheckbox = document.createElement("input");
	oCheckbox.style.transform = oCheckbox.style.WebkitTransform = oCheckbox.style.MozTransform = "scale("+ Math.round(iScreenScale/3) +")";
	oCheckbox.id = "option-noJump";
	oCheckbox.name = "option-noJump";
	oCheckbox.type = "checkbox";
	if (gameOptions && gameOptions.noJump)
		oCheckbox.checked = true;
	oTd.appendChild(oCheckbox);
	oTr.appendChild(oTd);

	var oTd = document.createElement("td");
	var oLabel = document.createElement("label");
	oLabel.style.cursor = "pointer";
	oLabel.setAttribute("for", "option-noJump");
	var oH1 = document.createElement("h1");
	oH1.style.fontSize = (3*iScreenScale) +"px";
	oH1.style.marginBottom = "0px";
	oH1.innerHTML = toLanguage("Disable jumps", "Désactiver les sauts");
	oLabel.appendChild(oH1);
	var oDiv = document.createElement("div");
	oDiv.style.fontSize = (2*iScreenScale) +"px";
	oDiv.style.color = "white";
	oDiv.innerHTML = toLanguage("If checked, it becomes impossible to jump, drift or make tricks", "Si coché, il est impossible de faire des sauts, dérapages ou figures");
	oLabel.appendChild(oDiv);
	oTd.appendChild(oLabel);
	oTd.style.padding = Math.round(iScreenScale*1.5) +"px 0";
	oTr.appendChild(oTd);
	oTable.appendChild(oTr);

	var oTr = document.createElement("tr");
	oTr.id = "option-noRd-ctn";
	if (!isOnline)
		oTr.style.display = "none";
	var oTd = document.createElement("td");
	oTd.style.textAlign = "center";
	oTd.style.width = (iScreenScale*8) +"px";
	var oCheckbox = document.createElement("input");
	oCheckbox.style.transform = oCheckbox.style.WebkitTransform = oCheckbox.style.MozTransform = "scale("+ Math.round(iScreenScale/3) +")";
	oCheckbox.id = "option-noRd";
	oCheckbox.name = "option-noRd";
	oCheckbox.type = "checkbox";
	if (gameOptions && gameOptions.noRd)
		oCheckbox.checked = true;
	oTd.appendChild(oCheckbox);
	oTr.appendChild(oTd);

	var oTd = document.createElement("td");
	var oLabel = document.createElement("label");
	oLabel.style.cursor = "pointer";
	oLabel.setAttribute("for", "option-noRd");
	var oH1 = document.createElement("h1");
	oH1.style.fontSize = (3*iScreenScale) +"px";
	oH1.style.marginBottom = "0px";
	oH1.innerHTML = toLanguage("Disable Reverse Drift", "Désactiver le Reverse Drift");
	oLabel.appendChild(oH1);
	var oDiv = document.createElement("div");
	oDiv.style.fontSize = (2*iScreenScale) +"px";
	oDiv.style.color = "white";
	oDiv.innerHTML = toLanguage("If checked, the famous MKPC drifting technique is blocked", "Si coché, la fameuse technique de dérapage de MKPC est bloquée");
	oLabel.appendChild(oDiv);
	oTd.appendChild(oLabel);
	oTd.style.padding = Math.round(iScreenScale*1.5) +"px 0";
	oTr.appendChild(oTd);
	oTable.appendChild(oTr);

	oScroll.appendChild(oTable);

	oForm.appendChild(oScroll);

	var oDiv = document.createElement("div");
	oDiv.style.textAlign = "center";
	oDiv.style.marginTop = (2*iScreenScale)+"px";
	var oSubmit = document.createElement("input");
	oSubmit.type = "submit";
	oSubmit.value = toLanguage("Confirm", "Valider");
	oSubmit.style.fontSize = (3*iScreenScale)+"px";
	oSubmit.style.width = (18*iScreenScale)+"px";
	oDiv.appendChild(oSubmit);
	oForm.appendChild(oDiv);

	oScr.appendChild(oForm);

	var oPInput = document.createElement("input");
	oPInput.type = "button";
	oPInput.value = toLanguage("Cancel", "Annuler");
	oPInput.style.fontSize = (2*iScreenScale)+"px";
	oPInput.style.position = "absolute";
	oPInput.style.left = (2*iScreenScale)+"px";
	oPInput.style.top = (35*iScreenScale)+"px";
	oPInput.onclick = function() {
		oScr.innerHTML = "";
		oContainers[0].removeChild(oScr);
		onProceed(null);
	}
	oScr.appendChild(oPInput);

	var oLink = document.createElement("a");
	if (!isOnline) oLink.style.display = "none";
	oLink.href = "#null";
	oLink.style.color = "#CCF";
	oLink.innerHTML = toLanguage("Load options...", "Charger des options...");
	oLink.style.fontSize = Math.round(iScreenScale*1.6) +"px";
	oLink.style.position = "absolute";
	oLink.style.right = (3*iScreenScale)+"px";
	oLink.style.top = (35*iScreenScale+4)+"px";
	oLink.onclick = function(e) {
		e.preventDefault();
		var oLoadScreen = document.createElement("div");
		oLoadScreen.className = "fsmask options-load-screen";
		oLoadScreen.style.fontSize = (iScreenScale*2) +"px";
		oLoadScreen.innerHTML = '<div>'+
			'<a class="close" href="#null">&times;</a>'+
			'<h1>'+ toLanguage("Load private game options", "Charger options partie privée") +'</h1>'+
			'<div>'+ toLanguage("This menu lets you import options from a previous private game.", "Ce menu vous permet d'importer des options d'une partie privée précédente.") +'</div>'+
			'<form class="private-link-form">'+
				'<input type="url" required="required" name="private-link" placeholder="'+ document.location.origin +'/online.php?key=20100620" />'+
				'<input type="submit" value="Ok" />'+
			'</form>'+
			'<div class="saved-links-ctn">'+
			'<h2>'+ toLanguage("Saved options", "Options sauvegardées") +'</h2>'+
			'<div class="saved-links"></div>'+
			'<div class="saved-links-add">\u2606 <a href="#null">'+ toLanguage("Save current private link options", "Sauvegarder les options actuelles") +'</a></div>'+
			'</div>'+
		'</div>';
		oLoadScreen.querySelector(".private-link-form").onsubmit = function(e) {
			e.preventDefault();
			loadSavedLink(e.target.elements["private-link"].value);
		};
		function loadSavedLink(url) {
			var key;
			try {
				key = new URLSearchParams(new URL(url).search).get('key');
			}
			catch (e) {
			}
			if (key == null) {
				alert(toLanguage("Invalid URL", "URL invalide"));
				return;
			}
			oLoadScreen.innerHTML = "";
			xhr("getPrivGameOptions.php", "key="+key, function(res) {
				oScr.removeChild(oLoadScreen);
				if (!res) {
					alert(toLanguage("Invalid link", "Lien invalide"));
					return true;
				}
				try {
					res = JSON.parse(res);
				}
				catch (e) {
				}
				oScr.innerHTML = "";
				oContainers[0].removeChild(oScr);
				privateGameOptions(res, onProceed);
				return true;
			})
		}

		var $savedLinks = oLoadScreen.querySelector(".saved-links");
		var savedLinks = loadOptionLinks();
		function showSavedLinks() {
			for (var i=0;i<savedLinks.length;i++) {
				var savedLink = savedLinks[i];
				var $savedLink = document.createElement("div");
				$savedLink.className = "saved-link";
				$savedLink.innerHTML = '<div class="saved-link-data">'+
					'<div class="saved-link-name">'+ savedLink.name +'</div>'+
					'<div class="saved-link-url">'+ savedLink.url +'</div>'+
				'</div>'+
				'<div class="saved-link-options">'+
					'<button class="saved-link-edit">\u270E</button>'+
					'<button class="saved-link-del">&times;</button>'+
				'</div>';
				(function(savedLink) {
					$savedLink.onclick = function() {
						loadSavedLink(savedLink.url);
					}
					$savedLink.querySelector(".saved-link-edit").onclick = function() {
						var newName = prompt(toLanguage("New options name:", "Renommer ces options :"), savedLink.name);
						if (newName && (newName !== savedLink.name)) {
							savedLink.name = newName;
							resetSavedLinks();
						}
					};
					$savedLink.querySelector(".saved-link-del").onclick = function() {
						if (confirm(toLanguage("Delete options set \""+ savedLink.name +"\"?", "Supprimer le jeu d'options \""+ savedLink.name +"\" ?"))) {
							savedLinks.splice(savedLinks.indexOf(savedLink), 1);
							resetSavedLinks();
						}
					};
					$savedLink.querySelector(".saved-link-options").onclick = function(e) {
						e.stopPropagation();
					};
				})(savedLink);
				$savedLinks.appendChild($savedLink);
			}
			if (savedLinks.length) {
				if (!shareLink.key)
					oLoadScreen.querySelector(".saved-links-add").style.display = "none";
			}
			else {
				$savedLinks.innerHTML = '<div class="no-link">'+ toLanguage("No saved options", "Aucune option sauvegardée") +'</div>';
				if (!shareLink.key)
					oLoadScreen.querySelector(".saved-links-ctn").style.display = "none";
			}
		}
		function resetSavedLinks() {
			storeOptionLinks(savedLinks);
			$savedLinks.innerHTML = "";
			showSavedLinks();
		}
		showSavedLinks();
		var $close = oLoadScreen.querySelector(".close");
		$close.style.left = ((iWidth-9)*iScreenScale + 5) +"px";
		$close.onclick = function(e) {
			e.preventDefault();
			oScr.removeChild(oLoadScreen);
		}
		oLoadScreen.querySelector(".saved-links-add a").onclick = function(e) {
			e.preventDefault();
			var newName = prompt(toLanguage("Name for your options set:", "Nom pour le jeu d'options :"));
			if (newName) {
				savedLinks.push({
					name: newName,
					url: document.location.href
				});
				oLoadScreen.querySelector(".saved-links-add").style.display = "none";
				resetSavedLinks();
			}
		};
		oScr.appendChild(oLoadScreen);
	}
	oScr.appendChild(oLink);

	oContainers[0].appendChild(oScr);
}
function loadOptionLinks() {
	var res = localStorage.getItem("privgameopts");
	if (res)
		return JSON.parse(res);
	return [];
}
function storeOptionLinks(savedLinks) {
	savedLinks.sort(function(obj1,obj2) {
		return obj1.name.localeCompare(obj2.name)
	});
	localStorage.setItem("privgameopts", JSON.stringify(savedLinks));
}
function privateLink(options) {
	var oScr = document.createElement("div");

	var oStyle = oScr.style;

	oStyle.width = (iWidth*iScreenScale)+"px";
	oStyle.height = (iHeight*iScreenScale)+"px";
	oStyle.border = "solid 1px black";
	oStyle.backgroundColor = "black";

	oScr.appendChild(toTitle(toLanguage("Private game", "Partie privée"), 0));

	var customOptionsExist = isCustomOptions(options);

	xhr("privateGame.php", customOptionsExist ? ("options="+encodeURIComponent(JSON.stringify(options))):null, function(res) {
		if (res) {
			var baseUrl = shareLink.url;
			var params = shareLink.params.slice(0);
			params.push("key="+res);
			var url = baseUrl + "?" + params.join("&");
			var oDiv = document.createElement("div");
			oDiv.style.position = "absolute";
			oDiv.style.left = "0px";
			oDiv.style.top = (iScreenScale*12) + "px";
			oDiv.style.width = (iWidth*iScreenScale) +"px";
			oDiv.style.textAlign = "center";
			oDiv.style.fontSize = (iScreenScale*3) + "px";
			oDiv.style.color = "#CFC";
			oDiv.innerHTML = language ? 'The following private link has been generated:<br /><a href="'+url+'" style="color:AAF">'+url+'</a><br /><br />Enjoy your game :)' : 'Le lien privé suivant a été généré :<br /><a href="'+url+'" style="color:AAF">'+url+'</a><br /><br />Bonne partie :)';
			oScr.appendChild(oDiv);

			if (customOptionsExist) {
				var oSaveLink = document.createElement("input");
				oSaveLink.type = "button";
				oSaveLink.style.position = "absolute";
				oSaveLink.style.right = (iScreenScale*1) +"px";
				oSaveLink.style.top = (iScreenScale*33) +"px";
				oSaveLink.style.fontSize = Math.round(iScreenScale*1.7) +"px";
				oSaveLink.value = "\u2606 " + toLanguage("Save game options...", "Sauvegarder options partie privée");
				oSaveLink.onclick = function() {
					var newName = prompt(toLanguage("Options name:", "Nom des options :"));
					if (newName) {
						var savedLinks = loadOptionLinks();
						var newOptions = {
							name: newName,
							url: url
						};
						savedLinks.push(newOptions);
						storeOptionLinks(savedLinks);
						oScr.removeChild(oSaveLink);
						oScr.appendChild(oSaveLinkSuccess);
						oSaveLinkUndo.onclick = function(e) {
							e.preventDefault();
							savedLinks.splice(savedLinks.indexOf(newOptions), 1);
							storeOptionLinks(savedLinks);
							oScr.removeChild(oSaveLinkSuccess);
							oScr.appendChild(oSaveLink);
						}
					}
				}
				oScr.appendChild(oSaveLink);

				var oSaveLinkSuccess = document.createElement("div");
				oSaveLinkSuccess.style.color = "white";
				oSaveLinkSuccess.style.position = "absolute";
				oSaveLinkSuccess.style.left = (iScreenScale*1) +"px";
				oSaveLinkSuccess.style.width = (iScreenScale*(iWidth-2)) +"px";
				oSaveLinkSuccess.style.top = (iScreenScale*33) +"px";
				oSaveLinkSuccess.style.textAlign = "center";
				oSaveLinkSuccess.style.fontSize = (iScreenScale*2) +"px";
				oSaveLinkSuccess.innerHTML = toLanguage("Options saved, you can access them by clicking on &quot;Load options...&quot; in private game options screen ", "Options sauvegardées, vous pourrez y accéder en cliquannt sur &quot;Charger des options...&quot; dans les options de partie privée ");
				var oSaveLinkUndo = document.createElement("a");
				oSaveLinkUndo.href = "#null";
				oSaveLinkUndo.style.color = "#ccf";
				oSaveLinkUndo.style.textDecoration = "none";
				oSaveLinkUndo.innerHTML = toLanguage("[Undo]", "[Annuler]");
				oSaveLinkSuccess.appendChild(oSaveLinkUndo);
			}
			return true;
		}
		return false;
	});

	oContainers[0].appendChild(oScr);
}

