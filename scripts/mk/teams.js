var oTeamColors = {
	primary: ["blue","red","green","#db1","#f80","magenta"],
	secondary: ["#ccf", "#fcc", "#cfc", "#ff8", "#fc8", "#f9f"],
	light: ["#69f", "#f96", "#9f6", "#ff7", "#fa4", "#f8f"],
	dark: ["navy","brown","#030","#330","#630","#303"],
	contrast: ["#abf", "#fba", "#bfa", "#eea", "#fd9", "#ebe"],
	name: [toLanguage("Blue","Bleue"),toLanguage("Red","Rouge"),toLanguage("Green","Verte"),toLanguage("Yellow","Jaune"),toLanguage("Orange","Orange"),toLanguage("Magenta","Magenta")],
	name2: [toLanguage("blue","bleu"),toLanguage("red","rouge"),toLanguage("green","vert"),toLanguage("yellow","jaune"),toLanguage("orange","orange"),toLanguage("magenta","magenta")]
}
var cTeamColors = oTeamColors;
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

function friendlyFire(kart,oKart) {
	return (kart == oKart || (iTeamPlay && !selectedFriendlyFire && (kart.team==oKart.team)));
}
function sameTeam(team1,team2) {
	if (team1 == -1)
		return false;
	return (team1 == team2);
}
function friendlyHit(team1,team2) {
	if (!selectedFriendlyFire && sameTeam(team1,team2))
		return true;
	return false;
}

function createTeamTable(teamsRecap) {
	var teamsRank = [];
	for (var i=0;i<teamsRecap.length;i++)
		teamsRank.push(i);
	teamsRank.sort(function(i1,i2) {
		return teamsRecap[i2] - teamsRecap[i1];
	});
	var oTeamTable = document.createElement("table");
	oTeamTable.id = "team-table";
	var positions = '<tr style="font-size: '+ iScreenScale * 1.8 +'px; background-color: white; color: black;"><td>Places</td><td>'+ toLanguage('Team','Équipe') +'</td><td>Pts</td></tr>';
	for (var i=0;i<teamsRank.length;i++) {
		var teamRank = teamsRank[i];
		var teamName = cTeamColors.name[teamRank];
		positions += '<tr id="fJ'+i+'" style="background-color:'+ cTeamColors.primary[teamRank] +'; text-shadow: -1px 0 #603, 0 1px #603, 1px 0 #603, 0 -1px #603"><td>'+ toPlace(i+1) +' </td><td id="j'+i+'" style="padding: 0 '+ Math.round(iScreenScale/2) +'px; max-width: '+ Math.round(iScreenScale*12) +'px; font-size: '+ Math.round(Math.max(1,Math.min(14,iScreenScale*4.75/Math.sqrt(teamName.length)))) +'pt; word-wrap: break-word">'+ teamName +'</td><td id="pts'+i+'" style="padding: 0 '+ Math.round(iScreenScale/2) +'px">'+ teamsRecap[teamRank] +'</td></tr>';
	}
	oTeamTable.style.visibility = "hidden";
	oTeamTable.style.position = "absolute";
	oTeamTable.style.zIndex = 20000;
	oTeamTable.style.left = Math.round(iScreenScale*0.5 + 10) +"px";
	oTeamTable.style.top = (iScreenScale*10) +"px";
	oTeamTable.style.backgroundColor = "blue";
	oTeamTable.style.color = primaryColor;
	oTeamTable.style.opacity = 0.7;
	oTeamTable.style.textAlign = "center";
	oTeamTable.style.fontSize = Math.round(iScreenScale*1.5+2) +"pt";
	oTeamTable.style.fontFamily = "Courier";
	oTeamTable.style.fontWeight = "bold";
	oTeamTable.style.fontFamily = "arial";
	oTeamTable.innerHTML = positions;
	$mkScreen.appendChild(oTeamTable);
	return oTeamTable;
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
