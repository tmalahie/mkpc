var musicIdInc = 0;
function loadMusic(src, autoplay, opts) {
	var res;
	var isOriginal = isOriginalMusic(src);
	if (isOriginal) {
		res = document.createElement("audio");
		res.setAttribute("loop", true);
	}
	else {
		opts = opts || {};
		var ytId = youtube_parser(src);
		res = document.createElement("iframe");
		res.id = "youtube-video-"+(musicIdInc++);
		res.src = "https://www.youtube.com/embed/"+ ytId +"?"+ (autoplay ? "autoplay=1&amp;":"") + (opts.start ? "":"loop=1&amp;") +"enablejsapi=1&amp;allow=autoplay";
		res.opts = opts;
		res.setAttribute("enablejsapi", 1);
		res.setAttribute("allow", "autoplay");
	}
	res.className = "gamemusic";
	if (isOriginal) {
		var oMusicSource = document.createElement("source");
		oMusicSource.type = "audio/mpeg";
		res.src = src;
		if (opts && opts.vSnd != null)
			res.volume = opts.vSnd;
		else
			res.volume = vSfx;
		res.appendChild(oMusicSource);
		if (autoplay)
			res.setAttribute("autoplay", true);
	}
	return res;
}
function pauseMusic(elt) {
	var isOriginal = isOriginalEmbed(elt);
	if (isOriginal)
		elt.pause();
	else {
		onPlayerReady(elt, function(player) {
			player.pauseVideo();
		});
	}
	if (oMusicEmbed == elt)
		oMusicEmbed = undefined;
}
function bufferMusic(elt, opts) {
	var callback = opts && opts.callback;
	var isOriginal = isOriginalEmbed(elt);
	if (isOriginal) {
		if (callback)
			setTimeout(callback, 1);
		return;
	}
	var options = elt.opts || {};
	var startTime = options.start || 0;
	if (opts && opts.start)
		startTime = opts.start;
	var speed = options.speed;
	onPlayerReady(elt, function(player) {
		player.setVolume(0);
		if (startTime)
			player.seekTo(startTime,true);
		player.playVideo();
		setTimeout(function() {
			player.pauseVideo();
			if (speed)
				player.setPlaybackRate(speed);
			player.seekTo(startTime,true);
			player.setVolume(100*vMusic);
			if (callback)
				callback();
		}, 1000);
	});
}
var pendingMusicBuffers = [], currentlyBufferingMusic = false;
function bufferMusicQueue(elt) {
	if (currentlyBufferingMusic) {
		pendingMusicBuffers.push(elt);
		return;
	}
	currentlyBufferingMusic = true;
	bufferMusic(elt, {
		callback: function() {
			currentlyBufferingMusic = false;
			if (pendingMusicBuffers.length) {
				var pendingMusicElt = pendingMusicBuffers.shift();
				bufferMusicQueue(pendingMusicElt);
			}
		}
	});
}
function stopMusic(elt) {
	if (!elt)
		return;
	if (elt.permanent)
		pauseMusic(elt);
	else
		removeIfExists(elt);
}
function unpauseMusic(elt) {
	if (document.body.contains(elt)) {
		var isOriginal = isOriginalEmbed(elt);
		if (isOriginal)
			elt.play();
		else {
			onPlayerReady(elt, function(player) {
				player.playVideo();
			});
		}
		oMusicEmbed = elt;
	}
}
function muteSound(elt) {
	var isOriginal = isOriginalEmbed(elt);
	if (isOriginal)
		elt.muted = true;
	else {
		onPlayerReady(elt, function(player) {
			player.mute();
		});
	}
}
function unmuteSound(elt) {
	var isOriginal = isOriginalEmbed(elt);
	if (isOriginal)
		elt.muted = false;
	else {
		onPlayerReady(elt, function(player) {
			player.unMute();
		});
	}
}
function onPlayerReady(elt, onReady) {
	try {
		if (elt.yt) {
			if (elt.tasks)
				elt.tasks.push(onReady);
			else
				onReady(elt.yt);
		}
		else {
			var options = elt.opts || {};
			elt.tasks = [onReady];
			elt.yt = new YT.Player(elt.id, {
				events: {
					onReady: function() {
						for (var i=0;i<elt.tasks.length;i++)
							elt.tasks[i](elt.yt);
						delete elt.tasks;
					},
					onStateChange: function(data) {
						if (data.data === YT.PlayerState.ENDED) {
							if (options.start)
								elt.yt.seekTo(options.start,true);
						}
					}
				}
			});
		}
	}
	catch (e) {
	}
}
function updateMusic(elt,fast,params) {
	if (elt != oMusicEmbed && oMusicEmbed && !oMusicEmbed.permanent)
		removeIfExists(oMusicEmbed);
	if (document.body.contains(elt)) {
		var isOriginal = isOriginalEmbed(elt);
		if (isOriginal) {
			if (fast)
				elt.playbackRate = 1.2;
			elt.volume = vMusic;
			elt.currentTime = (params && params.start) || 0;
			if (params && params.callback)
				params.callback(elt);
			elt.play();
		}
		else {
			onPlayerReady(elt, function(player) {
				var opts = elt.opts || {};
				if (opts.speed)
					player.setPlaybackRate(opts.speed);
				else if (fast)
					player.setPlaybackRate(1.25);
				var start = opts.nextStart || opts.start || 0;
				delete opts.nextStart;
				if (params && params.start)
					start = params.start;
				player.seekTo(start,true);
				player.setVolume(100*vMusic);
				if (params && params.callback)
					params.callback(elt);
				player.playVideo();
			});
		}
		oMusicEmbed = elt;
	}
}
function fastenMusic(elt) {
	var isOriginal = isOriginalEmbed(elt);
	if (isOriginal)
		elt.playbackRate = 1.2;
	else {
		onPlayerReady(elt, function(player) {
			player.setPlaybackRate(1.25);
		});
	}
}
function shouldPlaySound(oKart) {
	return iSfx && kartIsPlayer(oKart) && !finishing && !oKart.loose;
}
function shouldPlayMusic(oKart) {
	return bMusic && kartIsPlayer(oKart) && !finishing && !oKart.loose;
}
function playIfShould(oKart, src) {
	if (shouldPlaySound(oKart))
		return playSoundEffect(src);
}
function playSoundEffect(src) {
	var elt = loadMusic(src, true);
	elt.removeAttribute("loop");
	elt.onended = function() {
		document.body.removeChild(this);
	};
	document.body.appendChild(elt);
	return elt;
}
function playDistSound(obj, src, maxDist) {
	if (iSfx) {
		var pow0 = maxDist/distKart(obj);
		if (pow0 >= 1) {
			var res = playSoundEffect(src);
			res.volume = Math.min(0.05*pow0*pow0, 1)*vSfx;
			return res;
		}
	}
}
function startMusic(src, autoplay, delay, opts) {
	var res = loadMusic(src, autoplay, opts);
	if (res.volume != null) {
		if (opts && opts.vSnd != null)
			res.volume = opts.vSnd;
		else
			res.volume = vMusic;
	}
	document.body.appendChild(res);
	if (delay) {
		pauseMusic(res);
		var lMusicEmbed = oMusicEmbed;
		setTimeout(function() {
			if (oMusicEmbed == res) {
				stopMusic(lMusicEmbed);
				unpauseMusic(res);
			}
		}, delay);
		oMusicEmbed = res;
	}
	else if (autoplay) {
		stopMusic(oMusicEmbed);
		oMusicEmbed = res;
	}
	return res;
}
function postStartMusic(src) {
	var vSnd = bMusic ? vMusic : vSfx;
	if (oMusicEmbed)
		fadeOutMusic(oMusicEmbed,1,0.6,false,vSnd);
	return startMusic(src,true,200, { vSnd: vSnd });
}
function postResumeMusic(elt, ratio) {
	if (oMusicEmbed == elt)
		return;
	var cMusicEmbed = oMusicEmbed;
	var vSnd = bMusic ? vMusic : vSfx;
	fadeOutMusic(cMusicEmbed,1,ratio,true,vSnd);
	if (elt) {
		setTimeout(function() {
			if ((oMusicEmbed == cMusicEmbed) || !oMusicEmbed) {
				fadeInMusic(elt,0.2,ratio);
				unpauseMusic(elt);
			}
		}, 500);
	}
}
function shouldStopMegaStarMusic(oKart) {
	let check;

	if (bMusic && iSfx)
		check = shouldPlaySound(oKart);

	else if (!bMusic && iSfx)
		check = oKart == oPlayers[0];

	return check;
}
function stopStarMusic(oKart) {
	if (shouldStopMegaStarMusic(oKart))
		postResumeMusic(mapMusic, 0.9);
}
function stopMegaMusic(oKart) {
	if (shouldStopMegaStarMusic(oKart))
		postResumeMusic(mapMusic, 0.92);
}
function isOriginalMusic(src) {
	return (src.indexOf("mp3") != -1);
}
function isOriginalEmbed(elt) {
	return (elt.tagName.toLowerCase() == "audio");
}
var mapMusic, firstMapMusic, lastMapMusic, endingMusic, endGPMusic, challengeMusic, carEngine, carEngine2, carEngine3, carDrift, carSpark;
var willPlayEndMusic = false, isEndMusicPlayed = false;
var forceStartMusic = false;
var forcePrepareEnding = false;
updateVolumeSettings = function(volumeSettings) {
	var avSfx = vSfx, avMusic = vMusic;
	if (volumeSettings.sfx != null)
		vSfx = volumeSettings.sfx;
	if (volumeSettings.music != null)
		vMusic = volumeSettings.music;
	var gameMusics = document.getElementsByClassName("gamemusic");
	var oMusics = [];
	for (var i=0;i<gameMusics.length;i++)
		oMusics.push(gameMusics[i]);
	if (oMusicEmbed && !oMusics.includes(oMusicEmbed))
		oMusics.push(oMusicEmbed);
	var oMusicEmbeds = [oMusicEmbed].concat(listMapMusics()).concat([endingMusic]);
	for (var i=0;i<oMusics.length;i++) {
		var oMusic = oMusics[i];
		if (oMusicEmbeds.includes(oMusic))
			updateMusicVolume(oMusic, vMusic,avMusic);
		else
			updateMusicVolume(oMusic, vSfx,avSfx);
	}
}
function loadMapMusic() {
	startMapMusic(false);
	loadEndingMusic();
	mapMusic.blur();
	endingMusic.blur();
	if (!isMobile() && !isChatting()) {
		var oDebug = document.createElement("input");
		document.body.appendChild(oDebug);
		oDebug.focus();
		oDebug.blur();
		document.body.removeChild(oDebug);
	}
}
function startMapMusic(lastlap) {
	if (lastlap) {
		if (lastMapMusic && (mapMusic !== lastMapMusic))
			mapMusic = lastMapMusic;
		var fast = (mapMusic!==lastMapMusic) && !oMap.lastMapSpeed;
		updateMusic(mapMusic, fast);
	}
	else {
		foreachLMap(function(lMap,pMap, i) {
			if (pMap.music === undefined && pMap.yt === undefined) {
				var prevMap;
				if (lMap.music_ref !== undefined) {
					prevMap = lMaps.findLast(function(lMap2) {
						return lMap2.mapMusic && lMap2.music_ref === lMap.music_ref;
					});
				}
				if (prevMap)
					lMap.mapMusic = prevMap.mapMusic;
				return;
			}
			var opts = pMap.yt_opts || {};
			lMap.mapMusic = startMusic(pMap.music ? "musics/maps/map"+ pMap.music +".mp3":pMap.yt, false, 0, opts);
			lMap.mapMusic.permanent = 1;
			bufferMusicQueue(lMap.mapMusic);
			pMap.mapMusic = lMap.mapMusic;
			if (!i) {
				mapMusic = lMap.mapMusic;
				if (!i && opts.last) {
					lastMapMusic = startMusic(opts.last.url, false, 0, opts.last);
					lastMapMusic.permanent = 1;
				}
			}
		});
	}
}
function loadEndingMusic() {
	var endingSrc = getEndingSrc(strPlayer[0]);
	endingMusic = startMusic(endingSrc);
	endingMusic.permanent = 1;
	bufferMusicQueue(endingMusic);
}
function updateMapMusic(lMap,nMap) {
	if (!nMap.mapMusic) return;
	if (nMap.mapMusic === mapMusic) return;
	if (nMap.mapMusic === lMap.mapMusic) return;
	if (!document.body.contains(nMap.mapMusic)) return;
	var lastMapMusic = mapMusic;
	mapMusic = nMap.mapMusic;
	var nextMusicOpts;
	if ((nMap.yt_opts && nMap.yt_opts.continuous) || (lMap.yt_opts && lMap.yt_opts.continuous && nMap.yt === oMap.yt && nMap.yt_opts === oMap.yt_opts && nMap.music === oMap.music)) {
		var currentProgress = lastMapMusic.yt && lastMapMusic.yt.getCurrentTime ? lastMapMusic.yt.getCurrentTime() : lastMapMusic.currentTime;
		currentProgress = currentProgress || 0;
		if (lastMapMusic.opts && lastMapMusic.opts.start)
			currentProgress -= lastMapMusic.opts.start;
		var nextProgressStart = (mapMusic.opts && mapMusic.opts.start) || 0;
		var nextProgressEnd = (mapMusic.opts && mapMusic.opts.end);
		if (nextProgressEnd == null)
			nextProgressEnd = mapMusic.yt && mapMusic.yt.getDuration ? mapMusic.yt.getDuration() : mapMusic.duration;
		var nextProgress = nextProgressStart;
		currentProgress += 1;
		nextProgress += currentProgress;
		if (nextProgress > nextProgressEnd)
			nextProgress = nextProgressStart + currentProgress % (nextProgressEnd-nextProgressStart);
		nextMusicOpts = { start: nextProgress };
		if (mapMusic.yt && mapMusic.yt.seekTo)
			mapMusic.yt.seekTo(nextProgress,true);
		else if (mapMusic.currentTime != null)
			mapMusic.currentTime = nextProgress;
	}
	fadeOutMusic(lastMapMusic, 1, nextMusicOpts?0.9:0.8, null,vMusic);
	var isLastLap = (nMap.lap === oMap.tours-1);
	if (isLastLap && !nMap.cp && ((lMap.lap||0) < nMap.lap)) {
		if (nMap.yt) {
			oMap.lastMapSpeed = 1;
			if (nextMusicOpts && nextMusicOpts.start >= 1) {
				if (!mapMusic.opts)
					mapMusic.opts = {};
				mapMusic.opts.nextStart = nextMusicOpts.start-1;
			}
		}
		return;
	}
	setTimeout(function() {
		if (lastMapMusic !== mapMusic)
			pauseMusic(lastMapMusic);
		else
			mapMusic.fadingOut = false;
		var fast = isLastLap && !nMap.yt_opts;
		if (nextMusicOpts) {
			nextMusicOpts.callback = function(elt) {
				fadeInMusic(elt,0.35,0.9);
			};
		}
		updateMusic(mapMusic, fast, nextMusicOpts);
	}, 1000);
}
function loopWithoutGap() {
	if (playingCarEngine == this) {
		var buffer = 0.44;
		if (this.currentTime > this.duration - buffer) {
			this.currentTime = 0;
			if (this.parentNode)
				this.play();
		}
	}
}
function loopAfterIntro(embed, introTime, loopTime) {
	if (embed.looper) return;
	var buffer = 0.15;
	loopTime -= buffer;
	var loopStamp = introTime+loopTime;
	embed.looper = function() {
        if (this.currentTime >= loopStamp)
            this.currentTime -= loopTime;
	};
	embed.addEventListener('timeupdate', embed.looper, false);
}
function startEngineSound() {
	if (!iSfx) return;
	carEngine = loadMusic("musics/events/engine.mp3", true);
	carEngine2 = loadMusic("musics/events/engine2.mp3", false);
	carEngine3 = loadMusic("musics/events/engine3.mp3", false);
	carDrift = loadMusic("musics/events/drift.mp3", false);
	carSpark = loadMusic("musics/events/spark.mp3", false);
	playingCarEngine = carEngine;
	carEngine.addEventListener('timeupdate', loopWithoutGap, false);
	carEngine2.addEventListener('timeupdate', loopWithoutGap, false);
	carEngine.permanent = 1;
	carEngine2.permanent = 1;
	carEngine3.permanent = 1;
	carDrift.permanent = 1;
	carSpark.permanent = 1;
	document.body.appendChild(carEngine);
	document.body.appendChild(carEngine2);
	document.body.appendChild(carEngine3);
	document.body.appendChild(carDrift);
	document.body.appendChild(carSpark);
}
var playingCarEngine;
function updateEngineSound(elt) {
	if (iSfx && (elt != playingCarEngine)) {
		if (playingCarEngine)
			playingCarEngine.pause();
		playingCarEngine = elt;
		if (playingCarEngine)
			playingCarEngine.play();
	}
}
function startEndMusic() {
	if (bMusic) {
		if (endingMusic.yt) {
			stopMapMusics();
			setTimeout(stopMapMusics, 1000);
		}
		else {
			removeMenuMusic(true);
			removeMapMusics();
		}
	}
	if (iSfx)
		removeSoundEffects();
	if (bMusic) {
		willPlayEndMusic = true;
		setTimeout(function() {
			var oMusics = document.getElementsByClassName("gamemusic");
			var musicsToRemove = [];
			for (var i=0;i<oMusics.length;i++) {
				if (!oMusics[i].permanent)
					musicsToRemove.push(oMusics[i]);
			}
			for (var i=0;i<musicsToRemove.length;i++)
				document.body.removeChild(musicsToRemove[i]);
			if (willPlayEndMusic) {
				willPlayEndMusic = false;
				isEndMusicPlayed = true;
				unpauseMusic(endingMusic);
				if (endingMusic.yt) {
					onPlayerReady(endingMusic, function(player) {
						player.setVolume(100*vMusic);
					});
				}
			}
		}, 200);
	}
	if (iSfx && course != "BB" && !(knockoutState && knockoutState.goalPlayed)) {
		var goalSound = playSoundEffect("musics/events/goal.mp3");
		goalSound.className = "";
	}
}

function setMusic(iValue) {
	if (iValue)
		localStorage.setItem("bMusic", 1);
	else
		localStorage.setItem("bMusic", 0);
	if (formulaire && formulaire.dataset.disabled) {
		if (iValue)
			return showParamChangeDisclaimer();
		removeMapMusics();
		removeIfExists(endingMusic);
	}
	bMusic = !!iValue;
	if (gameMenu != -1)
		updateMenuMusic(gameMenu, true);
}
function setSfx(iValue) {
	if (iValue)
		localStorage.setItem("iSfx", 1);
	else
		localStorage.setItem("iSfx", 0);
	if (formulaire && formulaire.dataset.disabled) {
		if (iValue)
			return showParamChangeDisclaimer();
		removeSoundEffects();
		if (oMusicEmbed)
			unpauseMusic(mapMusic);
		removeGameMusics(listMapMusics().concat([endingMusic]));
	}
	iSfx = !!iValue;
}

function removeMenuMusic(forceRemove) {
	clearTimeout(oMusicHandler);
	if (oMusicEmbed && document.body.contains(oMusicEmbed)) {
		if (forceRemove)
			document.body.removeChild(oMusicEmbed);
		else
			fadeOutMusic(oMusicEmbed, 1, 0.8, null,vMusic);
		oMusicEmbed = undefined;
	}
	if (muteOnBlur) {
		window.removeEventListener("blur", muteOnBlur);
		muteOnBlur = undefined;
	}
	if (unmuteOnResume) {
		window.removeEventListener("focus", unmuteOnResume);
		unmuteOnResume = undefined;
	}
}
function removeMapMusics() {
	removeIfExists(mapMusic);
	foreachLMap(function(lMap) {
		removeIfExists(lMap.mapMusic);
	}, {
		subOverrides: false
	});
	removeIfExists(lastMapMusic);
	removeIfExists(firstMapMusic);
}
function stopMapMusics() {
	stopIfExists(mapMusic);
	foreachLMap(function(lMap) {
		stopIfExists(lMap.mapMusic);
	}, {
		subOverrides: false
	});
	stopIfExists(lastMapMusic);
	stopIfExists(firstMapMusic);
}
function stopIfExists(elt) {
	if (elt) {
		pauseMusic(elt);
		muteSound(elt);
	}
}
function listMapMusics() {
	var res = [mapMusic];
	foreachLMap(function(lMap) {
		res.push(lMap.mapMusic);
	}, {
		subOverrides: false
	});
	res.push(lastMapMusic);
	return res;
}
function removeGameMusics(whitelist) {
	if (bMusic || iSfx) {
		var oMusics = document.getElementsByClassName("gamemusic");
		for (var i=oMusics.length-1;i>=0;i--) {
			var oMusic = oMusics[i];
			if (!whitelist || whitelist.indexOf(oMusic) === -1)
				document.body.removeChild(oMusic);
		}
		oMusicEmbed = undefined;
	}
}
function removeSoundEffects() {
	playingCarEngine = undefined;
	removeIfExists(carEngine);
	carEngine = undefined;
	removeIfExists(carEngine2);
	carEngine2 = undefined;
	removeIfExists(carEngine3);
	carEngine3 = undefined;
	removeIfExists(carDrift);
	carDrift = undefined;
	removeIfExists(carSpark);
	carSpark = undefined;
}
function pauseSounds() {
	if (bMusic || iSfx) {
		if (!clLocalVars.forcePause) {
			var pauseMusic = playSoundEffect("musics/events/pause.mp3");
			pauseMusic.className = "";
		}
		var oMusics = document.getElementsByClassName("gamemusic");
		for (var i=0;i<oMusics.length;i++)
			muteSound(oMusics[i]);
	}
}
function unpauseSounds() {
	if (bMusic || iSfx) {
		var pauseMusic = playSoundEffect("musics/events/pause.mp3");
		pauseMusic.className = "";
		setTimeout(function() {
			if (!pause) {
				var oMusics = document.getElementsByClassName("gamemusic");
				for (var i=0;i<oMusics.length;i++)
					unmuteSound(oMusics[i]);
			}
		}, 300);
	}
}

function setMusicVolume(embed, volume) {
	if (isOriginalEmbed(embed))
		embed.volume = volume*vMusic;
	else {
		onPlayerReady(embed, function(player) {
			player.setVolume(Math.round(volume*vMusic*100));
		});
	}
}
function updateMusicVolume(embed, volume, lastVolume) {
	if (isOriginalEmbed(embed)) {
		if (embed.volume === lastVolume)
			embed.volume = volume;
	}
	else {
		onPlayerReady(embed, function(player) {
			if (Math.round(player.getVolume()) === Math.round(lastVolume*100))
				player.setVolume(Math.round(volume*100));
		});
	}
}
function fadeInMusic(embed, volume, ratio) {
	if (embed.fadingOut)
		return;
	embed.fadingIn = true;
	volume /= ratio;
	if (volume < 1) {
		setMusicVolume(embed,volume);
		setTimeout(function(){fadeInMusic(embed,volume,ratio)},100);
	}
	else {
		embed.fadingIn = false;
		setMusicVolume(embed,1);
	}
}
function fadeOutMusic(embed, volume, ratio, remove, vSnd) {
	if (embed.fadingIn)
		return;
	embed.fadingOut = true;
	volume *= ratio;
	if (volume > 0.2) {
		setMusicVolume(embed,volume*vSnd);
		setTimeout(function(){fadeOutMusic(embed,volume,ratio,remove,vSnd)},100);
	}
	else {
		embed.fadingOut = false;
		if (remove === false) {
			pauseMusic(embed);
			setMusicVolume(embed,vSnd);
		}
		else if (remove !== -1)
			stopMusic(embed);
	}
}

var oMusicHandler;
var muteOnBlur, unmuteOnResume;
var loungeVoteMusicOn = false;
var loungeVotePausedMusic = null;
function setLoungeVoteMusic(on) {
	if (on === loungeVoteMusicOn) return;
	loungeVoteMusicOn = on;
	if (on) {
		if (oMusicEmbed && !oMusicEmbed.paused) {
			clearTimeout(oMusicHandler);
			oMusicEmbed.pause();
			loungeVotePausedMusic = oMusicEmbed;
		}
	}
	else {
		if (loungeVotePausedMusic && (loungeVotePausedMusic === oMusicEmbed) && bMusic)
			loungeVotePausedMusic.play();
		loungeVotePausedMusic = null;
	}
}
function updateMenuMusic(menu, forceUpdate) {
	if ((menu != gameMenu) || forceUpdate) {
		gameMenu = menu;
		removeMenuMusic(!bMusic);
		if (bMusic) {
			playMusicSmoothly("musics/menu/"+ (gameMenu ? "selection-remix":"main-remix") +".mp3", forceUpdate?0:undefined);
			if (!gameMenu)
				loopAfterIntro(oMusicEmbed, 60.15,54.9);
			var cMusicEmbed = oMusicEmbed;
			muteOnBlur = function() {
				if (oMusicEmbed == cMusicEmbed) {
					clearTimeout(oMusicHandler);
					cMusicEmbed.pause();
				}
			};
			window.addEventListener("blur", muteOnBlur);
			unmuteOnResume = function() {
				if ((oMusicEmbed == cMusicEmbed) && !loungeVoteMusicOn)
					cMusicEmbed.play();
			};
			window.addEventListener("focus", unmuteOnResume);
		}
	}
}

function playMusicSmoothly(src,delay) {
	if (undefined === delay)
		delay = 1000;
	oMusicEmbed = document.createElement("audio");
	oMusicEmbed.volume = vMusic;
	oMusicEmbed.setAttribute("loop", true);
	oMusicEmbed.style.position = "absolute";
	oMusicEmbed.style.left = "-1000px";
	oMusicEmbed.style.top = "-1000px";
	var oMusicSource = document.createElement("source");
	oMusicSource.type = "audio/mpeg";
	oMusicSource.src = src;
	oMusicEmbed.appendChild(oMusicSource);
	clearTimeout(oMusicHandler);
	if (delay) {
		oMusicHandler = setTimeout(function() {
			oMusicEmbed.play();
		}, delay);
	}
	else
		oMusicEmbed.setAttribute("autoplay", true);
	document.body.appendChild(oMusicEmbed);
}


function youtube_parser(url) {
	var regExp = /.*(?:youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=)([^#\&\?]*).*/;
	var match = url.match(regExp);
	return (match&&match[1].length==11)? match[1] : false;
}


function handleAudio() {
	if (mapMusic && mapMusic.opts && mapMusic.yt && mapMusic.yt.getCurrentTime) {
		var currentTime = mapMusic.yt.getCurrentTime();
		var isEnd = mapMusic.opts.end ? (currentTime > mapMusic.opts.end) : ((mapMusic.yt.getPlayerState() === 0) && (currentTime > mapMusic.yt.getDuration()-1));
		if (isEnd) {
			var start = mapMusic.opts.start || 0;
			if (start < currentTime)
				mapMusic.yt.seekTo(start, true);
		}
	}
}
function distKart(obj) {
	var res = Infinity;
	for (var i=0;i<oPlayers.length;i++) {
		var oPlayer = oPlayers[i];
		if (kartIsPlayer(oPlayer) && !finishing) {
			var dist = Math.hypot(obj.x-oPlayer.x, obj.y-oPlayer.y);
			if (dist < res)
				res = dist;
		}
	}
	return res;
}
