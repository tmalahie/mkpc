if (typeof MK_DEV !== "undefined" && MK_DEV) eval(mkDevAttach);

var oMaps = listMaps();

var aAvailableMaps = new Array();
if (typeof Array.isArray === 'undefined') {
	Array.isArray = function(obj) {
		return Object.prototype.toString.call(obj) === '[object Array]';
	}
};
for (circuits in oMaps) {
	aAvailableMaps.push(circuits);
	var oMap = oMaps[circuits];
	if (!oMap.w)
		oMap.w = 512;
	if (!oMap.h)
		oMap.h = 512;
	if (!oMap.tours)
		oMap.tours = 3;
	if (!isCup && !oMap.ext)
		oMap.ext = "png";
	oMap.ref = circuits.replace("map", "")*1;
	if (oMap.aipoints && oMap.aipoints[0] && oMap.aipoints[0].length && !Array.isArray(oMap.aipoints[0][0]))
		oMap.aipoints = [oMap.aipoints];
	if (!oMap.horspistes) {
		oMap.horspistes = {};
		if (oMap.horspiste) {
			oMap.horspistes["herbe"] = oMap.horspiste;
			delete oMap.horspiste;
		}
	}
}
if (isCup && (aAvailableMaps.length > 4))
	isMCups = true;

var iWidth = 80;
var iHeight = 39;
var SPF = 67;
var bMusic = !!optionOf("music");
var iSfx = !!optionOf("sfx");
var iFps = +localStorage.getItem("nbFrames") || 2;
var bLegacyEngine;
var vSfx = 1, vMusic = 1;
{
	var vSettings = localStorage.getItem("settings.vol");
	if (vSettings) {
		vSettings = JSON.parse(vSettings);
		if (vSettings.sfx != null)
			vSfx = vSettings.sfx;
		if (vSettings.music != null)
			vMusic = vSettings.music;
	}
}
var gameMenu;
var primaryColor = "#FEFF3F";

var refreshDatas = isOnline, finishing = false;
var connecte = 1;
var aIDs = new Array();
var tnCourse = 0;
var identifiant;
if (typeof mId !== "undefined")
	identifiant = mId;
if (typeof cShared === 'undefined')
	cShared = (page=="AR" && (nid>0));
if (typeof shareLink !== "undefined") {
	if (shareLink.options) {
		if (shareLink.options.team)
			selectedTeams = 1;
	}
}
var $changeRace = document.getElementById("changeRace");
var myCircuit = ($changeRace != null) && (!$changeRace.dataset || !$changeRace.dataset.collab);
var canManageChallenges = myCircuit || !!challengesCollabParam();

function setFps(iValue) {
	if (iValue == -2) {
		formulaire.fps.value = iFps;
		var customSizeDialog = document.createElement("div");
		customSizeDialog.className = "customOptionDialog";
		customSizeDialog.innerHTML = '<form class="customOptionDialog-content">'+
			'<div class="customOptionDialog-title">'+
				toLanguage("Custom FPS...", "Choix des FPS...") +
			'</div>'+
			'<input type="range" min="1" max="16" step="1" class="customOptionDialog-cursor" />'+
			'<div class="customOptionDialog-textValue"></div>' +
			'<div class="customOptionDialog-submit">'+
				'<input type="submit" value="'+ toLanguage("Confirm", "Valider") +'" />'+
				'<a href="#null" class="customOptionDialog-cancel">'+ toLanguage("Cancel", "Annuler") +'</a>'+
			'</div>' +
		'</form>';
		var $cursor = customSizeDialog.querySelector(".customOptionDialog-cursor");
		var $content = customSizeDialog.querySelector(".customOptionDialog-content");
		function updateFpsVal() {
			var nFps = $cursor.value*15;
			customSizeDialog.querySelector(".customOptionDialog-textValue").innerHTML = nFps +" FPS";
		}
		function closeDialog() {
			document.body.removeChild(customSizeDialog);
		}
		function submitDialog() {
			var nFps = +$cursor.value;
			addFpsOption(nFps);
			setFps(nFps);
			closeDialog();
		}
		$cursor.value = iFps;
		updateFpsVal();
		$cursor.oninput = function() {
			updateFpsVal();
		}
		customSizeDialog.onclick = function(e) {
			submitDialog();
		}
		$content.style.bottom = "5px";
		$content.onclick = function(e) {
			e.stopPropagation();
		}
		$content.onsubmit = function() {
			submitDialog();
			return false;
		}
		customSizeDialog.querySelector(".customOptionDialog-submit a").onclick = function() {
			closeDialog();
			return false;
		}
		document.body.appendChild(customSizeDialog);
		return;
	}
	localStorage.setItem("nbFrames", iValue);
	if (formulaire && formulaire.dataset.disabled) return showParamChangeDisclaimer();
	iFps = iValue;
}

function openFullscreen(elem) {
	if (elem.requestFullscreen) {
		return elem.requestFullscreen();
	} else if (elem.mozRequestFullScreen) { /* Firefox */
		return elem.mozRequestFullScreen();
	} else if (elem.webkitRequestFullscreen) { /* Chrome, Safari and Opera */
		return elem.webkitRequestFullscreen();
	} else if (elem.msRequestFullscreen) { /* IE/Edge */
		return elem.msRequestFullscreen();
	}
}

var $mkScreen = document.getElementById("mariokartcontainer");
if (!$mkScreen.dataset) $mkScreen.dataset = {};
updateCtnFullScreen = function(isFullScreen) {
	$mkScreen.dataset.fs = isFullScreen ? 1:"";
	if (isFullScreen) {
		var eRatio = Math.min(screen.width/(iWidth*iScreenScale),screen.height/(iHeight*iScreenScale));
		var eRatioP = Math.round(eRatio*100);
		var sWidth = $mkScreen.scrollWidth;
		var sZoom = $mkScreen.style.zoom;
		$mkScreen.style.zoom = eRatioP +"%";
		if ((sWidth != $mkScreen.scrollWidth) || (sZoom == $mkScreen.style.zoom) || (eRatioP == 100)) {
			for (var i=0;i<oContainers.length;i++) {
				oContainers[i].style.left = Math.round((screen.width/eRatio-iScreenScale*iWidth)/2 + i*(iWidth*iScreenScale+2)) +"px";
				oContainers[i].style.top = Math.round((screen.height/eRatio-iScreenScale*iHeight)/2) +"px";
			}
			updateHudFullScreen();
			updatePlanFullScreen();
		}
		else  {
			$mkScreen.style.zoom = "";
			if (!formulaire || !formulaire.dataset.disabled) {
				var eWidth = window.innerWidth-20, eHeight = window.innerHeight-20;
				var eRatio = Math.round(Math.min(eWidth/iWidth,eHeight/iHeight));
				$mkScreen.dataset.fakefs = 1;
				for (var i=0;i<oContainers.length;i++) {
					oContainers[i].style.left = Math.round((window.innerWidth-eRatio*iWidth)/2 + i*(iWidth*iScreenScale+2)) +"px";
					oContainers[i].style.top = Math.round((window.innerHeight-eRatio*iHeight)/2) +"px";
				}
				updateHudFullScreen();
				updatePlanFullScreen();
				if (!$mkScreen.dataset.lastsc)
					$mkScreen.dataset.lastsc = iScreenScale;
				setScreenScale(eRatio, true);
				if (!window.nsevent) {
					window.nsevent = function(e) {
						if (e.keyCode == 27) {
							e.preventDefault();
							updateCtnFullScreen(false);
						}
					}
					window.addEventListener("keydown", window.nsevent);
				}
			}
		}
		$mkScreen.className = "fullscreen";
	}
	else {
		if ($mkScreen.dataset.fakefs && formulaire && formulaire.dataset.disabled)
			return;
		$mkScreen.style.zoom = "";
		$mkScreen.className = "";
		if ($mkScreen.dataset.fakefs) {
			setScreenScale(+$mkScreen.dataset.lastsc, true);
			$mkScreen.dataset.lastsc = "";
			$mkScreen.dataset.fakefs = "";
			if (window.nsevent) {
				window.removeEventListener("keydown", window.nsevent);
				delete window.nsevent;
			}
		}
		for (var i=0;i<oContainers.length;i++) {
			oContainers[i].style.left = (10 + i*(iWidth*iScreenScale+2)) +"px";
			oContainers[i].style.top = "";
		}
		updateHudFullScreen();
		updatePlanFullScreen();
	}
}
var hudScreens = new Array();
function updateHudFullScreen() {
	for (var i=0;i<hudScreens.length;i++) {
		hudScreens[i].style.left = oContainers[i].style.left;
		hudScreens[i].style.top = oContainers[i].style.top;
	}
}
function removeHUD() {
	for (var i=0;i<hudScreens.length;i++)
		$mkScreen.removeChild(hudScreens[i]);
	hudScreens.length = 0;
}
function updatePlanFullScreen() {
	if (!oPlanDiv2) return;
	var isFS = $mkScreen.dataset.fs;
	if (isFS && oPlanDiv2.parentNode !== oContainers[0]) {
		if (oPlanDiv2.parentNode) oPlanDiv2.parentNode.removeChild(oPlanDiv2);
		oPlanDiv2.style.left = "";
		oPlanDiv2.style.right = Math.round(iScreenScale*0.5) +"px";
		oPlanDiv2.style.top = Math.round(iScreenScale * ($speedometers.length ? 4.8 : 2.5)) +"px";
		oContainers[0].appendChild(oPlanDiv2);
	}
	else if (!isFS && oPlanDiv2.parentNode !== document.body) {
		if (oPlanDiv2.parentNode) oPlanDiv2.parentNode.removeChild(oPlanDiv2);
		oPlanDiv2.style.left = (15 + iScreenScale*iWidth) +"px";
		oPlanDiv2.style.right = "";
		oPlanDiv2.style.top = (10 + Math.round(iScreenScale/4) + oPlanWidth) +"px";
		document.body.appendChild(oPlanDiv2);
	}
}

function setScreenScale(iValue, triggered) {
	if (iValue === iScreenScale) return;

	var aScreenScale = iScreenScale;

	if (iValue == -1) {
		formulaire.screenscale.value = aScreenScale;
		var p = openFullscreen($mkScreen);
		if (p.then && p.catch) {
			p.then(function() {
				updateCtnFullScreen(true);
				document.onfullscreenchange = function() {
					updateCtnFullScreen(document.fullscreenElement === $mkScreen);
				}
			}).catch(function() {
				updateCtnFullScreen(true);
			});
		}
		else
			updateCtnFullScreen(true);
		return;
	}
	else if (iValue == -2) {
		formulaire.screenscale.value = aScreenScale;
		var customSizeDialog = document.createElement("div");
		customSizeDialog.className = "customOptionDialog";
		customSizeDialog.innerHTML = '<form class="customOptionDialog-content">'+
			'<div class="customOptionDialog-title">'+
				toLanguage("Custom size...", "Taille personnalisée...") +
			'</div>'+
			'<input type="range" min="2" max="36" step="2" class="customOptionDialog-cursor" />'+
			'<div class="customOptionDialog-textValue"></div>' +
			'<div class="customOptionDialog-submit">'+
				'<input type="submit" value="'+ toLanguage("Confirm", "Valider") +'" />'+
				'<a href="#null" class="customOptionDialog-cancel">'+ toLanguage("Cancel", "Annuler") +'</a>'+
			'</div>' +
		'</form>';
		var $cursor = customSizeDialog.querySelector(".customOptionDialog-cursor");
		var $content = customSizeDialog.querySelector(".customOptionDialog-content");
		function updateResolution() {
			var nScreenScale = +$cursor.value;
			customSizeDialog.querySelector(".customOptionDialog-textValue").innerHTML = (nScreenScale*iWidth) +"&times;" + (nScreenScale*iHeight);
		}
		function closeDialog() {
			document.body.removeChild(customSizeDialog);
		}
		function submitDialog() {
			var nScreenScale = +$cursor.value;
			addScreenScaleOption(nScreenScale);
			setScreenScale(nScreenScale);
			closeDialog();
		}
		$cursor.value = aScreenScale;
		updateResolution();
		$cursor.oninput = function() {
			var nScreenScale = +$cursor.value;
			if (!formulaire.dataset.disabled)
				previewScreenScale(aScreenScale, nScreenScale);
			updateResolution();
		}
		customSizeDialog.onclick = function(e) {
			submitDialog();
		}
		$content.style.bottom = "80px";
		$content.onclick = function(e) {
			e.stopPropagation();
		}
		$content.onsubmit = function() {
			submitDialog();
			return false;
		}
		customSizeDialog.querySelector(".customOptionDialog-submit a").onclick = function() {
			if (!formulaire.dataset.disabled)
				previewScreenScale(aScreenScale, aScreenScale);
			closeDialog();
			return false;
		}
		document.body.appendChild(customSizeDialog);
		return;
	}
	else {
		if (!triggered) {
			localStorage.setItem("iScreenScale", iValue);
		}
		if (formulaire && formulaire.dataset.disabled) return showParamChangeDisclaimer();
		iScreenScale = iValue;
	}
	if (bRunning)
		resetScreen();

	previewScreenScale(aScreenScale, iScreenScale);

	setSRest();
}

function addCustomOption($select, nValue,nValueText,nbCustomOptions) {
	nbCustomOptions = nbCustomOptions || 1;
	var oValue = $select.querySelector('option[value="'+nValue+'"]');
	if (!oValue) {
		var nOption = document.createElement("option");
		nOption.value = nValue;
		nOption.innerHTML = nValueText;
		$select.insertBefore(nOption, $select.childNodes[$select.childNodes.length-nbCustomOptions]);
	}
	$select.value = nValue;
}
function addScreenScaleOption(nScreenScale) {
	addCustomOption(formulaire.screenscale, nScreenScale, (nScreenScale*iWidth) +"&times;" + (nScreenScale*iHeight), 2);
}
function addFpsOption(nFps) {
	addCustomOption(formulaire.fps, nFps, (nFps*15) +" FPS");
}

function previewScreenScale(aScreenScale, nScreenScale) {
	for (var i=0;i<oContainers.length;i++) {
		var oScr = oContainers[i].firstChild;
		if (oScr) {
			if (!oScr.aScreenScale)
				oScr.aScreenScale = aScreenScale;
			oScr.style.width = (iWidth*nScreenScale)+"px";
			oScr.style.height = (iHeight*nScreenScale)+"px";
			oScr.style.transformOrigin = oScr.style.WebkitTransformOrigin = oScr.style.MozTransformOrigin = "top left";
			oScr.style.transform = oScr.style.WebkitTransform = oScr.style.MozTransform = "scale("+ (nScreenScale/oScr.aScreenScale) +")";
		}
	}
}

function showParamChangeDisclaimer() {
	var oDisclaimer = document.createElement("div");
	oDisclaimer.className = "modes-change-disclaimer";
	oDisclaimer.innerHTML = toLanguage("Your settings have been saved.<br />They'll apply to your next race.", "Les paramètres ont été sauvegardés.<br />Ils s'appliqueront à la prochaine course");
	document.body.appendChild(oDisclaimer);
	setTimeout(function() {
		oDisclaimer.classList.add("modes-change-fadeout");
		setTimeout(function() {
			document.body.removeChild(oDisclaimer);
		}, 1000);
	}, 3000);
}

function setMusic(iValue) {
	if (iValue)
		localStorage.setItem("bMusic", 1);
	else
		localStorage.setItem("bMusic", 0);
	if (formulaire && formulaire.dataset.disabled) {
		if (iValue)
			return showParamChangeDisclaimer();
		removeMapMusics();
		removeIfExists(endingMusic);
	}
	bMusic = !!iValue;
	if (gameMenu != -1)
		updateMenuMusic(gameMenu, true);
}
function setSfx(iValue) {
	if (iValue)
		localStorage.setItem("iSfx", 1);
	else
		localStorage.setItem("iSfx", 0);
	if (formulaire && formulaire.dataset.disabled) {
		if (iValue)
			return showParamChangeDisclaimer();
		removeSoundEffects();
		if (oMusicEmbed)
			unpauseMusic(mapMusic);
		removeGameMusics(listMapMusics().concat([endingMusic]));
	}
	iSfx = !!iValue;
}

function removeMenuMusic(forceRemove) {
	clearTimeout(oMusicHandler);
	if (oMusicEmbed && document.body.contains(oMusicEmbed)) {
		if (forceRemove)
			document.body.removeChild(oMusicEmbed);
		else
			fadeOutMusic(oMusicEmbed, 1, 0.8, null,vMusic);
		oMusicEmbed = undefined;
	}
	if (muteOnBlur) {
		window.removeEventListener("blur", muteOnBlur);
		muteOnBlur = undefined;
	}
	if (unmuteOnResume) {
		window.removeEventListener("focus", unmuteOnResume);
		unmuteOnResume = undefined;
	}
}
function removeIfExists(elt) {
	if (!elt)
		return;
	if (elt.yt) {
		if (elt.yt.destroy)
			elt.yt.destroy();
		delete elt.yt;
		delete elt.tasks;
		delete elt.opts;
	}
	if (document.body.contains(elt))
		document.body.removeChild(elt);
	if (oMusicEmbed == elt)
		oMusicEmbed = undefined;
}
function removeMapMusics() {
	removeIfExists(mapMusic);
	foreachLMap(function(lMap) {
		removeIfExists(lMap.mapMusic);
	}, {
		subOverrides: false
	});
	removeIfExists(lastMapMusic);
	removeIfExists(firstMapMusic);
}
function stopMapMusics() {
	stopIfExists(mapMusic);
	foreachLMap(function(lMap) {
		stopIfExists(lMap.mapMusic);
	}, {
		subOverrides: false
	});
	stopIfExists(lastMapMusic);
	stopIfExists(firstMapMusic);
}
function stopIfExists(elt) {
	if (elt) {
		pauseMusic(elt);
		muteSound(elt);
	}
}
function listMapMusics() {
	var res = [mapMusic];
	foreachLMap(function(lMap) {
		res.push(lMap.mapMusic);
	}, {
		subOverrides: false
	});
	res.push(lastMapMusic);
	return res;
}
function removeGameMusics(whitelist) {
	if (bMusic || iSfx) {
		var oMusics = document.getElementsByClassName("gamemusic");
		for (var i=oMusics.length-1;i>=0;i--) {
			var oMusic = oMusics[i];
			if (!whitelist || whitelist.indexOf(oMusic) === -1)
				document.body.removeChild(oMusic);
		}
		oMusicEmbed = undefined;
	}
}
function removeSoundEffects() {
	playingCarEngine = undefined;
	removeIfExists(carEngine);
	carEngine = undefined;
	removeIfExists(carEngine2);
	carEngine2 = undefined;
	removeIfExists(carEngine3);
	carEngine3 = undefined;
	removeIfExists(carDrift);
	carDrift = undefined;
	removeIfExists(carSpark);
	carSpark = undefined;
}
function clearResources() {
	var oMapImg;
	foreachLMap(function(lMap) {
		if (lMap.mapImg === oMapImg) return;
		oMapImg = lMap.mapImg;
		if (oMapImg.clear)
			oMapImg.clear();
	}, {
		subOverrides: false
	});
}
function resetEvents() {
	document.onmousedown = undefined;
	document.onkeydown = undefined;
	document.onkeyup = undefined;
	window.removeEventListener("blur", window.releaseOnBlur);
	window.releaseOnBlur = undefined;
	window.removeEventListener("deviceorientation", window.turnOnRotate);
	window.turnOnRotate = undefined;
	hideVirtualKeyboard();
}
function pauseSounds() {
	if (bMusic || iSfx) {
		if (!clLocalVars.forcePause) {
			var pauseMusic = playSoundEffect("musics/events/pause.mp3");
			pauseMusic.className = "";
		}
		var oMusics = document.getElementsByClassName("gamemusic");
		for (var i=0;i<oMusics.length;i++)
			muteSound(oMusics[i]);
	}
}
function unpauseSounds() {
	if (bMusic || iSfx) {
		var pauseMusic = playSoundEffect("musics/events/pause.mp3");
		pauseMusic.className = "";
		setTimeout(function() {
			if (!pause) {
				var oMusics = document.getElementsByClassName("gamemusic");
				for (var i=0;i<oMusics.length;i++)
					unmuteSound(oMusics[i]);
			}
		}, 300);
	}
}

function setMusicVolume(embed, volume) {
	if (isOriginalEmbed(embed))
		embed.volume = volume*vMusic;
	else {
		onPlayerReady(embed, function(player) {
			player.setVolume(Math.round(volume*vMusic*100));
		});
	}
}
function updateMusicVolume(embed, volume, lastVolume) {
	if (isOriginalEmbed(embed)) {
		if (embed.volume === lastVolume)
			embed.volume = volume;
	}
	else {
		onPlayerReady(embed, function(player) {
			if (Math.round(player.getVolume()) === Math.round(lastVolume*100))
				player.setVolume(Math.round(volume*100));
		});
	}
}
function fadeInMusic(embed, volume, ratio) {
	if (embed.fadingOut)
		return;
	embed.fadingIn = true;
	volume /= ratio;
	if (volume < 1) {
		setMusicVolume(embed,volume);
		setTimeout(function(){fadeInMusic(embed,volume,ratio)},100);
	}
	else {
		embed.fadingIn = false;
		setMusicVolume(embed,1);
	}
}
function fadeOutMusic(embed, volume, ratio, remove, vSnd) {
	if (embed.fadingIn)
		return;
	embed.fadingOut = true;
	volume *= ratio;
	if (volume > 0.2) {
		setMusicVolume(embed,volume*vSnd);
		setTimeout(function(){fadeOutMusic(embed,volume,ratio,remove,vSnd)},100);
	}
	else {
		embed.fadingOut = false;
		if (remove === false) {
			pauseMusic(embed);
			setMusicVolume(embed,vSnd);
		}
		else if (remove !== -1)
			stopMusic(embed);
	}
}

var oMusicHandler;
var muteOnBlur, unmuteOnResume;
var loungeVoteMusicOn = false;
var loungeVotePausedMusic = null;
function setLoungeVoteMusic(on) {
	if (on === loungeVoteMusicOn) return;
	loungeVoteMusicOn = on;
	if (on) {
		if (oMusicEmbed && !oMusicEmbed.paused) {
			clearTimeout(oMusicHandler);
			oMusicEmbed.pause();
			loungeVotePausedMusic = oMusicEmbed;
		}
	}
	else {
		if (loungeVotePausedMusic && (loungeVotePausedMusic === oMusicEmbed) && bMusic)
			loungeVotePausedMusic.play();
		loungeVotePausedMusic = null;
	}
}
function updateMenuMusic(menu, forceUpdate) {
	if ((menu != gameMenu) || forceUpdate) {
		gameMenu = menu;
		removeMenuMusic(!bMusic);
		if (bMusic) {
			playMusicSmoothly("musics/menu/"+ (gameMenu ? "selection-remix":"main-remix") +".mp3", forceUpdate?0:undefined);
			if (!gameMenu)
				loopAfterIntro(oMusicEmbed, 60.15,54.9);
			var cMusicEmbed = oMusicEmbed;
			muteOnBlur = function() {
				if (oMusicEmbed == cMusicEmbed) {
					clearTimeout(oMusicHandler);
					cMusicEmbed.pause();
				}
			};
			window.addEventListener("blur", muteOnBlur);
			unmuteOnResume = function() {
				if ((oMusicEmbed == cMusicEmbed) && !loungeVoteMusicOn)
					cMusicEmbed.play();
			};
			window.addEventListener("focus", unmuteOnResume);
		}
	}
}

function playMusicSmoothly(src,delay) {
	if (undefined === delay)
		delay = 1000;
	oMusicEmbed = document.createElement("audio");
	oMusicEmbed.volume = vMusic;
	oMusicEmbed.setAttribute("loop", true);
	oMusicEmbed.style.position = "absolute";
	oMusicEmbed.style.left = "-1000px";
	oMusicEmbed.style.top = "-1000px";
	var oMusicSource = document.createElement("source");
	oMusicSource.type = "audio/mpeg";
	oMusicSource.src = src;
	oMusicEmbed.appendChild(oMusicSource);
	clearTimeout(oMusicHandler);
	if (delay) {
		oMusicHandler = setTimeout(function() {
			oMusicEmbed.play();
		}, delay);
	}
	else
		oMusicEmbed.setAttribute("autoplay", true);
	document.body.appendChild(oMusicEmbed);
}

