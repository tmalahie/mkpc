function addOption(pID, pValue, vID, vName, vValue, vDefaut) {
	document.getElementById(pID).innerHTML = pValue.replace(/ /g,"&nbsp;");
	document.getElementById(vID).innerHTML = "";
	var oSelect = document.createElement("select");
	oSelect.name = vName;
	var optionIndex;
	for (var i=0;i<vValue.length;i++) {
		var oOption = document.createElement("option");
		var nValue = vValue[i][0];
		oOption.value = nValue;
		oOption.innerHTML = vValue[i][1];
		if (nValue == vDefaut)
			optionIndex = i;
		oSelect.appendChild(oOption);
	}
	oSelect.selectedIndex = optionIndex;
	document.getElementById(vID).appendChild(oSelect);
}
function optionOf(vName) {
	return formulaire ? formulaire.elements[vName].value*1 : baseOptions[vName];
}
function displayCommands(html) {
	var $commandes = document.getElementById("commandes");
	if ($commandes) {
		if (isMobile()) {
			if (document.getElementById("commandes-edit"))
				return;
			html = "";
		}
		var emptyCommands = !html;
		$commandes.innerHTML = (emptyCommands ? "" : ('<div class="commandes-list">'+html+'</div>'))+'<img src="images/edit-controls.png" alt="Edit" id="commandes-edit"'+ (emptyCommands ? ' class="nocommand"':'') +' title="'+toLanguage("More settings","Plus de paramètres")+'" />';
		document.getElementById("commandes-edit").onclick = function() {
			editCommands();
		};
	}
}
function updateCommandSheet() {
	var gameCommands = getCommands(null, 2);
	var isMac = navigator.platform && navigator.platform.toUpperCase().indexOf('MAC')>=0;
	function aTouches(T1, T2) {
		var P = language ? "P":"J";
		return (oContainers.length == 1) ? T1 : P+"1 : "+ T1 +"; "+P+"2 : "+ T2 +"";
	}
	function aKeyName(keyKey) {
		var keyCodes = gameCommands[keyKey];
		var keyCode = keyCodes[0];
		if (keyCodes[1] && isMac)
			keyCode = keyCodes[1];
		return getKeyName(keyCode);
	}
	var cls = toLanguage(": ", " : ");
	displayCommands(
		'<strong>'+ toLanguage('Move', 'Se diriger') +'</strong>'+ cls +
			aTouches(aKeyName("up")+aKeyName("left")+aKeyName("down")+aKeyName("right"), aKeyName("up_p2")+aKeyName("left_p2")+aKeyName("down_p2")+aKeyName("right_p2")) +
		'<br /><span style="line-height:13px"><strong>'+ toLanguage('Use item', 'Utiliser un objet') +'</strong>' + cls +
			aTouches(aKeyName("item"), aKeyName("item_p2")) +
		'<br /><strong>'+ toLanguage("Item backwards", "Objet en arrière") +'</strong>' + cls +
			aTouches(aKeyName("item_back"), aKeyName("item_back_p2")) +
		'<br />'+ ((course=="BB") ? '':('<strong>'+ toLanguage("Item forwards", "Objet en avant") +'</strong>' + cls +
			aTouches(aKeyName("item_fwd"), aKeyName("item_fwd_p2")) +'</span><br />')) +
		'<strong>'+ toLanguage('Jump/drift', 'Sauter/déraper') +'</strong>' + cls +
			aTouches(aKeyName("jump"), aKeyName("jump_p2")) +
		((course=="BB") ? ('<br /><strong>'+ toLanguage('Inflate a balloon', 'Gonfler un ballon') +'</strong>' + cls +
			aTouches(aKeyName("balloon"), aKeyName("balloon_p2"))):'') +
		'<br /><strong>'+ toLanguage('Rear/Front view', 'Vue arri&egrave;re/avant') +'</strong>' + cls +
			aTouches(aKeyName("rear"), aKeyName("rear_p2")) +
		'<br /><strong>'+ toLanguage('Pause', 'Mettre en pause') +'</strong>' + cls +
			aKeyName("pause") +
		'<br /><strong>'+ toLanguage('Quit', 'Quitter') +'</strong>' + cls +
			aKeyName("quit")
	);
}
var pollingGamepadsHandler;
function editCommands(options) {
	clearInterval(pollingGamepadsHandler);
	var reload = !!options;
	options = options || {};
	var currentTab = options.currentTab || 0;
	var selectedPlayer = options.selectedPlayer || 0;
	var selectedDevice = options.selectedDevice || "keyboard";
	var nbPlayers = selectedPlayer+1;
	var $controlEditorMask = document.getElementById("control-editor-mask");
	if ($controlEditorMask) {
		document.body.removeChild($controlEditorMask);
		if (!reload) {
			if (document.querySelector("#commandes strong"))
				updateCommandSheet();
			return;
		}
	}
	$controlEditorMask = document.createElement("div");
	$controlEditorMask.id = "control-editor-mask";
	$controlEditorMask.onclick = function() {
		editCommands();
	};
	var $controlEditor = document.createElement("div");
	$controlEditor.className = "control-editor";
	$controlEditor.onclick = function(e) {
		e.stopPropagation();
	};
	var $controlHeader = document.createElement("div");
	$controlHeader.className = "control-header";
	var $controlTitle = document.createElement("div");
	$controlTitle.innerHTML = toLanguage("Game settings", "Paramètres du jeu");
	$controlHeader.appendChild($controlTitle);
	var $controlClose = document.createElement("button");
	$controlClose.className = "control-close";
	$controlClose.innerHTML = "&times;";
	$controlClose.onclick = function() {
		editCommands();
	};
	$controlHeader.appendChild($controlClose);
	$controlEditor.appendChild($controlHeader);
	var $controlTabs = document.createElement("div");
	$controlTabs.className = "control-tabs";
	var controlTabs = [toLanguage("Edit controls", "Modifier les contrôles"), toLanguage("Advanced settings", "Paramètres avancés")];
	for (var i=0;i<controlTabs.length;i++) {
		(function(i) {
			var $controlTab = document.createElement("div");
			if (!i) $controlTab.className = "control-tab-active";
			$controlTab.innerHTML = controlTabs[i];
			$controlTab.onclick = function() {
				document.querySelector(".control-tabs .control-tab-active").classList.remove("control-tab-active");
				this.classList.add("control-tab-active");
				document.querySelector(".control-window .control-window-active").classList.remove("control-window-active");
				document.querySelectorAll(".control-window > div")[i].classList.add("control-window-active");
				currentTab = i;
				options.currentTab = currentTab;
			}
			$controlTabs.appendChild($controlTab);
		})(i);
	}
	$controlEditor.appendChild($controlTabs);
	var $controlWindows = document.createElement("div");
	$controlWindows.className = "control-window";
	var $controlCommands = document.createElement("div");
	$controlCommands.className = "control-window-active";
	if (!options.pc && isMobile()) {
		var currentSettingsCtrl = localStorage.getItem("settings.ctrl");
		currentSettingsCtrl = currentSettingsCtrl ? JSON.parse(currentSettingsCtrl) : {};

		var $controlTypeTitle = document.createElement("div");
		$controlTypeTitle.className = "control-main-title";
		$controlTypeTitle.innerHTML = toLanguage("Command interface", "Interface de commandes");
		$controlCommands.appendChild($controlTypeTitle);
		var $controlTypeValues = document.createElement("div");
		$controlTypeValues.className = "control-type-values";
		var controlTypeValues = [{
			id: "keyboard",
			name: toLanguage("Virtual Keyboard", "Clavier virtuel"),
			description: toLanguage("Shows buttons that behave like keys in a keyboard", "Affiche des boutons pour simuler les touches d'un clavier"),
			dropdown: function($div) {
				var $controlSetting = document.createElement("label");
				var $controlText = document.createElement("span");
				$controlText.innerHTML = toLanguage("Keyboard layout:", "Disposition des touches :");
				$controlSetting.appendChild($controlText);
				var $controlSelect = document.createElement("select");
				var selectOptions = {
					"": toLanguage("Default", "Par défaut"),
					"h_sym": toLanguage("Horizontal symmetry", "Symétrie horizontale"),
					"v_sym": toLanguage("Vertical symmetry", "Symétrie verticale"),
					"vh_sym": toLanguage("Both symmetries", "Symétrie mixte"),
					"old": toLanguage("Old version", "Ancienne version")
				};
				var currentVal = currentSettingsCtrl["layout"] || "";
				for (var key in selectOptions) {
					var $controlOption = document.createElement("option");
					$controlOption.value = key;
					if (key === currentVal)
						$controlOption.selected = "selected";
					$controlOption.innerHTML = selectOptions[key];
					$controlSelect.appendChild($controlOption);
				}
				$controlSetting.appendChild($controlSelect);
				$controlSelect.onchange = function() {
					if (this.value)
						currentSettingsCtrl["layout"] = this.value;
					else
						delete currentSettingsCtrl["layout"];
					localStorage.setItem("settings.ctrl", JSON.stringify(currentSettingsCtrl));
				}
				$div.appendChild($controlSetting);
			}
		}, {
			id: "gestures",
			name: toLanguage("Touch controls", "Contrôles tactiles"),
			description: toLanguage("Swipe the screen to go in the desired direction. Controls similar to Mario Kart Tour", "Balayez l'écran pour vous diriger dans la direction souhaitée. Contrôles similaires à Mario Kart Tour"),
			dropdown: function($div) {
				var $touchCtrlHelp = document.createElement("a");
				$touchCtrlHelp.className = "control-touch-help";
				$touchCtrlHelp.href = "#null";
				$touchCtrlHelp.innerHTML = toLanguage("How touch controls work...", "Aide sur les contrôles tactiles...");
				$touchCtrlHelp.onclick = function() {
					window.open('helpTouchCtrls.php','help','scrollbars=1, resizable=1, width=500, height=500');
					return false;
				};
				$div.appendChild($touchCtrlHelp);
			}
		}, {
			id: "external",
			name: toLanguage("External controller", "Contrôleur externe"),
			description: toLanguage("Connect an external keyboard or gamepad", "Connetez un clavier ou une manette externe"),
			dropdown: function($div) {
				var $extCtrlSettings = document.createElement("a");
				$extCtrlSettings.className = "control-ext-settings";
				$extCtrlSettings.href = "#null";
				$extCtrlSettings.innerHTML = toLanguage("Controller settings...", "Paramètres du contrôlleur...");
				$extCtrlSettings.onclick = function() {
					options.pc = true;
					editCommands(options);
					return false;
				};
				$div.appendChild($extCtrlSettings);
			}
		}];
		var currentControlType = currentSettingsCtrl.mode || "keyboard";
		for (var i=0;i<controlTypeValues.length;i++) {
			(function(controlTypeValue) {
				var $controlTypeValue = document.createElement("div");
				$controlTypeValue.className = "control-type-value";

				var $controlTypeLabel = document.createElement("label");

				var $controlTypeInput = document.createElement("div");
				$controlTypeInput.className = "control-type-input";
				var $controlTypeRadio = document.createElement("input");
				$controlTypeRadio.type = "radio";
				$controlTypeRadio.name = "control-type";
				$controlTypeInput.appendChild($controlTypeRadio);
				$controlTypeRadio.onclick = function() {
					currentSettingsCtrl.mode = controlTypeValue.id;
					localStorage.setItem("settings.ctrl", JSON.stringify(currentSettingsCtrl));

					var $selectedCtrl;
					while ($selectedCtrl = document.querySelector(".control-type-value.selected"))
						$selectedCtrl.classList.remove("selected");
					$controlTypeValue.classList.add("selected");
				};
				if (controlTypeValue.id === currentControlType) {
					$controlTypeRadio.click();
				}
				$controlTypeLabel.appendChild($controlTypeInput);

				var $controlTypeExplain = document.createElement("div");
				$controlTypeExplain.className = "control-type-explain";
				var $controlTypeName = document.createElement("div");
				$controlTypeName.className = "control-type-name";
				$controlTypeName.innerHTML = controlTypeValue.name;
				$controlTypeExplain.appendChild($controlTypeName);
				var $controlTypeDesc = document.createElement("div");
				$controlTypeDesc.className = "control-type-desc";
				$controlTypeDesc.innerHTML = controlTypeValue.description;
				$controlTypeExplain.appendChild($controlTypeDesc);
				$controlTypeLabel.appendChild($controlTypeExplain);

				$controlTypeValue.appendChild($controlTypeLabel);

				var $controlTypeExtra = document.createElement("div");
				$controlTypeExtra.className = "control-type-extra";
				if (controlTypeValue.dropdown)
					controlTypeValue.dropdown($controlTypeExtra);
				$controlTypeValue.appendChild($controlTypeExtra);

				$controlTypeValues.appendChild($controlTypeValue);
			})(controlTypeValues[i]);
		}
		$controlCommands.appendChild($controlTypeValues);

		var $controlMiscTitle = document.createElement("div");
		$controlMiscTitle.className = "control-main-title";
		$controlMiscTitle.innerHTML = toLanguage("Other options", "Autres options");
		$controlCommands.appendChild($controlMiscTitle);

		var $controlMiscValues = document.createElement("div");
		$controlMiscValues.className = "control-misc-values";
		var allMiscSettings = [{
			key: "autoacc",
			label: toLanguage("Auto-accelerate", "Accélérer automatiquement"),
			defaultVal: 1
		}, {
			key: "vitem",
			label: toLanguage("Touch game screen to send an item", "Toucher l'écran de jeu pour lancer un objet"),
			defaultVal: 1
		}, {
			key: "gyroscope",
			label: toLanguage("Rotate the screen to turn, like with a steering wheel", "Pivotez l'écran pour tourner, comme avec un volant"),
			defaultVal: 0,
			onCheck: function(checked) {
				if (checked && ("DeviceOrientationEvent" in window) && DeviceOrientationEvent.requestPermission)
					DeviceOrientationEvent.requestPermission();
			}
		}];
		allMiscSettings.forEach(function(miscSetting) {
			var $controlSetting = document.createElement("label");
			var $controlCheckbox = document.createElement("input");
			$controlCheckbox.type = "checkbox";
			var key = miscSetting.key;
			if (key in currentSettingsCtrl)
				$controlCheckbox.checked = currentSettingsCtrl[key];
			else
				$controlCheckbox.checked = miscSetting.defaultVal;
			$controlSetting.appendChild($controlCheckbox);
			var $controlText = document.createElement("span");
			$controlText.innerHTML = miscSetting.label;
			$controlSetting.appendChild($controlText);
			$controlCheckbox.onclick = function() {
				var val = +this.checked;
				if (val === miscSetting.defaultVal)
					delete currentSettingsCtrl[key];
				else
					currentSettingsCtrl[key] = val;
				localStorage.setItem("settings.ctrl", JSON.stringify(currentSettingsCtrl));
				if (miscSetting.onCheck)
					miscSetting.onCheck(val);
			}
			$controlMiscValues.appendChild($controlSetting);
		});

		$controlCommands.appendChild($controlMiscValues);

		var $controlReset = document.createElement("div");
		$controlReset.className = "control-reset";
		var $controlResetBtn = document.createElement("a");
		$controlResetBtn.href = "#null";
		$controlResetBtn.innerHTML = toLanguage("Reset settings", "Rétablir les paramètres par défaut");
		$controlResetBtn.onclick = function() {
			if (confirm(toLanguage("Reset settings to default?", "Réinitiliser les paramètres à ceux par défaut ?"))) {
				localStorage.removeItem("settings.ctrl");
				editCommands(options);
			}
			return false;
		};
		$controlReset.appendChild($controlResetBtn);
		$controlCommands.appendChild($controlReset);
	}
	else {
		var $controlCommandTabs = document.createElement("div");
		$controlCommandTabs.className = "control-command-tabs";

		var $controlCommandPlayers = document.createElement("div");
		$controlCommandPlayers.className = "control-players";
		for (var i=0;i<2;i++) {
			(function(playerId) {
				var $controlCommandPlayer = document.createElement("a");
				$controlCommandPlayer.href = "#null";
				$controlCommandPlayer.className = "control-command-tab " + (playerId === selectedPlayer ? "control-command-tab-selected" : "");
				$controlCommandPlayer.innerHTML = toLanguage("Player ","Joueur ") + (playerId+1);
				$controlCommandPlayer.onclick = function() {
					if (selectedPlayer === playerId) return false;
					options.selectedPlayer = playerId;
					editCommands(options);
					return false;
				}
				$controlCommandPlayers.appendChild($controlCommandPlayer);
			})(i);
		}
		$controlCommandTabs.appendChild($controlCommandPlayers);

		var $controlInputDevices = document.createElement("div");
		$controlInputDevices.className = "control-input-devices";
		var inputDevices = [{
			id: "keyboard",
			label: toLanguage("Keyboard", "Clavier")
		}, {
			id: "gamepad",
			label: toLanguage("Gamepad", "Manette")
		}];
		for (var i=0;i<inputDevices.length;i++) {
			(function(inputDevice) {
				var $controlInputDevice = document.createElement("a");
				$controlInputDevice.href = "#null";
				$controlInputDevice.className = "control-command-tab " + (inputDevice.id === selectedDevice ? "control-command-tab-selected" : "");
				$controlInputDevice.innerHTML = inputDevice.label;
				$controlInputDevice.onclick = function() {
					if (selectedDevice === inputDevice.id) return false;
					options.selectedDevice = inputDevice.id;
					editCommands(options);
					return false;
				}
				$controlInputDevices.appendChild($controlInputDevice);
			})(inputDevices[i]);
		}
		$controlCommandTabs.appendChild($controlInputDevices);

		$controlCommands.appendChild($controlCommandTabs);

		var commands = [{
			name: toLanguage("Move forward", "Avancer"),
			key: "up"
		}, {
			name: toLanguage("Move back", "Reculer"),
			key: "down"
		}, {
			name: toLanguage("Turn left", "Tourner à gauche"),
			key: "left"
		}, {
			name: toLanguage("Turn right", "Tourner à droite"),
			key: "right"
		}, {
			name: toLanguage("Use item", "Utiliser un objet"),
			key: "item"
		}, {
			name: toLanguage("Item backwards", "Objet en arrière"),
			key: "item_back"
		}, {
			name: toLanguage("Item forwards", "Objet en avant"),
			key: "item_fwd"
		}, {
			name: toLanguage("Jump/drift", "Sauter/déraper"),
			key: "jump"
		}, {
			name: toLanguage("Inflate balloon", "Gonfler un ballon"),
			key: "balloon"
		}, {
			name: toLanguage("Rear view", "Vue arrière"),
			key: "rear"
		}, {
			name: toLanguage("Pause", "Pause"),
			key: "pause"
		}, {
			name: toLanguage("Quit", "Quitter"),
			key: "quit"
		}];
		var gameCommands = getCommands(selectedDevice, nbPlayers);
		var plSuffix = "";
		if (selectedPlayer) {
			plSuffix = "_p2";
			for (var i=0;i<commands.length;i++) {
				var p2Key = commands[i].key + plSuffix;
				if (gameCommands[p2Key])
					commands[i].key = p2Key;
			}
		}
		var localControls = JSON.parse(localStorage.getItem(getLocalControlKey(selectedDevice))||"{}");
		var isMac = (navigator.platform && navigator.platform.toUpperCase().indexOf('MAC')>=0);
		var isKeyboard = (selectedDevice === "keyboard");
		var isGamepad = (selectedDevice === "gamepad");
		if (isGamepad && (localControls["_id"+plSuffix] === undefined)) {
			var $controlEditorEmpty = document.createElement("div");
			$controlEditorEmpty.className = "control-editor-empty";
			$controlEditorEmpty.innerHTML = '<div class="control-editor-empty-title">🎮</div>';
			$controlEditorEmpty.innerHTML += '<div>'+ toLanguage("Connect a gamepad and press any button to continue", "Connectez une manette et appuyez sur n'importe quel bouton pour continuer") +'</div>';
			$controlCommands.appendChild($controlEditorEmpty);

			clearInterval(pollingGamepadsHandler);
			pollingGamepadsHandler = setInterval(function() {
				var gamepads = navigator.getGamepads();
				for (var i=0;i<gamepads.length;i++) {
					var gamepad = gamepads[i];
					if (!gamepad) continue;
					var pressedBtns = getGamepadPressedBtns(gamepad);
					if (pressedBtns.length) {
						localControls["_id"+plSuffix] = gamepad.index;
						localControls["_name"+plSuffix] = gamepad.id;
						localStorage.setItem(getLocalControlKey(selectedDevice), JSON.stringify(localControls));
						refreshGameControls();
						editCommands(options);
					}
				}
			}, 100);
		}
		else {
			if (isGamepad) {
				var $gamepadReset = document.createElement("div");
				$gamepadReset.className = "control-gamepad-reset";
				var $gamepadResetName = document.createElement("span");
				$gamepadResetName.innerHTML = "<strong>"+ toLanguage("Selected:", "Séléctionné :") +"</strong> " + localControls["_name"+plSuffix];
				$gamepadReset.appendChild($gamepadResetName);

				var $gamepadResetBtn = document.createElement("a");
				$gamepadResetBtn.href = "#null";
				$gamepadResetBtn.innerHTML = toLanguage("[Reset]", "[Réinitiliser]");
				$gamepadResetBtn.onclick = function() {
					if (confirm(toLanguage("Reset controller selection?","Réinitialiser la sélection de la manette ?"))) {
						delete localControls["_id"+plSuffix];
						delete localControls["_name"+plSuffix];
						for (var i=0;i<commands.length;i++)
							delete localControls[commands[i].key];
						localStorage.setItem(getLocalControlKey(selectedDevice), JSON.stringify(localControls));
						refreshGameControls();
						editCommands(options);
					}
					return false;
				};
				$gamepadReset.appendChild($gamepadResetBtn);
				$controlCommands.appendChild($gamepadReset);
			}

			var $controlEditorGrid = document.createElement("div");
			$controlEditorGrid.className = "control-editor-grid";
			for (var i=0;i<commands.length;i++) {
				(function(command) {
					var localControl = gameCommands[command.key];
					var keyCode = localControl;
					if (isKeyboard) {
						keyCode = localControl[0];
						if (localControl[1] && isMac)
							keyCode = localControl[1];
					}
					var $controlKey = document.createElement("div");
					var $controlLabel = document.createElement("div");
					$controlLabel.className = "control-label";
					$controlLabel.innerHTML = command.name;
					$controlKey.appendChild($controlLabel);
					var $controlInput = document.createElement("button");
					$controlInput.className = "control-input";
					$controlInput.innerHTML = getKeyName(keyCode, selectedDevice);
					$controlInput.onfocus = function() {
						this.innerHTML = "...";
						if (isGamepad) {
							var pressedGamepadKeys = {};
							var isPressedBtn = false;
							clearInterval(pollingGamepadsHandler);
							pollingGamepadsHandler = setInterval(function() {
								var selectedGamepad = findGamePadById(localControls, selectedPlayer);
								if (!selectedGamepad)
									return;
								var pressedBtns = getGamepadPressedBtns(selectedGamepad);
								for (var i=0;i<pressedBtns.length;i++) {
									var pressedBtn = pressedBtns[i];
									pressedGamepadKeys[pressedBtn.key] = pressedBtn;
								}
								if (pressedBtns.length)
									isPressedBtn = true;
								else if (isPressedBtn) {
									clearInterval(pollingGamepadsHandler);
									var btnCodes = [];
									for (var key in pressedGamepadKeys) {
										var pressedBtn = pressedGamepadKeys[key];
										var stickCode;
										switch (pressedBtn.type) {
										case "stick":
											if (!stickCode) {
												stickCode = [];
												btnCodes.push(stickCode);
											}
											while (stickCode.length < pressedBtn.id)
												stickCode.push(0);
											stickCode[pressedBtn.id] = pressedBtn.value;
											break;
										case "button":
											btnCodes.push(pressedBtn.id);
											break;
										}
									}
									keyCode = btnCodes;
									localControls[command.key] = keyCode;
									localStorage.setItem(getLocalControlKey(selectedDevice), JSON.stringify(localControls));
									refreshGameControls();
									$controlInput.blur();
								}
							}, SPF);
						}
					};
					$controlInput.onblur = function() {
						clearInterval(pollingGamepadsHandler);
						this.innerHTML = getKeyName(keyCode, selectedDevice);
					};
					$controlInput.onclick = function() {
						this.focus();
					};
					switch (selectedDevice) {
					case "keyboard":
						$controlInput.onkeydown = function(e) {
							e.preventDefault();
							e.stopPropagation();
							keyCode = e.keyCode;
							localControls[command.key] = keyCode;
							localStorage.setItem(getLocalControlKey(selectedDevice), JSON.stringify(localControls));
							refreshGameControls();
							this.blur();
						};
						break;
					case "gamepad":
						break;
					}
					$controlKey.appendChild($controlInput);
					$controlEditorGrid.appendChild($controlKey);
				})(commands[i]);
			}
			$controlCommands.appendChild($controlEditorGrid);

			var $controlReset = document.createElement("div");
			$controlReset.className = "control-reset";
			var $controlResetBtn = document.createElement("a");
			$controlResetBtn.href = "#null";
			$controlResetBtn.innerHTML = toLanguage("Reset controls", "Rétablir les contrôles par défaut");
			$controlResetBtn.onclick = function() {
				if (confirm(toLanguage("Reset to default controls?","Confirmer la réinitialisation des contrôles ?"))) {
					localStorage.removeItem(getLocalControlKey(selectedDevice));
					refreshGameControls();
					editCommands(options);
				}
				return false;
			};
			$controlReset.appendChild($controlResetBtn);
			$controlCommands.appendChild($controlReset);
		}
	}
	$controlWindows.appendChild($controlCommands);
	var $controlSettings = document.createElement("div");
	$controlSettings.className = "control-settings";
	var $controlSettingsH2 = document.createElement("div");
	$controlSettingsH2.className = "control-settings-info";
	$controlSettingsH2.innerHTML = toLanguage("Graphics settings", "Paramètres graphiques");
	$controlSettings.appendChild($controlSettingsH2);
	var currentSettings = localStorage.getItem("settings");
	currentSettings = currentSettings ? JSON.parse(currentSettings) : {};
	function showGraphicSetting(key, label) {
		var $controlSetting = document.createElement("label");
		var $controlCheckbox = document.createElement("input");
		$controlCheckbox.type = "checkbox";
		$controlCheckbox.checked = !!currentSettings[key];
		$controlSetting.appendChild($controlCheckbox);
		var $controlText = document.createElement("span");
		$controlText.innerHTML = label;
		$controlSetting.appendChild($controlText);
		$controlCheckbox.onclick = function() {
			if (this.checked)
				currentSettings[key] = 1;
			else
				delete currentSettings[key];
			localStorage.setItem("settings", JSON.stringify(currentSettings));
		}
		$controlSettings.appendChild($controlSetting);
	}
	{
		var $controlSetting = document.createElement("label");
		$controlSetting.style.marginLeft = "5px";
		$controlSetting.style.paddingTop = "4px";
		var $controlText = document.createElement("span");
		$controlText.innerHTML = toLanguage("Rendering engine", "Moteur de rendu");
		$controlSetting.appendChild($controlText);
		var $controlSelect = document.createElement("select");
		$controlSelect.style.width = "auto";
		$controlSelect.style.marginLeft = "8px";
		var engineOptions = [
			["webgl", "WebGL"],
			["canvas", "Canvas"]
		];
		for (var i=0;i<engineOptions.length;i++) {
			var $controlOption = document.createElement("option");
			$controlOption.value = engineOptions[i][0];
			$controlOption.innerHTML = engineOptions[i][1];
			$controlSelect.appendChild($controlOption);
		}
		$controlSelect.value = (localStorage.getItem("settings.engine") === "canvas") ? "canvas" : "webgl";
		var engineAutoSwitched = false;
		try {
			engineAutoSwitched = !!localStorage.getItem("settings.engine.auto");
		}
		catch (e) {
		}
		var $engineAutoNote;
		$controlSelect.onchange = function() {
			try {
				if (this.value === "canvas")
					localStorage.setItem("settings.engine", "canvas");
				else {
					localStorage.removeItem("settings.engine");
					if (localStorage.getItem("settings.engine.auto")) {
						localStorage.removeItem("settings.engine.auto");
						localStorage.removeItem("settings.engine.fallbacks");
						localStorage.setItem("settings.engine.optout", "1");
						if ($engineAutoNote)
							$engineAutoNote.style.display = "none";
					}
				}
			}
			catch (e) {
			}
		};
		$controlSetting.appendChild($controlSelect);
		$controlSettings.appendChild($controlSetting);
		if (engineAutoSwitched) {
			$engineAutoNote = document.createElement("div");
			$engineAutoNote.style.margin = "0 15px 4px 15px";
			$engineAutoNote.style.fontSize = "0.85em";
			$engineAutoNote.style.color = "#BBB";
			$engineAutoNote.innerHTML = toLanguage("Switched automatically after WebGL errors", "Changé automatiquement suite à des erreurs WebGL");
			$controlSettings.appendChild($engineAutoNote);
		}
	}
	{
		var $controlSetting = document.createElement("label");
		$controlSetting.className = "control-setting-select";
		var $controlText = document.createElement("span");
		$controlText.innerHTML = toLanguage("Max track image size", "Taille max des images de circuit");
		$controlSetting.appendChild($controlText);
		var $controlSelect = document.createElement("select");
		$controlSelect.name = "maxmap";
		var mapSizeOptions = [
			[0, toLanguage("Unlimited", "Illimitée")],
			[4, toLanguage("4 megapixels", "4 mégapixels")],
			[2, toLanguage("2 megapixels", "2 mégapixels")]
		];
		for (var i=0;i<mapSizeOptions.length;i++) {
			var $controlOption = document.createElement("option");
			$controlOption.value = mapSizeOptions[i][0];
			$controlOption.innerHTML = mapSizeOptions[i][1];
			$controlSelect.appendChild($controlOption);
		}
		$controlSelect.value = currentSettings.maxmap || 0;
		$controlSelect.onchange = function() {
			if (+this.value)
				currentSettings.maxmap = +this.value;
			else
				delete currentSettings.maxmap;
			localStorage.setItem("settings", JSON.stringify(currentSettings));
		};
		$controlSetting.appendChild($controlSelect);
		$controlSettings.appendChild($controlSetting);
	}
	var allGraphicSettings = {
		'ld' : toLanguage('Don\'t display heavy elements (trees, decors)', 'Désactiver l\'affichage des éléments lourds (arbres, décors)'),
		'nogif' : toLanguage('Disable animation in gif-format tracks', 'Désactiver les animations des circuits au format gif'),
		'nowater' : toLanguage('Disable water animation (Palm Shore Arena)', 'Désactiver l\'animation de l\'eau (DS Feuille de Palmier)'),
		'nomap' : toLanguage('Disable mini-map display', 'Désactiver l\'affichage de la mini-map')
	};
	for (var key in allGraphicSettings)
		showGraphicSetting(key, allGraphicSettings[key]);
	showGraphicSetting('spd', toLanguage('Enable speedometer', 'Activer le compteur de vitesse'));
	var $controlSettingsH2 = document.createElement("div");
	$controlSettingsH2.className = "control-settings-info";
	$controlSettingsH2.innerHTML = toLanguage("Sound settings", "Paramètres sonores");
	$controlSettings.appendChild($controlSettingsH2);
	var allSoundSettings = {
		'music' : toLanguage('Music volume', 'Volume musique'),
		'sfx' : toLanguage('SFX volume', 'Volume bruitages')
	};
	var volumeSettings = localStorage.getItem("settings.vol");
	if (volumeSettings)
		volumeSettings = JSON.parse(volumeSettings);
	else
		volumeSettings = {};
	for (var key in allSoundSettings) {
		(function(key) {
			var $controlSetting = document.createElement("label");
			$controlSetting.className = "control-setting-range";
			var $controlText = document.createElement("span");
			$controlText.innerHTML = allSoundSettings[key];
			$controlSetting.appendChild($controlText);
			var $controlRange = document.createElement("input");
			$controlRange.type = "range";
			$controlRange.min = 0;
			$controlRange.max = 1;
			$controlRange.step = 0.05;
			var currentValue = volumeSettings[key];
			if (currentValue == null) currentValue = 1;
			$controlRange.value = currentValue;
			$controlSetting.appendChild($controlRange);
			var $controlValue = document.createElement("span");
			$controlValue.innerHTML = Math.round(currentValue*100)+"%";
			$controlValue.style.width = "2em";
			$controlSetting.appendChild($controlValue);
			$controlRange.onchange = function() {
				volumeSettings[key] = +this.value;
				localStorage.setItem("settings.vol", JSON.stringify(volumeSettings));
				$controlValue.innerHTML = Math.round(volumeSettings[key]*100)+"%";
				updateVolumeSettings(volumeSettings);
			}
			$controlSettings.appendChild($controlSetting);
		})(key);
	}
	if (iFps > 1) {
		var frameSettings = getFrameSettings(currentSettings);

		var $controlSettingsH2 = document.createElement("div");
		$controlSettingsH2.className = "control-settings-info";
		$controlSettingsH2.innerHTML = toLanguage("Framerate settings", "Paramètres FPS");
		$controlSettings.appendChild($controlSettingsH2);
		var $controlSettingMotion;
		function applyMotionToggle() {
			$controlSettingMotion.style.display = currentSettings.framerad != 0 ? "block" : "none";
		}
		var currentFrameRad = frameSettings.framerad || frameSettings.defaultframerad;
		{
			var $controlSetting = document.createElement("label");
			$controlSetting.style.display = "inline-block";
			var $controlCheckbox = document.createElement("input");
			$controlCheckbox.type = "checkbox";
			$controlCheckbox.checked = (currentSettings.framerad != 0);
			$controlSetting.appendChild($controlCheckbox);
			var $controlText = document.createElement("span");
			$controlText.innerHTML = toLanguage("Enable motion trail", "Activer le motion trail");
			$controlSetting.appendChild($controlText);
			$controlCheckbox.onclick = function() {
				if (this.checked) {
					if (currentFrameRad)
						currentSettings.framerad = currentFrameRad;
					else
						delete currentSettings.framerad;
				}
				else
					currentSettings.framerad = 0;
				localStorage.setItem("settings", JSON.stringify(currentSettings));
				applyMotionToggle();
			}
			$controlSettings.appendChild($controlSetting);
		}
		{
			$controlSettingMotion = document.createElement("div");
			$controlSettingMotion.className = "motion-trail-settings";

			{
				var $controlSetting = document.createElement("label");
				var $controlText = document.createElement("span");
				$controlText.innerHTML = toLanguage("Opacity:", "Opacité&nbsp;:");
				$controlSetting.appendChild($controlText);
				var $controlInput = document.createElement("input");
				$controlInput.type = "number";
				$controlInput.setAttribute("step", "0.01");
				$controlInput.style.width = "50px";
				$controlInput.style.marginLeft = "6px";
				$controlInput.onchange = function() {
					currentSettings.frameopacity = Math.min(1, Math.max(0, this.value));
					this.value = currentSettings.frameopacity;
					localStorage.setItem("settings", JSON.stringify(currentSettings));
				};
				$controlInput.value = frameSettings.frameopacity;
				$controlSetting.appendChild($controlInput);
				$controlSettingMotion.appendChild($controlSetting);
			}
			{
				var $controlSetting = document.createElement("label");
				var $controlText = document.createElement("span");
				$controlText.innerHTML = toLanguage("Blur:", "Flou&nbsp;:");
				$controlSetting.appendChild($controlText);
				var $controlInput = document.createElement("input");
				$controlInput.type = "number";
				$controlInput.setAttribute("step", "0.1");
				$controlInput.style.width = "42px";
				$controlInput.style.marginLeft = "6px";
				$controlInput.onchange = function() {
					currentSettings.frameblur = Math.min(10, Math.max(0, this.value));
					this.value = currentSettings.frameblur;
					localStorage.setItem("settings", JSON.stringify(currentSettings));
				};
				$controlInput.value = frameSettings.frameblur;
				$controlSetting.appendChild($controlInput);
				$controlText = document.createElement("span");
				$controlText.innerHTML = toLanguage("&nbsp;px", "&nbsp;px");
				$controlSetting.appendChild($controlText);
				$controlSettingMotion.appendChild($controlSetting);
			}

			$controlSettings.appendChild($controlSettingMotion);
		}
		applyMotionToggle();
		{
			var $controlSetting = document.createElement("label");
			$controlSetting.style.marginLeft = "5px";
			var $controlText = document.createElement("span");
			$controlText.innerHTML = toLanguage("Interframe interpolation:", "Interpolation inter-frames :");
			$controlSetting.appendChild($controlText);
			var $controlSelect = document.createElement("select");
			$controlSelect.style.width = "85px";
			$controlSelect.style.marginLeft = "6px";
			$controlSelect.onchange = function() {
				currentSettings.frameint = this.value;
				localStorage.setItem("settings", JSON.stringify(currentSettings));
			};
			var graphicOptions = [
				["ease_out_linear", toLanguage("Linear &nbsp; &nbsp; &nbsp; (Smoothest)", "Linéaire &nbsp; (Très fluide)")],
				["ease_out_quad", toLanguage("Quadratic (Smooth)","Quadratique (Fluide)")],
				["ease_out_cubic", toLanguage("Cubic &nbsp; &nbsp; &nbsp; &nbsp; (Medium)","Cubique &nbsp; &nbsp; (Moyen)")],
				["ease_out_quart", toLanguage("Quartic &nbsp; &nbsp; (Sharp)","Quartique &nbsp; (Saccadé)")],
				["ease_out_exp", toLanguage("Exponential (Sharpest)","Exponentiel (Très saccadé)")]
			];
			for (var i=0;i<graphicOptions.length;i++) {
				var graphicOption = graphicOptions[i];
				var $controlOption = document.createElement("option");
				$controlOption.value = graphicOption[0];
				$controlOption.innerHTML = graphicOption[1];
				$controlSelect.appendChild($controlOption);
			}
			$controlSelect.value = frameSettings.frameint;
			$controlSetting.appendChild($controlSelect);
			$controlSettings.appendChild($controlSetting);
		}
	}
	var $controlReset = document.createElement("div");
	$controlReset.className = "control-reset";
	var $controlResetBtn = document.createElement("a");
	$controlResetBtn.href = "#null";
	$controlResetBtn.innerHTML = toLanguage("Reset settings", "Rétablir les paramètres par défaut");
	$controlResetBtn.onclick = function() {
		if (confirm(toLanguage("Reset settings to default?", "Réinitiliser les paramètres à ceux par défaut ?"))) {
			localStorage.removeItem("settings");
			localStorage.removeItem("settings.vol");
			localStorage.removeItem("settings.engine");
			localStorage.removeItem("settings.engine.auto");
			localStorage.removeItem("settings.engine.fallbacks");
			localStorage.removeItem("iQuality");
			editCommands(options);
		}
		return false;
	};
	$controlReset.appendChild($controlResetBtn);
	$controlSettings.appendChild($controlReset);
	$controlWindows.appendChild($controlSettings);
	$controlEditor.appendChild($controlWindows);
	$controlEditorMask.appendChild($controlEditor);
	document.body.appendChild($controlEditorMask);
	$controlWindows.style.width = $controlWindows.scrollWidth +"px";
	if (currentTab)
		document.querySelectorAll(".control-tabs > div")[currentTab].click();
}
function getKeyName(keyCode, inputDevice) {
	switch (inputDevice) {
	case "gamepad":
		var resList = [];
		for (var i=0;i<keyCode.length;i++) {
			var iKey = keyCode[i];
			if ((typeof iKey === "object") && iKey.length) {
				for (var j=0;j<iKey.length;j++) {
					if (iKey[j] > 0)
						resList.push((j%2) ? "\u2193" : "\u2192");
					else if (iKey[j] < 0)
						resList.push((j%2) ? "\u2191" : "\u2190");
				}
			}
			else if (typeof iKey === "number")
				resList.push("("+iKey+")");
		}
		return resList.join("+");
		break;
	default:
		if (!this.keyMatching)
			this.keyMatching = ["","","","Break","","","","","Backspace","Tab","","","Clear","Enter","","","Shift","Ctrl","Alt","Pause","CapsLock","Hangul","","","","Hanja","",toLanguage("Escape","Échap"),"Conversion","Non-conversion","","",toLanguage("Spacebar","Espace"),"PageUp","PageDown","End","Home","&larr;","&uarr;","&rarr;","&darr;","Select","Print","Execute",toLanguage("Print Screen","ImpEcr"),"Inser",toLanguage("Delete","Suppr"),"Help","0","1","2","3","4","5","6","7","8","9",":","=","&lt;","=","","SS","@","A","B","C","D","E","F","G","H","I","J","K","L","M","N","O","P","Q","R","S","T","U","V","W","X","Y","Z","Meta","Meta","Meta","","Sleep","0","1","2","3","4","5","6","7","8","9","&times;","+",".","-",".","/","F1","F2","F3","F4","F5","F6","F7","F8","F9","F10","F11","F12","F13","F14","F15","F16","F17","F18","F19","F20","F21","F22","F23","F24","","","","","","","","","NumLock","ScrollLock","","","","","","","","","","","","","","","^","!","؛","#","$","Ù","PageDown","PageUp","Refresh",")","*","~","Home","-","Vol. down","Vol. up","Next","Previous","Stop","Play/pause","@","Mute","Vol. down","Vol. up","","","Ñ","=",",","#",".","/","%","°",",","","","","","","","","","","","","","","","","","","","","","","","","","{","\\","}","'","`","Meta","AltGr","&lt;","","","","Compose","Ç","","Forward","Back","Non-conversion","","","","","Alphanumeric","","Hiragana","Half-width","Kanji","","","","","","","Unlock Trackpad","","","","Toggle Touchpad"];
		if (this.keyMatching[keyCode])
			return this.keyMatching[keyCode];
		return "#"+keyCode;
	}
}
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
function getLocalControlKey(inputDevice) {
	var defaultInputDevice = "keyboard";
	if (!inputDevice || (inputDevice === defaultInputDevice))
		return "controls";
	return "controls." + inputDevice;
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
function getCommands(inputDevice, nbPlayers) {
	nbPlayers = nbPlayers || strPlayer.length;
	var defaultControls;
	if (inputDevice === "gamepad") {
		defaultControls = {
			up:[1],
			down:[0],
			left:[[-1]],
			right:[[1]],
			item:[6],
			item_back:[[0,1],6],
			item_fwd:[[0,-1],6],
			jump:[7],
			balloon:[2],
			rear:[3],
			pause:[9],
			quit:[16]
		};
		if (nbPlayers > 1) {
			var clonedControls = [
				"up", "down", "left", "right", "item", "item_back", "item_fwd", "jump", "balloon", "rear"
			];
			for (var i=0;i<clonedControls.length;i++) {
				var clonedControl = clonedControls[i];
				defaultControls[clonedControl+"_p2"] = JSON.parse(JSON.stringify(defaultControls[clonedControl]));
			}
		}
	}
	else {
		defaultControls = {
			up:[38],
			down:[40],
			left:[37],
			right:[39],
			item:[32],
			item_back:[67],
			item_fwd:[86],
			jump:[17,18],
			balloon:[16],
			rear:[88],
			pause:[80],
			quit:[27],
			cheat:[120,33,57,105]
		};
		if (nbPlayers > 1) {
			defaultControls["up_p2"] = [69];
			defaultControls["down_p2"] = [68];
			defaultControls["left_p2"] = [83];
			defaultControls["right_p2"] = [70];
			defaultControls["item_p2"] = [toLanguage(65,81)];
			defaultControls["item_back_p2"] = [toLanguage(87,65)];
			defaultControls["item_fwd_p2"] = [82];
			defaultControls["jump_p2"] = [71];
			defaultControls["balloon_p2"] = [84];
			defaultControls["rear_p2"] = [toLanguage(87,90)];
		}
	}
	var res = defaultControls;
	var localControls = localStorage.getItem(getLocalControlKey(inputDevice));
	if (localControls) {
		localControls = JSON.parse(localControls);
		var isKeyboard = !inputDevice || (inputDevice === "keyboard");
		for (var key in localControls) {
			res[key] = localControls[key];
			if (isKeyboard)
				res[key] = [res[key]];
		}
	}
	return res;
}
function getGameControls() {
	var res = {
		keyboard: {}
	};
	var commands = getCommands("keyboard");
	for (var key in commands) {
		for (var i=0;i<commands[key].length;i++) {
			var iCommand = commands[key][i];
			if (!res.keyboard[iCommand])
				res.keyboard[iCommand] = key;
		}
	}
	commands = getCommands("gamepad");
	if (("_id" in commands) || (oPlayers[1] && ("_id_p2" in commands))) {
		var gamepadCommands = [[]];
		for (var i=0;i<oPlayers.length;i++)
			gamepadCommands[i] = [];
		var nbCommands = Object.values(commands).length;
		for (var key in commands) {
			if (key.startsWith("_")) continue;
			var oPlayerId = 0;
			if (key.endsWith("_p2")) {
				oPlayerId = 1;
				key = key.substring(0, key.length - 3);
			}
			if (!gamepadCommands[oPlayerId]) continue;
			var oCommand = [];
			for (var i=0;i<commands[key].length;i++) {
				var iKey = commands[key][i];
				if ((typeof iKey === "object") && iKey.length) {
					for (var j=0;j<iKey.length;j++) {
						if (Math.abs(iKey[j]) > 0) {
							oCommand.push({
								key: "stick."+j,
								type: "stick",
								id: j,
								value: iKey[j],
								isPressed: function(pressedBtn) {
									return Math.sign(pressedBtn.value) === Math.sign(this.value);
								}
							});
						}
					}
				}
				else if (typeof iKey === "number") {
					oCommand.push({
						key: "button."+iKey,
						type: "button",
						id: iKey,
						isPressed: function() {
							return true;
						}
					});
				}
			}
			gamepadCommands[oPlayerId].push({
				priority: oCommand.length - gamepadCommands[oPlayerId].length / nbCommands,
				key: key,
				value: oCommand
			});
		}
		for (var i=0;i<gamepadCommands.length;i++) {
			gamepadCommands[i].sort(function(c1, c2) {
				return c2.priority - c1.priority;
			});
		}
		res.gamepad = gamepadCommands.map(function(playerCommands, i) {
			var plSuffix = i ? "_p2" : "";
			return {
				_id: commands["_id"+plSuffix],
				_name: commands["_name"+plSuffix],
				controls: playerCommands.map(function(playerCommands) {
					return {
						key: playerCommands.key,
						inputs: playerCommands.value
					}
				})
			}
		});
	}
	return res;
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
function refreshGameControls() {
	gameControls = getGameControls();
	return initGamepadMenuEvents();
}

function toLanguage(english, french) {
	return language ? english:french;
}
function toPlace(place) {
	var term;
	if (language) {
		var dec = place%100;
		if ((dec >= 10) && (dec < 20))
			term = 'th';
		else {
			switch (place%10) {
			case 1 :
				term = "st";
				break;
			case 2 :
				term = "nd";
				break;
			case 3 :
				term = "rd";
				break;
			default :
				term = "th";
			}
		}
	}
	else
		term = (place!=1) ? "e":"er";
	return place +"<sup>"+ term +"</sup>";
}
function toTitle(text, top) {
	var oTitle = document.createElement("div");
	oTitle.style.width = (iWidth*iScreenScale)+"px";
	oTitle.style.fontSize = Math.round(8*iScreenScale)+"px";
	oTitle.style.fontWeight = "normal";
	oTitle.style.position = "absolute";
	oTitle.style.left = "0px";
	oTitle.style.top = Math.round(top*iScreenScale)+"px";
	oTitle.style.textAlign = "center";
	oTitle.style.color = primaryColor;
	oTitle.innerHTML = text;
	oTitle.style.fontFamily = "Tahoma";
	return oTitle;
}
function ucwords(str) {
	return str.replace(/(^([a-zA-Z\p{M}]))|([ -][a-zA-Z\p{M}])/g, function(s){
		return s.toUpperCase();
	});
}
function toPerso(sPerso) {
	if (isCustomPerso(sPerso))
		return customPersos[sPerso].name;
	var res = sPerso;
	if (language) {
		if (sPerso == "maskass")
			res = "shy guy";
		else if (sPerso == "skelerex")
			res = "dry bones";
		else if (sPerso == "harmonie")
			res = "rosalina";
		else if (sPerso == "roi_boo")
			res = "king boo";
		else if (sPerso == "frere_marto")
			res = "hammer bro";
		else if (sPerso == "bowser_skelet")
			res = "dry bowser";
		else if (sPerso == "flora_piranha")
			res = "petey piranha";
	}
	else {
		if (sPerso == "frere_marto")
			res = "frère marto";
	}
	res = res.replace(/_/g, " ");
	res = ucwords(res);
	return res;
}

var isMobileCache = !!(navigator.userAgent.match(/Android/i) || navigator.userAgent.match(/webOS/i) || navigator.userAgent.match(/iPhone/i) || navigator.userAgent.match(/iPad/i) || navigator.userAgent.match(/iPod/i) || navigator.userAgent.match(/BlackBerry/i));
function isMobile() {
	return isMobileCache;
}

