formulaire = document.forms.modes;
if (formulaire.dataset) formulaire.dataset.disabled = "";
else formulaire.dataset = {};

if (window.gamePadEventListener) {
	window.removeEventListener("gamepadconnected", window.gamePadEventListener);
	window.gamePadEventListener = undefined;
}
clearInterval(gamepadMenuEventsHandler);
gamepadMenuEventsHandler = undefined;
if (!refreshGameControls()) {
	window.gamePadEventListener = refreshGameControls;
	window.addEventListener("gamepadconnected", window.gamePadEventListener);
}
if (pause) {
	if (isSingle && !isOnline)
		choose(1);
	else if (fInfos.map != undefined)
		loadMap();
	else
		selectMapScreen();
}
else {
	addOption("pSize", toLanguage("Screen Size","Taille de l'&eacute;cran"),
	"vSize", "screenscale", [
		[4, toLanguage("Very small","Tr&egrave;s petite")],
		[6, toLanguage("Small","Petite")],
		[8, toLanguage("Medium","Moyenne")],
		[10, toLanguage("Large","Large")],
		[12, toLanguage("Very large","Tr&egrave;s large")],
		[-1, toLanguage("Full (F11)","Plein (F11)")],
		[-2, toLanguage("Custom...","Personnalisé...")]
	], (+$mkScreen.dataset.lastsc)||iScreenScale);
	addScreenScaleOption(iScreenScale);
	addOption("pMusic", toLanguage("Music","Musique"),
	"vMusic", "music", [
		[0, toLanguage("Off","D&eacute;sactiv&eacute;e")],
		[1, toLanguage("On","Activ&eacute;e")]
	], bMusic);
	addOption("pSfx", toLanguage("Sound effects","Bruitages"),
	"vSfx", "sfx", [
		[0, toLanguage("Off","D&eacute;sactiv&eacute;s")],
		[1, toLanguage("On","Activ&eacute;s")]
	], iSfx);
	addOption("pFps", toLanguage("Framerate","FPS"),
	"vFps", "fps", [
		[1, "15 FPS"],
		[2, "30 FPS"],
		[4, "60 FPS"],
		[-2, toLanguage("More...","Plus...")]
	], iFps);
	addFpsOption(iFps);
	selectMainPage();

	formulaire.screenscale.onchange = function() {
		var iValue = parseInt(this.item(this.selectedIndex).value);
		MarioKartControl.setScreenScale(iValue);
	}
	formulaire.music.onchange = function() {
		var iValue = parseInt(this.item(this.selectedIndex).value);
		MarioKartControl.setMusic(iValue);
	}
	formulaire.sfx.onchange = function() {
		var iValue = parseInt(this.item(this.selectedIndex).value);
		MarioKartControl.setSfx(iValue);
	}
	formulaire.fps.onchange = function() {
		var iValue = parseInt(this.item(this.selectedIndex).value);
		MarioKartControl.setFps(iValue);
	}
	if (!window.fsevent) {
		window.fsevent = function(e) {
			if (e.keyCode == 122) {
				e.preventDefault();
				var aScreenScale = iScreenScale;
				iScreenScale = +formulaire.screenscale.value;
				formulaire.screenscale.value = -1;
				formulaire.screenscale.onchange();
				if (formulaire.dataset.disabled)
					iScreenScale = aScreenScale;
				return false;
			}
		}
		window.addEventListener("keydown", window.fsevent);
	}

	if (typeof course === 'undefined')
		course = "";
	var $commandes = document.getElementById("commandes");
	if ($commandes) {
		if (!$commandes.dataset) $commandes.dataset = {};
		if ($commandes.innerHTML.length < 10)
			$commandes.dataset.hasCommands = 1;
		if ($commandes.dataset.hasCommands)
			displayCommands();
	}

	if (isFirstLoad) {
		isFirstLoad = false;
		if (hasChallenges()) {
			initSessionStorage();
			xhr("getClSelected.php", null, function(res) {
				if (!res)
					return true;
				try {
					res = JSON.parse(res);
				}
				catch (e) {
					return true;
				}
				if (res.id) {
					for (var type in challenges) {
						for (var cid in challenges[type]) {
							var creationChallenges = challenges[type][cid];
							var challengesList = creationChallenges.list;
							for (var i=0;i<challengesList.length;i++) {
								var challenge = challengesList[i];
								if (challenge.id == res.id) {
									if (!clSelected) {// && !challenge.succeeded) {
										clSelected = challenge;
										clSelected.trackType = type;
										clSelected.trackId = cid;
										clSelected.autoset = res.autoset;
										localStorage.removeItem("itemset."+getItemMode());
										if (!course && clSelected.autoset.course) {
											var oScr = oContainers[0].childNodes[0];
											if (oScr) {
												oScr.innerHTML = "";
												oContainers[0].removeChild(oScr);
												course = clSelected.autoset.course;
												selectPlayerScreen(0);
											}
										}
										showClSelectedPopup();
									}
									return true;
								}
							}
						}
					}
				}
				return true;
			});
		}
	}
}
