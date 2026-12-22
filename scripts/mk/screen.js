var oMusicEmbed;


var fSpriteScale = 0;

// setup main container
var oContainers = [document.createElement("div")];
oContainers[0].className = "game-container";
oContainers[0].tabindex = 1;
var oPrevFrameStates;
formulaire = null;
updateCtnFullScreen($mkScreen.dataset.fs==1);

(function() {
	for (var i=0;i<2;i++) {
		var oInfos = document.getElementById("infos"+i);
		if (oInfos)
			$mkScreen.removeChild(oInfos);
	}
	var oInfos = document.createElement("table");
	oInfos.id = "infos0";
	oInfos.setAttribute("cellspacing", 1);
	oInfos.setAttribute("cellpadding", 0);
	oInfos.style.display = "none";
	$mkScreen.appendChild(oInfos);
})();


$mkScreen.appendChild(oContainers[0]);
if (pause && fInfos.player[1]) {
	oContainers[1] = oContainers[0].cloneNode(false);
	oContainers[1].style.left = (12+iWidth*iScreenScale)+"px";
	$mkScreen.appendChild(oContainers[1]);
}

// setup screen canvas for render mode 0.
var oScreens = new Array();

var iCamHeight = 24;
var iCamDist = 32;
var iViewHeight = -10;
var fFocal = 1 / Math.tan(Math.PI*Math.PI / 360);

function initWebGL(canvas) {
	const gl = canvas.getContext("webgl2");
	if (!gl) return null;

	const vsSource = `#version 300 es
	precision mediump float;
	in vec2 aPosition;
	in vec2 aUV;
	out vec2 vUV;
	void main() {
		vUV = vec2(${bSelectedMirror ? "1.0 - " : ""}aUV.x, 1.0 - aUV.y);
		gl_Position = vec4(aPosition, 0.0, 1.0);
	}
	`;
	const fsSource = `#version 300 es
	precision mediump float;

	uniform sampler2D uTexture;
	uniform vec2 uPosition;
	uniform vec3 uBgColor;
	uniform float uAngle;
	${gameSettings.maxmap ? "uniform float uMapFactor;" : ""}

	const float iHeight = ${iHeight}.0;
	const float iWidth = ${iWidth}.0;
	const float iCamHeight = ${iCamHeight}.0;
	const float iCamDist = ${iCamDist}.0;
	const float iViewHeight = ${iViewHeight}.0;
	const float PI = ${Math.PI};
	const float fFocal = 1.0 / tan(PI * PI / 360.0);
	const float viewCanvasWidth = 600.0;

	in vec2 vUV;
	out vec4 outColor;

	void main() {
		float iViewY = iHeight * (1.0 - vUV.y);
		float iTotalY = iViewY + iViewHeight;
		float iDeltaY = iCamHeight - iTotalY;

		if (iDeltaY <= 0.0) {
			outColor = vec4(uBgColor, 1.0);
			return;
		}

		float iPointZ = iTotalY * iCamDist / iDeltaY;
		float fScaleRatio = fFocal / (fFocal + iPointZ);

		if (fScaleRatio <= 0.0 || iWidth / fScaleRatio >= viewCanvasWidth) {
			outColor = vec4(uBgColor, 1.0);
			return;
		}

		float dx = iWidth * (vUV.x - 0.5) / fScaleRatio;
		float dy = -1.0 - iPointZ;

		float c = cos(uAngle);
		float s = sin(uAngle);
		vec2 mapPos = uPosition + vec2(c * dx - s * dy, s * dx + c * dy);

		ivec2 pixel = ivec2(floor(mapPos${gameSettings.maxmap ? " / uMapFactor" : ""}));

		bool outOfBounds = any(lessThan(pixel, ivec2(0))) ||
						   any(greaterThanEqual(pixel, textureSize(uTexture, 0)));

		if (outOfBounds) {
			outColor = vec4(uBgColor, 1.0);
		}
		else {
			outColor = texelFetch(uTexture, pixel, 0);
		}
	}
	`;

	function createShader(type, src) {
		const s = gl.createShader(type);
		gl.shaderSource(s, src);
		gl.compileShader(s);
		if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
			console.error(gl.getShaderInfoLog(s));
			gl.deleteShader(s);
			return null;
		}
		return s;
	}

	function createProgram(vs, fs) {
		const p = gl.createProgram();
		gl.attachShader(p, vs);
		gl.attachShader(p, fs);
		gl.linkProgram(p);
		if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
			console.error(gl.getProgramInfoLog(p));
			gl.deleteProgram(p);
			return null;
		}
		return p;
	}

	const vs = createShader(gl.VERTEX_SHADER, vsSource);
	const fs = createShader(gl.FRAGMENT_SHADER, fsSource);
	if (!vs || !fs) return null;

	const prog = createProgram(vs, fs);
	if (!prog) return null;
	gl.useProgram(prog);

	const verts = new Float32Array([
		-1,-1, 0,0,
		 1,-1, 1,0,
		-1, 1, 0,1,
		-1, 1, 0,1,
		 1,-1, 1,0,
		 1, 1, 1,1
	]);
	const buf = gl.createBuffer();
	gl.bindBuffer(gl.ARRAY_BUFFER, buf);
	gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);

	const aPosition = gl.getAttribLocation(prog, "aPosition");
	const aUV = gl.getAttribLocation(prog, "aUV");
	gl.enableVertexAttribArray(aPosition);
	gl.enableVertexAttribArray(aUV);
	gl.vertexAttribPointer(aPosition, 2, gl.FLOAT, false, 16, 0);
	gl.vertexAttribPointer(aUV, 2, gl.FLOAT, false, 16, 8);

	const tex = gl.createTexture();
	gl.bindTexture(gl.TEXTURE_2D, tex);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);

	return {
		canvas: canvas,
		gl: gl,
		prog: prog,
		buf: buf,
		positionLoc: gl.getUniformLocation(prog, 'uPosition'),
		angleLoc: gl.getUniformLocation(prog, "uAngle"),
		bgColorLoc: gl.getUniformLocation(prog, "uBgColor"),
		mapFactorLoc: gameSettings.maxmap ? gl.getUniformLocation(prog, "uMapFactor") : null
	};
}

function resetScreen() {
	fSpriteScale = iScreenScale / 4;

	releaseDetachedWebGLContexts();

	if (bLegacyEngine) {
		fLineScale = 1/iScreenScale;
		aStrips = [];
	}

	for (var i = 0; i < strPlayer.length; i++) {
		oContainers[i].style.width = iWidth * iScreenScale + "px";
		oContainers[i].style.height = iHeight * iScreenScale + "px";

		const canvas = document.createElement("canvas");

		canvas.style.position = "absolute";
		canvas.style.left = (-iScreenScale/2) + "px";
		canvas.style.top = iScreenScale + "px";
		canvas.style.width = (iWidth * iScreenScale + iScreenScale) + "px";
		canvas.style.height = (iHeight * iScreenScale) + "px";

		if (bLegacyEngine) {
			canvas.width = iWidth/fLineScale;
			canvas.height = iHeight/fLineScale;
		}
		else {
			canvas.width = iWidth * iScreenScale;
			canvas.height = iHeight * iScreenScale;
		}

		oScreens.push(canvas);
		oContainers[i].appendChild(canvas);

		if (!bLegacyEngine) {
			var glInfo = initWebGL(canvas);
			if (glInfo && glInfo.gl) {
				oScreens[i].glInfo = glInfo;
				handleWebGLContextLoss(canvas);
				webGLCanvases.push(canvas);
			}
			else {
				console.error("Failed to initialize WebGL, falling back to legacy engine");
				bLegacyEngine = true;
				fLineScale = 1/iScreenScale;
				aStrips = [];
			}
		}
	}

	var prevScreenBlur = 0;
	nbFrames = iFps;
	frameHandlers = new Array(nbFrames);
	var frameSettings = getFrameSettings(gameSettings);
	interpolateFn = frameSettings.frameint;
	prevScreenDelay = frameSettings.framerad + (bLegacyEngine ? 0 : 1);
	prevScreenBlur = frameSettings.frameblur;
	prevScreenOpacity = frameSettings.frameopacity;
	prevScreenFade = frameSettings.framefade;
	if (nbFrames <= 1) prevScreenDelay = 0;

	oPrevFrameStates = [];
	resetBgLayers();
	for (var i=0;i<oContainers.length;i++) {
		oPrevFrameStates[i] = [];
		for (var j=0;j<prevScreenDelay;j++) {
			var oContainer2 = oContainers[i].cloneNode(true);
			oContainer2.className = "";
			oContainer2.style.position = "absolute";
			oContainer2.style.left = "0px";
			oContainer2.style.top = "0px";
			oContainer2.style.width = "100%";
			oContainer2.style.height = "100%";
			oContainer2.style.opacity = 0;
			oContainer2.style.filter = "blur("+ prevScreenBlur +"px)";
			oPrevFrameStates[i][j] = {
				container: oContainer2,
				canvas: oContainer2.firstChild,
				ctx: oContainer2.firstChild.getContext("2d", { willReadFrequently: true }), 
				layer: [],
				opacity: 0
			}
		}
	}

	foreachLMap(function(lMap) {
		updateBgLayers({},lMap, function(strImages, fixedScale) {
			if (lMap === oMap)
				setupBgLayer(strImages, fixedScale, true);
			else
				loadBgLayer(strImages);
		});
	});

	for (var i=0;i<oPrevFrameStates.length;i++) {
		for (var j=0;j<prevScreenDelay;j++)
			oContainers[i].appendChild(oPrevFrameStates[i][j].container);
	}
	mapCanvas = document.createElement("canvas");

	if (bLegacyEngine)
		setupLegacyStrips();
}

function setupLegacyStrips() {
	var fLastZ = 0;
	for (var iViewY = 0; iViewY < iHeight; iViewY += fLineScale) {
		var iTotalY = iViewY + iViewHeight;
		var iDeltaY = iCamHeight - iTotalY;
		var iPointZ = (iTotalY/(iDeltaY / iCamDist));
		var fScaleRatio = fFocal / (fFocal + iPointZ);
		var iStripWidth = Math.floor(iWidth/fScaleRatio);
		if (fScaleRatio > 0 && iStripWidth < iViewCanvasWidth) {
			if (iViewY == 0)
				fLastZ = iPointZ - 1;
			aStrips.push({
				viewy : iViewY,
				mapz : iPointZ,
				scale : fScaleRatio,
				stripwidth : iStripWidth,
				mapzspan : iPointZ - fLastZ
			});
			fLastZ = iPointZ;
		}
	}
	oViewCanvas = document.createElement("canvas");
	oViewCanvas.width = iViewCanvasWidth;
	oViewCanvas.height = iViewCanvasHeight;
}

function releaseDetachedWebGLContexts() {
	for (var i=webGLCanvases.length-1;i>=0;i--) {
		var canvas = webGLCanvases[i];
		if (canvas.isConnected) continue;
		var loseContextExt = canvas.glInfo.gl.getExtension("WEBGL_lose_context");
		if (loseContextExt)
			loseContextExt.loseContext();
		webGLCanvases.splice(i, 1);
	}
}

function handleWebGLContextLoss(canvas) {
	var restoreTimeout;
	canvas.addEventListener("webglcontextlost", function(e) {
		if (!canvas.isConnected) return;
		e.preventDefault();
		webGLContextLossCount++;
		if (webGLContextLossCount === 1)
			logGameCrash("WebGL context lost");
		clearTimeout(restoreTimeout);
		if (webGLContextLossCount >= 3) {
			fallbackToLegacyEngine();
			return;
		}
		restoreTimeout = setTimeout(function() {
			if (canvas.isConnected)
				fallbackToLegacyEngine();
		}, 1000);
	});
	canvas.addEventListener("webglcontextrestored", function() {
		clearTimeout(restoreTimeout);
		if (bLegacyEngine || !canvas.isConnected) return;
		var glInfo = initWebGL(canvas);
		if (glInfo)
			canvas.glInfo = glInfo;
		else
			fallbackToLegacyEngine();
	});
}

function fallbackToLegacyEngine() {
	if (bLegacyEngine) return;
	logGameCrash("WebGL context not restored, falling back to legacy engine");
	if (!webGLContextUnrecoverable)
		recordWebGLFallback();
	webGLContextUnrecoverable = true;
	bLegacyEngine = true;
	fLineScale = 1/iScreenScale;
	aStrips = [];
	setupLegacyStrips();
	for (var i=0;i<oScreens.length;i++) {
		var glCanvas = oScreens[i];
		if (!glCanvas.glInfo) continue;
		var canvas = document.createElement("canvas");
		canvas.style.cssText = glCanvas.style.cssText;
		canvas.width = iWidth/fLineScale;
		canvas.height = iHeight/fLineScale;
		glCanvas.parentNode.replaceChild(canvas, glCanvas);
		oScreens[i] = canvas;
	}
}
function recordWebGLFallback() {
	var maxAge = 7*24*3600*1000;
	try {
		var now = Date.now();
		var fallbacks = JSON.parse(localStorage.getItem("settings.engine.fallbacks") || "[]");
		if (!(fallbacks instanceof Array))
			fallbacks = [];
		fallbacks = fallbacks.filter(function(t) {
			return (typeof t === "number") && (now-t < maxAge);
		});
		fallbacks.push(now);
		localStorage.setItem("settings.engine.fallbacks", JSON.stringify(fallbacks));
		if (fallbacks.length < 2) return;
		if (localStorage.getItem("settings.engine") === "canvas") return;
		if (localStorage.getItem("settings.engine.optout")) return;
		localStorage.setItem("settings.engine", "canvas");
		localStorage.setItem("settings.engine.auto", "1");
	}
	catch (e) {
		return;
	}
	logGameCrash("WebGL failed on 2 page loads in 7 days, switched the engine setting to canvas");
}

function getFrameSettings(currentSettings) {
	var frameint = currentSettings.frameint;
	if (!frameint) {
		switch (iFps) {
			case 1: // 15fps
				frameint = "ease_out_quart";
				break;

			case 2: // 30fps
				frameint = "ease_out_cubic";
				break;

			case 3: // 45fps
				frameint = "ease_out_quad";
				break;

			default: // 60fps and more
				frameint = "ease_out_linear";
				break;
		}
	}

	var defaultframerad = Math.floor(iFps/2);
	var framerad = (currentSettings.framerad >= 0) ? +currentSettings.framerad : defaultframerad;
	return {
		frameint: frameint,
		framerad: framerad,
		defaultframerad: defaultframerad,
		frameblur: currentSettings.frameblur || "1",
		frameopacity: (currentSettings.frameopacity >= 0) ? +currentSettings.frameopacity : 0.39/(framerad+1),
		framefade: (currentSettings.framefade >= 0) ? +currentSettings.framefade : 1
	}
}

