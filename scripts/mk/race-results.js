function interruptGame() {
	pause = true;
	clearInterval(cycleHandler);
	cycleHandler = null;
}
function reprendre(debug) {
	if(pause) {
		pause = false;
		cycle();
	}
	if (debug) {
		unpauseSounds();
		document.getElementById("infos0").style.display = "none";
	}
}

// Shown once a player crosses the entry criteria, next to the button it is pointing at. It
// comes back on every online.php load until they either use ranked or say not to - which is
// the server's call, handed over as loungeUnlockBanner.
function rankedUnlockBanner(target) {
	var bannerColor = "rgb(255 127 21)";
	var banner = document.createElement("div");
	banner.style.position = "absolute";
	// the band to the left of the two buttons: the character grid above it and the menu links
	// below it are the only things on this screen that must not be covered
	banner.style.top = (28*iScreenScale)+"px";
	banner.style.boxSizing = "border-box";
	banner.style.padding = Math.round(iScreenScale*0.5)+"px " + iScreenScale+"px";
	banner.style.backgroundColor = bannerColor;
	banner.style.fontFamily = "Tahoma, sans-serif";
	banner.style.border = "solid 1px white";
	banner.style.borderRadius = Math.round(iScreenScale*0.8)+"px";
	banner.style.color = "white";
	banner.style.fontSize = Math.round(1.6*iScreenScale)+"px";
	banner.style.lineHeight = "1.3";
	banner.style.textAlign = "center";

	var message = document.createElement("div");
	message.style.fontWeight = "normal";
	message.innerHTML = toLanguage(
		"Congratulations! You unlocked <strong>ranked games</strong>! ",
		"Félicitations ! Vous avez débloqué les <strong>parties classées</strong> ! "
	);
	message.querySelector("strong").style.color = primaryColor;
	var help = document.createElement("a");
	help.href = "topic.php?topic=21202";
	help.target = "_blank";
	help.rel = "noopener";
	help.style.color = "white";
	help.style.textDecoration = "underline";
	help.title = toLanguage("What are ranked games?", "Qu'est-ce que les parties classées ?");
	help.appendChild(document.createTextNode("[?]"));
	message.appendChild(help);
	banner.appendChild(message);

	function bannerAction(labelEn, labelFr, styles, onclick) {
		var action = document.createElement("a");
		action.href = "#null";
		action.style.color = "white";
		action.style.textDecoration = "underline";
		action.style.margin = "0 "+ Math.round(iScreenScale*0.8) +"px";
		action.appendChild(document.createTextNode(toLanguage(labelEn, labelFr)));
		for (var key in styles)
			action.style[key] = styles[key];
		action.onclick = function() {
			onclick();
			if (banner.parentNode)
				banner.parentNode.removeChild(banner);
			return false;
		};
		return action;
	}
	var actions = document.createElement("div");
	actions.style.marginTop = Math.round(iScreenScale*0.3)+"px";
	actions.style.fontSize = Math.round(1.4*iScreenScale)+"px";
	actions.appendChild(bannerAction("Don't show again", "Ne plus afficher", {"font-weight":"normal","opacity":0.9}, function() {
		xhr("lounge/dismiss-unlock.php", null, function() {
			return true;
		});
	}));
	actions.appendChild(bannerAction("Ok", "Ok", {}, function() {}));
	banner.appendChild(actions);

	var arrowHalfHeight = Math.round(iScreenScale*1);
	var arrowWidth = Math.round(arrowHalfHeight*1.2);
	var arrowGap = Math.round(iScreenScale*0.5);
	function arrowTriangle(inset, color) {
		var triangle = document.createElement("div");
		triangle.style.position = "absolute";
		triangle.style.left = "calc(100% - "+ inset +"px)";
		triangle.style.width = "0";
		triangle.style.height = "0";
		triangle.style.borderTop = triangle.style.borderBottom = (arrowHalfHeight-inset)+"px solid transparent";
		triangle.style.borderLeft = (arrowWidth - Math.round(inset*1.4))+"px solid "+ color;
		return triangle;
	}
	var arrowOutline = arrowTriangle(0, "white");
	var arrowFill = arrowTriangle(1, bannerColor);
	banner.appendChild(arrowOutline);
	banner.appendChild(arrowFill);

	target.parentNode.appendChild(banner);
	var bannerRight = target.offsetLeft - arrowGap - arrowWidth + 1;
	banner.style.right = (target.parentNode.clientWidth - bannerRight + 2)+"px";
	var arrowTop = target.offsetTop + target.offsetHeight/2 - banner.offsetTop - banner.clientTop - arrowHalfHeight;
	arrowOutline.style.top = Math.round(arrowTop)+"px";
	arrowFill.style.top = Math.round(arrowTop+1)+"px";
}

var discordInvite = "https://discord.gg/TNspje9Ykb";
var discordLogoPath = "M20.317 4.3697a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189Z";

// Discord's own colours rather than the screen's: the point is that it is recognised as
// Discord before it is read. It takes the place a ranked room leaves empty - the one the
// public lobby fills with "Private game...".
function discordButton() {
	var link = document.createElement("a");
	link.href = discordInvite;
	link.target = "_blank";
	link.rel = "noopener";
	link.title = toLanguage(
		"Join the CT Lounge Discord server: find players, follow the ladder and talk to the community.",
		"Rejoignez le serveur Discord du CT Lounge : trouvez des joueurs, suivez le classement et échangez avec la communauté."
	);
	link.style.position = "absolute";
	link.style.right = (2*iScreenScale)+"px";
	link.style.top = (34*iScreenScale)+"px";
	link.style.display = "inline-flex";
	link.style.alignItems = "center";
	link.style.gap = Math.round(iScreenScale*0.4)+"px";
	link.style.padding = Math.round(iScreenScale*0.3)+"px "+ Math.round(iScreenScale*0.8)+"px";
	link.style.backgroundColor = "#5865F2";
	link.style.border = "outset 2px #8A92F7";
	link.style.borderRadius = Math.round(iScreenScale*0.5)+"px";
	link.style.color = "white";
	link.style.fontSize = Math.round(1.5*iScreenScale)+"px";
	link.style.fontWeight = "bold";
	link.style.textDecoration = "none";
	link.style.whiteSpace = "nowrap";
	link.style.fontFamily = "Arial";
	link.onmouseover = function() {
		link.style.backgroundColor = "#4752C4";
	};
	link.onmouseout = function() {
		link.style.backgroundColor = "#5865F2";
	};
	link.onmousedown = function() {
		link.style.border = "inset 2px #8A92F7";
		function handleMouseUp() {
			link.style.border = "outset 2px #8A92F7";
			window.removeEventListener('mouseup', handleMouseUp);
		};
		window.addEventListener('mouseup', handleMouseUp);
	};

	var logo = document.createElementNS("http://www.w3.org/2000/svg", "svg");
	logo.setAttribute("viewBox", "0 0 24 24");
	logo.setAttribute("width", Math.round(1.7*iScreenScale));
	logo.setAttribute("height", Math.round(1.7*iScreenScale));
	logo.setAttribute("fill", "white");
	var logoPath = document.createElementNS("http://www.w3.org/2000/svg", "path");
	logoPath.setAttribute("d", discordLogoPath);
	logo.appendChild(logoPath);
	link.appendChild(logo);
	logo.style.marginRight = Math.round(iScreenScale/3)+"px";
	link.appendChild(document.createTextNode(toLanguage("Join on Discord", "Serveur Discord")));
	return link;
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

function quitter() {
	if (isOnline) {
		if (typeof MK_DEV !== "undefined" && MK_DEV) mkDevLog("redirect", {reason: "quit"});
		document.location.href = onlineExitLink();
		return;
	}
	interruptGame();
	displayCommands();
	removeGameMusics();
	removeHUD();
	if (oMap) clearResources();
	for (var i=0;i<strPlayer.length;i++) {
		$mkScreen.removeChild(oContainers[i]);
		var oInfos = document.getElementById("infos"+i);
		if (oInfos) oInfos.style.display = "none";
	}
	if (strPlayer.length == 1)
		removePlan();
	resetEvents();
	oBgLayers.length = 0;
	aPlayers = [];
	aScores = [];
	clRuleVars = {};
	clGlobalVars = undefined;
	resetApp({onRestart:function(){pause=false}});
}
function resetApp(opts) {
	opts = opts || {};
	$mkScreen.style.opacity = 1;
	setTimeout(function() {
		if (opts.onRestart) opts.onRestart();
		MarioKart();
	}, opts.time||500);

	window.onbeforeunload = undefined;
	logGameTime();
}
function logGameTime() {
	var gameTime = getActualGameTimeMS();
	if (gameTime > 0) {
		xhr("incGameTime.php", "time="+gameTime, function() {
			return true;
		});
	}
}

function classement() {
	var nbjoueurs = aKarts.length;
	for (var i=0;i<nbjoueurs;i++) {
		var kart = aKarts[i];
		var ptsPlayer = aScores[i];
		var iPlaces = 1;
		for (var j=0;j<nbjoueurs;j++) {
			var ptsKart = aScores[j];
			if (kart != aKarts[j] && ptsPlayer <= ptsKart) {
				if (ptsPlayer < ptsKart || i > j)
				iPlaces++;
				}
			}
		kart.place = iPlaces;
	}
	var iPlacement = new Array();
	for (var i=1;i<=nbjoueurs;i++) {
		for (var j=0;j<nbjoueurs;j++) {
			var iPlaces = aKarts[j].place;
			if (iPlaces == i) {
				iPlacement.push(j);
				j = nbjoueurs;
			}
		}
	}

	document.getElementById("infos0").style.display="none";
	var nPlayer = strPlayer.length-1;
	for (var i=0;i<iPlacement.length;i++) {
		var iPlayer = iPlacement[i];
		var tPlayer = aKarts[iPlayer].personnage;
		document.getElementById("fJ"+i).style.backgroundColor = rankingColor(iPlayer);
		document.getElementById("fJ"+i).style.opacity = (tPlayer != strPlayer) ? "" : 0.8;
		document.getElementById("j"+i).innerHTML = toPerso(tPlayer);
		document.getElementById("pts"+i).innerHTML = aScores[iPlayer];
	}
	var oTeamTable;
	if (iTeamPlay) {
		var teamsRecap = new Array(selectedNbTeams).fill(0);
		for (var i=0;i<aScores.length;i++)
			teamsRecap[aTeams[i]] += aScores[i];
		oTeamTable = createTeamTable(teamsRecap);
	}
	document.getElementById("octn").onclick = continuer;
	setTimeout(function() {
		document.getElementById("infos0").style.display = "";
		if (oTeamTable)
			oTeamTable.style.visibility = "visible";
		var aScroll = document.body.scrollTop;
		document.getElementById("octn").focus();
		document.body.scrollTop = aScroll;
	}, 500);
}

function handleRankingStyle() {
	for (var i=0;true;i++) {
		var oTd = document.getElementById("j"+i);
		if (!oTd)
			break;
		oTd.style.overflow = "hidden";
		oTd.style.textOverflow = "ellipsis";
		oTd.style.maxWidth = (iScreenScale*20) + "px";
		oTd.style.whiteSpace = "nowrap";
		document.getElementById("j"+i);
	}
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

function resetScores() {
	for (var i=0;i<strPlayer.length;i++)
		aPlaces[i] = aPlayers.length+i+1;
	for (var i=0;i<aPlayers.length;i++)
		aPlaces[i+strPlayer.length] = i+1;
	clRuleVars = {};
	clGlobalVars = undefined;
	var res = false;
	aScores.length = aPlaces.length;
	for (var i=0;i<aScores.length;i++) {
		if (aScores[i] !== 0) {
			res = true;
			aScores[i] = 0;
		}
	}
	aTracksHist = new Array();
	iRaceCount = 0;
	return res;
}

function continuer() {
	document.getElementById("infos0").style.border = 0;
	document.getElementById("infos0").style.top = iScreenScale * 10 + 10 +"px";
	document.getElementById("infos0").style.left = Math.round(iScreenScale*20+10 + (strPlayer.length-1)/2*(iWidth*iScreenScale+2)) +"px";
	document.getElementById("infos0").style.background = "transparent";
	document.getElementById("infos0").style.fontSize = iScreenScale * 4 +"px";
	document.getElementById("infos0").innerHTML = '<tr><td id="continuer"></td></tr><tr><td'+ ((course != "CM") ? ' style="font-size: '+ iScreenScale * 3 +'px;">&nbsp;</td></tr>' : ' id="enregistrer"></td></tr><tr><td id="revoir"></td></tr><tr><td id="classement"></td></tr><tr><td id="changercircuit">') +'</td></tr><tr><td><input type="button" id="quitter" value="'+ toLanguage('QUIT', 'QUITTER') +'" style="font-size: '+ iScreenScale*3 +'pt; width: 100%;" /></td></tr>';

	var oTeamTable = document.getElementById("team-table");
	if (oTeamTable)
		$mkScreen.removeChild(oTeamTable);

	var oContinue = document.createElement("input");
	oContinue.type = "button";
	oContinue.style.fontSize = iScreenScale*3 + "pt";
	oContinue.style.width = "100%";

	if (course != "CM") {
		if (oMap.ref % 4 || course != "GP") {
			if (isSingle && !isOnline)
				oContinue.value = "        "+ toLanguage('  REPLAY', 'REJOUER') +"        ";
			else {
				if (course == "BB")
					oContinue.value = toLanguage("      NEXT BATTLE	   ", "BATAILLE SUIVANTE");
				else
					oContinue.value = toLanguage("       NEXT RACE	   ", "COURSE SUIVANTE");
			}
			var forceClic3 = true;
			oContinue.onclick = function() {
				forceClic3 = false;
				hadInputDuringRace = true;
				nextRace();
			};
			if (isOnline)
				setTimeout(function(){if(forceClic3)nextRace();},(typeof MK_DEV !== "undefined" && MK_DEV ? mkDevTime(5000):5000));
		}
		else {
			oContinue.value = toLanguage("           NEXT           ", "         SUIVANT          ");
			oContinue.onclick = function () {
				$mkScreen = document.body;
				interruptGame();
				var posX = [29,22,36];
				var posY = [15,17,19];
				document.body.innerHTML = toLanguage('You placed', 'Vous &ecirc;tes') +' <span id="position"></span>'+ toLanguage('!', ' !') +'<br /><a href="javascript:location.reload()" style="color: white;">'+ toLanguage('Back', 'Retour') +'</a><img alt="." src="images/podium.gif" style="position: absolute; left: '+ iScreenScale * 20 +'px; top: '+ iScreenScale * 20 +'px; width: '+ iScreenScale * 24 +'px;" />';
				var oPlace;
				var placement = new Array();
				for (var i=1;i<=aKarts.length;i++) {
					for (var j=0;j<aKarts.length;j++) {
						if (aKarts[j].place == i) {
							placement.push(aKarts[j]);
							break;
						}
					}
				}
				document.body.style.fontSize = iScreenScale * 2 +"pt";
				for (var i=0;i<placement.length;i++) {
					if (placement[i] == oPlayers[0])
						oPlace = i+1;
					var persoKey = placement[i].personnage;
					if (i < 3)
						document.body.innerHTML += '<img alt="." src="'+ getWinnerSrc(persoKey) +'" style="width: '+ iScreenScale*4 +'px; position: absolute; left: '+ iScreenScale * posX[i] +'px; top: '+ iScreenScale * (posY[i]+(isCustomPerso(persoKey)?6:0)) +'px;'+ (isCustomPerso(persoKey) ? 'transform:translateY(-100%);-webkit-transform:translateY(-100%);-moz-transform:translateY(-100%);-o-transform:translateY(-100%);-ms-transform:translateY(-100%);':'') +'" />';
					else if (oPlace)
						break;
				}
				document.getElementById("position").innerHTML = toPlace(oPlace);
				if (oPlace <= 3) {
					document.body.innerHTML += '<img alt="." src="images/cups/cup'+oPlace+'.png" style="width: '+ iScreenScale*3 +'px; position: absolute; left: '+ iScreenScale * 30 +'px; top: '+ iScreenScale * 25 +'px;" />';
					var saveUrl, saveParams = "pts="+(4-oPlace);
					if (page == "MK") {
						saveUrl = "saveGP.php";
						saveParams += "&change="+(oMap.map-4)/4;
					}
					else {
						if (nid) {
							saveUrl = "cupsave.php";
							if (isMCups)
								saveParams += "&cup="+cupIDs[oMap.ref/4-1];
							else
								saveParams += "&cup="+nid;
						}
					}
					if (saveUrl) {
						xhr(saveUrl, saveParams, function(reponse) {
							if (reponse) {
								var newPerso;
								try {
									newPerso = eval(reponse);
								}
								catch (e) {
									return false;
								}
								if (newPerso) {
									var uwPerso = toPerso(newPerso);
									uwPerso = uwPerso.charAt(0).toUpperCase() + uwPerso.substring(1);
									document.body.innerHTML += '<div style="position: absolute; left: '+ iScreenScale * 16 +'px; top: '+ iScreenScale * 30 +'px; text-align: center">' +
									toLanguage(
										'You can now play<br />with '+ uwPerso +'!',
										'Vous pouvez d&eacute;sormais<br />jouer avec '+ uwPerso +' !'
									) +
									'<br /><img src="'+ getWinnerSrc(newPerso) +'" style="width: '+ iScreenScale*4 +'px" /></div>';
								}
								return true;
							}
							return false;
						});
					}
					if (bMusic)
						endGPMusic = startMusic("musics/menu/congrats.mp3",true,700);
				}
				else {
					if (bMusic)
						endGPMusic = startMusic("musics/menu/toobad.mp3",true,700);
				}

				reinitChallengeVars();
				clLocalVars.endGP = true;
				challengeCheck("end_gp");
			}
		}
	}
	else {
		var oQuit = document.getElementById("quitter");
		oContinue.style.fontSize = oQuit.style.fontSize = (iScreenScale*3) +"px";
		var oSave = oContinue.cloneNode(false);
		var oReplay = oContinue.cloneNode(false);
		var oChangeRace = oContinue.cloneNode(false);
		var oClassement = oContinue.cloneNode(false);

		if (gSelectedPerso)
			oContinue.value = toLanguage('        FACE WITH        ', '     AFFRONTER     ');
		else
			oContinue.value = toLanguage('          RETRY          ', '     RÉESSAYER     ');
		oContinue.onclick = function() {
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
				map:oMap.ref,
				difficulty:iDificulty,
				perso:gPersos,
				cpu_route:jTrajets,
				my_record:gRecord,
				ow_record:gOverwriteRecord,
				lap_times: iLapTimes,
				cl:clSelected
			};
			if (gSelectedPerso) {
				fInfos.player = [gSelectedPerso];
				if (!jTrajets) {
					fInfos.perso = [strPlayer[0]];
					fInfos.cpu_route = [iTrajet];
				}
			}
			else {
				if (gOverwriteRecord == 2) {
					if (lapTimers.length == oMap.tours) {
						fInfos.cpu_route = [iTrajet];
						fInfos.perso = strPlayer;
						fInfos.lap_times = lapTimers;
					}
				}
			}
			document.getElementById("infos0").style.display = "none";
			if (strPlayer.length == 1)
				removePlan();
			oBgLayers.length = 0;
			resetEvents();
			resetApp();
		}

		oSave.value = "   "+ toLanguage('SAVE', 'ENREGISTRER') +"   ";
		oSave.onclick = function() {
			document.getElementById("infos0").style.display = "none";
			var oForm = document.createElement("form");
			oForm.style.color = "black";
			oForm.style.position = "absolute";
			oForm.style.left = (iScreenScale*5+10) +"px";
			oForm.style.top = (iScreenScale*5+10) +"px";
			oForm.style.fontSize = (iScreenScale*4) +"pt";
			oForm.style.backgroundColor = "#FF6";
			oForm.style.opacity = 0.8;
			oForm.style.border = "double 4px black";
			oForm.style.textAlign = "center";
			oForm.style.width = (iScreenScale*70-10) +"px";
			oForm.style.zIndex = 20000;

			var savedRecord;

			oForm.onsubmit = function() {
				var nom = this.pseudo.value;

				if (nom) {
					document.body.style.cursor = "progress";
					oValide.style.visibility = "hidden";
					aPara2.style.visibility = "hidden";
					var params = "name="+nom+"&perso="+strPlayer[0]+"&time="+getActualGameTimeMS()+"&cc="+getActualCc();
					switch (page) {
					case "MK":
						params += "&circuit="+oMap.map;
						break;
					case "CI":
						params += "&creation="+ oMap.id;
						break;
					case "MA":
						params += "&map="+ oMap.map;
						break;
					}
					function postSaveRecord(reponse) {
						if (reponse) {
							document.body.style.cursor = "default";
							var enregistre;
							try {
								enregistre = eval(reponse);
							}
							catch (e) {
								return false;
							}
							function showBackUi(success) {
								oInput.disabled = true;
								oCheckbox.disabled = true;
								oValide.parentNode.removeChild(oValide);
								aPara2.style.fontSize = Math.round(iScreenScale*2.5) + "px";
								if (success) {
									aPara2.innerHTML = toLanguage("Congratulations "+ nom +", your score has been saved successfully! You placed ", "F&eacute;licitations "+ nom +", votre score a bien &eacute;t&eacute; enregistr&eacute; ! Vous &ecirc;tes ") + toPlace(enregistre[0]) + toLanguage(" out of "+ enregistre[1] +" in this race!", " sur "+ enregistre[1] +" au classement de ce circuit !");
									oSave.style.display = "none";
								}
								aPara2.style.visibility = "";
								oRetour.focus();
							}
							function rollbackUi() {
								oValide.style.visibility = "";
								oValide.style.marginRight = (iScreenScale*2) +"px";
								aPara3.insertBefore(oValide,oRetour);
								oCheckbox.disabled = false;
								oInput.disabled = false;
								oInput.select();
							}
							if (Array.isArray(enregistre)) {
								savedRecord = enregistre;
								if (oCheckbox.checked) {
									oSave.style.display = "none";
									oValide.style.display = "none";
									var aSmall = document.createElement("span");
									aSmall.style.fontSize = Math.round(iScreenScale*2.5) + "px";
									aSmall.innerHTML = toLanguage("Saving ghost...","Enregistrement du fantôme...");
									aPara2.appendChild(aSmall);
									aPara2.style.visibility = "";
									var oRequest = "map="+ getCreationId(oMap) +"&type="+ getCreationTable() +"&perso="+ strPlayer[0] +"&time="+ getActualGameTimeMS()+"&times="+JSON.stringify(lapTimers)+"&cc="+getActualCc();
									for (i=0;i<iTrajet.length;i++)
										oRequest += "&p"+ i +"="+ iTrajet[i].toString().replace(/\,/g, "_");
									xhr("saveghost.php", oRequest, function(reponse) {
										if (reponse == 1) {
											gRecord = getActualGameTimeMS();
											if (gOverwriteRecord)
												gOverwriteRecord = 2;
											showBackUi(true);
											return true;
										}
										else if (reponse == -1) {
											showBackUi(false);
											oValide.style.display = "";
											aPara2.innerHTML = toLanguage("You have exceeded your saved ghosts quota. You can <a href=\"manageGhosts.php\" target=\"_blank\" style=\"color: orange\">delete ghosts</a> to save space", "Vous avez dépassé votre quota de fantômes enregistrés. Vous pouvez <a href=\"manageGhosts.php\" target=\"_blank\" style=\"color: orange\">supprimer des fantômes</a> pour gagner de l'espace");
											rollbackUi();
											return true;
										}
										else
											return false;
									});
								}
								else
									showBackUi(true);
							}
							else {
								showBackUi(false);
								switch (enregistre) {
								case 0:
									aPara2.innerHTML = toLanguage("You had a better record on this track before.<br />Your score has not been registered.", "Vous avez fait un meilleur score sur ce circuit.<br />Votre temps n'a donc pas &eacute;t&eacute; enregistr&eacute;.");
									break;
								case 1:
									aPara2.innerHTML = toLanguage("This username is already used, please choose another one. If it's you, <a href=\"forum.php\" target=\"_blank\" style=\"color: orange\">log-in</a> to your account and try again.", "Ce pseudo est déjà utilisé, veuillez en choisir un autre. S'il s'agit de vous, <a href=\"forum.php\" target=\"_blank\" style=\"color: orange\">connectez-vous</a> et réessayez.");
									break;
								default:
									aPara2.innerHTML = toLanguage("An unknown error occured, please try again later", "Une erreur inconnue est survenue, veuillez réessayer ultérieurement");
									break;
								}
								if (enregistre != 0)
									rollbackUi();
							}
							return true;
						}
						return false;
					}
					if (savedRecord)
						postSaveRecord(savedRecord);
					else {
						xhr("trackStats.php", "stats="+encodeURIComponent(getRecordStats(params)), function(res) {
							if (res != 1) return false;
							xhr("records.php", params, postSaveRecord);
							return true;
						});
					}
					recorder = nom;
				}
				return false;
			}
			var aPara1 = document.createElement("p");
			aPara1.innerHTML = toLanguage("Username: ", "Pseudo : ");
			aPara1.style.margin = iScreenScale +"px";
			var oInput = document.createElement("input");
			oInput.type = "text";
			oInput.name = "pseudo";
			oInput.value = recorder;
			oInput.size = 15;
			oInput.setAttribute("maxlength", "30");
			oInput.style.fontSize = (iScreenScale*3) +"px";
			oInput.onkeydown = function(e) {
				e.stopPropagation();
			};
			oInput.onkeyup = function(e) {
				e.stopPropagation();
			};
			aPara1.appendChild(oInput);
			var aPara12 = aPara1.cloneNode(false);
			var oCheckLabel = document.createElement("label");
			oCheckLabel.style.display = "inline-block";
			var oCheckbox = document.createElement("input");
			oCheckbox.type = "checkbox";
			oCheckbox.name = "saveghost";
			oCheckbox.checked = true;
			oCheckbox.style.transform = oCheckbox.style.WebkitTransform = oCheckbox.style.MozTransform = "scale("+ (iScreenScale/6).toFixed(1) +")";
			oCheckLabel.appendChild(oCheckbox);
			var oCheckSpan = document.createElement("span");
			oCheckSpan.style.fontSize = (iScreenScale*2) +"px";
			oCheckSpan.innerHTML = " "+toLanguage("Save ghost","Enregistrer le fantôme");
			oCheckLabel.appendChild(oCheckSpan);
			aPara12.appendChild(oCheckLabel);
			if (timerMS >= gRecord) {
				oCheckbox.checked = false;
				aPara12.style.display = "none";
			}
			var aPara2 = aPara1.cloneNode(false);
			var oValide = document.createElement("input");
			oValide.type = "submit";
			oValide.value = "     "+ toLanguage("Submit", "Valider") +"     ";
			oValide.style.fontSize = (iScreenScale*5) +"px";
			oValide.onmouseover = function() {this.style.fontSize = (iScreenScale*5) +"px"; oRetour.style.fontSize = (iScreenScale*4) +"px";}
			aPara2.appendChild(oValide);
			var aPara3 = aPara1.cloneNode(false);
			var oRetour = document.createElement("input");
			oRetour.type = "button";
			oRetour.value = "     "+ toLanguage("Back", "Retour") +"     ";
			oRetour.style.fontSize = (iScreenScale*4) +"px";
			oRetour.onmouseover = function() {
				this.style.fontSize = (iScreenScale*5) +"px";
				oValide.style.fontSize = (iScreenScale*4) +"px"
			};
			oRetour.onclick = function() {
				$mkScreen.removeChild(oForm);
				document.getElementById("infos0").style.display = ""
				oContinue.focus();
			};
			aPara3.appendChild(oRetour);

			oForm.appendChild(aPara1);
			oForm.appendChild(aPara12);
			oForm.appendChild(aPara2);
			oForm.appendChild(aPara3);
			$mkScreen.appendChild(oForm);

			oForm.style.height = oForm.scrollHeight +"px";

			oInput.select();
		}
		if (gSelectedPerso) oSave.style.display = "none";
		document.getElementById("enregistrer").appendChild(oSave);

		oReplay.value = toLanguage("REPLAY", "REVOIR");
		oReplay.onclick = function() {
			interruptGame();
			removeGameMusics();
			removeHUD();
			clearResources();
			for (var i=0;i<strPlayer.length;i++) {
				$mkScreen.removeChild(oContainers[i]);
				fInfos = {
					player:strPlayer,
					distribution:itemDistribution,
					ptsdistrib:ptsDistribution,
					cc:fSelectedClass,
					mirror:bSelectedMirror,
					double_items:oDoubleItemsEnabled,
					map:oMap.ref,
					my_route:iTrajet,
					replay:true,
					perso:gPersos,
					selPerso:gSelectedPerso,
					cpu_route:jTrajets,
					my_record:gRecord,
					ow_record:gOverwriteRecord,
					record:timerMS,
					lap_times:iLapTimes,
					cl:clSelected
				};
				if (fInfos.record == undefined)
					fInfos.record = iRecord;
				if (fInfos.lap_times == undefined)
					fInfos.lap_times = lapTimers;
				document.getElementById("infos"+i).style.display = "none";
			}
			if (strPlayer.length == 1)
				removePlan();
			oBgLayers.length = 0;
			resetEvents();
			resetApp();
		}
		document.getElementById("revoir").appendChild(oReplay);

		oChangeRace.value = toLanguage("     CHANGE RACE     ", "   CHANGER CIRCUIT   ");
		oChangeRace.onclick = function() {
			interruptGame();
			removeGameMusics();
			removeHUD();
			clearResources();
			for (var i=0;i<strPlayer.length;i++) {
				$mkScreen.removeChild(oContainers[i]);
				document.getElementById("infos"+i).style.display = "none";
			}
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
			if (gSelectedPerso)
				fInfos.player = [gSelectedPerso];
			if (strPlayer.length == 1)
				removePlan();
			oBgLayers.length = 0;
			resetEvents();
			resetApp();
		}
		document.getElementById("changercircuit").appendChild(oChangeRace);

		oClassement.value = "RECORDS";
		oClassement.onclick = function() {
			open(rankingsLink(oMap));
		}
		if (gSelectedPerso) oClassement.style.display = "none";
		document.getElementById("classement").appendChild(oClassement);

		if (isSingle) {
			oContinue.style.width = Math.round(36*iScreenScale) +"px";
			if (gSelectedPerso)
				oReplay.style.marginTop = oReplay.style.marginBottom = Math.round(iScreenScale*2) +"px";
			oChangeRace.style.display = "none";
		}

	}
	document.getElementById("continuer").appendChild(oContinue);
	document.getElementById("quitter").onclick = quitter;
	if (!isChatting())
		oContinue.focus();
}
function nextRace() {
	interruptGame();
	removeGameMusics();
	removeHUD();
	clearResources();
	for (var i=0;i<strPlayer.length;i++) {
		$mkScreen.removeChild(oContainers[i]);
		document.getElementById("infos"+i).style.display = "none";
	}
	fInfos = {
		player:strPlayer,
		distribution:itemDistribution,
		ptsdistrib:ptsDistribution,
		cc:fSelectedClass,
		mirror:bSelectedMirror,
		double_items:oDoubleItemsEnabled,
		difficulty:iDificulty,
		cl:clSelected
	};
	if (course == "GP")
		fInfos.map = oMap.ref+1;
	if (!hadInputDuringRace)
		fInfos.afk = true;
	if (strPlayer.length == 1)
		removePlan();
	oBgLayers.length = 0;
	resetEvents();
	resetApp();
}

function rankingColor(getId) {
	var oKart = aKarts[getId];
	var oTeam = oKart.team;
	var sID = getScreenPlayerIndex(getId);
	if (oTeam != -1) {
		if (sID < oPlayers.length)
			return sID ? cTeamColors.dark[oTeam] : cTeamColors.light[oTeam];
		return cTeamColors.primary[oTeam];
	}
	if (sID < oPlayers.length)
		return sID ? cTeamColors.dark[0] : "#990";
	return "transparent";
}

