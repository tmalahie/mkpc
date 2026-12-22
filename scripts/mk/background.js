function BGLayer(strImage, scaleFactor, isDelay) {
	var oLayers = new Array();

	function deferRender(callback, delay) {
		if (isDelay)
			setTimeout(callback, delay);
		else
			callback();
	}

	var imageDims = new Image();
	imageDims.src = strImage;
	imageDims.className = "pixelated";
	for (var i=0;i<oContainers.length;i++) {
		var oLayer = document.createElement("div");
		oLayer.style.height = (10 * iScreenScale)+"px";
		oLayer.style.width = (iWidth * iScreenScale)+"px";
		oLayer.style.position = "absolute";
		(function(oLayer){deferRender(function(){oLayer.style.backgroundImage="url('"+strImage+"')"},300)})(oLayer);
		oLayer.style.backgroundSize = "auto 100%";
		oLayer.className = "pixelated";

		oContainers[i].appendChild(oLayer);
		oLayers[i] = oLayer;
	}

	return {
		draw : function(fRotation, i) {
			if (!imageDims.naturalWidth) return;
			if (bSelectedMirror)
				fRotation = -fRotation;
			var iRot = fRotation - 360*Math.ceil(fRotation/360);
			var iActualWidth = 10*iScreenScale*imageDims.naturalWidth/imageDims.naturalHeight;

			// one degree of rotation equals x width units:
			var fRotScale = iActualWidth*scaleFactor/360;

			var iScroll = iRot*fRotScale;

			oLayers[i].style.backgroundPosition = Math.round(iScroll)+"px 0";
		},
		clone: function(i, container) {
			var oLayer2 = oLayers[i].cloneNode(true);
			deferRender(function() {
				oLayer2.style.backgroundImage = oLayers[i].style.backgroundImage;
			}, 500);
			container.appendChild(oLayer2);
			return {
				drawCurrentState : function() {
					oLayer2.style.backgroundPosition = oLayers[i].style.backgroundPosition;
				},
				suppr: function() {
					container.removeChild(oLayer2);
				}
			};
		},
		suppr : function() {
			for (var i=0;i<strPlayer.length;i++)
				oContainers[i].removeChild(oLayers[i]);
		},
		fadeout: function(fadedelay) {
			var x = 1;
			var dt = SPF/nbFrames;
			var that = this;
			for (var i=0;i<strPlayer.length;i++)
				oLayers[i].style.zIndex = 1;
			function removeProgressively() {
				x -= dt / fadedelay;
				if (x <= 0) {
					that.suppr();
					fadingBgLayers = fadingBgLayers.filter(function(oLayer) {
						return oLayer !== that;
					});
				}
				else {
					for (var i=0;i<strPlayer.length;i++)
						oLayers[i].style.opacity = x;
					setTimeout(removeProgressively, dt);
				}
			}
			removeProgressively();
		}
	}
}
function resetBgLayers() {
	for (var i=0;i<oBgLayers.length;i++)
		oBgLayers[i].suppr();
	oBgLayers.length = 0;
	resetPrevLayers();
}
var fadingBgLayers = [];
function fadeBgLayers() {
	for (var i=0;i<oBgLayers.length;i++)
		oBgLayers[i].fadeout(300);
	fadingBgLayers = oBgLayers.slice(0);
	oBgLayers.length = 0;
	resetPrevLayers();
}
function updateBgLayers(lMap,nMap, callback) {
	if (nMap.custombg) {
		if (lMap.custombg === nMap.custombg) return;
		if (customBgData[nMap.custombg]) {
			if (customBgData[nMap.custombg].data !== undefined)
				callback(customBgData[nMap.custombg].data, false);
			else
				customBgData[nMap.custombg].callbacks.push(callback);
		}
		else {
			customBgData[nMap.custombg] = {
				callbacks: [callback]
			};
			xhr("getBgData.php", "id="+nMap.custombg, function(res) {
				if (customBgData[nMap.custombg].data) return true;
				if (!res) {
					delete customBgData[nMap.custombg];
					return true;
				}
				res = JSON.parse(res);
				customBgData[nMap.custombg].data = res.layers.map(function(layer) {
					return layer.path;
				});
				var callbacks = customBgData[nMap.custombg].callbacks;
				for (var i=0;i<callbacks.length;i++)
					callbacks[i](customBgData[nMap.custombg].data, false);
				callbacks.length = 0;
				return true;
			});
		}
	}
	else if (nMap.fond) {
		if (!lMap.custombg) {
			if (lMap.fond === nMap.fond) return;
			if (JSON.stringify(lMap.fond) === JSON.stringify(nMap.fond)) return;
		}
		callback(nMap.fond.map(function(layer) {
			return "images/map_bg/"+ layer +".png";
		}), nMap.fond.length===2);
	}
}
function setupBgLayer(strImages, fixedScale, isDelay) {
	for (var i=0;i<strImages.length;i++)
		oBgLayers[i] = new BGLayer(strImages[i], fixedScale ? 1:i+1, isDelay);

	for (var i=0;i<oPrevFrameStates.length;i++) {
		for (var j=0;j<prevScreenDelay;j++) {
			for (var k=0;k<oBgLayers.length;k++)
				oPrevFrameStates[i][j].layer.push(oBgLayers[k].clone(i, oPrevFrameStates[i][j].container));
		}
	}
}
function loadBgLayer(strImages) {
	for (var i=0;i<strImages.length;i++) {
		var imageDims = new Image();
		imageDims.src = strImages[i];
	}
}
