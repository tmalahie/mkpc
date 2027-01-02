function selectTrackScreen() {
	selectMapScreen();
}
function selectGamersScreen() {
	if (!isOnline && isTeamPlay())
		selectTeamScreen(0);
	else
		selectPlayerScreen(-1);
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
