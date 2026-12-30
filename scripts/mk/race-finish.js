function handlePlayerFinish(getId, lapTimer, lMap) {
	var oKart = aKarts[getId];
	var nbjoueurs = aKarts.length;
	timerMS = lapTimer;
	showTimer(timerMS * (oKart.autoplay ? 67 : 1));

	if (course != "CM")
		document.getElementById("infoPlace"+getId).innerHTML = oKart.place;
	while (oKart.using.length) {
		var aMusic = bMusic, aSfx = iSfx;
		bMusic = false;
		iSfx = false;
		arme(getId);
		bMusic = aMusic;
		iSfx = aSfx;
	}
	oKart.arme = false;
	stopDrifting(getId);
	supprArme(getId);
	resetWrongWay(oKart);
	if (oKart.billball)
		oKart.billball = 1;
	oKart.cpu = true;
	if ($speedometers[getId])
		$speedometers[getId].style.display = "none";
	oKart.aipoint = 0;
	oKart.aipoints = lMap.aipoints[0] || [];
	oKart.lastAItime = 0;
	oKart.maxspeed = 5.7;
	oKart.maxspeed0 = oKart.maxspeed;
	if (!oPlayers[1-getId] || oPlayers[1-getId].cpu) {
		if (!isOnline) {
			if (course != "CM") {
				var aRankScores = getRankScores();
				for (var i=0;i<nbjoueurs;i++)
					places(i,aRankScores,true);
				var cKarts = aKarts.slice(0);
				cKarts.sort(function(k1,k2) {
					return k1.place-k2.place;
				});
				for (var i=0;i<nbjoueurs;i++)
					cKarts[i].place = i+1;
				aPlaces = new Array();
				for (var i=0;i<nbjoueurs;i++)
					aPlaces[i] = aKarts[i].place;
				var positions = '<tr style="font-size: '+ iScreenScale * 2 +'px; background-color: white; color: black;"><td>Places</td><td>'+ toLanguage('Player','Joueur') +'</td><td>Pts</td></tr>';
				var maxPts = Math.round(aKarts.length*1.25);
				var styleMore = "";
				var styleMore2 = "";
				if (iTeamPlay) {
					styleMore = "; text-shadow: -1px 0 #603, 0 1px #603, 1px 0 #603, 0 -1px #603";
					styleMore2 = ' style="padding: 0 '+ Math.round(iScreenScale/2) +'px"';
				}
				var itemDistrib = getPointDistribution();
				for (var i=0;i<nbjoueurs;i++) {
					for (var j=0;j<nbjoueurs;j++) {
						var joueur = aKarts[j].personnage;
						if (aKarts[j].place == i+1) {
							var oTeam = aKarts[j].team;
							if (oTeam === -1) oTeam = 0;
							var ptsInc = itemDistrib[i];
							positions += '<tr id="fJ'+i+'" style="background-color: '+ rankingColor(j) + styleMore +'"><td>'+ toPlace(i+1)+' </td><td id="j'+i+'"'+ styleMore2 +'>'+ toPerso(joueur) +'</td><td id="pts'+i+'"'+ styleMore2 +'>'+ aScores[j] +'<small>+'+ ptsInc +'</small></td></tr>';
							aScores[j] += ptsInc;
							j = nbjoueurs;
						}
					}
				}


				positions += '<tr><td colspan="3" id="continuer"></td></tr>';
				document.getElementById("infos0").style.border = "solid 1px black";
				document.getElementById("infos0").style.opacity = 0.7;
				document.getElementById("infos0").style.fontSize = Math.round(iScreenScale*1.77-0.5) +"pt";
				document.getElementById("infos0").style.fontFamily = "Courier";
				document.getElementById("infos0").style.top = iScreenScale * 3 +"px";
				document.getElementById("infos0").style.left = Math.round(iScreenScale*24+10 + (strPlayer.length-1)/2*(iWidth*iScreenScale+2)) +"px";
				document.getElementById("infos0").style.backgroundColor = iTeamPlay ? "blue":"#063";
				document.getElementById("infos0").style.color = primaryColor;
				document.getElementById("infos0").innerHTML = positions;
				handleRankingStyle();
				var oContinue = document.createElement("input");
				oContinue.type = "button";
				oContinue.id = "octn";
				oContinue.value = toLanguage("CONTINUE", "CONTINUER");
				oContinue.style.width = "100%";
				oContinue.style.height = "100%";
				oContinue.style.fontSize = iScreenScale*3 +"pt";
				oContinue.onclick = classement;
				document.getElementById("continuer").appendChild(oContinue);
				document.getElementById("infos0").style.display = "";
				var aScroll = document.body.scrollTop;
				oContinue.focus();
				document.body.scrollTop = aScroll;
			}
			else {
				document.getElementById("infos0").style.fontSize = (iScreenScale * 5) +"px";
				document.getElementById("infos0").style.fontWeight = "bold";
				document.getElementById("infos0").style.color = "white";
				var sThickness = Math.ceil(iScreenScale/4) +"px";
				var oShadow = "black";
				sShadow = "-"+sThickness+" 0 "+oShadow+", 0 "+sThickness+" "+oShadow+", "+sThickness+" 0 "+oShadow+", 0 -"+sThickness+" "+oShadow;
				var lapTimesHtml = '';
				var minTimer = lapTimers[0];
				for (var i=1;i<lapTimers.length;i++)
					minTimer = Math.min(minTimer,lapTimers[i]);
				for (var i=0;i<lapTimers.length;i++) {
					sThickness = Math.ceil(iScreenScale/8) +"px";
					oShadow = (lapTimers[i]==minTimer) ? "#e99c00":"black";
					var lShadow = "-"+sThickness+" 0 "+oShadow+", 0 "+sThickness+" "+oShadow+", "+sThickness+" 0 "+oShadow+", 0 -"+sThickness+" "+oShadow;
					lapTimesHtml += '<div style="color:'+((lapTimers[i]==minTimer) ? '#fffdbe':'#DDD')+';text-shadow:'+lShadow+'">'+(i+1)+'. ' + timeStr(lapTimers[i]) +'</div>';
				}
				document.getElementById("infos0").style.top = (iScreenScale*7 + 10) +"px";
				document.getElementById("infos0").innerHTML = '<tr><td style="text-decoration: blink;font-family:Courier New;font-size:'+Math.round(iScreenScale*4)+'px;text-shadow:'+sShadow+'">'+ document.getElementById("temps0").innerHTML +'</td></tr><tr><td id="continuer"></td></tr><tr><td style="padding-top:'+(iScreenScale)+';font-size:'+Math.round(iScreenScale*2.5)+'px">'+lapTimesHtml+'</td></tr>';
				document.getElementById("infos0").style.display = "";
				var oContinue = document.createElement("input");
				oContinue.type = "button";
				oContinue.id = "octn";
				oContinue.value = toLanguage("CONTINUE", "CONTINUER");
				oContinue.style.width = "100%";
				oContinue.style.height = "100%";
				oContinue.style.fontSize = iScreenScale*3 +"pt";
				oContinue.onclick = function() {
					document.getElementById("infos0").style.display = "none";

					var oForm = document.createElement("div");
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
					oForm.style.height = (iScreenScale*25-10) +"px";
					oForm.style.zIndex = 20000;

					var aPara1 = document.createElement("p");
					aPara1.innerHTML = toLanguage('Save the time to the <a href="'+ rankingsLink(oMap) +'" target="_blank" style="color: orange">record list</a> ?', 'Enregistrer le temps dans la <a href="'+ rankingsLink(oMap) +'" target="_blank" style="color: orange">liste des records</a> ?');
					aPara1.style.margin = iScreenScale +"px";
					var aPara2 = aPara1.cloneNode(false);
					var oSave = document.createElement("input");
					oSave.type = "button";
					oSave.value = "  "+ toLanguage("Yes", "Oui") +"  ";
					oSave.style.marginRight = iScreenScale +"px";

					oSave.style.fontSize = (iScreenScale*4) +"px";
					oSave.onmouseover = function() {
						this.style.fontSize = (iScreenScale*5) +"px";
						oRetour.style.fontSize = (iScreenScale*4) +"px"
					};
					oSave.onclick = function() {
						$mkScreen.removeChild(oForm);
						continuer();
						document.getElementById("enregistrer").getElementsByTagName("input")[0].onclick();
					};
					aPara2.appendChild(oSave);
					var oRetour = document.createElement("input");
					oRetour.type = "button";
					oRetour.value = "  "+ toLanguage("No", "Non") +"  ";
					oRetour.style.fontSize = (iScreenScale*4) +"px";
					oRetour.style.marginLeft = iScreenScale +"px";
					oRetour.onmouseover = function() {
						this.style.fontSize = (iScreenScale*5) +"px";
						oSave.style.fontSize = (iScreenScale*4) +"px"
					};
					oRetour.onclick = function() {
						$mkScreen.removeChild(oForm);
						document.getElementById("infos0").style.display = "";
						continuer();
					};
					aPara2.appendChild(oRetour);

					oForm.appendChild(aPara1);
					oForm.appendChild(aPara2);
					$mkScreen.appendChild(oForm);

					if (timerMS >= gRecord)
						oRetour.focus();
					else
						oSave.focus();
				};
				document.getElementById("continuer").appendChild(oContinue);
				document.getElementById("infos0").style.display = "";
				oContinue.focus();
			}
			handleEndRace();
		}
		else {
			var infos0 = document.getElementById("infos0");
			infos0.style.left = (iScreenScale*15) +"px";
			infos0.innerHTML = "";
			var oTr = document.createElement("tr");
			var oTd = document.createElement("td");
			oTd.style.fontSize = (iScreenScale*8) +"px";
			oTd.style.color = "#F80";
			oTd.innerHTML = toLanguage("&nbsp; &nbsp; FINISH!", "TERMIN&Eacute; !");
			oTr.appendChild(oTd);
			var oTr2 = document.createElement("tr");
			var oTd2 = document.createElement("td");
			oTd2.style.fontSize = Math.round(iScreenScale*4.5+10) +"px";
			oTd2.style.color = "#FF0";
			oTd2.innerHTML = toLanguage("&nbsp; &nbsp; &nbsp; Please wait...", "Veuillez patienter...");
			oTr2.appendChild(oTd2);
			infos0.appendChild(oTr);
			infos0.appendChild(oTr2);
			infos0.style.display = "";
			document.getElementById("infoPlace0").style.visibility = "hidden";
			finishing = true;
		}
		resetEvents();
		window.onbeforeunload = logGameTime;
	}
}


function handleEndRace() {
	showElapsedTimerAfterCountdown();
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
