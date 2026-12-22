var mapCanvas;
var iViewCanvasWidth = 600;
var iViewCanvasHeight = 240;
var iViewYOffset = 10;
var oViewCanvas;
var aStrips = [];
var fLineScale = 0;

function Sprite(strSprite) {
	var oCtSprites = new Array();
	for (var i=0;i<strPlayer.length;i++) {
		this[i] = {};
		var oImg = new Image();
		oImg.style.position = "absolute";
		oImg.style.left = "200px";
		oImg.alt = ".";
		oImg.className = "pixelated";

		oImg.src = getSpriteSrc(strSprite);

		var oSpriteCtr = document.createElement("div");
		oSpriteCtr.style.width = "32px";
		oSpriteCtr.style.height = "32px";
		oSpriteCtr.style.position = "absolute";
		oSpriteCtr.style.overflow = "hidden";
		oSpriteCtr.style.zIndex = 10000;
		oSpriteCtr.className = "pixelated";

		oSpriteCtr.style.display = "none";

		oSpriteCtr.appendChild(oImg);
		oContainers[i].appendChild(oSpriteCtr);

		this[i].i = i;
		this[i].w = 32;
		this[i].h = 32;
		this[i].z = 0;

		this[i].draw = function(iX, iY, fScale, iZ) {
			if (!iZ)
				iZ = 0;

			var i = this.i;

			var fSpriteSize = (this.w * fSpriteScale * fScale);
			var fSpriteHeight = (this.h * fSpriteScale * fScale);
			var oY = iY-fSpriteHeight*(this.z+1) + fSpriteSize/2;
			//var oY = iY-fSpriteHeight*((this.z?window.aaa:0)+1) + fSpriteSize/2;

			var iLeft = Math.round(iX - fSpriteSize/2);
			if (isNaN(oY) || oY > iHeight * iScreenScale || (iY+iZ*iScreenScale) < 9 * iScreenScale || (this.cullOffscreen && !oCtSprites[i][0].style.transform && ((iLeft+Math.round(fSpriteSize) <= 0) || (iLeft >= iWidth * iScreenScale)))) {
				oCtSprites[i][0].style.display = "none";
				return;
			}

			oCtSprites[i][0].style.display = "block";

			oCtSprites[i][0].style.left = iLeft+"px";
			oCtSprites[i][0].style.top = Math.round(oY)+"px";

			if (this.h != this.w)
				oCtSprites[i][1].style.width = (Math.round(fSpriteSize)*this.nbSprites)+"px";
			else
				oCtSprites[i][1].style.width = "";
			oCtSprites[i][1].style.height = Math.round(fSpriteHeight) + "px";

			oCtSprites[i][0].style.width = Math.round(fSpriteSize) + "px";
			oCtSprites[i][0].style.height = Math.round(fSpriteHeight) + "px";

			oCtSprites[i][1].style.left = -(Math.round(fSpriteSize)*oCtSprites[i][2])+"px";
		}

		this[i].render = function(fCamera, fSprite) {
			var fSize = (fSprite.size || 1);

			var fCamX = (fSprite.x - fCamera.x)*getMirrorFactor();
			var fCamY = fSprite.y - fCamera.y;

			var fRotRad = fCamera.rotation * Math.PI / 180 * getMirrorFactor();

			var fTransX = fCamX * Math.cos(fRotRad) - fCamY * Math.sin(fRotRad);
			var fTransY = fCamX * Math.sin(fRotRad) + fCamY * Math.cos(fRotRad);

			var iDeltaY = -iCamHeight;
			var iDeltaX = iCamDist + fTransY;

			var iZ = fSprite.z ? correctCamZ(fSprite.z,iDeltaX) : 0;

			var iViewY = ((iDeltaY / iDeltaX) * iCamDist + iCamHeight) - iViewHeight + iZ;
			var fViewX = -(fTransX / (fTransY + iCamDist)) * iCamDist;

			this.div.style.zIndex = Math.round(10000 - fTransY);

			var iX = ((iWidth/2) + fViewX) * iScreenScale,
				iY = (iHeight - iViewY) * iScreenScale,
				fScale = fFocal / (fFocal + fTransY) * fSize;
			this.draw(iX,iY, fScale, iZ);
		}

		this[i].setState = function(iState) {
			oCtSprites[this.i][2] = iState;
		}
		this[i].getState = function() {
			return oCtSprites[this.i][2];
		}

		this[i].div = oSpriteCtr;
		this[i].img = oImg;
		oCtSprites.push([oSpriteCtr, oImg, 0]);
	}
	var that = this;
	this[0].unshow = function() {
		that[0].suppr();
		that[0].unshown = true;
	}
	this[0].suppr = function() {
		if (!that[0].unshown) {
			for (var i=0;i<strPlayer.length;i++)
				oContainers[i].removeChild(oCtSprites[i][0]);
		}
	}
	this[0].fadein = function(fadedelay) {
		if (!that[0].unshown) {
			var x = 0;
			var dx = oPlayers[0].autoplay ? 1 : SPF/fadedelay;
			function showProgressively() {
				if (x >= 1)
					x = "";
				for (var i=0;i<strPlayer.length;i++)
					oCtSprites[i][0].style.opacity = x;
				if (x === "") {
					delete that[0].fadeinhandler;
					return;
				}
				x += dx;
				that[0].fadeinhandler = setTimeout(showProgressively, SPF);
			}
			showProgressively();
		}
	}
	this[0].fadeout = function(fadedelay) {
		if (!that[0].unshown) {
			var x = 1;
			if (that[0].fadeinhandler) {
				clearTimeout(that[0].fadeinhandler);
				x = 0;
			}
			var dx = oPlayers[0].autoplay ? 1 : SPF/fadedelay;
			function removeProgressively() {
				x -= dx;
				if (x <= 0) {
					try {
						that[0].suppr();
					} catch (e) {
						console.error(e);
					}
					return;
				}
				for (var i=0;i<strPlayer.length;i++)
					oCtSprites[i][0].style.opacity = x;
				setTimeout(removeProgressively, SPF);
			}
			removeProgressively();
		}
	}
}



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

function GIF() {
	var timerID;                          // timer handle for set time out usage
	var parseBlockID;
    var st;                               // holds the stream object when loading.
    var interlaceOffsets  = [0, 4, 2, 1]; // used in de-interlacing.
    var interlaceSteps    = [8, 8, 4, 2];
    var interlacedBufSize;  // this holds a buffer to de interlace. Created on the first frame and when size changed
    var deinterlaceBuf;
    var pixelBufSize;    // this holds a buffer for pixels. Created on the first frame and when size changed
    var pixelBuf;
    var lastFullImage;   // full-size image of the last frame, which frame.image may be a reduction of
    var GIF_FILE = { // gif file data headers
        GCExt   : 0xF9,
        COMMENT : 0xFE,
        APPExt  : 0xFF,
        UNKNOWN : 0x01, // not sure what this is but need to skip it in parser
        IMAGE   : 0x2C,
        EOF     : 59,   // This is entered as decimal
        EXT     : 0x21,
    };
    // simple buffered stream used to read from the file
    var Stream = function (data) {
        this.data = new Uint8ClampedArray(data);
        this.pos  = 0;
        var len   = this.data.length;
        this.getString = function (count) { // returns a string from current pos of len count
            var s = "";
            while (count--) { s += String.fromCharCode(this.data[this.pos++]) }
            return s;
        };
        this.readSubBlocks = function () { // reads a set of blocks as a string
            var size, count, data  = "";
            do {
                count = size = this.data[this.pos++];
                while (count--) { data += String.fromCharCode(this.data[this.pos++]) }
            } while (size !== 0 && this.pos < len);
            return data;
        }
        this.readSubBlocksB = function () { // reads a set of blocks as binary
            var size, count, data = [];
            do {
                count = size = this.data[this.pos++];
                while (count--) { data.push(this.data[this.pos++]);}
            } while (size !== 0 && this.pos < len);
            return data;
        }
    };
    // LZW decoder uncompressed each frames pixels
    // this needs to be optimised.
    // minSize is the min dictionary as powers of two
    // size and data is the compressed pixels
    function lzwDecode(minSize, data) {
        var i, pixelPos, pos, clear, eod, size, done, dic, code, last, d, len;
        pos = pixelPos = 0;
        dic      = [];
        clear    = 1 << minSize;
        eod      = clear + 1;
        size     = minSize + 1;
        done     = false;
        while (!done) { // JavaScript optimisers like a clear exit though I never use 'done' apart from fooling the optimiser
            last = code;
            code = 0;
            for (i = 0; i < size; i++) {
                if (data[pos >> 3] & (1 << (pos & 7))) { code |= 1 << i }
                pos++;
            }
            if (code === clear) { // clear and reset the dictionary
                dic = [];
                size = minSize + 1;
                for (i = 0; i < clear; i++) { dic[i] = [i] }
                dic[clear] = [];
                dic[eod] = null;
            } else {
                if (code === eod) {  done = true; return }
                if (code >= dic.length) { dic.push(dic[last].concat(dic[last][0])) }
                else if (last !== clear) { dic.push(dic[last].concat(dic[code][0])) }
                d = dic[code];
                len = d.length;
                for (i = 0; i < len; i++) { pixelBuf[pixelPos++] = d[i] }
                if (dic.length === (1 << size) && size < 12) { size++ }
            }
        }
    };
    function parseColourTable(count) { // get a colour table of length count  Each entry is 3 bytes, for RGB.
        var colours = [];
        for (var i = 0; i < count; i++) { colours.push([st.data[st.pos++], st.data[st.pos++], st.data[st.pos++]]) }
        return colours;
    }
    function parse (){        // read the header. This is the starting point of the decode and async calls parseBlock
        var bitField;
        st.pos                += 6;
        gif.width             = (st.data[st.pos++]) + ((st.data[st.pos++]) << 8);
        gif.height            = (st.data[st.pos++]) + ((st.data[st.pos++]) << 8);
        bitField              = st.data[st.pos++];
        gif.colorRes          = (bitField & 112) >> 4;
        gif.globalColourCount = 1 << ((bitField & 7) + 1);
        gif.bgColourIndex     = st.data[st.pos++];
        st.pos++;                    // ignoring pixel aspect ratio. if not 0, aspectRatio = (pixelAspectRatio + 15) / 64
        if (bitField & 128) { gif.globalColourTable = parseColourTable(gif.globalColourCount) } // global colour flag
        parseBlockID = setTimeout(parseBlock, 0);
    }
    function parseAppExt() { // get application specific data. Netscape added iterations and terminator. Ignoring that
        st.pos += 1;
        if ('NETSCAPE' === st.getString(8)) { st.pos += 8 }  // ignoring this data. iterations (word) and terminator (byte)
        else {
            st.pos += 3;            // 3 bytes of string usually "2.0" when identifier is NETSCAPE
            st.readSubBlocks();     // unknown app extension
        }
    };
    function parseGCExt() { // get GC data
        var bitField;
        st.pos++;
        bitField              = st.data[st.pos++];
        gif.disposalMethod    = (bitField & 28) >> 2;
        gif.transparencyGiven = bitField & 1 ? true : false; // ignoring bit two that is marked as  userInput???
        gif.delayTime         = (st.data[st.pos++]) + ((st.data[st.pos++]) << 8);
        gif.transparencyIndex = st.data[st.pos++];
        st.pos++;
    };
    function parseImg() {                           // decodes image data to create the indexed pixel image
        var deinterlace, frame, bitField;
        deinterlace = function (width) {                   // de interlace pixel data if needed
            var lines, fromLine, pass, toline;
            lines = pixelBufSize / width;
            fromLine = 0;
            if (interlacedBufSize !== pixelBufSize) {      // create the buffer if size changed or undefined.
                deinterlaceBuf = new Uint8Array(pixelBufSize);
                interlacedBufSize = pixelBufSize;
            }
            for (pass = 0; pass < 4; pass++) {
                for (toLine = interlaceOffsets[pass]; toLine < lines; toLine += interlaceSteps[pass]) {
                    deinterlaceBuf.set(pixelBuf.subArray(fromLine, fromLine + width), toLine * width);
                    fromLine += width;
                }
            }
        };
        frame                = {}
        gif.frames.push(frame);
        frame.disposalMethod = gif.disposalMethod;
        frame.time           = gif.length;
        frame.delay          = gif.delayTime * 10;
        gif.length          += frame.delay;
        if (gif.transparencyGiven) { frame.transparencyIndex = gif.transparencyIndex }
        else { frame.transparencyIndex = undefined }
        frame.leftPos = (st.data[st.pos++]) + ((st.data[st.pos++]) << 8);
        frame.topPos  = (st.data[st.pos++]) + ((st.data[st.pos++]) << 8);
        frame.width   = (st.data[st.pos++]) + ((st.data[st.pos++]) << 8);
        frame.height  = (st.data[st.pos++]) + ((st.data[st.pos++]) << 8);
        bitField      = st.data[st.pos++];
        frame.localColourTableFlag = bitField & 128 ? true : false;
        if (frame.localColourTableFlag) { frame.localColourTable = parseColourTable(1 << ((bitField & 7) + 1)) }
        if (pixelBufSize !== frame.width * frame.height) { // create a pixel buffer if not yet created or if current frame size is different from previous
            pixelBuf     = new Uint8Array(frame.width * frame.height);
            pixelBufSize = frame.width * frame.height;
        }
        lzwDecode(st.data[st.pos++], st.readSubBlocksB()); // decode the pixels
        if (bitField & 64) {                        // de interlace if needed
            frame.interlaced = true;
            deinterlace(frame.width);
        } else { frame.interlaced = false }
        processFrame(frame);                               // convert to canvas image
    };
    function processFrame(frame) { // creates a RGBA canvas image from the indexed pixel data.
        var ct, cData, dat, pixCount, ind, useT, i, pixel, pDat, col, frame, ti;
        frame.image        = document.createElement('canvas');
        frame.image.width  = gif.width;
        frame.image.height = gif.height;
        frame.image.ctx    = frame.image.getContext("2d");
        ct = frame.localColourTableFlag ? frame.localColourTable : gif.globalColourTable;
        if (gif.lastFrame === null) { gif.lastFrame = frame }
        useT = (gif.lastFrame.disposalMethod === 2 || gif.lastFrame.disposalMethod === 3) ? true : false;
        if (!useT) { frame.image.ctx.drawImage(lastFullImage || frame.image, 0, 0, gif.width, gif.height) }
        cData = frame.image.ctx.getImageData(frame.leftPos, frame.topPos, frame.width, frame.height);
        ti  = frame.transparencyIndex;
        dat = cData.data;
        if (frame.interlaced) { pDat = deinterlaceBuf }
        else { pDat = pixelBuf }
        pixCount = pDat.length;
        ind = 0;
        for (i = 0; i < pixCount; i++) {
            pixel = pDat[i];
            col   = ct[pixel];
            if (ti !== pixel) {
                dat[ind++] = col[0];
                dat[ind++] = col[1];
                dat[ind++] = col[2];
                dat[ind++] = 255;      // Opaque.
            } else
                if (useT) {
                    dat[ind + 3] = 0; // Transparent.
                    ind += 4;
                } else { ind += 4 }
        }
        frame.image.ctx.putImageData(cData, frame.leftPos, frame.topPos);
        gif.lastFrame = frame;
        lastFullImage = frame.image; // the next frame is drawn over the full-size image
        var factor = gif.getFactor ? gif.getFactor(gif.width, gif.height) : 1;
        if (factor > 1) {
            try { frame.image = createReducedMapImg(frame.image, gif.width, gif.height, factor) }
            catch (e) {} // keep the full-size frame
        }
        if (!gif.waitTillDone && typeof gif.onload === "function") { doOnloadEvent() }// if !waitTillDone the call onload now after first frame is loaded
    };
    function finnished() { // called when the load has completed
        gif.loading           = false;
        gif.frameCount        = gif.frames.length;
        gif.lastFrame         = null;
        lastFullImage         = undefined;
        st                    = undefined;
        gif.complete          = true;
        gif.disposalMethod    = undefined;
        gif.transparencyGiven = undefined;
        gif.delayTime         = undefined;
        gif.transparencyIndex = undefined;
        gif.waitTillDone      = undefined;
        pixelBuf              = undefined; // dereference pixel buffer
        deinterlaceBuf        = undefined; // dereference interlace buff (may or may not be used);
        pixelBufSize          = undefined;
        deinterlaceBuf        = undefined;
        gif.currentFrame      = 0;
        if (gif.frames.length > 0) {
			gif.image = gif.frames[0].image
			if (typeof gif.onloadone === "function") {
				(gif.onloadone.bind(gif))({ type : 'load', path : [gif] })
				delete gif.onloadone;
			}
		}
        doOnloadEvent();
        if (typeof gif.onloadall === "function") {
            (gif.onloadall.bind(gif))({   type : 'loadall', path : [gif] });
        }
        if (gif.playOnLoad) { gif.play() }
    }
    function canceled () { // called if the load has been cancelled
        finnished();
        if (typeof gif.cancelCallback === "function") { (gif.cancelCallback.bind(gif))({ type : 'canceled', path : [gif] }) }
    }
    function parseExt() {              // parse extended blocks
        var blockID = st.data[st.pos++];
        if(blockID === GIF_FILE.GCExt) { parseGCExt() }
        else if(blockID === GIF_FILE.COMMENT) { gif.comment += st.readSubBlocks() }
        else if(blockID === GIF_FILE.APPExt) { parseAppExt() }
        else {
            if(blockID === GIF_FILE.UNKNOWN) { st.pos += 13; } // skip unknow block
            st.readSubBlocks();
        }

    }
    function parseBlock() { // parsing the blocks
        if (gif.cancel !== undefined && gif.cancel === true) { canceled(); return }

        var blockId = st.data[st.pos++];
        if(blockId === GIF_FILE.IMAGE ){ // image block
            parseImg();
            if (gif.firstFrameOnly) { finnished(); return }
        }else if(blockId === GIF_FILE.EOF) { finnished(); return }
		else { parseExt() }
		if (gif.frames.length) {
			if (typeof gif.onloadone === "function") {
				gif.image = gif.frames[0].image;
				(gif.onloadone.bind(gif))({ type : 'load', path : [gif] })
				delete gif.onloadone;
			}
		}
        if (typeof gif.onprogress === "function") {
            gif.onprogress({ bytesRead  : st.pos, totalBytes : st.data.length, frame : gif.frames.length });
        }
        parseBlockID = setTimeout(parseBlock, 0); // parsing frame async so processes can get some time in.
    };
    function cancelLoad(callback) { // cancels the loading. This will cancel the load before the next frame is decoded
        if (gif.complete) { return false }
        gif.cancelCallback = callback;
        gif.cancel         = true;
        return true;
    }
    function error(type) {
        if (typeof gif.onerror === "function") { (gif.onerror.bind(this))({ type : type, path : [this] }) }
        gif.onload  = gif.onerror = undefined;
        gif.loading = false;
    }
    function doOnloadEvent() { // fire onload event if set
        gif.currentFrame = 0;
        gif.nextFrameAt  = gif.lastFrameAt  = new Date().valueOf(); // just sets the time now
        if (typeof gif.onload === "function") { (gif.onload.bind(gif))({ type : 'load', path : [gif] }) }
        gif.onerror = gif.onload  = undefined;
    }
    function dataLoaded(data) { // Data loaded create stream and parse
        st = new Stream(data);
        parse();
    }
    function loadGif(filename) { // starts the load
        var ajax = new XMLHttpRequest();
        ajax.responseType = "arraybuffer";
        ajax.onload = function (e) {
            if (e.target.status === 404) { error("File not found") }
            else if(e.target.status >= 200 && e.target.status < 300 ) { dataLoaded(ajax.response) }
            else { error("Loading error : " + e.target.status) }
        };
        ajax.open('GET', filename, true);
        ajax.send();
        ajax.onerror = function (e) { error("File error") };
        this.src = filename;
        this.loading = true;
    }
    function play() { // starts play if paused
        if (!gif.playing) {
            gif.paused  = false;
            gif.playing = true;
            playing();
        }
    }
    function pause() { // stops play
        gif.paused  = true;
        gif.playing = false;
        clearTimeout(timerID);
    }
    function togglePlay(){
        if(gif.paused || !gif.playing){ gif.play() }
        else{ gif.pause() }
    }
    function seekFrame(frame) { // seeks to frame number.
        clearTimeout(timerID);
        gif.currentFrame = frame % gif.frames.length;
        if (gif.playing) { playing() }
        else { gif.image = gif.frames[gif.currentFrame].image }
    }
    function seek(time) { // time in Seconds  // seek to frame that would be displayed at time
        clearTimeout(timerID);
        if (time < 0) { time = 0 }
        time *= 1000; // in ms
        time %= gif.length;
        var frame = 0;
        while (time > gif.frames[frame].time + gif.frames[frame].delay && frame < gif.frames.length) {  frame += 1 }
        gif.currentFrame = frame;
        if (gif.playing) { playing() }
        else { gif.image = gif.frames[gif.currentFrame].image}
    }
    function playing() {
        var delay;
        var frame;
        if (gif.playSpeed === 0) {
            gif.pause();
            return;
        } else {
            if (gif.playSpeed < 0) {
                gif.currentFrame -= 1;
                if (gif.currentFrame < 0) {gif.currentFrame = gif.frames.length - 1 }
                frame = gif.currentFrame;
                frame -= 1;
                if (frame < 0) {  frame = gif.frames.length - 1 }
                delay = -gif.frames[frame].delay * 1 / gif.playSpeed;
            } else {
                gif.currentFrame += 1;
                gif.currentFrame %= gif.frames.length;
                delay = gif.frames[gif.currentFrame].delay * 1 / gif.playSpeed;
            }
            gif.image = gif.frames[gif.currentFrame].image;
            timerID = setTimeout(playing, delay);
        }
	}
	function clearFrames() {
		clearTimeout(timerID);
		clearTimeout(parseBlockID);
		gif.frames.length = 0;
	}
    var gif = {                      // the gif image object
        onload         : null,       // fire on load. Use waitTillDone = true to have load fire at end or false to fire on first frame
        onerror        : null,       // fires on error
        onprogress     : null,       // fires a load progress event
        onloadall      : null,       // event fires when all frames have loaded and gif is ready
        paused         : false,      // true if paused
        playing        : false,      // true if playing
        waitTillDone   : true,       // If true onload will fire when all frames loaded, if false, onload will fire when first frame has loaded
        loading        : false,      // true if still loading
        firstFrameOnly : false,      // if true only load the first frame
        width          : null,       // width in pixels
        height         : null,       // height in pixels
        frames         : [],         // array of frames
        comment        : "",         // comments if found in file. Note I remember that some gifs have comments per frame if so this will be all comment concatenated
        length         : 0,          // gif length in ms (1/1000 second)
        currentFrame   : 0,          // current frame.
        frameCount     : 0,          // number of frames
        playSpeed      : 1,          // play speed 1 normal, 2 twice 0.5 half, -1 reverse etc...
        lastFrame      : null,       // temp hold last frame loaded so you can display the gif as it loads
        image          : null,       // the current image at the currentFrame
        playOnLoad     : true,       // if true starts playback when loaded
        // functions
        load           : loadGif,    // call this to load a file
        cancel         : cancelLoad, // call to stop loading
        play           : play,       // call to start play
        pause          : pause,      // call to pause
        seek           : seek,       // call to seek to time
        seekFrame      : seekFrame,  // call to seek to frame
		togglePlay     : togglePlay, // call to toggle play and pause state
		clear          : clearFrames
    };
    return gif;
}

function createMarker(oKart) {
	var res = {
		div: new Array()
	};

	for (var i=0;i<strPlayer.length;i++) {
		var oDiv = document.createElement("div");
		oDiv.style.display = "none";
		oDiv.style.position = "absolute";
		oDiv.style.opacity = 0.7;

		var oColor = (oKart.team==-1) ? "#EEE" : cTeamColors.primary[oKart.team];

		var lineWidth = iScreenScale*12, lineHeight = iScreenScale*3, lineAlpha = Math.PI/4, lineThick = Math.round(iScreenScale/4);
		var cosAlpha = Math.cos(lineAlpha), sinAlpha = Math.sin(lineAlpha);

		var oLine = document.createElement("div");
		oLine.style.position = "absolute";
		oLine.style.width = lineThick +"px";
		oLine.style.height = lineHeight +"px";
		oLine.style.backgroundColor = oColor;
		oLine.style.left = "0px";
		oLine.style.bottom = "0px";
		oLine.style.transform = oLine.style.WebkitTransform = oLine.style.MozTransform = "rotate("+Math.round(lineAlpha*180/Math.PI)+"deg)";
		oLine.style.transformOrigin = oLine.style.WebkitTransformOrigin = oLine.style.MozTransformOrigin = "bottom left";
		oDiv.appendChild(oLine);

		var oLine2 = document.createElement("div");
		oLine2.style.position = "absolute";
		oLine2.style.width = lineWidth +"px";
		oLine2.style.height = lineThick +"px";
		oLine2.style.backgroundColor = oColor;
		oLine2.style.left = Math.round(lineHeight*Math.sin(lineAlpha)) +"px";
		oLine2.style.bottom = Math.round(lineHeight*cosAlpha - lineThick*sinAlpha) +"px";
		oDiv.appendChild(oLine2);

		var oName = document.createElement("div");
		oName.style.color = (oKart.team==-1) ? "#555":oColor;
		oName.style.whiteSpace = "nowrap";
		var oShadow = (oKart.team==-1) ? "#EEE":cTeamColors.secondary[oKart.team];
		var sThickness = Math.ceil(iScreenScale/4) +"px";
		oName.style.textShadow = "-"+sThickness+" 0 "+oShadow+", 0 "+sThickness+" "+oShadow+", "+sThickness+" 0 "+oShadow+", 0 -"+sThickness+" "+oShadow;
		if (oKart.nick)
			oName.innerHTML = oKart.nick;
		else {
			oName.style.textTransform = "capitalize";
			oName.innerHTML = toPerso(oKart.personnage);
		}
		oName.style.position = "absolute";
		oName.style.left = Math.round(lineHeight*sinAlpha) +"px";
		oName.style.bottom = Math.round(lineHeight*cosAlpha) +"px";
		oName.style.width = Math.round(lineWidth - iScreenScale*0.5) +"px";
		oName.style.overflow = "hidden";
		oName.style.fontSize = Math.round(iScreenScale*1.5) +"px";
		oName.style.textAlign = "right";
		oDiv.appendChild(oName);

		res.div.push(oDiv);

		oContainers[i].appendChild(oDiv);
	}
	res.draw = function(i, iX, iY, fScale, iZ) {
		if (!iZ)
			iZ = 0;

		var oDiv = this.div[i];

		if (iY > iHeight * iScreenScale || (iY+iZ*iScreenScale) < 12 * iScreenScale) {
			oDiv.style.display = "none";
			return;
		}

		oDiv.style.display = "block";

		var fSpriteSize = Math.round(oKart.sprite[i].h * fSpriteScale * fScale);

		oDiv.style.left = Math.round(iX)+"px";
		oDiv.style.top = Math.round(iY - fSpriteSize/2)+"px";
	};
	res.render = function(i, fCamera, fSprite) {
		var fSize = (fSprite.size || 1);

		var fCamX = (fSprite.x - fCamera.x)*getMirrorFactor();
		var fCamY = fSprite.y - fCamera.y;

		var fRotRad = (fCamera.rotation * Math.PI / 180)*getMirrorFactor();

		var fTransX = fCamX * Math.cos(fRotRad) - fCamY * Math.sin(fRotRad);
		var fTransY = fCamX * Math.sin(fRotRad) + fCamY * Math.cos(fRotRad);

		var iDeltaY = -iCamHeight;
		var iDeltaX = iCamDist + fTransY;

		var iZ = correctCamZ(fSprite.z,iDeltaX);

		var iViewY = ((iDeltaY / iDeltaX) * iCamDist + iCamHeight) - iViewHeight + iZ;
		var fViewX = -(fTransX / (fTransY + iCamDist)) * iCamDist;

		this.div[i].style.zIndex = Math.round(10000 - fTransY);

		var iX = ((iWidth/2) + fViewX) * iScreenScale,
			iY = (iHeight - iViewY) * iScreenScale,
			fScale = fFocal / (fFocal + fTransY) * fSize;

		this.draw(i, iX,iY, fScale, iZ);
	}
	return res;
}

var prevScreenDelay;
var prevScreenCur = 0, prevScreenOpacity = 0, prevScreenFade = 0;
function clonePreviousScreen(i, oPlayer) {
  if (!prevScreenDelay) return;

  var iPrevFrameStates = oPrevFrameStates[i];
  var sourceCanvas = oScreens[i];
  
  var targetState = iPrevFrameStates[prevScreenCur];

  var ctx = targetState.ctx;
  ctx.save();
  ctx.drawImage(sourceCanvas, 0,0);
  ctx.restore();

  for (var j = 0; j < oBgLayers.length; j++) {
    targetState.layer[j].drawCurrentState();
  }

  targetState.opacity = Math.max(0, Math.min(prevScreenOpacity, oPlayer.speed * prevScreenOpacity / 8));

  for (var j = 0; j < prevScreenDelay; j++) {
    var age = (prevScreenCur - j + prevScreenDelay) % prevScreenDelay;
    var state = iPrevFrameStates[j];

    state.container.style.zIndex = prevScreenDelay - age;
    
    state.container.style.opacity = state.opacity * Math.pow(prevScreenFade, age);
		state.container.style.visibility = (age === 0 && !bLegacyEngine) ? "hidden" : "";
  }

  prevScreenCur = (prevScreenCur + 1) % prevScreenDelay;
}
function redrawCanvas(i, fCamera, lMap) {
	var oPlayer = fCamera.ref;
	var bgcolor = lMap.bgcolor;
	var lapTransitionOpacity, lapTransitionMap;
	if (oPlayer && oPlayer.lastOverride) {
		oPlayer.lastOverride.since += SPF / nbFrames;
		lapTransitionOpacity = 1 - oPlayer.lastOverride.since / 300;
		if (lapTransitionOpacity > 0) {
			lapTransitionMap = oPlayer.lastOverride.lMap;
			if (lapTransitionMap.bgcolor !== bgcolor) {
				bgcolor = bgcolor.map(function(rgbVal, i) {
					return Math.round(lapTransitionMap.bgcolor[i] * lapTransitionOpacity + rgbVal * (1 - lapTransitionOpacity));
				});
			}
		}
		else
			delete oPlayer.lastOverride;
	}

	if (bLegacyEngine) {
		var oViewContext = oViewCanvas.getContext("2d");
		oViewContext.fillStyle = "rgb("+ bgcolor +")";
		oViewContext.fillRect(0,0,oViewCanvas.width,oViewCanvas.height);

		oViewContext.save();
		oViewContext.translate(iViewCanvasWidth/2,iViewCanvasHeight-iViewYOffset);
		if (bSelectedMirror)
			oViewContext.scale(-1, 1);
		oViewContext.rotate((180 + fCamera.rotation) * Math.PI / 180);

		drawMapImg(oViewContext, lMap, fCamera.x, fCamera.y);
		if (lapTransitionMap && (lapTransitionMap.mapImg !== lMap.mapImg)) {
			oViewContext.globalAlpha = lapTransitionOpacity;
			drawMapImg(oViewContext, lapTransitionMap, fCamera.x, fCamera.y);
			oViewContext.globalAlpha = 1;
		}
		oViewContext.restore();

		var oScreenContext = oScreens[i].getContext("2d");
		oScreenContext.imageSmoothingEnabled = false;

		var vLineScale = 1/fLineScale, iViewCanvasYOffset = iViewCanvasHeight-iViewYOffset-1, iWidthScale = iWidth*vLineScale;

		for (var j=0;j<aStrips.length;j++) {
			var oStrip = aStrips[j];
			try {
				oScreenContext.drawImage(
					oViewCanvas,
					(iViewCanvasWidth-oStrip.stripwidth)/2,
					iViewCanvasYOffset - oStrip.mapz,
					oStrip.stripwidth,
					oStrip.mapzspan,

					0,(iHeight-oStrip.viewy)*vLineScale,iWidthScale,1
				);
			}
			catch (e) {}
		}
		return;
	}

	const glInfo = oScreens[i].glInfo;
	const drawnMapImg = lMap.mapImg.image || lMap.mapImg;
	const mapFactor = drawnMapImg.reductionFactor || 1;
	const bgcolorKey = bgcolor.join(",");
	var textureCacheable = !lapTransitionMap && !lMap.assets.length && !lMap.sea && drawnMapImg.complete !== false && drawnMapImg.width > 0;
	const textureCache = glInfo.mapTextureCache;
	if (!textureCacheable || !textureCache || textureCache.img !== drawnMapImg || textureCache.bgcolor !== bgcolorKey) {
		const mapCtx = mapCanvas.getContext("2d");
		mapCanvas.width = drawnMapImg.width;
		mapCanvas.height = drawnMapImg.height;

		mapCtx.fillStyle = "rgb("+ bgcolor +")";
		mapCtx.fillRect(0,0,mapCanvas.width,mapCanvas.height);
		if (mapFactor > 1)
			mapCtx.scale(1/mapFactor, 1/mapFactor);
		drawMapImg(mapCtx, lMap, 0, 0);
		if (lapTransitionMap && (lapTransitionMap.mapImg !== lMap.mapImg)) {
			mapCtx.globalAlpha = lapTransitionOpacity;
			drawMapImg(mapCtx, lapTransitionMap, 0, 0);
			mapCtx.globalAlpha = 1;
		}

		glInfo.gl.texImage2D(glInfo.gl.TEXTURE_2D, 0, glInfo.gl.RGBA, glInfo.gl.RGBA, glInfo.gl.UNSIGNED_BYTE, mapCanvas);
		if (textureCacheable && glInfo.gl.getError() === glInfo.gl.OUT_OF_MEMORY) {
			textureCacheable = false;
			if (!webGLTextureOutOfMemoryLogged) {
				webGLTextureOutOfMemoryLogged = true;
				logGameCrash("WebGL map texture upload out of memory ("+ mapCanvas.width +"x"+ mapCanvas.height +")");
			}
		}
		glInfo.mapTextureCache = textureCacheable ? { img: drawnMapImg, bgcolor: bgcolorKey } : null;
	}

	const posX = fCamera.x;
	const posY = fCamera.y;

	glInfo.gl.viewport(0, 0, glInfo.canvas.width, glInfo.canvas.height);

	glInfo.gl.useProgram(glInfo.prog);
    glInfo.gl.uniform2f(glInfo.positionLoc, posX, posY);
	glInfo.gl.uniform1f(glInfo.angleLoc, (180 - fCamera.rotation) * Math.PI / 180);
	glInfo.gl.uniform3f(glInfo.bgColorLoc, bgcolor[0] / 255, bgcolor[1] / 255, bgcolor[2] / 255);
	if (glInfo.mapFactorLoc)
		glInfo.gl.uniform1f(glInfo.mapFactorLoc, mapFactor);

	glInfo.gl.clearColor(1, 1, 1, 1);
	glInfo.gl.clear(glInfo.gl.COLOR_BUFFER_BIT);
	glInfo.gl.drawArrays(glInfo.gl.TRIANGLES, 0, 6);
}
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

