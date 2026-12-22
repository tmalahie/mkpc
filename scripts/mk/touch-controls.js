function showVirtualKeyboard() {
	setupVibrate();
	var $virtualKeyboard = document.getElementById("virtualkeyboard");
	navigator.vibrate = navigator.vibrate || navigator.webkitVibrate || navigator.mozVibrate || navigator.msVibrate || function(){};

	function showItemLine(inverted) {
		if (inverted) {
			showDirBtn();
			showItemDirBtn();
			showItemBtn();
		}
		else {
			showItemBtn();
			showItemDirBtn();
			showDirBtn();
		}

		function showItemBtn() {
			addButton("I", { key: "item", src: "item" });
		}

		function showItemDirBtn() {
			var $div = document.createElement("div");
			$div.className = "btn-ctn";
			addButton("\u2191", { key: "item_fwd", src: "item_fwd", parent: $div });
			addButton("\u2193", { key: "item_back", src: "item_back", parent: $div });
			$virtualKeyboard.appendChild($div);
		}

		function showDirBtn() {
			var $div = document.createElement("div");
			$div.className = "btn-ctn";
			var $accButton = document.createElement("button");
			$accButton.id = "virtualbtn-accelerate";
			var $backButton = document.createElement("button");
			if (ctrlSettings.autoacc) {
				addButton("\u2191", { btn: $accButton, key: "up", src: "up", parent: $div, touchstart: toggleBtnAction($backButton), touchend: undefined });
				addButton("\u2193", { btn: $backButton, key: "down", src: "down", parent: $div, touchstart: toggleBtnAction($accButton), touchend: undefined });
			}
			else {
				addButton("\u2191", { btn: $accButton, key: "up", src: "up", parent: $div });
				addButton("\u2193", { btn: $backButton, key: "down", src: "down", parent: $div });
			}
			$virtualKeyboard.appendChild($div);
		}

		function toggleBtnAction(otherButton) {
			return function() {
				if (this.dataset.pressed)
					onButtonPress.bind(this)();
				else {
					if (otherButton.dataset.pressed)
						onButtonPress.bind(otherButton)();
					onButtonTouch.bind(this)();
				}
			}
		}
	}

	function showDirLine(inverted) {
		if (inverted) {
			showLeftBtm();
			showRightBtn();
			showJumpBtm();
		}
		else {
			showJumpBtm();
			showLeftBtm();
			showRightBtn();
		}

		function showJumpBtm() {
			addButton("J", { key: "jump", src: "jump" });
		}
		function showLeftBtm() {
			var $leftButton = addButton("\u2190", { key: "left", src: "left" });
			$leftButton.id = "virtualbtn-left";
		}
		function showRightBtn() {
			var $rightButton = addButton("\u2192", { key: "right", src: "right" });
			$rightButton.id = "virtualbtn-right";
		}
	}

	function showLegacyLayout() {
		var $accDriftButton = addButtonLegacy(' <span style="position:absolute;left:8px;top:-5px">\u2191</span><span style="position:absolute;right:6px;bottom:8px;font-size:10px;text-align:right">'+(language?'+ Jump<br/>Drift':'+ Saut<br/>Dérapage')+'</span>',["up","jump"], 0,0);
		if (ctrlSettings.autoacc)
			$accDriftButton.style.display = "none";
		var $accButton = addButtonLegacy(" \u2191 ","up", 1,0);
		$accButton.id = "virtualbtn-accelerate";
		addButtonLegacy("Obj","item", 2,0, null,null, 25);
		addButtonLegacy("\u275A\u275A","pause", 3,0, null,null, 25);
		document.getElementById("virtualkeyboard").appendChild(document.createElement("br"));
		document.getElementById("virtualkeyboard").appendChild(document.createElement("br"));
		addButtonLegacy(language ? "Jump<br/>Drift":"Saut<br/>Dérapage", "jump", 0,1,null,null, 11);
		addButtonLegacy(" \u2193 ","down", 1,1);
		var $leftButton = addButtonLegacy(" \u2190 ","left", 2,1);
		$leftButton.id = "virtualbtn-left";
		var $rightButton = addButtonLegacy(" \u2192 ","right", 3,1);
		$rightButton.id = "virtualbtn-right";
	}

	switch (ctrlSettings.layout) {
	case "old":
		showLegacyLayout();
		break;
	case "h_sym":
		showItemLine(true);
		showDirLine(true);
		break;
	case "v_sym":
		showDirLine();
		showItemLine();
		break;
	case "vh_sym":
		showDirLine(true);
		showItemLine(true);
		break;
	default:
		showItemLine();
		showDirLine();
	}

	$virtualKeyboard.ontouchstart = function(e) {
		e.preventDefault();
		return false;
	};
	$virtualKeyboard.className = "shown";

	if (ctrlSettings.layout === "old") {
		$virtualKeyboard.classList.add("legacy");

		var virtualButtonW = 60, virtualButtonH = 50;
		var virtualKeyboardW = virtualButtonW*4.8;
		var virtualKeyboardH = virtualButtonH*2.6;
		$virtualKeyboard.style.width = Math.round(virtualKeyboardW) +"px";
		$virtualKeyboard.style.height = Math.round(virtualKeyboardH) +"px";
		$virtualKeyboard.style.left = (iScreenScale*iWidth - virtualKeyboardW)/2 +"px";
		$virtualKeyboard.style.top = (iScreenScale*40) +"px";
		return;
	}

	posVirtualKeyboard($virtualKeyboard);
}
function posVirtualKeyboard($virtualKeyboard) {
	var virtualKeyboardY = iScreenScale*iHeight + 20;
	$virtualKeyboard.style.top = virtualKeyboardY +"px";

	var virtualKeyboardW = $virtualKeyboard.offsetWidth;
	var virtualKeyboardH = window.innerHeight - virtualKeyboardY;
	virtualKeyboardH = Math.min(virtualKeyboardH, Math.round(virtualKeyboardW * 0.45));
	var screenW = Math.min(window.innerWidth, iWidth*iScreenScale);
	if (virtualKeyboardW < screenW)
		$virtualKeyboard.style.left = Math.round((screenW - virtualKeyboardW) / 2) +"px";
	$virtualKeyboard.style.height = virtualKeyboardH +"px";
}
function hideVirtualKeyboard() {
	var $virtualKeyboard = document.getElementById("virtualkeyboard");
	$virtualKeyboard.innerHTML = "";
	$virtualKeyboard.className = "";
	$virtualKeyboard.setAttribute("style", "");
}

var $virtualScreens = new Array();
function setupGestureEvents() {
	for (var i=0;i<oContainers.length;i++) {
		var $virtualScreen = document.createElement("div");
		$virtualScreen.style.position = "fixed";
		$virtualScreen.style.left = "0px";
		$virtualScreen.style.top = "0px";
		$virtualScreen.style.width = "100%";
		$virtualScreen.style.height = "100%";
		$virtualScreen.style.zIndex = 20000;
		var adjustAngleHandler;
		var releaseAccHandler;
		var oKart = oPlayers[i];
		function handlePointerEvent(e) {
			e.preventDefault();
			var relPos = getPointerRelPos(e.touches);
			var diffX = relPos.x - originalPos.x, diffY = relPos.y - originalPos.y;
			if (diffY > Math.max(0.2, 3*Math.abs(diffX))) {
				releaseKey("up");
				pressKey("down");
				if (document.body.scrollTop > 0)
					document.body.scrollTop -= 10;
				else if (document.documentElement.scrollTop > 0)
					document.documentElement.scrollTop -= 10;
				return;
			}
			if (ctrlSettings.gyroscope)
				return;
			var maxAngle = 120, smoothingFactor = 1.4;
			var targetRotinc = -Math.sign(diffX) * Math.pow(Math.abs(diffX),smoothingFactor) * maxAngle;
			function adjustAngle() {
				var res = rotateToAngle(oKart, targetRotinc);
				if (Math.abs(res.targetDir) >= 1)
					wasSpecialTouch = true;
			}
			adjustAngle();
			adjustAngleHandler = setInterval(adjustAngle, SPF);
		}
		var releasedAt = {
			t: 0
		};
		var jumpDelay = ctrlSettings.autoacc ? 200 : 500;
		var wasSpecialTouch = false;
		var originalPos;
		$virtualScreen.ontouchstart = function(e) {
			var lastPos = originalPos;
			originalPos = getPointerRelPos(e.touches);
			pressKey("up");
			if ((new Date().getTime() - releasedAt.t) < jumpDelay) {
				var minDiffToDrift = 0.1, maxAngleToJump = 0.5;
				var posDiff = originalPos.x - lastPos.x;
				if (Math.abs(posDiff) < maxAngleToJump) {
					pressKey("jump");
					if (posDiff >= minDiffToDrift)
						pressKey("right");
					else if (posDiff <= -minDiffToDrift)
						pressKey("left");
				}
			}
			clearTimeout(releaseAccHandler);
		}
		$virtualScreen.ontouchmove = function(e) {
			clearInterval(adjustAngleHandler);
			handlePointerEvent(e);
		}
		$virtualScreen.ontouchend = function(e) {
			clearInterval(adjustAngleHandler);
			adjustAngleHandler = undefined;
			if (oKart.driftinc)
				wasSpecialTouch = true;
			for (var code in oPressedKeys) {
				if (code !== "up")
					releaseKey(code);
			}
			if (!ctrlSettings.autoacc) {
				releaseAccHandler = setTimeout(function() {
					releaseKey("up");
				}, 300);
			}
			if (!wasSpecialTouch) {
				releasedAt = {
					t: new Date().getTime()
				}
			}
			else
				wasSpecialTouch = false;
		}

		function getPointerRelPos(touches) {
			var sW = iScreenScale*iWidth;
			if ($mkScreen.dataset.fs) {
				var bounds = $virtualScreen.getBoundingClientRect();
				sW = window.innerWidth - bounds.x*2;
			}
			var x = touches[0].pageX, y = touches[0].clientY;
			var relX = x/sW, relY = y/sW;
			return { x: relX, y: relY, t: new Date().getTime() };
		}

		var $virtualRoulette = document.createElement("div");
		$virtualRoulette.style.position = "absolute";
		$virtualRoulette.style.left = 0;
		$virtualRoulette.style.top = 0;
		$virtualRoulette.style.width = (iScreenScale*12) +"px";
		$virtualRoulette.style.height = (iScreenScale*9) +"px";
		$virtualRoulette.ontouchstart = function(e) {
			e.stopPropagation();
			doReleaseKey("item");
			wasSpecialTouch = true;
		}
		$virtualScreen.appendChild($virtualRoulette);

		hudScreens[i].appendChild($virtualScreen);

		$virtualScreens.push($virtualScreen);
	}
}
function setupCommonMobileControls() {
	if (ctrlSettings.vitem) {
		var $virtualItemScreen = document.createElement("div");
		$virtualItemScreen.style.position = "absolute";
		$virtualItemScreen.style.left = "0px";
		$virtualItemScreen.style.top = "0px";
		$virtualItemScreen.style.zIndex = 20000;
		$virtualItemScreen.style.width = (iScreenScale*iWidth) +"px";
		$virtualItemScreen.style.height = (iScreenScale*iHeight) +"px";

		var originPos;
		$virtualItemScreen.ontouchstart = function(e) {
			e.preventDefault();
			originPos = {
				x: e.touches[0].clientX,
				y: e.touches[0].clientY
			};
		}
		$virtualItemScreen.ontouchend = function(e) {
			var endPos = {
				x: e.changedTouches[0].clientX,
				y: e.changedTouches[0].clientY,
			}
			var diffX = endPos.x - originPos.x;
			var diffY = endPos.y - originPos.y;

			if (Math.abs(diffY) > Math.max(50, 3*Math.abs(diffX))) {
				if (diffY > 0)
					doReleaseKey("item_back");
				else
					doReleaseKey("item_fwd");
			}
			else
				doReleaseKey("item");
		}
		hudScreens[0].appendChild($virtualItemScreen);
	}

	if (!isOnline) {
		var $virtualPauseBtn = document.createElement("button");
		$virtualPauseBtn.innerHTML = "\u275A\u275A";
		$virtualPauseBtn.style.position = "absolute";
		$virtualPauseBtn.style.zIndex = 20000;
		$virtualPauseBtn.style.right = (iScreenScale*22) +"px";
		$virtualPauseBtn.style.top = "5px";
		$virtualPauseBtn.style.fontSize = Math.round(iScreenScale*3) +"px";
		$virtualPauseBtn.style.padding = Math.round(iScreenScale/2) +"px "+ iScreenScale +"px";
		$virtualPauseBtn.ontouchstart = function(e) {
			e.preventDefault();
			doPressKey("pause");
		}
		$virtualPauseBtn.id = "virtualbtn-pause";
		$virtualPauseBtn.style.display = "none";
		hudScreens[0].appendChild($virtualPauseBtn);
	}

	if (course == "BB") {
		var $virtualBalloonBtn = document.createElement("div");
		$virtualBalloonBtn.style.position = "absolute";
		$virtualBalloonBtn.style.zIndex = 20000;
		$virtualBalloonBtn.style.left = "0px";
		$virtualBalloonBtn.style.bottom = "-2px";
		$virtualBalloonBtn.style.width = (iScreenScale*16) +"px";
		$virtualBalloonBtn.style.height = (iScreenScale*5 + 4) +"px";
		$virtualBalloonBtn.ontouchstart = function(e) {
			e.preventDefault();
			doPressKey("balloon");
		}
		hudScreens[0].appendChild($virtualBalloonBtn);
	}

	if (ctrlSettings.gyroscope) {
		var $leftButton = document.getElementById("virtualbtn-left");
		var $rightButton = document.getElementById("virtualbtn-right");
		var isLandscape = (window.innerWidth > window.innerHeight);
		window.turnOnRotate = function(e) {
			if ($leftButton && $leftButton.dataset.pressed)
				return;
			if ($rightButton && $rightButton.dataset.pressed)
				return;
			var angle;
			var maxAngle, smoothingFactor;
			if (isLandscape) {
				angle = e.beta;
				if (Math.abs(angle) >= 90)
					angle = Math.sign(angle) * (180 - Math.abs(angle));
				maxAngle = 15;
				smoothingFactor = 1;
			}
			else {
				angle = e.gamma;
				if (e.beta >= 90)
					angle = -angle;
				maxAngle = 15;
				smoothingFactor = 2;
			}
			var targetRotinc = -Math.sign(angle) * Math.pow(Math.abs(angle/90),smoothingFactor) * maxAngle;
			rotateToAngle(oPlayers[0], targetRotinc);
		}
		window.addEventListener("deviceorientation", window.turnOnRotate);
	}
}
function setupVibrate() {
	navigator.vibrate = navigator.vibrate || navigator.webkitVibrate || navigator.mozVibrate || navigator.msVibrate || function(){};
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

var oPressedKeys = {};
function pressKey(code) {
	if (oPressedKeys[code]) return;
	doPressKey(code);
}
function doPressKey(code) {
	oPressedKeys[code] = 1;
	if (document.onkeydown)
		document.onkeydown({keyAction:code});
}
function releaseKey(code) {
	if (!oPressedKeys[code]) return;
	doReleaseKey(code);
}
function doReleaseKey(code) {
	oPressedKeys[code] = undefined;
	if (document.onkeyup)
		document.onkeyup({keyAction:code});
}

function rotateToAngle(oKart, targetRotinc) {
	var dir = getMirrorFactor();
	if (clLocalVars.invertDirs)
		dir = -dir;
	var targetDir = (targetRotinc - angleInc(oKart)*dir) / 2;
	var action;
	if (targetDir > oKart.stats.handling/2)
		action = "left";
	else if (targetDir < -oKart.stats.handling/2)
		action = "right";
	if (action !== "left")
		releaseKey("left");
	if (action !== "right")
		releaseKey("right");
	if (action)
		pressKey(action);
	return {
		targetDir: targetDir,
		action: action
	};
}

function youtube_parser(url) {
	var regExp = /.*(?:youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=)([^#\&\?]*).*/;
	var match = url.match(regExp);
	return (match&&match[1].length==11)? match[1] : false;
}

