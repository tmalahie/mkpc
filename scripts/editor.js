var offsetX = 0, offsetY = 0;
var $editor, $editorCtn, $toolbox;
var SVG = "http://www.w3.org/2000/svg";
var initFancyTitle;
var editorClipboard = {};
document.addEventListener("DOMContentLoaded", function() {
	var $radioSelectors = document.querySelectorAll(".radio-selector");
	for (var i=0;i<$radioSelectors.length;i++) {
		var $radioSelector = $radioSelectors[i];
		$radioSelector.getValue = function() {
			return this._value;
		};
		$radioSelector.setValue = function(value) {
			var $radioButtons = this.querySelectorAll(".radio-button");
			for (var j=0;j<$radioButtons.length;j++) {
				var $radioButton = $radioButtons[j];
				if ($radioButton.value == value)
					$radioButton.classList.add("radio-selected");
				else
					$radioButton.classList.remove("radio-selected");
			}
			this._value = value;
		};
		var $radioButtons = $radioSelector.querySelectorAll(".radio-button");
		for (var j=0;j<$radioButtons.length;j++)
			initRadioButton($radioButtons[j],$radioSelector);
	}
	var $fancyTitles = document.querySelectorAll(".fancy-title");
	var $titleElt;
	initFancyTitle = function($fancyTitle) {
		var aTitle = $fancyTitle.title;
		$fancyTitle.title = "";
		$fancyTitle.onmouseover = function() {
			if ($titleElt)
				document.body.removeChild($titleElt);
			$titleElt = document.createElement("div");
			$titleElt.className = "fancy-title-text";
			$titleElt.innerHTML = aTitle;
			document.body.appendChild($titleElt);
			var eltBounds = $fancyTitle.getBoundingClientRect();
			var titleBounds = $titleElt.getBoundingClientRect();
			if ($fancyTitle.classList.contains("fancy-title-center"))
				$titleElt.style.left = Math.round(eltBounds.left+(eltBounds.width-titleBounds.width)/2) +"px";
			else
				$titleElt.style.left = Math.round(eltBounds.left+eltBounds.width-titleBounds.width) +"px";
			$titleElt.style.top = Math.round(eltBounds.top-titleBounds.height-2) +"px";
		};
		$fancyTitle.onmouseout = function() {
			if ($titleElt) {
				document.body.removeChild($titleElt);
				$titleElt = undefined;
			}
		};
	}
	for (var i=0;i<$fancyTitles.length;i++)
		initFancyTitle($fancyTitles[i]);
	var $circuitCreated = document.getElementById("circuit-created");
	if ($circuitCreated) {
		$circuitCreated.close = function() {
			document.body.removeChild($circuitCreated);
		};
	}
	$editor = document.getElementById("editor");
	$editorCtn = document.getElementById("editor-ctn");
	$toolbox = document.getElementById("toolbox");
	offsetX = $editorCtn.offsetLeft;
	offsetY = $editorCtn.offsetTop;
	for (var key in editorTools)
		initEditorTool(key, selectedLapOverride, { isSet: true });
	restoreData(circuitData);
	if (!editorTools.holes.data.length && localStorage.getItem("editor.respawnType") === "manual")
		document.getElementById(editorTools.holes._respawn_selector_id).value = "manual";
	//document.getElementById('mode').value = "options";
	selectMode(document.getElementById('mode').value);
	//document.getElementById("decor-selector").setValue("truck");
	//decorChange();
});
function initEditorTool(key, lapKey, options) {
	var editorTool = editorTools[key];
	editorTool.data = [];
	editorTool.state = {};
	if (editorTool.init)
		editorTool.init(editorTool);
	lapOverrides[lapKey].modesData[key] = {
		data: editorTool.data,
		isSet: options.isSet
	};
}
function initRadioButton($radioButton,$radioSelector) {
	$radioButton.selector = $radioSelector;
	$radioButton.onclick = function() {
		var $selectedButton = this.selector.querySelector(".radio-selected");
		if ($selectedButton == this) return;
		if ($selectedButton) $selectedButton.classList.remove("radio-selected");
		this.classList.add("radio-selected");
		var changeCallback = this.selector.getAttribute("data-change");
		this.selector._value = this.value;
		if (changeCallback && window[changeCallback])
			window[changeCallback]({target:this,value:this.value});
	};
	if ($radioButton.classList.contains("radio-selected"))
		$radioSelector._value = $radioButton.value;
}
var zoomLevel = 1;
var zoomLevels = [0.25,0.3,0.4,0.5,0.6,0.75,0.9,1,1.1,1.25,1.5,2,3,4,6,8,10,15];
function zoomMore(focusOnMouse) {
	var zoomId = zoomLevels.indexOf(zoomLevel);
	if (zoomId < zoomLevels.length-1)
		updateZoom(zoomLevels[zoomId+1],focusOnMouse);
}
function zoomLess(focusOnMouse) {
	var zoomId = zoomLevels.indexOf(zoomLevel);
	if (zoomId > 0)
		updateZoom(zoomLevels[zoomId-1],focusOnMouse);
}
var changes = false;
var historyData = [], historyUndo = [];
var MAX_HISTORY_SIZE = 10;
function undo() {
	var editorTool = editorTools[currentMode];
	if (editorTool.onundo)
		editorTool.onundo();
	else {
		$toolbox.classList.remove("hiddenbox");
		var lastData = historyData.pop();
		if (lastData) {
			var nextHistory = historyData;
			var nextUndo = historyUndo;
			nextUndo.push(editorTools[currentMode].data);
			if (nextUndo.length > MAX_HISTORY_SIZE)
				nextUndo.shift();
			editorTools[currentMode].data = lastData;
			selectMode(currentMode);
			if (nextHistory.length)
				historyData = nextHistory;
			historyUndo = nextUndo;
		}
		changes = true;
	}
}
function redo() {
	var editorTool = editorTools[currentMode];
	if (editorTool.onredo)
		editorTool.onredo();
	else {
		var lastData = historyUndo.pop();
		if (lastData) {
			var nextHistory = historyData;
			var nextUndo = historyUndo;
			nextHistory.push(editorTools[currentMode].data);
			if (nextHistory.length > MAX_HISTORY_SIZE)
				nextHistory.shift();
			editorTools[currentMode].data = lastData;
			selectMode(currentMode);
			if (nextUndo.length)
				historyUndo = nextUndo;
			historyData = nextHistory;
		}
	}
}
if (typeof Array.isArray === 'undefined') {
	Array.isArray = function(obj) {
		return Object.prototype.toString.call(obj) === '[object Array]';
	}
};
function deepCopy(obj) {
	if (Array.isArray(obj)) {
		var clone = [];
		for (var i=0;i<obj.length;i++)
			clone.push(deepCopy(obj[i]));
		return clone;
	}
	else if (("object" === typeof(obj)) && (obj != null)) {
		var clone = {};
		for (var i in obj)
			clone[i] = deepCopy(obj[i]);
		return clone;
	}
	else
		return obj;
}
function storeHistoryData(data) {
	changes = true;
	historyData.push(deepCopy(data));
	if (historyData.length > MAX_HISTORY_SIZE)
		historyData.shift();
	historyUndo.length = 0;
}

function handleMoveOnPaste(fakeRectangle, options) {
	if (options.autoMoveFrom) {
		fakeRectangle.onclick({
			stopPropagation: function() {},
			pageX : options.autoMoveFrom.pageX,
			pageY : options.autoMoveFrom.pageY
		});
	}
}
function copyShape(data) {
	editorClipboard.mode = currentMode;
	editorClipboard.content = deepCopy(data);
	delete editorClipboard.content.id;
	delete editorClipboard.content.baseId;
}
function pasteShape(e,selfData,point) {
	var clipboardContent = editorClipboard.content;
	if (clipboardContent.type === "box") {
		clipboardContent.x = point.x;
		clipboardContent.y = point.y;
	}
	else
		shapeTypes[clipboardContent.type].centerOn(clipboardContent,point);
	clipboardContent.pastedFrom = e;
	storeHistoryData(editorTools[currentMode].data);
	selfData.push(clipboardContent);
	selectMode(currentMode);
	editorClipboard.content = deepCopy(clipboardContent);
}
var editorPasteHandler;
function handlePaste(shape,data,extra,options) {
	if (extra && extra.pastedFrom) {
		var newOptions = Object.assign({ autoMoveFrom: extra.pastedFrom }, options);
		clearTimeout(editorPasteHandler);
		editorPasteHandler = setTimeout(function() {
			if (data.type === "box")
				moveBox(shape,data,data, newOptions);
			else
				moveShape(data.type, shape,data, newOptions);
		});
	}
}
function showPasteCtxMenu(options) {
	options = options || {};
	return function(self,e,point) {
		var selfData = options.selfData ? options.selfData(self) : self.data;
		var disabled = isPasteOptionDisabled(self,options);
		showContextMenu(e,[{
			text: (language ? "Paste":"Coller"),
			click: function(e) {
				pasteShape(e,selfData,point);
			},
			disabled: disabled
		}]);
	}
}
function isPasteOptionDisabled(self,options) {
	if (editorClipboard.mode !== currentMode)
		return true;
	if ($toolbox.classList.contains("hiddenbox"))
		return true;
	if (options.disabled && options.disabled(self))
		return true;
	return false;
}
function getExtraForResume(iData) {
	var extra = {pastedFrom: iData.pastedFrom};
	delete iData.pastedFrom;
	return extra;
}

function resizeRectangle(rectangle,data,options) {
	options = options||{};
	var mask = createMask();
	mask.classList.add("mask-dark");
	var screenCoords = getScreenCoords(data);
	var bubbleR = 10;
	var centerX = screenCoords.x + screenCoords.w/2;
	var centerY = screenCoords.y + screenCoords.h/2;
	var bubbles = new Array();
	var l = (data.h!=15);
	for (var x=-1;x<=1;x++) {
		for (var y=-1;y<=1;y++) {
			if (options.cp ? (l?y:x) : (x||y)) {
				(function(x,y) {
					var bubble = createBubble(
						centerX + x*screenCoords.w/2 + (1+x)*(zoomLevel-1)/2,
						centerY + y*screenCoords.h/2 + (1+y)*(zoomLevel-1)/2,
						bubbleR
					);
					bubble.onclick = function(e) {
						e.stopPropagation();
						for (var i=0;i<bubbles.length;i++)
							bubbles[i].style.display = "none";
						var aX = e.pageX, aY = e.pageY;
						var nData = deepCopy(data);
						mask.classList.remove("mask-dark");
						function resizeRect(e) {
							var nX = e.pageX, nY = e.pageY;
							var diffX = Math.round((nX-aX)/zoomLevel);
							var diffY = Math.round((nY-aY)/zoomLevel);
							if (x == -1) {
								nData.x = data.x + diffX;
								nData.w = data.w - diffX;
							}
							else if (x == 1) {
								nData.x = data.x;
								nData.w = data.w + diffX;
							}
							if (y == -1) {
								nData.y = data.y + diffY;
								nData.h = data.h  - diffY;
							}
							else if (y == 1) {
								nData.y = data.y;
								nData.h = data.h + diffY;
							}
							if (options.cp && x && y) {
								var point1 = {x:nData.x,y:nData.y}, point2 = {x:nData.x+nData.w,y:nData.y+nData.h};
								if (x == -1) {
									var pX = point1.x;
									point1.x = point2.x;
									point2.x = pX;
								}
								if (y == -1) {
									var pY = point1.y;
									point1.y = point2.y;
									point2.y = pY;
								}
								nData = getRectDataCp(point1,point2);
								if (data.theta)
									nData.theta = data.theta;
							}
							absolutizeData(nData, options);
							previewShape("rectangle", rectangle,nData, options);
							if (options.cp)
								rectangle.reposition(nData);
						}
						function stopResizeRect(e) {
							e.stopPropagation();
							$toolbox.classList.remove("hiddenbox");
							resizeRect(e);
							storeHistoryData(editorTools[currentMode].data);
							var apply;
							if (options.on_end_move)
								options.on_end_move();
							if (options.on_apply)
								apply = options.on_apply(nData);
							if (options.on_exit)
								options.on_exit(nData);
							if (false !== apply)
								applyObject(data,nData);
							mask.removeEventListener("mousemove", resizeRect);
							mask.removeEventListener("mouseup", stopResizeRect);
							mask.defaultClose();
						}
						mask.addEventListener("mousemove", resizeRect);
						mask.addEventListener("mouseup", stopResizeRect);
						mask.close = function(){};
						$toolbox.classList.add("hiddenbox");
						if (options.on_start_move)
							options.on_start_move();
					};
					mask.appendChild(bubble);
					bubbles.push(bubble);
				})(x,y);
			}
		}
	}
	if (options.on_exit) {
		mask.close = function(){
			options.on_exit(data);
			mask.defaultClose();
		};
	}
}
function createBubble(bubbleX,bubbleY, bubbleR) {
	var bubble = document.createElement("div");
	bubble.style.left = Math.round(bubbleX - bubbleR/2) +"px";
	bubble.style.top = Math.round(bubbleY - bubbleR/2) +"px";
	bubble.style.width = (bubbleR-2) +"px";
	bubble.style.height = (bubbleR-2) +"px";
	bubble.className = "bubble";
	bubble.style.borderRadius = bubbleR +"px";
	bubble.style.cursor = "pointer";
	bubble.className = "bubble hover-toggle";
	return bubble;
}
function moveRectangle(rectangle,data,options) {
	moveShape("rectangle", rectangle,data,options);
}
function movePolygon(polygon,data,options) {
	moveShape("polygon", polygon,data,options);
}
function moveCircle(circle,data,options) {
	moveShape("circle", circle,data,options);
}
// Shows a shape as it would be if the current gesture ended now. By default its element is
// updated. The tools that are drawn from their state define on_drag instead, and need no element.
function previewShape(type, elt,nData, options) {
	if (options.on_drag)
		options.on_drag(nData);
	else
		drawShape(type, elt,nData);
}
function moveShape(type, elt,data,options) {
	options = options||{};
	var shapeType = shapeTypes[type];
	var mask = createMask();
	mask.classList.add("mask-dark");
	var screenCoords = getScreenCoords(shapeType.boundingBox(data));
	var border = (type === "rectangle") ? zoomLevel : 0;
	var fakeRectangle = document.createElement("div");
	fakeRectangle.style.left = screenCoords.x +"px";
	fakeRectangle.style.top = screenCoords.y +"px";
	fakeRectangle.style.width = (screenCoords.w+border) +"px";
	fakeRectangle.style.height = (screenCoords.h+border) +"px";
	if (options.cp && data.theta) {
		fakeRectangle.style.transform = "rotate("+data.theta+"rad)";
		fakeRectangle.style.transformOrigin = "center center";
	}
	fakeRectangle.style.cursor = "move";
	fakeRectangle.onclick = function(e) {
		e.stopPropagation();
		var aX = e.pageX, aY = e.pageY;
		var moved, nData;
		mask.classList.remove("mask-dark");
		// Until the shape is dropped data is left as it was
		function drag(e) {
			var diffX = Math.round((e.pageX-aX)/zoomLevel);
			var diffY = Math.round((e.pageY-aY)/zoomLevel);
			moved = shapeType.translate(data,diffX,diffY,imgSize,options);
			nData = Object.assign({}, data, moved);
			previewShape(type, elt,nData, options);
			if (options.cp)
				elt.reposition(nData);
		}
		function drop(e) {
			e.stopPropagation();
			$toolbox.classList.remove("hiddenbox");
			drag(e);
			// The paste is already in the history. Circles add a step anyway, as they always did
			if (!options.autoMoveFrom || type === "circle")
				storeHistoryData(editorTools[currentMode].data);
			if (options.on_end_move)
				options.on_end_move();
			var apply;
			if (options.on_apply)
				apply = options.on_apply(nData);
			if (false !== apply)
				Object.assign(data, moved);
			mask.removeEventListener("mousemove", drag);
			mask.removeEventListener("mouseup", drop);
			mask.defaultClose();
		}
		mask.addEventListener("mousemove", drag);
		mask.addEventListener("mouseup", drop);
		mask.close = function(){};
		$toolbox.classList.add("hiddenbox");
		if (options.on_start_move)
			options.on_start_move();
	};
	mask.appendChild(fakeRectangle);
	handleMoveOnPaste(fakeRectangle, options);
}
function editCircle(circle,data,options) {
	options = options||{};
	var mask = createMask();
	mask.classList.add("mask-dark");
	var nData = deepCopy(data);
	mask.classList.remove("mask-dark");
	function moveCirc(e) {
		var center = getEditorCoords({x:e.pageX,y:e.pageY});
		var diffX = center.x-data.x;
		var diffY = center.y-data.y;
		nData.r = Math.round(Math.hypot(diffX,diffY));
		circle.setAttribute("r", nData.r);
	}
	function stopMoveCirc(e) {
		e.stopPropagation();
		$toolbox.classList.remove("hiddenbox");
		moveCirc(e);
		storeHistoryData(editorTools[currentMode].data);
		var apply;
		if (options.on_apply)
			apply = options.on_apply(nData);
		if (false !== apply)
			applyObject(data,nData);
		mask.removeEventListener("mousemove", moveCirc);
		mask.removeEventListener("mouseup", stopMoveCirc);
		mask.defaultClose();
	}
	mask.addEventListener("mousemove", moveCirc);
	mask.addEventListener("mouseup", stopMoveCirc);
	mask.close = function(){};
	$toolbox.classList.add("hiddenbox");
}
function moveBox(box,data,size,options) {
	options = options||{};
	var mask = createMask();
	mask.classList.add("mask-dark");
	var rectData = {x:data.x-size.w/2,y:data.y-size.h/2,w:size.w,h:size.h};
	var screenCoords = getScreenCoords(rectData);
	var fakeRectangle = document.createElement("div");
	fakeRectangle.style.left = screenCoords.x +"px";
	fakeRectangle.style.top = screenCoords.y +"px";
	fakeRectangle.style.width = screenCoords.w +"px";
	fakeRectangle.style.height = screenCoords.h +"px";
	fakeRectangle.style.cursor = "move";
	fakeRectangle.onclick = function(e) {
		e.stopPropagation();
		var aX = e.pageX, aY = e.pageY;
		var nData = deepCopy(data);
		mask.classList.remove("mask-dark");
		function moveRect(e) {
			var nX = e.pageX, nY = e.pageY;
			var diffX = Math.round((nX-aX)/zoomLevel);
			var diffY = Math.round((nY-aY)/zoomLevel);
			nData.x = data.x + diffX;
			nData.y = data.y + diffY;
			capBox(nData);
			setBoxPos(box,nData,size);
		}
		function stopMoveRect(e) {
			e.stopPropagation();
			$toolbox.classList.remove("hiddenbox");
			moveRect(e);
			storeHistoryData(editorTools[currentMode].data);
			if (options.on_end_move)
				options.on_end_move();
			var apply;
			if (options.on_apply)
				apply = options.on_apply(nData);
			if (false !== apply)
				applyObject(data,nData);
			mask.removeEventListener("mousemove", moveRect);
			mask.removeEventListener("mouseup", stopMoveRect);
			mask.defaultClose();
		}
		mask.addEventListener("mousemove", moveRect);
		mask.addEventListener("mouseup", stopMoveRect);
		mask.close = function(){};
		$toolbox.classList.add("hiddenbox");
		if (options.on_start_move)
			options.on_start_move();
	};
	mask.appendChild(fakeRectangle);
	handleMoveOnPaste(fakeRectangle, options);
}
function moveLink(link,point1,point2) {
	moveLine(link.line,point1,point2);
	if (link.arrow) {
		var middlePt = {
			x: (+link.line.getAttribute("x1") + +link.line.getAttribute("x2"))/2,
			y: (+link.line.getAttribute("y1") + +link.line.getAttribute("y2"))/2
		}
		link.arrow.move(middlePt);
	}
}
function moveNode(node,data,lines) {
	var mask = createMask();
	mask.classList.add("mask-dark");
	function movePoint(e) {
		var nX = e.pageX, nY = e.pageY;
		var nPoint = getEditorCoordsRounded({x:nX,y:nY});
		setPointPos(node.center,nPoint);
		setCirclePos(node.circle,nPoint);
		if (lines) {
			for (var i=0;i<lines[0].length;i++)
				moveLink(lines[0][i],nPoint,null);
			for (var i=0;i<lines[1].length;i++)
				moveLink(lines[1][i],null,nPoint);
		}
	}
	function stopMovePoint(e) {
		e.stopPropagation();
		$toolbox.classList.remove("hiddenbox");
		movePoint(e);
		var nX = e.pageX, nY = e.pageY;
		var nPoint = getEditorCoordsRounded({x:nX,y:nY});
		var editorTool = editorTools[currentMode];
		storeHistoryData(editorTool.data);
		applyObject(data,nPoint);
		mask.removeEventListener("mousemove", movePoint);
		mask.removeEventListener("mouseup", stopMovePoint);
		mask.defaultClose();
	}
	mask.addEventListener("mousemove", movePoint);
	mask.addEventListener("mouseup", stopMovePoint);
	$toolbox.classList.add("hiddenbox");
}
function editPolygon(polygon,data,options) {
	options = options||{};
	function drawPoints(nPoints) {
		previewShape("polygon", polygon,{type:"polygon",points:nPoints}, options);
	}
	var mask = createMask();
	mask.classList.add("mask-dark");
	var fakeSvg = document.createElementNS(SVG, "svg");
	fakeSvg.setAttribute("class", "editor");
	for (var i=0;i<data.points.length;i++) {
		(function(i) {
			var fakeLine = document.createElementNS(SVG, "line");
			fakeLine.classList.add("bordered");
			fakeLine.classList.add("hover-toggle");
			fakeLine.style.strokeOpacity = 1;
			fakeLine.style.cursor = "pointer";
			fakeLine.setAttribute("stroke-width", 6);
			var fakePoint1 = getScreenCoords(data.points[i]), fakePoint2 = getScreenCoords(data.points[(i+1)%data.points.length]);
			fakeLine.setAttribute("x1", fakePoint1.x);
			fakeLine.setAttribute("y1", fakePoint1.y);
			fakeLine.setAttribute("x2", fakePoint2.x);
			fakeLine.setAttribute("y2", fakePoint2.y);
			fakeLine.onclick = function(e) {
				fakeSvg.style.display = "none";
				var editorTool = editorTools[currentMode];
				editorTool.state.point.classList.add("dark");
				mask.classList.remove("mask-dark");
				var aX = e.pageX, aY = e.pageY;
				var aPoint = getEditorCoordsRounded({x:aX,y:aY});
				var nPoints = deepCopy(data.points);
				nPoints.splice(i+1,0, aPoint);
				drawPoints(nPoints);
				setNodePos(editorTool.state.point,aPoint);
				function movePoint(e) {
					var nX = e.pageX, nY = e.pageY;
					var nPoint = getEditorCoordsRounded({x:nX,y:nY});
					applyObject(aPoint,nPoint);
					drawPoints(nPoints);
					setNodePos(editorTool.state.point,nPoint);
				}
				function stopMovePoint(e) {
					e.stopPropagation();
					$toolbox.classList.remove("hiddenbox");
					movePoint(e);
					storeHistoryData(editorTool.data);
					var apply;
					if (options.on_apply)
						apply = options.on_apply(Object.assign({}, data, { points: nPoints }));
					if (false !== apply)
						data.points = nPoints;
					mask.removeEventListener("mousemove", movePoint);
					mask.removeEventListener("mouseup", stopMovePoint);
					mask.defaultClose();
					editorTool.state.point.classList.remove("dark");
				}
				mask.addEventListener("mousemove", movePoint);
				mask.addEventListener("mouseup", stopMovePoint);
				mask.close = function(){};
				$toolbox.classList.add("hiddenbox");
			};
			fakeSvg.appendChild(fakeLine);
		})(i);
	}
	for (var i=0;i<data.points.length;i++) {
		(function(i) {
			var fakeCenter = getScreenCoords({x:data.points[i].x,y:data.points[i].y,r:5,l:1});
			var fakePoint = createCircle(fakeCenter,false);
			fakePoint.classList.add("hover-toggle");
			fakePoint.style.cursor = "pointer";
			fakePoint.onclick = function(e) {
				fakeSvg.style.display = "none";
				var editorTool = editorTools[currentMode];
				editorTool.state.point.classList.add("dark");
				mask.classList.remove("mask-dark");
				var aX = e.pageX, aY = e.pageY;
				var aPoint = getEditorCoordsRounded({x:aX,y:aY});
				var nPoints = deepCopy(data.points);
				nPoints[i] = aPoint;
				drawPoints(nPoints);
				setNodePos(editorTool.state.point,aPoint);
				function movePoint(e) {
					var nX = e.pageX, nY = e.pageY;
					var nPoint = getEditorCoordsRounded({x:nX,y:nY});
					applyObject(aPoint,nPoint);
					drawPoints(nPoints);
					setNodePos(editorTool.state.point,nPoint);
				}
				function stopMovePoint(e) {
					e.stopPropagation();
					$toolbox.classList.remove("hiddenbox");
					movePoint(e);
					storeHistoryData(editorTool.data);
					var apply;
					if (options.on_apply)
						apply = options.on_apply(Object.assign({}, data, { points: nPoints }));
					if (false !== apply)
						data.points = nPoints;
					mask.removeEventListener("mousemove", movePoint);
					mask.removeEventListener("mouseup", stopMovePoint);
					mask.defaultClose();
					editorTool.state.point.classList.remove("dark");
				}
				mask.addEventListener("mousemove", movePoint);
				mask.addEventListener("mouseup", stopMovePoint);
				mask.close = function(){};
				$toolbox.classList.add("hiddenbox");
			};
			fakePoint.oncontextmenu = function(e) {
				e.stopPropagation();
				showContextMenu(e,[{
					text: (language ? "Move":"Déplacer"),
					click: function() {
						fakePoint.onclick(e);
					}
				}, {
					text: (language ? "Delete":"Supprimer"),
					click: function() {
						var editorTool = editorTools[currentMode];
						storeHistoryData(editorTool.data);
						var nPoints = deepCopy(data.points);
						nPoints.splice(i,1);
						var apply;
						drawPoints(nPoints);
						if (options.on_apply)
							apply = options.on_apply(Object.assign({}, data, { points: nPoints }));
						if (false !== apply)
							data.points = nPoints;
						mask.defaultClose();
					},
					disabled: (data.points.length <= 3)
				}]);
				return false;
			};
			fakeSvg.appendChild(fakePoint);
		})(i);
	}
	mask.appendChild(fakeSvg);
}
function moveArrow(arrow,origin,dir,options) {
	options = options||{};
	var mask = createMask();
	var point2 = {x:origin.x+dir.x,y:origin.y+dir.y};
	function moveArr(e) {
		point2 = getEditorCoordsRounded(getPointerPos(e));
		if (options.fixed_length)
			changeArrowDir(arrow,origin,{x:point2.x-origin.x,y:point2.y-origin.y},options.fixed_length,options.from_center);
		else
			arrow.move(null,point2);
	}
	function stopMoveArr(e) {
		e.stopPropagation();
		$toolbox.classList.remove("hiddenbox");
		moveArr(e);
		storeHistoryData(editorTools[currentMode].data);
		var nDir = {x:point2.x-origin.x,y:point2.y-origin.y};
		var apply;
		if (options.on_apply)
			apply = options.on_apply(nDir);
		if (false !== apply)
			applyObject(dir,nDir);
		mask.removeEventListener("mousemove", moveArr);
		mask.removeEventListener("mouseup", stopMoveArr);
		mask.defaultClose();
	}
	mask.addEventListener("mousemove", moveArr);
	mask.addEventListener("mouseup", stopMoveArr);
	mask.close = function(){};
	$toolbox.classList.add("hiddenbox");
}
function moveCircularArrow(arrow,center,dir,options) {
	options = options||{};
	var mask = createMask();
	var nAngle = dir.dtheta;
	function moveArr(e) {
		var point = getEditorCoordsRounded(getPointerPos(e));
		var newAngle = Math.atan2(point.y-center.y,point.x-center.x);
		nAngle = newAngle-center.theta0;
		nAngle -= 2*Math.PI*Math.round(nAngle/(2*Math.PI));
		arrow.move(null,null,nAngle);
	}
	function stopMoveArr(e) {
		e.stopPropagation();
		$toolbox.classList.remove("hiddenbox");
		moveArr(e);
		storeHistoryData(editorTools[currentMode].data);
		var apply;
		if (options.on_apply)
			apply = options.on_apply(nAngle);
		if (false !== apply)
			dir.dtheta = nAngle;
		mask.removeEventListener("mousemove", moveArr);
		mask.removeEventListener("mouseup", stopMoveArr);
		mask.defaultClose();
	}
	mask.addEventListener("mousemove", moveArr);
	mask.addEventListener("mouseup", stopMoveArr);
	mask.close = function(){};
	$toolbox.classList.add("hiddenbox");
}
function moveArrowNode(arrow,data, options) {
	options = options||{};
	var mask = createMask();
	var nData = data;
	function moveArr(e) {
		nData = getEditorCoordsRounded(getPointerPos(e));
		arrow.move(nData);
	}
	function stopMoveArr(e) {
		e.stopPropagation();
		$toolbox.classList.remove("hiddenbox");
		moveArr(e);
		storeHistoryData(editorTools[currentMode].data);
		applyObject(data,nData);
		if (options.on_apply)
			options.on_apply(nData);
		mask.removeEventListener("mousemove", moveArr);
		mask.removeEventListener("mouseup", stopMoveArr);
		mask.defaultClose();
	}
	mask.addEventListener("mousemove", moveArr);
	mask.addEventListener("mouseup", stopMoveArr);
	mask.close = function(){};
	$toolbox.classList.add("hiddenbox");
}
function rotateArrowNode(arrow,data,origin, options) {
	options = options||{};
	var mask = createMask();
	var angle = data.orientation;
	var hint = rotateHintBuilder();
	function moveArr(e) {
		var point = getEditorCoordsExact(getPointerPos(e));
		angle = Math.atan2(point.x-origin.x, point.y-origin.y) * 2 / Math.PI;
		if (!angle) angle = 0;
		if (e.shiftKey)
			angle = Math.round(angle);
		arrow.rotate(angle);
		hint.handleRotate(e);
	}
	function stopMoveArr(e) {
		e.stopPropagation();
		$toolbox.classList.remove("hiddenbox");
		moveArr(e);
		storeHistoryData(editorTools[currentMode].data);
		if (options.on_apply)
			options.on_apply(angle);
		data.orientation = angle;
		mask.removeEventListener("mousemove", moveArr);
		mask.removeEventListener("mouseup", stopMoveArr);
		mask.defaultClose();
		hint.remove();
	}
	mask.addEventListener("mousemove", moveArr);
	mask.addEventListener("mouseup", stopMoveArr);
	mask.close = function(){};
	$toolbox.classList.add("hiddenbox");
}
function updateBoxSize(box,boxSize) {
	box.setAttribute("x", +box.getAttribute("x")+Math.round((box.getAttribute("width")-boxSize.w)/2));
	box.setAttribute("y", +box.getAttribute("y")+Math.round((box.getAttribute("height")-boxSize.h)/2));
	box.setAttribute("width", boxSize.w);
	box.setAttribute("height", boxSize.h);
}
function updateZoom(nLevel, focusOnMouse) {
	var lastZoom = zoomLevel;
	var relPos;
	if (focusOnMouse) {
		var windowPos = getEditorCoordsExact(getWindowPos());
		relPos = {x:mouseCoords.x-windowPos.x,y:mouseCoords.y-windowPos.y};
	}
	zoomLevel = nLevel;
	$editorCtn.style.transform = $editorCtn.style.WebkitTransform = $editorCtn.style.MozTransform = "scale("+ zoomLevel +")";
	$editor.style.setProperty("--zoom", zoomLevel);
	var $zoomEventElts = document.getElementsByClassName("zoom-event");
	for (var i=0;i<$zoomEventElts.length;i++)
		$zoomEventElts[i].onzoom();
	document.getElementById("editor-wrapper").style.width = Math.round(zoomLevel*imgSize.w) +"px";
	document.getElementById("editor-wrapper").style.height = Math.round(zoomLevel*imgSize.h) +"px";
	document.getElementById("zoom-value").innerHTML = Math.round(zoomLevel*100);
	if (focusOnMouse) {
		var screenPos = getScreenCoordsExact(mouseCoords);
		var nPos = {x:screenPos.x-relPos.x*lastZoom,y:screenPos.y-relPos.y*lastZoom};
		window.scrollTo(Math.round(nPos.x),Math.round(nPos.y));
	}
}
function helpChange(e) {
	var $shownText = document.querySelector(".help-text-shown");
	if ($shownText)
		$shownText.classList.remove("help-text-shown");
	document.getElementById("help-text-"+e.value).classList.add("help-text-shown");
	document.getElementById("help-img").src = "images/editor/help-"+(isBattle ? "course":"draw")+"/help-"+e.value+".png";
}
function shapeChange(e) {
	var editorTool = editorTools[currentMode];
	editorTool.state.shape = e.value;
	replaceNodeType(editorTool);
}
function boostTypeChange(e) {
	shapeChange(e);
	boostTypeChanged(e.value);
}
function replaceNodeType(editorTool) {
	if (editorTool.state.point) {
		var lastPoint = editorTool.state.point;
		delete editorTool.state.point;
		switch (editorTool.state.shape) {
		case "polygon":
			editorTool.state.point = createCircle({x:-1,y:-1,r:0.5});
			break;
		case "box":
			editorTool.state.point = createBox(editorTool.state.boxSize);
			break;
		default:
			editorTool.state.point = createRectangle({x:-1,y:-1});
			break;
		}
		if (editorTool.state.point) {
			editorTool.state.point.classList.add("noclick");
			$editor.insertBefore(editorTool.state.point,lastPoint);
			$editor.removeChild(lastPoint);
		}
	}
}
function decorChange(e) {
	selectMode(currentMode);
}
function trajectChange(value,key) {
	if (value != -1)
		selectMode(currentMode);
	else
		showTrajectOptions(key);
}
function currentTrajectChange(value) {
	editorTools[currentMode].state.currentTraject = +value;
	document.getElementById("decor-bus-traject").selectedIndex = +value;
}
function manageBusTrajects() {
	document.getElementById("decor-option-truck").classList.remove("decor-option-bus-decors");
	document.getElementById("decor-option-truck").classList.add("decor-option-bus-trajects");
	selectMode(currentMode);
}
function manageBusDecor() {
	document.getElementById("decor-option-truck").classList.remove("decor-option-bus-trajects");
	document.getElementById("decor-option-truck").classList.add("decor-option-bus-decors");
	selectMode(currentMode);
}
function manageItemsTrajects() {
	document.getElementById("items-option").classList.remove("items-option-decors");
	document.getElementById("items-option").classList.add("items-option-trajects");
	selectMode(currentMode);
}
function manageItemsDecor() {
	document.getElementById("items-option").classList.remove("items-option-trajects");
	document.getElementById("items-option").classList.add("items-option-decors");
	selectMode(currentMode);
}
function currentItemsTrajectChange(value) {
	editorTools.items.state.currentTraject = +value;
}
function offroadChange(value) {
	if (value == -1)
		showOffroadTransfer();
	else if (value == -2)
		showCustomOffroadProfile();
	else
		selectMode(currentMode);
}
var resetRespawnDismissed;
function respawnTypeChange(value) {
	var editorTool = editorTools.holes;
	editorTool.state.respawnType = value;
	var data = editorTool.data;
	if (!circuitData || !data.length)
		localStorage.setItem("editor.respawnType", value);
	if (value === 'cp') {
		if (resetRespawnDismissed) return;
		resetRespawnDismissed = false;
		for (var i=0;i<data.length;i++) {
			if (data[i].respawn) {
				document.getElementById("checkpoint-respawn-reset").style.display = "block";
				return;
			}
		}
	}
	else {
		if (resetRespawnDismissed === undefined)
			resetRespawnDismissed = true;
		document.getElementById("checkpoint-respawn-reset").style.display = "";
	}
}
function resetAllRewpawns() {
	if (!confirm(language ? "Reset all respawn points?" : "Réinitialiser tous les points de respawn ?"))
		return;
	var editorTool = editorTools.holes;
	var data = editorTool.data;
	storeHistoryData(data);
	var cHistoryData = historyData.slice(0);
	for (var i=0;i<data.length;i++)
		data[i].respawn = null;
	selectMode(currentMode);
	historyData = cHistoryData;
	resetRespawnDismissed = true;
}
function dismissResetRespawn() {
	resetRespawnDismissed = true;
	document.getElementById("checkpoint-respawn-reset").style.display = "";
}
function themeChange(e) {
	if (e.value == "dark")
		document.body.classList.add("theme-dark");
	else
		document.body.classList.remove("theme-dark");
}
var currentMode = "";
function selectMode(mode) {
	var editorTool = editorTools[currentMode];
	if (editorTool) {
		editorTool.state = {};
		editorTool.onundo = null;
		editorTool.onredo = null;
		if (editorTool.exit)
			editorTool.exit();
		removeAllChildren($editor);
	}
	historyData = [];
	historyUndo = [];
	var lastOptions = document.getElementsByClassName("mode-option-selected");
	while (lastOptions.length)
		lastOptions[0].className = "";
	currentMode = mode;
	var nextOption = document.getElementById("mode-option-"+mode);
	if (nextOption) {
		nextOption.className = "mode-option-selected";
		if (selectedLapOverride)
			nextOption.classList.add("mode-option-override");
	}
	if (selectedLapOverride) {
		nextOption = document.getElementById("mode-onoverride-option-"+mode);
		if (nextOption)
			nextOption.className = "mode-option-selected";
	}
	var $hiddenOptions = document.getElementsByClassName("mode-option-hidden");
	for (var i=0;i<$hiddenOptions.length;i++)
		$hiddenOptions[i].classList.remove("shown");
	var editorTool = editorTools[currentMode];
	if (editorTool.resume) {
		var aChanges = changes;
		editorTool.resume(editorTool);
		changes = aChanges;
	}
	var $mode = document.getElementById('mode');
	var $modeOptions = $mode.getElementsByTagName("option");
	var modeId = +$mode.selectedIndex;
	document.getElementById("mode-decr").disabled = !$modeOptions[modeId-1];
	document.getElementById("mode-incr").disabled = !$modeOptions[modeId+1];
	var $modeOverrides = document.getElementById("mode-override-options");
	var $editorWrapper = document.getElementById("editor-wrapper");
	$editorWrapper.classList.remove("editor-override");
	if ($modeOverrides) {
		var lapOverride = lapOverrides[selectedLapOverride];
		var disabledReason = editorTool.disableOverride && editorTool.disableOverride(editorTool, lapOverride);
		if (disabledReason) {
			var $disabledReason = document.getElementById("mode-override-disabled-reason");
			$disabledReason.innerText = disabledReason;
			$modeOverrides.classList.add("mode-override-disabled");
		}
		else
			$modeOverrides.classList.remove("mode-override-disabled");
		var $currentModeOptions = document.getElementById("mode-options");
		if (selectedLapOverride) {
			$modeOverrides.style.display = "block";
			var selectedModeData = lapOverrides[selectedLapOverride].modesData[mode];
			if (selectedModeData.isSet) {
				$currentModeOptions.style.display = "block";
				$modeOverrides.classList.add("mode-override-activated");
			}
			else {
				$currentModeOptions.style.display = "none";
				$modeOverrides.classList.remove("mode-override-activated");
				if (!editorTool.hasPartialOverride)
					$editorWrapper.classList.add("editor-override");
			}
		}
		else {
			$currentModeOptions.style.display = "block";
			$modeOverrides.style.display = "none";
		}
	}
	renderPartialOptions();
}
function navigateMode(inc) {
	var $mode = document.getElementById('mode');
	var $modeOptions = $mode.getElementsByTagName("option");
	var nextMode = +$mode.selectedIndex+inc;
	if ($modeOptions[nextMode]) {
		$mode.selectedIndex = nextMode;
		selectMode($mode.value);
	}
}
var mouseCoords = {x:0,y:0};
function handleClick(e) {
	var editorTool = editorTools[currentMode];
	if (editorTool.click) {
		var lapOverride = lapOverrides[selectedLapOverride];
		var selectedModeData = lapOverride.modesData[currentMode];
		if (!selectedModeData.isSet) {
			if (editorTool.hasPartialOverride) return;
			var disableReason = editorTool.disableOverride && editorTool.disableOverride(editorTool, lapOverride);
			if (disableReason)  {
				alert(disableReason);
				return;
			}
			if (confirm(language ? "Override is disabled for this mode, do you want to enable it?" : "Le modificateur est désactivé pour ce mode, voulez-vous l'activer ?"))
				showModeOverrideOptions();
			return;
		}
		var pointerCoords = getPointerPos(e);
		mouseCoords = getEditorCoordsExact(pointerCoords);
		var roundedCoords = getRoundedCoords(mouseCoords,editorTool);
		editorTool.click(editorTool,roundedCoords,{oob:outOfBounds(mouseCoords)});
	}
}
function handleMove(e) {
	var editorTool = editorTools[currentMode];
	if (editorTool.move) {
		var pointerCoords = getPointerPos(e);
		mouseCoords = getEditorCoordsExact(pointerCoords);
		var roundedCoords = getRoundedCoords(mouseCoords,editorTool);
		editorTool.move(editorTool,roundedCoords,{});
	}
}
function handleCtxmenu(e) {
	var editorTool = editorTools[currentMode];
	if (editorTool.ctxmenu) {
		e.preventDefault();
		var pointerCoords = getPointerPos(e);
		var roundedCoords = getEditorCoordsRounded(pointerCoords);
		editorTool.ctxmenu(editorTool,e,roundedCoords,{});
	}
}
var imgSize = {w:0,h:0};
function getWindowPos() {
	return {x:parseInt(document.documentElement.scrollLeft),y:parseInt(document.documentElement.scrollTop)};
}
function getPointerPos(e) {
	return {x:e.pageX,y:e.pageY};
}
function outOfBounds(point) {
	if (point.x < 0) return true;
	else if (point.x >= imgSize.w) return true;
	if (point.y < 0) return true;
	else if (point.y >= imgSize.h) return true;
	return false;
}
function capPoint(point) {
	if (point.x < 0) point.x = 0;
	else if (point.x >= imgSize.w) point.x = imgSize.w;
	if (point.y < 0) point.y = 0;
	else if (point.y >= imgSize.h) point.y = imgSize.h;
	return point;
}
function capPointExact(point) {
	if (point.x < 0) point.x = 0;
	else if (point.x >= imgSize.w) point.x = imgSize.w-0.25;
	if (point.y < 0) point.y = 0;
	else if (point.y >= imgSize.h) point.y = imgSize.h-0.25;
	return point;
}
function capBox(box) {
	return capPoint(box);
}
function getRoundedCoords(point,editorTool) {
	var res = capPointExact({x:point.x,y:point.y});
	if (editorTool.round_on_pixel && editorTool.round_on_pixel(editorTool)) {
		res.x = Math.round(res.x);
		res.y = Math.round(res.y);
	}
	else {
		res.x = Math.floor(res.x);
		res.y = Math.floor(res.y);
	}
	return res;
}
function getEditorCoords(point) {
	var x = Math.floor((point.x - offsetX)/zoomLevel), y = Math.floor((point.y - offsetY)/zoomLevel);
	return capPoint({x:x,y:y});
}
function getEditorCoordsRounded(point) {
	var x = Math.round((point.x - offsetX)/zoomLevel), y = Math.round((point.y - offsetY)/zoomLevel);
	return capPoint({x:x,y:y});
}
function getEditorCoordsExact(point) {
	return {x:(point.x-offsetX)/zoomLevel,y:(point.y-offsetY)/zoomLevel};
}
function getScreenCoords(point) {
	var res = {
		"x": Math.round(point.x*zoomLevel + offsetX),
		"y": Math.round(point.y*zoomLevel + offsetY)
	};
	if (point.w != null)
		res.w = Math.round(point.w*zoomLevel);
	if (point.h != null)
		res.h = Math.round(point.h*zoomLevel);
	if (point.r != null)
		res.r = point.r;
	if (point.l)
		res.l = point.l;
	return res;
}
function getScreenCoordsExact(point) {
	var res = {
		"x": point.x*zoomLevel + offsetX,
		"y": point.y*zoomLevel + offsetY
	};
	if (point.w != null)
		res.w = point.w*zoomLevel;
	if (point.h != null)
		res.h = point.h*zoomLevel;
	return res;
}
function getDeltaAngle(theta0,origin,point) {
	var newAngle = Math.atan2(point.y-origin.y,point.x-origin.x);
	var dAngle = newAngle-theta0;
	dAngle -= 2*Math.PI*Math.round(dAngle/(2*Math.PI));
	return dAngle;
}
function createCircle(point,append) {
	var res = document.createElementNS(SVG, "circle");
	setCircleBounds(res,point);
	if (point.l) {
		res.setAttribute("class", "stroke");
		res.setAttribute("stroke-width", point.l);
	}
	if (append !== false)
		$editor.appendChild(res);
	return res;
}
function setCircleBounds(circle,data) {
	drawShape("circle", circle,data);
}
function createRectangle(point,append) {
	var res = document.createElementNS(SVG, "rect");
	res.setAttribute("x", point.x);
	res.setAttribute("y", point.y);
	res.setAttribute("width", point.w||1);
	res.setAttribute("height", point.h||1);
	if (append !== false)
		$editor.appendChild(res);
	return res;
}
function createBox(boxSize,append) {
	var res = document.createElementNS(SVG, "rect");
	res.setAttribute("x", (boxSize.x||0)-boxSize.w);
	res.setAttribute("y", (boxSize.y||0)-boxSize.h);
	res.setAttribute("width", boxSize.w);
	res.setAttribute("height", boxSize.h);
	if (append !== false)
		$editor.appendChild(res);
	return res;
}
function createLine(point1,point2,append) {
	var res = document.createElementNS(SVG, "line");
	moveLine(res,point1,point2);
	if (append !== false)
		$editor.appendChild(res);
	return res;
}
function editLine(line,origin,dir,options) {
	options = options||{};
	var mask = createMask();
	var point2 = {x:origin.x+dir.x,y:origin.y+dir.y};
	function editLine_(e) {
		point2 = getEditorCoordsRounded(getPointerPos(e));
		moveLine(line,null,point2);
	}
	function stopEditLine(e) {
		e.stopPropagation();
		$toolbox.classList.remove("hiddenbox");
		editLine_(e);
		storeHistoryData(editorTools[currentMode].data);
		var nDir = {x:point2.x-origin.x,y:point2.y-origin.y};
		var apply;
		if (options.on_apply)
			apply = options.on_apply(nDir);
		if (false !== apply)
			applyObject(dir,nDir);
		mask.removeEventListener("mousemove", editLine_);
		mask.removeEventListener("mouseup", stopEditLine);
		mask.defaultClose();
	}
	mask.addEventListener("mousemove", editLine_);
	mask.addEventListener("mouseup", stopEditLine);
	mask.close = function(){};
	$toolbox.classList.add("hiddenbox");
}
function moveLine(line,point1,point2) {
	if (point1) {
		line.setAttribute("x1", point1.x);
		line.setAttribute("y1", point1.y);
	}
	if (point2) {
		line.setAttribute("x2", point2.x);
		line.setAttribute("y2", point2.y);
	}
}
function createArc(data,append) {
	var res = document.createElementNS(SVG, "circle");
	res.setAttribute("class", "arc");
	res.setAttribute("fill", "transparent");
	moveArc(res,data);
	if (append !== false)
		$editor.appendChild(res);
	return res;
}
function moveArc(arc,data) {
	if (data.x && data.y) {
		if (data.x) arc.setAttribute("cx", data.x);
		if (data.y) arc.setAttribute("cy", data.y);
		arc.style.transformOrigin = data.x+"px "+ data.y+"px";
	}
	if (data.r) {
		arc.setAttribute("r", data.r);
		arc.setAttribute("stroke-dashoffset", (2*Math.PI-data.dtheta)*data.r);
		arc.setAttribute("stroke-dasharray", 2*Math.PI*data.r);
		arc.style.transform = "rotate("+Math.round(data.theta0*180/Math.PI)+"deg)";
	}
}
function createArrowNode(point, orientation, opts) {
	opts = opts||{};
	var l = opts.l;
	if (l == null) l = 18;
	var d = opts.d;
	if (d == null) d = 6;
	function getArrowLines(orientation) {
		var arrowPoints = [
			{x:0,y:0},
			rotatePointCustom({x:0,y:l}, orientation),
			rotatePointCustom({x:-d,y:l-d}, orientation),
			rotatePointCustom({x:d,y:l-d}, orientation)
		];
		return [
			[arrowPoints[0],arrowPoints[1]],
			[arrowPoints[1],arrowPoints[2]],
			[arrowPoints[1],arrowPoints[3]]
		];
	}
	var arrowLines = getArrowLines(orientation);
	var arrow = [];
	for (var i=0;i<2;i++) {
		var dark = !i;
		var stroke = 5-i*2;
		for (var j=0;j<arrowLines.length;j++) {
			(function(arrowLine,dark,stroke) {
				var line = createLine(point,point,opts.append);
				line.classList.add("bordered");
				if (dark)
					line.classList.add("dark");
				addZoomListener(line, function() {
					this.setAttribute("x1",point.x+arrowLine[0].x/zoomLevel);
					this.setAttribute("y1",point.y+arrowLine[0].y/zoomLevel);
					this.setAttribute("x2",point.x+arrowLine[1].x/zoomLevel);
					this.setAttribute("y2",point.y+arrowLine[1].y/zoomLevel);
					this.setAttribute("stroke-width", stroke/zoomLevel);
				});
				arrow.push(line);
			})(arrowLines[j],dark,stroke);
		}
	}
	var origin;
	if (opts.origin !== false) {
		origin = createCircle({x:point.x,y:point.y,r:3,l:1},opts.append);
		addZoomListener(origin, function() {
			this.setAttribute("r", 4/zoomLevel);
			this.setAttribute("stroke-width", 1/zoomLevel);
		});
	}
	var res = {origin:origin,lines:arrow};
	res.move = function(point2) {
		applyObject(point,point2);
		if (origin) {
			origin.setAttribute("cx", point.x);
			origin.setAttribute("cy", point.y);
		}
		for (var i=0;i<arrow.length;i++)
			arrow[i].onzoom();
	};
	res.rotate = function(orientation) {
		var nLines = getArrowLines(orientation);
		for (var i=0;i<nLines.length;i++) {
			for (var j=0;j<arrowLines[i].length;j++)
				arrowLines[i][j] = nLines[i][j];
		}
		for (var i=0;i<arrow.length;i++)
			arrow[i].onzoom();
	};
	return res;
}
function createArrow(point1,point2,append,options) {
	options = options||{};
	options.thickness = options.thickness||2;
	var lines = [null,null];
	for (var j=1;j>=0;j--) {
		(function(j) {
			lines[j] = [createLine(point2,point2,append),createLine(point2,point2,append),createLine(point1,point2,append)].reverse();
			for (var i=0;i<lines[j].length;i++) {
				var line = lines[j][i];
				line.classList.add("bordered");
				if (j)
					line.classList.add("dark");
				addZoomListener(line, function() {
					this.setAttribute("stroke-width", (options.thickness+j*2)/zoomLevel);
				});
			}
		})(j);
	}
	var allLines = lines[0].concat(lines[1]);
	var arrowTheta = Math.PI/4;
	var cosTheta = Math.cos(arrowTheta), sinTheta = Math.sin(arrowTheta);
	function setArrowPoint(line,j,l) {
		var point3 = deepCopy(point2);
		var arrowL = 10/zoomLevel;
		var dir = {x:point2.x-point1.x, y:point2.y-point1.y};
		var dirL = Math.hypot(dir.x,dir.y);
		var point4 = deepCopy(point2);
		if (dirL) {
			dir.x /= dirL;
			dir.y /= dirL;
			var pointDir = {x:dir.x*arrowL*cosTheta - l*dir.y*arrowL*sinTheta,y:l*dir.x*arrowL*sinTheta + dir.y*arrowL*cosTheta}
			point3.x -= pointDir.x;
			point3.y -= pointDir.y;
			if (j) {
				var extendFactor = 0.15;
				point4.x += extendFactor*pointDir.x;
				point4.y += extendFactor*pointDir.y;
				point3.x -= extendFactor*pointDir.x;
				point3.y -= extendFactor*pointDir.y;
			}
		}
		moveLine(line,point4,point3);
	}
	function moveArrow(p1,p2) {
		if (p1) point1 = p1;
		if (p2) point2 = p2;
		for (var j=0;j<2;j++) {
			(function(j) {
				moveLine(lines[j][0],point1,point2);
				addZoomListener(lines[j][1], function() {
					setArrowPoint(lines[j][1],j,1);
					this.setAttribute("stroke-width", (options.thickness+j*2)/zoomLevel);
				});
				addZoomListener(lines[j][2], function() {
					setArrowPoint(lines[j][2],j,-1);
					this.setAttribute("stroke-width", (options.thickness+j*2)/zoomLevel);
				});
			})(j);
		}
	}
	function removeArrow() {
		for (var i=0;i<allLines.length;i++)
			$editor.removeChild(allLines[i]);
	}
	function hideArrow() {
		for (var i=0;i<allLines.length;i++)
			allLines[i].style.display = "none";
	}
	function showArrow() {
		for (var i=0;i<allLines.length;i++)
			allLines[i].style.display = "";
	}
	return {
		lines: allLines,
		move: moveArrow,
		remove: removeArrow,
		hide: hideArrow,
		show: showArrow
	}
}
function changeArrowDir(arrow,origin,dir,length,fromCenter) {
	var dirL = Math.hypot(dir.x,dir.y);
	if (dirL) {
		if (length == null)
			length = dirL;
		if (fromCenter) {
			dirL *= 2;
			arrow.move({x:origin.x-dir.x*length/dirL,y:origin.y-dir.y*length/dirL},{x:origin.x+dir.x*length/dirL,y:origin.y+dir.y*length/dirL});
		}
		else
			arrow.move(origin,{x:origin.x+dir.x*length/dirL,y:origin.y+dir.y*length/dirL});
	}
}
function createCircularArrow(center,angle1,dAngle,append,options) {
	options = options||{};
	options.thickness = options.thickness||2;
	var lines = [null,null];
	for (var j=1;j>=0;j--) {
		(function(j) {
			lines[j] = [createLine(center,center,append),createLine(center,center,append),createArc({x:center.x,y:center.y,r:center.r,theta0:angle1,dtheta:dAngle},append)].reverse();
			for (var i=0;i<lines[j].length;i++) {
				var line = lines[j][i];
				line.classList.add("bordered");
				if (j)
					line.classList.add("dark");
				addZoomListener(line, function() {
					this.setAttribute("stroke-width", (options.thickness+j*2)/zoomLevel);
				});
			}
		})(j);
	}
	var allLines = lines[0].concat(lines[1]);
	var arrowTheta = Math.PI/4;
	var cosTheta = Math.cos(arrowTheta), sinTheta = Math.sin(arrowTheta);
	function setArrowPoint(line,j,l) {
		var angle2 = angle1 + dAngle;
		var cosAngle = Math.cos(angle2), sinAngle = Math.sin(angle2);
		var point2 = {x:center.x+center.r*cosAngle, y:center.y+center.r*sinAngle};
		var point3 = deepCopy(point2);
		var arrowL = 10/zoomLevel;
		var dir = {x:-sinAngle, y:cosAngle};
		if (dAngle < 0) {
			dir.x = -dir.x;
			dir.y = -dir.y;
		}
		var pointDir = {x:dir.x*arrowL*cosTheta - l*dir.y*arrowL*sinTheta,y:l*dir.x*arrowL*sinTheta + dir.y*arrowL*cosTheta}
		point3.x -= pointDir.x;
		point3.y -= pointDir.y;
		if (j) {
			var extendFactor = 0.15;
			point2.x += extendFactor*pointDir.x;
			point2.y += extendFactor*pointDir.y;
			point3.x -= extendFactor*pointDir.x;
			point3.y -= extendFactor*pointDir.y;
		}
		moveLine(line,point2,point3);
	}
	function moveArrow(point,a1,dA) {
		if (point!=null)center=point;
		if (a1!=null) angle1 = a1;
		if (dA!=null) dAngle = dA;
		for (var j=0;j<2;j++) {
			(function(j) {
				moveArc(lines[j][0],{x:center.x,y:center.y,r:center.r,theta0:angle1,dtheta:dAngle});
				addZoomListener(lines[j][1], function() {
					setArrowPoint(lines[j][1],j,1);
					this.setAttribute("stroke-width", (options.thickness+j*2)/zoomLevel);
				});
				addZoomListener(lines[j][2], function() {
					setArrowPoint(lines[j][2],j,-1);
					this.setAttribute("stroke-width", (options.thickness+j*2)/zoomLevel);
				});
			})(j);
		}
	}
	function removeArrow() {
		for (var i=0;i<allLines.length;i++)
			$editor.removeChild(allLines[i]);
	}
	function hideArrow() {
		for (var i=0;i<allLines.length;i++)
			allLines[i].style.display = "none";
	}
	function showArrow() {
		for (var i=0;i<allLines.length;i++)
			allLines[i].style.display = "";
	}
	return {
		lines: allLines,
		move: moveArrow,
		remove: removeArrow,
		hide: hideArrow,
		show: showArrow
	}
}
function createPolygonNode(point,append) {
	var center = createRectangle({x:point.x-0.25,y:point.y-0.25,w:0.5,h:0.5},append);
	center.setAttribute("class", "transparent");
	var r = point.r||4, l = point.l||1;
	var circle = createCircle({x:point.x,y:point.y,r:r,l:l},append);
	addZoomListener(circle, function() {
		this.setAttribute("r", r/zoomLevel);
		this.setAttribute("stroke-width", l/zoomLevel);
	});
	var res = {center:center,circle:circle};
	res.move = function(point) {
		circle.setAttribute("cx", point.x);
		circle.setAttribute("cy", point.y);
		center.setAttribute("x", point.x-0.5);
		center.setAttribute("y", point.y-0.5);
	};
	return res;
}
function addZoomListener(elt, callback) {
	elt.classList.add("zoom-event");
	elt.onzoom = callback;
	elt.onzoom();
}
function createPolygonOutline() {
	var polygon = document.createElementNS(SVG, "polyline");
	addZoomListener(polygon, function() {
		this.setAttribute("stroke-width", 4/zoomLevel);
	});
	$editor.appendChild(polygon);
	return polygon;
}
function startPolygonBuilder(self,point, options) {
	options = options || {};
	options.min_points = options.min_points || 3;
	var polygon = createPolygonOutline();
	polygon.classList.add("path");
	self.state.nodes = [];
	if (options.closed !== false) {
		self.state.nodes.push(createPolygonNode(point));
		self.state.nodes[0].circle.classList.add("hover-toggle");
		self.state.nodes[0].circle.onmouseover = function(e) {
			polygon.classList.add("dark");
			if (options.on_pre_apply && self.state.points.length >= options.min_points)
				options.on_pre_apply(polygon,self.state.points);
		};
		self.state.nodes[0].circle.onmouseout = function(e) {
			polygon.classList.remove("dark");
			if (options.on_pre_unapply)
				options.on_pre_unapply(polygon,self.state.points);
		};
		self.state.nodes[0].circle.onclick = function(e) {
			if (e) e.stopPropagation();
			var points = self.state.points;
			if (points.length > options.min_points) {
				$toolbox.classList.remove("hiddenbox");
				storeHistoryData(self.data);
				points.pop();
				setPolygonPoints(polygon,points,true);
				if (!options.hollow)
					polygon.classList.remove("path");
				this.onmouseout();
				if (options.keep_nodes) {
					self.state.nodes[0].circle.onmouseover = undefined;
					self.state.nodes[0].circle.onmouseout = undefined;
					self.state.nodes[0].circle.onclick = undefined;
					self.state.nodes[0].circle.classList.remove("hover-toggle");
					self.state.nodes[0].center.onmouseover = undefined;
					self.state.nodes[0].center.onmouseout = undefined;
					self.state.nodes[0].center.onclick = undefined;
					self.state.nodes[0].center.classList.remove("hover-toggle");
				}
				else {
					for (var i=0;i<self.state.nodes.length;i++) {
						$editor.removeChild(self.state.nodes[i].center);
						$editor.removeChild(self.state.nodes[i].circle);
					}
					self.state.nodes = null;
				}
				if (!options.custom_undos) {
					self.onundo = null;
					self.onredo = null;
				}
				self.state.points = null;
				self.state.polygon = null;
				self.state.point.classList.remove("dark");
				setNodePos(self.state.point,{x:-1,y:-1});
				if (options.on_apply)
					options.on_apply(polygon,points,points[0]);
			}
		};
		self.state.nodes[0].center.onmouseover = self.state.nodes[0].circle.onmouseover;
		self.state.nodes[0].center.onmouseout = self.state.nodes[0].circle.onmouseout;
		self.state.nodes[0].center.onclick = self.state.nodes[0].circle.onclick;
	}
	self.state.points = [point,deepCopy(point)];
	setPolygonPoints(polygon,self.state.points);
	self.state.point.classList.add("dark");
	self.state.polygon = polygon;
	if (!options.custom_undos) {
		self.onundo = function() {
			if (self.state.points.length > 2) {
				self.state.points.pop();
				self.state.points[self.state.points.length-1] = self.state.points[self.state.points.length-2];
				$editor.removeChild(self.state.nodes[self.state.nodes.length-1].center);
				$editor.removeChild(self.state.nodes[self.state.nodes.length-1].circle);
				self.state.nodes.pop();
				setPolygonPoints(polygon,self.state.points);
			}
			else {
				$toolbox.classList.remove("hiddenbox");
				for (var i=0;i<self.state.nodes.length;i++) {
					$editor.removeChild(self.state.nodes[i].center);
					$editor.removeChild(self.state.nodes[i].circle);
				}
				$editor.removeChild(polygon);
				self.state.points = null;
				self.state.polygon = null;
				self.state.nodes = null;
				self.onundo = null;
				self.onredo = null;
				self.state.point.classList.remove("dark");
			}
		};
		self.onredo = function() {
		};
	}
	if (!options.keep_box)
		$toolbox.classList.add("hiddenbox");
}
function appendPolygonBuilder(self,point) {
	var points = self.state.points;
	points[points.length-1] = point;
	self.state.nodes.push(createPolygonNode(point));
	points.push(deepCopy(point));
	setPolygonPoints(self.state.polygon,points);
}
function movePolygonBuilder(self,point) {
	var polygon = self.state.polygon;
	if (polygon) {
		var points = self.state.points;
		points[points.length-1] = point;
		setPolygonPoints(polygon,points);
	}
	setNodePos(self.state.point,point);
}
function startRectangleBuilder(self,point,options) {
	self.state.origin = point;
	self.state.rectangle = createRectangle(point);
	self.state.point.style.display = "none";
	self.state.options = options;
	storeHistoryData(self.data);
	$toolbox.classList.add("hiddenbox");
}
function moveRectangleBuilder(self,point) {
	if (self.state.rectangle)
		setRectangleBounds(self.state.rectangle,getRectDataOptions(self.state.origin,point,self.state.options));
	else
		setPointPos(self.state.point,point);
}
function appendRectangleBuilder(self,point) {
	$toolbox.classList.remove("hiddenbox");
	var rectangle = self.state.rectangle;
	var data = getRectDataOptions(self.state.origin,point,self.state.options);
	data.type = "rectangle";
	setRectangleBounds(rectangle,data);
	self.state.rectangle = null;
	self.state.point.style.display = "";
	setNodePos(self.state.point,{x:-1,y:-1});
	var options = self.state.options;
	delete self.state.options;
	options.on_apply(rectangle,data,point);
}
function initRouteSelector($traject,nbRoutes) {
	$traject.innerHTML = "";
	for (var i=0;i<nbRoutes;i++) {
		var $trajectOption = document.createElement("option");
		$trajectOption.value = i;
		$trajectOption.innerHTML = getRouteName() + " " + (i+1);
		$traject.appendChild($trajectOption);
	}
	var $trajectOption = document.createElement("option");
	$trajectOption.value = -1;
	$trajectOption.className = "special-option";
	$trajectOption.innerHTML = (language ? "More...":"Plus...");
	$traject.appendChild($trajectOption);
	$traject.selectedIndex = 0;
}
function routeFlags(route) {
	return {bill: !!route.bill, redShell: !!route.redShell, blueShell: !!route.blueShell};
}
function initRouteBuilder(self,data,traject) {
	self.state.point = createCircle({x:-1,y:-1,r:0.5});
	self.state.point.classList.add("noclick");
	self.state.traject = traject;
	var oldData = data[traject];
	data[traject] = {points:[],closed:false};
	self.state.data = data[traject];
	if (oldData) {
		if (self === editorTools.aipoints)
			Object.assign(data[traject], routeFlags(oldData));
		for (var i=0;i<oldData.points.length;i++)
			self.click(self,oldData.points[i],{});
		if (oldData.closed)
			self.state.nodes[0].circle.onclick();
	}
}
function appendRouteBuilder(self,point,extra,options) {
	options = options || {};
	var polygon = self.state.polygon;
	var selfData = self.state.data;
	var selfPoints = selfData.points;
	if (polygon) {
		if (options.allow_undos !== false)
			storeHistoryData(self.data);
		selfPoints.push(point);
		appendPolygonBuilder(self,point);
	}
	else if (selfData.closed) {
		var i = self.state.movingNode;
		if (i !== undefined)
			applyPolylinePoint(self,i,point, extra);
	}
	else {
		if (!extra.oob) {
			storeHistoryData(self.data);
			selfPoints.push(point);
			startPolygonBuilder(self,point, {
				min_points: 1,
				hollow: true,
				custom_undos: true,
				keep_nodes: true,
				keep_box: true,
				on_apply: function(polygon,points) {
					$editor.removeChild(polygon);
					self.state.polygon = null;
					selfData.closed = true;
					createPolyline(self,points,options);
				}
			});
		}
	}
}
function moveRouteBuilder(self,point,extra) {
	if (self.state.data.closed) {
		var i = self.state.movingNode;
		if (i !== undefined)
			movePolylinePoint(self,i,point);
	}
	else
		movePolygonBuilder(self,point);
}
function movePolylinePoint(self,i,point) {
	self.state.nodes[i].move(point);
	var lines = self.state.lines;
	var prev = i-1;
	if (prev < 0 && self.state.nodes.length === lines.length)
		// Polygon is closed, and this is the last line closing the polygon
		prev += lines.length;
	var line1 = lines[prev], line2 = lines[i];
	if (line1) {
		line1.setAttribute("x2", point.x);
		line1.setAttribute("y2", point.y);
	}
	if (line2) {
		line2.setAttribute("x1", point.x);
		line2.setAttribute("y1", point.y);
	}
}
function applyPolylinePoint(self,i,point, extra) {
	$toolbox.classList.remove("hiddenbox");
	self.move(self,point,extra);
	self.state.data.points[i] = Object.assign({}, self.state.data.points[i], point);
	$editor.removeChild(self.state.mask);
	delete self.state.movingNode;
	if (self.state.onPostMove) {
		self.state.onPostMove(self);
		delete self.state.onPostMove;
	}
}
function startCircleBuilder(self,point,options) {
	self.state.origin = point;
	self.state.circle = createCircle({x:point.x,y:point.y,r:0});
	self.state.point.style.display = "none";
	self.state.options = options;
	storeHistoryData(self.data);
	$toolbox.classList.add("hiddenbox");
}
function moveCircleBuilder(self,point) {
	if (self.state.circle)
		setCircleBounds(self.state.circle,getCircleDataOptions(self.state.origin,point,self.state.options));
	else
		setPointPos(self.state.point,point);
}
function appendCircleBuilder(self,point) {
	$toolbox.classList.remove("hiddenbox");
	var circle = self.state.circle;
	var data = getCircleDataOptions(self.state.origin,point,self.state.options);
	data.type = "circle";
	setCircleBounds(circle,data);
	self.state.circle = null;
	self.state.point.style.display = "";
	setNodePos(self.state.point,{x:-1,y:-1});
	var options = self.state.options;
	delete self.state.options;
	options.on_apply(circle,data,point);
}
// Tools drawn from their state (walls, off-road). An action never touches the elements of the
// shapes: it changes the state below, then calls renderShapes(), which updates what is on screen.
// - get_shapes(self): the shapes on screen. It is the part of self.data that is being edited
// - self.state.preview: {key, geometry, dragged}, the shape being moved, resized or edited,
//   and where it would be if it was dropped now
// - self.state.views: what renderShapes() has drawn. Only used by renderShapes()
// These tools can also define:
// - get_label(shape): a text shown at the center of the shape when it is hovered
// - get_menu(self,item): items added to the menu of the shape
// - partial: how an override can change a part of the shapes, see getShapeItems()
function renderShapes(self) {
	var items = getShapeItems(self);
	var preview = self.state.preview;
	var lastViews = self.state.views || new Map();
	var views = new Map();
	for (var i=0;i<items.length;i++) {
		var item = items[i];
		var view = lastViews.get(item.key) || createShapeView(self,item);
		view.item = item;
		renderShapeView(self,view, (preview && preview.key === item.key) ? preview : null);
		views.set(item.key,view);
	}
	lastViews.forEach(function(view,key) {
		if (!views.has(key))
			removeShapeView(view);
	});
	self.state.views = views;
	if (isPartialMode())
		renderPartialCounts(items);
}
function createShapeView(self,item) {
	var view = {item: item, elt: createShape(item.shape)};
	view.elt.oncontextmenu = function(e) {
		return showContextOnElt(e,view.elt, getShapeMenu(self,view.item));
	};
	if (self.get_label) {
		view.label = createShapeLabel();
		view.elt.onmouseover = function() {
			view.label.style.display = "";
		};
		view.elt.onmouseout = function() {
			view.label.style.display = "none";
		};
	}
	return view;
}
function renderShapeView(self,view,preview) {
	var shape = view.item.shape;
	setAttributes(view.elt, shapeTypes[shape.type].attributes(preview ? preview.geometry : shape));
	if (view.label) {
		var center = shapeTypes[shape.type].center(shape);
		setAttributes(view.label, {x:center.x,y:center.y+2});
		var text = String(self.get_label(shape));
		if (view.label.textContent !== text)
			view.label.textContent = text;
		view.label.style.visibility = (preview && preview.dragged) ? "hidden" : "";
	}
	if (view.item.status)
		renderPartialStatus(view, (preview && view.item.status === "base") ? "edited" : view.item.status);
}
function removeShapeView(view) {
	$editor.removeChild(view.elt);
	if (view.label)
		$editor.removeChild(view.label);
	if (view.ghost)
		$editor.removeChild(view.ghost);
}
function createShapeLabel() {
	var label = document.createElementNS(SVG, "text");
	label.setAttribute("class", "dark noclick");
	label.setAttribute("font-size", 15);
	label.setAttribute("text-anchor", "middle");
	label.setAttribute("dominant-baseline", "middle");
	label.style.display = "none";
	$editor.appendChild(label);
	return label;
}
function getShapeMenu(self,item) {
	if (item.status === "removed") {
		return [{
			text: (language ? "Restore":"Restaurer"),
			click: function() {
				resetToBase(self,item);
			}
		}];
	}
	var shape = item.shape;
	var isPolygon = (shape.type === "polygon");
	var gestureOptions = getShapeGestureOptions(self,item);
	var menu = [{
		text: isPolygon ? (language ? "Edit":"Modifier") : (language ? "Resize":"Redimensionner"),
		click: function() {
			if (isPolygon)
				editPolygon(null,shape, gestureOptions);
			else
				resizeRectangle(null,shape, gestureOptions);
		}
	}, {
		text: (language ? "Move":"Déplacer"),
		click: function() {
			moveShape(shape.type, null,shape, gestureOptions);
		}
	}, {
		text: (language ? "Copy":"Copier"),
		click: function() {
			copyShape(shape);
		}
	}].concat(self.get_menu ? self.get_menu(self,item) : []);
	if (item.status === "edited") {
		menu.push({
			text: (language ? "Reset to base":"Rétablir l'original"),
			click: function() {
				resetToBase(self,item);
			}
		});
	}
	menu.push({
		text: (language ? "Delete":"Supprimer"),
		click: function() {
			if (!selectedLapOverride && !confirmLostChanges(currentMode, [shape.id])) return;
			storeHistoryData(self.data);
			if (item.base) {
				removeChange(self,item.base);
				self.get_shapes(self).push({type:"removed",baseId:getShapeId(item.base)});
			}
			else
				removeFromArray(self.get_shapes(self),shape);
			renderShapes(self);
		}
	});
	return menu;
}
// Makes moveShape(), resizeRectangle() and editPolygon() work on the state
function getShapeGestureOptions(self,item) {
	return {
		on_start_move: function() {
			self.state.preview = {key:item.key,geometry:item.shape,dragged:true};
			renderShapes(self);
		},
		on_drag: function(nData) {
			var dragged = !!self.state.preview && self.state.preview.dragged;
			self.state.preview = {key:item.key,geometry:nData,dragged:dragged};
			renderShapes(self);
		},
		on_apply: function(nData) {
			editItem(self,item, shapeTypes[item.shape.type].geometry(nData));
			delete self.state.preview;
			renderShapes(self);
			return false;
		}
	};
}

// Partial overrides. By default an override replaces all the shapes of a tool. If modesData[key]
// has isPartial, its data contains the changes it makes to the shapes of the base track instead:
// - a shape without baseId is added
// - a shape with a baseId replaces the shape of the base track that has this id
// - {type: "removed", baseId} removes it
// The ids only exist in the editor: positions are saved, see getShapePatches().
// The tools that support it define partial:
// - get_lists(data): the lists of shapes in data. Off-road has one per type
// - labels: {change, replace}, texts to describe what the override does
var lastShapeId = 0;
function getShapeId(shape) {
	if (!shape.id)
		shape.id = ++lastShapeId;
	return shape.id;
}
function isPartialMode() {
	return !!selectedLapOverride && !!lapOverrides[selectedLapOverride].modesData[currentMode].isPartial;
}
function getBaseLists(self,key) {
	return self.partial.get_lists(lapOverrides[0].modesData[key].data);
}
function getChangesById(lists) {
	var changes = {};
	lists.forEach(function(shapes) {
		shapes.forEach(function(shape) {
			if (shape.baseId)
				changes[shape.baseId] = shape;
		});
	});
	return changes;
}
// What to show in the current tool. Outside of partial overrides these are just its shapes.
// - key: identifies the item, remains the same as long as it exists
// - shape: what is drawn. Not to be modified directly, see editItem()
// - status: "base" (not changed), "edited", "removed" or "added"
// - base: the shape of the base track, unless it is added
function getShapeItems(self) {
	var shapes = self.get_shapes(self);
	if (!isPartialMode()) {
		return shapes.map(function(shape) {
			return {key:shape,shape:shape};
		});
	}
	var lists = self.partial.get_lists(self.data);
	return getPartialItems(lists, getBaseLists(self,currentMode), lists.indexOf(shapes));
}
function getPartialItems(lists,baseLists,i) {
	var changes = getChangesById(lists);
	var items = (baseLists[i] || []).filter(canDrawShape).map(function(base) {
		var change = base.id && changes[base.id];
		if (!change)
			return {key:base,shape:base,base:base,status:"base"};
		if (change.type === "removed")
			return {key:base,shape:base,base:base,status:"removed"};
		return {key:base,shape:change,base:base,status:"edited"};
	});
	return items.concat(lists[i].filter(function(shape) {
		return !shape.baseId;
	}).map(function(shape) {
		return {key:shape,shape:shape,status:"added"};
	}));
}
// Sets these fields on the shape of an item. The shapes of the base track are not modified: the
// change is stored in the override, or removed from it if there is no difference left
function editItem(self,item,fields) {
	var shape = item.shape;
	if (item.status === "base") {
		shape = deepCopy(shape);
		delete shape.id;
		shape.baseId = getShapeId(item.base);
		removeChange(self,item.base);
		self.get_shapes(self).push(shape);
	}
	for (var key in fields) {
		if (fields[key] === undefined)
			delete shape[key];
		else
			shape[key] = fields[key];
	}
	if (item.base && isSameShape(shape,item.base))
		removeChange(self,item.base);
}
function isSameShape(shape1,shape2) {
	return JSON.stringify([shapeToData(shape1),getShapeProps(shape1)]) === JSON.stringify([shapeToData(shape2),getShapeProps(shape2)]);
}
function getShapeProps(shape) {
	return (shape.z == null) ? undefined : {z:shape.z};
}
function removeChange(self,base) {
	self.partial.get_lists(self.data).forEach(function(shapes) {
		for (var i=shapes.length-1;i>=0;i--) {
			if (shapes[i].baseId && shapes[i].baseId === base.id)
				shapes.splice(i,1);
		}
	});
}
function resetToBase(self,item) {
	storeHistoryData(self.data);
	removeChange(self,item.base);
	renderShapes(self);
}
// The shapes that apply when the override is active, without any link to the base track
function getPartialResult(lists,baseLists) {
	return lists.map(function(shapes,i) {
		return getPartialItems(lists,baseLists,i).filter(function(item) {
			return item.status !== "removed";
		}).map(function(item) {
			var shape = deepCopy(item.shape);
			delete shape.id;
			delete shape.baseId;
			return shape;
		});
	});
}
// The data of a tool in an override, as if it replaced all the shapes
function getFullData(lapKey,key) {
	var modeData = lapOverrides[lapKey].modesData[key];
	var data = deepCopy(modeData.data);
	if (modeData.isPartial) {
		var self = editorTools[key];
		var lists = self.partial.get_lists(data);
		var result = getPartialResult(lists, getBaseLists(self,key));
		lists.forEach(function(shapes,i) {
			shapes.length = 0;
			Array.prototype.push.apply(shapes, result[i]);
		});
	}
	return data;
}
// Saved format, see scripts/mk/shape-patches.js. One patch per list. A change to a shape that is
// no longer in the base track is dropped
function getShapePatches(lists,baseLists) {
	var changes = getChangesById(lists);
	return lists.map(function(shapes,i) {
		var patch = {};
		function set(key,position,value) {
			if (value === undefined) return;
			if (!patch[key]) patch[key] = {};
			patch[key][position] = value;
		}
		(baseLists[i] || []).forEach(function(base,position) {
			var change = base.id && changes[base.id];
			if (!change) return;
			if (change.type === "removed") {
				if (!patch.remove) patch.remove = [];
				patch.remove.push(position);
			}
			else {
				set("edit",position, shapeToData(change));
				set("editProps",position, getShapeProps(change));
			}
		});
		shapes.forEach(function(shape) {
			if (shape.baseId) return;
			if (!patch.add) patch.add = [];
			patch.add.push(shapeToData(shape));
			set("addProps",patch.add.length-1, getShapeProps(shape));
		});
		return patch;
	});
}
function shapePatchToData(patch,baseShapes) {
	var shapes = [];
	function push(data,props,base) {
		var shape = Object.assign(dataToShape(data), props);
		if (base)
			shape.baseId = getShapeId(base);
		shapes.push(shape);
	}
	var editProps = patch.editProps || {}, addProps = patch.addProps || {};
	(patch.remove || []).forEach(function(position) {
		if (baseShapes[position])
			shapes.push({type:"removed",baseId:getShapeId(baseShapes[position])});
	});
	for (var position in patch.edit) {
		if (baseShapes[position])
			push(patch.edit[position], editProps[position], baseShapes[position]);
	}
	(patch.add || []).forEach(function(data,i) {
		push(data, addProps[i]);
	});
	return shapes;
}
// The changes to these shapes of the base track that the user agreed to lose
var acceptedLostIds = {};
// To call before shapes of the base track are deleted
function confirmLostChanges(key,ids) {
	var lostIds = {};
	ids.forEach(function(id) {
		if (id) lostIds[id] = true;
	});
	return confirmLostChangesIf(key, function(id) {
		return lostIds[id];
	}, function(overrides) {
		return language
			? "This element is changed in "+ overrides +". Deleting it will also discard these changes. Continue?"
			: "Cet élément est modifié dans "+ overrides +". Le supprimer annulera aussi ces modifications. Continuer ?";
	});
}
// To call before saving: undoing can also delete shapes of the base track, without any warning
function confirmObsoleteChanges() {
	for (var key in editorTools) {
		if (!editorTools[key].partial) continue;
		var baseIds = {};
		getBaseLists(editorTools[key],key).forEach(function(shapes) {
			shapes.forEach(function(shape) {
				if (shape.id) baseIds[shape.id] = true;
			});
		});
		if (!confirmLostChangesIf(key, function(id) {
			return !baseIds[id] && !acceptedLostIds[id];
		}, function(overrides) {
			return language
				? "An element changed in "+ overrides +" is no longer in the base track. These changes will not be saved. Continue?"
				: "Un élément modifié dans "+ overrides +" n'existe plus dans le circuit de base. Ces modifications ne seront pas sauvegardées. Continuer ?";
		})) return false;
	}
	return true;
}
// Names up to 3 overrides, or the first 2 and how many others there are
function listOverrides(labels) {
	var names = labels.map(function(label) {
		return '"'+ label +'"';
	});
	if (names.length === 1) return names[0];
	var last = names.pop();
	if (names.length > 2) {
		last = (names.length - 1) + (language ? " other overrides":" autres modificateurs");
		names = names.slice(0,2);
	}
	return names.join(", ") + (language ? " and ":" et ") + last;
}
function confirmLostChangesIf(key,isLost,getMessage) {
	var labels = [], lostIds = [];
	for (var lapKey=1;lapKey<lapOverrides.length;lapKey++) {
		var modeData = lapOverrides[lapKey].modesData[key];
		if (!modeData.isPartial) continue;
		var ids = Object.keys(getChangesById(editorTools[key].partial.get_lists(modeData.data))).filter(isLost);
		if (!ids.length) continue;
		lostIds = lostIds.concat(ids);
		var $label = document.createElement("span");
		$label.innerHTML = getLapOverrideLabel(lapKey);
		labels.push($label.textContent);
	}
	if (!labels.length) return true;
	if (!confirm(getMessage(listOverrides(labels)))) return false;
	lostIds.forEach(function(id) {
		acceptedLostIds[id] = true;
	});
	return true;
}
// The changes are shown as they are stored: nothing to replay, so the undo history starts empty
function resumePartialShapes(self) {
	var shapes = self.get_shapes(self);
	var last = shapes[shapes.length-1];
	var extra = last ? getExtraForResume(last) : {};
	if (extra.pastedFrom) {
		shapes.pop();
		storeHistoryData(self.data);
		shapes.push(last);
	}
	renderShapes(self);
	if (extra.pastedFrom)
		handlePaste(null,last,extra, getShapeGestureOptions(self,{key:last,shape:last,status:"added"}));
}
function renderPartialStatus(view,status) {
	["base","edited","removed","added"].forEach(function(iStatus) {
		view.elt.classList[iStatus === status ? "add" : "remove"]("partial-"+iStatus);
	});
	// Relative to the page, which a style sheet can't do
	view.elt.style.fill = (status === "removed") ? "url(#partial-removed-fill)" : "";
	var base = view.item.base;
	if (status === "edited") {
		if (!view.ghost) {
			view.ghost = createShape(base);
			view.ghost.classList.add("partial-ghost","noclick");
			$editor.insertBefore(view.ghost,view.elt);
		}
		drawShape(base.type, view.ghost,base);
	}
	else if (view.ghost) {
		$editor.removeChild(view.ghost);
		delete view.ghost;
	}
}
function renderPartialCounts(items) {
	var $last;
	["added","edited","removed"].forEach(function(status) {
		var count = items.filter(function(item) {
			return item.status === status;
		}).length;
		var $count = document.getElementById("partial-count-"+status);
		$count.style.display = count ? "" : "none";
		$count.querySelector("span").innerText = count;
		$count.classList.remove("partial-count-next");
		if (count) {
			if ($last)
				$last.classList.add("partial-count-next");
			$last = $count;
		}
	});
	document.getElementById("partial-count-none").style.display = items.some(function(item) {
		return item.status !== "base";
	}) ? "none" : "";
}
function renderPartialOptions() {
	var self = editorTools[currentMode];
	var $options = document.getElementById("partial-options");
	if (!$options) return;
	var isPartial = isPartialMode();
	var isShown = !!self.partial && !!selectedLapOverride && lapOverrides[selectedLapOverride].modesData[currentMode].isSet;
	$options.style.display = isShown ? "block" : "none";
	document.getElementById("partial-changes").style.display = isPartial ? "block" : "none";
	document.getElementById("partial-preview").checked = false;
	previewPartialResult(false);
	if (!isShown) return;
	document.getElementById("partial-title").innerText = isPartial ? (language ? "Partial override" : "Modificateur partiel") : (language ? "Full replacement" : "Remplacement total");
	document.getElementById("partial-hidden-base").style.display = (isPartial && isReplacedByPreviousLap(currentMode)) ? "block" : "none";
}
// The overrides of the previous laps are still active: if one of them replaces all the shapes,
// the ones of the base track are not there to be changed
function isReplacedByPreviousLap(key) {
	if (lapOverrides[selectedLapOverride].lap === undefined) return false;
	for (var lapKey=1;lapKey<selectedLapOverride;lapKey++) {
		var modeData = lapOverrides[lapKey].modesData[key];
		if (lapOverrides[lapKey].lap !== undefined && modeData.isSet && !modeData.isPartial)
			return true;
	}
	return false;
}
function previewPartialResult(checked) {
	$editor.classList[checked ? "add" : "remove"]("partial-preview");
}
// The changes that an override makes, to use in another one
function getChangesCopy(lapKey,key) {
	var data = deepCopy(lapOverrides[lapKey].modesData[key].data);
	editorTools[key].partial.get_lists(data).forEach(function(shapes) {
		shapes.forEach(function(shape) {
			delete shape.id;
		});
	});
	return data;
}
// To compare what overrides contain. The ids of the shapes don't matter
function getShapesContent(lists) {
	var content = [];
	lists.forEach(function(shapes,i) {
		shapes.forEach(function(shape) {
			content.push([i, shape.baseId, (shape.type === "removed") ? null : shapeToData(shape), getShapeProps(shape)]);
		});
	});
	return content;
}
// Returns false if the user prefers to keep what the override contains
function changeModeOverride(isPartial,source) {
	var self = editorTools[currentMode];
	var get_lists = self.partial.get_lists;
	var isCurrent = (source === "current");
	var lapKey = isCurrent ? selectedLapOverride : +source;
	var data;
	if (source !== "")
		data = isPartial ? getChangesCopy(lapKey,currentMode) : getFullData(lapKey,currentMode);
	var oldContent = getShapesContent(get_lists(self.data));
	var newContent = data ? getShapesContent(get_lists(data)) : [];
	if (isPartial === isPartialMode() && JSON.stringify(oldContent) === JSON.stringify(newContent)) return true;
	if (!isCurrent && oldContent.length && !confirm(language
		? "The current changes in this override ("+ oldContent.length +") will be discarded. Continue?"
		: "Les changements en cours pour ce modificateur ("+ oldContent.length +") seront supprimés. Continuer ?"
	)) return false;
	initEditorTool(currentMode, selectedLapOverride, { isSet: true });
	var modeData = lapOverrides[selectedLapOverride].modesData[currentMode];
	if (isPartial)
		modeData.isPartial = true;
	if (data)
		self.data = modeData.data = data;
	selectMode(currentMode);
	changes = true;
	return true;
}
function clickShapeBuilder(self,point,extra) {
	// The outline that was being drawn makes way for the shape
	function addShape(outline,data) {
		$editor.removeChild(outline);
		self.get_shapes(self).push(data);
		renderShapes(self);
	}
	switch (self.state.shape) {
	case "rectangle":
		if (self.state.rectangle)
			appendRectangleBuilder(self,point);
		else if (!extra.oob)
			startRectangleBuilder(self,point, {on_apply:addShape});
		break;
	case "polygon":
		if (self.state.polygon)
			appendPolygonBuilder(self,point);
		else if (!extra.oob) {
			startPolygonBuilder(self,point, {
				on_apply: function(outline,points) {
					addShape(outline,{type:"polygon",points:points});
				}
			});
		}
		break;
	}
}
function moveShapeBuilder(self,point) {
	switch (self.state.shape) {
	case "rectangle":
		moveRectangleBuilder(self,point);
		break;
	case "polygon":
		movePolygonBuilder(self,point);
		break;
	}
}
// Adds existing shapes to get_shapes() and draws them. Each one is a step in the history, as if
// it had just been drawn: undoing right after opening a tool removes its last shape.
// on_resume(shape,iData) restores the fields that are not part of the geometry
function resumeShapes(self,shapes,on_resume) {
	var pasted;
	for (var i=0;i<shapes.length;i++) {
		var iData = shapes[i];
		self.state.shape = iData.type;
		var extra = getExtraForResume(iData);
		if (!canDrawShape(iData)) continue;
		storeHistoryData(self.data);
		var shape = shapeTypes[iData.type].geometry(iData);
		if (iData.id)
			shape.id = iData.id;
		self.get_shapes(self).push(shape);
		if (on_resume)
			on_resume(shape,iData);
		if (extra.pastedFrom)
			pasted = {shape:shape,extra:extra};
		// Hidden if another shape was being drawn
		$toolbox.classList.remove("hiddenbox");
	}
	renderShapes(self);
	if (pasted)
		handlePaste(null,pasted.shape,pasted.extra, getShapeGestureOptions(self,{key:pasted.shape,shape:pasted.shape}));
}
function canDrawShape(data) {
	return (data.type === "rectangle") || (data.type === "polygon" && data.points.length >= 3);
}
function createShape(data) {
	var elt;
	if (data.type === "polygon") {
		elt = createPolygonOutline();
		elt.setAttribute("stroke-width", 1);
	}
	else
		elt = createRectangle(data);
	drawShape(data.type, elt,data);
	return elt;
}
function getRectDataCp(origin,point) {
	var point2 = deepCopy(point);
	if (Math.abs(point.x-origin.x) < Math.abs(point.y-origin.y))
		point2.x = origin.x + (point.x>=origin.x ? 15:-15);
	else
		point2.y = origin.y + (point.y>=origin.y ? 15:-15);
	return getRectData(origin,point2);
}
function getRectDataOptions(origin,point,options) {
	if (options.cp)
		return getRectDataCp(origin,point);
	else
		return getRectData(origin,point);
}
function getCircleDataOptions(origin,point,options) {
	return {
		x: Math.round((origin.x+point.x)/2),
		y: Math.round((origin.y+point.y)/2),
		r: Math.round(Math.hypot(point.x-origin.x,point.y-origin.y)/2)
	};
}
function absolutizeData(data, options) {
	var origin = {x:data.x,y:data.y};
	var point = {x:data.x+data.w,y:data.y+data.h};
	var nData;
	switch (options.cap) {
	case "bounds":
		nData = getRectData(origin,point);
		capRectangle(nData,imgSize,options);
		break;
	default:
		origin = capPoint(origin);
		point = capPoint(point);
		nData = getRectData(origin,point);
		break;
	}
	applyObject(data,nData);
};
function applyObject(data, nData) {
	if ("x" in nData)
		data.x = nData.x;
	if ("y" in nData)
		data.y = nData.y;
	if ("w" in nData)
		data.w = nData.w;
	if ("h" in nData)
		data.h = nData.h;
	if ("r" in nData)
		data.r = nData.r;
}
function setRectanglePos(rectangle,data) {
	rectangle.setAttribute("x", data.x);
	rectangle.setAttribute("y", data.y);
}
function setRectangleBounds(rectangle,data) {
	drawShape("rectangle", rectangle,data);
}
function createPolygon(data,append) {
	var res = document.createElementNS(SVG, "polyline");
	setPolygonPoints(res,data,true);
	if (append !== false)
		$editor.appendChild(res);
	return res;
}
function movePolygonRelativeCenter(polygon,points,point,center) {
	for (var i=points.length-1;i>=0;i--) {
		points[i].x += point.x-center.x-points[0].x;
		points[i].y += point.y-center.y-points[0].y;
	}
	setPolygonPoints(polygon,points,true);
}
function setPolygonPoints(polygon,data,closed) {
	polygon.setAttribute("points", getPolylinePoints(data,closed));
}
function drawShape(type, elt,data) {
	setAttributes(elt, shapeTypes[type].attributes(data));
}
function setAttributes(elt,attributes) {
	for (var name in attributes) {
		var value = String(attributes[name]);
		if (elt.getAttribute(name) !== value)
			elt.setAttribute(name, value);
	}
}
function createPolyline(self,points, options) {
	options = options || {};
	self.state.lines = [];
	var shape = {nodes:self.state.nodes,lines:self.state.lines};
	function addPointInLine(e,i) {
		if (options.on_pre_edit && options.on_pre_edit(self,shape) === false) return;
		var nPoint = getEditorCoordsRounded(getPointerPos(e));
		self.state.nodes.splice(i+1,0,createPolygonNode(nPoint));
		var lines = self.state.lines;
		for (var j=0;j<lines.length;j++)
			$editor.removeChild(lines[j]);
		storeHistoryData(self.data);
		self.state.data.points.splice(i+1,0,nPoint);
		createPolyline(self,self.state.data.points, options);
		self.state.nodes[i+1].circle.onclick();
	}
	shape.addPoint = addPointInLine;
	function removeShape() {
		var lines = shape.lines;
		for (var j=0;j<lines.length;j++)
			$editor.removeChild(lines[j]);
		var nodes = shape.nodes;
		for (var j=0;j<nodes.length;j++) {
			$editor.removeChild(nodes[j].center);
			$editor.removeChild(nodes[j].circle);
		}
	}
	shape.remove = removeShape;
	var linesCount = options.closed === false ? points.length-1 : points.length;
	for (var i=0;i<linesCount;i++) {
		(function(i) {
			var point1 = points[i], point2 = points[(i+1)%points.length];
			var line = createLine(point1,point2,false);
			line.classList.add("bordered");
			line.classList.add("hover-toggle");
			line.style.cursor = "pointer";
			addZoomListener(line, function() {
				this.setAttribute("stroke-width", 4/zoomLevel);
			});
			line.onclick = function(e) {
				e.stopPropagation();
				addPointInLine(e,i);
			};
			line.oncontextmenu = function(e) {
				if (options.l_ctxmenu)
					options.l_ctxmenu(i,e,shape);
				else
					addPointInLine(e,i);
				return false;
			};
			$editor.insertBefore(line, self.state.nodes[0].circle);
			self.state.lines.push(line);
		})(i);
	}
	for (var i=0;i<shape.nodes.length;i++) {
		(function(i) {
			shape.nodes[i].circle.classList.add("hover-toggle");
			shape.nodes[i].circle.onclick = function(e) {
				if (options.on_pre_edit && options.on_pre_edit(self,shape) === false) return;
				if (e) e.stopPropagation();
				var mask = createRectangle({x:0,y:0,w:imgSize.w,h:imgSize.h});
				mask.setAttribute("class", "transparent");
				self.state.mask = mask;
				self.state.movingNode = i;
				self.state.onPostMove = options.on_post_edit;
				if (e) storeHistoryData(self.data);
				$toolbox.classList.add("hiddenbox");
			};
			shape.nodes[i].circle.oncontextmenu = function(e) {
				//alert(i);
				//return false;
				e.stopPropagation();
				var ctxMenuItems = [{
					text: (language ? "Move":"Déplacer"),
					click: function() {
						shape.nodes[i].circle.onclick(e);
					}
				}, {
					text: (language ? "Delete":"Supprimer"),
					click: function() {
						if (options.on_pre_edit && options.on_pre_edit(self,shape) === false) return;
						$editor.removeChild(shape.nodes[i].center);
						$editor.removeChild(shape.nodes[i].circle);
						shape.nodes.splice(i,1);
						var lines = shape.lines;
						for (var j=0;j<lines.length;j++)
							$editor.removeChild(lines[j]);
						storeHistoryData(self.data);
						self.state.data.points.splice(i,1);
						createPolyline(self,self.state.data.points, options);
						if (options.on_post_edit)
							options.on_post_edit(self);
					}
				}];
				if (options.ctxmenu) {
					var extraItems = options.ctxmenu(i, e, shape);
					for (var j=0;j<extraItems.length;j++)
						ctxMenuItems.push(extraItems[j]);
				}
				showContextMenu(e,ctxMenuItems);
				return false;
			};
		})(i);
	}
	return shape;
}
function setPointPos(point,data) {
	point.setAttribute("x", data.x);
	point.setAttribute("y", data.y);
}
function setCirclePos(circle,data) {
	circle.setAttribute("cx", data.x);
	circle.setAttribute("cy", data.y);
}
function setNodePos(point,data) {
	if (point.tagName == "circle")
		setCirclePos(point,data);
	else
		setPointPos(point,data);
}
function setBoxPos(point,data,size) {
	point.setAttribute("x", data.x-size.w/2);
	point.setAttribute("y", data.y-size.h/2);
}
function setBoxPosRound(point,data,size) {
	point.setAttribute("x", Math.round(data.x-size.w/2));
	point.setAttribute("y", Math.round(data.y-size.h/2));
}
function hideBox(box,boxSize) {
	setBoxPos(box,{x:-boxSize.w,y:-boxSize.h},boxSize);
}
function handleKeySortcuts(e) {
	var currentMasks = document.getElementsByClassName("editor-mask");
	if (currentMasks.length) {
		switch (e.keyCode) {
		case 27:
			var currentMasks = document.getElementsByClassName("editor-mask");
			if (currentMasks.length)
				currentMasks[currentMasks.length-1].close();
			break;
		case 83:
			if (e.ctrlKey || e.metaKey)
				e.preventDefault();
		}
	}
	else {
		switch (e.keyCode) {
		case 38:
			if (e.ctrlKey || e.metaKey) {
				e.preventDefault();
				zoomMore(true);
			}
			break;
		case 40:
			if (e.ctrlKey || e.metaKey) {
				e.preventDefault();
				zoomLess(true);
			}
			break;
		case 90:
			if (readOnly) break;
			
			if (e.ctrlKey || e.metaKey) {
				e.preventDefault();
				if (e.shiftKey)
					redo();
				else
					undo();
			}
			break;
		case 89:
			if (readOnly) break;
			
			if (e.ctrlKey || e.metaKey) {
				e.preventDefault();
				redo();
			}
			break;
		case 83:
			if (readOnly) break;
			
			if (e.ctrlKey || e.metaKey) {
				e.preventDefault();
				saveData();
			}
		}
	}
}
function handlePageExit() {
	if (changes && !readOnly)
		return language ? "Warning: unsaved data will be lost.":"Attention, Les données non sauvegardées seront perdues.";
}
function removeAllChildren(elt) {
	while (elt.lastChild)
		elt.removeChild(elt.lastChild);
}
function showContextMenu(e,elts,onHide) {
	var oContextmenu = document.getElementById("contextmenu");
	if (oContextmenu)
		oContextmenu.close();
	oContextmenu = createMask();
	if (onHide) {
		oContextmenu.close = function() {
			oContextmenu.defaultClose();
			onHide();
		};
	}
	oContextmenu.oncontextmenu = function() {
		oContextmenu.close();
		return false;
	};
	oContextmenu.id = "contextmenu";
	var oContextItems = document.createElement("div");
	oContextItems.style.left = (e.pageX+1)+"px";
	oContextItems.style.top = (e.pageY+1)+"px";
	oContextItems.onclick = function(e) {
		e.stopPropagation();
	}
	for (var i=0;i<elts.length;i++) {
		(function(elt) {
			var oContextItem = document.createElement("div");
			oContextItem.innerHTML = elt.text;
			if (elt.title) oContextItem.title = elt.title;
			if (elt.disabled) {
				oContextItem.style.cursor = "default";
				oContextItem.style.backgroundColor = (document.getElementById("theme-selector").getValue() === "dark") ? "#888" : "#EEE";
				oContextItem.style.opacity = 0.6;
			}
			else {
				oContextItem.onclick = function(e2) {
					oContextmenu.close();
					elt.click(e2);
				}
			}
			oContextItems.appendChild(oContextItem);
		})(elts[i]);
	}
	oContextmenu.appendChild(oContextItems);
}
function addContextMenuEvent(elt,elts) {
	elt.oncontextmenu = function(e) {
		return showContextOnElt(e,elt,elts);
	}
}
function showContextOnElt(e,elt,elts) {
	e.stopPropagation();
	elt.classList.add("highlight");
	showContextMenu(e,elts,function() {
		elt.classList.remove("highlight");
	});
	return false;
}
function createMask() {
	var res = document.createElement("div");
	res.className = "editor-mask";
	res.style.width = document.body.scrollWidth +"px";
	res.style.height = document.body.scrollHeight +"px";
	res.defaultClose = function() {
		document.body.removeChild(res);
		res.defaultClose = function(){};
		res.close = res.defaultClose;
	}
	res.close = res.defaultClose;
	res.clickable = true;
	res.onclick = function() {
		if (res.clickable)
			res.close();
	};
	res.oncontextmenu = function() {
		return false;
	};
	document.body.appendChild(res);
	if ("activeElement" in document)
	    document.activeElement.blur();
	return res;
}
function showToast(msg) {
	if (document.getElementById("editor-toast"))
		document.body.removeChild(document.getElementById("editor-toast"));
	var res = document.createElement("div");
	res.id = "editor-toast";
	res.innerHTML = msg;
	document.body.appendChild(res);
	setTimeout(function() {
		if (res.parentNode)
			document.body.removeChild(res);
	}, 4000);
	return res;
}
var isRotateMsgRead = false;
function rotateHintBuilder() {
	var $toastMsg;
	function handleRotateHint(e) {
		if (e.shiftKey) {
			if ($toastMsg) {
				removeRotateHint();
				isRotateMsgRead = true;
			}
		}
		else if (!$toastMsg && !isRotateMsgRead) {
			$toastMsg = showToast(language ? "Hold shift to rotate by a right angle" : "Maintenir shift pour pivoter d'un angle droit");
			$toastMsg.addEventListener("click", function(e) {
				e.stopPropagation();
				removeRotateHint();
				isRotateMsgRead = true;
			});
		}
	}
	function removeRotateHint() {
		if ($toastMsg && $toastMsg.parentNode) {
			document.body.removeChild($toastMsg);
			$toastMsg = undefined;
		}
	}

	return {
		handleRotate: handleRotateHint,
		remove: removeRotateHint
	}
}
function removeFromArray(arr,elt) {
	var id = arr.indexOf(elt);
	if (-1 !== id) {
		arr.splice(id,1);
		return true;
	}
	return false;
}
var hpTypes = ["herbe","eau","glace","choco"];
function boostSizeChanged() {
	var editorTool = editorTools[currentMode];
	if (editorTool.state.shape !== "box") return;
	var boxSize = {w:+document.getElementById("boost-w").value,h:+document.getElementById("boost-h").value};
	if (!(boxSize.w > 0)) {
		boxSize.w = editorTool.state.boxSize.w;
		document.getElementById("boost-w").value = boxSize.w;
	}
	if (!(boxSize.h > 0)) {
		boxSize.h = editorTool.state.boxSize.h;
		document.getElementById("boost-h").value = boxSize.h;
	}
	updateBoxSize(editorTool.state.point,boxSize);
	editorTool.state.boxSize = boxSize;
}
function boostTypeChanged(type) {
	var $boostSize = document.getElementById("boosts-size");
	if (type === "box")
		$boostSize.style.display = "";
	else
		$boostSize.style.display = "none";
}
function initTrajectOptions() {
	document.getElementById("traject-menu").style.display = "block";
	document.getElementById("traject-more").style.display = "none";
	document.getElementById("traject-copy").style.display = "none";
	document.getElementById("traject-less").style.display = "none";
}
function getTrajectData(editorTool,key) {
	var editorTool = editorTools[currentMode];
	switch (key) {
		case "aipoints":
			return editorTool.data;
		case "bus":
			return editorTool.data.extra.truck.route;
		case "items":
			return editorTool.data.extra.arme.route;
	}
}
function getTrajectSelector(key) {
	switch (key) {
		case "aipoints":
			return document.getElementById("traject");
		case "bus":
			return document.getElementById("decor-bus-traject");
		case "items":
			return document.getElementById("items-traject");
	}
}
function isLastCpuRoute(routes, index) {
	return routeGroup(routes[index]) === 0 && !routes.some(function(route, i) {
		return i !== index && routeGroup(route) === 0;
	});
}
function showTrajectOptions(key) {
	var $trajectOptions = document.getElementById("traject-options");
	document.body.removeChild($trajectOptions);
	var $mask = createMask();
	$mask.id = "mask-traject";
	$mask.classList.add("mask-dark");
	$mask.appendChild($trajectOptions);
	$trajectOptions.classList.add("fs-shown");
	var $trajectSpecific = $trajectOptions.querySelectorAll(".traject-specific");
	for (var i=0;i<$trajectSpecific.length;i++)
		$trajectSpecific[i].style.display = "none";
	$trajectSpecific = $trajectOptions.querySelectorAll(".traject-specific-"+key);
	for (var i=0;i<$trajectSpecific.length;i++)
		$trajectSpecific[i].style.display = "block";
	$mask.close = function() {
		$mask.removeChild($trajectOptions);
		$trajectOptions.classList.remove("fs-shown");
		document.body.appendChild($trajectOptions);
		this.defaultClose();
	};
	$trajectOptions.dataset.key = key;
	var editorTool = editorTools[currentMode];
	var trajectData = getTrajectData(editorTool,key);
	var maxCp = trajectData.length;
	initTrajectOptions();
	var minTrajects = 1;
	if (key === 'items') minTrajects = 0;
	document.getElementById("traject-btn-copy").style.display = (maxCp>1) ? "block":"none";
	document.getElementById("traject-btn-remove").style.display = (maxCp>minTrajects) ? "block":"none";
	var $editType = document.getElementById("traject-edit-type");
	if ($editType)
		$editType.style.display = key === "aipoints" && !isLastCpuRoute(trajectData, editorTool.state.traject) ? "block" : "none";
	getTrajectSelector(key).selectedIndex = editorTool.state.traject;
}
function closeTrajectOptions() {
	pendingTrajectCallback = null;
	var $mask = document.getElementById('mask-traject');
	if ($mask)
		$mask.close();
}
var pendingTrajectCallback = null;
function showTrajectAdd(editType) {
	var key = document.getElementById("traject-options").dataset.key;
	document.getElementById("traject-menu").style.display = "none";
	document.getElementById("traject-more").style.display = "block";
	var $trajectList = document.getElementById("traject-more-list");
	var editorTool = editorTools[currentMode];
	var allCp = getTrajectData(editorTool,key);
	$trajectList.innerHTML = "";
	var $noTraject = document.createElement("option");
	$noTraject.value = -1;
	$noTraject.innerHTML = language ? 'Empty route':'Trajet vide';
	$trajectList.appendChild($noTraject);
	var routeLabels = getRouteLabels(allCp);
	for (var i=0;i<routeLabels.length;i++) {
		var $iTraject = document.createElement("option");
		$iTraject.value = i;
		$iTraject.innerHTML = routeLabels[i];
		$trajectList.appendChild($iTraject);
	}
	if (key === "items" && !routeLabels.length) {
		addTraject();
		return;
	}
	if (!isBattle) {
		var isAi = key === "aipoints";
		var current = isAi && allCp[editorTool.state.traject] || {};
		document.getElementById("traject-source").hidden = !!editType;
		document.getElementById("traject-add-title").hidden = !!editType;
		document.getElementById("traject-edit-title").hidden = !editType;
		document.getElementById("traject-advanced-options").style.display = isAi ? "" : "none";
		document.getElementById("traject-bill").checked = !!current.bill;
		document.getElementById("traject-red-shell").checked = current.redShell;
		document.getElementById("traject-blue-shell").checked = current.blueShell;
		if (isAi)
			$trajectList.selectedIndex = editorTool.state.traject+1;
	}
}
// Keep the Bullet Bill and shell groups contiguous, with shared routes in their overlap.
function routeGroup(route) {
	var hasShell = route.redShell || route.blueShell;
	if (route.bill) return hasShell ? 2 : 1;
	return hasShell ? 3 : 0;
}
function addTraject() {
	var key = document.getElementById("traject-options").dataset.key;
	var editorTool = editorTools[currentMode];
	var trajectData = getTrajectData(editorTool,key);
	var isAi = key === "aipoints" && !isBattle;
	var editType = isAi && document.getElementById("traject-source").hidden;
	var source = +document.getElementById("traject-more-list").value;
	var flags = isAi && {
		bill: document.getElementById("traject-bill").checked,
		redShell: document.getElementById("traject-red-shell").checked,
		blueShell: document.getElementById("traject-blue-shell").checked
	};
	var newTraject;
	if (editType) {
		var current = trajectData[editorTool.state.traject];
		if (current.bill === flags.bill && current.redShell === flags.redShell && current.blueShell === flags.blueShell) {
			closeTrajectOptions();
			return;
		}
		newTraject = trajectData.splice(editorTool.state.traject,1)[0];
	}
	else if (source !== -1)
		newTraject = deepCopy(trajectData[source]);
	else
		newTraject = { points:[], closed:false };

	var newTrajectIndex = trajectData.length;
	if (isAi) {
		Object.assign(newTraject, flags);
		newTrajectIndex = trajectData.findIndex(function(route) {
			return routeGroup(route) > routeGroup(newTraject);
		});
		if (newTrajectIndex === -1)
			newTrajectIndex = trajectData.length;
	}
	trajectData.splice(newTrajectIndex,0,newTraject);
	var $trajectSelector = getTrajectSelector(key);
	if (!editType)
		$trajectSelector.insertBefore(document.createElement("option"), $trajectSelector.lastChild);
	var routeLabels = getRouteLabels(trajectData);
	for (var i=0;i<routeLabels.length;i++) {
		$trajectSelector.options[i].value = i;
		$trajectSelector.options[i].textContent = routeLabels[i];
	}
	$trajectSelector.selectedIndex = newTrajectIndex;
	if (pendingTrajectCallback) {
		var cb = pendingTrajectCallback;
		pendingTrajectCallback = null;
		cb(newTrajectIndex);
	}
	selectMode(currentMode);
	closeTrajectOptions();
	changes = true;
}
function showTrajectCopy() {
	var key = document.getElementById("traject-options").dataset.key;
	document.getElementById("traject-menu").style.display = "none";
	document.getElementById("traject-copy").style.display = "block";
	var $trajectFrom = document.getElementById("copyFrom");
	var $trajectTo = document.getElementById("copyTo");
	var editorTool = editorTools[currentMode];
	var allCp = getTrajectData(editorTool,key);
	$trajectFrom.innerHTML = "";
	$trajectTo.innerHTML = "";
	var routeLabels = getRouteLabels(allCp);
	for (var i=0;i<routeLabels.length;i++) {
		var $iTraject = document.createElement("option");
		$iTraject.value = i;
		$iTraject.innerHTML = routeLabels[i];
		$trajectFrom.appendChild($iTraject);
		var $iTraject = document.createElement("option");
		$iTraject.value = i;
		$iTraject.innerHTML = routeLabels[i];
		$trajectTo.appendChild($iTraject);
	}
	$trajectFrom.selectedIndex = 0;
	$trajectTo.selectedIndex = 1;
}
function copyTraject() {
	var $trajectFrom = document.getElementById("copyFrom");
	var $trajectTo = document.getElementById("copyTo");
	var m1 = +$trajectFrom.value;
	var m2 = +$trajectTo.value;
	if (m1 != m2) {
		var key = document.getElementById("traject-options").dataset.key;
		var editorTool = editorTools[currentMode];
		var trajectData = getTrajectData(editorTool,key);
		var destination = trajectData[m2];
		trajectData[m2] = deepCopy(trajectData[m1]);
		if (key === "aipoints")
			Object.assign(trajectData[m2], routeFlags(destination));
		selectMode(currentMode);
		changes = true;
	}
	closeTrajectOptions();
}
function showTrajectRemove() {
	var key = document.getElementById("traject-options").dataset.key;
	document.getElementById("traject-menu").style.display = "none";
	document.getElementById("traject-less").style.display = "block";
	var $trajectList = document.getElementById("traject-less-list");
	var editorTool = editorTools[currentMode];
	var allCp = getTrajectData(editorTool,key);
	$trajectList.innerHTML = "";
	var routeLabels = getRouteLabels(allCp);
	for (var i=0;i<routeLabels.length;i++) {
		var $iTraject = document.createElement("option");
		$iTraject.value = i;
		$iTraject.innerHTML = routeLabels[i];
		$iTraject.disabled = key === "aipoints" && isLastCpuRoute(allCp, i);
		$trajectList.appendChild($iTraject);
	}
	$trajectList.selectedIndex = editorTool.state.traject;
	if ($trajectList.selectedIndex >= 0 && $trajectList.options[$trajectList.selectedIndex].disabled)
		$trajectList.selectedIndex = 1;
}
function removeTraject() {
	var key = document.getElementById("traject-options").dataset.key;
	var $trajectList = document.getElementById("traject-less-list");
	var trajectVal = +$trajectList.value;
	var editorTool = editorTools[currentMode];
	var trajectData = getTrajectData(editorTool,key);
	var maxCp = trajectData.length;
	if (key === "aipoints" && isLastCpuRoute(trajectData, trajectVal)) return;
	trajectData.splice(trajectVal,1);
	switch (key) {
	case "bus":
		for (var type in editorTool.data.decors) {
			if (getActualDecorType(type) === "truck") {
				var selfData = editorTool.data.decors[type];
				for (var i=0;i<selfData.length;i++) {
					var decor = selfData[i];
					if (decor.traject >= trajectVal) {
						decor.traject--;
						if (decor.traject < 0)
							decor.traject = 0;
					}
				}
			}
		}
		break;
	case "items":
		var points = editorTool.data.points;
		for (var i=0;i<points.length;i++) {
			var point = points[i];
			if (point.traject != null) {
				if (point.traject === trajectVal) {
					delete point.traject;
					delete point.speed;
				}
				else if (point.traject > trajectVal)
					point.traject--;
			}
		}
		break;
	}
	var $trajectSelector = getTrajectSelector(key);
	$trajectSelector.removeChild($trajectSelector.childNodes[maxCp-1]);
	if (trajectVal <= editorTool.state.traject) {
		editorTool.state.traject--;
		$trajectSelector.selectedIndex = Math.max(0,editorTool.state.traject);
	}
	var routeLabels = getRouteLabels(trajectData);
	for (var i=0;i<routeLabels.length;i++)
		$trajectSelector.childNodes[i].innerHTML = routeLabels[i];
	selectMode(currentMode);
	closeTrajectOptions();
	changes = true;
}
function getRouteName(route) {
	if (!route || (!route.bill && !route.redShell && !route.blueShell))
		return language ? 'Route' : 'Trajet';
	if (!route.redShell && !route.blueShell) return 'Bill';

	var shell;
	if (route.redShell && route.blueShell)
		shell = language ? 'Shell' : 'Carapace';
	else if (route.redShell)
		shell = language ? 'Red' : 'Rouge';
	else
		shell = language ? 'Blue' : 'Bleue';
	return route.bill ? 'Bill + ' + shell : shell;
}
function getRouteLabels(aTrajects) {
	var counts = {};
	return aTrajects.map(function(route) {
		var name = getRouteName(route);
		counts[name] = (counts[name] || 0) + 1;
		return name + ' ' + counts[name];
	});
}
function getLapOverrideLabel(lapId) {
	var lapOverride = lapOverrides[lapId];
	return formatLapOverride(lapOverride);
}
function escapeHtml(str) {
	return String(str).replace(/[&<>"']/g, function(c) {
		return { "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c];
	});
}
function getChallengeDisplayName(challengeId) {
	if (typeof circuitChallenges !== "undefined") {
		for (var i=0;i<circuitChallenges.length;i++) {
			if (circuitChallenges[i].id === challengeId) {
				if (circuitChallenges[i].name)
					return circuitChallenges[i].name;
				if (circuitChallenges[i].description)
					return circuitChallenges[i].description;
				break;
			}
		}
	}
	return "#"+ challengeId;
}
function formatLapOverride(lapOverride) {
	var lapNumber = lapOverride.lap, lapCheckpoint = lapOverride.checkpoint;
	if (lapNumber !== undefined) {
		if (isBattle)
			return language ? "Default" : "Défaut";
		lapNumber++;
		if (lapCheckpoint !== undefined) {
			lapCheckpoint++;
			lapNumber = lapNumber + "-" + lapCheckpoint;
			return language ? "CP "+ lapNumber : "CP "+ lapNumber;
		}
		return language ? "Lap "+ lapNumber : "Tour "+ lapNumber;
	}
	if (lapOverride.challenge !== undefined) {
		return (language ? "Challenge: " : "Défi : ") + escapeHtml(getChallengeDisplayName(lapOverride.challenge));
	}
	if (lapOverride.time !== undefined)
		return formatTimer(lapOverride.time);
	if (lapOverride.zone !== undefined) {
		var zoneNumber = 0;
		for (var lapKey=0;lapKey<lapOverrides.length;lapKey++) {
			var lapOverride2 = lapOverrides[lapKey];
			if (lapOverride2.zone) {
				zoneNumber++;
				if (lapOverride2.zone === lapOverride.zone)
					break;
			}
		}
		return language ? "Zone "+ zoneNumber : "Zone "+ zoneNumber;
	}
}
function showOffroadTransfer() {
	var $offroadOptions = document.getElementById("offroad-transfer");
	document.body.removeChild($offroadOptions);
	var $mask = createMask();
	$mask.id = "mask-transfer";
	$mask.classList.add("mask-dark");
	$mask.appendChild($offroadOptions);
	$offroadOptions.classList.add("fs-shown");
	$mask.close = function() {
		$mask.removeChild($offroadOptions);
		$offroadOptions.classList.remove("fs-shown");
		document.body.appendChild($offroadOptions);
		this.defaultClose();
	};
	var editorTool = editorTools[currentMode];
	document.getElementById("offroad-type").selectedIndex = editorTool.state.type;
	refreshOffroadTransferOptions(editorTool);
}
function refreshOffroadTransferOptions(editorTool) {
	var profiles = customOffroadProfiles;
	var ids = ["transferFrom", "transferTo"];
	for (var k=0;k<ids.length;k++) {
		var $select = document.getElementById(ids[k]);
		if (!$select) continue;
		var existing = $select.querySelectorAll('option.custom-offroad-option');
		for (var i=0;i<existing.length;i++)
			existing[i].parentNode.removeChild(existing[i]);
		for (var i=0;i<profiles.length;i++) {
			var opt = document.createElement("option");
			opt.value = String(hpTypes.length + i);
			opt.className = "custom-offroad-option";
			opt.textContent = profiles[i].name;
			$select.appendChild(opt);
		}
	}
}
function transferOffroad() {
	var transferFrom = +document.getElementById('transferFrom').value,
	transferTo = +document.getElementById('transferTo').value;
	if (transferFrom != transferTo) {
		var editorTool = editorTools[currentMode];
		var hpFrom = editorTool.data[transferFrom];
		var hpTo = editorTool.data[transferTo];
		if (isPartialMode())
			transferPartialOffroad(editorTool, transferFrom,transferTo);
		else {
			for (var i=0;i<hpFrom.length;i++)
				hpTo.push(deepCopy(hpFrom[i]));
			hpFrom.length = 0;
		}
		selectMode(currentMode);
	}
	closeTransferOffroad();
}
// The shapes of the base track keep their type: they are removed, and added to the other one
function transferPartialOffroad(self,from,to) {
	getPartialItems(self.data, getBaseLists(self,currentMode), from).forEach(function(item) {
		if (item.status === "removed") return;
		var shape = deepCopy(item.shape);
		delete shape.id;
		delete shape.baseId;
		if (item.base) {
			removeChange(self,item.base);
			self.data[from].push({type:"removed",baseId:getShapeId(item.base)});
		}
		else
			removeFromArray(self.data[from],item.shape);
		self.data[to].push(shape);
	});
}
function closeTransferOffroad() {
	document.getElementById('mask-transfer').close();
}
var customOffroadLibrary = [];
var customOffroadProfiles = [];
// The off-road data of every override has one list per type, custom ones included
function addMissingOffroadLists(data) {
	while (data.length < hpTypes.length + customOffroadProfiles.length)
		data.push([]);
}
function addCustomOffroadProfile(profile) {
	customOffroadProfiles.push(profile);
	addMissingOffroadLists(editorTools.offroad.data);
	lapOverrides.forEach(function(lapOverride) {
		addMissingOffroadLists(lapOverride.modesData.offroad.data);
	});
	addCustomOffroadOption(customOffroadProfiles.length-1, profile.name);
}
var customOffroadFormMode = "new";
var customOffroadEditingId = null;
function showCustomOffroadProfile() {
	var editorTool = editorTools.offroad;
	document.getElementById("offroad-type").selectedIndex = editorTool.state.type;
	var $modal = document.getElementById("custom-offroad-profile");
	if ($modal.parentNode) $modal.parentNode.removeChild($modal);
	var $mask = createMask();
	$mask.id = "mask-custom-offroad";
	$mask.classList.add("mask-dark");
	$mask.appendChild($modal);
	$modal.classList.add("fs-shown");
	$mask.close = function() {
		$mask.removeChild($modal);
		$modal.classList.remove("fs-shown");
		document.body.appendChild($modal);
		this.defaultClose();
	};
	$modal.classList.remove("custom-offroad-profile-form-shown");
	loadCustomOffroadLibrary();
}
function loadCustomOffroadLibrary() {
	fetch("api/listOffroadProfiles.php", {credentials:"same-origin"})
		.then(function(r) { return r.json(); })
		.then(function(list) {
			customOffroadLibrary = Array.isArray(list) ? list : [];
			refreshCustomOffroadLibraryList();
		})
		.catch(function() {
			customOffroadLibrary = [];
			refreshCustomOffroadLibraryList();
		});
}
function refreshCustomOffroadLibraryList() {
	var $list = document.getElementById("custom-offroad-profile-list");
	if (!$list) return;
	$list.innerHTML = "";
	for (var i=0;i<customOffroadLibrary.length;i++) {
		(function(entry) {
			var $li = document.createElement("li");
			$li.className = "custom-offroad-profile-item";
			$li.onclick = function() { selectLibraryOffroadProfile(entry.id); };
			var $name = document.createElement("span");
			$name.className = "custom-offroad-profile-item-name";
			$name.textContent = entry.name;
			var $edit = document.createElement("a");
			$edit.className = "custom-offroad-profile-item-edit";
			$edit.href = "javascript:void(0)";
			$edit.title = language ? "Edit" : "Modifier";
			$edit.innerHTML = "&#9998;";
			$edit.onclick = function(ev) { ev.stopPropagation(); editLibraryOffroadProfile(entry.id); };
			var $del = document.createElement("a");
			$del.className = "custom-offroad-profile-item-delete";
			$del.href = "javascript:void(0)";
			$del.title = language ? "Delete" : "Supprimer";
			$del.innerHTML = "&times;";
			$del.onclick = function(ev) { ev.stopPropagation(); deleteLibraryOffroadProfile(entry.id); };
			$li.appendChild($name);
			$li.appendChild($edit);
			$li.appendChild($del);
			$list.appendChild($li);
		})(customOffroadLibrary[i]);
	}
	var $empty = document.getElementById("custom-offroad-profile-empty");
	if ($empty) $empty.style.display = customOffroadLibrary.length ? "none" : "";
}
function showSelectCustomOffroadProfile() {
	var $modal = document.getElementById("custom-offroad-profile");
	$modal.classList.remove("custom-offroad-profile-form-shown");
}
function showNewCustomOffroadProfile() {
	customOffroadFormMode = "new";
	customOffroadEditingId = null;
	var $modal = document.getElementById("custom-offroad-profile");
	$modal.classList.add("custom-offroad-profile-form-shown");
	$modal.classList.remove("custom-offroad-profile-update");
	document.getElementById("custom-offroad-name").value = "";
	document.getElementById("custom-offroad-strength").value = "0.5";
	document.getElementById("custom-offroad-strength-value").textContent = "0.50";
	document.getElementById("custom-offroad-slippery").checked = false;
	document.getElementById("custom-offroad-slippery-factor").value = "0.5";
	document.getElementById("custom-offroad-slippery-factor-value").textContent = "0.50";
	document.getElementById("custom-offroad-slippery-factor-row").style.display = "none";
	document.getElementById("custom-offroad-drifting").checked = false;
	document.getElementById("custom-offroad-bill-boost").checked = true;
	document.getElementById("custom-offroad-affect-invincible").checked = false;
	document.getElementById("custom-offroad-name").focus();
}
function libraryEntryById(id) {
	for (var i=0;i<customOffroadLibrary.length;i++) {
		if (customOffroadLibrary[i].id === id) return customOffroadLibrary[i];
	}
	return null;
}
function hydrateCustomOffroadProfile(profileIdx, id) {
	xhr("getOffroadProfile.php?id="+id, null, function(res) {
		var entry;
		try { entry = JSON.parse(res); } catch (e) { entry = null; }
		var profile = customOffroadProfiles[profileIdx];
		if (!profile || profile.id !== id) return true;
		if (entry && entry.profile) {
			var refreshed = profileFromLibraryEntry(entry);
			customOffroadProfiles[profileIdx] = refreshed;
			var $select = document.getElementById("offroad-type");
			if ($select) {
				var dataIdx = hpTypes.length + profileIdx;
				var opt = $select.querySelector('option[value="'+dataIdx+'"]');
				if (opt) opt.textContent = refreshed.name;
			}
		}
		else {
			profile.name = (language ? "<Deleted profile>" : "<Profil supprimé>");
			var $select2 = document.getElementById("offroad-type");
			if ($select2) {
				var dataIdx2 = hpTypes.length + profileIdx;
				var opt2 = $select2.querySelector('option[value="'+dataIdx2+'"]');
				if (opt2) opt2.textContent = profile.name;
			}
		}
		return true;
	});
}
function editLibraryOffroadProfile(id) {
	var entry = libraryEntryById(id);
	if (!entry) return;
	customOffroadFormMode = "update";
	customOffroadEditingId = entry.id;
	var $modal = document.getElementById("custom-offroad-profile");
	$modal.classList.add("custom-offroad-profile-form-shown");
	$modal.classList.add("custom-offroad-profile-update");
	var profile = entry.profile || {};
	document.getElementById("custom-offroad-name").value = entry.name || "";
	var strength = (profile.strength != null) ? profile.strength : 0.5;
	document.getElementById("custom-offroad-strength").value = strength;
	document.getElementById("custom-offroad-strength-value").textContent = parseFloat(strength).toFixed(2);
	var slippery = !!profile.slippery;
	document.getElementById("custom-offroad-slippery").checked = slippery;
	var sf = (profile.slipperyFactor != null) ? profile.slipperyFactor : 0.5;
	document.getElementById("custom-offroad-slippery-factor").value = sf;
	document.getElementById("custom-offroad-slippery-factor-value").textContent = parseFloat(sf).toFixed(2);
	document.getElementById("custom-offroad-slippery-factor-row").style.display = slippery ? "" : "none";
	document.getElementById("custom-offroad-drifting").checked = !!profile.drifting;
	document.getElementById("custom-offroad-bill-boost").checked = (profile.billBoost !== false);
	document.getElementById("custom-offroad-affect-invincible").checked = !!profile.affectsInvincible;
}
function selectLibraryOffroadProfile(id) {
	var entry = libraryEntryById(id);
	if (!entry) return;
	useCustomOffroadProfile(entry);
	closeCustomOffroadProfile();
}
function useCustomOffroadProfile(entry) {
	var existingIdx = -1;
	for (var i=0;i<customOffroadProfiles.length;i++) {
		if (customOffroadProfiles[i].id && customOffroadProfiles[i].id === entry.id) {
			existingIdx = i;
			break;
		}
	}
	if (existingIdx < 0) {
		existingIdx = customOffroadProfiles.length;
		addCustomOffroadProfile(profileFromLibraryEntry(entry));
	}
	activateCustomOffroadProfile(existingIdx);
}
function profileFromLibraryEntry(entry) {
	var p = entry.profile || {};
	var profile = {
		id: entry.id,
		name: entry.name,
		strength: (p.strength != null) ? p.strength : 0.5,
		slippery: !!p.slippery,
		drifting: !!p.drifting,
		billBoost: (p.billBoost !== false),
		affectsInvincible: !!p.affectsInvincible
	};
	if (profile.slippery)
		profile.slipperyFactor = (p.slipperyFactor != null) ? p.slipperyFactor : 0.5;
	return profile;
}
function activateCustomOffroadProfile(profileIdx) {
	var dataIdx = hpTypes.length + profileIdx;
	document.getElementById("offroad-type").value = String(dataIdx);
	selectMode(currentMode);
}
function submitCustomOffroadProfileForm() {
	var name = document.getElementById("custom-offroad-name").value.replace(/^\s+|\s+$/g,"");
	if (!name) {
		alert(language ? "Please enter a profile name." : "Veuillez entrer un nom de profil.");
		return;
	}
	var strength = +document.getElementById("custom-offroad-strength").value;
	var slippery = document.getElementById("custom-offroad-slippery").checked;
	var slipperyFactor = +document.getElementById("custom-offroad-slippery-factor").value;
	var drifting = document.getElementById("custom-offroad-drifting").checked;
	var billBoost = document.getElementById("custom-offroad-bill-boost").checked;
	var affectsInvincible = document.getElementById("custom-offroad-affect-invincible").checked;
	var body = {
		name: name,
		strength: strength,
		slippery: slippery,
		drifting: drifting,
		billBoost: billBoost,
		affectsInvincible: affectsInvincible
	};
	if (slippery)
		body.slipperyFactor = slipperyFactor;
	if (customOffroadFormMode === "update" && customOffroadEditingId)
		body.id = customOffroadEditingId;
	fetch("api/saveOffroadProfile.php", {
		method: "POST",
		credentials: "same-origin",
		headers: {"Content-Type": "application/json"},
		body: JSON.stringify(body)
	})
	.then(function(r) { return r.json(); })
	.then(function(res) {
		if (!res || res.error) {
			alert(language ? "Could not save profile." : "Impossible d'enregistrer le profil.");
			return;
		}
		var entry = {id: res.id, name: res.name, profile: res.profile};
		var existing = -1;
		for (var i=0;i<customOffroadLibrary.length;i++) {
			if (customOffroadLibrary[i].id === entry.id) { existing = i; break; }
		}
		if (existing >= 0) customOffroadLibrary[existing] = entry;
		else customOffroadLibrary.push(entry);
		refreshCustomOffroadLibraryList();
		if (customOffroadFormMode === "update")
			updateCircuitProfileFromLibrary(entry);
		useCustomOffroadProfile(entry);
		closeCustomOffroadProfile();
	})
	.catch(function() {
		alert(language ? "Could not save profile." : "Impossible d'enregistrer le profil.");
	});
}
function updateCircuitProfileFromLibrary(entry) {
	for (var i=0;i<customOffroadProfiles.length;i++) {
		if (customOffroadProfiles[i].id === entry.id) {
			var refreshed = profileFromLibraryEntry(entry);
			customOffroadProfiles[i] = refreshed;
			var $select = document.getElementById("offroad-type");
			if ($select) {
				var dataIdx = hpTypes.length + i;
				var opt = $select.querySelector('option[value="'+dataIdx+'"]');
				if (opt) opt.textContent = refreshed.name;
			}
			break;
		}
	}
}
function deleteLibraryOffroadProfile(id) {
	var entry = libraryEntryById(id);
	if (!entry) return;
	if (!confirm((language ? "Delete profile \"" : "Supprimer le profil \"") + entry.name + "\"?")) return;
	fetch("api/deleteOffroadProfile.php", {
		method: "POST",
		credentials: "same-origin",
		headers: {"Content-Type": "application/json"},
		body: JSON.stringify({id: id})
	})
	.then(function(r) { return r.json(); })
	.then(function(res) {
		if (!res || res.error) {
			alert(language ? "Could not delete profile." : "Impossible de supprimer le profil.");
			return;
		}
		for (var i=0;i<customOffroadLibrary.length;i++) {
			if (customOffroadLibrary[i].id === id) {
				customOffroadLibrary.splice(i, 1);
				break;
			}
		}
		refreshCustomOffroadLibraryList();
	})
	.catch(function() {
		alert(language ? "Could not delete profile." : "Impossible de supprimer le profil.");
	});
}
function backCustomOffroadProfileForm() {
	showSelectCustomOffroadProfile();
}
function addCustomOffroadOption(profileIdx, name) {
	var $select = document.getElementById("offroad-type");
	if (!$select) return;
	var dataIdx = hpTypes.length + profileIdx;
	for (var i=0;i<$select.options.length;i++) {
		if ($select.options[i].value === String(dataIdx)) {
			$select.removeChild($select.options[i]);
			break;
		}
	}
	var opt = document.createElement("option");
	opt.value = String(dataIdx);
	opt.className = "custom-offroad-option";
	opt.textContent = name;
	var customOpt = $select.querySelector('option[value="-2"]');
	if (customOpt)
		$select.insertBefore(opt, customOpt);
	else
		$select.appendChild(opt);
}
function closeCustomOffroadProfile() {
	var $mask = document.getElementById("mask-custom-offroad");
	if ($mask) $mask.close();
}
function toggleCustomOffroadSlippery(checked) {
	document.getElementById("custom-offroad-slippery-factor-row").style.display = checked ? "" : "none";
}
function updateCustomOffroadSliderLabel(slider, valueId) {
	var v = parseFloat(slider.value);
	document.getElementById(valueId).textContent = v.toFixed(2);
}
function updateLapsCounter() {
	var editorTool = editorTools[currentMode];
	document.getElementById("checkpoints-nblaps").innerHTML = (editorTool.data.type?(language?"Sections:":"Sections :"):(language?"Laps:":"Tours :")) +" "+ editorTool.data.nb;
}
function showLapOverrideOptions() {
	var $lapOverrideOptions = document.getElementById("lapoverride-options");
	document.body.removeChild($lapOverrideOptions);
	var $mask = createMask();
	$mask.id = "mask-overrides";
	$mask.classList.add("mask-dark");
	$mask.appendChild($lapOverrideOptions);
	$lapOverrideOptions.classList.add("fs-shown");
	$mask.close = function() {
		$mask.removeChild($lapOverrideOptions);
		$lapOverrideOptions.classList.remove("fs-shown");
		document.body.appendChild($lapOverrideOptions);
		this.defaultClose();
	};
	initLapOverrideOptions();
}
function closeLapOverrideOptions() {
	var $mask = document.getElementById('mask-overrides');
	if ($mask)
		$mask.close();
}
function initLapOverrideOptions() {
	document.getElementById("lapoverride-menu").style.display = "block";
	document.getElementById("lapoverride-more").style.display = "none";
	document.getElementById("lapoverride-less").style.display = "none";
	document.getElementById("lapoverride-copy").style.display = "none";
	document.getElementById("lapoverride-reorder").style.display = "none";
	document.getElementById("lapoverride-btn-add").style.display = "block";
	document.getElementById("lapoverride-btn-edit").style.display = (lapOverrides.length > 1) ? "block" : "none";
	document.getElementById("lapoverride-btn-copy").style.display = (lapOverrides.length > 1) ? "block" : "none";
	var reorderableCount = lapOverrides.filter(function(o) { return o.lap === undefined && o !== lapOverrides[0]; }).length;
	document.getElementById("lapoverride-btn-reorder").style.display = (reorderableCount > 1) ? "block" : "none";
	document.getElementById("lapoverride-btn-remove").style.display = (lapOverrides.length > 1) ? "block" : "none";
}
function initModeOverrideOptions() {
	storeCurrentLapOverride();
	var isChanging = isModeOverrideSet();
	document.getElementById("modeoverride-options").classList[isChanging ? "add" : "remove"]("modeoverride-mode-change");
	var $mode = document.getElementById('mode');
	document.getElementById("modeoverride-label").innerText = $mode.options[$mode.selectedIndex].text;
	var partial = editorTools[currentMode].partial;
	document.getElementById("modeoverride-how").style.display = partial ? "block" : "none";
	if (partial) {
		document.getElementById("modeoverride-change-label").innerText = (language ? "Partial":"Partiel") + " - "+ partial.labels.change;
		document.getElementById("modeoverride-replace-label").innerText = (language ? "Full":"Total") + " - "+ partial.labels.replace;
	}
	var isPartial = isChanging ? isPartialMode() : !!partial;
	selectModeOverrideHow(isPartial ? "change" : "replace");
	document.getElementById("modeoverride-submit").focus();
}
function isModeOverrideSet() {
	return lapOverrides[selectedLapOverride].modesData[currentMode].isSet;
}
// What the override can contain at first: "current", "" for nothing, or the key of another override
function getModeOverrideSources(isPartial) {
	var sources = [];
	function hasChanges(lapKey) {
		return getShapesContent(editorTools[currentMode].partial.get_lists(lapOverrides[lapKey].modesData[currentMode].data)).length > 0;
	}
	// The content of a full replacement can't be turned into changes
	var hasCurrent = isModeOverrideSet() && (!isPartial || isPartialMode());
	if (hasCurrent) {
		sources.push({
			label: language ? "Current state":"État actuel",
			value: "current"
		});
	}
	if (!isPartial) {
		sources.push({
			label: language ? "Nothing":"Rien",
			value: ""
		});
	}
	else if (!hasCurrent || hasChanges(selectedLapOverride)) {
		sources.push({
			label: language ? "No changes":"Aucune modification",
			value: ""
		});
	}
	for (var lapKey=0;lapKey<lapOverrides.length;lapKey++) {
		if (lapKey == selectedLapOverride) continue;
		var modeData = lapOverrides[lapKey].modesData[currentMode];
		if (!modeData.isSet) continue;
		if (isPartial && !(modeData.isPartial && hasChanges(lapKey))) continue;
		sources.push({
			label: getLapOverrideLabel(lapKey),
			value: String(lapKey)
		});
	}
	return sources;
}
// Proposed again the next time an override is enabled
var lastModeOverrideSource = "";
function selectModeOverrideSource(value) {
	if (!isModeOverrideSet() && document.getElementById("modeoverride-replace").checked)
		lastModeOverrideSource = value;
}
function selectModeOverrideHow(value) {
	document.getElementById("modeoverride-"+value).checked = true;
	var isPartial = (value === "change");
	var sources = getModeOverrideSources(isPartial);
	var $lapList = document.getElementById("modeoverride-lap-list");
	$lapList.innerHTML = "";
	sources.forEach(function(source) {
		var $option = document.createElement("option");
		$option.value = source.value;
		$option.innerHTML = source.label;
		if (!isPartial && !isModeOverrideSet() && source.value === lastModeOverrideSource)
			$option.selected = true;
		$lapList.appendChild($option);
	});
	document.getElementById("modeoverride-from").style.display = (!isPartial || sources.length > 1) ? "block" : "none";
}
function submitModeOverride() {
	var isPartial = document.getElementById("modeoverride-change").checked;
	var source = document.getElementById("modeoverride-lap-list").value;
	if (!isModeOverrideSet())
		addModeOverride(isPartial,source);
	else if (!changeModeOverride(isPartial,source))
		return;
	closeModeOverrideOptions();
}
function addModeOverride(isPartial,copyFrom) {
	var selectedModeData = lapOverrides[selectedLapOverride].modesData[currentMode];
	selectedModeData.isSet = true;
	if (isPartial)
		selectedModeData.isPartial = true;
	if (copyFrom) {
		copyFrom = +copyFrom;
		var editorTool = editorTools[currentMode];
		if (editorTool.prerestore)
			editorTool.prerestore(editorTool);
		editorTool.data = isPartial ? getChangesCopy(copyFrom,currentMode) : getFullData(copyFrom,currentMode);
		if (editorTool.postcopy)
			editorTool.postcopy(editorTool, copyFrom);
		if (editorTool.postrestore)
			editorTool.postrestore(editorTool);
	}
	selectMode(currentMode);
	changes = true;
}
function closeModeOverrideOptions() {
	closeLapOverrideOptions();
}
function showLapsOptions() {
	var $choptions = document.getElementById("choptions");
	document.body.removeChild($choptions);
	var $mask = createMask();
	$mask.id = "mask-laps";
	$mask.classList.add("mask-dark");
	$mask.appendChild($choptions);
	$choptions.classList.add("fs-shown");
	$mask.close = function() {
		$mask.removeChild($choptions);
		$choptions.classList.remove("fs-shown");
		document.body.appendChild($choptions);
		this.defaultClose();
	};
	var editorTool = editorTools[currentMode];
	var lVal = editorTool.data.nb;
	var pos = editorTool.data.type;
	if (pos)
		document.getElementById("choptions-nbsections").selectedIndex = lVal-1;
	else
		document.getElementById("choptions-nblaps").selectedIndex = lVal-1;
	selectChTab(pos);
	updateSectionSelects(true);
}
var editingLapOverride;
function showLapOverrideAdd() {
	document.getElementById("lapoverride-menu").style.display = "none";
	document.getElementById("lapoverride-more").className = "lapoverride-mode-add";
	editingLapOverride = null;
	renderLapOverrideAdd();
}
function showLapOverrideEdit() {
	document.getElementById("lapoverride-less").style.display = "none";
	document.getElementById("lapoverride-more").className = "lapoverride-mode-edit";
	editingLapOverride = lapOverrides[+document.getElementById("lapoverride-less-list").value];
	renderLapOverrideAdd();
}
function renderLapOverrideAdd() {
	document.getElementById("lapoverride-more").style.display = "block";
	var $select = document.getElementById("lapoverride-laps-list");
	var overrideType = "lap";
	if ($select) {
		$select.innerHTML = "";
		var nbLaps = lapOverrides[0].modesData.checkpoints.data.nb;
		var minOverride;
		for (var i=0;i<nbLaps;i++) {
			var $option = document.createElement("option");
			$option.value = i;
			$option.innerHTML = formatLapOverride({lap:i});
			$select.appendChild($option);
		}
		var minOverride = 0;
		for (var i=0;i<lapOverrides.length;i++) {
			var lapOverride = lapOverrides[i];
			if ((lapOverride.lap === minOverride) & !lapOverride.checkpoint)
				minOverride++;
		}
		if (minOverride >= nbLaps)
			minOverride = 0;
		if (editingLapOverride && editingLapOverride.lap !== undefined)
			$select.selectedIndex = editingLapOverride.lap;
		else
			$select.selectedIndex = minOverride;
	}
	else
		overrideType = "zone";
	var $overrideTime = document.getElementById("lapoverride-time");
	var $overrideEndTime = document.getElementById("lapoverride-end-time");
	var $overrideEndTimeCheck = document.getElementById("lapoverride-end-time-check");
	var $overrideZone = document.getElementById("lapoverride-zone-data");
	var $overrideZoneMeta = document.getElementById("lapoverride-zone-meta");
	var $overrideEndZone = document.getElementById("lapoverride-end-zone-data");
	var $overrideEndZoneMeta = document.getElementById("lapoverride-end-zone-meta");
	var $overrideEndZoneCheck = document.getElementById("lapoverride-end-zone-check");
	var $overrideEndZoneOptions = document.getElementById("lapoverride-triggers-untrigger");
	var $overrideEndZoneType = [...document.querySelectorAll('#lapoverride-triggers-untrigger input[name="lapoverride-zone-untrigger-type"]')];
	var $overrideEndZoneTypeSet = document.getElementById("lapoverride-end-zone-set");
	var $overrideEndDelay = document.getElementById("lapoverride-end-delay");
	var $overrideImpactAllCheck = document.getElementById("lapoverride-impact-all-check");
	if (editingLapOverride && editingLapOverride.time !== undefined) {
		overrideType = "time";
		$overrideTime.value = formatTimer(editingLapOverride.time);
	}
	else
		$overrideTime.value = "";
	if (editingLapOverride && editingLapOverride.endTime !== undefined) {
		$overrideEndTimeCheck.checked = true;
		$overrideEndTime.value = formatTimer(editingLapOverride.endTime);
		$overrideEndTime.disabled = false;
	}
	else {
		$overrideEndTimeCheck.checked = false;
		$overrideEndTime.value = "";
		$overrideEndTime.disabled = true;
	}
	if (editingLapOverride && editingLapOverride.zone !== undefined) {
		overrideType = "zone";
		$overrideZone.value = JSON.stringify(editingLapOverride.zone);
	}
	else
		$overrideZone.value = "[]";
	if (editingLapOverride && editingLapOverride.zoneMeta !== undefined)
		$overrideZoneMeta.value = JSON.stringify(editingLapOverride.zoneMeta);
	else
		$overrideZoneMeta.value = "";
	if (editingLapOverride && editingLapOverride.endZone !== undefined) {
		$overrideEndZoneCheck.checked = true;
		$overrideEndZone.value = JSON.stringify(editingLapOverride.endZone);
		$overrideEndZoneOptions.style.display = "";
		$overrideEndZoneType.find(type => type.value === "end-zone").checked = true;
		$overrideEndZoneTypeSet.disabled = false;
	}
	else if (editingLapOverride && editingLapOverride.endOnExit) {
		$overrideEndZoneCheck.checked = true;
		$overrideEndZone.value = "";
		$overrideEndZoneOptions.style.display = "";
		$overrideEndZoneType.find(type => type.value === "zone-exit").checked = true;
		$overrideEndZoneTypeSet.disabled = true;
	}
	else if (editingLapOverride && editingLapOverride.endDelay !== undefined) {
		$overrideEndZoneCheck.checked = true;
		$overrideEndZone.value = "";
		$overrideEndZoneOptions.style.display = "";
		$overrideEndZoneType.find(type => type.value === "end-delay").checked = true;
		$overrideEndZoneTypeSet.disabled = true;
	}
	else {
		$overrideEndZoneCheck.checked = false;
		$overrideEndZone.value = "";
		$overrideEndZoneOptions.style.display = "none";
		$overrideEndZoneType.forEach(type => type.checked = false);
		$overrideEndZoneTypeSet.disabled = true;
	}
	if (editingLapOverride && editingLapOverride.endZoneMeta !== undefined)
		$overrideEndZoneMeta.value = JSON.stringify(editingLapOverride.endZoneMeta);
	else
		$overrideEndZoneMeta.value = "";
	if (editingLapOverride && editingLapOverride.endDelay !== undefined) {
		$overrideEndDelay.value = formatTimer(editingLapOverride.endDelay);
		$overrideEndDelay.disabled = false;
	}
	else {
		$overrideEndDelay.value = "";
		$overrideEndDelay.disabled = true;
	}
	$overrideImpactAllCheck.checked = !!(editingLapOverride && editingLapOverride.impactAll);
	handleImpactAllState();

	var $challengeList = document.getElementById("lapoverride-challenge-list");
	var $challengeTrigger = document.querySelector('.lapoverride-trigger[data-value="challenge"]');
	var $challengeEmpty = document.getElementById("lapoverride-challenge-empty");
	if ($challengeList) {
		$challengeList.innerHTML = "";
		var availableChallenges = (typeof circuitChallenges !== "undefined") ? circuitChallenges : [];
		var usedChallenges = {};
		for (var i=0;i<lapOverrides.length;i++) {
			var lo = lapOverrides[i];
			if (lo === editingLapOverride) continue;
			if (lo.challenge !== undefined)
				usedChallenges[lo.challenge] = true;
		}
		var hasOption = false;
		for (var i=0;i<availableChallenges.length;i++) {
			var ch = availableChallenges[i];
			if (usedChallenges[ch.id]) continue;
			var $option = document.createElement("option");
			$option.value = ch.id;
			$option.textContent = getChallengeDisplayName(ch.id);
			$challengeList.appendChild($option);
			hasOption = true;
		}
		$challengeList.style.display = hasOption ? "" : "none";
		if ($challengeEmpty)
			$challengeEmpty.style.display = hasOption ? "none" : "block";
		if ($challengeTrigger) {
			var hasAnyChallenge = availableChallenges.length > 0;
			$challengeTrigger.style.display = hasAnyChallenge ? "" : "none";
		}
		if (editingLapOverride && editingLapOverride.challenge !== undefined) {
			overrideType = "challenge";
			$challengeList.value = editingLapOverride.challenge;
		}
	}
	
	// Restore condition checkboxes for zone and time overrides
	var $conditionCheckZone = document.getElementById("lapoverride-condition-check-zone");
	var $conditionCheckTime = document.getElementById("lapoverride-condition-check-time");
	
	// Reset condition UI first
	if ($conditionCheckZone) {
		$conditionCheckZone.checked = false;
		document.getElementById("lapoverride-triggers-condition-options-zone").style.display = "none";
	}
	if ($conditionCheckTime) {
		$conditionCheckTime.checked = false;
		document.getElementById("lapoverride-triggers-condition-options-time").style.display = "none";
	}
	
	if (editingLapOverride && editingLapOverride.requiredOverrides) {
		if (overrideType === "zone" && $conditionCheckZone) {
			$conditionCheckZone.checked = true;
			document.getElementById("lapoverride-triggers-condition-options-zone").style.display = "block";
			populateConditionList("lapoverride-condition-list-zone", editingLapOverride.requiredOverrides);
		} else if (overrideType === "time" && $conditionCheckTime) {
			$conditionCheckTime.checked = true;
			document.getElementById("lapoverride-triggers-condition-options-time").style.display = "block";
			populateConditionList("lapoverride-condition-list-time", editingLapOverride.requiredOverrides);
		}
	}
	
	setOverrideTrigger(overrideType);
	if ($select)
		handleLapOverrideSelect(+$select.value);
	handleLapInteractionsList();
}
function handleLapOverrideSelect(value) {
	value = +value;
	var nbCheckpoints = 0;
	var overridenLap = false;
	var overridenCheckpoints = {};
	for (var lapId=0;lapId<lapOverrides.length;lapId++) {
		var lapOverride = lapOverrides[lapId];
		if (lapOverride.lap > value)
			break;
		if (lapOverride.lap === value) {
			if (lapOverride.checkpoint === undefined)
				overridenLap = true;
			else {
				overridenCheckpoints[lapOverride.checkpoint] = true;
				continue;
			}
		}
		var editorTool = lapOverride.modesData.checkpoints;
		if (editorTool.isSet) {
			if (lapId === selectedLapOverride)
				editorTool = editorTools.checkpoints;
			if (editorTool.data)
				nbCheckpoints = editorTool.data.checkpoints.length;
		}
	}
	var $checkbox = document.getElementById("lapoverride-checkpoints-check");
	var $select = document.getElementById("lapoverride-checkpoints-list");
	if (editingLapOverride && editingLapOverride.lap === value)
		$checkbox.checked = !!editingLapOverride.checkpoint;
	else
		$checkbox.checked = overridenLap;
	$select.innerHTML = "";
	for (var i=1;i<nbCheckpoints;i++) {
		var selectedCheckpoint = false;
		if (overridenCheckpoints[i]) {
			if (editingLapOverride && editingLapOverride.lap === value && editingLapOverride.checkpoint === i)
				selectedCheckpoint = true;
			else
				continue;
		}
		var $option = document.createElement("option");
		$option.value = i;
		$option.innerHTML = "Checkpoint "+ (i+1);
		if (selectedCheckpoint)
			$option.setAttribute("selected", true);
		$select.appendChild($option);
	}
	handleCheckpointOverrideCheck($checkbox.checked);
}
function handleCheckpointOverrideCheck(checked) {
	document.getElementById("lapoverride-checkpoints-ctn").style.display = checked ? "block" : "none";
}
function handleLapInteractionsList() {
	var $checkbox = document.getElementById("lapoverride-interactions-check");
	var $list = document.getElementById("lapoverride-interactions-list");
	$list.innerHTML = "";
	var aCheckboxes = [];
	for (var i=0;i<lapOverrides.length;i++) {
		var lapOverride = lapOverrides[i];
		if (lapOverride === editingLapOverride) continue;
		var oLabel = document.createElement("label");
		var oCheckbox = document.createElement("input");
		oCheckbox.type = "checkbox";
		oCheckbox.dataset.lap = i;
		oCheckbox.value = i;
		aCheckboxes[i] = oCheckbox;
		var oSpan = document.createElement("span");
		oSpan.innerHTML = getLapOverrideLabel(i);
		oLabel.appendChild(oCheckbox);
		oLabel.appendChild(oSpan);
		$list.appendChild(oLabel);
	}
	if (editingLapOverride && editingLapOverride.interactions) {
		$checkbox.checked = true;
		for (var i=0;i<editingLapOverride.interactions.length;i++) {
			var lapId = lapOverrides.indexOf(editingLapOverride.interactions[i]);
			if (aCheckboxes[lapId])
				aCheckboxes[lapId].checked = true;
		}
	}
	else
		$checkbox.checked = false;
	handleLapInteractionsCheck($checkbox.checked);
}
function handleLapInteractionsCheck(checked) {
	document.getElementById("lapoverride-interactions-ctn").style.display = checked ? "block" : "none";
}
function handleEndZoneCheck(checked) {
	document.getElementById("lapoverride-triggers-untrigger").style.display = checked ? "" : "none";
	handleImpactAllState();
}
function handleImpactAllState() {
	var checked = document.getElementById("lapoverride-end-zone-check").checked;
	var endZoneType = checked && getEndZoneCheckedType();
	var disableImpactAll = endZoneType === "zone-exit" || endZoneType === "end-zone";
	var $disableAllCheck = document.getElementById("lapoverride-impact-all-check");
	$disableAllCheck.disabled = disableImpactAll;
}
function getEndZoneCheckedType() {
	var checkedInput = document.querySelector('#lapoverride-triggers-untrigger input[name="lapoverride-zone-untrigger-type"]:checked');
	return checkedInput && checkedInput.value;
}
function showImpactAllHelp() {
	alert(language
		? "If checked, as soon as one player enters the zone, the override will also activate for everyone else"
		: "Si coché, dès qu'un joueur entre dans la zone, le modificateur sera aussi activé pour les autres joueurs"
	);
}
function handleUntriggerTypeSelect(value) {
	document.getElementById("lapoverride-end-zone-set").disabled = value !== "end-zone";
	document.getElementById("lapoverride-end-delay").disabled = value !== "end-delay";
	handleImpactAllState();
	if (value === "end-delay")
		document.getElementById("lapoverride-end-delay").focus();
}
function handleEndTimeCheck(checked) {
	document.getElementById("lapoverride-end-time").disabled = !checked;
	if (checked)
		document.getElementById("lapoverride-end-time").focus();
}
function handleConditionCheck(checked) {
	var triggerType = document.getElementById("lapoverride-triggers").dataset.value;
	var conditionOptionsId = "lapoverride-triggers-condition-options-" + triggerType;
	var conditionListId = "lapoverride-condition-list-" + triggerType;
	
	document.getElementById(conditionOptionsId).style.display = checked ? "block" : "none";
	
	if (checked)
		populateConditionList(conditionListId);
}
function populateConditionList(conditionListId, requiredOverrides) {
	var $conditionList = document.getElementById(conditionListId);
	$conditionList.innerHTML = "";
	
	requiredOverrides = requiredOverrides || [];
	for (var i=0;i<lapOverrides.length;i++) {
		var lapOverride = lapOverrides[i];
		if (lapOverride === editingLapOverride) continue;
		
		var $label = document.createElement("label");
		var $checkbox = document.createElement("input");
		$checkbox.type = "checkbox";
		$checkbox.value = i;
		$checkbox.checked = requiredOverrides.includes(lapOverride);
		var $span = document.createElement("span");
		$span.innerHTML = getLapOverrideLabel(i);
		$label.appendChild($checkbox);
		$label.appendChild($span);
		$conditionList.appendChild($label);
	}
}
function openZoneEditor(source) {
	var theme = document.getElementById("theme-selector").getValue();
	window.open("overrideZone.php?page="+(isBattle?"battle":"map")+"&i="+circuitId+"&theme="+theme+"&source="+source,'chose','scrollbars=1, resizable=1, width=800, height=600');
}
function getZoneDataInput(editorSource) {
	switch (editorSource) {
	case "override_start":
		return document.getElementById("lapoverride-zone-data");
	case "override_end":
		return document.getElementById("lapoverride-end-zone-data");
	}
}
function getZoneMetadataInput(editorSource) {
	switch (editorSource) {
	case "override_start":
		return document.getElementById("lapoverride-zone-meta");
	case "override_end":
		return document.getElementById("lapoverride-end-zone-meta");
	}
}
function storeZoneData(data,meta, _editorType,editorSource) {
	getZoneDataInput(editorSource).value = JSON.stringify(data);
	var metaStr = JSON.stringify(meta);
	getZoneMetadataInput(editorSource).value = metaStr === "{}" ? "" : metaStr;
}
function loadZoneData(editorType,editorSource) {
	var zoneDataRaw = getZoneDataInput(editorSource).value;
	var zoneMetaRaw = getZoneMetadataInput(editorSource).value;
	var data = zoneDataRaw ? JSON.parse(zoneDataRaw) : [];
	var meta = zoneMetaRaw ? JSON.parse(zoneMetaRaw) : {};
	return { data: data, meta: meta, images: getZoneEditorImages(editorSource) };
}
// The images that can be shown behind the zones. The base one has no src: the zone editor already has it
function getZoneEditorImages(editorSource) {
	var images = [{ label: language ? "Base track" : "Circuit de base" }];
	for (var lapKey=1;lapKey<lapOverrides.length;lapKey++) {
		var src = getOwnOverrideImgSrc(lapOverrides[lapKey]);
		if (!src) continue;
		images.push({
			label: getLapOverrideLabel(lapKey),
			src: src,
			// The player leaves the override from its own image, but can enter it from any other
			selected: (editorSource === "override_end") && (lapOverrides[lapKey] === editingLapOverride)
		});
	}
	return images;
}
function getOwnOverrideImgSrc(lapOverride) {
	if (!lapOverride.imgData) return null;
	var overrideRef = lapOverride.imgData.data.overrideRef;
	if (!overrideRef) return lapOverride.imgData.src;
	return overrideRef.imgData ? overrideRef.imgData.src : null;
}
function showInteractionsHelp() {
	alert(language ? "If checked, other players can't collide with you or hit you with items unless they are in same override as you." : "Si coché, les autres joueurs ne peuvent pas entrer en collision avec vous ou vous toucher avec des objets lorsqu'ils ne sont pas dans le même modificateur.");
}
function showLapOverrideChange() {
	document.getElementById("lapoverride-less").className = "lapoverride-mode-edit";
	renderLapOverrideSelect();
}
function showLapOverrideCopy() {
	document.getElementById("lapoverride-menu").style.display = "none";
	document.getElementById("lapoverride-copy").style.display = "block";

	var $from = document.getElementById("lapoverride-copy-from");
	var $to = document.getElementById("lapoverride-copy-to");
	$from.innerHTML = "";
	$to.innerHTML = "";
	for (var i=0;i<lapOverrides.length;i++) {
		var $option = document.createElement("option");
		$option.value = i;
		$option.innerHTML = getLapOverrideLabel(i);
		$from.appendChild($option);
	}
	for (var i=0;i<lapOverrides.length;i++) {
		var $option = document.createElement("option");
		$option.value = i;
		$option.innerHTML = getLapOverrideLabel(i);
		$to.appendChild($option);
	}
	handleLapCopySelect();
}
function handleLapCopySelect() {
	var $from = document.getElementById("lapoverride-copy-from");
	var $to = document.getElementById("lapoverride-copy-to");
	var from = +$from.value;
	var to = +$to.value;
	if (from === to) {
		document.getElementById("lapoverride-copy").classList.add("lapoverride-copy-invalid");
		return;
	}
	document.getElementById("lapoverride-copy").classList.remove("lapoverride-copy-invalid");

	var enabledComponents = [];
	var overrideFrom = lapOverrides[from];
	var overrideTo = lapOverrides[to];
	if (to && overrideFrom.imgData) {
		enabledComponents.push({
			key: 'image',
			label: language ? 'Image':'Image'
		});
	}
	
	for (var key in editorTools) {
		var editorTool = editorTools[key];

		var selectedModeData = overrideFrom.modesData[key];
		if (selectedModeData.isSet) {
			var disableReason = editorTool.disableOverride && editorTool.disableOverride(editorTool, overrideTo);
			if (disableReason) continue;
			var $option = document.querySelector('#mode option[value="'+ key +'"]');
			if (!$option) continue;
			enabledComponents.push({
				key: key,
				label: $option.text
			});
		}
	}
	var $components = document.getElementById("lapoverride-copy-components");
	var $previouslyUnchecked = document.querySelectorAll("#lapoverride-copy-components input[type='checkbox']:not(:checked)");
	var previouslyUnchecked = {};
	for (var i=0;i<$previouslyUnchecked.length;i++)
		previouslyUnchecked[$previouslyUnchecked[i].value] = true;
	$components.innerHTML = "";
	for (var i=0;i<enabledComponents.length;i++) {
		var $label = document.createElement("label");
		var $checkbox = document.createElement("input");
		$checkbox.type = "checkbox";
		$checkbox.value = enabledComponents[i].key;
		$checkbox.checked = !previouslyUnchecked[$checkbox.value];
		var $span = document.createElement("span");
		$span.innerHTML = enabledComponents[i].label;
		$label.appendChild($checkbox);
		$label.appendChild($span);
		$components.appendChild($label);
	}
}
function handleLapCopyComponentsAll(checked) {
	var $components = document.getElementById("lapoverride-copy-components");
	var $checkboxes = $components.querySelectorAll("input[type='checkbox']");
	for (var i=0;i<$checkboxes.length;i++)
		$checkboxes[i].checked = checked;
}

function showLapOverrideRemove() {
	document.getElementById("lapoverride-less").className = "lapoverride-mode-delete";
	renderLapOverrideSelect();
}
function showLapOverrideReorder() {
	document.getElementById("lapoverride-menu").style.display = "none";
	document.getElementById("lapoverride-reorder").style.display = "block";
	var $list = document.getElementById("lapoverride-reorder-list");
	$list.innerHTML = "";
	for (var lapKey = 1; lapKey < lapOverrides.length; lapKey++) {
		if (lapOverrides[lapKey].lap !== undefined) continue;
		var $item = document.createElement("li");
		$item.dataset.key = lapKey;
		$item.draggable = true;
		$item.innerHTML = getLapOverrideLabel(lapKey);
		$item.addEventListener("dragstart", function(e) {
			e.dataTransfer.setData("text/plain", this.dataset.key);
			this.classList.add("lapoverride-reorder-dragging");
		});
		$item.addEventListener("dragend", function() {
			this.classList.remove("lapoverride-reorder-dragging");
		});
		$item.addEventListener("dragover", function(e) {
			e.preventDefault();
			this.classList.add("lapoverride-reorder-over");
		});
		$item.addEventListener("dragleave", function() {
			this.classList.remove("lapoverride-reorder-over");
		});
		$item.addEventListener("drop", function(e) {
			e.preventDefault();
			this.classList.remove("lapoverride-reorder-over");
			var fromKey = e.dataTransfer.getData("text/plain");
			var $from = document.querySelector("#lapoverride-reorder-list li[data-key='"+fromKey+"']");
			if ($from && $from !== this) {
				var $list = document.getElementById("lapoverride-reorder-list");
				var items = Array.from($list.children);
				var fromIdx = items.indexOf($from);
				var toIdx = items.indexOf(this);
				if (fromIdx < toIdx)
					$list.insertBefore($from, this.nextSibling);
				else
					$list.insertBefore($from, this);
			}
		});
		$list.appendChild($item);
	}
}
function applyLapOverrideReorder() {
	var $items = document.querySelectorAll("#lapoverride-reorder-list li");
	var newOrder = [];
	for (var i = 0; i < $items.length; i++) {
		newOrder.push(+$items[i].dataset.key);
	}
	var originalOrder = [];
	for (var i = 1; i < lapOverrides.length; i++) {
		if (lapOverrides[i].lap === undefined) originalOrder.push(i);
	}
	var changed = false;
	for (var i = 0; i < newOrder.length; i++) {
		if (newOrder[i] !== originalOrder[i]) { changed = true; break; }
	}
	if (!changed) {
		closeLapOverrideOptions();
		return;
	}
	var selectedOverride = lapOverrides[selectedLapOverride];
	var newLapOverrides = [lapOverrides[0]];
	for (var i = 1; i < lapOverrides.length; i++) {
		if (lapOverrides[i].lap !== undefined) newLapOverrides.push(lapOverrides[i]);
	}
	for (var i = 0; i < newOrder.length; i++) {
		newLapOverrides.push(lapOverrides[newOrder[i]]);
	}
	for (var i = 1; i < newLapOverrides.length; i++) {
		var lapOverride = newLapOverrides[i];
		if (lapOverride.imgData && lapOverride.imgData.data && lapOverride.imgData.data.overrideRef != null) {
			lapOverride.imgData.data.overrideKey = newLapOverrides.indexOf(lapOverride.imgData.data.overrideRef);
		}
	}
	lapOverrides.length = 0;
	for (var i = 0; i < newLapOverrides.length; i++) {
		lapOverrides.push(newLapOverrides[i]);
	}
	selectedLapOverride = lapOverrides.indexOf(selectedOverride);
	applyLapOverrideSelector();
	closeLapOverrideOptions();
	changes = true;
}
function selectOverrideTrigger($elt) {
	// Reset condition UI when user manually switches trigger types
	var $conditionCheckZone = document.getElementById("lapoverride-condition-check-zone");
	var $conditionCheckTime = document.getElementById("lapoverride-condition-check-time");
	
	if ($conditionCheckZone) {
		$conditionCheckZone.checked = false;
		document.getElementById("lapoverride-triggers-condition-options-zone").style.display = "none";
	}
	if ($conditionCheckTime) {
		$conditionCheckTime.checked = false;
		document.getElementById("lapoverride-triggers-condition-options-time").style.display = "none";
	}
	
	setOverrideTrigger($elt.dataset.value);
}
function setOverrideTrigger(selectedType) {
	var $prevSelected = document.querySelector(".lapoverride-trigger.selected");
	if ($prevSelected)
		$prevSelected.classList.remove("selected");
	var $nextSelected = document.querySelector(".lapoverride-trigger[data-value='"+selectedType+"']");
	if ($nextSelected)
		$nextSelected.classList.add("selected");
	$prevSelected = document.querySelector(".lapoverride-type-options.selected");
	if ($prevSelected)
		$prevSelected.classList.remove("selected");
	document.getElementById("lapoverride-type-options-"+selectedType).classList.add("selected");
	document.getElementById("lapoverride-triggers").dataset.value = selectedType;
}
function renderLapOverrideSelect() {
	document.getElementById("lapoverride-menu").style.display = "none";
	document.getElementById("lapoverride-less").style.display = "block";
	var $select = document.getElementById("lapoverride-less-list");
	$select.innerHTML = "";
	for (var lapKey=1;lapKey<lapOverrides.length;lapKey++) {
		var $option = document.createElement("option");
		$option.value = lapKey;
		$option.innerHTML = getLapOverrideLabel(lapKey);
		$select.appendChild($option);
	}
	if (selectedLapOverride)
		$select.selectedIndex = selectedLapOverride - 1;
}
function addLapOverride() {
	var opts = {
	};
	try {
		assignLapOverrideOpts(opts);
	} catch (e) {
		alert(e.message);
		return;
	}
	if (lapOverrideExists(opts)) {
		closeLapOverrideOptions();
		return;
	}
	selectLapOverride(-1, opts);
	assignLapOverrideSettings(selectedLapOverride, opts);
	closeLapOverrideOptions();
}
function editLapOverride() {
	var opts = {
		imgData: editingLapOverride.imgData,
		modesData: editingLapOverride.modesData
	};
	try {
		assignLapOverrideOpts(opts);
	} catch (e) {
		alert(e.message);
		return;
	}
	var oldLapOverride = lapOverrides.indexOf(editingLapOverride);
	if (oldLapOverride === -1) return;
	var existingLapOverride;
	if (existingLapOverride = lapOverrideExists(opts)) {
		if (existingLapOverride === editingLapOverride)
			assignLapOverrideSettings(oldLapOverride, opts);
		closeLapOverrideOptions();
		return;
	}
	var selectedOverride = lapOverrides[selectedLapOverride];
	lapOverrides.splice(oldLapOverride, 1);
	var newLapOverride = initLapOverride(opts, (opts.time === undefined) ? oldLapOverride : undefined);
	if (selectedOverride === editingLapOverride)
		selectedLapOverride = newLapOverride;
	else
		selectedLapOverride = lapOverrides.indexOf(selectedOverride);
	swapLapOverride(editingLapOverride, newLapOverride);
	applyLapOverrideSelector();
	assignLapOverrideSettings(newLapOverride, opts);
	closeLapOverrideOptions();
	changes = true;
}
// The checkboxes hold positions in lapOverrides: read them before the list changes
function assignLapOverrideOpts(opts) {
	opts.interactions = getCheckedLapInteractions();
	var $select = document.getElementById("lapoverride-laps-list");
	var $checkbox = document.getElementById("lapoverride-checkpoints-check");
	var $select2 = document.getElementById("lapoverride-checkpoints-list");
	var trigger = document.getElementById("lapoverride-triggers").dataset.value;
	switch (trigger) {
	case "lap":
		opts.lap = +$select.value;
		if ($checkbox.checked) {
			opts.cp = +$select2.value;
			if (!opts.cp) return;
		}
		break;
	case "zone":
		opts.zone = JSON.parse(document.getElementById("lapoverride-zone-data").value);
		var zoneMeta = document.getElementById("lapoverride-zone-meta").value;
		if (zoneMeta)
			opts.zoneMeta = JSON.parse(zoneMeta);
		var endZoneCheck = document.getElementById("lapoverride-end-zone-check").checked;
		if (endZoneCheck) {
			var endZoneType = getEndZoneCheckedType();
			switch (endZoneType) {
			case "zone-exit":
				opts.endOnExit = true;
				break;
			case "end-zone":
				var endZoneData = document.getElementById("lapoverride-end-zone-data").value;
				if (endZoneData)
					opts.endZone = JSON.parse(document.getElementById("lapoverride-end-zone-data").value);
				var endZoneMeta = document.getElementById("lapoverride-end-zone-meta").value;
				if (endZoneMeta)
					opts.endZoneMeta = JSON.parse(endZoneMeta);
				break;
			case "end-delay":
				opts.endDelay = parseTimer(document.getElementById("lapoverride-end-delay").value);
				break;
			}
		}
		var $impactAllCheck = document.getElementById("lapoverride-impact-all-check");
		if ($impactAllCheck.checked && !$impactAllCheck.disabled)
			opts.impactAll = true;
		
		var $conditionCheck = document.getElementById("lapoverride-condition-check-zone");
		if ($conditionCheck && $conditionCheck.checked) {
			var $conditionCheckboxes = document.querySelectorAll("#lapoverride-condition-list-zone input[type='checkbox']:checked");
			if ($conditionCheckboxes.length > 0) {
				var requiredOverrides = [];
				for (var i = 0; i < $conditionCheckboxes.length; i++)
					requiredOverrides.push(lapOverrides[$conditionCheckboxes[i].value]);
				opts.requiredOverrides = requiredOverrides;
			}
		}
		break;
	case "time":
		opts.time = parseTimer(document.getElementById("lapoverride-time").value);
		var endTime = document.getElementById("lapoverride-end-time").value;
		var endTimeCheck = document.getElementById("lapoverride-end-time-check").checked;
		if (endTime && endTimeCheck)
			opts.endTime = parseTimer(endTime);

		var $conditionCheck = document.getElementById("lapoverride-condition-check-time");
		if ($conditionCheck && $conditionCheck.checked) {
			var $conditionCheckboxes = document.querySelectorAll("#lapoverride-condition-list-time input[type='checkbox']:checked");
			if ($conditionCheckboxes.length > 0) {
				var requiredOverrides = [];
				for (var i = 0; i < $conditionCheckboxes.length; i++)
					requiredOverrides.push(lapOverrides[$conditionCheckboxes[i].value]);
				opts.requiredOverrides = requiredOverrides;
			}
		}
		break;
	case "challenge":
		var $challengeList = document.getElementById("lapoverride-challenge-list");
		if (!$challengeList || !$challengeList.value)
			throw new Error(language ? "No challenge selected" : "Aucun défi sélectionné");
		opts.challenge = +$challengeList.value;
	}
}
function lapOverrideExists(opts) {
	for (var i=0;i<lapOverrides.length;i++) {
		var lapOverride = lapOverrides[i];
		if (lapOverride.lap !== undefined) {
			if (lapOverride.lap === opts.lap && lapOverride.checkpoint === opts.cp)
				return lapOverride;
		}
		if (lapOverride.time !== undefined) {
			if (lapOverride.time === opts.time && lapOverride.endTime === opts.endTime)
				return lapOverride;
		}
		if (lapOverride.zone !== undefined) {
			if (lapOverride.zone === opts.zone)
				return lapOverride;
		}
		if (lapOverride.challenge !== undefined) {
			if (lapOverride.challenge === opts.challenge)
				return lapOverride;
		}
	}
	return null;
}
var copiedOverrideHandler;
function copyLapOverride() {
	var $from = document.getElementById("lapoverride-copy-from");
	var $to = document.getElementById("lapoverride-copy-to");
	var from = +$from.value;
	var to = +$to.value;
	
	var overrideFrom = lapOverrides[from];
	var overrideTo = lapOverrides[to];

	// Partial overrides also need the shapes of the base track
	if (selectedLapOverride === from || !selectedLapOverride)
		storeCurrentLapOverride();

	var $checkedComponents = document.querySelectorAll("#lapoverride-copy-components input[type='checkbox']:checked");
	var checkedComponents = {};
	for (var i=0;i<$checkedComponents.length;i++)
		checkedComponents[$checkedComponents[i].value] = true;
	for (var key in editorTools) {
		if (!checkedComponents[key]) continue;
		var isPartial = !!overrideFrom.modesData[key].isPartial;
		if (!to) {
			var data = getFullData(from, key);
			if (editorTools[key].partial && !confirmLostChanges(key, getLostIds(key,data))) continue;
			overrideTo.modesData[key].data = data;
			isPartial = false;
		}
		else
			overrideTo.modesData[key].data = deepCopy(overrideFrom.modesData[key].data);
		if (isPartial)
			overrideTo.modesData[key].isPartial = true;
		else
			delete overrideTo.modesData[key].isPartial;
		overrideTo.modesData[key].isSet = true;
	}
	if (checkedComponents.image) {
		overrideTo.imgData = {
			src: overrideFrom.imgData.src
		}
		if (overrideFrom.imgData.data && overrideFrom.imgData.data.overrideKey != null) {
			overrideTo.imgData.data = {
				overrideKey: overrideFrom.imgData.data.overrideKey,
				overrideRef: overrideFrom.imgData.data.overrideRef
			}
		}
		else {
			overrideTo.imgData.data = {
				overrideKey: from,
				overrideRef: lapOverrides[from]
			}
		}
	}
	if (selectedLapOverride === to) {
		restoreLapOverride(to);
		reapplyCurrentLapOverride();
	}
	document.getElementById("lapoverride-copy").classList.add("success");
	clearTimeout(copiedOverrideHandler);
	copiedOverrideHandler = setTimeout(function() {
		document.getElementById("lapoverride-copy").classList.remove("success");
	}, 1000);
	changes = true;
}
// The shapes that the base track would lose if its data was replaced
function getLostIds(key,data) {
	var self = editorTools[key];
	function getIds(lists) {
		var ids = [];
		lists.forEach(function(shapes) {
			shapes.forEach(function(shape) {
				if (shape.id) ids.push(shape.id);
			});
		});
		return ids;
	}
	var ids = getIds(self.partial.get_lists(data));
	return getIds(getBaseLists(self,key)).filter(function(id) {
		return ids.indexOf(id) === -1;
	});
}
function assignLapOverrideSettings(lapId, opts) {
	var lapOverride = lapOverrides[lapId];
	lapOverride.requiredOverrides = opts.requiredOverrides;
	if (opts.interactions)
		lapOverride.interactions = opts.interactions;
	else
		delete lapOverride.interactions;
}
function getCheckedLapInteractions() {
	if (!document.getElementById("lapoverride-interactions-check").checked) return;
	var interactions = [];
	var $checkboxes = document.querySelectorAll('#lapoverride-interactions-list input[type="checkbox"]');
	for (var i=0;i<$checkboxes.length;i++) {
		if ($checkboxes[i].checked)
			interactions.push(lapOverrides[$checkboxes[i].value]);
	}
	return interactions;
}
function removeLapOverride() {
	var $select = document.getElementById("lapoverride-less-list");
	var lapKey = $select.value;
	if ((selectedLapOverride == lapKey) || (selectedLapOverride >= lapOverrides.length-1))
		selectLapOverride(0);
	lapOverrides.splice(lapKey,1);
	applyLapOverrideSelector();
	closeLapOverrideOptions();
	changes = true;
}
function showModeOverrideOptions() {
	var $modeOverrideOptions = document.getElementById("modeoverride-options");
	document.body.removeChild($modeOverrideOptions);
	var $mask = createMask();
	$mask.id = "mask-overrides";
	$mask.classList.add("mask-dark");
	$mask.appendChild($modeOverrideOptions);
	$modeOverrideOptions.classList.add("fs-shown");
	$mask.close = function() {
		$mask.removeChild($modeOverrideOptions);
		$modeOverrideOptions.classList.remove("fs-shown");
		document.body.appendChild($modeOverrideOptions);
		this.defaultClose();
	};
	initModeOverrideOptions();
}
function disableLapOverride() {
	if (confirm(language ? 'Remove override for this mode?' : 'Réinitialiser le modificateur pour ce mode ?')) {
		initEditorTool(currentMode, selectedLapOverride, { isSet: false });
		var editorTool = editorTools[currentMode];
		if (editorTool.prerestore)
			editorTool.prerestore(editorTool);
		selectMode(currentMode);
		if (editorTool.postrestore)
			editorTool.postrestore(editorTool);
		changes = true;
	}
}
function selectLapOverride(newLapOverride, opts) {
	storeCurrentLapOverride();
	if (newLapOverride !== -1)
		restoreLapOverride(newLapOverride);
	else
		newLapOverride = initLapOverride(opts);
	
	selectedLapOverride = newLapOverride;
	applyLapOverrideSelector();
	reapplyCurrentLapOverride();
}
function reapplyCurrentLapOverride() {
	var nextMode = currentMode;
	for (var key in editorTools) {
		var editorTool = editorTools[key];
		if (editorTool.prerestore)
			editorTool.prerestore(editorTool);
	}
	selectMode(nextMode);
	for (var key in editorTools) {
		var editorTool = editorTools[key];
		if (editorTool.postrestore)
			editorTool.postrestore(editorTool);
	}
	updateEditorImg();
}
function parseTimer(str) {
	const defaultError = new Error(language ? "The time you entered is invalid" : "Le temps que vous avez saisi est invalide");
	if (!str) throw defaultError;
	var parts = str.split(":");
	var nbParts = parts.length;
	if (nbParts > 3) throw defaultError;
	var secs = 0, mins = 0, ms = 0;
	if (nbParts === 3) {
		ms = +parts[2];
		secs = +parts[1];
		mins = +parts[0];
	}
	else if (nbParts === 2) {
		mins = +parts[0];
		secs = +parts[1];
	}
	else {
		secs = +parts[0];
		ms = 0;
	}
	if (isNaN(ms) || isNaN(secs) || isNaN(mins)) throw defaultError;
	if (ms < 0 || ms >= 1000) throw defaultError;
	if (secs < 0 || secs >= 60) throw defaultError;
	if (mins < 0) throw defaultError;
	return ms + secs*1000 + mins*60000;
}
function formatTimer(ms) {
	var mins = Math.floor(ms/60000);
	ms -= mins*60000;
	var secs = Math.floor(ms/1000);
	ms -= secs*1000;
	var minsStr = mins.toString();
	var secsStr = secs.toString();
	while (secsStr.length < 2) secsStr = "0"+secsStr;
	if (ms) {
		var msStr = ms.toString();
		while (msStr.length < 3) msStr = "0"+msStr;
		return minsStr +":"+ secsStr +":"+ msStr;
	}
	return minsStr +":"+ secsStr;
}
// The override that defines the image shown by this one: itself, the one it takes the image from,
// or the one of a previous lap. Otherwise it is the image of the base track
function getImageOwner(lapKey) {
	var lapOverride = lapOverrides[lapKey];
	while (!lapOverride.imgData) {
		lapKey = (lapOverride.lap !== undefined) ? lapKey-1 : 0;
		lapOverride = lapOverrides[lapKey];
	}
	var overrideRef = lapOverride.imgData.data && lapOverride.imgData.data.overrideRef;
	return (overrideRef && overrideRef.imgData) ? overrideRef : lapOverride;
}
function updateEditorImg(callback) {
	var $editorImg = document.getElementById("editor-img");
	var newSrc = getImageOwner(selectedLapOverride).imgData.src;
	if (newSrc === $editorImg.src) return;
	
	$editorImg.onload = function() {
		this.style.width = this.naturalWidth+"px";
		this.style.height = "";
		if (callback) callback();
		imgSize.w = this.naturalWidth;
		imgSize.h = this.naturalHeight;
		this.onload = undefined;
	}
	$editorImg.src = newSrc;
}
function storeCurrentLapOverride() {
	var prevSelectedData = lapOverrides[selectedLapOverride].modesData;
	for (var key in editorTools) {
		var editorTool = editorTools[key];
		prevSelectedData[key].data = editorTool.data;
	}
}
function restoreLapOverride(newLapOverride) {
	var nextSelectedData = lapOverrides[newLapOverride].modesData;
	for (var key in editorTools) {
		var editorTool = editorTools[key];
		editorTool.data = nextSelectedData[key].data;
	}
}
// Lap overrides always come first, sorted by lap. `position` is where to put any other one in the
// list: without it, a time override is sorted by time and the others go last.
function initLapOverride(meta, position) {
	var newLapOverride = 0;
	if (meta.lap !== undefined) {
		while (newLapOverride < lapOverrides.length) {
			var lapOverride = lapOverrides[newLapOverride];
			if (lapOverride.lap === undefined) break;
			if (lapOverride.lap > meta.lap) break;
			if ((lapOverride.lap === meta.lap) && !meta.cp) break;
			if ((lapOverride.lap === meta.lap) && (lapOverride.checkpoint > meta.cp)) break;
			newLapOverride++;
		}
	}
	else if (position !== undefined) {
		var nbLapOverrides = lapOverrides.filter(function(lapOverride) { return lapOverride.lap !== undefined; }).length;
		newLapOverride = Math.max(position, nbLapOverrides);
	}
	else if (meta.time !== undefined) {
		while (newLapOverride < lapOverrides.length) {
			var lapOverride = lapOverrides[newLapOverride];
			if (lapOverride.time > meta.time) break;
			if (lapOverride.time === meta.time && lapOverride.endTime < (meta.endTime || Infinity)) break;
			newLapOverride++;
		}
	}
	else
		newLapOverride = lapOverrides.length;
	lapOverrides.splice(newLapOverride, 0, {
		lap: meta.lap,
		checkpoint: meta.cp,
		time: meta.time,
		endTime: meta.endTime,
		zone: meta.zone,
		endZone: meta.endZone,
		zoneMeta: meta.zoneMeta,
		endZoneMeta: meta.endZoneMeta,
		endOnExit: meta.endOnExit,
		endDelay: meta.endDelay,
		impactAll: meta.impactAll,
		requiredOverrides: meta.requiredOverrides,
		challenge: meta.challenge,
		imgData: meta.imgData,
		modesData: meta.modesData || {}
	});

	if (!meta.modesData) {
		for (var key in editorTools)
			initEditorTool(key, newLapOverride, { isSet: false });
		for (var key in editorTools)
			initEditorTool(key, newLapOverride, { isSet: false });
	}

	return newLapOverride;
}
function selectChTab(pos) {
	var selectedTabs = document.getElementsByClassName("tab-ch-selected");
	while (selectedTabs.length)
		selectedTabs[0].className = "tab-ch";
	document.getElementsByClassName("tab-ch")[pos].className = "tab-ch tab-ch-selected";
	var chSettings = document.getElementsByClassName("choptions-settings");
	for (var i=0;i<chSettings.length;i++)
		chSettings[i].style.display = (i==pos) ? "block":"none";
}
function updateSectionSelects(resetPos) {
	var nb = document.getElementById("choptions-nbsections").value*1;
	var sDiv;
	var editorTool = editorTools[currentMode];
	var nbCp = editorTool.data.checkpoints.length;
	document.getElementById("section-error").style.display = nbCp ? "none":"block";
	var chOptions = editorTool.data.sections;
	if (!chOptions) chOptions = [];
	for (var i=2;sDiv=document.getElementById("section-checkpoint-"+i);i++) {
		sDiv.style.display = (i<=nb) ? "block":"none";
		if (resetPos) {
			var sSelect = sDiv.getElementsByTagName("select")[0];
			sSelect.innerHTML = "";
			for (var j=1;j<=nbCp;j++) {
				var sOption = document.createElement("option");
				sOption.value = j-1;
				sOption.innerHTML = "Checkpoint "+ j;
				sSelect.appendChild(sOption);
			}
			var sSelectedIndex = chOptions[i-2]*1;
			if (sSelectedIndex >= 0)
				sSelect.selectedIndex = Math.min(nbCp-1,sSelectedIndex);
		}
	}
}
function submitLapsOptions() {
	var editorTool = editorTools[currentMode];
	storeHistoryData(editorTool.data);
	var selectedTab = document.getElementsByClassName("tab-ch-selected")[0];
	var pos;
	for (pos=-1;(selectedTab=selectedTab.previousSibling);pos++);
	editorTool.data.type = pos;
	if (pos) {
		var lVal = +document.getElementById("choptions-nbsections").value;
		editorTool.data.nb = lVal;
		var oVal = [];
		for (var i=2;i<=lVal;i++)
			oVal.push(+document.getElementById("section-checkpoint-"+i).getElementsByTagName("select")[0].value);
		editorTool.data.sections = oVal;
	}
	else {
		var lVal = +document.getElementById("choptions-nblaps").value;
		editorTool.data.nb = lVal;
	}
	var selfRectangles = editorTool.state.rectangles;
	for (var i=0;i<selfRectangles.length;i++)
		selfRectangles[i].reorder();
	updateLapsCounter();
	closeLapsOptions();
}
function closeLapsOptions() {
	document.getElementById('mask-laps').close();
}
function showBgTab(id) {
	var $bgGroups = document.querySelectorAll(".bg-selector-optgroup");
	for (var i=0;i<$bgGroups.length;i++)
		$bgGroups[i].style.display = "";
	var $selectorOptions = document.getElementById("bg-selector-optgroup-"+id);
	$selectorOptions.style.display = "block";
	var $bgTabs = document.querySelectorAll("#bg-selector-tabs > a");
	for (var i=0;i<$bgTabs.length;i++)
		$bgTabs[i].className = "";
	document.getElementById("bg-selector-tab-"+id).className = "bg-selector-tab-selected";
	var $bgSelectorCollab = document.querySelector("#bg-selector .bg-selector-collab");
	if ($selectorOptions.dataset.custom) {
		fetchCustomBgData();
		$bgSelectorCollab.style.display = "";
	}
	else
		$bgSelectorCollab.style.display = "none";
}
function fetchCustomBgData(opts) {
	if (!opts) opts = {};
	function onProceed(res) {
		feedCustomBgData();
		if (opts.callback) opts.callback(res);
	}
	if (opts.id) {
		xhr("getBgData.php", "id="+opts.id, function(res) {
			try {
				res = JSON.parse(res);
			}
			catch (e) {
			}
			if (res) {
				extraBgs[res.id] = res;
				onProceed([res]);
			}
			return true;
		});
	}
	else {
		xhr("getBgsData.php", null, function(res) {
			try {
				res = JSON.parse(res);
			}
			catch (e) {
			}
			if (res) {
				myBgs = res;
				onProceed(res);
				return true;
			}
			return false;
		});
	}
}
function feedCustomBgData($selectorOptions) {
	var $selectorOptions = document.querySelector('#bg-selector-options > div[data-custom="1"]');
	var $optionsList = $selectorOptions.querySelectorAll(":scope > div:not(.add-custom-bg)");
	for (var i=0;i<$optionsList.length;i++)
		$selectorOptions.removeChild($optionsList[i]);
	var editorData = editorTools["options"].data;
	var currentSelectedBg = editorData.bg_custom ? editorData.bg_img : -1;
	customBgImgs = {};
	Object.assign(customBgImgs, extraBgs);
	var allBgs = Object.values(customBgImgs).reverse();
	if (myBgs) {
		for (var i=0;i<myBgs.length;i++) {
			var myBg = myBgs[i];
			if (!customBgImgs[myBg.id]) {
				customBgImgs[myBg.id] = myBg;
				allBgs.push(myBg)
			}
		}
	}
	for (var i=0;i<allBgs.length;i++) {
		var bg = allBgs[i];
		var $selectorOption = document.createElement("div");
		$selectorOption.dataset.value = bg.id;
		$selectorOption.dataset.custom = 1;
		$selectorOption.id = "bgchoice-custom-" + bg.id;
		$selectorOption.onclick = function() {
			changeBg(this);
		};
		if (bg.id == currentSelectedBg)
			$selectorOption.className = "bg-selected";

		var bgLayers = bg.layers;
		for (var j=0;j<bgLayers.length;j++) {
			var $selectorLayer = document.createElement("span");
			$selectorLayer.style.backgroundImage = "url('"+ bgLayers[j].path +"')";
			$selectorOption.appendChild($selectorLayer);
		}
		$selectorOptions.appendChild($selectorOption);
	}
}
function showBgSelector() {
	var $background = document.getElementById("bg-selector");
	document.body.removeChild($background);
	var $mask = createMask();
	$mask.id = "mask-bg";
	$mask.classList.add("mask-dark");
	$mask.appendChild($background);
	$background.classList.add("fs-shown");
	function handleTabFocus() {
		fetchCustomBgData();
	}
	window.addEventListener("focus", handleTabFocus);
	$mask.close = function() {
		$mask.removeChild($background);
		$background.classList.remove("fs-shown");
		document.body.appendChild($background);
		window.removeEventListener("focus", handleTabFocus);
		this.defaultClose();
	};
	var bChoices = document.getElementsByClassName("bg-selected");
	while (bChoices.length)
		bChoices[0].className = "";
	var editorTool = editorTools[currentMode];
	var $selectedTab;
	if (editorTool.data.bg_custom)
		$selectedTab = document.querySelector('#bg-selector-options > div[data-custom="1"]');
	else if (editorTool.data.bg_img != null) {
		var $selectedBg = document.getElementById("bgchoice-"+editorTool.data.bg_img);
		if ($selectedBg) {
			$selectedBg.className = "bg-selected";
			$selectedTab = $selectedBg.parentNode;
		}
		else
			$selectedTab = document.querySelector('#bg-selector-options > div');
	}
	else
		$selectedTab = document.querySelector('#bg-selector-options > div');
	showBgTab($selectedTab.getAttribute("data-value"));
}
function changeBg($elt) {
	var editorTool = editorTools[currentMode];
	storeHistoryData(editorTool.data);
	editorTool.data.bg_img = +$elt.getAttribute("data-value");
	editorTool.data.bg_custom = !!$elt.getAttribute("data-custom");
	if (selectedLapOverride)
		editorTool.data.bg_override = true;
	applyBgSelector();
	var $mask = document.getElementById("mask-bg");
	$mask.close();
}
function createCustomBg() {
	window.open('bgEditor.php');
}
var myBgs;
var extraBgs = {};
var customBgImgs = {};
function applyBgSelector() {
	var $btnReset = document.getElementById("button-bgimg-reset");
	var $btnBgimg = document.getElementById("button-bgimg");
	var editorTool = editorTools[currentMode];
	if (!selectedLapOverride || editorTool.data.bg_override) {
		var selectedBgArr = [];
		if (!editorTool.data.bg_custom) {
			var selectedBg = bgImgs[editorTool.data.bg_img];
			if (selectedBg) {
				for (var i=0;i<selectedBg.length;i++)
					selectedBgArr.unshift("url('images/map_bg/"+selectedBg[i]+".png')");
			}
		}
		else {
			selectedBg = customBgImgs[editorTool.data.bg_img];
			if (selectedBg) {
				var bgLayers = selectedBg.layers;
				for (var i=0;i<bgLayers.length;i++)
					selectedBgArr.unshift("url('"+bgLayers[i].path+"')");
			}
			else {
				if (myBgs) {
					fetchCustomBgData({
						id: editorTool.data.bg_img,
						callback: function() {
							if (customBgImgs[editorTool.data.bg_img])
								applyBgSelector();
						}
					});
				}
				else {
					fetchCustomBgData({
						callback: function() {
							applyBgSelector();
						}
					});
				}
			}
		}
		if (selectedBgArr.length) {
			$btnBgimg.style.backgroundImage = selectedBgArr.join(",");
			$btnBgimg.innerHTML = "";
		} else {
			$btnBgimg.style.backgroundImage = "";
			$btnBgimg.innerHTML = language ? "No background" : "Aucun arrière-plan";
		}
		if ($btnReset) $btnReset.style.display = "";
	}
	else {
		$btnBgimg.style.backgroundImage = "";
		$btnBgimg.innerHTML = language ? "Override..." : "Modifier...";
		if ($btnReset) $btnReset.style.display = "none";
	}
}
function showBgSelectorCollab() {
	var $bgSelectorCollab = document.getElementById("bg-selector-collab");
	$bgSelectorCollab.className = $bgSelectorCollab.className ? "" : "shown";
	if ($bgSelectorCollab.className) {
		var $bgSelectorExplain = $bgSelectorCollab.querySelector("label span a.fancy-title");
		$bgSelectorExplain.title = '<div class="fancy-title-collab">'+ (language ? "Enter the background's collaboration link here.<br />To get this link, the background owner will simply need to select the background in the editor and click on &quot;Collaborate&quot;" : "Saisissez ici le lien de collaboration de l'arrière-plan.<br />Pour obtenir ce lien, le propriétaire de l'arrière-plan devra simplement sélectionner l'arrière-plan dans l'éditeur et cliquer sur &quot;Collaborer&quot;") +'</div>';
		initFancyTitle($bgSelectorExplain);
		$bgSelectorCollab.elements["collab-link"].focus();
	}
}
function selectBgSelectorCollab(e) {
	e.preventDefault();
	var $form = e.target;
	var url = $form.elements["collab-link"].value;
	var creationId, creationKey;
	try {
		var urlParams = new URLSearchParams(new URL(url).search);
		creationId = urlParams.get('id');
		creationKey = urlParams.get('collab');
	}
	catch (e) {
	}
	if (!creationKey) {
		alert(language ? "Invalid URL" : "URL invalide");
		return;
	}
	var $submitBtn = $form.querySelector('button[type="submit"]');
	$submitBtn.disabled = true;
	xhr("importCollabBg.php", "id="+creationId+"&collab="+creationKey, function(res) {
		$submitBtn.disabled = false;
		if (!res) {
			alert(language ? "Invalid link" : "Lien invalide");
			return true;
		}
		$form.reset();
		res = JSON.parse(res);
		extraBgs[res.id] = res;
		feedCustomBgData();
		changeBg(document.getElementById("bgchoice-custom-" + res.id));

		return true;
	});
}
function applyColorSelector() {
	var $btnReset = document.getElementById("button-bgcolor-reset");
	var $btnBgcolor = document.getElementById("button-bgcolor");
	var editorTool = editorTools[currentMode];
	if (!selectedLapOverride || editorTool.data.out_color_override) {
		var bgColor = editorTool.data.out_color;
		$btnBgcolor.style.backgroundColor = "rgb("+bgColor.r+","+bgColor.g+","+bgColor.b+")";
		$btnBgcolor.innerHTML = "";
		document.body.style.backgroundColor = "rgb("+bgColor.r+","+bgColor.g+","+bgColor.b+")";
		if ($btnReset) $btnReset.style.display = "";
	}
	else {
		$btnBgcolor.style.backgroundColor = "";
		$btnBgcolor.innerHTML = language ? "Override..." : "Modifier...";
		document.body.style.backgroundColor = "";
		if ($btnReset) $btnReset.style.display = "none";
	}
}
function showMusicSelector() {
	var $music = document.getElementById("music-selector");
	document.body.removeChild($music);
	var $mask = createMask();
	$mask.id = "mask-music";
	$mask.classList.add("mask-dark");
	$mask.appendChild($music);
	$music.classList.add("fs-shown");
	$mask.close = function() {
		stopMusic();
		$mask.removeChild($music);
		$music.classList.remove("fs-shown");
		document.body.appendChild($music);
		this.defaultClose();
	};
	var mChoices = document.getElementsByClassName("music-selected");
	while (mChoices.length)
		mChoices[0].className = "";
	
	var $continuousCheckbox = document.getElementById("youtube-continuous");
	if ($continuousCheckbox)
		$continuousCheckbox.checked = false;
	
	var editorTool = editorTools[currentMode];
	var editorData = editorTool.data;
	musicSelected = editorData.music;
	var ytSpeed, ytSpeedLast;
	document.getElementById("musicchoice-"+musicSelected).className = "music-selected";
	var $ytOptsInputs = [
		document.getElementById("youtube-url"),
		document.getElementById("youtube-start"),
		document.getElementById("youtube-end"),
		document.getElementById("youtube-last-url"),
		document.getElementById("youtube-last-start"),
		document.getElementById("youtube-last-end")
	]
	for (var i=0;i<$ytOptsInputs.length;i++) {
		if ($ytOptsInputs[i])
			$ytOptsInputs[i].value = "";
	}
	if (!musicSelected) {
		document.getElementById("youtube-url").value = editorData.youtube;
		var showYtOptions = false;
		if (editorData.youtube_opts) {
			showYtOptions = true;
			var youtubeOpts = editorData.youtube_opts;
			if (youtubeOpts.start != null)
				document.getElementById("youtube-start").value = timeToStr(youtubeOpts.start);
			if (youtubeOpts.end != null)
				document.getElementById("youtube-end").value = timeToStr(youtubeOpts.end);
			ytSpeed = youtubeOpts.speed;
			if ($continuousCheckbox && youtubeOpts.continuous)
				$continuousCheckbox.checked = true;
			var youtubeOptsLast = youtubeOpts.last;
			if (youtubeOptsLast) {
				if (youtubeOptsLast.url != null)
					document.getElementById("youtube-last-url").value = youtubeOptsLast.url;
				if (youtubeOptsLast.start != null)
					document.getElementById("youtube-last-start").value = timeToStr(youtubeOptsLast.start);
				if (youtubeOptsLast.end != null)
					document.getElementById("youtube-last-end").value = timeToStr(youtubeOptsLast.end);
				ytSpeedLast = youtubeOptsLast.speed;
			}
		}
		ytOptions(showYtOptions);
	}
	function initYtSelect($select, defaultVal) {
		defaultVal = defaultVal || 1;
		$select.onchange = function() {
			var newVal = this.value;
			if (newVal === "") {
				var enteredVal = +prompt(language ? "Enter value...":"Entrer une valeur...", this.lastValue);
				if (enteredVal > 0) {
					addOptionIfNotExist($select, enteredVal);
					this.value = enteredVal;
				}
				else {
					this.value = this.lastValue;
					return;
				}
			}
			this.lastValue = this.value;
		}
		addOptionIfNotExist($select, defaultVal);
		$select.value = defaultVal;
		$select.lastValue = $select.value;
	}
	initYtSelect(document.getElementById("youtube-speed"), ytSpeed);
	initYtSelect(document.getElementById("youtube-last-speed"), ytSpeedLast);
	
	var $continuousOption = document.getElementById("youtube-continuous-option");
	if ($continuousOption)
		$continuousOption.style.display = selectedLapOverride ? "" : "none";
}
function addOptionIfNotExist($select, value) {
	var options = $select.options;
	if (!options) return;
	for (var i=0;i<options.length;i++) {
		if (options[i].value == value)
			return;
	}
	var option = document.createElement("option");
	option.value = value;
	option.innerHTML = "&times;"+value;
	$select.insertBefore(option, options[options.length-1]);
}
function applyMusicSelector() {
	var $btnReset = document.getElementById("button-music-reset");
	var editorTool = editorTools[currentMode];
	if (!selectedLapOverride || editorTool.data.music_override) {
		if (editorTool.data.music)
			document.getElementById("button-music").innerHTML = musicOptions[editorTool.data.music];
		else
			document.getElementById("button-music").innerHTML = "Youtube";
		if ($btnReset) $btnReset.style.display = "";
	}
	else {
		document.getElementById("button-music").innerHTML = language ? "Override..." : "Modifier...";
		if ($btnReset) $btnReset.style.display = "none";
	}
}
function applyBgTransitionSelector() {
	if (lapOverrides.length > 1)
		document.getElementById("bg-transition-label").classList.add("shown");
}
var oMusic;
var musicSelected;
function selectMusic(m) {
	if (oMusic) {
		document.body.removeChild(oMusic);
		oMusic = null;
		if (m == musicSelected)
			return;
	}
	musicSelected = m;
	if (musicSelected) {
		oMusic = document.createElement("embed");
		oMusic.src = "musics/maps/map"+ musicSelected +".mp3";
	}
	if (musicSelected) {
		oMusic.setAttribute("loop", true);
		document.body.appendChild(oMusic);
	}
	var mChoices = document.getElementsByClassName("music-selected");
	while (mChoices.length)
		mChoices[0].className = "";
	document.getElementById("musicchoice-"+m).className = "music-selected";
	if (!musicSelected) {
		var $youtubeUrl = document.getElementById("youtube-url");
		$youtubeUrl.select();
		playYt($youtubeUrl);
	}
}
function youtube_parser(url) {
	var regExp = /.*(?:youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=)([^#\&\?]*).*/;
	var match = url.match(regExp);
	return (match&&match[1].length==11)? match[1] : false;
}
function playYt(elt) {
	if (oMusic) {
		document.body.removeChild(oMusic);
		oMusic = null;
	}
	var ytId = youtube_parser(elt.value);
	if (ytId) {
		oMusic = document.createElement("iframe");
		oMusic.id = "ytplayer";
		oMusic.src = "https://www.youtube.com/embed/"+ ytId +"?allow=autoplay&autoplay=1";
		oMusic.setAttribute("allow", "autoplay");
		document.body.appendChild(oMusic);
	}
}
function ytOptions(show) {
	if (show) {
		document.querySelector(".youtube").classList.add("youtube-show-advanced");
		var $lastLap = document.getElementById("youtube-options-last-lap");
		if ($lastLap) $lastLap.style.display = selectedLapOverride ? "none":"";
	}
	else
		document.querySelector(".youtube").classList.remove("youtube-show-advanced");
}
function preSubmitMusic($btn) {
	if (musicSelected) {
		var $elts = $btn.form.elements;
		for (var i=0;i<$elts.length;i++)
			$elts[i].value = "";
	}
}
function zerofill(nb,l) {
	nb += "";
	while (nb.length < l)
		nb = "0"+nb;
	return nb;
}
function timeToStr(time) {
	return Math.floor(time/60)+":"+zerofill(time%60,2);
}
function strToTime(str) {
	var timeCmpts = str.split(":");
	if (timeCmpts.length > 1)
		return +timeCmpts[1] + timeCmpts[0]*60;
	return +timeCmpts[0];
}
function submitMusic(e) {
	e.preventDefault();
	var editorTool = editorTools[currentMode];
	storeHistoryData(editorTool.data);
	editorTool.data.music = musicSelected;
	if (editorTool.data.music) {
		delete editorTool.data.youtube;
		delete editorTool.data.youtube_opts;
	}
	else
		editorTool.data.youtube = document.getElementById("youtube-url").value;
	var ytOptions = {};
	if (document.getElementById("youtube-start").value)
		ytOptions.start = strToTime(document.getElementById("youtube-start").value);
	if (document.getElementById("youtube-end").value)
		ytOptions.end = strToTime(document.getElementById("youtube-end").value);
	if (document.getElementById("youtube-speed").value != 1)
		ytOptions.speed = +document.getElementById("youtube-speed").value;
	var $continuousCheckbox = document.getElementById("youtube-continuous");
	if ($continuousCheckbox && $continuousCheckbox.checked)
		ytOptions.continuous = true;
	if (document.getElementById("youtube-last-url").value) {
		ytOptions.last = {url:document.getElementById("youtube-last-url").value};
		if (document.getElementById("youtube-last-start").value)
			ytOptions.last.start = strToTime(document.getElementById("youtube-last-start").value);
		if (document.getElementById("youtube-last-end").value)
			ytOptions.last.end = strToTime(document.getElementById("youtube-last-end").value);
		if (document.getElementById("youtube-last-speed").value != 1)
			ytOptions.last.speed = +document.getElementById("youtube-last-speed").value;
	}
	if (Object.keys(ytOptions).length)
		editorTool.data.youtube_opts = ytOptions;
	else
		delete editorTool.data.youtube_opts;
	editorTool.data.music_override = true;
	applyMusicSelector();
	hideMusicSelector();
}
function resetMusicOverride() {
	if (!confirm(language ? "Reset music lap override?" : "Annuler le changement de musique pour ce modificateur ?"))
		return;
	var editorTool = editorTools[currentMode];
	editorTool.data.music_override = false;
	applyMusicSelector();
}
function resetBgOverride() {
	if (!confirm(language ? "Reset background image override?" : "Annuler le changement d'arrière-plan pour ce modificateur ?"))
		return;
	var editorTool = editorTools[currentMode];
	editorTool.data.bg_override = false;
	editorTool.data.bg_img = null;
	editorTool.data.bg_custom = false;
	applyBgSelector();
}
function resetOutColorOverride() {
	if (!confirm(language ? "Reset out color override?" : "Annuler le changement de couleur de fond pour ce modificateur ?"))
		return;
	var editorTool = editorTools[currentMode];
	editorTool.data.out_color_override = false;
	editorTool.data.out_color = {r:255,g:255,b:255};
	applyColorSelector();
}
function undoMusic() {
	hideMusicSelector();
}
function hideMusicSelector() {
	var $mask = document.getElementById("mask-music");
	$mask.close();
}
function stopMusic() {
	if (oMusic) {
		document.body.removeChild(oMusic);
		oMusic = null;
	}
}
function applyLapOverrideSelector() {
	if (lapOverrides.length > 1) {
		document.getElementById("lapoverride-current").style.display = "block";
		var $lapSelector = document.getElementById("lapoverride-current-value");
		$lapSelector.innerHTML = "";
		for (var key=0;key<lapOverrides.length;key++) {
			var $option = document.createElement("option");
			$option.value = key;
			$option.innerHTML = getLapOverrideLabel(key);
			$lapSelector.appendChild($option);
		}
		var $option = document.createElement("option");
		$option.value = "-1";
		$option.innerHTML = language ? "Options...":"Gérer...";
		$lapSelector.appendChild($option);
		
		$lapSelector.value = selectedLapOverride;
	}
	else {
		document.getElementById("lapoverride-current").style.display = "none";
	}
}
function swapLapOverride(oldLapOverride, newLapOverride) {
	var createdLapOverride = lapOverrides[newLapOverride];
	for (var lapKey=1;lapKey<lapOverrides.length;lapKey++) {
		var lapOverride = lapOverrides[lapKey];
		if (lapOverride.imgData && lapOverride.imgData.data.overrideRef === oldLapOverride)
			lapOverride.imgData.data.overrideRef = createdLapOverride;
		if (lapOverride.interactions) {
			for (var j=0;j<lapOverride.interactions.length;j++) {
				if (lapOverride.interactions[j] === oldLapOverride)
					lapOverride.interactions[j] = createdLapOverride;
			}
		}
		if (lapOverride.requiredOverrides) {
			for (var j=0;j<lapOverride.requiredOverrides.length;j++) {
				if (lapOverride.requiredOverrides[j] === oldLapOverride)
					lapOverride.requiredOverrides[j] = createdLapOverride;
			}
		}
	}
}
function switchLapOverride($elt) {
	var value = $elt.value;
	if (value === '-1') {
		$elt.value = selectedLapOverride;
		showLapOverrideOptions();
		return;
	}
	selectLapOverride(+value);
}
function showHelp() {
	var $help = document.getElementById("help");
	document.body.removeChild($help);
	var $mask = createMask();
	$mask.id = "mask-help";
	$mask.classList.add("mask-dark");
	$mask.appendChild($help);
	$help.classList.add("fs-shown");
	$mask.close = function() {
		$mask.removeChild($help);
		$help.classList.remove("fs-shown");
		document.body.appendChild($help);
		this.defaultClose();
	};
	selectHelpTab(currentMode);
}
function selectHelpTab(mode) {
	document.getElementById("help-buttons").setValue(mode);
	helpChange({value:mode});
}
function closeHelp() {
	document.getElementById("mask-help").close();
}
function showItemRouteHelp(item, itemFr) {
	alert(language
		? "By default, " + item + " follow CPU routes. If you check this box on one or more routes, " + item + " follow only those routes."
		: "Par défaut, " + itemFr + " suivent les trajets des ordis. Si vous cochez cette case pour un ou plusieurs trajets, " + itemFr + " suivent uniquement ces trajets.");
}
function showOffroadBillBoostHelp() {
	alert(language ? "If checked, a Bullet Bill about to expire over this off-road has its duration extended, preventing the player from being affected by the off-road when the transformation ends." : "Si activé, un Bill Ball sur le point de terminer sur l'hors-piste prolonge sa durée, évitant ainsi au joueur de subir l'effet du hors-piste à la fin de la transformation.");
}
function showOffroadInvincibleHelp() {
	alert(language ? "If checked, players under the effect of a Star or a Mega Mushroom are still affected by this off-road." : "Si activé, les joueurs utilisant une étoile ou un Méga champi subissent quand même les effets du hors-piste.");
}
function showBgTransitionHelp() {
	alert(language ? "If checked, the map image and background will transition smoothly from the previous to the next one" : "Si coché, les images de la map et de l'arrière-plan changeront progressivement du précédent au suivant");
}
function showContinuousTimerHelp() {
	alert(language ? "If checked, the music will start at the same time point as the previous music, ensuring continuity between overrides" : "Si coché, la musique commencera au même moment que la musique précédente, permettant ainsi une continuité entre les modificateurs");
}
function bgTransitionChange(checked) {
	var editorTool = editorTools[currentMode];
	storeHistoryData(editorTool.data);
	editorTool.data.bg_transition = checked;
}
function showColorSelector() {
	var $mask = createMask();
	var editorTool = editorTools[currentMode];
	var bgColor = editorTool.data.out_color;
	var picker = new Picker({
		parent:$mask,
		popup:false,
		alpha: false,
		color: [bgColor.r,bgColor.g,bgColor.b,1],
		onChange: function(res) {
			var rgb = res.rgba;
			document.body.style.backgroundColor = "rgb("+rgb[0]+","+rgb[1]+","+rgb[2]+")";
		},
		onDone:function(res) {
			storeHistoryData(editorTool.data);
			var bgColor = editorTool.data.out_color;
			var rgb = res.rgba;
			bgColor.r = rgb[0];
			bgColor.g = rgb[1];
			bgColor.b = rgb[2];
			if (selectedLapOverride)
				editorTool.data.out_color_override = true;
			$mask.close();
		},
		onClose: function() {
			$mask.close();
		}
	});
	picker.domElement.onmousedown = function(e) {
		var lastClickEvent = $mask.onclick;
		$mask.onclick = function() {
			$mask.onclick = lastClickEvent;
		};
	}
	picker.domElement.oncontextmenu = function(e) {
		e.stopPropagation();
	}
	$mask.close = function(){
		$mask.defaultClose();
		applyColorSelector();
	};
	picker.openHandler();
}
function resetImageOptions() {
	var $editorImg = document.getElementById("editor-img");
	$editorImg.style.width = "";
	$editorImg.style.height = "";
}
function showImageOptions() {
	var $imageOptions = document.getElementById("image-options");
	var selectedImg = selectedLapOverride && {
		data: getImgOverridePayload(lapOverrides[selectedLapOverride].imgData || {})
	};
	$imageOptions.src = "changeMap.php" + document.location.search + (isBattle ? "&arenes=1" : "") + (selectedLapOverride ? ("&lap="+selectedLapOverride) : "") + (selectedImg ? ("&img_data="+JSON.stringify(selectedImg.data)) : "");
	document.body.removeChild($imageOptions);
	var $mask = createMask();
	$mask.id = "mask-image";
	$mask.classList.add("mask-dark");
	$mask.appendChild($imageOptions);
	$imageOptions.classList.add("fs-shown");
	$mask.close = function() {
		resetImageOptions();
		$mask.removeChild($imageOptions);
		$imageOptions.classList.remove("fs-shown");
		document.body.appendChild($imageOptions);
		this.defaultClose();
	};
}
function rotateImg(option) {
	if (option < 4) {
		var orientation = option*90;
		foreachCurrentImg(function(editorTool) {
			if (editorTool.rotate)
				editorTool.rotate(editorTool,orientation);
		});
		if (option%2) {
			var w = imgSize.w;
			imgSize.w = imgSize.h;
			imgSize.h = w;
		}
	}
	else {
		var axis = {};
		if (option == 4) {
			axis.coord = "x";
			axis.size = "w";
		}
		else {
			axis.coord = "y";
			axis.size = "h";
		}
		foreachCurrentImg(function(editorTool) {
			if (editorTool.flip)
				editorTool.flip(editorTool,axis);
		});
	}
	changes = true;
}
function resizeImg(scaleX,scaleY) {
	var scale = {x:scaleX,y:scaleY};
	imgSize.w = Math.round(imgSize.w*scale.x);
	imgSize.h = Math.round(imgSize.h*scale.y);
	foreachCurrentImg(function(editorTool) {
		if (editorTool.rescale)
			editorTool.rescale(editorTool,scale);
	});
	changes = true;
}
function foreachCurrentImg(callback) {
	storeCurrentLapOverride();
	var imageOwner = getImageOwner(selectedLapOverride);
	lapOverrides.forEach(function(lapOverride,lapKey) {
		if (getImageOwner(lapKey) !== imageOwner) return;
		if (lapOverride.imgData)
			lapOverride.imgData.src = imageOwner.imgData.src;
		restoreLapOverride(lapKey);
		for (var key in editorTools) {
			if (lapOverride.modesData[key].isSet)
				callback(editorTools[key]);
		}
	});
	restoreLapOverride(selectedLapOverride);
	if (!selectedLapOverride) {
		lapOverrides.forEach(function(lapOverride) {
			if (lapOverride.zone)
				handleZoneRescale(lapOverride.zone, callback);
			if (lapOverride.endZone)
				handleZoneRescale(lapOverride.endZone, callback);
		});
	}
}
function handleImageUpdate(src, data, callback) {
	lapOverrides[selectedLapOverride].imgData = { src: src, data: data };
	updateEditorImg(callback);
}
function handleImageDelete(callback) {
	delete lapOverrides[selectedLapOverride].imgData;
	updateEditorImg(callback);
}
function initOverrideSelector($selector) {
	for (var lapKey=0;lapKey<lapOverrides.length;lapKey++) {
		if (lapKey == selectedLapOverride) continue;
		if (!lapOverrides[lapKey].imgData) continue;
		if (lapOverrides[lapKey].imgData.data && !lapOverrides[lapKey].imgData.data.url) continue;
		var $option = document.createElement("option");
		$option.value = lapKey;
		$option.innerHTML = getLapOverrideLabel(lapKey);
		$selector.appendChild($option);
	}
	var currentValue = lapOverrides[selectedLapOverride] && lapOverrides[selectedLapOverride].imgData && lapOverrides[selectedLapOverride].imgData.data.overrideRef;
	if (!currentValue) return;
	var currentValueId = lapOverrides.indexOf(currentValue);
	if (currentValueId !== -1)
		$selector.value = currentValueId;
}
function handleImageFromOverride(overrideKey) {
	var overrideRef = lapOverrides[overrideKey];
	lapOverrides[selectedLapOverride].imgData = { src: overrideRef.imgData.src, data: {
		overrideKey: overrideKey,
		overrideRef: overrideRef
	}};
	updateEditorImg();
	changes = true;
}
function getImgOverridePayload(imgData) {
	var selectedData = imgData.data;
	if (!selectedData) return null;
	if (selectedData.overrideKey == null) return selectedData;
	var overrideKey = lapOverrides.indexOf(selectedData.overrideRef);
	if ((overrideKey === -1) || !lapOverrides[overrideKey].imgData || (lapOverrides[overrideKey].imgData.data && !lapOverrides[overrideKey].imgData.data.url))
		return null;
	return {
		local: 0,
		override: overrideKey,
	}
}
function handleZoneRescale(zones, callback) {
	return callback({
		rescale: function(self, scale) {
			for (var i=0;i<zones.length;i++) {
				var shape = dataToShape(zones[i]);
				rescaleShape(shape, scale);
				zones[i] = shapeToData(shape);
			}
		},
		rotate: function(self, orientation) {
			for (var i=0;i<zones.length;i++) {
				var shape = dataToShape(zones[i]);
				rotateShape(shape, imgSize, orientation);
				zones[i] = shapeToData(shape);
			}
		},
		flip: function(self, axis) {
			for (var i=0;i<zones.length;i++) {
				var shape = dataToShape(zones[i]);
				flipShape(shape, imgSize,axis);
				zones[i] = shapeToData(shape);
			}
		}
	});
}
function saveData(force) {
	try {
		_saveData(force);
	}
	catch (e) {
		console.error(e);
		fetch("api/logGameCrash.php", {
			method: "POST",
			body: new URLSearchParams({
				'error': e.stack
			})
		});
		alert(language
			? "A technical error occured while saving data\nThis incident has been reported and we'll work on fixing it.\nSorry for the inconvenience"
			: "Une erreur technique est survenue lors de la sauvegarde du circuit.\nCet incident a été signalé et nous allons travailler à sa correction.\nDésolé pour le désagrément"
		);
	}
}
function _saveData(force) {
	storeCurrentLapOverride();
	if (!confirmObsoleteChanges()) return;
	restoreLapOverride(0);
	var payload = {main:{theme:document.getElementById("theme-selector").getValue()}};
	if (document.getElementById("bg-transition").checked)
		payload.main.bgtransition = 1;
	var prevLapOverride = selectedLapOverride;
	selectedLapOverride = 0;
	for (var key in editorTools) {
		var editorTool = editorTools[key];
		editorTool.save(editorTool,payload);
	}
	var imgOverrides = {};
	var lapPayloadIds = { "0": 0 };
	for (var lapKey=1;lapKey<lapOverrides.length;lapKey++) {
		restoreLapOverride(lapKey);
		var lapPayload = {main:{}};
		var enabledModes = [];
		var lapOverride = lapOverrides[lapKey];
		selectedLapOverride = lapKey;
		for (var key in editorTools) {
			var selectedModeData = lapOverride.modesData[key];
			if (!selectedModeData.isSet) continue;
			var editorTool = editorTools[key];
			if (editorTool.disableOverride && editorTool.disableOverride(editorTool, lapOverride)) continue;
			editorTool.save(editorTool,lapPayload);
			enabledModes.push(key);
		}
		lapPayload.meta = {
			lap: lapOverride.lap, cp: lapOverride.checkpoint,
			time: lapOverride.time, endTime: lapOverride.endTime,
			zone: lapOverride.zone, endZone: lapOverride.endZone,
			zoneMeta: lapOverride.zoneMeta, endZoneMeta: lapOverride.endZoneMeta,
			endOnExit: lapOverride.endOnExit, endDelay: lapOverride.endDelay, impactAll: lapOverride.impactAll,
			requiredOverrides: lapOverride.requiredOverrides,
			challenge: lapOverride.challenge,
			modes: enabledModes
		};
		if (!payload.lapOverrides) payload.lapOverrides = [];
		payload.lapOverrides.push(lapPayload);
		lapPayloadIds[lapKey] = payload.lapOverrides.length;
		if (lapOverride.imgData)
			imgOverrides[lapPayloadIds[lapKey]] = getImgOverridePayload(lapOverride.imgData);
	}
	selectedLapOverride = prevLapOverride;
	for (var lapKey=1;lapKey<lapOverrides.length;lapKey++) {
		var lapPayloadId = lapPayloadIds[lapKey];
		if (!lapPayloadId) continue;
		var lapOverride = lapOverrides[lapKey];
		if (lapOverride.interactions) {
			var lapPayload = payload.lapOverrides[lapPayloadId-1];
			var lapInteractions = [];
			for (var j=0;j<lapOverride.interactions.length;j++) {
				var lapId = lapOverrides.indexOf(lapOverride.interactions[j]);
				var interactionId = lapPayloadIds[lapId];
				if (interactionId != null)
					lapInteractions.push(interactionId);
			}
			lapPayload.meta.interactions = lapInteractions;
		}
		if (lapOverride.requiredOverrides) {
			var lapPayload = payload.lapOverrides[lapPayloadId-1];
			var lapRequiredOverrides = [];
			for (var j=0;j<lapOverride.requiredOverrides.length;j++) {
				var lapId = lapOverrides.indexOf(lapOverride.requiredOverrides[j]);
				var requiredOverrideId = lapPayloadIds[lapId];
				if (requiredOverrideId != null)
					lapRequiredOverrides.push(requiredOverrideId);
			}
			lapPayload.meta.requiredOverrides = lapRequiredOverrides;
		}
	}
	for (var lapKey in imgOverrides) {
		var imgOverride = imgOverrides[lapKey];
		if (!imgOverride) {
			delete imgOverrides[lapKey];
			continue;
		}
		if (imgOverride.override) {
			imgOverride.override = lapPayloadIds[imgOverride.override];
			if (!imgOverride.override)
				delete imgOverrides[lapKey];
		}
	}
	restoreLapOverride(selectedLapOverride);
	var $mask = createMask();
	$mask.classList.add("mask-save");
	$mask.close = function(){};
	var $loading = document.createElement("div");
	$loading.className = "save-popup save-loading";
	$loading.innerHTML = language ? "Saving...":"Sauvegarde...";
	$mask.appendChild($loading);
	var req = new XMLHttpRequest();
	req.open("POST", isBattle ? "api/saveCourse.php" : "api/saveMap.php");
	req.setRequestHeader("Content-Type", "application/json;charset=UTF-8");
	var postData = {id:circuitId,payload:payload,imgOverrides:imgOverrides,partialOverrides:1};
	var collab = new URLSearchParams(document.location.search).get("collab");
	if (collab)
		postData.collab = collab;
	if (typeof dataVersion !== "undefined" && dataVersion !== null)
		postData.expectedVersion = dataVersion;
	if (force)
		postData.force = 1;
	req.send(JSON.stringify(postData));
	req.onload = function() {
		var responseText = req.responseText;
		var isSuccess = (responseText == 1) || (typeof responseText === "string" && responseText.indexOf("1:") === 0);
		if (responseText == 2) {
			showSaveConflictPopup($mask, $loading);
			return;
		}
		if (isSuccess) {
			if (typeof responseText === "string" && responseText.indexOf("1:") === 0)
				dataVersion = responseText.substring(2);
			$mask.removeChild($loading);
			$mask.close = $mask.defaultClose;
			changes = false;
			var $success = document.createElement("div");
			$success.onclick = function(e) {
				e.stopPropagation();
			};
			$success.className = "save-popup save-status save-success";
			var $popupMsg = document.createElement("div");
			$popupMsg.className = "save-msg";
			if (isBattle)
				$popupMsg.innerHTML = '<span class="save-icon">✔</span> '+ (language ? "Arena saved":"Arène sauvegardée") +'</span>';
			else
				$popupMsg.innerHTML = '<span class="save-icon">✔</span> '+ (language ? "Circuit saved":"Circuit sauvegardé") +'</span>';
			$success.appendChild($popupMsg);
			var $popupActions = document.createElement("div");
			$popupActions.className = "save-actions";
			var $popupOk = document.createElement("button");
			$popupOk.innerHTML = "Ok";
			$popupOk.onclick = function() {
				$mask.defaultClose();
			};
			$popupActions.appendChild($popupOk);
			var $popupAccess = document.createElement("button");
			$popupAccess.className = "save-access";
			if (isBattle)
				$popupAccess.innerHTML = language ? "Test arena":"Tester arène";
			else
				$popupAccess.innerHTML = language ? "Test circuit":"Tester circuit";
			$popupAccess.onclick = function() {
				var collab = new URLSearchParams(document.location.search).get("collab");
				document.location.href = (isBattle?"battle":"map")+".php?i="+circuitId+(collab ? "&collab="+collab : "");
			};
			$popupActions.appendChild($popupAccess);
			$success.appendChild($popupActions);
			$mask.appendChild($success);
			$popupOk.focus();
		}
		else
			this.onerror();
	};
	req.onerror = function() {
		$mask.removeChild($loading);
		$mask.close = $mask.defaultClose;
		var $error = document.createElement("div");
		$error.onclick = function(e) {
			e.stopPropagation();
		};
		$error.className = "save-popup save-status save-failure";
		var $popupMsg = document.createElement("div");
		$popupMsg.className = "save-msg";
		$popupMsg.innerHTML = '<span class="save-icon">×</span> '+ (language ? "Oops, An error occured... Check your connection":"Oups, une erreur est survenue... Vérifiez votre connexion") +'</span>';
		$error.appendChild($popupMsg);
		var $popupActions = document.createElement("div");
		$popupActions.className = "save-actions";
		var $popupRetry = document.createElement("button");
		$popupRetry.innerHTML = language ? "Retry":"Réessayer";
		$popupRetry.onclick = function() {
			$mask.defaultClose();
			saveData();
		};
		$popupActions.appendChild($popupRetry);
		var $popupUndo = document.createElement("button");
		$popupUndo.innerHTML = language ? "Undo":"Annuler";
		$popupUndo.onclick = function() {
			$mask.defaultClose();
		};
		$popupActions.appendChild($popupUndo);
		$error.appendChild($popupActions);
		$mask.appendChild($error);
		$popupRetry.focus();
	};
}
function showSaveConflictPopup($mask, $loading) {
	$mask.removeChild($loading);
	$mask.close = $mask.defaultClose;
	var $conflict = document.createElement("div");
	$conflict.onclick = function(e) {
		e.stopPropagation();
	};
	$conflict.className = "save-popup save-status save-conflict";
	var $popupMsg = document.createElement("div");
	$popupMsg.className = "save-msg";
	$popupMsg.innerHTML = '⚠️ '+ (language
		? ((isBattle ?"The arena" : "The circuit") + (" has been modified somewhere else since you opened it in the editor.<br />If you save it, you may overwrite these modifications."))
		: ((isBattle ? "L'arène a été modifiée" : "Le circuit a été modifié") + " ailleurs depuis que vous l'avez ouvert dans l'éditeur.<br />Si vous sauvegardez, vous risquez d'écraser ces modifications.")
	);
	$conflict.appendChild($popupMsg);
	var $popupActions = document.createElement("div");
	$popupActions.className = "save-actions";
	var $popupOverride = document.createElement("button");
	$popupOverride.innerHTML = language ? "Save anyway":"Sauvegarder quand même";
	$popupOverride.onclick = function() {
		$mask.defaultClose();
		saveData(true);
	};
	$popupActions.appendChild($popupOverride);
	var $popupReload = document.createElement("button");
	$popupReload.innerHTML = language ? "Reload":"Recharger";
	$popupReload.onclick = function() {
		document.location.reload();
	};
	$popupActions.appendChild($popupReload);
	var $popupCancel = document.createElement("button");
	$popupCancel.innerHTML = language ? "Cancel":"Annuler";
	$popupCancel.onclick = function() {
		$mask.defaultClose();
	};
	$popupActions.appendChild($popupCancel);
	$conflict.appendChild($popupActions);
	$mask.appendChild($conflict);
	$popupCancel.focus();
}
function restoreData(payload) {
	for (var key in editorTools) {
		var editorTool = editorTools[key];
		try {
			if (editorTool.prerestore)
				editorTool.prerestore(editorTool);
			if (payload)
				editorTool.restore(editorTool,payload);
			if (editorTool.postrestore)
				editorTool.postrestore(editorTool);
		}
		catch (e) {
			console.log(e.stack);
		}
	}
	if (!payload) return;
	if (payload.lapOverrides) {
		storeCurrentLapOverride();
		// Indexed like the saved references: 0 is the base track, the overrides start at 1
		var savedOverrides = [lapOverrides[0]];
		for (var i=0;i<payload.lapOverrides.length;i++) {
			var lapOverride = payload.lapOverrides[i];
			var lapModes = lapOverride.meta.modes;
			var lapOpts = Object.assign({
				imgData: imgData.lapOverrides && imgData.lapOverrides[i+1],
			}, lapOverride.meta);
			var lapKey = initLapOverride(lapOpts, lapOverrides.length);
			savedOverrides.push(lapOverrides[lapKey]);
			var lapModesData = lapOverrides[lapKey].modesData;
			for (var j=0;j<lapModes.length;j++) {
				var key = lapModes[j];
				var editorTool = editorTools[key];
				try {
					editorTool.restore(editorTool,lapOverride);
					lapModesData[key].isSet = true;
					if (editorTool.partial && lapOverride[editorTool.partial.payload_key])
						lapModesData[key].isPartial = true;
				}
				catch (e) {
					console.log(e.stack);
				}
			}
		}
		for (var i=0;i<payload.lapOverrides.length;i++) {
			var lapOverride = payload.lapOverrides[i];
			var lapInteractions = lapOverride.meta.interactions;
			if (lapInteractions) {
				var lapInteractionsData = [];
				for (var j=0;j<lapInteractions.length;j++) {
					var interactionId = lapInteractions[j];
					lapInteractionsData.push(savedOverrides[interactionId]);
				}
				savedOverrides[i+1].interactions = lapInteractionsData;
			}
			var lapRequiredOverrides = lapOverride.meta.requiredOverrides;
			if (lapRequiredOverrides) {
				var lapRequiredOverridesData = [];
				for (var j=0;j<lapRequiredOverrides.length;j++) {
					var requiredOverrideId = lapRequiredOverrides[j];
					lapRequiredOverridesData.push(savedOverrides[requiredOverrideId]);
				}
				savedOverrides[i+1].requiredOverrides = lapRequiredOverridesData;
			}
		}
		for (var i=0;i<lapOverrides.length;i++) {
			var imgOverride = lapOverrides[i].imgData;
			if (imgOverride && imgOverride.data && (imgOverride.data.override != null)) {
				var overrideRef = savedOverrides[imgOverride.data.override];
				imgOverride.data = {
					overrideKey: lapOverrides.indexOf(overrideRef),
					overrideRef: overrideRef
				}
			}
		}
		restoreLapOverride(0);
		applyLapOverrideSelector();
	}
	if ("dark" === payload.main.theme) {
		document.getElementById("theme-selector").setValue(payload.main.theme);
		themeChange({value:payload.main.theme});
	}
}
var customDecors = {};
function showDecorEditor() {
	window.open('chooseDecor.php','chose','scrollbars=1, resizable=1, width=500, height=500');
}
function getDecorKey(decor) {
	return "custom-"+decor.id;
}
function getActualDecorType(type) {
	if (customDecors[type])
		return customDecors[type].type;
	return type;
}
function selectCustomDecor(decor) {
	var decorCopy = {};
	for (var key in decor)
		decorCopy[key] = decor[key];
	decor = decorCopy;
	var decorKey = getDecorKey(decor);
	if (customDecors[decorKey]) return;
	customDecors[decorKey] = decor;
	var $btnDecor = document.createElement("button");
	$btnDecor.setAttribute("value", decorKey);
	$btnDecor.className = "radio-button radio-button-25 radio-button-decor button-img fancy-title";
	var $btnAdd = document.getElementById("decor-selector-more");
	$btnAdd.blur();
	var $decorSelector = document.getElementById("decor-selector");
	$decorSelector.insertBefore($btnDecor, $btnAdd);
	initRadioButton($btnDecor, $decorSelector);
	if (decor.ld) {
		feedCustomDecorData($btnDecor,decor);
		if (currentMode === "decor") {
			$decorSelector.setValue(decorKey);
			decorChange();
		}
	}
	return $btnDecor;
}
function feedCustomDecorData($btnDecor,decor) {
	$btnDecor.title = decor.name;
	$btnDecor.style.backgroundImage = "url('"+ decor.ld +"')";
	if ($btnDecor.title)
		initFancyTitle($btnDecor);
}
function fetchCustomDecorData($btnDecor,decor) {
	xhr("getDecorData.php?id="+decor.id, null, function(res) {
		res = JSON.parse(res);
		if (res)
			feedCustomDecorData($btnDecor,res);
		return true;
	});
}
var commonTools = {
	"walls": {
		"partial": {
			payload_key: "collisionPatch",
			get_lists: function(data) {
				return [data];
			},
			labels: {
				change: language ? "Change some walls":"Modifier certains murs",
				replace: language ? "Replace all walls":"Remplacer tous les murs"
			}
		},
		"resume" : function(self) {
			self.state.point = createRectangle({x:-1,y:-1});
			self.state.shape = "rectangle";
			if (isPartialMode())
				resumePartialShapes(self);
			else {
				var data = self.data;
				self.data = [];
				resumeShapes(self,data, function(wall,iData) {
					if (iData.z !== undefined) {
						storeHistoryData(self.data);
						wall.z = iData.z;
					}
				});
			}
			replaceNodeType(self);
			document.getElementById("walls-shape").setValue(self.state.shape);
		},
		"get_shapes" : function(self) {
			return self.data;
		},
		"get_label" : function(wall) {
			return wall.z == null ? "" : wall.z;
		},
		"get_menu" : function(self,item) {
			return [{
				text: (language ? "Wall height...":"Hauteur mur..."),
				click: function() {
					self._prompt_height(self,item);
				}
			}];
		},
		"_prompt_height" : function(self,item) {
			var defaultVal = 1;
			var enteredVal = prompt(language ? "Enter value...":"Entrer une valeur...", item.shape.z || defaultVal);
			if (enteredVal == null) return;
			if (enteredVal !== "") {
				enteredVal = +enteredVal;
				if (enteredVal === defaultVal)
					enteredVal = "";
			}
			if (enteredVal >= 0) {
				storeHistoryData(self.data);
				editItem(self,item, {z: (enteredVal === "") ? undefined : enteredVal});
				renderShapes(self);
			}
		},
		"click" : clickShapeBuilder,
		"move" : moveShapeBuilder,
		"ctxmenu" : showPasteCtxMenu(),
		"round_on_pixel" : function(self) {
			return self.state.shape == "polygon";
		},
		"save" : function(self,payload) {
			if (selectedLapOverride && lapOverrides[selectedLapOverride].modesData.walls.isPartial) {
				payload.collisionPatch = getShapePatches([self.data], getBaseLists(self,"walls"))[0];
				return;
			}
			payload.collision = [];
			var collisionProps = {}, hasCollisionProps = false;
			for (var i=0;i<self.data.length;i++) {
				var iData = self.data[i];
				payload.collision.push(shapeToData(iData));
				if (iData.z != null) {
					collisionProps[i] = {z:iData.z};
					hasCollisionProps = true;
				}
			}
			if (hasCollisionProps)
				payload.collisionProps = collisionProps;
		},
		"restore" : function(self,payload) {
			if (payload.collisionPatch) {
				Array.prototype.push.apply(self.data, shapePatchToData(payload.collisionPatch, getBaseLists(self,"walls")[0]));
				return;
			}
			var collisionProps = payload.collisionProps || {};
			for (var i=0;i<payload.collision.length;i++) {
				var iData = dataToShape(payload.collision[i]);
				if (collisionProps[i])
					iData.z = collisionProps[i].z;
				self.data.push(iData);
			}
		},
		"rescale" : function(self, scale) {
			for (var i=0;i<self.data.length;i++)
				rescaleShape(self.data[i], scale);
		},
		"rotate" : function(self, orientation) {
			for (var i=0;i<self.data.length;i++)
				rotateShape(self.data[i], imgSize,orientation);
		},
		"flip" : function(self, axis) {
			for (var i=0;i<self.data.length;i++)
				flipShape(self.data[i], imgSize,axis);
		}
	},
	"offroad": {
		"partial": {
			payload_key: "horspistesPatch",
			get_lists: function(data) {
				return data;
			},
			labels: {
				change: language ? "Change some off-road areas":"Modifier certains hors-piste",
				replace: language ? "Replace all off-road areas":"Remplacer tous les hors-piste"
			}
		},
		"init" : function(self) {
			self.data = [];
			addMissingOffroadLists(self.data);
		},
		"resume" : function(self) {
			self.state.point = createRectangle({x:-1,y:-1});
			var offroadType = +document.getElementById("offroad-type").value;
			var oldData = self.data[offroadType] || [];
			var isPartial = isPartialMode();
			self.data[offroadType] = isPartial ? oldData : [];
			self.state.type = offroadType;
			self.state.data = self.data[offroadType];
			self.state.shape = "rectangle";
			if (isPartial)
				resumePartialShapes(self);
			else
				resumeShapes(self,oldData);
			replaceNodeType(self);
			document.getElementById("offroad-shape").setValue(self.state.shape);
		},
		"get_shapes" : function(self) {
			return self.state.data;
		},
		"click" : clickShapeBuilder,
		"move" : moveShapeBuilder,
		"ctxmenu" : showPasteCtxMenu({
			selfData: function(self) { return self.state.data }
		}),
		"round_on_pixel" : function(self) {
			return self.state.shape == "polygon";
		},
		"save" : function(self,payload) {
			if (selectedLapOverride && lapOverrides[selectedLapOverride].modesData.offroad.isPartial) {
				payload.horspistesPatch = {};
				getShapePatches(self.data, getBaseLists(self,"offroad")).forEach(function(patch,i) {
					var profile = customOffroadProfiles[i-hpTypes.length];
					if (Object.keys(patch).length && (!profile || profile.id))
						payload.horspistesPatch[profile ? "custom-"+profile.id : hpTypes[i]] = patch;
				});
				return;
			}
			payload.horspistes = {};
			for (var i=0;i<hpTypes.length;i++) {
				var iData = self.data[i];
				if (iData.length) {
					var iPayload = [];
					for (var j=0;j<iData.length;j++)
						iPayload.push(shapeToData(iData[j]));
					payload.horspistes[hpTypes[i]] = iPayload;
				}
			}
			for (var i=0;i<customOffroadProfiles.length;i++) {
				var profile = customOffroadProfiles[i];
				if (!profile.id) continue;
				var iData = self.data[hpTypes.length + i] || [];
				if (!iData.length) continue;
				var shapes = [];
				for (var j=0;j<iData.length;j++)
					shapes.push(shapeToData(iData[j]));
				payload.horspistes["custom-"+profile.id] = shapes;
			}
		},
		"restore" : function(self,payload) {
			var isOverride = !!payload.meta;
			var patches = payload.horspistesPatch;
			var offroads = patches || payload.horspistes;
			var baseLists = patches && getBaseLists(self,"offroad");
			function getShapes(iPayload,i) {
				if (patches)
					return shapePatchToData(iPayload, baseLists[i] || []);
				return iPayload.map(dataToShape);
			}
			self.data.length = 0;
			for (var i=0;i<hpTypes.length;i++) {
				var iPayload = (offroads || {})[hpTypes[i]];
				self.data.push(iPayload ? getShapes(iPayload,i) : []);
			}
			var $select = document.getElementById("offroad-type");
			if (!isOverride && $select) {
				var existingOpts = $select.querySelectorAll('option.custom-offroad-option');
				for (var i=0;i<existingOpts.length;i++)
					existingOpts[i].parentNode.removeChild(existingOpts[i]);
			}
			addMissingOffroadLists(self.data);
			if (offroads) {
				for (var key in offroads) {
					if (key.indexOf("custom-") !== 0) continue;
					var id = parseInt(key.slice(7), 10);
					if (!id) continue;
					var profileIdx = -1;
					for (var p=0;p<customOffroadProfiles.length;p++) {
						if (customOffroadProfiles[p].id === id) { profileIdx = p; break; }
					}
					var isNewProfile = (profileIdx < 0);
					if (isNewProfile) {
						profileIdx = customOffroadProfiles.length;
						addCustomOffroadProfile({
							id: id,
							name: (language ? "Loading..." : "Chargement..."),
							strength: 1,
							slippery: false,
							drifting: false,
							billBoost: true,
							affectsInvincible: false
						});
					}
					self.data[hpTypes.length + profileIdx] = getShapes(offroads[key] || [], hpTypes.length + profileIdx);
					if (isNewProfile)
						hydrateCustomOffroadProfile(profileIdx, id);
				}
			}
		},
		"rescale" : function(self, scale) {
			for (var i=0;i<self.data.length;i++) {
				var iData = self.data[i];
				for (var j=0;j<iData.length;j++)
					rescaleShape(iData[j], scale);
			}
		},
		"rotate" : function(self, orientation) {
			for (var i=0;i<self.data.length;i++) {
				var iData = self.data[i];
				for (var j=0;j<iData.length;j++)
					rotateShape(iData[j], imgSize,orientation);
			}
		},
		"flip" : function(self, axis) {
			for (var i=0;i<self.data.length;i++) {
				var iData = self.data[i];
				for (var j=0;j<iData.length;j++)
					flipShape(iData[j], imgSize,axis);
			}
		}
	},
	"holes": {
		"_shape_selector_id": "holes-shape",
		"_respawn_selector_id": "respawn-type",
		"_deleteItem": function(self, shape,respawnNode, data) {
			$editor.removeChild(shape);
			if (respawnNode) {
				$editor.removeChild(respawnNode.origin);
				var lines = respawnNode.lines;
				for (var i=0;i<lines.length;i++)
					$editor.removeChild(lines[i]);
			}
			self.state.respawnNode = null;
			storeHistoryData(self.data);
			removeFromArray(self.data,data);
		},
		"_defineRespawn": function(self, data) {
			var respawnNode = createArrowNode({x:-10,y:-10},self.state.orientation);
			var respawn = {x:-10,y:-10};
			moveArrowNode(respawnNode,respawn, {
				on_apply: function() {
					data.respawn = respawn;
				}
			});
			return respawnNode;
		},
		"_initRespawn": function(self, shape,respawnNode, data) {
			var lastRotateTime = 0;
			respawnNode.origin.classList.add("hover-toggle");
			respawnNode.origin.onclick = function(e) {
				if (e) e.stopPropagation();
				var nRotateTime = new Date().getTime();
				if (nRotateTime > lastRotateTime+2500)
					storeHistoryData(self.data);
				lastRotateTime = nRotateTime;
				data.orientation = Math.round(data.orientation+1)%4;
				self.state.orientation = data.orientation;
				respawnNode.rotate(data.orientation);
			};
			respawnNode.origin.oncontextmenu = function(e) {
				return showContextOnElt(e,shape, [{
					text: (language ? "Rotate 90°":"Rotation 90°"),
					click: function() {
						respawnNode.origin.onclick();
					}
				}, {
					text: (language ? "Rotate custom...":"Rotation libre..."),
					click: function() {
						rotateArrowNode(respawnNode,data,data.respawn);
					}
				}, {
					text: (language ? "Move":"Déplacer"),
					click: function() {
						moveArrowNode(respawnNode,data.respawn);
					}
				}, {
					text:(language ? "Delete":"Supprimer"),
					click:function() {
						self._resetRespawn(self, respawnNode, data);
					}
				}]);
			};
		},
		"_resetRespawn": function(self, respawnNode, data) {
			$editor.removeChild(respawnNode.origin);
			var lines = respawnNode.lines;
			for (var i=0;i<lines.length;i++)
				$editor.removeChild(lines[i]);
			storeHistoryData(self.data);
			data.respawn = null;
		},
		"resume" : function(self) {
			self.state.point = createRectangle({x:-1,y:-1});
			self.state.orientation = 2;
			self.state.shape = "rectangle";
			var data = self.data;
			self.data = [];
			for (var i=0;i<data.length;i++) {
				var iData = data[i];
				self.state.shape = iData.type;
				if (self._respawn_selector_id) {
					if ((i < data.length - 1) || iData.respawn)
						self.state.respawnType = iData.respawn ? 'manual' : 'cp';
					else
						self.state.respawnType = document.getElementById(self._respawn_selector_id).value;
				}
				else
					self.state.respawnType = 'manual';
				if (undefined !== iData.orientation)
					self.state.orientation = iData.orientation;
				var extra = getExtraForResume(iData);
				switch (iData.type) {
				case "rectangle":
					self.click(self,iData,extra);
					self.click(self,{x:iData.x+iData.w,y:iData.y+iData.h},extra);
					break;
				case "polygon":
					for (var j=0;j<iData.points.length;j++)
						self.click(self,iData.points[j],extra);
					self.state.nodes[0].circle.onclick();
					break;
				}
				if (iData.respawn)
					self.click(self,iData.respawn,extra);
			}
			replaceNodeType(self);
			document.getElementById(self._shape_selector_id).setValue(self.state.shape);
			if (self._respawn_selector_id) {
				if (self.state.respawnType)
					document.getElementById(self._respawn_selector_id).value = self.state.respawnType;
				else
					self.state.respawnType = document.getElementById(self._respawn_selector_id).value;
			}
			var $checkpointRespawn = document.getElementById("checkpoint-respawn-reset");
			if ($checkpointRespawn)
				$checkpointRespawn.style.display = "";
		},
		"click" : function(self,point,extra) {
			var respawnNode = self.state.respawnNode;
			if (respawnNode) {
				if (extra.oob)
					return;
				storeHistoryData(self.data);
				var data = self.data[self.data.length-1];
				data.respawn = point;
				respawnNode.move(point);
				var shape = self.state.currentshape;
				delete self.state.currentshape;
				self._initRespawn(self, shape,respawnNode, data);
				handlePaste(shape,data,extra);
				delete self.state.respawnNode;
			}
			else {
				var selectedShape = self.state.shape;
				switch (selectedShape) {
				case "rectangle":
					if (self.state.rectangle)
						appendRectangleBuilder(self,point);
					else {
						if (!extra.oob) {
							startRectangleBuilder(self,point, {
								on_apply: function(rectangle,data) {
									self.state.currentshape = rectangle;
									data.orientation = self.state.orientation;
									self.data.push(data);
									if (self.state.respawnType !== 'cp')
										self.state.respawnNode = createArrowNode({x:-10,y:-10},self.state.orientation);
									var respawnNode = self.state.respawnNode;
									rectangle.oncontextmenu = function(e) {
										if (respawnNode && self.state.currentshape === rectangle) return;
										return showContextOnElt(e,rectangle, [{
											text: (language ? "Resize":"Redimensionner"),
											click: function() {
												resizeRectangle(rectangle,data);
											}
										}, {
											text: (language ? "Move":"Déplacer"),
											click: function() {
												moveRectangle(rectangle,data);
											}
										}, {
											text: (language ? "Copy":"Copier"),
											click: function() {
												copyShape(data);
											}
										}, data.respawn ? {
											text: (language ? "Remove ↗":"Supprimer ↗"),
											click: function() {
												self._resetRespawn(self, respawnNode, data);
												respawnNode = null;
											}
										} : {
											text: (language ? "Respawn...":"Respawn..."),
											click: function() {
												respawnNode = self._defineRespawn(self, data);
												self._initRespawn(self, rectangle,respawnNode, data);
											}
										}, {
											text:(language ? "Delete":"Supprimer"),
											click:function() {
												self._deleteItem(self, rectangle,respawnNode, data);
											}
										}]);
									};
								}
							});
						}
					}
					break;
				case "polygon":
					if (self.state.polygon)
						appendPolygonBuilder(self,point);
					else {
						if (!extra.oob) {
							startPolygonBuilder(self,point, {
								on_apply: function(polygon,points) {
									self.state.currentshape = polygon;
									var data = {type:"polygon",points:points};
									data.orientation = self.state.orientation;
									self.data.push(data);
									polygon.setAttribute("stroke-width", 1);
									if (self.state.respawnType !== 'cp')
										self.state.respawnNode = createArrowNode(deepCopy(point),self.state.orientation);
									var respawnNode = self.state.respawnNode;
									polygon.oncontextmenu = function(e) {
										if (respawnNode && self.state.currentshape === polygon) return;
										return showContextOnElt(e,polygon, [{
											text: (language ? "Edit":"Modifier"),
											click: function() {
												editPolygon(polygon,data);
											}
										}, {
											text: (language ? "Move":"Déplacer"),
											click: function() {
												movePolygon(polygon,data);
											}
										}, {
											text: (language ? "Copy":"Copier"),
											click: function() {
												copyShape(data);
											}
										}, respawnNode ? {
											text: (language ? "Remove ↗":"Supprimer ↗"),
											click: function() {
												self._resetRespawn(self, respawnNode, data);
												respawnNode = null;
											}
										} : {
											text: (language ? "Respawn...":"Respawn..."),
											click: function() {
												respawnNode = self._defineRespawn(self, data);
												self._initRespawn(self, polygon,respawnNode, data);
											}
										}, {
											text:(language ? "Delete":"Supprimer"),
											click:function() {
												self._deleteItem(self, polygon,respawnNode, data);
											}
										}]);
									};
								}
							});
						}
					}
					break;
				}
			}
		},
		"move" : function(self,point,extra) {
			if (self.state.respawnNode)
				self.state.respawnNode.move(point);
			else {
				var selectedShape = self.state.shape;
				switch (selectedShape) {
				case "rectangle":
					moveRectangleBuilder(self,point);
					break;
				case "polygon":
					movePolygonBuilder(self,point);
					break;
				}
			}
		},
		"ctxmenu" : showPasteCtxMenu({
			disabled: function(self) { return !!self.state.respawnNode }
		}),
		"round_on_pixel" : function(self) {
			return self.state.respawnNode || (self.state.shape == "polygon");
		},
		"save" : function(self,payload) {
			payload.trous = [[],[],[],[]];
			for (var i=0;i<self.data.length;i++) {
				var iData = self.data[i];
				var shape = shapeToData(iData);
				var respawn = iData.respawn ? pointToData(iData.respawn) : null;
				var orientation = respawn ? (iData.orientation||0) : "cp";
				if (!payload.trous[orientation]) {
					if (Array.isArray(payload.trous)) {
						var nTrous = {};
						for (var j=0;j<payload.trous.length;j++) {
							if (payload.trous[j].length)
								nTrous[j] = payload.trous[j];
						}
						payload.trous = nTrous;
					}
					payload.trous[orientation] = [];
				}
				payload.trous[orientation].push(respawn ? [shape,respawn] : [shape]);
			}
		},
		"restore" : function(self,payload) {
			for (var j in payload.trous) {
				for (var i=0;i<payload.trous[j].length;i++) {
					var iPayload = payload.trous[j][i];
					var iData = dataToShape(iPayload[0]);
					iData.respawn = iPayload[1] ? dataToNullablePoint(iPayload[1]) : undefined;
					if (iData.respawn)
						iData.orientation = +j;
					self.data.push(iData);
				}
			}
		},
		"prerestore": function(self) {
			var data = self.data;
			var lastData = data[data.length-1];
			if (lastData && !lastData.respawn)
				lastData = data[data.length-2];
			if (lastData && self._respawn_selector_id)
				document.getElementById(self._respawn_selector_id).value = lastData.respawn ? 'manual' : 'cp';
		},
		"rescale" : function(self, scale) {
			for (var i=0;i<self.data.length;i++) {
				var iData = self.data[i];
				rescaleShape(iData, scale);
				rescaleNullablePoint(iData.respawn, scale);
			}
		},
		"rotate" : function(self, orientation) {
			for (var i=0;i<self.data.length;i++) {
				var iData = self.data[i];
				rotateShape(iData, imgSize,orientation);
				rotateNullablePoint(iData.respawn, imgSize,orientation);
				if (undefined !== iData.orientation)
					iData.orientation = (iData.orientation + 4-orientation/90)%4;
			}
		},
		"flip" : function(self, axis) {
			for (var i=0;i<self.data.length;i++) {
				var iData = self.data[i];
				flipShape(iData, imgSize,axis);
				flipNullablePoint(iData.respawn, imgSize,axis);
				if (iData.orientation != null) {
					if (axis.coord == "x")
						iData.orientation = (4 - iData.orientation) % 4;
					else
						iData.orientation = (6 - iData.orientation) % 4;
				}
			}
		}
	},
	"items": {
		"init" : function(self) {
			self.data = {points: [], extra: {}};
		},
		"resume" : function(self) {
			self.state.boxSize = {w:8,h:8};
			self.state.point = createBox(self.state.boxSize);
			self.state.point.classList.add("noclick");
			if (!self.data.extra) self.data.extra = {};
			if (!self.data.extra.arme)
				self.data.extra.arme = {route:[]};
			var routeData = self.data.extra.arme.route;
			var $itemsOption = document.getElementById("items-option");
			if (routeData.length === 0) {
				if ($itemsOption) {
					$itemsOption.style.display = "none";
					$itemsOption.className = "items-option-decors";
				}
				self.state.selectedTool = 0;
				self.state.currentTraject = -1;
				var data = self.data.points;
				self.data.points = [];
				for (var i=0;i<data.length;i++)
					self.click(self,data[i],{});
				return;
			}
			if ($itemsOption) $itemsOption.style.display = "";
			var $itemsTraject = document.getElementById("items-traject");
			var prevTraject = $itemsTraject.children.length ? +$itemsTraject.value : 0;
			initRouteSelector($itemsTraject, routeData.length);
			if (prevTraject >= 0 && prevTraject < routeData.length)
				$itemsTraject.value = prevTraject;
			self.state.selectedTool = 0;
			if ($itemsOption && $itemsOption.className === "items-option-trajects")
				self.state.selectedTool = 1;
			if (self.state.selectedTool == 0) {
				self.state.currentTraject = +(document.getElementById("items-currenttraject").value || -1);
				if (self.state.currentTraject >= routeData.length)
					self.state.currentTraject = -1;
				var $currentTrajectSelector = document.getElementById("items-currenttraject");
				$currentTrajectSelector.innerHTML = "";
				var $noneOption = document.createElement("option");
				$noneOption.value = -1;
				$noneOption.innerHTML = (language ? "None":"Aucun");
				$currentTrajectSelector.appendChild($noneOption);
				for (var i=0;i<routeData.length;i++) {
					var $currentTrajectOption = document.createElement("option");
					$currentTrajectOption.value = i;
					$currentTrajectOption.innerHTML = (i+1);
					$currentTrajectSelector.appendChild($currentTrajectOption);
				}
				$currentTrajectSelector.value = self.state.currentTraject;
				var data = self.data.points;
				self.data.points = [];
				var defaultTraject = self.state.currentTraject;
				self.state.currentTraject = -1;
				for (var i=0;i<data.length;i++) {
					var iData = data[i];
					self.click(self,iData,{});
				}
				self.state.currentTraject = defaultTraject;
			}
			else {
				var points = self.data.points;
				for (var i=0;i<points.length;i++) {
					var ghost = createBox(self.state.boxSize);
					ghost.classList.add("noclick", "ghost");
					setBoxPos(ghost, points[i], self.state.boxSize);
				}
				var traject = +document.getElementById("items-traject").value;
				initRouteBuilder(self,routeData,traject);
			}
		},
		"click" : function(self,point,extra) {
			if (extra.oob)
				return;
			if (self.state.traject !== undefined) {
				appendRouteBuilder(self,point,extra);
				return;
			}
			self.move(self,point,extra);
			storeHistoryData(self.data);
			if (point.traject == null && self.state.currentTraject != null && self.state.currentTraject >= 0) {
				point.traject = self.state.currentTraject;
				if (point.speed == null) point.speed = 1;
			}
			self.data.points.push(point);

			var boxCntText = document.createElementNS(SVG, "text");
			boxCntText.setAttribute("class", "dark noclick");
			boxCntText.setAttribute("font-size", 8);
			boxCntText.setAttribute("text-anchor", "middle");
			boxCntText.setAttribute("dominant-baseline", "middle");

			var box = self.state.point;
			box.retext = function() {
				var label = "";
				boxCntText.style.textDecorationLine = "";
				if (point.nb && point.nb > 1) {
					label = point.nb;
					if (point.traject != null)
						boxCntText.style.textDecorationLine = "line-through";
				}
				else if (point.traject != null) label = "↗";
				boxCntText.innerHTML = label;
			};
			box.reposition = function(nData) {
				boxCntText.setAttribute("x", nData.x);
				boxCntText.setAttribute("y", nData.y+1);
			};
			box.retext();
			box.reposition(point);
			$editor.appendChild(boxCntText);

			box.classList.remove("noclick");
			box.oncontextmenu = function(e) {
				hideBox(self.state.point,self.state.boxSize);
				var doubleCheck = (point.nb > 1) ? "✔ ":"";
				var trajectLabel = (point.traject != null)
					? "✔ "+(language ? "Route":"Trajet")+" "+(point.traject+1)
					: (language ? "Move along route...":"Suivre un trajet...");
				var moveOptions = {
					on_apply: function(nData) {
						box.reposition(nData);
					},
					on_start_move: function() {
						boxCntText.style.display = "none";
					},
					on_end_move: function() {
						boxCntText.style.display = "";
					}
				};
				var menuOptions = [{
					text: (language ? "Move":"Déplacer"),
					click: function() {
						moveBox(box,point,self.state.boxSize, moveOptions);
					}
				}, {
					text:(language ? "Delete":"Supprimer"),
					click:function() {
						$editor.removeChild(box);
						$editor.removeChild(boxCntText);
						storeHistoryData(self.data);
						removeFromArray(self.data.points,point);
					}
				}, {
					text: doubleCheck + (language ? "Double item":"Double objet"),
					click:function() {
						storeHistoryData(self.data);
						if (point.nb > 1)
							delete point.nb;
						else
							point.nb = 2;
						box.retext();
					}
				}, {
					text: trajectLabel,
					click:function() {
						var routeData = self.data.extra.arme.route;
						var nbRoutes = routeData.length;
						if (nbRoutes === 0) {
							pendingTrajectCallback = function(newIndex) {
								storeHistoryData(self.data);
								point.traject = newIndex;
								if (point.speed == null) point.speed = 1;
								manageItemsTrajects();
							};
							showTrajectOptions("items");
							return;
						}
						var msg = language ? "Enter route number (1-"+nbRoutes+"), or leave empty to reset to a static item" : "Entrer n° de trajet (1-"+nbRoutes+"), ou laisser vide pour réinitialiser à un objet immobile";
						var defaultVal = (point.traject != null) ? (point.traject+1) : "";
						var newTraject = prompt(msg, defaultVal);
						if (newTraject == null) return;
						storeHistoryData(self.data);
						if (newTraject === "") {
							delete point.traject;
							delete point.speed;
						}
						else {
							newTraject = (+newTraject)-1;
							if (isNaN(newTraject) || newTraject < 0 || newTraject >= nbRoutes) return;
							point.traject = newTraject;
							if (point.speed == null) point.speed = 1;
						}
						box.retext();
					}
				}];
				if (point.traject != null) {
					menuOptions.push({
						text: (language ? "Speed...":"Vitesse..."),
						click: function() {
							var newSpeed = prompt(language ? "Edit speed (Default is 1)":"Modifier la vitesse (Défaut 1)", point.speed);
							if (newSpeed == null || newSpeed === "") return;
							newSpeed = +newSpeed;
							if (isNaN(newSpeed) || newSpeed < 0) return;
							newSpeed = Math.min(newSpeed, 100);
							storeHistoryData(self.data);
							point.speed = newSpeed;
						}
					});
				}
				return showContextOnElt(e,box,menuOptions);
			};
			self.state.point = createBox(self.state.boxSize);
			self.state.point.classList.add("noclick");
		},
		"move" : function(self,point,extra) {
			if (self.state.traject !== undefined)
				moveRouteBuilder(self,point,extra);
			else
				setBoxPos(self.state.point,point,self.state.boxSize);
		},
		"round_on_pixel" : function(self) {
			return (self.state.traject !== undefined);
		},
		"save" : function(self,payload) {
			payload.arme = [];
			var points = self.data.points || [];
			for (var i=0;i<points.length;i++) {
				var iData = points[i];
				var iPayload = pointToData(iData);
				if ((iData.nb && iData.nb > 1) || (iData.traject != null))
					iPayload.push(iData.nb || 1);
				if (iData.traject != null) {
					iPayload.push(iData.traject);
					if (iData.speed != null && iData.speed !== 1)
						iPayload.push(iData.speed);
				}
				payload.arme.push(iPayload);
			}
			var armeExtra = self.data.extra && self.data.extra.arme;
			if (armeExtra && armeExtra.route) {
				var routeData = armeExtra.route;
				if ((routeData.length != 1) || routeData[0].points.length) {
					payload.itemparams = {
						path: [],
						closed: []
					};
					var armePayload = payload.itemparams;
					for (var i=0;i<routeData.length;i++) {
						armePayload.path.push(polyToData(routeData[i].points));
						armePayload.closed.push(routeData[i].closed ? 1:0);
					}
				}
			}
		},
		"restore" : function(self,payload) {
			for (var i=0;i<payload.arme.length;i++) {
				var iPayload = payload.arme[i];
				var iData = dataToPoint(iPayload);
				if (iPayload.length > 2 && iPayload[2] > 1)
					iData.nb = iPayload[2];
				if (iPayload.length > 3) {
					iData.traject = iPayload[3];
					iData.speed = (iPayload.length > 4) ? iPayload[4] : 1;
				}
				self.data.points.push(iData);
			}
			if (payload.itemparams) {
				var armePayload = payload.itemparams;
				self.data.extra.arme = {route:[]};
				for (var i=0;i<armePayload.path.length;i++)
					self.data.extra.arme.route.push({points:dataToPoly(armePayload.path[i]),closed:armePayload.closed[i]});
			}
		},
		"postrestore": function(self) {
			var armeExtra = self.data.extra && self.data.extra.arme;
			var nbRoutes = (armeExtra && armeExtra.route) ? armeExtra.route.length : 0;
			if (nbRoutes > 0)
				initRouteSelector(document.getElementById("items-traject"),nbRoutes);
		},
		"rescale" : function(self, scale) {
			var points = self.data.points || [];
			for (var i=0;i<points.length;i++)
				rescaleBox(points[i], scale);
			var armeExtra = self.data.extra && self.data.extra.arme;
			if (armeExtra && armeExtra.route) {
				var routeData = armeExtra.route;
				for (var i=0;i<routeData.length;i++)
					rescalePoly(routeData[i].points, scale);
			}
		},
		"rotate" : function(self, orientation) {
			var points = self.data.points || [];
			for (var i=0;i<points.length;i++)
				rotateBox(points[i], imgSize,orientation);
			var armeExtra = self.data.extra && self.data.extra.arme;
			if (armeExtra && armeExtra.route) {
				var routeData = armeExtra.route;
				for (var i=0;i<routeData.length;i++)
					rotatePoly(routeData[i].points, imgSize,orientation);
			}
		},
		"flip" : function(self, axis) {
			var points = self.data.points || [];
			for (var i=0;i<points.length;i++)
				flipBox(points[i], imgSize,axis);
			var armeExtra = self.data.extra && self.data.extra.arme;
			if (armeExtra && armeExtra.route) {
				var routeData = armeExtra.route;
				for (var i=0;i<routeData.length;i++)
					flipPoly(routeData[i].points, imgSize,axis);
			}
		}
	},
	"jumps": {
		"resume" : function(self) {
			self.state.point = createRectangle({x:-1,y:-1});
			self.state.point.classList.add("noclick");
			self.state.shape = "rectangle";
			var data = self.data;
			self.data = [];
			for (var i=0;i<data.length;i++) {
				var iData = data[i];
				self.state.shape = iData.type;
				var extra = getExtraForResume(iData);
				var shape;
				switch (iData.type) {
				case "rectangle":
					self.click(self,iData,extra);
					shape = self.state.rectangle;
					self.click(self,{x:iData.x+iData.w,y:iData.y+iData.h},extra);
					break;
				case "polygon":
					for (var j=0;j<iData.points.length;j++)
						self.click(self,iData.points[j],extra);
					shape = self.state.polygon;
					self.state.nodes[0].circle.onclick();
					break;
				}
				if (shape && data[i].dir != null)
					shape.createArrow(data[i].dir);
			}
			document.getElementById("jumps-shape").setValue(self.state.shape);
		},
		"click" : function(self,point,extra) {
			var selectedShape = self.state.shape;
			function onApply(data, shape) {
				self.data.push(data);
				var arrow;
				shape.createArrow = function(dir) {
					if (arrow) return arrow;
					dir = dir || {x:0,y:0};
					data.dir = dir;
					var center = shape.getCenter(data);
					arrow = createArrow(center,center);
					arrow.move(center,{x:center.x+dir.x,y:center.y+dir.y});
					var arrowCtxMenu = [{
						text: (language ? "Move":"Déplacer"),
						click: function() {
							moveArrow(arrow,shape.getCenter(data),data.dir);
						}
					}, {
						text: (language ? "Delete":"Supprimer"),
						click: function() {
							storeHistoryData(self.data);
							arrow.remove();
							delete data.dir;
							arrow = undefined;
						}
					}];
					for (var i=0;i<arrow.lines.length;i++)
						addContextMenuEvent(arrow.lines[i], arrowCtxMenu);
					return arrow;
				}
				shape.hideArrow = function() {
					if (arrow)
						arrow.hide();
				}
				shape.showArrow = function() {
					if (arrow)
						arrow.show();
				}
				shape.reshapeArrow = function(nData) {
					if (arrow) {
						var center = shape.getCenter(nData);
						arrow.move(center,{x:center.x+nData.dir.x,y:center.y+nData.dir.y});
					}
				}
				shape.remove = function() {
					$editor.removeChild(shape);
					if (arrow)
						arrow.remove();
					storeHistoryData(self.data);
					removeFromArray(self.data,data);
				}
			}
			function getRectCenter(nData) {
				return {x:nData.x+nData.w/2,y:nData.y+nData.h/2};
			}
			function getPolyCenter(nData) {
				return getPolygonCenter(nData.points);
			}
			switch (selectedShape) {
			case "rectangle":
				if (self.state.rectangle)
					appendRectangleBuilder(self,point);
				else {
					if (!extra.oob) {
						startRectangleBuilder(self,point, {
							on_apply: function(rectangle,data) {
								onApply(data, rectangle);
								rectangle.getCenter = getRectCenter;
								var moveOptions = {on_apply:rectangle.reshapeArrow,on_start_move:rectangle.hideArrow,on_end_move:rectangle.showArrow};
								handlePaste(rectangle,data,extra,moveOptions);
								addContextMenuEvent(rectangle, [{
									text: (language ? "Resize":"Redimensionner"),
									click: function() {
										resizeRectangle(rectangle,data, {on_apply:rectangle.reshapeArrow});
									}
								}, {
									text: (language ? "Move":"Déplacer"),
									click: function() {
										moveRectangle(rectangle,data, moveOptions);
									}
								}, {
									text: (language ? "Copy":"Copier"),
									click: function() {
										copyShape(data);
									}
								}, {
									text: (language ? "Jump height...":"Hauteur saut..."),
									click: function() {
										var arrow = rectangle.createArrow();
										moveArrow(arrow,rectangle.getCenter(data),data.dir);
									}
								}, {
									text:(language ? "Delete":"Supprimer"),
									click:function() {
										rectangle.remove();
									}
								}]);
							}
						});
					}
				}
				break;
			case "polygon":
				if (self.state.polygon)
					appendPolygonBuilder(self,point);
				else {
					if (!extra.oob) {
						startPolygonBuilder(self,point, {
							on_apply: function(polygon,points) {
								var data = {type:"polygon",points:points};
								onApply(data, polygon);
								polygon.getCenter = getPolyCenter;
								var moveOptions = {on_apply:polygon.reshapeArrow,on_start_move:polygon.hideArrow,on_end_move:polygon.showArrow};
								handlePaste(polygon,data,extra,moveOptions);
								addContextMenuEvent(polygon, [{
									text: (language ? "Edit":"Modifier"),
									click: function() {
										editPolygon(polygon,data, {on_apply:polygon.reshapeArrow});
									}
								}, {
									text: (language ? "Move":"Déplacer"),
									click: function() {
										movePolygon(polygon,data, moveOptions);
									}
								}, {
									text: (language ? "Copy":"Copier"),
									click: function() {
										copyShape(data);
									}
								}, {
									text: (language ? "Jump height...":"Hauteur saut..."),
									click: function() {
										var arrow = polygon.createArrow();
										moveArrow(arrow,polygon.getCenter(data),data.dir);
									}
								}, {
									text:(language ? "Delete":"Supprimer"),
									click:function() {
										polygon.remove();
									}
								}]);
							}
						});
					}
				}
			}
		},
		"move" : function(self,point,extra) {
			var selectedShape = self.state.shape;
			switch (selectedShape) {
			case "rectangle":
				moveRectangleBuilder(self,point);
				break;
			case "polygon":
				movePolygonBuilder(self,point);
				break;
			}
		},
		"ctxmenu" : showPasteCtxMenu(),
		"round_on_pixel" : function(self) {
			return self.state.shape == "polygon";
		},
		"_arrowFactor": 32.4,
		"save" : function(self,payload) {
			payload.sauts = [];
			for (var i=0;i<self.data.length;i++) {
				var iData = self.data[i];
				var data = shapeToData(iData);
				if (iData.type !== "rectangle")
					data = [data];
				if (iData.dir) {
					var length = Math.hypot(iData.dir.x,iData.dir.y);
					var angle = Math.atan2(iData.dir.y,iData.dir.x) || 0;
					data.push(length/self._arrowFactor,angle);
				}
				payload.sauts.push(data);
			}
		},
		"restore" : function(self,payload) {
			for (var i=0;i<payload.sauts.length;i++) {
				var shape, dir, angle;
				var iData = payload.sauts[i];
				if (typeof iData[0] === "number") {
					shape = dataToRect(iData);
					shape.type = "rectangle";
					dir = iData[4];
					angle = iData[5];
				}
				else {
					shape = dataToShape(iData[0]);
					dir = iData[1];
					angle = iData[2];
				}
				if (dir != null) {
					var length = dir*self._arrowFactor;
					angle = angle || 0;
					shape.dir = {
						x: length*Math.cos(angle),
						y: length*Math.sin(angle)
					};
				}
				self.data.push(shape);
			}
		},
		"rescale" : function(self, scale) {
			for (var i=0;i<self.data.length;i++) {
				var iData = self.data[i];
				rescaleShape(iData, scale);
				if (iData.dir)
					rescaleDir(iData.dir, scale);
			}
		},
		"rotate" : function(self, orientation) {
			for (var i=0;i<self.data.length;i++) {
				var iData = self.data[i];
				rotateShape(iData, imgSize,orientation);
				if (iData.dir)
					rotateDir(iData.dir, orientation);
			}
		},
		"flip" : function(self, axis) {
			for (var i=0;i<self.data.length;i++) {
				var iData = self.data[i];
				flipShape(iData, imgSize,axis);
				if (iData.dir)
					flipDir(iData.dir, axis);
			}
		}
	},
	"boosts": {
		"resume" : function(self) {
			self.state.boxSize = {w:8,h:8};
			self.state.point = createBox(self.state.boxSize);
			self.state.point.classList.add("noclick");
			self.state.shape = "rectangle";
			var data = self.data;
			self.data = [];
			for (var i=0;i<data.length;i++) {
				var iData = data[i];
				self.state.shape = iData.type;
				var extra = getExtraForResume(iData);
				switch (iData.type) {
				case "rectangle":
					self.click(self,iData,extra);
					self.click(self,{x:iData.x+iData.w,y:iData.y+iData.h},extra);
					break;
				case "polygon":
					for (var j=0;j<iData.points.length;j++)
						self.click(self,iData.points[j],extra);
					self.state.nodes[0].circle.onclick();
					break;
				default:
					var boxSize = {w:iData.w,h:iData.h};
					updateBoxSize(self.state.point,boxSize);
					self.state.boxSize = boxSize;
					self.click(self,iData,extra);
				}
			}
			replaceNodeType(self);
			document.getElementById("boosts-shape").setValue(self.state.shape);
			boostTypeChanged(self.state.shape);
			boostSizeChanged();
		},
		"click" : function(self,point,extra) {
			var selectedShape = self.state.shape;
			switch (selectedShape) {
			case "rectangle":
				if (self.state.rectangle)
					appendRectangleBuilder(self,point);
				else {
					if (!extra.oob) {
						startRectangleBuilder(self,point, {
							on_apply: function(rectangle,data) {
								self.data.push(data);
								handlePaste(rectangle,data,extra);
								addContextMenuEvent(rectangle,[{
									text: (language ? "Resize":"Redimensionner"),
									click: function() {
										resizeRectangle(rectangle,data);
									}
								}, {
									text: (language ? "Move":"Déplacer"),
									click: function() {
										moveRectangle(rectangle,data);
									}
								}, {
									text: (language ? "Copy":"Copier"),
									click: function() {
										copyShape(data);
									}
								}, {
									text:(language ? "Delete":"Supprimer"),
									click:function() {
										$editor.removeChild(rectangle);
										storeHistoryData(self.data);
										removeFromArray(self.data,data);
									}
								}]);
							}
						});
					}
				}
				break;
			case "polygon":
				if (self.state.polygon)
					appendPolygonBuilder(self,point);
				else {
					if (!extra.oob) {
						startPolygonBuilder(self,point, {
							on_apply: function(polygon,points) {
								var data = {type:"polygon",points:points};
								self.data.push(data);
								polygon.setAttribute("stroke-width", 1);
								handlePaste(polygon,data,extra);
								addContextMenuEvent(polygon, [{
									text: (language ? "Edit":"Modifier"),
									click: function() {
										editPolygon(polygon,data);
									}
								}, {
									text: (language ? "Move":"Déplacer"),
									click: function() {
										movePolygon(polygon,data);
									}
								}, {
									text: (language ? "Copy":"Copier"),
									click: function() {
										copyShape(data);
									}
								}, {
									text:(language ? "Delete":"Supprimer"),
									click:function() {
										$editor.removeChild(polygon);
										storeHistoryData(self.data);
										removeFromArray(self.data,data);
									}
								}]);
							}
						});
					}
				}
				break;
			default:
				if (extra.oob)
					return;
				self.move(self,point,extra);
				point.type = "box";
				point.w = self.state.boxSize.w;
				point.h = self.state.boxSize.h;
				storeHistoryData(self.data);
				self.data.push(point);
				var box = self.state.point;
				box.classList.remove("noclick");
				handlePaste(box,point,extra);
				box.oncontextmenu = function(e) {
					hideBox(self.state.point,self.state.boxSize);
					return showContextOnElt(e,box,[{
						text: (language ? "Move":"Déplacer"),
						click: function() {
							moveBox(box,point,point);
						}
					}, {
						text: (language ? "Copy":"Copier"),
						click: function() {
							copyShape(point);
						}
					}, {
						text:(language ? "Delete":"Supprimer"),
						click:function() {
							$editor.removeChild(box);
							storeHistoryData(self.data);
							removeFromArray(self.data,point);
						}
					}]);
				};
				self.state.point = createBox(self.state.boxSize);
				self.state.point.classList.add("noclick");
			}
		},
		"move" : function(self,point,extra) {
			var selectedShape = self.state.shape;
			switch (selectedShape) {
			case "rectangle":
				moveRectangleBuilder(self,point);
				break;
			case "polygon":
				movePolygonBuilder(self,point);
				break;
			default:
				setBoxPosRound(self.state.point,point,self.state.boxSize);
			}
		},
		"ctxmenu" : showPasteCtxMenu(),
		"round_on_pixel" : function(self) {
			return self.state.shape == "polygon";
		},
		"save" : function(self,payload) {
			payload.accelerateurs = [];
			for (var i=0;i<self.data.length;i++) {
				var iData = self.data[i];
				var iPayload;
				switch (iData.type) {
				case "box":
					iPayload = pointToData(iData);
					iPayload[0] = Math.round(iPayload[0]-iData.w/2);
					iPayload[1] = Math.round(iPayload[1]-iData.h/2);
					if (iData.w != 8 || iData.h != 8) {
						iPayload[2] = iData.w;
						iPayload[3] = iData.h;
					}
					break;
				case "rectangle":
					iPayload = rectToData(iData);
					if (iData.w == 8 && iData.h == 8)
						iPayload.length = 2;
					break;
				case "polygon":
					iPayload = polyToData(iData.points);
					break;
				}
				payload.accelerateurs.push(iPayload);
			}
		},
		"restore" : function(self,payload) {
			for (var i=0;i<payload.accelerateurs.length;i++) {
				var iPayload = payload.accelerateurs[i];
				if (("number" === typeof(iPayload[0])) && !(iPayload[2] && iPayload[3])) {
					iPayload[2] = 8;
					iPayload[3] = 8;
				}
				var iData = dataToShape(iPayload);
				self.data.push(iData);
			}
		},
		"rescale" : function(self, scale) {
			for (var i=0;i<self.data.length;i++) {
				var iData = self.data[i];
				switch (iData.type) {
				case "box":
					rescaleBox(iData, scale);
					break;
				case "rectangle":
					rescaleRect(iData, scale);
					break;
				case "polygon":
					rescalePoly(iData.points, scale);
					break;
				}
			}
		},
		"rotate" : function(self, orientation) {
			for (var i=0;i<self.data.length;i++) {
				var iData = self.data[i];
				switch (iData.type) {
				case "box":
					rotateBox(iData, imgSize,orientation);
					break;
				case "rectangle":
					rotateRect(iData, imgSize,orientation);
					break;
				case "polygon":
					rotatePoly(iData.points, imgSize,orientation);
					break;
				}
			}
		},
		"flip" : function(self, axis) {
			for (var i=0;i<self.data.length;i++) {
				var iData = self.data[i];
				switch (iData.type) {
				case "box":
					flipBox(iData, imgSize,axis);
					break;
				case "rectangle":
					flipRect(iData, imgSize,axis);
					break;
				case "polygon":
					flipPoly(iData.points, imgSize,axis);
					break;
				}
			}
		}
	},
	"decor": {
		"init" : function(self) {
			self.data = {decors:{},extra:{}};
		},
		"resume" : function(self) {
			self.state.boxSize = {w:8,h:8};
			self.state.point = createBox(self.state.boxSize);
			self.state.point.classList.add("noclick");
			var type = document.getElementById("decor-selector").getValue();
			var autoSelectType;
			if (!type) {
				autoSelectType = true;
				for (type in self.data.decors)
					;
			}
			else
				autoSelectType = false;
			var $decorOptionSelected = document.querySelector("#decor-options > .decor-option-selected");
			if ($decorOptionSelected) $decorOptionSelected.classList.remove("decor-option-selected");
			if (type) {
				var actualType = getActualDecorType(type);
				self.state.type = type;
				switch (actualType) {
				case "truck":
					if (!self.data.extra.truck) {
						self.data.extra.truck = {
							"route": [{points:[],closed:false}]
						};
						initRouteSelector(document.getElementById("decor-bus-traject"),1);
					}
					self.state.selectedTool = 0;
					if (document.getElementById("decor-option-truck").className === "decor-option-bus-trajects") {
						self.data.extra.truck.helped = true;
						self.state.selectedTool = 1;
					}
					self.state.helped = self.data.extra.truck.helped;
					self.state.route = [];
					var routeData = self.data.extra.truck.route;
					if (self.state.selectedTool == 0) {
						self.state.currentTraject = 0;
						var $currentTrajectSelector = document.getElementById("decor-bus-currenttraject");
						$currentTrajectSelector.innerHTML = "";
						for (var i=0;i<routeData.length;i++) {
							var $currentTrajectOption = document.createElement("option");
							$currentTrajectOption.value = i;
							$currentTrajectOption.innerHTML = (i+1);
							$currentTrajectSelector.appendChild($currentTrajectOption);
						}
						$currentTrajectSelector.selectedIndex = document.getElementById("decor-bus-traject").selectedIndex;
					}
					if ((routeData.length == 1) && !routeData[0].length && !self.state.helped) {
						setTimeout(function() {
							var oHelp = document.createElement("div");
							oHelp.className = "help-balloon";
							var oHelpClose = document.createElement("a");
							oHelpClose.href = "#null";
							oHelpClose.innerHTML = "&times;";
							oHelp.close = function() {
								document.body.removeChild(oHelp);
								document.getElementById("mode-option-decor").removeEventListener("click", oHelp.close);
							};
							oHelpClose.onclick = function() {
								oHelp.close();
								self.state.helped = true;
								self.data.extra.truck.helped = true;
								return false;
							};
							oHelp.appendChild(oHelpClose);
							var oHelpMsg = document.createElement("div");
							oHelpMsg.innerHTML = language ? "You can manage bus routes here":"Vous pouvez gérer les trajets des bus ici";
							var $manageRouteLink = document.querySelector("#decor-bus-decors");
							var routeLinkRect = $manageRouteLink.getBoundingClientRect();
							if (!routeLinkRect.width) return;
							oHelp.style.left = Math.round(routeLinkRect.left + (routeLinkRect.width-150)/2) +"px";
							oHelp.style.top = (routeLinkRect.bottom+5) +"px";
							oHelp.appendChild(oHelpMsg);
							document.body.appendChild(oHelp);
							document.getElementById("mode-option-decor").addEventListener("click", oHelp.close);
						}, 1);
					}
					if (self.state.selectedTool == 1) {
						var traject = +document.getElementById("decor-bus-traject").value;
						initRouteBuilder(self,routeData,traject);
					}
					break;
				}
				if (self.state.traject === undefined) {
					var decorsData = self.data.decors[type]||[];
					self.data.decors[type] = [];
					for (var i=0;i<decorsData.length;i++) {
						var decorData = decorsData[i];
						switch (actualType) {
						case "truck":
							self.state.currentTraject = decorData.traject;
							self.state.currentSpeed = decorData.speed;
							break;
						}
						self.click(self,decorData.pos,{});
						switch (actualType) {
						case "cannonball":
						case "snowball":
						case "billball":
						case "fullcustom":
						case "movingthwomp":
						case "assets/pivothand":
						case "assets/flipper":
						case "firering":
						case "fire3star":
						case "pendulum":
							if (decorData.dir) {
								self.click(self,{x:decorData.pos.x+decorData.dir.x,y:decorData.pos.y+decorData.dir.y},{});
								if (decorData.dtheta) {
									var angle0 = Math.atan2(decorData.dir.y,decorData.dir.x);
									var angle1 = angle0 + decorData.dtheta;
									self.click(self,{x:decorData.pos.x+Math.cos(angle1),y:decorData.pos.y+Math.sin(angle1)},{});
								}
							}
							break;
						case "assets/bumper":
							if (decorData.r)
								self.click(self,{x:decorData.pos.x+decorData.r,y:decorData.pos.y},{});
							break;
						}
					}
					switch (actualType) {
					case "truck":
						self.state.currentTraject = +document.getElementById("decor-bus-currenttraject").value;
						self.state.currentSpeed = 1;
						break;
					}
				}
				if (autoSelectType)
					document.getElementById("decor-selector").setValue(type);
				var $decorOption = document.getElementById("decor-option-"+actualType);
				if ($decorOption) $decorOption.classList.add("decor-option-selected");
			}
		},
		"click" : function(self,point,extra) {
			if (extra.oob)
				return;
			if (!self.state.type) {
				alert(language ? "Please select a decor type first":"Sélectionnez un type de décor avant de commencer");
				return;
			}
			var actualType = getActualDecorType(self.state.type);
			self.move(self,point,extra);
			if (self.state.traject === undefined)
				storeHistoryData(self.data);
			var over = true;
			var typeData = self.data.decors[self.state.type];
			var decorData;
			if (self.state.carrow) {
				decorData = typeData[typeData.length-1];
				var theta0 = Math.atan2(decorData.dir.y,decorData.dir.x);
				var decorPos = decorData.pos;
				decorData.dtheta = getDeltaAngle(theta0,decorPos,point);
			}
			else if (self.state.arrow || self.state.line) {
				decorData = typeData[typeData.length-1];
				decorData.dir = {x:point.x-decorData.pos.x,y:point.y-decorData.pos.y};
				switch (actualType) {
					case "assets/pivothand":
					case "assets/flipper":
						over = false;
						var arrowData = {x:decorData.pos.x,y:decorData.pos.y,r:self._arrowCircularRadius(decorData.dir)};
						var carrow = createCircularArrow(arrowData,Math.atan2(decorData.dir.y,decorData.dir.x),0,true,{thickness:4});
						for (var i=0;i<carrow.lines.length;i++)
							carrow.lines[i].classList.add("noclick");
						self.state.carrow = carrow;
						break;
				}
			}
			else if (self.state.circle) {
				decorData = typeData[typeData.length-1];
				decorData.r = Math.hypot(point.x-decorData.pos.x, point.y-decorData.pos.y);
			}
			else if (self.state.traject !== undefined) {
				appendRouteBuilder(self,point,extra);
				over = false;
			}
			else {
				decorData = {pos:point};
				typeData.push(decorData);
				switch (actualType) {
				case "cannonball":
				case "snowball":
				case "billball":
				case "fullcustom":
				case "movingthwomp":
				case "firering":
				case "fire3star":
				case "pendulum":
					over = false;
					var arrow = createArrow({x:point.x,y:point.y},{x:point.x,y:point.y});
					for (var i=0;i<arrow.lines.length;i++)
						arrow.lines[i].classList.add("noclick");
					self.state.arrow = arrow;
					break;
				case "assets/bumper":
					over = false;
					var circle = createCircle({x:point.x,y:point.y,r:0});
					self.state.circle = circle;
					break;
				case "assets/pivothand":
				case "assets/flipper":
					over = false;
					var line = createLine({x:point.x,y:point.y},{x:point.x,y:point.y});
					line.classList.add("noclick");
					var stroke = 3;
					addZoomListener(line, function() {
						this.setAttribute("stroke-width", stroke/zoomLevel);
					});
					self.state.line = line;
					break;
				case "truck":
					decorData.traject = self.state.currentTraject;
					decorData.speed = self.state.currentSpeed;
				}
			}
			if (over) {
				var box = self.state.point;
				var arrow = self.state.arrow;
				delete self.state.arrow;
				var circle = self.state.circle;
				delete self.state.circle;
				var line = self.state.line;
				delete self.state.line;
				var carrow = self.state.carrow;
				delete self.state.carrow;
				var moveOptions = {};
				if (arrow) {
					moveOptions.on_apply = function(nData) {
						changeArrowDir(arrow,{x:nData.x,y:nData.y},decorData.dir,self._arrowLength(actualType),self._arrowOriginCenter(actualType));
					}
					moveOptions.on_start_move = arrow.hide;
					moveOptions.on_end_move = arrow.show;
				}
				else if (circle) {
					moveOptions.on_apply = function(nData) {
						setCirclePos(circle,nData);
					};
					moveOptions.on_start_move = function() {
						circle.style.display = "none";
					};
					moveOptions.on_end_move = function() {
						circle.style.display = "";
					};
				}
				else if (line) {
					moveOptions.on_apply = function(nData) {
						moveLine(line,{x:nData.x,y:nData.y},{x:nData.x+decorData.dir.x,y:nData.y+decorData.dir.y});
						if (carrow)
							carrow.move({x:nData.x,y:nData.y,r:self._arrowCircularRadius(decorData.dir)});
					}
					moveOptions.on_start_move = function() {
						line.style.display = "none";
						if (carrow)
							carrow.hide();
					};
					moveOptions.on_end_move = function() {
						line.style.display = "";
						if (carrow)
							carrow.show();
					};
				}
				box.classList.remove("noclick");
				box.oncontextmenu = function(e) {
					hideBox(self.state.point,self.state.boxSize);
					var menuOptions = [{
						text: (language ? "Move":"Déplacer"),
						click: function() {
							moveBox(box,decorData.pos,self.state.boxSize,moveOptions);
						}
					}, {
						text:(language ? "Delete":"Supprimer"),
						click:function() {
							$editor.removeChild(box);
							if (arrow) arrow.remove();
							else if (line) $editor.removeChild(line);
							if (carrow) carrow.remove();
							if (circle) $editor.removeChild(circle);
							storeHistoryData(self.data);
							removeFromArray(typeData,decorData);
						}
					}];
					if (arrow) {
						menuOptions.splice(1,0, {
							text: (language ? "Edit ↗":"Modifier ↗"),
							click: function() {
								moveArrow(arrow,decorData.pos,decorData.dir,{fixed_length:self._arrowLength(actualType),from_center:self._arrowOriginCenter(actualType)});
							}
						});
					}
					else if (circle) {
						menuOptions.splice(1,0, {
							text: (language ? "Resize":"Redimensionner"),
							click: function() {
								editCircle(circle,decorData.pos,{
									on_apply: function(nData) {
										decorData.r = nData.r;
									}
								});
							}
						});
					}
					else if (line) {
						menuOptions.splice(1,0, {
							text: (language ? "Edit /":"Modifier /"),
							click: function() {
								if (carrow)
									carrow.hide();
								editLine(line,decorData.pos,decorData.dir, {
									on_apply: function(nData) {
										if (carrow) {
											carrow.move({x:decorData.pos.x,y:decorData.pos.y,r:self._arrowCircularRadius(nData)},Math.atan2(nData.y,nData.x));
											carrow.show();
										}
									}
								});
							}
						});
						if (carrow) {
							menuOptions.splice(2,0, {
								text: (language ? "Edit ↗":"Modifier ↗"),
								click: function() {
									var center = {x:decorData.pos.x,y:decorData.pos.y,theta0:Math.atan2(decorData.dir.y,decorData.dir.x)};
									moveCircularArrow(carrow,center,decorData);
								}
							});
						}
					}
					else if (decorData.traject !== undefined) {
						menuOptions.splice(1,0, {
							text: (language ? "Route...":"Trajet..."),
							click: function() {
								var newTraject = prompt(language ? "Edit route number:":"Modifier n° trajet :", 1+decorData.traject)-1;
								if ((newTraject != decorData.traject) && (newTraject >= 0) && (newTraject < self.data.extra.truck.route.length)) {
									storeHistoryData(self.data);
									decorData.traject = newTraject;
								}
							}
						});
						menuOptions.splice(2,0, {
							text: (language ? "Speed...":"Vitesse..."),
							click: function() {
								var newSpeed = prompt(language ? "Edit bus speed (Default is 1)":"Modifier la vitesse (Défaut 1)", decorData.speed);
								if ((newSpeed != null) && (newSpeed !== "") && (newSpeed >= 0)) {
									newSpeed = Math.min(newSpeed, 100);
									if (newSpeed !== decorData.speed) {
										storeHistoryData(self.data);
										self.state.currentSpeed = newSpeed;
										decorData.speed = newSpeed;
									}
								}
							}
						});
					}
					return showContextOnElt(e,box,menuOptions);
				};
				if (circle)
					circle.oncontextmenu = box.oncontextmenu;
				self.state.point = createBox(self.state.boxSize);
				self.state.point.classList.add("noclick");
			}
		},
		"_arrowLength": function(type) {
			switch (type) {
			case "billball":
			case "movingthwomp":
			case "assets/pivothand":
			case "assets/flipper":
				return null;
			default:
				return 25;
			}
		},
		"_arrowCircularRadius": function(dir) {
			return Math.hypot(dir.x,dir.y)*0.8;
		},
		"_arrowOriginCenter": function(type) {
			return (["firering","fire3star","pendulum","fullcustom"].indexOf(type) !== -1);
		},
		"_resourceToAssetKey": function(actualType) {
			switch (actualType) {
			case "assets/pivothand":
				return "pointers";
			case "assets/bumper":
				return "bumpers";
			case "assets/flipper":
				return "flippers";
			case "assets/oil1":
			case "assets/oil2":
				return "oils";
			}
		},
		"_rotFactor" : 15,
		"_rotScale" : 1.5,
		"move" : function(self,point,extra) {
			var actualType = getActualDecorType(self.state.type);
			if (self.state.carrow) {
				var typeData = self.data.decors[self.state.type];
				var decorData = typeData[typeData.length-1];
				var theta0 = Math.atan2(decorData.dir.y,decorData.dir.x);
				var decorPos = decorData.pos;
				var dAngle = getDeltaAngle(theta0,decorPos,point);
				self.state.carrow.move(null,null,dAngle);
			}
			else if (self.state.arrow) {
				var typeData = self.data.decors[self.state.type];
				var decorPos = typeData[typeData.length-1].pos;
				var dir = {x:point.x-decorPos.x,y:point.y-decorPos.y};
				changeArrowDir(self.state.arrow,decorPos,dir,self._arrowLength(actualType),self._arrowOriginCenter(actualType));
			}
			else if (self.state.circle) {
				var typeData = self.data.decors[self.state.type];
				var decorPos = typeData[typeData.length-1].pos;
				var r = Math.hypot(point.x-decorPos.x,point.y-decorPos.y);
				self.state.circle.setAttribute("r", r);
			}
			else if (self.state.line) {
				moveLine(self.state.line,null,point);
			}
			else if (self.state.traject !== undefined) {
				moveRouteBuilder(self,point,extra);
			}
			else
				setBoxPos(self.state.point,point,self.state.boxSize);
		},
		"round_on_pixel" : function(self) {
			if (self.state.traject !== undefined)
				return true;
			return false;
		},
		"save" : function(self,payload) {
			var selfData = self.data.decors;
			payload.decor = {};
			if (!payload.decorparams) payload.decorparams = {extra:{}};
			else if (!payload.decorparams.extra) payload.decorparams.extra = {};
			var isDecorData = false, isDecorExtra = !!Object.keys(payload.decorparams.extra).length;
			for (var type in selfData) {
				var actualType = getActualDecorType(type);
				var isAsset = (actualType.substring(0,7) === "assets/");
				var decorsData = selfData[type];
				if (decorsData.length) {
					payload.decorparams[type] = [];
					if (isAsset) {
						if (!payload.assets)
							payload.assets = {};
						var payloadKey = self._resourceToAssetKey(actualType);
						if (payloadKey && !payload.assets[payloadKey])
							payload.assets[payloadKey] = [];
					}
					else
						payload.decor[type] = [];
					for (var i=0;i<decorsData.length;i++) {
						if (isAsset) {
							var assetParams;
							switch (actualType) {
							case "assets/pivothand":
							case "assets/flipper":
								var dir = decorsData[i].dir ? Math.atan2(decorsData[i].dir.y,decorsData[i].dir.x) : null;
								var length = decorsData[i].dir ? Math.hypot(decorsData[i].dir.x,decorsData[i].dir.y):100;
								if (actualType === "assets/flipper") {
									length = length || 1;
									var dtheta = (decorsData[i].dtheta!=null) ? decorsData[i].dtheta : 1.19;
									assetParams = ["flipper",[decorsData[i].pos.x,decorsData[i].pos.y,length,15,1,0.15],[0.1875,0.5,dir,0,dtheta]];
									payload.assets["flippers"].push(assetParams);
								}
								else {
									var dtheta = (decorsData[i].dtheta!=null) ? Math.pow(Math.abs(decorsData[i].dtheta),self._rotScale)*Math.sign(decorsData[i].dtheta)/self._rotFactor : 0.015;
									assetParams = ["hand",[decorsData[i].pos.x,decorsData[i].pos.y,length,8,0.5,0.5],[0,0.5,dir,dtheta]];
									payload.assets["pointers"].push(assetParams);
								}
								break;
							case "assets/oil1":
							case "assets/oil2":
								var typeSrc = actualType.substring(7);
								assetParams = [typeSrc,[decorsData[i].pos.x,decorsData[i].pos.y,7,7,0.5,0.5],[0.5,0.5,0]];
								payload.assets["oils"].push(assetParams);
								break;
							case "assets/bumper":
								var typeSrc = actualType.substring(7);
								assetParams = [typeSrc,[decorsData[i].pos.x,decorsData[i].pos.y,Math.round(decorsData[i].r*2),Math.round(decorsData[i].r*2)],[0.5,0.5,0]];
								payload.assets["bumpers"].push(assetParams);
								break;
							}
							if (customDecors[type] && assetParams) {
								assetParams[0] = type;
							}
						}
						else {
							payload.decor[type].push(pointToData(decorsData[i].pos));
							switch (actualType) {
							case "cannonball":
							case "snowball":
							case "billball":
							case "fullcustom":
							case "movingthwomp":
							case "firering":
							case "fire3star":
							case "pendulum":
								var dir = decorsData[i].dir ? Math.atan2(decorsData[i].dir.x,decorsData[i].dir.y) : null;
								var decorParams = {dir:isNaN(dir)?0:dir};
								if (actualType === "billball")
									decorParams.length = decorsData[i].dir ? Math.hypot(decorsData[i].dir.x,decorsData[i].dir.y):460;
								else if (actualType === "movingthwomp")
									decorParams.length = decorsData[i].dir ? Math.hypot(decorsData[i].dir.x,decorsData[i].dir.y):0;
								payload.decorparams[type].push(decorParams);
								break;
							case "truck":
								var decorParams = {traject:decorsData[i].traject||0};
								if (decorsData[i].speed !== 1)
									decorParams.speed = decorsData[i].speed||0;
								payload.decorparams[type].push(decorParams);
							}
						}
					}
					if (payload.decorparams[type].length) {
						isDecorData = true;
						if (actualType === "billball") {
							isDecorExtra = true;
							payload.decorparams.extra[type] = {
								nb: Math.round(payload.decorparams[type].length*5/4)
							};
						}
					}
					else
						delete payload.decorparams[type];
					if (customDecors[type]) {
						isDecorExtra = true;
						if (!payload.decorparams.extra[type]) payload.decorparams.extra[type] = {};
						payload.decorparams.extra[type].custom = {
							id: customDecors[type].id,
							type: customDecors[type].type
						};
					}
				}
			}
			if (self.data.extra.truck) {
				var busData = self.data.extra.truck.route;
				if ((busData.length != 1) || busData[0].points.length) {
					isDecorExtra = true;
					payload.decorparams.extra.truck = {
						path: [],
						closed: []
					};
					var busPayload = payload.decorparams.extra.truck;
					for (var i=0;i<busData.length;i++) {
						busPayload.path.push(polyToData(busData[i].points));
						busPayload.closed.push(busData[i].closed ? 1:0);
					}
				}
			}
			if (!isDecorExtra) {
				delete payload.decorparams.extra;
				if (!isDecorData)
					delete payload.decorparams;
			}
		},
		"restore" : function(self,payload) {
			var selfData = self.data.decors;
			var decorsExtra = payload.decorparams && payload.decorparams.extra;
			decorsExtra = decorsExtra||{};
			for (var type in payload.decor) {
				selfData[type] = [];
				var decorsPayload = payload.decor[type];
				var decorsParams = payload.decorparams ? payload.decorparams[type]:null;
				decorsParams = decorsParams||[];
				for (var i=0;i<decorsPayload.length;i++) {
					var decorParams = decorsParams[i] || {};
					var decorExtra = decorsExtra[type] || {};
					var customDecor = decorExtra.custom;
					var actualType = customDecor ? customDecor.type:type;
					var decorData = {pos:dataToPoint(decorsPayload[i])};
					if (customDecor) {
						var $btnDecor = selectCustomDecor(customDecor);
						if ($btnDecor) fetchCustomDecorData($btnDecor,customDecor);
					}
					switch (actualType) {
					case "cannonball":
					case "snowball":
					case "billball":
					case "fullcustom":
					case "movingthwomp":
					case "firering":
					case "fire3star":
					case "pendulum":
						var dir = decorParams.dir || 0;
						var length = decorParams.length || 1;
						decorData.dir = {x:length*Math.sin(dir),y:length*Math.cos(dir)};
						break;
					case "truck":
						decorData.traject = decorParams.traject || 0;
						decorData.speed = decorParams.speed
						if (decorData.speed == null)
							decorData.speed = 1;
					}
					selfData[type].push(decorData);
				}
			}
			if (payload.decorparams && payload.decorparams.extra) {
				var payloadExtra = payload.decorparams.extra;
				var selfExtra = self.data.extra;
				if (payloadExtra.truck) {
					selfExtra.truck = {route:[]};
					for (var i=0;i<payloadExtra.truck.path.length;i++)
						selfExtra.truck.route.push({points:dataToPoly(payloadExtra.truck.path[i]),closed:payloadExtra.truck.closed[i]});
				}
			}
			if (payload.assets) {
				for (var type in payload.assets) {
					switch (type) {
					case "pointers":
						selfData["assets/pivothand"] = [];
						break;
					case "flippers":
						selfData["assets/flipper"] = [];
						break;
					}
					for (var i=0;i<payload.assets[type].length;i++) {
						var assetPayload = payload.assets[type][i];
						var assetResource = assetPayload[0];
						var decorExtra = decorsExtra[assetResource] || {};
						var customAsset = decorExtra.custom;
						var actualType = customAsset ? self._resourceToAssetKey(customAsset.type):type;
						var assetKey, assetData;
						switch (actualType) {
						case "pointers":
							assetKey = "assets/pivothand";
							assetData = {pos:dataToPoint(assetPayload[1])};
							var dir = assetPayload[2][2] || 0;
							var length = assetPayload[1][2] || 1;
							var dtheta = Math.pow(Math.abs(assetPayload[2][3]*self._rotFactor),1/self._rotScale)*Math.sign(assetPayload[2][3]*self._rotFactor);
							assetData.dir = {x:length*Math.cos(dir),y:length*Math.sin(dir)};
							assetData.dtheta = dtheta;
							break;
						case "flippers":
							assetKey = "assets/flipper";
							assetData = {pos:dataToPoint(assetPayload[1])};
							var dir = assetPayload[2][2] || 0;
							var length = assetPayload[1][2] || 1;
							var dtheta = assetPayload[2][4];
							assetData.dir = {x:length*Math.cos(dir),y:length*Math.sin(dir)};
							assetData.dtheta = dtheta;
							break;
						case "oils":
							assetKey = "assets/"+assetResource;
							assetData = {pos:dataToPoint(assetPayload[1])};
							break;
						case "bumpers":
							assetKey = "assets/"+assetResource;
							assetData = {pos:dataToPoint(assetPayload[1]),r:assetPayload[1][2]/2};
						}
						if (assetData) {
							if (customAsset) {
								assetKey = assetResource;
								var $btnDecor = selectCustomDecor(customAsset);
								if ($btnDecor) fetchCustomDecorData($btnDecor,customAsset);
							}
							if (!selfData[assetKey]) selfData[assetKey] = [];
							selfData[assetKey].push(assetData);
						}
					}
				}
			}
		},
		"prerestore": function(self) {
			var selfExtra = self.data.extra;
			if (selfExtra.truck)
				initRouteSelector(document.getElementById("decor-bus-traject"),1);
		},
		"postrestore": function(self) {
			var selfExtra = self.data.extra;
			if (selfExtra.truck)
				initRouteSelector(document.getElementById("decor-bus-traject"),selfExtra.truck.route.length);
		},
		"rescale" : function(self, scale) {
			var selfData = self.data.decors;
			for (var type in selfData) {
				var decorsData = selfData[type];
				for (var i=0;i<decorsData.length;i++) {
					rescaleBox(decorsData[i].pos, scale);
					rescaleNullableDir(decorsData[i].dir, scale);
					if (decorsData[i].r)
						decorsData[i].r *= Math.sqrt(scale.x*scale.y);
				}
			}
			if (self.data.extra.truck) {
				var busData = self.data.extra.truck.route;
				for (var i=0;i<busData.length;i++)
					rescalePoly(busData[i].points, scale);
			}
		},
		"rotate" : function(self, orientation) {
			var selfData = self.data.decors;
			for (var type in selfData) {
				var decorsData = selfData[type];
				for (var i=0;i<decorsData.length;i++) {
					rotateBox(decorsData[i].pos, imgSize,orientation);
					rotateNullableDir(decorsData[i].dir, orientation);
				}
			}
			if (self.data.extra.truck) {
				var busData = self.data.extra.truck.route;
				for (var i=0;i<busData.length;i++)
					rotatePoly(busData[i].points, imgSize,orientation);
			}
		},
		"flip" : function(self, axis) {
			var selfData = self.data.decors;
			for (var type in selfData) {
				var decorsData = selfData[type];
				for (var i=0;i<decorsData.length;i++) {
					flipBox(decorsData[i].pos, imgSize,axis);
					flipNullableDir(decorsData[i].dir, axis);
					if (decorsData[i].dtheta)
						decorsData[i].dtheta = -decorsData[i].dtheta;
				}
			}
			if (self.data.extra.truck) {
				var busData = self.data.extra.truck.route;
				for (var i=0;i<busData.length;i++)
					flipPoly(busData[i].points, imgSize,axis);
			}
		},
		"exit": function(self) {
			var $helpBalloons = document.querySelectorAll(".help-balloon");
			for (var i=0;i<$helpBalloons.length;i++)
				$helpBalloons[i].close();
		}
	},
	"options": {
		"init" : function(self) {
			self.data = {
				bg_img: 0,
				music: isBattle ? 9:1,
				out_color: {r:255,g:255,b:255}
			};
		},
		"resume" : function(self) {
			applyBgSelector();
			applyMusicSelector();
			document.body.classList.add("setting-preview");
			applyBgTransitionSelector();
			applyColorSelector();
		},
		"click" : function() {
		},
		"move": function() {
		},
		"exit": function(self) {
			document.body.classList.remove("setting-preview");
			document.body.style.backgroundColor = "";
		},
		"save" : function(self,payload) {
			if (!selectedLapOverride || self.data.bg_override) {
				payload.main.bgimg = self.data.bg_img;
				if (self.data.bg_custom)
					payload.main.bgcustom = 1;
			}
			if (!selectedLapOverride || self.data.music_override) {
				payload.main.music = self.data.music;
				if (self.data.youtube) {
					payload.main.youtube = self.data.youtube;
					if (self.data.youtube_opts)
						payload.main.youtube_opts = self.data.youtube_opts;
				}
			}
			if (!selectedLapOverride || self.data.out_color_override)
				payload.main.bgcolor = [self.data.out_color.r,self.data.out_color.g,self.data.out_color.b];
		},
		"restore" : function(self,payload) {
			self.data.bg_img = payload.main.bgimg;
			self.data.bg_custom = payload.main.bgcustom;
			if (self.data.bg_img!=null || self.data.bg_custom)
				self.data.bg_override = true;
			else
				self.data.bg_override = false;
			self.data.music = payload.main.music;
			if (payload.main.youtube)
				self.data.youtube = payload.main.youtube;
			if (payload.main.youtube_opts)
				self.data.youtube_opts = payload.main.youtube_opts;
			if (self.data.youtube || self.data.music)
				self.data.music_override = true;
			else
				self.data.music = isBattle ? 9:1;
			if (payload.main.bgcolor) {
				self.data.out_color = {r:payload.main.bgcolor[0],g:payload.main.bgcolor[1],b:payload.main.bgcolor[2]};
				self.data.out_color_override = true;
			} else {
				self.data.out_color = {r:255,g:255,b:255};
				self.data.out_color_override = false;
			}
			if (payload.main.bgtransition)
				document.getElementById("bg-transition").checked = true;
		},
		"postcopy" : function(self) {
			if (self.data.youtube_opts)
				delete self.data.youtube_opts.last;
		},
		"hasPartialOverride": true
	},
	"cannons": {
		"resume" : function(self) {
			self.state.point = createRectangle({x:-1,y:-1});
			self.state.shape = "rectangle";
			var data = self.data;
			self.data = [];
			for (var i=0;i<data.length;i++) {
				var iData = data[i];
				var extra = getExtraForResume(iData);
				self.state.shape = iData.type;
				switch (iData.type) {
				case "rectangle":
					self.click(self,iData,extra);
					self.click(self,{x:iData.x+iData.w,y:iData.y+iData.h},extra);
					if (iData.respawn)
						self.click(self,{x:iData.respawn.x+Math.round(iData.w/2),y:iData.respawn.y+Math.round(iData.h/2)},extra);
					break;
				case "polygon":
					for (var j=0;j<iData.points.length;j++)
						self.click(self,iData.points[j],extra);
					self.state.nodes[0].circle.onclick();
					if (iData.respawn) {
						var polygonCenter = getPolygonRelativeCenter(iData.points);
						self.click(self,{x:iData.respawn.points[0].x+polygonCenter.x,y:iData.respawn.points[0].y+polygonCenter.y},extra);
					}
					break;
				}
			}
			replaceNodeType(self);
			document.getElementById("cannons-shape").setValue(self.state.shape);
		},
		"click" : function(self,point,extra) {
			var respawnShape = self.state.respawnShape;
			if (respawnShape) {
				if (extra.oob)
					return;
				storeHistoryData(self.data);
				var data = self.data[self.data.length-1];
				self.move(self,point,extra);
				data.respawn = self.state.respawnShape.data;
				var shape = self.state.currentshape;
				delete self.state.currentshape;
				function reshapeItem(nData) {
					switch (data.type) {
					case "rectangle":
						data.respawn.x += nData.x-data.x;
						data.respawn.y += nData.y-data.y;
						data.respawn.w = nData.w;
						data.respawn.h = nData.h;
						setRectangleBounds(respawnShape.shape,data.respawn);
						break;
					case "polygon":
						var nPoints = deepCopy(nData.points);
						for (var i=0;i<nPoints.length;i++) {
							nPoints[i].x += data.respawn.points[0].x-data.points[0].x;
							nPoints[i].y += data.respawn.points[0].y-data.points[0].y;
						}
						data.respawn.points = nPoints;
						setPolygonPoints(respawnShape.shape,nPoints);
						break;
					}
					reshapeArrow(nData);
				}
				function reshapeArrow(nData) {
					switch (data.type) {
					case "rectangle":
						var newCenter = {x:Math.round(nData.w/2),y:Math.round(nData.h/2)};
						respawnShape.arrow.move({x:nData.x+newCenter.x,y:nData.y+newCenter.y},{x:data.respawn.x+newCenter.x,y:data.respawn.y+newCenter.y});
						break;
					case "polygon":
						var newCenter = getPolygonRelativeCenter(nData.points);
						respawnShape.arrow.move({x:nData.points[0].x+newCenter.x,y:nData.points[0].y+newCenter.y},{x:data.respawn.points[0].x+newCenter.x,y:data.respawn.points[0].y+newCenter.y});
						break;
					}
				}
				function reshapeArrow2(nData) {
					switch (data.type) {
					case "rectangle":
						var newCenter = {x:Math.round(nData.w/2),y:Math.round(nData.h/2)};
						respawnShape.arrow.move(null,{x:nData.x+newCenter.x,y:nData.y+newCenter.y});
						break;
					case "polygon":
						var newCenter = getPolygonRelativeCenter(nData.points);
						respawnShape.arrow.move(null,{x:nData.points[0].x+newCenter.x,y:nData.points[0].y+newCenter.y});
						break;
					}
				}
				function deleteItem() {
					$editor.removeChild(shape);
					$editor.removeChild(respawnShape.shape);
					respawnShape.arrow.remove();
					storeHistoryData(self.data);
					removeFromArray(self.data,data);
				}
				var moveOptions = {on_apply:reshapeArrow,on_start_move:respawnShape.arrow.hide,on_end_move:respawnShape.arrow.show};
				var moveOptions2 = {on_apply:reshapeArrow2,on_start_move:respawnShape.arrow.hide,on_end_move:respawnShape.arrow.show};
				addContextMenuEvent(respawnShape.shape,[{
					text: (language ? "Move":"Déplacer"),
					click: function() {
						switch (data.type) {
						case "rectangle":
							moveRectangle(respawnShape.shape,data.respawn,moveOptions2);
							break;
						case "polygon":
							movePolygon(respawnShape.shape,data.respawn,moveOptions2);
							break;
						}
					}
				}, {
					text:(language ? "Delete":"Supprimer"),
					click:function() {
						deleteItem();
					}
				}]);
				handlePaste(shape,data,extra,moveOptions);
				switch (data.type) {
				case "rectangle":
					addContextMenuEvent(shape,[{
						text: (language ? "Resize":"Redimensionner"),
						click: function() {
							resizeRectangle(shape,data,{on_apply:reshapeItem});
						}
					}, {
						text: (language ? "Move":"Déplacer"),
						click: function() {
							moveRectangle(shape,data,moveOptions);
						}
					}, {
						text: (language ? "Copy":"Copier"),
						click: function() {
							copyShape(data);
						}
					}, {
						text:(language ? "Delete":"Supprimer"),
						click:function() {
							deleteItem();
						}
					}]);
					break;
				case "polygon":
					addContextMenuEvent(shape, [{
						text: (language ? "Edit":"Modifier"),
						click: function() {
							editPolygon(shape,data,{on_apply:reshapeItem});
						}
					}, {
						text: (language ? "Move":"Déplacer"),
						click: function() {
							movePolygon(shape,data,moveOptions);
						}
					}, {
						text: (language ? "Copy":"Copier"),
						click: function() {
							copyShape(data);
						}
					}, {
						text:(language ? "Delete":"Supprimer"),
						click:function() {
							deleteItem();
						}
					}]);
					break;
				}
				delete self.state.respawnShape;
			}
			else {
				var selectedShape = self.state.shape;
				switch (selectedShape) {
				case "rectangle":
					if (self.state.rectangle)
						appendRectangleBuilder(self,point);
					else {
						if (!extra.oob) {
							startRectangleBuilder(self,point, {
								on_apply: function(rectangle,data,lastPoint) {
									self.state.currentshape = rectangle;
									self.data.push(data);
									var rectCenter = {x:Math.round(data.w/2),y:Math.round(data.h/2)};
									self.state.respawnShape = {data:deepCopy(data),shape:createRectangle(point),center:rectCenter,arrow:createArrow({x:data.x+rectCenter.x,y:data.y+rectCenter.y})};
									setRectangleBounds(self.state.respawnShape.shape,data);
									self.state.respawnShape.shape.setAttribute("opacity", 0.5);
									for (var i=self.state.respawnShape.arrow.lines.length-1;i>=0;i--)
										self.state.respawnShape.arrow.lines[i].classList.add("noclick");
									if (lastPoint) self.move(self,lastPoint,extra);
								}
							});
						}
					}
					break;
				case "polygon":
					if (self.state.polygon)
						appendPolygonBuilder(self,point);
					else {
						if (!extra.oob) {
							startPolygonBuilder(self,point, {
								on_apply: function(polygon,points,lastPoint) {
									self.state.currentshape = polygon;
									var data = {type:"polygon",points:points};
									self.data.push(data);
									polygon.setAttribute("stroke-width", 1);
									var polygonCenter = getPolygonRelativeCenter(points);
									self.state.respawnShape = {data:deepCopy(data),shape:createPolygon(points),center:polygonCenter,arrow:createArrow({x:point.x+polygonCenter.x,y:point.y+polygonCenter.y})};
									self.state.respawnShape.shape.setAttribute("opacity", 0.5);
									for (var i=self.state.respawnShape.arrow.lines.length-1;i>=0;i--)
										self.state.respawnShape.arrow.lines[i].classList.add("noclick");
									if (lastPoint) self.move(self,lastPoint,extra);
								}
							});
						}
					}
					break;
				}
			}
		},
		"move" : function(self,point,extra) {
			var respawnShape = self.state.respawnShape;
			if (respawnShape) {
				switch (respawnShape.data.type) {
				case "rectangle":
					respawnShape.data.x = point.x-respawnShape.center.x;
					respawnShape.data.y = point.y-respawnShape.center.y;
					setRectanglePos(respawnShape.shape,respawnShape.data);
					break;
				case "polygon":
					movePolygonRelativeCenter(respawnShape.shape,respawnShape.data.points,point,respawnShape.center);
					break;
				}
				self.state.respawnShape.arrow.move(null,point);
			}
			else {
				var selectedShape = self.state.shape;
				switch (selectedShape) {
				case "rectangle":
					moveRectangleBuilder(self,point);
					break;
				case "polygon":
					movePolygonBuilder(self,point);
					break;
				}
			}
		},
		"ctxmenu" : showPasteCtxMenu({
			disabled: function(self) { return !!self.state.respawnShape }
		}),
		"round_on_pixel" : function(self) {
			var selectedType = self.state.respawnShape ? self.state.respawnShape.data.type : self.state.shape;
			return (selectedType == "polygon");
		},
		"save" : function(self,payload) {
			if (self.data.length || selectedLapOverride) {
				payload.cannons = [];
				for (var i=0;i<self.data.length;i++) {
					var iData = self.data[i];
					var shape = shapeToData(iData);
					var respawn = [0,0];
					if (iData.respawn) {
						switch (iData.respawn.type) {
						case "rectangle":
							respawn[0] = iData.respawn.x-iData.x;
							respawn[1] = iData.respawn.y-iData.y;
							break;
						case "polygon":
							respawn[0] = iData.respawn.points[0].x-iData.points[0].x;
							respawn[1] = iData.respawn.points[0].y-iData.points[0].y;
							break;
						}
					}
					payload.cannons.push([shape,respawn]);
				}
			}
		},
		"restore" : function(self,payload) {
			if (payload.cannons) {
				for (var i=0;i<payload.cannons.length;i++) {
					var iPayload = payload.cannons[i];
					var iData = dataToShape(iPayload[0]);
					var respawnDir = iPayload[1];
					if (respawnDir[0] || respawnDir[1] || (i < payload.cannons.length-1)) {
						iData.respawn = deepCopy(iData);
						switch (iData.type) {
						case "rectangle":
							iData.respawn.x += respawnDir[0];
							iData.respawn.y += respawnDir[1];
							break;
						case "polygon":
							for (var j=0;j<iData.respawn.points.length;j++) {
								iData.respawn.points[j].x += respawnDir[0];
								iData.respawn.points[j].y += respawnDir[1];
							}
							break;
						}
					}
					self.data.push(iData);
				}
			}
		},
		"rescale" : function(self, scale) {
			for (var i=0;i<self.data.length;i++) {
				var iData = self.data[i];
				rescaleShape(iData, scale);
				if (iData.respawn) rescaleShape(iData.respawn, scale);
			}
		},
		"rotate" : function(self, orientation) {
			for (var i=0;i<self.data.length;i++) {
				var iData = self.data[i];
				rotateShape(iData, imgSize,orientation);
				if (iData.respawn) rotateShape(iData.respawn, imgSize,orientation);
			}
		},
		"flip" : function(self, axis) {
			for (var i=0;i<self.data.length;i++) {
				var iData = self.data[i];
				flipShape(iData, imgSize,axis);
				if (iData.respawn) flipShape(iData.respawn, imgSize,axis);
			}
		}
	},
	"teleports": {
		"_shape_selector_id": "teleports-shape",
		"_respawn_selector_id": null,
		"save" : function(self,payload) {
			if (!self.data.length && !selectedLapOverride)
				return;
			payload.teleports = [];
			for (var i=0;i<self.data.length;i++) {
				var iData = self.data[i];
				var shape = shapeToData(iData);
				var respawn = nullablePointToData(iData.respawn);
				if (respawn)
					respawn.push(iData.orientation);
				payload.teleports.push([shape,respawn]);
			}
		},
		"restore" : function(self,payload) {
			if (payload.teleports) {
				for (var i=0;i<payload.teleports.length;i++) {
					var iPayload = payload.teleports[i];
					var iData = dataToShape(iPayload[0]);
					iData.respawn = dataToNullablePoint(iPayload[1]);
					if (iData.respawn)
						iData.orientation = iPayload[1][2];
					self.data.push(iData);
				}
			}
		}
	},
	"mobiles": {
		"resume" : function(self) {
			self.state.point = createRectangle({x:-1,y:-1});
			self.state.shape = "rectangle";
			var data = self.data;
			self.data = [];
			for (var i=0;i<data.length;i++) {
				var iData = data[i];
				self.state.shape = iData.type;
				var extra = getExtraForResume(iData);
				switch (iData.type) {
				case "rectangle":
					self.click(self,iData,extra);
					self.click(self,{x:iData.x+iData.w,y:iData.y+iData.h},extra);
					if (iData.dir)
						self.click(self,{x:Math.round(iData.x+iData.w/2+iData.dir.x),y:Math.round(iData.y+iData.h/2+iData.dir.y)},extra);
					break;
				case "polygon":
					for (var j=0;j<iData.points.length;j++)
						self.click(self,iData.points[j],extra);
					self.state.nodes[0].circle.onclick();
					if (iData.dir) {
						var polygonCenter = getPolygonCenter(iData.points);
						self.click(self,{x:polygonCenter.x+iData.dir.x,y:polygonCenter.y+iData.dir.y},extra);
					}
					break;
				case "circle":
					self.click(self,{x:iData.x-iData.r,y:iData.y},extra);
					self.click(self,{x:iData.x+iData.r,y:iData.y},extra);
					if (iData.dir) {
						var angle2 = self.state.dirVect.center.theta0 + iData.dir.dtheta;
						self.click(self,{x:iData.x+iData.r*Math.cos(angle2), y:iData.y+iData.r*Math.sin(angle2)},extra);
					}
					break;
				}
			}
			replaceNodeType(self);
			document.getElementById("mobiles-shape").setValue(self.state.shape);
		},
		"click" : function(self,point,extra) {
			var dirVect = self.state.dirVect;
			if (dirVect) {
				if (extra.oob)
					return;
				storeHistoryData(self.data);
				var data = self.data[self.data.length-1];
				self.move(self,point,extra);
				var diffX = point.x - dirVect.center.x;
				var diffY = point.y - dirVect.center.y;
				if ("circle" !== data.type)
					data.dir = {x:diffX,y:diffY};
				else
					data.dir = {dtheta: Math.atan2(diffY,diffX)-dirVect.center.theta0};
				var shape = self.state.currentshape;
				delete self.state.currentshape;
				function reshapeItem(nData) {
					reshapeArrow(nData);
				}
				function reshapeArrow(nData) {
					switch (data.type) {
					case "rectangle":
						dirVect.center = {x:Math.round(nData.x+nData.w/2),y:Math.round(nData.y+nData.h/2)};
						break;
					case "polygon":
						dirVect.center = getPolygonCenter(nData.points);
						break;
					case "circle":
						dirVect.center.x = nData.x;
						dirVect.center.y = nData.y;
						dirVect.center.r = nData.r*dirVect.center.r0;
						dirVect.arrow.move(dirVect.center);
						return;
					}
					var newCenter = dirVect.center;
					dirVect.arrow.move({x:newCenter.x,y:newCenter.y},{x:newCenter.x+data.dir.x,y:newCenter.y+data.dir.y});
				}
				function deleteItem() {
					$editor.removeChild(shape);
					dirVect.arrow.remove();
					storeHistoryData(self.data);
					removeFromArray(self.data,data);
				}
				dirVect.arrow.lines[0].oncontextmenu = function(e) {
					var rect = e.target.getBoundingClientRect();
					var r = rect.width/2;
					var x = e.clientX - rect.left - r;
					var y = e.clientY - rect.top - r;
					r -= 4;
					if (x*x + y*y < r*r) {
						shape.oncontextmenu(e);
						return false;
					}
					return showContextOnElt(e,this,[{
						text: (language ? "Edit":"Modifier"),
						click: function() {
							if ("circle" !== data.type)
								moveArrow(dirVect.arrow,dirVect.center,data.dir);
							else
								moveCircularArrow(dirVect.arrow,dirVect.center,data.dir);
						}
					}, {
						text:(language ? "Delete":"Supprimer"),
						click:function() {
							deleteItem();
						}
					}]);
				};
				var moveOptions = {on_apply:reshapeArrow,on_start_move:dirVect.arrow.hide,on_end_move:dirVect.arrow.show};
				handlePaste(shape,data,extra,moveOptions);
				switch (data.type) {
				case "rectangle":
					addContextMenuEvent(shape,[{
						text: (language ? "Resize":"Redimensionner"),
						click: function() {
							resizeRectangle(shape,data,{on_apply:reshapeItem});
						}
					}, {
						text: (language ? "Move":"Déplacer"),
						click: function() {
							moveRectangle(shape,data,moveOptions);
						}
					}, {
						text: (language ? "Edit ↗":"Modifier ↗"),
						click: function() {
							moveArrow(dirVect.arrow,dirVect.center,data.dir);
						}
					}, {
						text: (language ? "Copy":"Copier"),
						click: function() {
							copyShape(data);
						}
					}, {
						text:(language ? "Delete":"Supprimer"),
						click:function() {
							deleteItem();
						}
					}]);
					break;
				case "polygon":
					addContextMenuEvent(shape, [{
						text: (language ? "Edit":"Modifier"),
						click: function() {
							editPolygon(shape,data,{on_apply:reshapeItem});
						}
					}, {
						text: (language ? "Move":"Déplacer"),
						click: function() {
							movePolygon(shape,data,moveOptions);
						}
					}, {
						text: (language ? "Edit ↗":"Modifier ↗"),
						click: function() {
							moveArrow(dirVect.arrow,dirVect.center,data.dir);
						}
					}, {
						text: (language ? "Copy":"Copier"),
						click: function() {
							copyShape(data);
						}
					}, {
						text:(language ? "Delete":"Supprimer"),
						click:function() {
							deleteItem();
						}
					}]);
					break;
				case "circle":
					addContextMenuEvent(shape, [{
						text: (language ? "Resize":"Redimensionner"),
						click: function() {
							editCircle(shape,data,{on_apply:reshapeItem});
						}
					}, {
						text: (language ? "Move":"Déplacer"),
						click: function() {
							moveCircle(shape,data,moveOptions);
						}
					}, {
						text: (language ? "Edit ↗":"Modifier ↗"),
						click: function() {
							moveCircularArrow(dirVect.arrow,dirVect.center,data.dir);
						}
					}, {
						text: (language ? "Copy":"Copier"),
						click: function() {
							copyShape(data);
						}
					}, {
						text:(language ? "Delete":"Supprimer"),
						click:function() {
							deleteItem();
						}
					}]);
					break;
				}
				delete self.state.dirVect;
			}
			else {
				var selectedShape = self.state.shape;
				switch (selectedShape) {
				case "rectangle":
					if (self.state.rectangle)
						appendRectangleBuilder(self,point);
					else {
						if (!extra.oob) {
							startRectangleBuilder(self,point, {
								on_apply: function(rectangle,data,lastPoint) {
									self.state.currentshape = rectangle;
									self.data.push(data);
									var rectCenter = {x:Math.round(data.x+data.w/2),y:Math.round(data.y+data.h/2)};
									self.state.dirVect = {center:rectCenter,arrow:createArrow(rectCenter,null,true,{thickness:4})};
									if (lastPoint) self.move(self,lastPoint,extra);
								}
							});
						}
					}
					break;
				case "polygon":
					if (self.state.polygon)
						appendPolygonBuilder(self,point);
					else {
						if (!extra.oob) {
							startPolygonBuilder(self,point, {
								on_apply: function(polygon,points,lastPoint) {
									self.state.currentshape = polygon;
									var data = {type:"polygon",points:points};
									self.data.push(data);
									polygon.setAttribute("stroke-width", 1);
									var polygonCenter = getPolygonCenter(points);
									self.state.dirVect = {center:polygonCenter,arrow:createArrow(polygonCenter,null,true,{thickness:4})};
									if (lastPoint) self.move(self,lastPoint,extra);
								}
							});
						}
					}
					break;
				case "circle":
					if (self.state.circle)
						appendCircleBuilder(self,point);
					else {
						if (!extra.oob) {
							startCircleBuilder(self,point, {
								on_apply: function(circle,data,lastPoint) {
									self.state.currentshape = circle;
									self.data.push(data);
									var arrowData = {x:data.x,y:data.y,r0:0.8,r:data.r,theta0:-Math.PI/2};
									arrowData.r *= arrowData.r0;
									self.state.dirVect = {center:arrowData,arrow:createCircularArrow(arrowData,arrowData.theta0,0,true,{thickness:4})};
									if (lastPoint) self.move(self,lastPoint,extra);
								}
							});
						}
					}
					break;
				}
			}
		},
		"move" : function(self,point,extra) {
			var dirVect = self.state.dirVect;
			if (dirVect) {
				if ("circle" !== self.data[self.data.length-1].type)
					self.state.dirVect.arrow.move(null,point);
				else {
					var arrowData = dirVect.center;
					var dAngle = getDeltaAngle(arrowData.theta0,arrowData,point);
					self.state.dirVect.arrow.move(null,null,dAngle);
				}
			}
			else {
				var selectedShape = self.state.shape;
				switch (selectedShape) {
				case "rectangle":
					moveRectangleBuilder(self,point);
					break;
				case "polygon":
					movePolygonBuilder(self,point);
					break;
				case "circle":
					moveCircleBuilder(self,point);
					break;
				}
			}
		},
		"ctxmenu" : showPasteCtxMenu({
			disabled: function(self) { return !!self.state.dirVect }
		}),
		"round_on_pixel" : function(self) {
			var selectedType = self.state.dirVect ? self.data[self.data.length-1].type : self.state.shape;
			return (selectedType == "polygon");
		},
		"_dirFactor" : 12,
		"_rotFactor" : -36,
		"_rotScale" : 1.5,
		"save" : function(self,payload) {
			if (self.data.length) {
				for (var i=0;i<self.data.length;i++) {
					var iData = self.data[i];
					var shape = shapeToData(iData);
					if ("circle" !== iData.type) {
						if (!payload.flows) payload.flows = [];
						var dir = [0,0];
						if (iData.dir) {
							dir = pointToData(iData.dir);
							dir[0] /= self._dirFactor;
							dir[1] /= self._dirFactor;
						}
						payload.flows.push([shape,dir]);
					}
					else {
						if (!payload.spinners) payload.spinners = [];
						shape.push(0);
						if (iData.dir)
							shape[3] = Math.pow(Math.abs(iData.dir.dtheta),self._rotScale)*Math.sign(iData.dir.dtheta)/self._rotFactor;
						payload.spinners.push(shape);
					}
				}
			}
			else if (selectedLapOverride) {
				payload.flows = [];
				payload.spinners = [];
			}
		},
		"restore" : function(self,payload) {
			var sortedData = {"complete":[],"incomplete":[]};
			if (payload.flows) {
				for (var i=0;i<payload.flows.length;i++) {
					var iPayload = payload.flows[i];
					var dirVect = iPayload[1];
					var iData = {type:"flows",data:iPayload,status:(dirVect[0]||dirVect[1])?"complete":"incomplete"};
					sortedData[iData.status].push(iData);
				}
			}
			if (payload.spinners) {
				for (var i=0;i<payload.spinners.length;i++) {
					var iPayload = payload.spinners[i];
					var iData = {type:"spinners",data:iPayload,status:iPayload[3]?"complete":"incomplete"}
					sortedData[iData.status].push(iData);
				}
			}
			for (var i=0;i<sortedData["incomplete"].length-1;i++)
				sortedData["incomplete"].status = "complete";
			var allData = sortedData["complete"].concat(sortedData["incomplete"]);
			for (var i=0;i<allData.length;i++) {
				var aData = allData[i];
				var iPayload = aData.data;
				var iData;
				if ("flows" === aData.type) {
					iData = dataToShape(iPayload[0]);
					var dirVect = iPayload[1];
					if ("complete" === aData.status) {
						iData.dir = dataToPoint(dirVect);
						iData.dir.x = Math.round(iData.dir.x*self._dirFactor);
						iData.dir.y = Math.round(iData.dir.y*self._dirFactor);
					}
				}
				else {
					iData = dataToCirc(iPayload);
					iData.type = "circle";
					if ("complete" === aData.status)
						iData.dir = {dtheta:Math.pow(Math.abs(iPayload[3]*self._rotFactor),1/self._rotScale)*Math.sign(iPayload[3]*self._rotFactor)};
				}
				self.data.push(iData);
			}
		},
		"rescale" : function(self, scale) {
			for (var i=0;i<self.data.length;i++) {
				var iData = self.data[i];
				rescaleShape(iData, scale);
				if (iData.dir) {
					if ("circle" !== iData.type)
						rescaleDir(iData.dir, scale);
				}
			}
		},
		"rotate" : function(self, orientation) {
			for (var i=0;i<self.data.length;i++) {
				var iData = self.data[i];
				rotateShape(iData, imgSize,orientation);
				if (iData.dir) {
					if ("circle" !== iData.type)
						rotateDir(iData.dir,orientation);
				}
			}
		},
		"flip" : function(self, axis) {
			for (var i=0;i<self.data.length;i++) {
				var iData = self.data[i];
				flipShape(iData, imgSize,axis);
				if (iData.dir) {
					if ("circle" !== iData.type)
						flipDir(iData.dir,axis);
					else
						iData.dir.dtheta = -iData.dir.dtheta;
				}
			}
		}
	},
	"elevators": {
		"resume" : function(self) {
			self.state.point = createRectangle({x:-1,y:-1});
			self.state.shape = "rectangle";
			var data = self.data;
			self.data = [];
			for (var i=0;i<data.length;i++) {
				var iData = data[i];
				self.state.shape = iData.type;
				var extra = getExtraForResume(iData);
				var createdShape;
				switch (iData.type) {
				case "rectangle":
					self.click(self,iData,extra);
					createdShape = self.state.rectangle;
					self.click(self,{x:iData.x+iData.w,y:iData.y+iData.h},extra);
					break;
				case "polygon":
					for (var j=0;j<iData.points.length;j++)
						self.click(self,iData.points[j],extra);
					createdShape = self.state.polygon;
					self.state.nodes[0].circle.onclick();
					break;
				}
				if (createdShape) {
					createdShape.reheight("z", iData.z);
					createdShape.reheight("z0", iData.z0);
				}
			}
			replaceNodeType(self);
			document.getElementById("elevators-shape").setValue(self.state.shape);
		},
		"click" : function(self,point,extra) {
			var selectedShape = self.state.shape;
			switch (selectedShape) {
			case "rectangle":
				if (self.state.rectangle)
					appendRectangleBuilder(self,point);
				else {
					if (!extra.oob) {
						startRectangleBuilder(self,point, {
							on_apply: function(rectangle,data) {
								self.data.push(data);
								setupShapeHeight(self,rectangle,data);
								var moveOptions = {on_apply:rectangle.reposition,on_start_move:rectangle.text.hide,on_end_move:rectangle.text.show};
								handlePaste(rectangle,data,extra,moveOptions);
								addContextMenuEvent(rectangle,[{
									text: (language ? "Resize":"Redimensionner"),
									click: function() {
										resizeRectangle(rectangle,data, moveOptions);
									}
								}, {
									text: (language ? "Move":"Déplacer"),
									click: function() {
										moveRectangle(rectangle,data, moveOptions);
									}
								}, {
									text: (language ? "Target height...":"Hauteur cible..."),
									click: function() {
										rectangle.promptHeight("z");
									}
								}, {
									text: (language ? "Min height...":"Hauteur min..."),
									click: function() {
										rectangle.promptHeight("z0");
									}
								}, {
									text: (language ? "Copy":"Copier"),
									click: function() {
										copyShape(data);
									}
								}, {
									text:(language ? "Delete":"Supprimer"),
									click:function() {
										$editor.removeChild(rectangle);
										rectangle.text.remove();
										storeHistoryData(self.data);
										removeFromArray(self.data,data);
									}
								}]);
							}
						});
					}
				}
				break;
			case "polygon":
				if (self.state.polygon)
					appendPolygonBuilder(self,point);
				else {
					if (!extra.oob) {
						startPolygonBuilder(self,point, {
							on_apply: function(polygon,points) {
								var data = {type:"polygon",points:points};
								self.data.push(data);
								polygon.setAttribute("stroke-width", 1);
								setupShapeHeight(self,polygon,data);
								function repositionPoly(nData) {
									polygon.reposition(Object.assign({}, data, nData));
								}
								var moveOptions = {on_apply:repositionPoly,on_start_move:polygon.text.hide,on_end_move:polygon.text.show};
								handlePaste(polygon,data,extra,moveOptions);
								addContextMenuEvent(polygon, [{
									text: (language ? "Edit":"Modifier"),
									click: function() {
										editPolygon(polygon,data, moveOptions);
									}
								}, {
									text: (language ? "Move":"Déplacer"),
									click: function() {
										movePolygon(polygon,data, moveOptions);
									}
								}, {
									text: (language ? "Target height...":"Hauteur cible..."),
									click: function() {
										polygon.promptHeight("z");
									}
								}, {
									text: (language ? "Min height...":"Hauteur min..."),
									click: function() {
										polygon.promptHeight("z0");
									}
								}, {
									text: (language ? "Copy":"Copier"),
									click: function() {
										copyShape(data);
									}
								}, {
									text:(language ? "Delete":"Supprimer"),
									click:function() {
										$editor.removeChild(polygon);
										polygon.text.remove();
										storeHistoryData(self.data);
										removeFromArray(self.data,data);
									}
								}]);
							}
						});
					}
				}
				break;
			}
			function setupShapeHeight(self, shape, data) {
				var prevData = self.data[self.data.length-2] || { z0: 0, z: 1 };
				var hText = document.createElementNS(SVG, "text");
				hText.setAttribute("class", "dark noclick");
				hText.setAttribute("font-size", 15);
				hText.setAttribute("text-anchor", "middle");
				hText.setAttribute("dominant-baseline", "middle");
				$editor.appendChild(hText);
				hText.remove = function() {
					$editor.removeChild(hText);
				};
				hText.show = function() {
					hText.style.visibility = "";
				};
				hText.hide = function() {
					hText.style.visibility = "hidden";
				};
				shape.text = hText;
				shape.reheight = function(prop, z) {
					storeHistoryData(self.data);
					data[prop] = z;
					shape.reposition(data);
				};
				shape.reposition = function(data) {
					switch (data.type) {
					case "rectangle":
						hText.setAttribute("x", data.x+data.w/2);
						hText.setAttribute("y", data.y+data.h/2+2);
						break;
					case "polygon":
						var polygonCenter = getPolygonCenter(data.points);
						hText.setAttribute("x", polygonCenter.x);
						hText.setAttribute("y", polygonCenter.y+2);
						break;
					}
					if (data.z0)
						hText.innerHTML = data.z0 + "→" + data.z;
					else
						hText.innerHTML = data.z;
				};
				shape.promptHeight = function(prop) {
					var enteredVal = +prompt(language ? "Enter value...":"Entrer une valeur...", data[prop]);
					if (isNaN(enteredVal)) return;
					if (enteredVal >= 0)
						shape.reheight(prop, enteredVal);
				}

				if (data.z === undefined)
					data.z = prevData.z;
				if (data.z0 === undefined)
					data.z0 = prevData.z0;
				shape.reposition(data);
			}
		},
		"move" : function(self,point,extra) {
			var selectedShape = self.state.shape;
			switch (selectedShape) {
			case "rectangle":
				moveRectangleBuilder(self,point);
				break;
			case "polygon":
				movePolygonBuilder(self,point);
				break;
			}
		},
		"ctxmenu" : showPasteCtxMenu(),
		"round_on_pixel" : function(self) {
			return self.state.shape == "polygon";
		},
		"save" : function(self,payload) {
			payload.elevators = [];
			for (var i=0;i<self.data.length;i++) {
				var iData = self.data[i];
				payload.elevators.push([shapeToData(iData),[iData.z0,iData.z]]);
			}
		},
		"restore" : function(self,payload) {
			if (!payload.elevators) return;
			for (var i=0;i<payload.elevators.length;i++) {
				var iData = payload.elevators[i];
				var nData = dataToShape(iData[0]);
				nData.z0 = iData[1][0];
				nData.z = iData[1][1];
				self.data.push(nData);
			}
		},
		"rescale" : function(self, scale) {
			for (var i=0;i<self.data.length;i++)
				rescaleShape(self.data[i], scale);
		},
		"rotate" : function(self, orientation) {
			for (var i=0;i<self.data.length;i++)
				rotateShape(self.data[i], imgSize,orientation);
		},
		"flip" : function(self, axis) {
			for (var i=0;i<self.data.length;i++)
				flipShape(self.data[i], imgSize,axis);
		}
	},
	"rails": {
		"resume" : function(self) {
			self.state.point = createCircle({x:-1,y:-1,r:0.5});
			self.state.shape = "polygon";
			var data = self.data;
			self.data = [];
			for (var i=0;i<data.length;i++) {
				var iData = data[i];
				var extra = getExtraForResume(iData);
				for (var j=0;j<iData.points.length;j++)
					self.click(self,iData.points[j],extra);
				self.state.nodes[0].circle.onclick();
				if (iData.z)
					self.state.createdShape.reheight(iData.z, "z");
				if (iData.z0)
					self.state.createdShape.reheight(iData.z0, "z0");
			}
		},
		"click" : function(self,point,extra) {
			if (self.state.polygon) {
				appendPolygonBuilder(self,point);
				var lastNode = self.state.nodes[self.state.nodes.length-1];
				var firstNode = self.state.nodes[0];
				lastNode.circle.classList.add("hover-toggle");
				lastNode.circle.onmouseover = firstNode.circle.onmouseover;
				lastNode.circle.onmouseout = firstNode.circle.onmouseout;
				lastNode.circle.onclick = firstNode.circle.onclick;
				lastNode.center.onmouseover = firstNode.center.onmouseover;
				lastNode.center.onmouseout = firstNode.center.onmouseout;
				lastNode.center.onclick = firstNode.center.onclick;
			}
			else if (self.state.movingNode !== undefined)
				applyPolylinePoint(self,self.state.movingNode,point,extra);
			else {
				if (!extra.oob) {
					self.state.applying = false;
					startPolygonBuilder(self,point, {
						min_points: 2,
						keep_nodes: true,
						on_pre_apply: function(polygon,points) {
							points[points.length-1].x = points[points.length-2].x;
							points[points.length-1].y = points[points.length-2].y;
							setPolygonPoints(polygon,points);
							self.state.applying = true;
						},
						on_pre_unapply: function(polygon,points) {
							self.state.applying = false;
						},
						on_apply: function(polygon,points) {
							var data = {type:"polygon",points:points};
							self.data.push(data);
							$editor.removeChild(polygon);
							self.state.polygon = null;
							for (var i=0;i<self.state.nodes.length;i++) {
								self.state.nodes[i].circle.onmouseover = undefined;
								self.state.nodes[i].circle.onmouseout = undefined;
								self.state.nodes[i].circle.onclick = undefined;
								self.state.nodes[i].circle.classList.remove("hover-toggle");
								self.state.nodes[i].center.onmouseover = undefined;
								self.state.nodes[i].center.onmouseout = undefined;
								self.state.nodes[i].center.onclick = undefined;
								self.state.nodes[i].center.classList.remove("hover-toggle");
							}
							function promptHeight(shape, prop, defaultVal, validator) {
								return function() {
									var enteredVal = prompt(language ? "Enter value...":"Entrer une valeur...", data[prop] || defaultVal);
									if (enteredVal == null) return;
									if (enteredVal !== "") {
										enteredVal = +enteredVal;
										if (enteredVal === defaultVal)
											enteredVal = "";
									}
									if (enteredVal >= 0) {
										if ((enteredVal==="") || validator(enteredVal))
											shape.reheight(enteredVal, prop);
									}
								}
							}
							function deleteRail(shape) {
								return function() {
									storeHistoryData(self.data);
									removeFromArray(self.data, data);
									shape.remove();
								}
							}
							function additionalOptions(shape) {
								return [{
									text: (language ? "Rail height...":"Hauteur rail..."),
									click: promptHeight(shape, "z", 0, function(res) {
										if (data.z0 < res)
											delete data.z0;
										return true;
									})
								}, {
									text: (language ? "Target height...":"Hauteur cible..."),
									click: promptHeight(shape, "z0", data.z||0, function(res) {
										if (res < data.z) {
											alert(language ? "Target height cannot be lower that rail height. Check Help section for details.":"La hauteur cible ne peut pas être inférieure à la hauteur du rail. Lisez l'aide pour plus de détails.");
											return false;
										}
										return true;
									})
								}, {
									text: (language ? "Delete whole rail":"Supprimer le rail"),
									click: deleteRail(shape)
								}];
							};
							var createdShape = createPolyline(self,points, {
								closed: false,
								on_pre_edit: function(self,shape) {
									if (self.state.movingNode !== undefined) return false;
									if (self.state.polygon) return false;
									self.state.nodes = shape.nodes;
									self.state.lines = shape.lines;
									self.state.data = { points:points };
								},
								ctxmenu: function(i,e,shape) {
									return additionalOptions(shape);
								},
								l_ctxmenu: function(i,e,shape) {
									showContextMenu(e,[{
										text: (language ? "Add node":"Ajouter un point"),
										click: function(e) {
											shape.addPoint(e,i);
										}
									}].concat(additionalOptions(shape)));
								},
							});
							createdShape.reheight = function(z, prop) {
								storeHistoryData(self.data);
								if (z === "")
									delete data[prop];
								else
									data[prop] = z;
							};
							self.state.createdShape = createdShape;
						}
					});
				}
			}
		},
		"move" : function(self,point,extra) {
			if (self.state.applying) return;
			if (self.state.movingNode !== undefined)
				movePolylinePoint(self,self.state.movingNode,point);
			else
				movePolygonBuilder(self,point);
		},
		"round_on_pixel" : function(self) {
			return true;
		},
		"save" : function(self,payload) {
			if (!self.data.length && !selectedLapOverride)
				return;
			payload.rails = [];
			var railProps = {}, hasRailProps = false;
			for (var i=0;i<self.data.length;i++) {
				var iData = self.data[i];
				payload.rails.push(shapeToData(iData));
				if (iData.z) {
					railProps[i] = {z:iData.z};
					hasRailProps = true;
				}
				if (iData.z0) {
					railProps[i] = {
						...railProps[i],
						z0:iData.z0
					}
					hasRailProps = true;
				}
			}
			if (hasRailProps)
				payload.railProps = railProps;
		},
		"restore" : function(self,payload) {
			if (!payload.rails) return;
			for (var i=0;i<payload.rails.length;i++) {
				var iData = dataToShape(payload.rails[i]);
				if (payload.railProps && payload.railProps[i]) {
					iData.z = payload.railProps[i].z;
					iData.z0 = payload.railProps[i].z0;
				}
				self.data.push(iData);
			}
		},
		"rescale" : function(self, scale) {
			for (var i=0;i<self.data.length;i++)
				rescaleShape(self.data[i], scale);
		},
		"rotate" : function(self, orientation) {
			for (var i=0;i<self.data.length;i++)
				rotateShape(self.data[i], imgSize,orientation);
		},
		"flip" : function(self, axis) {
			for (var i=0;i<self.data.length;i++)
				flipShape(self.data[i], imgSize,axis);
		},
	}
};
for (var key in commonTools["holes"]) {
	if (commonTools["teleports"][key] === undefined) {
		var v = commonTools["holes"][key];
		if (typeof v === "function")
			v = v.bind(commonTools["teleports"])
		commonTools["teleports"][key] = v;
	}
}
var lapOverrides = [{
	lap: 0,
	imgData: {
		src: imgData.src
	},
	modesData: {}
}];
var selectedLapOverride = 0;