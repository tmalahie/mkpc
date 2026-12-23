var onlineSpectatorState;
function setSpectatorId(id) {
	if (typeof MK_DEV !== "undefined" && MK_DEV && id != onlineSpectatorId) mkDevLog(id ? "spectatorOn" : "spectatorOff", {id: id});
	onlineSpectatorId = id;
	if (!onlineSpectatorId)
		onlineSpectatorState = undefined;
	if (rtcService)
		rtcService.setSpectatorId(onlineSpectatorId);
}

var dRestHandlers = {};
function dRest(type) {
	if (!type) type = "race";
	if (isOnline) {
		var tRest = document.getElementById(type+"countdown").innerHTML - 1;
		document.getElementById(type+"countdown").innerHTML = tRest;
		if (tRest && (document.getElementById("wait"+type).style.visibility == "visible")) {
			if (!dRestHandlers[type])
				dRestHandlers[type] = setInterval(function(){dRest(type)}, 1000);
			return;
		}
	}
	if (dRestHandlers[type]) {
		clearTimeout(dRestHandlers[type]);
		delete dRestHandlers[type];
	}
}
function setSRest(type) {
	if (!type) type = "race";
	if (isOnline) {
		var $wait = document.getElementById("wait"+type);
		if (!$wait) {
			var defaultMessages = {
				race: toLanguage('There are <strong id="racecountdown">30</strong> seconds left to choose the next race', 'Il vous reste <span id="racecountdown">30</span> secondes pour choisir la prochaine course'),
				team: toLanguage('There are <strong id="teamcountdown">10</strong> seconds left to choose the teams', 'Il vous reste <span id="teamcountdown">10</span> secondes pour choisir les équipes')
			};
			$wait = document.createElement("div");
			$wait.id = "wait"+type;
			$wait.className = "wait";
			$wait.innerHTML = defaultMessages[type];
			document.getElementById("mariokartcontainer").appendChild($wait);
		}
		$wait.style.left = (iScreenScale*2+10) +"px";
		$wait.style.top = (iScreenScale*35+10) +"px";
		$wait.style.minWidth = (iScreenScale*(iWidth-4)) +"px";
		$wait.style.fontSize = (iScreenScale*3) +"px";
	}
}

function showSpectatorLink(opts) {
	hideSpectatorLink();

	var $spectatorLinkCtn = document.createElement("div");
	$spectatorLinkCtn.id = "spectatormode";
	$spectatorLinkCtn.style.left = (iScreenScale*2+10) +"px";
	$spectatorLinkCtn.style.top = (iScreenScale*38+15) +"px";
	$spectatorLinkCtn.style.width = (iScreenScale*(iWidth-4)) +"px";
	$spectatorLinkCtn.style.fontSize = Math.round(iScreenScale*2.25) +"px";

	var $spectatorImg = document.createElement("img");
	$spectatorImg.src = "images/ic_spectator.png";
	$spectatorImg.alt = "Toggle";
	$spectatorImg.style.height = Math.round(iScreenScale*1.75) +"px";
	$spectatorImg.style.marginRight = Math.round(iScreenScale/4) +"px";
	$spectatorLinkCtn.appendChild($spectatorImg);

	var $spectatorLink = document.createElement("a");
	$spectatorLink.href = "#null";
	var switchingSpectator = false;
	if (opts.toggled) {
		$spectatorLink.innerHTML = toLanguage('Exit spectator mode', 'Quitter le mode spectateur');
		$spectatorLink.onclick = function(e) {
			e.preventDefault();
			if (switchingSpectator) return;
			switchingSpectator = true;

			opts.click();
			xhr("getCourse.php", getOnlineCourseParams({
				spectator: onlineSpectatorId
			}), function(reponse) {
				if (!reponse)
					return false;
				try {
					reponse = JSON.parse(reponse);
				}
				catch (e) {
					return false;
				}
				if (reponse.found) {
					clearRaceWheenScreen();
					setSpectatorId(undefined);
					handleMatchmakingSuccess(reponse);
				}
				else {
					choose();
					hideSpectatorLink();

					showExitSpectatorFailMessage();
				}
				return true;
			});
		};
	}
	else {
		$spectatorLink.title = toLanguage("You'll see games but not play on it", "Vous verrez les parties mais ne jouerez pas dedans");
		$spectatorLink.innerHTML = toLanguage('Switch to spectator mode', 'Passer en mode spectateur');
		$spectatorLink.id = "enable-spectator-mode";
		$spectatorLink.onclick = function(e) {
			e.preventDefault();
			if (switchingSpectator) return;
			switchingSpectator = true;

			opts.click();
			xhr("spectatorMode.php", "", function(res) {
				if (res > 0) {
					setSpectatorId(+res);
					switchingSpectator = false;
					choose();
					return true;
				}
				iDeco();
				return true;
			});
		};
	}
	$spectatorLinkCtn.appendChild($spectatorLink);

	document.getElementById("mariokartcontainer").appendChild($spectatorLinkCtn);
}
function hideSpectatorLink() {
	var $spectatorLinkCtn = document.getElementById("spectatormode");
	if ($spectatorLinkCtn) {
		document.getElementById("mariokartcontainer").removeChild($spectatorLinkCtn);
	}
}
function handleSpectatorLink(callback) {
	if (onlineSpectatorId) {
		callback();
		document.getElementById("waitrace").style.visibility = "hidden";
		xhr("spectatorMode.php", "spectator="+onlineSpectatorId + (onlineSpectatorState ? "&state="+onlineSpectatorState : ""), function(res) {
			choose();
			return true;
		});
		return;
	}
	showSpectatorLink({
		click: callback
	});
}
function showExitSpectatorFailMessage() {
	var oFailMessage = document.createElement("div");
	oFailMessage.style.position = "absolute";
	oFailMessage.style.left = (10 + 2*iScreenScale) +"px";
	oFailMessage.style.width = ((iWidth-4) * iScreenScale) +"px";
	oFailMessage.style.top = (iScreenScale*38+15) +"px";
	oFailMessage.style.fontSize = (2*iScreenScale) +"px";
	oFailMessage.style.textAlign = "center";

	var oFailMessageDiv = document.createElement("div");
	oFailMessageDiv.style.color = "#dc7";
	oFailMessageDiv.style.backgroundColor = "#430";
	oFailMessageDiv.style.display = "inline-block";
	oFailMessageDiv.style.padding = Math.round(0.5*iScreenScale) +" "+ (iScreenScale) +"px"
	oFailMessageDiv.style.borderRadius = (iScreenScale) +"px"
	oFailMessageDiv.innerHTML = toLanguage("Sorry, it's too late to join the race", "Désolé, il est trop tard pour rejoindre la course");
	oFailMessage.appendChild(oFailMessageDiv);

	document.body.appendChild(oFailMessage);

	var fadeOpacity = 1;
	function fadeMessageOut() {
		fadeOpacity -= 0.05;
		if (fadeOpacity <= 0) {
			document.body.removeChild(oFailMessage);
			return;
		}
		oFailMessage.style.opacity = fadeOpacity;
		setTimeout(fadeMessageOut, 100);
	}
	setTimeout(fadeMessageOut, 1500);
}
function showSpectatorKeyboard() {
	setupVibrate();
	var $virtualKeyboard = document.getElementById("virtualkeyboard");
	addButton("\u2190", { key: "left", src: "left" });
	addButton("\u2192", { key: "right", src: "right" });
	$virtualKeyboard.className = "shown spectator";

	posVirtualKeyboard($virtualKeyboard);
	$virtualKeyboard.style.height = "40px";
}
function handleSpectatorInput(e) {
	switch (e.keyCode) {
	case 37:
		e.keyAction = "left";
		break;
	case 39:
		e.keyAction = "right";
		break;
	case 27:
		e.keyAction = "quit";
		break;
	}
	switch (e.keyAction) {
	case "left":
		var prevLap = aKarts[oSpecCam.playerId].tours, prevCP = aKarts[oSpecCam.playerId].demitours, prevId = oSpecCam.playerId;
		oSpecCam.playerId--;
		if (oSpecCam.playerId < 0) oSpecCam.playerId += aKarts.length;
		handleCpChange(prevLap,prevCP, oSpecCam.playerId,prevId);
		break;
	case "right":
		var prevLap = aKarts[oSpecCam.playerId].tours, prevCP = aKarts[oSpecCam.playerId].demitours, prevId = oSpecCam.playerId;
		oSpecCam.playerId++;
		if (oSpecCam.playerId >= aKarts.length) oSpecCam.playerId = 0;
		handleCpChange(prevLap,prevCP, oSpecCam.playerId,prevId);
		break;
	case "quit":
		if (typeof MK_DEV !== "undefined" && MK_DEV) mkDevLog("redirect", {reason: "spectatorQuit"});
		document.location.reload();
		return false;
	default:
		return true;
	}
	oSpecCam.reset();
	var oKart = getPlayerAtScreen(0);
	var stillRacing = isBattle ? !oKart.loose : (oKart.tours <= oMap.tours);
	if (stillRacing) {
		var $infoPlace = document.getElementById("infoPlace0");
		$infoPlace.style.visibility = "";
		$infoPlace.innerHTML = oKart.place;
		if (oKart.team != -1)
			$infoPlace.style.color = cTeamColors.light[oKart.team];
	}
	if (isBattle)
		updateBalloonHud(document.getElementById("compteur0"),oKart);
	else
		updateLapHud(0);
	return false;
}
