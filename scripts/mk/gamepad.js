var previouslyPressedBtns = [];
function handleGamepadEvents() {
	if (gameControls.gamepad) {
		for (var i=0;i<gameControls.gamepad.length;i++) {
			var gamepadInputsData = getGamepadInputsData(i, previouslyPressedBtns[i]);
			if (!gamepadInputsData) continue;
			var pressedActions = gamepadInputsData.pressedActions;
			var pressActions = gamepadInputsData.pressActions;
			var releaseActions = gamepadInputsData.releaseActions;

			var plSuffix = i ? "_p2" : "";
			var oPlayer = oPlayers[i];
			for (var j=0;j<pressActions.length;j++) {
				var pressAction = pressActions[j];
				var key = pressAction.key;
				var fullKey = key + plSuffix;
				switch (key) {
				case "down":
					if (pressedActions["up"])
						doReleaseKey("up");
					else
						doPressKey(fullKey);
					break;
				case "up":
					doPressKey(fullKey);
					break;
				case "item":
				case "item_fwd":
				case "item_back":
					if (!pressAction.wasPressed && !hasOnHoldItem(oPlayer))
						doReleaseKey(fullKey);
					break;
				case "rear":
					if (!oPlayer.changeView)
						doReleaseKey(fullKey);
					break;
				case "pause":
					pressKey(key);
					break;
				default:
					if (!pressAction.wasPressed)
						doPressKey(fullKey);
				}
			}
			for (var j=0;j<releaseActions.length;j++) {
				var releaseAction = releaseActions[j];
				var key = releaseAction.key;
				var fullKey = key + plSuffix;
				switch (key) {
				case "item":
				case "item_fwd":
				case "item_back":
					if (hasOnHoldItem(oPlayer))
						doReleaseKey(fullKey);
					break;
				case "rear":
					if (oPlayer.changeView)
						doReleaseKey(fullKey);
					break;
				default:
					doReleaseKey(fullKey);
				}
			}
		}
	}
}
function getGamepadInputsData(i, previouslyPressed) {
	var data = gameControls.gamepad[i];
	var selectedGamepad = findGamePadById(data);
	if (!selectedGamepad)
		return;
	var pressedBtnsRaw = getGamepadPressedBtns(selectedGamepad);
	var pressedBtnsMap = {};
	for (var j=0;j<pressedBtnsRaw.length;j++)
		pressedBtnsMap[pressedBtnsRaw[j].key] = pressedBtnsRaw[j];
	var pressedBtns = [];
	var pressedActions = {};
	var releasedActions = {};
	var pressActions = [];
	var releaseActions = [];
	for (var j=0;j<data.controls.length;j++) {
		var jControls = data.controls[j];
		var isPressed = jControls.inputs.every(function(control) {
			var pressedBtn = pressedBtnsMap[control.key];
			return pressedBtn && control.isPressed(pressedBtn);
		});
		var wasPressed = previouslyPressed[j];
		if (isPressed) {
			var priorBtn = false;
			for (var k=0;k<pressedBtns.length;k++) {
				if (isGamepadControlSubset(jControls.inputs, pressedBtns[k].inputs)) {
					priorBtn = true;
					break;
				}
			}
			if (!priorBtn) {
				pressedBtns.push(jControls);
				var pressedKey = jControls.key;
				previouslyPressed[j] = true;
				pressActions.push({
					key: pressedKey,
					wasPressed: wasPressed
				});
				pressedActions[pressedKey] = true;
			}
		}
		else if (wasPressed) {
			var fullyReleased = jControls.inputs.every(function(control) {
				var pressedBtn = pressedBtnsMap[control.key];
				return !pressedBtn || (pressedBtn.type === "stick");
			});
			if (fullyReleased) {
				var pressedKey = jControls.key;
				previouslyPressed[j] = undefined;
				releaseActions.push({
					key: pressedKey
				});
				releasedActions[pressedKey] = true;
			}
		}
	}
	return {
		pressedBtnsRaw: pressedBtnsRaw,
		pressedBtns: pressedBtns,
		pressedActions: pressedActions,
		releasedActions: releasedActions,
		pressActions: pressActions,
		releaseActions: releaseActions
	};
}
var pollingGamepadsHandler;
function getGamepadPressedBtns(gamepad) {
	var stickThreshold = 0.75;
	var res = [];
	if (gamepad.axes) {
		for (var i=0;i<gamepad.axes.length;i++) {
			if (Math.abs(gamepad.axes[i]) >= stickThreshold) {
				res.push({
					key: "stick."+i,
					type: "stick",
					id: i,
					value: gamepad.axes[i]
				});
			}
		}
	}
	if (gamepad.buttons) {
		for (var i=0;i<gamepad.buttons.length;i++) {
			if (gamepad.buttons[i] && gamepad.buttons[i].pressed) {
				res.push({
					key: "button."+i,
					type: "button",
					id: i
				});
			}
		}
	}
	return res;
}
function isGamepadControlSubset(inputs1, inputs2) {
	for (var i=0;i<inputs1.length;i++) {
		var input1 = inputs1[i];
		if (inputs2.every(function(input) {
			return (input.key !== input1.key) || (input.value !== input1.value);
		})) {
			return false;
		}
	}
	return true;
}
function findGamePadById(localControls, selectedPlayer) {
	if (!localControls) return;
	var gamepads = navigator.getGamepads();
	var plSuffix = "";
	if (selectedPlayer)
		plSuffix = "_p2";
	for (var i=0;i<gamepads.length;i++) {
		var gamepad = gamepads[i];
		if (gamepad && gamepad.id === localControls["_name"+plSuffix] && gamepad.index === localControls["_id"+plSuffix])
			return gamepad;
	}
	for (var i=0;i<gamepads.length;i++) {
		var gamepad = gamepads[i];
		if (gamepad && gamepad.id === localControls["_name"+plSuffix])
			return gamepad;
	}
	for (var i=0;i<gamepads.length;i++) {
		var gamepad = gamepads[i];
		if (gamepad && gamepad.index === localControls["_id"+plSuffix])
			return gamepad;
	}
}

function initGamepadMenuEvents() {
	if (gamepadMenuEventsHandler) return false;
	if (!gameControls.gamepad) return false;
	var gamepads = navigator.getGamepads();
	if (!gamepads.some(Boolean)) return false;
	var lastPressedActions = {};
	function handlePressedAction(key, nextPressedActions) {
		nextPressedActions[key] = true;
		if (lastPressedActions[key]) return;
		if (oPlayers.length) {
			var oInfos = document.getElementById("infos0");
			if (oInfos && oInfos.onkeydown && oInfos.contains(document.activeElement)) {
				switch (key) {
				case "ArrowUp":
					oInfos.onkeydown({ keyCode: 38 });
					break;
				case "ArrowDown":
					oInfos.onkeydown({ keyCode: 40 });
					break;
				case "Enter":
					document.activeElement.click();
					oInfos.onkeydown({ keyCode: 13 });
					break;
				}
			}
		}
		else
			document.onkeydown({ key: key });
	}
	var menuPressedBtns = [];
	gamepadMenuEventsHandler = setInterval(function() {
		var gamepadInputsData = getGamepadInputsData(0, menuPressedBtns);
		if (!gamepadInputsData) return;
		var pressedBtnsRaw = gamepadInputsData.pressedBtnsRaw;
		var pressActions = gamepadInputsData.pressActions;
		var nextPressedActions = {};
		for (var i=0;i<pressedBtnsRaw.length;i++) {
			var pressedBtn = pressedBtnsRaw[i];
			if (pressedBtn.type === "stick") {
				var mappedKeyName = null;
				if (pressedBtn.id % 2)
					mappedKeyName = pressedBtn.value > 0 ? "ArrowDown" : "ArrowUp";
				else
					mappedKeyName = pressedBtn.value > 0 ? "ArrowRight" : "ArrowLeft";
				handlePressedAction(mappedKeyName, nextPressedActions);
			}
		}
		for (var j=0;j<pressActions.length;j++) {
			var pressAction = pressActions[j];
			var key = pressAction.key;
			if (lastPressedActions[key])
				continue;
			var mappedKeyName = null;
			switch (key) {
			case "up":
				mappedKeyName = "Enter";
				break;
			case "down":
				mappedKeyName = "_Back";
				break;
			}
			if (mappedKeyName)
				handlePressedAction(mappedKeyName, nextPressedActions);
		}

		lastPressedActions = nextPressedActions;
	}, SPF);
	if (window.gamePadEventListener) {
		window.removeEventListener("gamepadconnected", window.gamePadEventListener);
		window.gamePadEventListener = undefined;
	}
	return true;
}
