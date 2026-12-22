const secretCodes = {
	"darkshell": ["carapacenoire", ["the dark shell", "la carapace noire"], false]
};
function selectItemScreen(oScr, callback, options) {
	options = options || {};
	var oScr2 = document.createElement("div");
	oScr2.style.position = "absolute";
	oScr2.style.width = "100%";
	oScr2.style.height = "100%";
	oScr2.style.left = "0px";
	oScr2.style.top = "0px";
	oScr2.style.zIndex = 4;
	oScr2.style.backgroundColor = "#000";

	var oTableItems = document.createElement("table");
	oTableItems.style.color = "white";
	oTableItems.style.textAlign = "center";
	oTableItems.style.position = "absolute";
	oTableItems.style.left = (iScreenScale*5) +"px";
	oTableItems.setAttribute("cellpadding", 0);
	oTableItems.setAttribute("cellspacing", 0);
	
	var itemMode = getItemMode();
	var oItemDistributions = itemDistributions[itemMode].concat(customItemDistrib[itemMode]);
	if (selectedItemDistrib.value && oItemDistributions.indexOf(selectedItemDistrib) == -1)
		oItemDistributions.push(selectedItemDistrib);
	
	const distribOrder = ["fauxobjet", "banane", "bananeX3", "carapace", "carapacerouge", "champi", "poison", "carapaceX3", "bloops", "bobomb", "boomerang", "carapacerougeX3", "pow", "carapacebleue", "champiX3", "megachampi", "etoile", "champior", "billball", "eclair"];
	const possibleItems = distribOrder.slice();
	const battleForbidden = ["billball", "eclair"];

	// remove battle forbidden items
	if (itemMode == "BB") {
		battleForbidden.forEach(function(item) {
			const idx = possibleItems.indexOf(item);
			if (idx !== -1)
				possibleItems.splice(idx, 1);
		});
	}

	// add typed secret items
	for (const code in secretCodes) {
		const data = secretCodes[code];

		const name = data[0];
		const typed = data[2];

		if (typed && !(possibleItems.includes(name)))
			possibleItems.push(name);
	}

	// add secret items that are already in any distrib
	oItemDistributions.forEach(function(distrib) {
		distrib.value.forEach(function(spot) {
			for (const item in spot) {
				if (!possibleItems.includes(item)) {
					for (const code in secretCodes) {
						const data = secretCodes[code];
						const name = data[0];
						possibleItems.push(item);
						if (name === item)
							secretCodes[code][2] = true;
					}
				}
			}
		});
	});

	var itemDistribution0 = oItemDistributions[0].value;
	var currentDistribution = selectedItemDistrib;
	if (currentDistribution.value)
		currentDistribution = currentDistribution.value;
	if (!currentDistribution.length)
		currentDistribution = itemDistribution0;
	var oTr = document.createElement("tr");
	oTr.appendChild(document.createElement("td"));
	for (var i=0;i<possibleItems.length;i++) {
		var oTd = document.createElement("td");
		var oImg = document.createElement("img");
		oImg.src = "images/items/"+possibleItems[i]+".png";
		oImg.alt = possibleItems[i];
		oImg.style.width = (iScreenScale*2) +"px";
		oTd.appendChild(oImg);
		oTr.appendChild(oTd);
	}
	oTr.appendChild(document.createElement("td"));
	oTableItems.appendChild(oTr);
	var oItemDistribTrs = oTableItems.getElementsByClassName("item-distrib");
	function createDistribRow(i) {
		var oTr = document.createElement("tr");
		oTr.className = "item-distrib";
		var oTd = document.createElement("td");
		oTd.style.paddingRight = (iScreenScale) +"px";
		oTd.style.fontSize = (iScreenScale*2) +"px";
		oTd.innerHTML = "#"+(i+1);
		oTr.appendChild(oTd);
		var jDistribution = currentDistribution[i];
		if (!jDistribution) jDistribution = itemDistribution0[i];
		for (var j=0;j<possibleItems.length;j++) {
			var itemName = possibleItems[j];
			var oTd = document.createElement("td");
			oTd.style.padding = "0px";
			var oInput = document.createElement("input");
			oInput.type = "number";
			oInput.value = jDistribution[itemName] || "";

			// reduce row width if too many items in distribution
			let mult = 3.4;
			if (possibleItems.length > 19)
				mult = 3.4 - (possibleItems.length - 19) * 0.14;
			oInput.style.width = Math.round(iScreenScale*mult) +"px";

			oInput.className = "noarrow";
			oInput.style.backgroundColor = "black";
			oInput.style.color = "white";
			oInput.style.textAlign = "center";
			oInput.style.border = "solid 1px white";
			oInput.style.fontSize = Math.round(iScreenScale*1.8) +"px";
			oInput.style.maxHeight = Math.round(iScreenScale*2.5+1) +"px";
			oInput.setAttribute("min", 0);
			oInput.setAttribute("max", 99);
			oInput.setAttribute("step", 1);
			oInput.setAttribute("form", "iten-distribution-form");
			oInput.disabled = options.readOnly;
			oTd.style.padding = "0px";
			oTd.appendChild(oInput);
			oTr.appendChild(oTd);
		}
		var oTd = document.createElement("td");
		oTd.style.paddingRight = (iScreenScale) +"px";
		var oButton = document.createElement("input");
		oButton.type = "button";
		oButton.value = "\xD7";
		oButton.style.fontSize = (iScreenScale*2) +"px";
		oButton.style.lineHeight = (iScreenScale*2) +"px";
		oButton.style.padding = Math.round(iScreenScale/4 - 1) +" "+ Math.round(iScreenScale/2 + 2) +"px"
		oButton.onclick = function() {
			if (oItemDistribTrs.length <= 1) return;
			oTableItems.removeChild(oTr);
			for (var i=0;i<oItemDistribTrs.length;i++)
				oItemDistribTrs[i].querySelector("td").innerHTML = "#"+(i+1);
			oTrLineAdd.style.display = "";
		};
		if (options.readOnly)
			oButton.style.display = "none";
		oTd.appendChild(oButton);
		oTr.appendChild(oTd);
		return oTr;
	}
	for (var i=0;i<currentDistribution.length;i++) {
		oTableItems.appendChild(createDistribRow(i));
	}
	var oTrLineAdd = document.createElement("tr");
	if (oItemDistribTrs.length >= itemDistribution0.length)
		oTrLineAdd.style.display = "none";
	var oTd = document.createElement("td");
	oTd.setAttribute("colspan", possibleItems.length + 1);
	oTrLineAdd.appendChild(oTd);
	oTd = document.createElement("td");
	oTd.style.paddingRight = (iScreenScale) +"px";
	var oButton = document.createElement("input");
	oButton.type = "button";
	oButton.value = "+";
	oButton.style.fontSize = (iScreenScale*2) +"px";
	oButton.style.lineHeight = (iScreenScale*2) +"px";
	oButton.style.padding = Math.round(iScreenScale/4 - 1) +" "+ Math.round(iScreenScale/2 + 2) +"px"
	oButton.onclick = function() {
		oTableItems.insertBefore(createDistribRow(oItemDistribTrs.length), oTrLineAdd);
		if (oItemDistribTrs.length >= itemDistribution0.length)
			oTrLineAdd.style.display = "none";
	};
	if (options.readOnly)
		oButton.style.display = "none";
	oTd.appendChild(oButton);
	oTrLineAdd.appendChild(oTd);
	oTableItems.appendChild(oTrLineAdd);
	oScr2.appendChild(oTableItems);

	var oPInput = document.createElement("input");
	oPInput.type = "button";
	if (options.readOnly)
		oPInput.value = toLanguage("Back", "Retour");
	else {
		oPInput.style.color = "#f90";
		oPInput.value = toLanguage("Cancel", "Annuler");
	}
	oPInput.style.position = "absolute";
	oPInput.style.left = (2*iScreenScale)+"px";
	oPInput.style.top = (36*iScreenScale)+"px";
	oPInput.style.fontSize = (2*iScreenScale)+"px";
	oPInput.onclick = function() {
		oScr.removeChild(oScr2);
	}
	oScr2.appendChild(oPInput);

	function getDistributionValue(checkValidity) {
		var res = [];
		if (checkValidity && !oItemDistribTrs.length) {
			alert(toLanguage("You must have at least 1 row in your table", "Votre table doit comporter au moins 1 ligne"));
			return null;
		}
		for (var i=0;i<oItemDistribTrs.length;i++) {
			var iDistrib = {};
			var isOneItem = false;
			var oInputs = oItemDistribTrs[i].querySelectorAll('.item-distrib input[type="number"]');
			for (var j=0;j<possibleItems.length;j++) {
				var oInput = oInputs[j];
				if (oInput.value > 0) {
					iDistrib[possibleItems[j]] = +oInput.value;
					isOneItem = true;
				}
			}
			if (checkValidity && !isOneItem) {
				alert(toLanguage("You must enter at least 1 item for rank #" + (i+1), "Vous devez spécifier au moins 1 objet pour la position #" + (i+1)));
				return null;
			}
			res.push(iDistrib);
		}
		return res;
	}

	var oSetForm = document.createElement("form");
	oSetForm.style.position = "absolute";
	oSetForm.id = "iten-distribution-form";
	oSetForm.style.right = (5*iScreenScale)+"px";
	oSetForm.style.top = (35*iScreenScale+4)+"px";
	oSetForm.style.fontSize = Math.round(iScreenScale*2.5) +"px";
	oSetForm.onsubmit = function() {
		var newDistribution = {
			"value": getDistributionValue(true)
		};
		if (!newDistribution.value)
			return false;
		if (!options.untitled) {
			var dName;
			if (options.name)
				dName = options.name;
			else {
				var distribNames = {};
				var modeItemDistrib = customItemDistrib[itemMode];
				for (var i=0;i<modeItemDistrib.length;i++)
					distribNames[modeItemDistrib[i].name] = 1;
				var d;
				for (d=1;distribNames["Distribution "+d];d++);
				dName = "Distribution "+ d;
			}
			newDistribution.name = prompt(toLanguage("Set name", "Nom du set"), dName);
			if (!newDistribution.name)
				return false;
		}
		applyAdvancedOptions(newDistribution);
		oScr.removeChild(oScr2);
		try {
			callback(newDistribution);
		}
		catch (e) {
			console.error(e);
		}
		return false;
	}

	var advancedOptions = {
		"algorithm": options.algorithm || "",
		"lightning-rank": options.lightningrank == 1,
		"prevent-pow-x2": options.powx2 != 1,
		"prevent-blueshell-x2": options.blueshellx2 != 1,
		"prevent-lightning-x2": options.lightningx2 != 1,
		"pow-cooldown": options.powdelay != 0,
		"blueshell-cooldown": options.blueshelldelay != 0,
		"lightning-cooldown": options.lightningdelay != 0,
		"pow-start": options.powstart != 1,
		"blueshell-start": options.blueshellstart != 1,
		"lightning-start": options.lightningstart != 1,
		"lightning-last": options.lightninglast != 0,
		"prevent-doubleitem-x2": options.doubleitemx2 != 1
	};

	function hasAdvancedOptions() {
		var newDistribution = {};
		applyAdvancedOptions(newDistribution);
		for (var key in newDistribution)
			return true;
		return false;
	}

	function applyAdvancedOptions(newDistribution) {
		if (advancedOptions["algorithm"])
			newDistribution.algorithm = advancedOptions["algorithm"];
		if (advancedOptions["lightning-rank"] && (advancedOptions["algorithm"] != "rank"))
			newDistribution.lightningrank = 1;
		if (!advancedOptions["prevent-pow-x2"])
			newDistribution.powx2 = 1;
		if (!advancedOptions["prevent-blueshell-x2"])
			newDistribution.blueshellx2 = 1;
		if (!advancedOptions["prevent-lightning-x2"])
			newDistribution.lightningx2 = 1;
		if (!advancedOptions["pow-cooldown"])
			newDistribution.powdelay = 0;
		if (!advancedOptions["blueshell-cooldown"])
			newDistribution.blueshelldelay = 0;
		if (!advancedOptions["lightning-cooldown"])
			newDistribution.lightningdelay = 0;
		if (!advancedOptions["pow-start"])
			newDistribution.powstart = 1;
		if (!advancedOptions["blueshell-start"])
			newDistribution.blueshellstart = 1;
		if (!advancedOptions["lightning-start"])
			newDistribution.lightningstart = 1;
		if (!advancedOptions["lightning-last"])
			newDistribution.lightninglast = 0;
		if (!advancedOptions["prevent-doubleitem-x2"])
			newDistribution.doubleitemx2 = 1;
	}

	if (!options.readOnly || hasAdvancedOptions()) {
		var oMoreOptions = document.createElement("a");
		oMoreOptions.innerHTML = options.readOnly ? toLanguage("Advanced options...", "Options avancées...") : toLanguage("More options...", "Plus d'options...");
		oMoreOptions.href = "#null";
		oMoreOptions.style.color = "white";
		oMoreOptions.style.position = "relative";
		oMoreOptions.style.marginRight = (iScreenScale*6) +"px";
		oMoreOptions.style.top = -Math.round(iScreenScale/4)+"px";
		oMoreOptions.style.fontSize = Math.round(iScreenScale*2) +"px";
		oMoreOptions.onclick = function(e) {
			e.preventDefault();
			var oOptionsScreen = document.createElement("div");
			oOptionsScreen.className = "fsmask item-options-screen";
			oOptionsScreen.style.fontSize = (iScreenScale*2) +"px";
			oOptionsScreen.innerHTML = '<form>'+
				'<div class="item-options">'+
					'<div class="item-optgroup">'+
						'<div class="item-option">'+
							'<label for="item-options-algorithm">'+ toLanguage("Distribution based on", "Distribution basée sur") +'</label>'+
							'<div>'+
								'<select id="item-options-algorithm" name="algorithm">'+
									'<option value="rank">'+ toLanguage("Player rank", "Position du joueur") +'</option>'+
									'<option value="dist">'+ toLanguage("Distance to 1st", "Distance au 1er") +'</option>'+
									'<option value="">'+ toLanguage("Rank+distance", "Position+distance") +'</option>'+
								'</select>'+
							'</div>'+
						'</div>'+
						'<div class="item-option item-option-lightning-rank">'+
							'<div>'+
								'<input type="checkbox" id="item-options-lightning-rank" name="lightning-rank" />'+
							'</div>'+
							'<label for="item-options-lightning-rank">'+ toLanguage("Lightning item always based on player rank", "Éclair toujours basé sur la position du joueur") +'</label>'+
						'</div>'+
					'</div>'+
					'<div class="item-optgroup">'+
						'<h2>'+ toLanguage("Concurrent items", "Objets simultanés") +'</h2>'+
						'<div class="item-option">'+
							'<div>'+
								'<input type="checkbox" id="item-options-pow" name="prevent-pow-x2" />'+
							'</div>'+
							'<label for="item-options-pow">'+ toLanguage("Prevent 2 players from having a POW block", "Empêcher 2 joueurs d'avoir un block POW") +'</label>'+
						'</div>'+
						'<div class="item-option">'+
							'<div>'+
								'<input type="checkbox" id="item-options-blueshell" name="prevent-blueshell-x2" />'+
							'</div>'+
							'<label for="item-options-blueshell">'+ toLanguage("Prevent 2 players from having a blue shell", "Empêcher 2 joueurs d'avoir une carapace bleue") +'</label>'+
						'</div>'+
						'<div class="item-option">'+
							'<div>'+
								'<input type="checkbox" id="item-options-lightning" name="prevent-lightning-x2" />'+
							'</div>'+
							'<label for="item-options-lightning">'+ toLanguage("Prevent 2 players from having a lightning item", "Empêcher 2 joueurs d'avoir un éclair") +'</label>'+
						'</div>'+
						'<div class="item-option">'+
							'<div>'+
								'<input type="checkbox" id="item-options-lightning-1" name="lightning-last" />'+
							'</div>'+
							'<label for="item-options-lightning-1">'+ toLanguage("Only player in last position can get a lightning item", "Seul le dernier joueur peut avoir un éclair") +'</label>'+
						'</div>'+
					'</div>'+
					'<div class="item-optgroup">'+
						'<h2>'+ toLanguage("Cooldown", "Cooldown") +'</h2>'+
						'<div class="item-option">'+
							'<div>'+
								'<input type="checkbox" id="item-options-pow2" name="pow-cooldown" />'+
							'</div>'+
							'<label for="item-options-pow2">'+ toLanguage("Min time frame of 30s between 2 POW blocks", "Empêcher 2 blocks POW à moins de 30s d'intervalle") +'</label>'+
						'</div>'+
						'<div class="item-option">'+
							'<div>'+
								'<input type="checkbox" id="item-options-blueshell2" name="blueshell-cooldown" />'+
							'</div>'+
							'<label for="item-options-blueshell2">'+ toLanguage("Min time frame of 30s between 2 blue shells", "Empêcher 2 carapaces bleues à moins de 30s d'intervalle") +'</label>'+
						'</div>'+
						'<div class="item-option">'+
							'<div>'+
								'<input type="checkbox" id="item-options-lightning2" name="lightning-cooldown" />'+
							'</div>'+
							'<label for="item-options-lightning2">'+ toLanguage("Min time frame of 30s between 2 lightnings", "Empêcher 2 éclairs à moins de 30s d'intervalle") +'</label>'+
						'</div>'+
						'<div class="item-option">'+
							'<div>'+
								'<input type="checkbox" id="item-options-pow0" name="pow-start" />'+
							'</div>'+
							'<label for="item-options-pow0">'+ toLanguage("No POW block before 25s of race", "Pas de block POW avant 25s de course") +'</label>'+
						'</div>'+
						'<div class="item-option">'+
							'<div>'+
								'<input type="checkbox" id="item-options-blueshell0" name="blueshell-start" />'+
							'</div>'+
							'<label for="item-options-blueshell0">'+ toLanguage("No blue shell before 25s of race", "Pas de carapace bleue avant 25s de course") +'</label>'+
						'</div>'+
						'<div class="item-option">'+
							'<div>'+
								'<input type="checkbox" id="item-options-lightning0" name="lightning-start" />'+
							'</div>'+
							'<label for="item-options-lightning0">'+ toLanguage("No lightning item before 25s of race", "Pas d'éclair avant 25s de course") +'</label>'+
						'</div>'+
					'</div>'+
					'<div class="item-optgroup">'+
						'<h2>'+ toLanguage("Double items", "Double objets") +'</h2>'+
						'<div class="item-option">'+
							'<div>'+
								'<input type="checkbox" id="item-options-doubleitem" name="prevent-doubleitem-x2" />'+
							'</div>'+
							'<label for="item-options-doubleitem">'+ toLanguage("Prevent a player from having twice the same item", "Empêcher un joueur d'avoir le même objet en double") +'</label>'+
						'</div>'+
					'</div>'+
				'</div>'+
				'<div class="item-submit">'+
					'<a href="#null">'+ toLanguage("Back", "Retour") +'</a>'+
					'<input type="submit" value="'+ toLanguage("Confirm", "Valider") +'" />'+
				'</siv>'+
			'</form>';
			oOptionsScreen.querySelector(".item-submit a").onclick = function() {
				oScr2.removeChild(oOptionsScreen);
				return false;
			};
			var $form = oOptionsScreen.querySelector("form");
			$form.onsubmit = function(e) {
				e.preventDefault();
				for (var key in advancedOptions) {
					var $input = $form.elements[key];
					if ($input.type === "checkbox")
						advancedOptions[key] = $input.checked;
					else
						advancedOptions[key] = $input.value;
				}
				oScr2.removeChild(oOptionsScreen);
			};
			for (var key in advancedOptions) {
				var $input = $form.elements[key];
				if (options.readOnly)
					$input.disabled = true;
				if ($input.type === "checkbox")
					$input.checked = !!advancedOptions[key];
				else
					$input.value = advancedOptions[key];
			}
			var $algorithm = $form.elements["algorithm"];
			var $lightningRankOption = oOptionsScreen.querySelector(".item-option-lightning-rank");
			$algorithm.onchange = function() {
				$lightningRankOption.style.display = (this.value === "rank") ? "none" : "";
			};
			$algorithm.onchange();
			if (options.readOnly)
				oOptionsScreen.querySelector('.item-submit input[type="submit"]').style.display = "none";
			oScr2.appendChild(oOptionsScreen);
		}
		oSetForm.appendChild(oMoreOptions);
	}
	if (!options.readOnly) {
		var oVInput = document.createElement("input");
		oVInput.type = "submit";
		oVInput.style.fontSize = (iScreenScale*2) +"px";
		oVInput.value = toLanguage("Confirm!","Valider !");
		oVInput.style.marginLeft = iScreenScale +"px";
		oSetForm.appendChild(oVInput);

		var oLink = document.createElement("a");
		oLink.href = "#null";
		oLink.style.color = "#CCF";
		oLink.innerHTML = toLanguage("Export/Import...", "Exporter/importer");
		oLink.style.fontSize = Math.round(iScreenScale*1.6) +"px";
		oLink.style.marginLeft = Math.round(2.5*iScreenScale)+"px";
		oLink.style.position = "relative";
		oLink.style.top = -Math.round(iScreenScale/2)+"px";
		oLink.onclick = function(e) {
			e.preventDefault();
			var oExportScreen = document.createElement("div");
			oExportScreen.className = "fsmask item-export-screen";
			oExportScreen.style.fontSize = (iScreenScale*2) +"px";
			oExportScreen.innerHTML = '<div>'+
				'<div class="tab-buttons">'+
					'<div class="tab-button tab-button-selected">'+ toLanguage("Export", "Exporter") +'</div>'+
					'<div class="tab-button">'+ toLanguage("Import", "Importer") +'</div>'+
				'</div>'+
				'<div class="tabs">'+
					'<form class="tab tab-export tab-selected">'+
						'<div class="tab-export-desc">'+
							toLanguage("<strong>Export:</strong> Copy this text to share this distribution with other players.", "<strong>Exporter :</strong> Copiez ce texte pour partager cette distribution avec d'autres joueurs.")+
						'</div>'+
						'<div class="tab-export-input">'+
							'<textarea disabled>'+ JSON.stringify(getDistributionValue()) +'</textarea>'+
						'</div>'+
						'<div class="tab-export-submit">'+
							'<a href="#null">'+ toLanguage("Back", "Retour") +'</a>'+
							'<input type="submit" value="'+ toLanguage("Copy", "Copier") +'" />'+
						'</div>'+
					'</form>'+
					'<form class="tab tab-import">'+
						'<div class="tab-export-desc">'+
							toLanguage("<strong>Import:</strong> Paste a new text to import distribution shared by another player.", "<strong>Importer :</strong> Collez un texte pour importer la distribution d'un autre joueur.")+
						'</div>'+
						'<div class="tab-export-input">'+
							'<textarea></textarea>'+
						'</div>'+
						'<div class="tab-export-submit">'+
							'<a href="#null">'+ toLanguage("Back", "Retour") +'</a>'+
							'<input type="submit" value="'+ toLanguage("Confirm", "Valider") +'" />'+
						'</div>'+
					'</form>'+
				'</div>'+
			'</div>';
			var $tabButtons = oExportScreen.querySelectorAll(".tab-buttons .tab-button");
			var $tabScreens = oExportScreen.querySelectorAll(".tabs .tab");
			for (var i=0;i<$tabButtons.length;i++) {
				(function(i) {
					$tabButtons[i].onclick = function() {
						oExportScreen.querySelector(".tab-buttons .tab-button-selected").classList.remove("tab-button-selected");
						$tabButtons[i].classList.add("tab-button-selected");

						oExportScreen.querySelector(".tabs .tab-selected").classList.remove("tab-selected");
						$tabScreens[i].classList.add("tab-selected");
					};
				})(i);
			}
			oExportScreen.querySelector('.tab-export .tab-export-submit a').onclick = function(e) {
				e.preventDefault();
				oScr2.removeChild(oExportScreen);
			};
			oExportScreen.querySelector('.tab-import .tab-export-submit a').onclick = function(e) {
				e.preventDefault();
				oScr2.removeChild(oExportScreen);
			};
			oExportScreen.querySelector('.tab.tab-export').onsubmit = function(e) {
				e.preventDefault();
				var $form = e.currentTarget;

				var $textarea = $form.querySelector("textarea");
				$textarea.disabled = false;
				$textarea.select();
				document.execCommand('copy');
				$textarea.disabled = true;

				var $submit = $form.querySelector('input[type="submit"]');
				var oldValue = $submit.value;
				$submit.disabled = true;
				$submit.value = toLanguage("Copied", "Copié \u2714");
				setTimeout(function() {
					$submit.value = oldValue;
					$submit.disabled = false;
				}, 500);
			};
			oExportScreen.querySelector('.tab.tab-import').onsubmit = function(e) {
				e.preventDefault();
				var $form = e.currentTarget;

				var $textarea = $form.querySelector("textarea");

				try {
					importedDistrib = JSON.parse($textarea.value);
				}
				catch (e) {
					alert(toLanguage("The item distribution text is not formatted correctly!", "Le texte de la distribution des objets n'est pas formaté correctement !"));
					return;
				}
					
				oScr2.removeChild(oExportScreen);

				for (var i=0;i<importedDistrib.length;i++) {
					if (i >= oItemDistribTrs.length)
						oTableItems.insertBefore(createDistribRow(oItemDistribTrs.length), oTrLineAdd);
					var jDistribution = importedDistrib[i];
					var oInputs = oItemDistribTrs[i].querySelectorAll('.item-distrib input[type="number"]');
					for (var j=0;j<possibleItems.length;j++) {
						var itemName = possibleItems[j];
						oInputs[j].value = jDistribution[itemName] || "";
					}
				}
				while (oItemDistribTrs.length > importedDistrib.length)
					oTableItems.removeChild(oItemDistribTrs[oItemDistribTrs.length-1]);
				if (oItemDistribTrs.length >= itemDistribution0.length)
					oTrLineAdd.style.display = "none";
				else
					oTrLineAdd.style.display = "";
			};
			oScr2.appendChild(oExportScreen);
		}
		oSetForm.appendChild(oLink);
		oScr2.tabIndex = 0;
		oScr2.style.outline = "none";

		let typedCode = "";

		oScr2.onkeydown = function(e) {
			var key = e.key;
			if (key.length === 1) {
				key = key.toLowerCase();
				typedCode += key;
				
				let validCode = false;
				for (const code in secretCodes) {
					if (code.startsWith(typedCode)) {
						validCode = true;
						break;
					}
				}

				if (!validCode) {
					typedCode = "";
					return;
				}

				for (const code in secretCodes) {
					if (typedCode === code && !secretCodes[code][2]) {
						if (confirm(toLanguage("Enable "+ secretCodes[code][1][0] +" item?", "Ajouter "+ secretCodes[code][1][1] +"?"))) {
							possibleItems.push(secretCodes[code][0]);
							secretCodes[code][2] = true;
							oScr.removeChild(oScr2);
							selectItemScreen(oScr, callback, options);
							return;
						}
					}
				}
			}
		};
		setTimeout(function() {
			oScr2.focus();
		}, 1);
	}

	oScr2.appendChild(oSetForm);

	oScr.appendChild(oScr2);
}
function selectPtScreen(oScr, callback, options) {
	options = options || {};
	var oScr2 = document.createElement("div");
	oScr2.style.position = "absolute";
	oScr2.style.width = "100%";
	oScr2.style.height = "100%";
	oScr2.style.left = "0px";
	oScr2.style.top = "0px";
	oScr2.style.zIndex = 4;
	oScr2.style.backgroundColor = "#000";

	var oForm = document.createElement("form");
	oForm.onsubmit = function() {
		var ptElts = this.elements["pt[]"];
		if (!ptElts.length) ptElts = [ptElts];
		var pts = [];
		for (var i=0;i<ptElts.length;i++)
			pts.push(+ptElts[i].value);

		var newDistribution = {
			"value": pts
		};
		if (!options.untitled) {
			var dName;
			if (options.name)
				dName = options.name;
			else {
				var distribNames = {};
				for (var i=0;i<customPtDistrib.length;i++)
					distribNames[customPtDistrib[i].name] = 1;
				var d;
				for (d=1;distribNames["Distribution "+d];d++);
				dName = "Distribution "+ d;
			}
			newDistribution.name = prompt(toLanguage("Set name", "Nom du set"), dName);
			if (!newDistribution.name)
				return false;
		}
		oScr.removeChild(oScr2);
		callback(newDistribution);
		return false;
	}
	oForm.style.textAlign = "center";

	var oPlayerCount = document.createElement("label");
	oPlayerCount.style.display = "block";
	oPlayerCount.style.marginTop = Math.round(iScreenScale*0.5) +"px";
	oPlayerCount.style.marginBottom = iScreenScale +"px";
	var oPlayerCountLabel = document.createElement("span");
	oPlayerCountLabel.innerHTML = toLanguage("Number of participants:", "Nombre de participants :");
	oPlayerCountLabel.style.marginRight = iScreenScale +"px";
	oPlayerCountLabel.style.fontSize = Math.round(iScreenScale*2.25) +"px";
	oPlayerCount.appendChild(oPlayerCountLabel);
	var oPlayerCountInput = document.createElement("input");
	oPlayerCountInput.type = "number";
	oPlayerCountInput.setAttribute("max", 999);
	oPlayerCountInput.setAttribute("min", 2);
	oPlayerCountInput.style.fontSize = (iScreenScale*2) +"px";
	oPlayerCountInput.style.width = (iScreenScale*5 + 8) +"px";
	oPlayerCountInput.value = options.value.length;
	oPlayerCountInput.onchange = function() {
		var nCount = +this.value;
		var oRankLines = oRankDiv.childNodes;
		while (nCount > oRankLines.length) {
			addRankLine(oRankLines.length);
		}
		while (nCount < oRankLines.length) {
			oRankDiv.removeChild(oRankLines[oRankLines.length-1]);
		}
	};
	oPlayerCount.appendChild(oPlayerCountInput);
	oForm.appendChild(oPlayerCount);

	var oScroll = document.createElement("div");
	oScroll.style.maxHeight = (30*iScreenScale) +"px";
	oScroll.style.overflowX = "hidden";
	oScroll.style.overflowY = "auto";
	oScroll.style.fontSize = Math.round(iScreenScale*2) +"px";

	var oRankDiv = document.createElement("div");
	oRankDiv.style.display = "table";
	oRankDiv.style.marginTop = Math.round(iScreenScale*0.5) +"px";
	oRankDiv.style.marginBottom = Math.round(iScreenScale*0.5) +"px";
	oRankDiv.style.marginLeft = oRankDiv.style.marginRight = "auto";
	oRankDiv.style.borderSpacing = iScreenScale +"px";

	function addRankLine(i) {
		var oLabel = document.createElement("label");
		oLabel.style.display = "table-row";
		var oDiv1 = document.createElement("div");
		oDiv1.innerHTML = toLanguage("Rank #"+ (i+1), "Position #"+ (i+1));
		oDiv1.style.display = "table-cell";
		oDiv1.style.verticalAlign = "middle";
		oDiv1.style.textAlign = "right";
		oLabel.appendChild(oDiv1);
		var oDiv2 = document.createElement("div");
		oDiv2.style.display = "table-cell";
		oDiv2.style.verticalAlign = "middle";
		var oInput1 = document.createElement("input");
		oInput1.style.fontSize = Math.round(iScreenScale*1.5) +"px";
		oInput1.name = "pt[]";
		oInput1.type = "number";
		oInput1.style.width = (iScreenScale*8) +"px";
		oInput1.setAttribute("max", 9999);
		oInput1.setAttribute("min", 0);
		if (options.value[i] != null)
			oInput1.value = options.value[i];
		else
			oInput1.value = 0;
		oInput1.setAttribute("required", "required");
		oDiv2.appendChild(oInput1);
		oLabel.appendChild(oDiv2);
		oRankDiv.appendChild(oLabel);
	}
	for (var i=0;i<options.value.length;i++) {
		addRankLine(i);
	}
	oScroll.appendChild(oRankDiv);
	oForm.appendChild(oScroll);

	var oSubmit = document.createElement("input");
	oSubmit.type = "submit";
	oSubmit.style.fontSize = Math.round(2.5*iScreenScale)+"px";
	oSubmit.style.marginTop = iScreenScale+"px";
	oSubmit.value = toLanguage("Confirm", "Valider");
	oForm.appendChild(oSubmit);

	oScr2.appendChild(oForm);

	var oPInput = document.createElement("input");
	oPInput.type = "button";
	oPInput.value = toLanguage("Back", "Retour");
	oPInput.style.fontSize = (2*iScreenScale)+"px";
	oPInput.style.position = "absolute";
	oPInput.style.left = (2*iScreenScale)+"px";
	oPInput.style.top = (35*iScreenScale)+"px";
	oPInput.onclick = function() {
		oScr.removeChild(oScr2);
	}
	oScr2.appendChild(oPInput);

	oScr.appendChild(oScr2);

	oScroll.querySelector('[name="pt[]"]').select();
}
