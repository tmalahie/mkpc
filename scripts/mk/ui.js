function addButton(lettre, options) {
	var oButton = options.btn || document.createElement("button");
	oButton.style.textAlign = "center";
	oButton.style.padding = "0px";
	oButton.dataset.key = options.key;
	if (options.src) {
		oButton.className = "btn-img";
		var oImg = document.createElement("img");
		oImg.src = "images/vkeyboard/"+ options.src +".png";
		oImg.alt = lettre;
		oImg.style.pointerEvents = "none";
		oButton.appendChild(oImg);
	}
	else
		oButton.innerHTML = lettre;
	if ("touchstart" in options)
		oButton.ontouchstart = options.touchstart;
	else
		oButton.ontouchstart = onButtonTouch;
	if ("touchend" in options)
		oButton.ontouchend = options.touchend;
	else
		oButton.ontouchend = onButtonPress;
	if (!options.parent)
		options.parent = document.getElementById("virtualkeyboard");
	options.parent.appendChild(oButton);
	return oButton;
}
function addButtonLegacy(lettre, key, x, y, w, h, fs) {
	var virtualButtonW = 60, virtualButtonH = 50;
	w = (w || 1)*virtualButtonW;
	h = (h || 1)*virtualButtonH;
	var oButton = document.createElement("button");
	oButton.style.position = "absolute";
	oButton.style.left = Math.round(x*virtualButtonW*1.2) + "px";
	oButton.style.top = Math.round(y*virtualButtonH*1.3) + "px";
	oButton.style.width = w + "px";
	oButton.style.height = h + "px";
	oButton.style.textAlign = "center";
	oButton.style.padding = "0px";
	if (fs)
		oButton.style.fontSize = fs+"px";
	oButton.innerHTML = lettre;
	oButton.dataset.key = key;
	oButton.ontouchstart = onButtonTouch;
	oButton.ontouchend = onButtonPress;
	document.getElementById("virtualkeyboard").appendChild(oButton);
	return oButton;
}

function showGamePopup(options) {
	var oForm = document.createElement("form");
	oForm.className = "game-popup";
	oForm.style.fontSize = (iScreenScale*4) +"px";
	oForm.onsubmit = function(e) {
		e.preventDefault();
		options.submit(e);
		closeGamePopup();
	}

	var oWrapper = document.createElement("div");
	if (options.title) {
		var oH1 = document.createElement("h1");
		oH1.innerHTML = options.title;
		oWrapper.appendChild(oH1);
	}
	var oContent = document.createElement("div");
	oContent.className = "game-popup-body";
	for (var i=0;i<options.elements.length;i++) {
		var oDiv = document.createElement("div");
		oDiv.innerHTML = options.elements[i];
		oContent.appendChild(oDiv);
	}
	oWrapper.appendChild(oContent);
	var oSubmitCtn = document.createElement("div");
	oSubmitCtn.className = "game-popup-submit";
	var oSubmit = document.createElement("input");
	oSubmit.type = "submit";
	oSubmit.style.fontSize = (iScreenScale*4) +"px";
	oSubmit.value = options.submitVal;
	oSubmitCtn.appendChild(oSubmit);
	oWrapper.appendChild(oSubmitCtn);

	oForm.appendChild(oWrapper);
	options.container.appendChild(oForm);

	function closeGamePopup() {
		options.container.removeChild(oForm);
		window.removeEventListener("keydown", exitOnEscape);
		if (options.close) options.close();
	}

	function exitOnEscape(e) {
		if (e.keyCode === 27)
			closeGamePopup();
	}
	window.addEventListener("keydown", exitOnEscape);
	oForm.onclick = function(e) {
		if (e.target === e.currentTarget)
			closeGamePopup();
	};

	return oForm;
}

function addFancyTitle(options) {
	var $elt = options.elt;
	var $fancyTitle;
	var fancyInterval;
	$elt.onmouseover = function() {
		if ($fancyTitle) return;
		$elt.style.opacity = 0.9;
		$fancyTitle = document.createElement("div");
		$fancyTitle.className = "ranking_activeplayertitle";
		$fancyTitle.innerHTML = options.title;
		$fancyTitle.style.position = "fixed";
		$fancyTitle.style.padding = Math.round(iScreenScale/2)+"px "+iScreenScale+"px";
		$fancyTitle.style.borderRadius = iScreenScale+"px";
		$fancyTitle.style.zIndex = 10;
		$fancyTitle.style.color = "white";
		$fancyTitle.style.fontSize = Math.round(iScreenScale*1.8) +"px";
		$fancyTitle.style.lineHeight = Math.round(iScreenScale*2) +"px";
		$fancyTitle.style.visibility = "hidden";
		$mkScreen.appendChild($fancyTitle);
		if (options.style) {
			var rect = $elt.getBoundingClientRect();
			Object.assign($fancyTitle.style, options.style(rect));
		}
		$fancyTitle.style.visibility = "visible";

		clearInterval(fancyInterval);
		fancyInterval = setInterval(function() {
			if (!$fancyTitle) return;
			if (document.body.contains($elt)) return;
			$mkScreen.removeChild($fancyTitle);
			clearInterval(fancyInterval);
			$fancyTitle = undefined;
		}, 1000);

		if (options.onShow)
			options.onShow($fancyTitle);
	};
	$elt.onmouseout = function() {
		if (!$fancyTitle) return;
		$elt.style.opacity = "";
		$mkScreen.removeChild($fancyTitle);
		clearInterval(fancyInterval);
		$fancyTitle = undefined;
	};
}
