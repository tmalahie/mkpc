function drawMapImg(ctx, lMap, posX, posY) {
	var oMapImg = lMap.mapImg.image || lMap.mapImg;
	var mapFactor = oMapImg.reductionFactor;
	if (mapFactor) {
		ctx.imageSmoothingEnabled = false;
		ctx.drawImage(
			oMapImg,
			-posX,-posY,
			oMapImg.width*mapFactor,oMapImg.height*mapFactor
		);
		ctx.imageSmoothingEnabled = true;
	}
	else {
		ctx.drawImage(
			oMapImg,
			-posX,-posY
		);
	}
	for (var j=0;j<lMap.assets.length;j++) {
		var asset = lMap.assets[j];
		ctx.drawImage(
			asset.canvas,
			asset.x-posX,asset.y-posY
		);
	}
	if (lMap.sea)
		lMap.sea.render(ctx,[posX,posY],1);
}
function getMapImgFactor(w, h) {
	var factor = 1;
	var maxPixels = gameSettings.maxmap * 1024*1024;
	if (maxPixels > 0) {
		while (Math.floor(w/factor) * Math.floor(h/factor) > maxPixels)
			factor++;
	}
	return factor;
}
function createReducedMapImg(source, w, h, factor) {
	// The last pixels of a size that isn't a multiple of factor are cropped, to keep the others aligned
	var rw = Math.floor(w/factor), rh = Math.floor(h/factor);
	var res = document.createElement("canvas");
	res.width = rw;
	res.height = rh;
	var ctx = res.getContext("2d");
	ctx.imageSmoothingQuality = "medium";
	ctx.drawImage(source, 0,0, rw*factor,rh*factor, 0,0, rw,rh);
	if (factor > 1)
		res.reductionFactor = factor;
	return res;
}
function hasMapImgOverrides() {
	return (oMap.lapOverrides || []).concat(oMap.conditionOverrides).some(function(lapOverride) {
		return lapOverride.img;
	});
}
function prepareMapImg(oImg, callback) {
	var w = oImg.naturalWidth, h = oImg.naturalHeight;
	var factor = getMapImgFactor(w, h);
	// Browsers decode an <img> when it is first drawn, which freezes the race when an override shows it.
	// With a size limit, images that fit are therefore decoded into a canvas in advance too.
	if (factor === 1 && !(gameSettings.maxmap && hasMapImgOverrides())) {
		callback(oImg);
		return;
	}
	function onPrepared(oPreparedImg) {
		// Leave the promise chain, so that errors in callback are reported as usual
		setTimeout(function() {
			callback(oPreparedImg);
		}, 0);
	}
	new Promise(function(resolve) {
		resolve(fetch(oImg.currentSrc || oImg.src, { cache: "force-cache" }));
	}).then(function(res) {
		if (!res.ok) throw new Error("HTTP "+ res.status);
		return res.blob();
	}).then(function(blob) {
		// Decoding from a blob is done off the main thread, unlike drawing oImg
		var rw = Math.floor(w/factor), rh = Math.floor(h/factor);
		return createImageBitmap(blob, 0,0, rw*factor,rh*factor, {
			resizeWidth: rw,
			resizeHeight: rh,
			resizeQuality: "medium"
		}).then(function(bitmap) {
			try {
				if (bitmap.width !== rw || bitmap.height !== rh)
					throw new Error("Resize not supported");
				var res = createReducedMapImg(bitmap, rw, rh, 1);
				if (factor > 1)
					res.reductionFactor = factor;
				return res;
			}
			finally {
				bitmap.close();
			}
		});
	}).catch(function() {
		return createReducedMapImg(oImg, w, h, factor);
	}).catch(function() {
		return oImg;
	}).then(onPrepared);
}
function replaceMapImg(oldImg, newImg) {
	foreachLMap(function(lMap) {
		if (lMap.mapImg === oldImg)
			lMap.mapImg = newImg;
	}, {
		subOverrides: false
	});
}
function loadImageWithCorsProxyFallback(img, src) {
	if (bLegacyEngine) {
		img.src = src;
		return;
	}
	// Set crossOrigin so canvases drawing this image stay untainted (required
	// by WebGL texImage2D). If the remote server has no CORS headers the load
	// will fail; in that case retry through our own proxy.
	img.crossOrigin = "anonymous";
	var existingError = img.onerror;
	img._proxyAttempted = false;
	img._originalSrc = src;
	img.onerror = function(e) {
		if (img._proxyAttempted) {
			if (typeof existingError === "function") existingError.call(img, e);
			return;
		}
		var crossOrigin = false;
		try {
			crossOrigin = new URL(src, location.href).origin !== location.origin;
		}
		catch (urlErr) {}
		if (!crossOrigin) {
			if (typeof existingError === "function") existingError.call(img, e);
			return;
		}
		img._proxyAttempted = true;
		img.src = "api/proxy.php?url=" + encodeURIComponent(src);
	};
	img.src = src;
}
