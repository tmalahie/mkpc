function loadGhostScreen(map) {
	var oMap = oMaps[map];
	if (!isChallengeTtCompatible()) {
		gPersos.length = 0;
		resetGame(aAvailableMaps[oMap.ref-1]);
		return;
	}
	document.body.style.cursor = "progress";
	xhr("ghostsave.php", "map="+ getCreationId(oMap) +"&type="+ getCreationTable() +"&cc="+ getActualCc(), function(reponse) {
		var ghostSaves;
		try {
			ghostSaves = eval(reponse);
		}
		catch (e) {
			return false;
		}
		if (ghostSaves)
			selectFantomeScreen(ghostSaves, oMap.ref-1);
		else
			selectFantomeScreen(undefined, oMap.ref-1);
		return true;
	});
}
function selectFantomeScreen(ghostsData, map, otherGhostsData) {
	var oScr = document.createElement("div");
	var oStyle = oScr.style;

	oStyle.width = (iWidth*iScreenScale)+"px";
	oStyle.height = (iHeight*iScreenScale)+"px";
	oStyle.border = "solid 1px black";
	oStyle.backgroundColor = "black";

	var oTitle = toTitle(lCircuits[map], 0.5);
	oTitle.style.fontSize = Math.round(7*iScreenScale)+"px";
	oTitle.style.left = (iScreenScale*2)+"px";
	oTitle.style.width = (iScreenScale*(iWidth-2))+"px";
	oTitle.style.whiteSpace = "nowrap";
	oTitle.style.overflow = "hidden";
	oTitle.style.textOverflow = "ellipsis";
	oScr.appendChild(oTitle);

	var oTable = document.createElement("table");
	oTable.setAttribute("border", "4px");
	oTable.style.borderStyle = "double";
	oTable.style.borderColor = "gray";
	oTable.style.height = (iScreenScale*8) +"px";
	oTable.style.position = "absolute";
	oTable.style.left = (iScreenScale*22) +"px";
	oTable.style.top = (iScreenScale*10) +"px";
	oTable.style.width = (iScreenScale*35) +"px";

	var oGhost = document.createElement("tr");
	var oPersoImage = document.createElement("td");
	oPersoImage.style.width = (5 * iScreenScale) + "px";
	oPersoImage.style.paddingRight = "6px";

	var cDiv = document.createElement("div");
	cDiv.style.textAlign = "center";
	var oDiv = document.createElement("div");
	oDiv.style.position = "relative";
	oDiv.style.width = (5 * iScreenScale) + "px";
	oDiv.style.height = (5 * iScreenScale) + "px";
	oDiv.style.marginLeft = "auto";
	oDiv.style.marginRight = "auto";
	oDiv.style.overflow = "hidden";

	var oPImg = new Image();
	oPImg.style.height = (5 * iScreenScale) +"px";
	oPImg.style.position = "absolute";
	oPImg.className = "pixelated";

	if (ghostsData)
		oPImg.alt = ghostsData[1];
	oPImg.nb = i;
	oPImg.style.left = -(30 * iScreenScale) +"px";
	oPImg.onload = function() {
		var oW = (this.scrollWidth/24);
		this.parentNode.style.width = Math.round(oW) +"px";
		this.style.left = -Math.round(oW*6) +"px";
	}
	oPImg.style.top = "0px";
	oDiv.appendChild(oPImg);
	cDiv.appendChild(oDiv);

	var oSpan = document.createElement("span");
	oSpan.style.display = "inline-block";
	oSpan.style.color = "white";
	oSpan.style.minWidth = (iScreenScale*10) +"px";
	oSpan.style.maxWidth = Math.round(iScreenScale*13.5) +"px";
	oSpan.style.fontSize = Math.round(iScreenScale*1.8) +"px";
	oSpan.style.overflow = "hidden";
	oSpan.style.textOverflow = "ellipsis";
	oSpan.style.whiteSpace = "nowrap";
	cDiv.appendChild(oSpan);

	oPersoImage.appendChild(cDiv);
	oGhost.appendChild(oPersoImage);

	var oTimeTd = document.createElement("td");
	oTimeTd.style.textAlign = "center";
	oTimeTd.style.whiteSpace = "nowrap";

	var oPersoTime = document.createElement("span");
	oPersoTime.style.fontSize = Math.round(iScreenScale*5.5) + "px";
	oPersoTime.style.color = "white";
	oPersoTime.style.marginLeft = (iScreenScale*2) +"px";
	oTimeTd.appendChild(oPersoTime);

	var oPersoLapTimes = document.createElement("img");
	oPersoLapTimes.src = "images/about.png";
	oPersoLapTimes.style.position = "relative";
	oPersoLapTimes.style.top = -Math.round(iScreenScale*0.5) +"px";
	oPersoLapTimes.style.width = Math.round(iScreenScale*2.5) +"px";
	oPersoLapTimes.style.marginLeft = iScreenScale +"px";
	oPersoLapTimes.style.marginRight = (iScreenScale*2) +"px";
	if (!oPersoLapTimes.dataset) oPersoLapTimes.dataset = {};
	oTimeTd.appendChild(oPersoLapTimes);

	var $fancyTitle;
	oPersoLapTimes.onmouseover = function(e) {
		if ($fancyTitle) return;
		$fancyTitle = document.createElement("div");
		$fancyTitle.className = "ranking_activeplayertitle";
		$fancyTitle.innerHTML = this.dataset.title;
		$fancyTitle.style.position = "absolute";
		$fancyTitle.style.padding = Math.round(iScreenScale/2)+"px "+iScreenScale+"px";
		$fancyTitle.style.borderRadius = iScreenScale+"px";
		$fancyTitle.style.zIndex = 10;
		$fancyTitle.style.backgroundColor = "rgba(60,109,165, 0.95)";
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
	oPersoLapTimes.onmouseout = function() {
		if (!$fancyTitle) return;
		$mkScreen.removeChild($fancyTitle);
		$fancyTitle = undefined;
	};

	if (ghostsData)
		gRecord = ghostsData[3];
	else
		gRecord = undefined;
	function writeTime(perso,pseudo,time,times,oImg,oDiv) {
		if (!oImg) oImg = oPImg;
		if (!oDiv) oDiv = oPersoTime;
		oImg.src = getSpriteSrc(perso);
		oDiv.innerHTML = timeStr(time);
		oSpan.innerText = pseudo;
		oSpan.title = pseudo;
		oTable.style.left = Math.round((iScreenScale*iWidth+20 - oTable.offsetWidth)/2) +"px";
		oTable.style.top = Math.round((iScreenScale*28 - oTable.offsetHeight)/2) +"px";
		if (oDiv == oPersoTime) {
			var iconTitle = '<small style="color:#CCF">'+toLanguage("Lap times:", "Temps au tour :")+'</small>';
			for (var j=0;j<times.length;j++)
				iconTitle += '<br /><span style="color:#CCF;display:inline-block">'+(j+1)+'.</span> '+timeStr(times[j]);
			oPersoLapTimes.dataset.title = iconTitle;
		}
	}

	function multiGhosts(gTimes) {
		oScr.innerHTML = "";
		var a = gID-3, b = gID+4;
		if (a < 0)
			b -= a;
		else if (b > gTimes.length)
			a -= (b-gTimes.length);
		a = Math.max(a,0);
		b = Math.min(b,gTimes.length);
		gIDs = new Array();
		gIDs.length = b-a;
		var inc = 0;
		for (var i=a;i<b;i++) {
			gIDs[inc] = i;

			var iScr = document.createElement("div");
			iScr.className = "igScr";
			iScr.style.position = "absolute";
			if (i >= (a+6))
				iScr.style.left = (iScreenScale*20) +"px";
			else
				iScr.style.left = ((inc%2)*iScreenScale*40) +"px";
			iScr.style.top = ((1 + Math.floor(inc/2)*7)*iScreenScale) +"px";
			iScr.style.width = (iScreenScale*40) +"px";

			var iTable = document.createElement("table");
			iTable.setAttribute("border", "2px");
			iTable.style.marginLeft = "auto";
			iTable.style.marginRight = "auto";
			iTable.style.borderStyle = "double";
			iTable.style.borderColor = "gray";
			iTable.style.width = (iScreenScale*24) +"px";
			iTable.style.height = (iScreenScale*4) +"px";

			var iGhost = document.createElement("tr");
			var iPersoImage = document.createElement("td");
			iPersoImage.style.width = (3 * iScreenScale) + "px";
			iPersoImage.style.paddingRight = "5px";

			var iDiv = document.createElement("div");
			iDiv.style.position = "relative";
			iDiv.style.width = (3 * iScreenScale) + "px";
			iDiv.style.height = (3 * iScreenScale) + "px";
			iDiv.style.margin = "0px auto";
			iDiv.style.overflow = "hidden";

			var iPImg = new Image();
			iPImg.style.height = (3 * iScreenScale) +"px";
			iPImg.onload = function() {
				var oW = (this.scrollWidth/24);
				this.parentNode.style.width = Math.round(oW) +"px";
				this.style.left = -Math.round(oW*6) +"px";
			}
			iPImg.style.position = "absolute";
			iPImg.className = "pixelated";

			if (ghostsData)
				iPImg.alt = ghostsData[1];
			iPImg.nb = i;
			iPImg.style.left = -(18 * iScreenScale) +"px";
			iPImg.style.top = "0px";
			iDiv.appendChild(iPImg);
			iPersoImage.appendChild(iDiv);
			iGhost.appendChild(iPersoImage);

			var iPersoTime = document.createElement("td");
			iPersoTime.style.textAlign = "center";
			iPersoTime.style.fontSize = Math.round(iScreenScale*3.5) + "px";
			iPersoTime.style.color = "white";
			writeTime(gTimes[gIDs[inc]][1],gTimes[gIDs[inc]][2],gTimes[gIDs[inc]][3],gTimes[gIDs[inc]][4],iPImg,iPersoTime);

			var fGauche = document.createElement("input");
			fGauche.type = "button";
			fGauche.value = "\u2190";
			fGauche.style.fontSize = (4*iScreenScale)+"px";
			fGauche.style.position = "absolute";
			fGauche.style.left = Math.round(iScreenScale*2.5 - 8)+"px";
			fGauche.style.top = Math.round(0.25*iScreenScale)+"px";
			(function(inc,iPImg,iPersoTime) {
				fGauche.onclick = function() {
					gIDs[inc]--;
					if (gIDs[inc] < 0)
						gIDs[inc] = gTimes.length-1;
					writeTime(gTimes[gIDs[inc]][1],gTimes[gIDs[inc]][2],gTimes[gIDs[inc]][3],gTimes[gIDs[inc]][4],iPImg,iPersoTime);
				}
			})(inc,iPImg,iPersoTime);
			iScr.appendChild(fGauche);

			var fDroite = document.createElement("input");
			fDroite.type = "button";
			fDroite.value = "\u2192";
			fDroite.style.fontSize = (4*iScreenScale)+"px";
			fDroite.style.position = "absolute";
			fDroite.style.left = (32.5*iScreenScale)+"px";
			fDroite.style.top = Math.round(0.25*iScreenScale)+"px";
			(function(inc,iPImg,iPersoTime) {
				fDroite.onclick = function() {
					gIDs[inc]++;
					if (gIDs[inc] >= gTimes.length)
						gIDs[inc] = 0;
					writeTime(gTimes[gIDs[inc]][1],gTimes[gIDs[inc]][2],gTimes[gIDs[inc]][3],gTimes[gIDs[inc]][4],iPImg,iPersoTime);
				}
			})(inc,iPImg,iPersoTime);
			iScr.appendChild(fDroite);

			iGhost.appendChild(iPersoTime);
			iTable.appendChild(iGhost);
			iScr.appendChild(iTable);
			oScr.appendChild(iScr);

			inc++;
		}

		var nbGhosts = gIDs.length;
		var oNbGhostsCtn = document.createElement("div");
		oNbGhostsCtn.style.textAlign = "center";
		oNbGhostsCtn.style.position = "absolute";
		oNbGhostsCtn.style.left = (2*iScreenScale)+"px";
		oNbGhostsCtn.style.top = (29*iScreenScale)+"px";
		oNbGhostsCtn.style.width = (76*iScreenScale)+"px";
		oNbGhostsCtn.style.color = "white";

		var oNbGhostsLabel = document.createElement("span");
		oNbGhostsLabel.style.fontSize = Math.round(2.5*iScreenScale)+"px";
		oNbGhostsLabel.innerHTML = toLanguage("Number of ghosts:", "Nombre de fantômes :");
		oNbGhostsLabel.style.marginRight = Math.round(iScreenScale*1.2) +"px";
		oNbGhostsCtn.appendChild(oNbGhostsLabel);

		var oNbGhostsLess = document.createElement("input");
		oNbGhostsLess.type = "button";
		oNbGhostsLess.value = "-";
		oNbGhostsLess.style.fontSize = (3*iScreenScale)+"px";
		oNbGhostsLess.onclick = function() {
			nbGhosts--;
			var igScrs = oScr.querySelectorAll(".igScr");
			igScrs[nbGhosts].style.visibility = "hidden";
			setMultiFaceValue();
		}

		var oNbGhostsValue = document.createElement("span");
		oNbGhostsValue.style.fontSize = Math.round(2.5*iScreenScale)+"px";
		oNbGhostsValue.style.marginLeft = oNbGhostsValue.style.marginRight = Math.round(1.5*iScreenScale)+"px";

		var oNbGhostsMore = document.createElement("input");
		oNbGhostsMore.type = "button";
		oNbGhostsMore.value = "+";
		oNbGhostsMore.onclick = function() {
			var igScrs = oScr.querySelectorAll(".igScr");
			igScrs[nbGhosts].style.visibility = "visible";
			nbGhosts++;
			setMultiFaceValue();
		}

		oNbGhostsLess.className = oNbGhostsMore.className = "disablable";
		oNbGhostsLess.style.borderRadius = oNbGhostsMore.style.borderRadius = "50%";
		oNbGhostsLess.style.fontSize = oNbGhostsLess.style.lineHeight = oNbGhostsMore.style.fontSize = oNbGhostsMore.style.lineHeight = (3*iScreenScale)+"px";
		oNbGhostsLess.style.width = oNbGhostsLess.style.height = oNbGhostsMore.style.width = oNbGhostsMore.style.height = (4*iScreenScale)+"px";

		oNbGhostsCtn.appendChild(oNbGhostsLess);
		oNbGhostsCtn.appendChild(oNbGhostsValue);
		oNbGhostsCtn.appendChild(oNbGhostsMore);

		oScr.appendChild(oNbGhostsCtn);

		var oPInput = document.createElement("input");
		oPInput.type = "button";
		oPInput.value = toLanguage("Back", "Retour");
		oPInput.style.fontSize = (2*iScreenScale)+"px";
		oPInput.style.position = "absolute";
		oPInput.style.left = (2*iScreenScale)+"px";
		oPInput.style.top = (36*iScreenScale)+"px";
		oPInput.onclick = function() {
			oScr.innerHTML = "";
			oContainers[0].removeChild(oScr);
			selectFantomeScreen(ghostsData, map, {"times":gTimes,"id":gID});
		};
		oScr.appendChild(oPInput);

		var oPSubmit = document.createElement("input");
		oPSubmit.type = "button";
		function setMultiFaceValue() {
			oNbGhostsValue.innerHTML = nbGhosts;
			oPSubmit.value = toLanguage("Face with " + nbGhosts + " ghost" + (nbGhosts>1 ? "s":""), "Affronter " + nbGhosts + " fantôme" + (nbGhosts>1 ? "s":""));
			oNbGhostsLess.disabled = (nbGhosts<=1);
			oNbGhostsMore.disabled = (nbGhosts>=gIDs.length);
		}
		setMultiFaceValue();
		oPSubmit.style.fontSize = Math.round(2.5*iScreenScale)+"px";
		oPSubmit.style.position = "absolute";
		oPSubmit.style.right = (5*iScreenScale-10)+"px";
		oPSubmit.style.top = (35*iScreenScale)+"px";

		oPSubmit.onclick = function() {
			gIDs.length = nbGhosts;
			seeGhost(false);
		};
		oScr.appendChild(oPSubmit);

		var oPInput2 = document.createElement("input");
		oPInput2.type = "button";
		oPInput2.value = toLanguage("See race", "Voir la course");
		oPInput2.style.fontSize = Math.round(2.5*iScreenScale)+"px";
		oPInput2.style.position = "absolute";
		oPInput2.style.right = (33*iScreenScale-10)+"px";
		oPInput2.style.top = (35*iScreenScale)+"px";

		oPInput2.onclick = function() {
			gIDs.length = nbGhosts;
			seeGhost(true);
		};
		oScr.appendChild(oPInput2);
	}
	function showGhosts() {
		if (gTimes.length) {
			for (i=0;i<gTimes.length-1;i++) {
				var m = i;
				for (j=i+1;j<gTimes.length;j++) {
					if (gTimes[j][3] < gTimes[m][3])
						m = j;
				}
				var c = gTimes[m];
				gTimes[m] = gTimes[i];
				gTimes[i] = c;
			}
			if (gID == -1) {
				if (ghostsData) {
					gID = gTimes.length-1;
					while (gID && (gTimes[gID][3] >= ghostsData[3]))
						gID--;
					if (!gID && gTimes.length > 1 && (gTimes[gID][0] === ghostsData[0]))
						gID++;
				}
				else
					gID = 0;
			}
			var iArrowTop = Math.round(11.5*iScreenScale);
			var iArrowHeight = Math.round(5*iScreenScale);
			var fGauche = document.createElement("input");
			fGauche.id = "fGauche";
			fGauche.type = "button";
			fGauche.value = "\u2190";
			fGauche.style.fontSize = (4*iScreenScale)+"px";
			fGauche.style.position = "absolute";
			fGauche.style.left = (13*iScreenScale)+"px";
			fGauche.style.top = iArrowTop +"px";
			fGauche.style.height = iArrowHeight +"px";
			fGauche.onclick = function() {
				for (var i=0;i<2;i++) {
					gID--;
					if (gID < 0)
						gID = gTimes.length-1;
					if (!ghostsData)
						break;
					if (gTimes[gID][0] !== ghostsData[0])
						break;
				}
				writeTime(gTimes[gID][1],gTimes[gID][2],gTimes[gID][3],gTimes[gID][4]);
			}
			oScr.appendChild(fGauche);

			var ffGauche = document.createElement("input");
			ffGauche.id = "ffGauche";
			ffGauche.type = "button";
			ffGauche.value = "\u23EE";
			ffGauche.style.fontSize = (4*iScreenScale)+"px";
			ffGauche.style.position = "absolute";
			ffGauche.style.left = (5*iScreenScale)+"px";
			ffGauche.style.top = iArrowTop +"px";
			ffGauche.style.height = iArrowHeight +"px";
			ffGauche.onclick = function() {
				gID = 0;
				writeTime(gTimes[gID][1],gTimes[gID][2],gTimes[gID][3],gTimes[gID][4]);
			}
			oScr.appendChild(ffGauche);

			var fDroite = document.createElement("input");
			fDroite.id = "fDroite";
			fDroite.type = "button";
			fDroite.value = "\u2192";
			fDroite.style.fontSize = (4*iScreenScale)+"px";
			fDroite.style.position = "absolute";
			fDroite.style.left = (64*iScreenScale)+"px";
			fDroite.style.top = iArrowTop +"px";
			fDroite.style.height = iArrowHeight +"px";
			fDroite.onclick = function() {
				for (var i=0;i<2;i++) {
					gID++;
					if (gID >= gTimes.length)
						gID = 0;
					writeTime(gTimes[gID][1],gTimes[gID][2],gTimes[gID][3],gTimes[gID][4]);
					if (!ghostsData)
						break;
					if (gTimes[gID][0] !== ghostsData[0])
						break;
				}
			}
			oScr.appendChild(fDroite);

			var ffDroite = document.createElement("input");
			ffDroite.id = "ffDroite";
			ffDroite.type = "button";
			ffDroite.value = "\u23ED";
			ffDroite.style.fontSize = (4*iScreenScale)+"px";
			ffDroite.style.position = "absolute";
			ffDroite.style.left = (72*iScreenScale)+"px";
			ffDroite.style.top = iArrowTop +"px";
			ffDroite.style.height = iArrowHeight +"px";
			ffDroite.onclick = function() {
				gID = gTimes.length-1;
				writeTime(gTimes[gID][1],gTimes[gID][2],gTimes[gID][3],gTimes[gID][4]);
			}
			oScr.appendChild(ffDroite);

			if (ghostsData)
				oScr.style.visibility = "visible";
			else
				oContainers[0].appendChild(oScr);
			writeTime(gTimes[gID][1],gTimes[gID][2],gTimes[gID][3],gTimes[gID][4]);
			if (OPFace)
				OPFace.style.display = "none";
			document.body.style.cursor = "default";
			OPFace7 = document.createElement("input");
			OPFace7.type = "button";
			OPFace7.value = toLanguage("7 ghosts...", "7 fantômes...");
			OPFace7.style.fontSize = (2*iScreenScale)+"px";
			OPFace7.style.position = "absolute";
			OPFace7.style.right = (2*iScreenScale)+"px";
			OPFace7.style.top = (36*iScreenScale)+"px";
			var oHint;
			OPFace7.onmouseover = function() {
				if (oHint) return;
				oHint = document.createElement("div");
				oHint.style.position = "absolute";
				oHint.style.textAlign = "center";
				oHint.style.fontSize = (2*iScreenScale)+"px";
				oHint.style.width = (30*iScreenScale)+"px";
				oHint.style.right = (2*iScreenScale)+"px";
				oHint.style.bottom = (4*iScreenScale)+"px";
				oHint.style.backgroundColor = "rgba(204,192,178,0.95)";
				oHint.style.padding = Math.round(iScreenScale/2) +" "+ iScreenScale +"px";
				oHint.style.color = "#363330";
				oHint.innerHTML = toLanguage("Play with 7 ghosts with the same level as the ghost above", "Affronter 7 fantômes du même niveau que le fantôme ci-dessus");
				oHint.style.borderBottomLeftRadius = iScreenScale +"px";
				oHint.style.borderTopRightRadius = iScreenScale +"px";
				oScr.appendChild(oHint);
			}
			OPFace7.onmouseout = function() {
				if (oHint) {oScr.removeChild(oHint);oHint=null;}
			}
			OPFace7.onclick = function() {
				if (oHint) {oScr.removeChild(oHint);oHint=null;}
				multiGhosts(gTimes);
			}
			oScr.appendChild(OPFace7);
		}
		else {
			if (ghostsData) {
				alert(language ? 'No other record for this circuit yet':'Aucun autre record pour ce circuit');
				oScr.style.visibility = "visible";
				gID = -1;
				document.body.style.cursor = "default";
			}
			else {
				oScr.innerHTML = "";
				try {
					oContainers[0].removeChild(oScr);
				}
				catch (e) {
				}
				document.body.style.cursor = "default";
				gPersos.length = 0;
				resetGame(aAvailableMaps[map]);
			}
		}
	}
	function otherGhosts() {
		document.body.style.cursor = "progress";
		if (ghostsData)
			oScr.style.visibility = "hidden";
		xhr("otherghosts.php", "map="+ getCreationId(oMaps[aAvailableMaps[map]]) +"&type="+ getCreationTable() +"&cc="+ getActualCc(), function(reponse) {
			if (reponse) {
				try {
					gTimes = eval(reponse);
				}
				catch (e) {
					return false;
				}
				showGhosts();
				return true;
			}
			return false;
		});
	}

	function seeGhost(replay) {
		if (replay) {
			pause = true;
			fInfos.replay = true;
			gSelectedPerso = strPlayer[0];
		}
		if (gID == -1) {
			oScr.innerHTML = "";
			oContainers[0].removeChild(oScr);
			gOverwriteRecord = 1;
			if (replay) {
				strPlayer[0] = ghostsData[1];
				iRecord = ghostsData[3];
				iLapTimes = ghostsData[4];
				iTrajet = ghostsData[5];
			}
			else {
				gPersos = [ghostsData[1]];
				iLapTimes = ghostsData[4];
				jTrajets = [ghostsData[5]];
			}
			resetGame(aAvailableMaps[map]);
		}
		else {
			oScr.innerHTML = "";
			oContainers[0].removeChild(oScr);
			document.body.style.cursor = "progress";
			var xhrUrl, xhrData;
			if (gIDs) {
				xhrUrl = "ghostsrace.php";
				xhrData = "";
				for (var i=0;i<gIDs.length;i++) {
					if (i)
						xhrData += "&";
					xhrData += "id"+i+"="+gTimes[gIDs[i]][0];
				}
			}
			else {
				xhrUrl = "ghostrace.php";
				xhrData = "id="+ gTimes[gID][0];
			}
			xhr(xhrUrl, xhrData, function(reponse) {
				if (reponse) {
					var gCourse;
					try {
						gCourse = eval(reponse);
					}
					catch (e) {
						return false;
					}
					if (gIDs) {
						if (replay) {
							strPlayer[0] = gTimes[gIDs[0]][1];
							iRecord = gTimes[gIDs[0]][3];
							iLapTimes = gTimes[gIDs[0]][4];
							iTrajet = gCourse[0];
						}
						gPersos = [];
						for (var i=0;i<gIDs.length;i++)
							gPersos.push(gTimes[gIDs[i]][1]);
						jTrajets = gCourse;
					}
					else {
						if (replay) {
							strPlayer[0] = gTimes[gID][1];
							iRecord = gTimes[gID][3];
							iLapTimes = gTimes[gID][4];
							iTrajet = gCourse;
						}
						else {
							gPersos = [gTimes[gID][1]];
							iLapTimes = gTimes[gID][4];
							jTrajets = [gCourse];
						}
					}
					resetGame(aAvailableMaps[map]);
					return true;
				}
				return false;
			});
		}
	}

	var gTimes;
	var gID = -1;
	var gIDs;

	oGhost.appendChild(oTimeTd);
	oTable.appendChild(oGhost);

	oScr.appendChild(oTable);

	var oPInput = document.createElement("input");
	oPInput.type = "button";
	oPInput.value = toLanguage("Face with this ghost", "Affronter ce fantôme");
	oPInput.style.fontSize = (3*iScreenScale)+"px";
	oPInput.style.position = "absolute";
	oPInput.style.left = (22*iScreenScale-10)+"px";
	oPInput.style.top = (20*iScreenScale)+"px";
	oPInput.style.width = (37*iScreenScale+31)+"px";
	oPInput.onclick = function() {
		seeGhost(false);
	}
	oScr.appendChild(oPInput);

	var oPInput = document.createElement("input");
	oPInput.type = "button";
	oPInput.value = toLanguage("See race", "Voir la course");
	oPInput.style.fontSize = (3*iScreenScale)+"px";
	oPInput.style.position = "absolute";
	oPInput.style.left = (22*iScreenScale-10)+"px";
	oPInput.style.top = (25*iScreenScale)+"px";
	oPInput.style.width = (37*iScreenScale+31)+"px";
	oPInput.onclick = function() {
		seeGhost(true);
	};
	oScr.appendChild(oPInput);

	var oPInput = document.createElement("input");
	oPInput.type = "button";
	oPInput.value = toLanguage("Play alone", "Jouer seul");
	oPInput.style.fontSize = (3*iScreenScale)+"px";
	oPInput.style.position = "absolute";
	oPInput.style.left = (22*iScreenScale-10)+"px";
	oPInput.style.top = (30*iScreenScale)+"px";
	oPInput.style.width = (37*iScreenScale+31)+"px";
	oPInput.onclick = function() {
		oScr.innerHTML = "";
		oContainers[0].removeChild(oScr);
		gPersos.length = 0;
		resetGame(aAvailableMaps[map]);
	}
	oScr.appendChild(oPInput);

	var oPInput = document.createElement("input");
	oPInput.type = "button";
	oPInput.value = toLanguage("Back", "Retour");
	oPInput.style.fontSize = (2*iScreenScale)+"px";
	oPInput.style.position = "absolute";
	oPInput.style.left = (2*iScreenScale)+"px";
	oPInput.style.top = (36*iScreenScale)+"px";
	oPInput.onclick = function() {
		if ((gID == -1) || !ghostsData) {
			oScr.innerHTML = "";
			oContainers[0].removeChild(oScr);
			if (isSingle)
				selectPlayerScreen(0);
			else
				selectRaceScreen(map-map%4);
		}
		else {
			writeTime(ghostsData[1],ghostsData[2],ghostsData[3],ghostsData[4]);
			oScr.removeChild(document.getElementById("fGauche"));
			oScr.removeChild(document.getElementById("ffGauche"));
			oScr.removeChild(document.getElementById("fDroite"));
			oScr.removeChild(document.getElementById("ffDroite"));
			oScr.removeChild(OPFace7);
			OPFace.style.display = "";
			gID = -1;
		}
	}
	oScr.appendChild(oPInput);

	var OPFace, OPFace7;
	if (ghostsData) {
		var OPFace = document.createElement("input");
		OPFace.type = "button";
		OPFace.value = toLanguage("Face with another player...", "Affronter un autre joueur...");
		OPFace.style.fontSize = (2*iScreenScale)+"px";
		OPFace.style.position = "absolute";
		OPFace.style.right = (2*iScreenScale)+"px";
		OPFace.style.top = (36*iScreenScale)+"px";
		OPFace.onclick = otherGhosts;
		oScr.appendChild(OPFace);
		oContainers[0].appendChild(oScr);
		if (ghostsData)
			writeTime(ghostsData[1],ghostsData[2],ghostsData[3],ghostsData[4]);
		document.body.style.cursor = "default";
		if (otherGhostsData) {
			gID = otherGhostsData.id;
			gTimes = otherGhostsData.times;
			showGhosts();
		}
	}
	else
		otherGhosts();

	updateMenuMusic(1);
}
function isChallengeTtCompatible() {
	if (!clSelected) return true;
	var challengeGoal = challengeRules[clSelected.data.goal.type];
	return challengeGoal.is_tt_compatible;
}
function escapeSpecialChars(s) {
	if (!s) return "";
	return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
}
function stripSpecialChars(s) {
	return s.replace(/&[#\w]+;/g, "_").replace(/<\w+>(.+?)<\/\w+>/g, '$1');
}
function mapNameOf(mScreenScale, mID) {
	var oMapName = document.createElement("div");
	var mapFS = isCup ? Math.min(Math.max(9/Math.sqrt(stripSpecialChars(lCircuits[mID]).length), 1.4), 4) : 2.1;
	oMapName.style.fontSize = Math.round(mScreenScale*mapFS) +"px";
	oMapName.className = "mapname";
	oMapName.style.textAlign = "center";
	oMapName.innerHTML = dCircuits[mID];
	var oMapPrefix = oMapName.querySelector("small");
	if (oMapPrefix) oMapPrefix.style.fontSize = (iScreenScale*2)+"px";
	return oMapName;
}
