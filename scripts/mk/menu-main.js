function selectTypeScreen() {
	if (typeof MK_DEV !== "undefined" && MK_DEV) mkDevLog("screen", {name: "main"});
	var oScr = document.createElement("div");

	var oStyle = oScr.style;

	oStyle.width = (iWidth*iScreenScale)+"px";
	oStyle.height = (iHeight*iScreenScale)+"px";
	oStyle.border = "solid 1px black";
	oStyle.backgroundColor = "black";

	var oTitle = new Image();
	oTitle.src = "images/mariokart.png";
	oTitle.style.position = "absolute";
	oTitle.style.width = Math.round(42.5*iScreenScale)+"px";
	oTitle.style.height = (5*iScreenScale)+"px";
	oTitle.style.left = Math.round((iWidth-42.5)/2*iScreenScale)+"px";
	oTitle.style.top = (iScreenScale*2)+"px";
	oScr.appendChild(oTitle);

	var oStyle = oScr.style;

	oStyle.width = (iWidth*iScreenScale)+"px";
	oStyle.height = (iHeight*iScreenScale)+"px";
	oStyle.border = "solid 1px black";
	oStyle.backgroundColor = "black";
	oContainers[0].appendChild(oScr);

	if (page == "MK") {
		var oButtonsTop = 11;

		var oPInput = document.createElement("input");
		oPInput.type = "button";
		oPInput.value = "Grand Prix";
		oPInput.style.fontSize = (3*iScreenScale)+"px";
		oPInput.style.position = "absolute";
		oPInput.style.left = (10*iScreenScale)+"px";
		oPInput.style.top = (oButtonsTop*iScreenScale)+"px";
		oPInput.style.width = (29*iScreenScale)+"px";

		oPInput.onclick = function() {
			course = "GP";
			oScr.innerHTML = "";
			oContainers[0].removeChild(oScr);
			selectPlayerScreen(0);
		};
		oScr.appendChild(oPInput);

		var oPInput = document.createElement("input");
		oPInput.type = "button";
		oPInput.value = toLanguage("Time trial", "Contre-la-montre");
		oPInput.style.fontSize = (3*iScreenScale)+"px";
		oPInput.style.position = "absolute";
		oPInput.style.left = (41*iScreenScale)+"px";
		oPInput.style.top = (oButtonsTop*iScreenScale)+"px";
		oPInput.style.width = (29*iScreenScale)+"px";
		oPInput.onclick = function() {
			course = "CM";
			oScr.innerHTML = "";
			oContainers[0].removeChild(oScr);
			selectPlayerScreen(0);
		};

		oScr.appendChild(oPInput);

		var oPInput = document.createElement("input");
		oPInput.type = "button";
		oPInput.value = toLanguage("VS", "Course VS");
		oPInput.style.fontSize = (3*iScreenScale)+"px";
		oPInput.style.position = "absolute";
		oPInput.style.left = iScreenScale +"px";
		oPInput.style.top = ((oButtonsTop+8)*iScreenScale)+"px";
		oPInput.style.width = (29*iScreenScale)+"px";

		oPInput.onclick = function() {
			course = "VS";
			oScr.innerHTML = "";
			oContainers[0].removeChild(oScr);
			selectNbJoueurs();
		};
		oScr.appendChild(oPInput);

		var oPInput = document.createElement("input");
		oPInput.type = "button";
		oPInput.value = toLanguage("Battle", "Bataille");
		oPInput.style.fontSize = (3*iScreenScale)+"px";
		oPInput.style.position = "absolute";
		oPInput.style.left = (50*iScreenScale)+"px";
		oPInput.style.top = ((oButtonsTop+8)*iScreenScale)+"px";
		oPInput.style.width = (29*iScreenScale)+"px";
		oPInput.onclick = function() {
			course = "BB";
			oScr.innerHTML = "";
			oContainers[0].removeChild(oScr);
			selectNbJoueurs();
		};
		oScr.appendChild(oPInput);

		var oPInput = document.createElement("input");
		oPInput.type = "button";
		oPInput.value = toLanguage("Track builder", "Éditeur de circuit");
		oPInput.style.fontSize = (3*iScreenScale)+"px";
		oPInput.style.position = "absolute";
		oPInput.style.left = (10*iScreenScale)+"px";
		oPInput.style.top = ((oButtonsTop+16)*iScreenScale)+"px";
		oPInput.style.width = (29*iScreenScale)+"px";
		oPInput.onclick = function() {
			oScr.innerHTML = "";
			oContainers[0].removeChild(oScr);
			selectTypeCreate();
		}
		oScr.appendChild(oPInput);

		var oPInput = document.createElement("input");
		oPInput.type = "button";
		oPInput.value = toLanguage("Online race", "Course en ligne");
		oPInput.style.fontSize = (3*iScreenScale)+"px";
		oPInput.style.position = "absolute";
		oPInput.style.left = (41*iScreenScale)+"px";
		oPInput.style.top = ((oButtonsTop+16)*iScreenScale)+"px";
		oPInput.style.width = (29*iScreenScale)+"px";
		oPInput.onclick = function() {
			course = "VS";
			oScr.innerHTML = "";
			oContainers[0].removeChild(oScr);
			selectOnlineScreen();
		}
		oScr.appendChild(oPInput);

		var oPInput = document.createElement("input");
		oPInput.type = "button";
		oPInput.value = toLanguage("Home", "Accueil");
		oPInput.style.fontSize = (2*iScreenScale)+"px";
		oPInput.style.position = "absolute";
		oPInput.style.left = (2*iScreenScale)+"px";
		oPInput.style.top = (35*iScreenScale + 2)+"px";
		oPInput.onclick = function() {
			document.location.href = "index.php";
		}
		oScr.appendChild(oPInput);
	}
	else {
		var oButtonsTop = 12;

		var oModes = [toLanguage("VS", "Course VS")];
		var oModeIds = ["VS"];
		if (!isSingle) {
			oModes.unshift("Grand Prix");
			oModeIds.unshift("GP");
		}
		if (hasChallenges() || canManageChallenges) {
			oModes.push(toLanguage("Challenges", "Défis"));
			oModeIds.push("CH");
		}
		if (nid || !isSingle) {
			oModes.push(toLanguage("Time Trial", "Contre-la-montre"));
			oModeIds.push("CM");
		}
		if (nid && (!isSingle||!complete||cShared)) {
			oModes.push(toLanguage("Online race", "Course en ligne"));
			oModeIds.push("CL");
		}
		if (!isSingle && cupScore) {
			var oCup = new Image();
			oCup.src = "images/cups/cup"+ (4-cupScore) +".png";
			oCup.style.width = Math.round(4 * iScreenScale) + "px";
			oCup.style.height = Math.round(4 * iScreenScale) + "px";
			oCup.style.position = "absolute"
			if (oModes.length < 5) {
				oCup.style.left = (3*iScreenScale)+"px";
				oCup.style.top = Math.round((oButtonsTop+4)*iScreenScale)+"px";
			}
			else {
				oCup.style.left = (5*iScreenScale)+"px";
				oCup.style.top = Math.round((oButtonsTop-1)*iScreenScale)+"px";
			}
			oCup.className = "pixelated";
			oScr.appendChild(oCup);
		}

		for (i=0;i<oModes.length;i++) {
			var oPInput = document.createElement("input");
			oPInput.type = "button";
			oPInput.value = oModes[i];
			oPInput.style.position = "absolute";
			if (oModes.length < 4) {
				oTitle.style.top = (iScreenScale*3)+"px";
				oPInput.style.left = (20*iScreenScale)+"px";
				oPInput.style.top = Math.round((oButtonsTop+i*6.5)*iScreenScale)+"px";
				oPInput.style.width = (38*iScreenScale)+"px";
				oPInput.style.fontSize = Math.round(3.5*iScreenScale)+"px";
			}
			else if (oModes.length == 4) {
				oTitle.style.top = (iScreenScale*4)+"px";
				oPInput.style.left = ((8+(i%2)*36)*iScreenScale)+"px";
				oPInput.style.top = ((oButtonsTop+4+Math.floor(i/2)*8)*iScreenScale)+"px";
				oPInput.style.width = (28*iScreenScale)+"px";
				oPInput.style.fontSize = (3*iScreenScale)+"px";
			}
			else {
				var buttonsPos = [[10,oButtonsTop-1],[40,oButtonsTop-1],[25,oButtonsTop+7],[10,oButtonsTop+15],[40,oButtonsTop+15]];
				var buttonPos = buttonsPos[i];
				oPInput.style.left = (buttonPos[0]*iScreenScale)+"px";
				oPInput.style.top = (buttonPos[1]*iScreenScale)+"px";
				oPInput.style.fontSize = (3*iScreenScale)+"px";
				oPInput.style.width = (29*iScreenScale)+"px";
			}
			if (!oPInput.dataset)
				oPInput.dataset = {};
			oPInput.dataset.course = oModeIds[i];

			oPInput.onclick = function() {
				course = this.dataset.course;
				if (course == "CL")
					document.location.href = onlineModeLink();
				else {
					oScr.innerHTML = "";

					oContainers[0].removeChild(oScr);
					if (course == "VS")
						selectNbJoueurs();
					else if (course == "CH")
						selectChallengesScreen();
					else
						selectPlayerScreen(0);
				}
			};
			oScr.appendChild(oPInput);
		}

		var oPInput = document.createElement("input");
		oPInput.type = "button";
		oPInput.value = toLanguage("Back", "Retour");
		oPInput.style.fontSize = (2*iScreenScale)+"px";
		oPInput.style.position = "absolute";
		oPInput.style.left = (2*iScreenScale)+"px";
		oPInput.style.top = (35*iScreenScale)+"px";
		oPInput.onclick = function() {
			exitCircuit();
		}
		oScr.appendChild(oPInput);
	}

	var oEnglish = document.createElement("img");
	oEnglish.src = "images/english.png";
	oEnglish.alt = "En";
	oEnglish.style.position = "absolute";
	oEnglish.style.left = (68*iScreenScale)+"px";
	oEnglish.style.top = (35*iScreenScale)+"px";
	oEnglish.style.width = (4*iScreenScale)+"px";
	oEnglish.style.height = Math.round(8*iScreenScale/3)+"px";

	var oFrench = document.createElement("img");
	oFrench.src = "images/french.png";
	oEnglish.alt = "Fr";
	oFrench.style.position = "absolute";
	oFrench.style.left = (74*iScreenScale)+"px";
	oFrench.style.top = (35*iScreenScale)+"px";
	oFrench.style.width = (4*iScreenScale)+"px";
	oFrench.style.height = Math.round(8*iScreenScale/3)+"px";

	var oSelected = language ? oEnglish:oFrench, oButton = language ? oFrench:oEnglish;
	oSelected.style.border = "solid 1px "+ primaryColor;
	oButton.style.border = "solid 1px transparent";
	oButton.style.cursor = "pointer";
	oButton.onmouseover = function() {
		oButton.style.border = "solid 1px "+ primaryColor;
	}
	oButton.onmouseout = function() {
		oButton.style.border = "solid 1px transparent";
	}
	oButton.onclick = function() {
		language = !language;
		xhr("setLanguage.php", "nLanguage="+ language*1, function(reponse) {
			if (reponse == 1) {
				location.reload();
				return true;
			}
			else
				return false;
		});
	}

	oScr.appendChild(oEnglish);
	oScr.appendChild(oFrench);

	updateMenuMusic(0);
}
function selectMainPage() {
	switch (page) {
		case "OL":
			if (mId)
				selectPlayerScreen(0);
			else
				connexion();
			break;
		case "MK":
			selectTypeScreen();
			break;
		case "CI":
		case "MA":
			if (nid)
				selectTypeScreen();
			else {
				course = "VS";
				selectNbJoueurs();
			}
			break;
		case "BA":
		case "AR":
			course = "BB";
			selectNbJoueurs();
	}
}

function selectNbJoueurs(force) {
	if (clSelected && !force) {
		selectPlayerScreen(0);
		return;
	}

	var oScr = document.createElement("div");
	var oStyle = oScr.style;

	oStyle.width = (iWidth*iScreenScale)+"px";
	oStyle.height = (iHeight*iScreenScale)+"px";
	oStyle.border = "solid 1px black";
	oStyle.backgroundColor = "black";

	oScr.appendChild(toTitle(toLanguage("Number of players", "Nombre de joueurs"), 0.5));

	var oPInput = document.createElement("input");
	oPInput.type = "button";
	oPInput.value = toLanguage("Back", "Retour");
	oPInput.style.fontSize = (2*iScreenScale)+"px";
	oPInput.style.position = "absolute";
	oPInput.style.left = (2*iScreenScale)+"px";
	oPInput.style.top = (35*iScreenScale)+"px";
	oPInput.onclick = function() {
		if (!isBattle && (!isCup||nid)) {
			oScr.innerHTML = "";
			oContainers[0].removeChild(oScr);
			selectTypeScreen();
		}
		else
			exitCircuit();
	}
	oScr.appendChild(oPInput);

	var sShared = (isBattle&&cShared);

	for (i=1;i<=2;i++) {
		var oPInput = document.createElement("input");
		oPInput.type = "button";
		oPInput.id = "select-nbj-"+i;
		oPInput.value = i + (i<2 ? "  " : " ") + toLanguage("player","joueur") + (i<2 ? " " : "s");
		oPInput.style.fontSize = (4*iScreenScale)+"px";
		oPInput.style.position = "absolute";
		oPInput.style.left = ((sShared?26:27)*iScreenScale)+"px";
		oPInput.style.top = (((sShared?7:10)+i*(sShared?7:8))*iScreenScale)+"px";
		if (sShared)
			oPInput.style.width = (22*iScreenScale) +"px";

		oPInput.onclick = function() {
			oScr.innerHTML = "";
			oContainers[0].removeChild(oScr);
			if (this.value.charAt(0) == "2") {
				clSelected = null;
				var oContainer2 = oContainers[0].cloneNode(false);
				oContainer2.style.left = (12+iWidth*iScreenScale)+"px";
				oContainers.push(oContainer2);
			}
			selectPlayerScreen(0);
		};
		oScr.appendChild(oPInput);
	}
	if (sShared) {
		var oPInput = document.createElement("input");
		oPInput.type = "button";
		oPInput.value = toLanguage(" Online mode ", "Mode en ligne");
		oPInput.style.fontSize = (3*iScreenScale)+"px";
		oPInput.style.position = "absolute";
		oPInput.style.left = (26*iScreenScale)+"px";
		oPInput.style.top = (30*iScreenScale)+"px";
		oPInput.style.width = (22*iScreenScale)+"px";
		oPInput.style.paddingTop = Math.round(iScreenScale*0.5) +"px";
		oPInput.style.paddingBottom = Math.round(iScreenScale*0.5) +"px";
		oPInput.onclick = function() {
			document.location.href = onlineModeLink();
		}
		oScr.appendChild(oPInput);
	}
	oContainers[0].appendChild(oScr);

	if ((canManageChallenges || hasChallenges()) && (!nid || isBattle)) {
		var oPInput = document.createElement("input");
		oPInput.type = "button";
		oPInput.value = toLanguage("Challenges...", "Défis...");
		oPInput.style.fontSize = (2*iScreenScale)+"px";
		oPInput.style.position = "absolute";
		oPInput.style.right = (2*iScreenScale)+"px";
		oPInput.style.top = (35*iScreenScale)+"px";
		oPInput.onclick = function() {
			oScr.innerHTML = "";
			oContainers[0].removeChild(oScr);
			selectChallengesScreen();
		}
		oScr.appendChild(oPInput);
	}

	updateMenuMusic(0);
}

function selectOnlineScreen(options) {
	var oScr = document.createElement("div");
	var oStyle = oScr.style;

	oStyle.width = (iWidth*iScreenScale)+"px";
	oStyle.height = (iHeight*iScreenScale)+"px";
	oStyle.border = "solid 1px black";
	oStyle.backgroundColor = "black";

	oScr.appendChild(toTitle(toLanguage("Online mode", "Mode en ligne"), 2));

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
		selectTypeScreen();
	}
	oScr.appendChild(oPInput);

	var oPInput = document.createElement("input");
	oPInput.type = "button";
	oPInput.value = toLanguage("More options...", "Plus d'options...");
	oPInput.style.fontSize = (2*iScreenScale)+"px";
	oPInput.style.position = "absolute";
	oPInput.style.left = (60*iScreenScale)+"px";
	oPInput.style.top = (35*iScreenScale)+"px";
	oPInput.onclick = function() {
		oScr.innerHTML = "";
		oContainers[0].removeChild(oScr);
		privateGameOptions(options, function(newOptions) {
			if (newOptions) {
				options = newOptions;
				if (!isCustomOptions(options))
					options = null;
			}
			selectOnlineScreen(options);
		});
	}
	oScr.appendChild(oPInput);

	// Ranked is a third way to play online, but only for players who have already queued for
	// it: this screen is where most people pick how to play, and it must not crowd out normal
	// online for everyone else. Three buttons sit a row higher so the spacing stays even and
	// the last one clears the menu links; on their own the original two keep their places.
	var showRanked = ((typeof loungeRegular !== "undefined") && loungeRegular);
	var modeTop = showRanked ? 14:17;
	var modeGap = showRanked ? 7 : 8;
	function onlineModeButton(labelEn, labelFr, row, onclick) {
		var button = document.createElement("input");
		button.type = "button";
		button.value = toLanguage(labelEn, labelFr);
		button.style.fontSize = Math.round(3.5*iScreenScale)+"px";
		button.style.position = "absolute";
		button.style.left = (22*iScreenScale)+"px";
		button.style.top = ((modeTop + row*modeGap)*iScreenScale)+"px";
		button.style.width = (36*iScreenScale)+"px";
		button.onclick = onclick;
		oScr.appendChild(button);
		return button;
	}

	onlineModeButton("VS mode", "Course VS", 0, function() {
		oScr.innerHTML = "";
		oContainers[0].removeChild(oScr);
		openOnlineMode(false, options);
	});
	onlineModeButton("Battle mode", "Bataille de ballons", 1, function() {
		oScr.innerHTML = "";
		oContainers[0].removeChild(oScr);
		openOnlineMode(true, options);
	});
	if (showRanked) {
		var rankedBtn = onlineModeButton("Ranked mode", "Mode classé", 2, function() {
			document.location.href = "ranked.php";
		});
		rankedBtn.title = toLanguage(
			"Play ranked mogis: you are matched with players of your level, and every race moves your MMR on the CT Lounge ladder.",
			"Jouez des mogis classés : vous êtes placé face à des joueurs de votre niveau, et chaque course fait bouger votre MMR au classement du CT Lounge."
		);
		rankedBtn.style.color = "white";
	}

	oContainers[0].appendChild(oScr);

	updateMenuMusic(0);
}

// A lineup the player is still in outlives the overlay being shut: the lounge keeps polling
// behind the scenes, because it is what navigates this window when the mogi starts. This chip
// is what says so - closing used to leave no trace, and a mogi would run without its player.
var loungeQueuedChip = null;
function showLoungeQueuedChip(state, reopen) {
	if (!loungeQueuedChip) {
		loungeQueuedChip = document.createElement("button");
		loungeQueuedChip.type = "button";
		loungeQueuedChip.id = "lounge-queued-chip";
		loungeQueuedChip.style.position = "fixed";
		loungeQueuedChip.style.right = "16px";
		loungeQueuedChip.style.bottom = "16px";
		loungeQueuedChip.style.zIndex = "20099";
		loungeQueuedChip.style.padding = "8px 14px";
		loungeQueuedChip.style.font = "bold 14px Tahoma, Verdana, sans-serif";
		loungeQueuedChip.style.background = "#2B3150";
		loungeQueuedChip.style.color = "#FEFF3F";
		loungeQueuedChip.style.border = "outset 2px #5A6088";
		loungeQueuedChip.style.borderRadius = "5px";
		loungeQueuedChip.style.cursor = "pointer";
		loungeQueuedChip.style.boxShadow = "0 2px 12px rgba(0,0,0,0.6)";
		document.body.appendChild(loungeQueuedChip);
	}
	loungeQueuedChip.onclick = reopen;
	var label = toLanguage("Ranked lineup", "Effectif classé");
	if (state.threshold && (state.players < state.threshold))
		label += " " + state.players + "/" + state.threshold;
	else
		label += " – " + toLanguage("starting", "démarre");
	if (state.strikes)
		label += " · " + state.strikes + " strike" + ((state.strikes > 1) ? "s":"");
	loungeQueuedChip.textContent = label;
	loungeQueuedChip.title = toLanguage(
		"You are still in a ranked lineup. Click to go back to it.",
		"Vous êtes toujours dans un effectif classé. Cliquez pour y retourner."
	);
}
function hideLoungeQueuedChip() {
	if (loungeQueuedChip && loungeQueuedChip.parentNode)
		loungeQueuedChip.parentNode.removeChild(loungeQueuedChip);
	loungeQueuedChip = null;
}

window.openLoungeOverlay = openLoungeOverlay;
function openLoungeOverlay(opts) {
	var oExisting = document.getElementById("lounge-overlay");
	if (oExisting) {
		// shut earlier while queued, so it is still in there polling: show it again rather
		// than start a second lounge beside the first
		oExisting.style.visibility = "";
		oExisting.style.pointerEvents = "";
		hideLoungeQueuedChip();
		return;
	}
	if (!opts) opts = {};
	var oOverlay = document.createElement("div");
	oOverlay.id = "lounge-overlay";
	oOverlay.style.position = "fixed";
	oOverlay.style.left = "0";
	oOverlay.style.top = "0";
	oOverlay.style.width = "100%";
	oOverlay.style.height = "100%";
	oOverlay.style.backgroundColor = "rgba(0,0,0,0.85)";
	oOverlay.style.zIndex = "20100";
	oOverlay.style.display = "flex";
	oOverlay.style.alignItems = "center";
	oOverlay.style.justifyContent = "center";

	var oFrame = document.createElement("iframe");
	var aFrameParams = [];
	if (opts.perso)
		aFrameParams.push("perso=" + encodeURIComponent(opts.perso));
	if (opts.tab)
		aFrameParams.push("tab=" + encodeURIComponent(opts.tab));
	oFrame.src = "lounge.php" + (aFrameParams.length ? ("?" + aFrameParams.join("&")) : "");
	oFrame.style.width = "min(960px, 95vw)";
	oFrame.style.height = "min(720px, 92vh)";
	oFrame.style.border = "outset 3px #5A6088";
	oFrame.style.borderRadius = "6px";
	oFrame.style.background = "#0A0C15";
	oFrame.style.boxShadow = "0 8px 32px rgba(0,0,0,0.7)";
	oOverlay.appendChild(oFrame);

	var oClose = document.createElement("button");
	oClose.type = "button";
	oClose.textContent = "✕";
	oClose.title = toLanguage("Close", "Fermer");
	oClose.style.position = "absolute";
	oClose.style.top = "16px";
	oClose.style.right = "16px";
	oClose.style.width = "36px";
	oClose.style.height = "36px";
	oClose.style.fontSize = "18px";
	oClose.style.background = "#2B3150";
	oClose.style.color = "#FEFF3F";
	oClose.style.border = "outset 2px #5A6088";
	oClose.style.borderRadius = "5px";
	oClose.style.cursor = "pointer";
	oClose.onclick = closeLoungeOverlay;
	oOverlay.appendChild(oClose);

	// Opened over the ranked flow there is no game screen underneath - it was replaced to get
	// here - so closing has nowhere to put the player. Not somewhere the cross can be obeyed.
	function canCloseWhileQueued() {
		return !opts.perso;
	}
	function syncCloseButton() {
		var refuses = (oLoungeState.queued && !canCloseWhileQueued());
		oClose.style.opacity = refuses ? "0.45":"";
		oClose.style.cursor = refuses ? "default":"pointer";
		oClose.title = refuses
			? toLanguage("You are in a ranked lineup", "Vous êtes dans un effectif classé")
			: toLanguage("Close", "Fermer");
	}
	var oNotice = null, noticeTimer = null;
	function showLoungeNotice(text) {
		if (!oNotice) {
			oNotice = document.createElement("div");
			oNotice.id = "lounge-notice";
			oNotice.style.position = "absolute";
			oNotice.style.left = "50%";
			// clear of the cross it is explaining, which sits in the corner at 16px
			oNotice.style.top = "62px";
			oNotice.style.transform = "translateX(-50%)";
			oNotice.style.maxWidth = "min(520px, 80vw)";
			oNotice.style.padding = "9px 15px";
			oNotice.style.font = "bold 14px Tahoma, Verdana, sans-serif";
			oNotice.style.textAlign = "center";
			oNotice.style.background = "#6A1A1A";
			oNotice.style.color = "#FFD9CF";
			oNotice.style.border = "outset 2px #9C4444";
			oNotice.style.borderRadius = "5px";
			oNotice.style.boxShadow = "0 2px 12px rgba(0,0,0,0.6)";
			oOverlay.appendChild(oNotice);
		}
		oNotice.textContent = text;
		if (noticeTimer) clearTimeout(noticeTimer);
		noticeTimer = setTimeout(function() {
			if (oNotice.parentNode)
				oNotice.parentNode.removeChild(oNotice);
			oNotice = null;
		}, 5000);
	}

	function onKey(e) {
		if (e.key === "Escape") closeLoungeOverlay();
	}
	var oLoungeState = { queued: false };
	function isLoungeOverlayHidden() {
		return (oOverlay.style.visibility === "hidden");
	}
	function onLoungeMessage(e) {
		if ((e.source !== oFrame.contentWindow) || !e.data || !e.data.mkpcLounge)
			return;
		oLoungeState = e.data;
		syncCloseButton();
		// the lounge plays its own music through the mode vote
		setLoungeVoteMusic(!!oLoungeState.voteMusic);
		// dropped out, or the mogi ended, while the overlay was shut
		if (!oLoungeState.queued && isLoungeOverlayHidden())
			destroyLoungeOverlay();
		else if (oLoungeState.queued && isLoungeOverlayHidden())
			showLoungeQueuedChip(oLoungeState, function() { openLoungeOverlay(); });
	}
	function destroyLoungeOverlay() {
		setLoungeVoteMusic(false);
		document.removeEventListener("keydown", onKey);
		window.removeEventListener("message", onLoungeMessage);
		hideLoungeQueuedChip();
		if (oOverlay.parentNode)
			oOverlay.parentNode.removeChild(oOverlay);
	}
	function closeLoungeOverlay() {
		if (oLoungeState.queued) {
			// Nowhere to go: hiding the overlay would leave a dark screen and a chip, which is
			// no use to anybody. Say why it will not close instead - the lounge has to stay
			// put, because it is what takes this window to the race.
			if (!canCloseWhileQueued()) {
				showLoungeNotice(toLanguage(
					"You are in a ranked lineup - leave it below before closing the lounge.",
					"Vous êtes dans un effectif classé : quittez-le ci-dessous avant de fermer le lounge."
				));
				return;
			}
			// Still in a lineup, and there is a screen to go back to: keep the lounge running
			// out of sight, and leave the chip behind as the way back in.
			// visibility rather than display: display:none takes the frame out of the tree and
			// its timers with it, and this lounge still has a race to send the player to.
			oOverlay.style.visibility = "hidden";
			oOverlay.style.pointerEvents = "none";
			showLoungeQueuedChip(oLoungeState, function() { openLoungeOverlay(); });
			return;
		}
		destroyLoungeOverlay();
		// the ranked flow replaces the game screen, so there is nothing to go back to
		if (opts.perso)
			document.location.reload();
	}
	document.addEventListener("keydown", onKey);
	window.addEventListener("message", onLoungeMessage);

	document.body.appendChild(oOverlay);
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
function challengesCollabParam() {
	if (typeof challengesCollabKey !== "undefined" && challengesCollabKey)
		return "&collab="+encodeURIComponent(challengesCollabKey);
	return "";
}
function openChallengeEditor() {
	if (clId && !edittingCircuit)
		document.location.href = "challenges.php?cl="+clId+challengesCollabParam();
	else
		document.location.href = document.location.href.replace(/\/(\w+)\.php\?(.+)$/g, '/challenges.php?page=$1&$2');
}
function getCreationId(oMap) {
	switch (page) {
	case "CI":
	case "AR":
		return oMap.id;
	}
	return oMap.map;
}
function getCreationTable() {
	switch (page) {
	case "CI":
	case "AR":
		return "mkcircuits";
	case "MA":
		return "circuits";
	case "BA":
		return "arenes";
	}
	return "";
}

function selectTypeCreate() {
	var oScr = document.createElement("div");
	var oStyle = oScr.style;

	oStyle.width = (iWidth*iScreenScale)+"px";
	oStyle.height = (iHeight*iScreenScale)+"px";
	oStyle.border = "solid 1px black";
	oStyle.backgroundColor = "black";

	oScr.appendChild(toTitle(toLanguage("Track builder", "Éditeur de circuit")));

	var oModes = [{
		name: toLanguage("Quick mode", "Mode simplifié"),
		description: toLanguage("Create a track in a few clicks thanks to ready-made pieces", "Créez un circuit en quelques clics grâce à des pièces toutes faites"),
		thumbnail: "help/mode-simple.png"
	}, {
		name: toLanguage("Complete mode", "Mode complet"),
		description: toLanguage("Create the track entirely from an image you drew yourself", "Créez entièrement le circuit à partir d'une image dessinée par vous-même"),
		thumbnail: "help/mode-complete.png"
	}];

	var oModesDiv = document.createElement("div");
	oModesDiv.style.position = "absolute";
	oModesDiv.style.left = (iScreenScale*4) +"px";
	oModesDiv.style.top = (iScreenScale*9) +"px";
	oModesDiv.style.width = (iScreenScale*72) +"px";
	for (let i=0;i<oModes.length;i++) {
		var oMode = oModes[i];
		var oDiv = document.createElement("div");
		oDiv.innerHTML =
			'<img src="images/'+oMode.thumbnail+'" alt="'+oMode.name+'" style="height: '+ (iScreenScale*10) +'px" />' +
			'<div style="padding: '+ iScreenScale +'px '+ Math.round(iScreenScale*1.5) +'px">' +
				'<h2 style="font-size: 1.5em; margin: 0">'+ oMode.name +'</h2>' +
				'<div style="color: white">'+ oMode.description +'</div>' +
			'</div>';
		oDiv.style.display = "flex";
		oDiv.style.direction = "column";
		oDiv.style.alignItems = "center";
		oDiv.style.width = "100%";
		oDiv.style.fontSize = Math.round(iScreenScale*1.9) +"px";
		oDiv.style.margin = Math.round(iScreenScale*1.5) +"px 0";
		oDiv.className = "fakebtn";
		oDiv.onclick = function() {
			oScr.innerHTML = "";
			oContainers[0].removeChild(oScr);
			selectTrackCreate(i);
		}
		oModesDiv.appendChild(oDiv);
	}
	oScr.appendChild(oModesDiv);

	var oLink = document.createElement("a");
	oLink.style.color = "#CCF";
	oLink.style.fontSize = Math.round(2.5*iScreenScale)+"px";
	oLink.style.position = "absolute";
	oLink.style.left = (toLanguage(30,29)*iScreenScale)+"px";
	oLink.style.top = (35*iScreenScale)+"px";
	oLink.href = "creations.php";
	oLink.onclick = function() {};
	oLink.innerHTML = toLanguage("List of creations", "Liste des créations");
	oScr.appendChild(oLink);

	oContainers[0].appendChild(oScr);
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
		selectTypeScreen();
	}

	oScr.appendChild(oPInput);

	updateMenuMusic(0);
}

function selectTrackCreate(i) {
	var oScr = document.createElement("div");
	var oStyle = oScr.style;

	oStyle.width = (iWidth*iScreenScale)+"px";
	oStyle.height = (iHeight*iScreenScale)+"px";
	oStyle.border = "solid 1px black";
	oStyle.backgroundColor = "black";

	var oTitle = toTitle(
		i ? toLanguage("Complete track builder", "Éditeur complet")
		  : toLanguage("Quick track builder", "Éditeur simplifié"),
		0
	);
	oTitle.style.fontSize = Math.round(7*iScreenScale)+"px";
	oScr.appendChild(oTitle);

	var oModes = [{
		name: toLanguage("Circuit", "Circuit"),
		url: i ? "draw.php" : "create.php",
		thumbnail: "help/build-circuit.png"
	}, {
		name: toLanguage("Cup - Circuits", "Coupe - Circuits"),
		url: i ? "completecup.php" : "simplecup.php",
		thumbnail: "help/build-cup-circuit.png"
	}, {
		name: toLanguage("Multicup - Circuits", "Multicoupe - Circuits"),
		url: i ? "completecups.php" : "simplecups.php",
		thumbnail: "help/build-multicup-circuit.png"
	}, {
		name: toLanguage("Arena", "Arène"),
		url: i ? "course.php" : "arene.php",
		thumbnail: "help/build-arena.png"
	}, {
		name: toLanguage("Cup - Arenas", "Coupe - Arènes"),
		url: i ? "completecup.php?battle" : "simplecup.php?battle",
		thumbnail: "help/build-cup-arena.png"
	}, {
		name: toLanguage("Multicup - Arenas", "Multicoupe - Arènes"),
		url: i ? "completecups.php?battle" : "simplecups.php?battle",
		thumbnail: "help/build-multicup-arena.png"
	}];
	var oModesDiv = document.createElement("div");
	oModesDiv.style.display = "grid";
	oModesDiv.style.position = "absolute";
	oModesDiv.style.left = (iScreenScale*14) +"px";
	oModesDiv.style.top = (iScreenScale*9) +"px";
	oModesDiv.style.width = (iScreenScale*60) +"px";
	oModesDiv.style.display = "grid";
	oModesDiv.style.gridTemplateColumns = (iScreenScale*14) +"px "+ (iScreenScale*18) +"px "+ (iScreenScale*20) +"px";
	oModesDiv.style.columnGap = (iScreenScale*2) +"px";
	oModesDiv.style.fontSize = (iScreenScale*2) +"px";
	oModesDiv.style.textAlign = "center";
	oModesDiv.style.backgroundColor = "#000C";
	oModesDiv.style.paddingBottom = "1px";
	oModesDiv.style.zIndex = 1;
	for (var i=0;i<oModes.length;i++) {
		var oMode = oModes[i];
		var oDiv = document.createElement("a");
		oDiv.href = oMode.url;
		oDiv.onclick = function() {};
		oDiv.style.display = "block";
		oDiv.style.paddingTop = Math.round(iScreenScale/2) +"px";
		oDiv.style.paddingBottom = Math.round(iScreenScale/4) +"px";
		oDiv.style.marginBottom = Math.round(iScreenScale/4) +"px";
		oDiv.style.color = "#EEE";
		oDiv.style.textDecoration = "none";
		oDiv.style.borderRadius = Math.round(iScreenScale/2) +"px";
		oDiv.innerHTML =
			'<img src="images/'+ oMode.thumbnail +'" style="width: '+ (iScreenScale*10) +'px; height: '+ (iScreenScale*9) +'px" alt="'+ oMode.name +'" />'+
			'<div style="margin-top: '+ Math.round(iScreenScale/2) +'px">'+ oMode.name +'</div>';
		oDiv.onmouseover = function() {
			this.style.backgroundColor = "rgb(38 85 177)";
		};
		oDiv.onmouseout = function() {
			this.style.backgroundColor = "";
		};
		oDiv.style.cursor = "pointer";
		oModesDiv.appendChild(oDiv);
	}
	oScr.appendChild(oModesDiv);

	var oLink = document.createElement("a");
	oLink.style.color = "#CCF";
	oLink.style.fontSize = Math.round(2.5*iScreenScale)+"px";
	oLink.style.position = "absolute";
	oLink.style.left = (toLanguage(30,29)*iScreenScale)+"px";
	oLink.style.top = (36*iScreenScale)+"px";
	oLink.href = "creations.php";
	oLink.onclick = function() {};
	oLink.innerHTML = toLanguage("List of creations", "Liste des créations");
	oScr.appendChild(oLink);

	oContainers[0].appendChild(oScr);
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
		selectTypeCreate();
	}
	oScr.appendChild(oPInput);

	oContainers[0].appendChild(oScr);

	updateMenuMusic(0);
}

