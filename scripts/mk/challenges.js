function addChallengeHud(key, options) {
	if (clHud[key]) return;
	var oChallengeCpt = document.createElement("div");
	oChallengeCpt.innerHTML = "<span>"+ options.title +":</span> <span>"+ options.value +"</span>"+ ((options.out_of!=null) ? "/<span>"+options.out_of+"</span>" : "");
	var oChallengeNodes = oChallengeCpt.getElementsByTagName("span");
	oChallengeCpts.appendChild(oChallengeCpt);
	clHud[key] = {
		"$cpt": oChallengeCpt,
		"$label": oChallengeNodes[0],
		"$value": oChallengeNodes[1],
		"$outOf": oChallengeNodes[2]
	}
}
function updateChallengeHud(key, value) {
	if (clHud[key])
		clHud[key].$value.innerText = value;
}

function addCreationChallenges(type,cid) {
	var creationChallenges = challenges[type][cid];
	if (creationChallenges) {
		var challengesList = creationChallenges.list;
		for (var i=0;i<challengesList.length;i++) {
			var challenge = challengesList[i];
			if (challenge.succeeded && (challenge !== clSelected))
				continue;
			if (challenge.isOverride && (challenge !== clSelected))
				continue;
			var challengeData = challenge.data;
			if (knockoutState && !isKnockoutChallenge(challengeData))
				continue;
			var challengeVerifType = challengeRules[challengeData.goal.type].verify;
			challengesForCircuit[challengeVerifType].push(challenge);
			var chRules = listChallengeRules(challengeData);
			var isCcConstraint = false;
			for (var j=0;j<chRules.length;j++) {
				var chRule = chRules[j];
				if (chRule.type === "cc")
					isCcConstraint = true;
				initChallengeRule(challenge, chRule);
			}
			if (!isCcConstraint) {
				var chRule = {type: "cc", value: 150, mirror: null};
				challengeData.constraints.push(chRule);
				initChallengeRule(challenge, chRule);
			}
		}
	}
}
function reinitChallengeVars() {
	for (var verifType in challengesForCircuit) {
		var challengesForType = challengesForCircuit[verifType];
		for (var i=0;i<challengesForType.length;i++) {
			var challenge = challengesForType[i];
			var challengeData = challenge.data;
			var chRules = listChallengeRules(challengeData);
			for (var j=0;j<chRules.length;j++)
				initChallengeRule(challenge, chRules[j]);
		}
	}
	reinitLocalVars();
}
function reinitLocalVars() {
	clLocalVars = {
		drifted: false,
		railed: false,
		revDrifted: false,
		stunted: false,
		itemsGot: false,
		boomerangBreak: false,
		itemsUsed: false,
		falls: 0,
		jumps: 0,
		cannons: 0,
		miniTurbo: 0,
		superTurbo: 0,
		stunts: 0,
		lostBalloons: 0,
		inflatedBalloons: 0,
		cheated: false
	};
	if (ptsDistribution.value) {
		clLocalVars.cheated = true;
	}
	else if (itemDistribution.value && !itemDistribution.isSetup) {
		var modeItemDistributions = itemDistributions[getItemMode()];
		var isDefaultDistrib = false;
		for (var i=0;i<2;i++) {
			if (isSameDistrib(itemDistribution.value, modeItemDistributions[i].value)) {
				isDefaultDistrib = true;
				break;
			}
		}
		if (!isDefaultDistrib)
			clLocalVars.cheated = true;
	}
	clHud = {};
	for (var verifType in challengesForCircuit) {
		var challengesForType = challengesForCircuit[verifType];
		for (var i=0;i<challengesForType.length;i++) {
			var challenge = challengesForType[i];
			var challengeData = challenge.data;
			var chRules = listChallengeRules(challengeData);
			for (var j=0;j<chRules.length;j++) {
				var rule = chRules[j];
				var ruleVars = clRuleVars[challenge.id] ? clRuleVars[challenge.id][rule.type] : undefined;
				if (challengeRules[rule.type].initLocalVars)
					challengeRules[rule.type].initLocalVars(rule, ruleVars);
				if ((clSelected === challenge) && challengeRules[rule.type].initSelected)
					challengeRules[rule.type].initSelected(rule, ruleVars);
			}
		}
	}
}
function challengeCheck(verifType, events) {
	if (clLocalVars.cheated)
		return;
	if (strPlayer.length > 1)
		return;
	var challengesForType = challengesForCircuit[verifType];
	for (var i=0;i<challengesForType.length;i++) {
		var challenge = challengesForType[i];
		if (clLocalVars.isSetup && (challenge !== clSelected))
			continue;
		var chRules = listChallengeRules(challenge.data);
		var status = (clLocalVars.knockedOut && (verifType === "end_game")) ? false : challengeRulesSatisfied(challenge,chRules);
		if (status) {
			var challengeGoal = challenge.data.goal;
			var postSuccess = challengeRules[challengeGoal.type].post_success;
			if (postSuccess) {
				var ruleVars = clRuleVars[challenge.id] ? clRuleVars[challenge.id][challengeGoal.type] : undefined;
				if (!postSuccess(challengeGoal,ruleVars,challenge))
					return false;
			}
		}
		if (true === status) {
			challengeSucceeded(challenge);
			challengesForType.splice(i,1);
			i--;
		}
		else if ((false === status) || challengeRules[chRules[0].type].reset_on_fail) {
			delete clRuleVars[challenge.id];
			challengesForType.splice(i,1);
			i--;
		}
		else
			challengeHandleEvents(challenge, events);
	}
}
function challengeHandleEvents(challenge, events) {
	if (events) {
		var ruleVars = clRuleVars[challenge.id];
		if (ruleVars) {
			var chRules = listChallengeRules(challenge.data);
			for (var i=0;i<events.length;i++) {
				var event = events[i];
				for (var j=0;j<chRules.length;j++) {
					var rule = chRules[j];
					if (challengeRules[rule.type][event])
						challengeRules[rule.type][event](ruleVars[rule.type]);
				}
			}
		}
	}
}
var clSelectionFail = false;
function challengeHandleFail() {
	if (clSelectionFail) return;
	clSelectionFail = true;
	clHud = {};
	oChallengeCpts.innerHTML = "";
	if (timer > 1)
		showClFailedPopup();
}
function challengeSucceeded(challenge) {
	if (challenge.succeeded && (challenge !== clSelected)) return;
	var wasSucceeded = false;//challenge.succeeded;
	challenge.succeeded = true;
	if (clSelected == challenge) {
		clSelected = undefined;
		clHud = {};
		holdChallengeCountdown(challenge);
	}
	if ("pending_completion" === challenge.status)
		challenge.status = "pending_publication";
	delete clRuleVars[challenge.id];
	if (wasSucceeded || challenge.clkey) {
		setTimeout(function() {
			showChallengePopup(challenge, {});
		}, 1);
		return;
	}
	var challengePayload = "id="+challenge.id;
	if ("active" !== challenge.status)
		challengePayload += challengesCollabParam();
	xhr("trackStats.php", "stats="+encodeURIComponent(getRecordStats(challengePayload)), function(res) {
		if (res != 1)
			return false;
		xhr("challengeSucceeded.php", challengePayload, function(res) {
			if (!res)
				return false;
			var data;
			try {
				data = JSON.parse(res);
			} catch (e) {
				return false;
			}
			showChallengePopup(challenge,data);
			if (data.rewards) {
				for (var i=0;i<data.rewards.length;i++) {
					var rewardId = data.rewards[i].id;
					for (var j=0;j<clRewards.length;j++) {
						if (clRewards[j].id == rewardId) {
							clRewards[j].unlocked = 1;
							break;
						}
					}
				}
			}
			return true;
		});
		return true;
	});
}
function showChallengePartialSuccess(challenge, res) {
	var lastPopup = document.getElementById("challenge-popup-"+challenge.id);
	if (lastPopup) return;
	var oDiv = document.createElement("div");
	oDiv.id = "challenge-popup-"+challenge.id;
	oDiv.className = "challenge-popup challenge-popup-partial";
	oDiv.style.width = (iScreenScale*56) +"px";
	oDiv.style.left = (iScreenScale*12) +"px";
	oDiv.style.top = Math.round(iScreenScale*4.5) +"px";
	oDiv.style.padding = Math.round(iScreenScale*1.5) +"px";
	oDiv.style.paddingBottom = (iScreenScale*5) +"px";
	oDiv.style.border = "inset "+ Math.round(iScreenScale*0.5) +"px #07B";
	oDiv.style.fontSize = (iScreenScale*2) +"px";
	oDiv.style.opacity = 0;
	var challengeTitle = language ? 'Challenge being completed':'Défi en cours de réussite';
	var challengeCongrats = challenge.description.main;
	var challengeAward = language ? 'Cups completed: '+ res.nb +'/'+ res.total:'Coupes réussies: '+ res.nb +'/'+ res.total;
	var challengeClose = language ? 'Close':'Fermer';
	oDiv.innerHTML =
		'<div style="font-size: '+ Math.round(iScreenScale*2) +'px">'+
			'<img src="images/cups/cup2.png" alt="star" class="pixelated" style="width:'+ Math.round(iScreenScale*2.5) +'px" /> '+
			'<h1 class="challenge-popup-title" style="margin:'+ Math.round(iScreenScale/2) +'px 0; font-size: '+ Math.round(iScreenScale*3.25) +'px">'+ challengeTitle +'</h1>'+
		'</div>'+
		'<div class="challenge-popup-header" style="font-size: '+ Math.round(iScreenScale*2.25) +'px">'+challengeCongrats+'</div>'+
		'<div class="challenge-popup-award" style="margin:'+iScreenScale+'px 0">'+challengeAward+'</div>' +
		'<div class="challenge-popup-close" style="font-size:'+(iScreenScale*2)+'px;bottom:'+iScreenScale+'px;right:'+Math.round(iScreenScale*1.25)+'px">'+
			'<a href="javascript:closeChallengePopup('+challenge.id+');">'+ challengeClose +'</a>'+
		'</div>';
	var oOtherPopup = document.getElementsByClassName("challenge-popup");
	if (oOtherPopup.length)
		$mkScreen.insertBefore(oDiv, oOtherPopup[0]);
	else
		$mkScreen.appendChild(oDiv);
	var opacity = 0;
	function fadeInPopup() {
		if (opacity < 1) {
			oDiv.style.opacity = opacity;
			opacity += 0.2;
			setTimeout(fadeInPopup,40);
		}
		else
			oDiv.style.opacity = 1;
	}
	fadeInPopup();
	focusOnChallengeClose();
}
function showChallengePopup(challenge, res) {
	var lastPopup = document.getElementById("challenge-popup-"+challenge.id);
	if (lastPopup) return;
	var gain = res.pts;
	var oDiv = document.createElement("div");
	oDiv.id = "challenge-popup-"+challenge.id;
	oDiv.className = "challenge-popup";
	oDiv.style.width = (iScreenScale*56) +"px";
	oDiv.style.left = (iScreenScale*12) +"px";
	oDiv.style.top = Math.round(iScreenScale*4.5) +"px";
	oDiv.style.padding = Math.round(iScreenScale*1.5) +"px";
	oDiv.style.paddingBottom = (iScreenScale*5) +"px";
	oDiv.style.border = "inset "+ Math.round(iScreenScale*0.5) +"px #7B0";
	oDiv.style.fontSize = (iScreenScale*2) +"px";
	oDiv.style.opacity = 0;
	var challengeTitle = language ? 'Challenge completed!':'Défi réussi !';
	var challengeCongrats = challenge.description.main;
	var challengeAward = (language ? 'You receive a reward of <strong>'+gain+' pt'+(gain>=2?'s':'')+'</strong>.':'Vous recevez <strong>'+gain+' pt'+(gain>=2?'s':'')+'</strong> en récompense.') + '<br />';
	var challengeAward1 = '';
	if (res.pts_advent) {
		var ptsExtra = res.pts_advent;
		var ptsStr = ptsExtra+"";
		if (res.pts_advent_extra) {
			ptsStr += "+"+res.pts_advent_extra;
			ptsExtra += res.pts_advent_extra;
		}
		challengeAward1 = '<div class="challenge-popup-award-advent">🎁 '+ (language ? 'Advent calendar: you receive a bonus reward of <strong>'+ptsStr+' pt'+(ptsExtra>=2?'s':'')+'</strong>!!':'Calendrier de l\'avent : vous recevez un bonus de <strong>'+ptsStr+' pt'+(ptsExtra>=2?'s':'')+'</strong> !!') +'</div>';
		if (!gain) {
			gain = true;
			challengeAward = '';
		}
	}
	var challengeAward2 = language ? 'Your challenge points go from <strong>'+res.pts_before+'</strong> to <strong>'+res.pts_after+'</strong>!':'Vos points défis passent de <strong>'+res.pts_before+'</strong> à <strong>'+res.pts_after+'</strong> !';
	var challengeClose = language ? 'Close':'Fermer';
	oDiv.innerHTML =
		'<div style="font-size: '+ Math.round(iScreenScale*2) +'px">'+
			'<img src="images/cups/cup1.png" alt="star" class="pixelated" style="width:'+ Math.round(iScreenScale*2.5) +'px" /> '+
			'<h1 class="challenge-popup-title" style="margin:'+ Math.round(iScreenScale/2) +'px 0; font-size: '+ Math.round(iScreenScale*3.25) +'px">'+ challengeTitle +'</h1>'+
		'</div>'+
		'<div class="challenge-popup-header" style="font-size: '+ Math.round(iScreenScale*2.25) +'px">'+challengeCongrats+'</div>'+
		(gain ? '<div class="challenge-popup-award" style="margin:'+iScreenScale+'px 0">'+challengeAward+challengeAward1+challengeAward2+'</div>':'') +
		((res.rating>=0) ? '<div class="challenge-rating" style="margin-left:'+Math.round(iScreenScale*3.5)+'px;font-size:'+Math.round(iScreenScale*2.5)+'px">'+ toLanguage('Rate this challenge:', 'Notez ce défi :') +'<div class="challenge-rating-stars"></div><div class="challenge-rated">'+toLanguage("Thanks","Merci")+'</div></div>':'')+
		(res.publish ? '<div class="challenge-publish" style="margin:'+iScreenScale+'px 0">'+ toLanguage("You can now", "Vous pouvez maintenant") +' <a href="javascript:publishChallenge('+challenge.id+')">'+toLanguage("publish challenge","publier le défi")+'</a>.</div>':'')+
		'<div class="challenge-popup-close" style="font-size:'+(iScreenScale*2)+'px;bottom:'+iScreenScale+'px;right:'+Math.round(iScreenScale*1.25)+'px">'+
			'<a href="javascript:closeChallengePopup('+challenge.id+');">'+ challengeClose +'</a>'+
		'</div>';
	if (res.rating >= 0) {
		var $challengeRatingStars = oDiv.getElementsByClassName("challenge-rating-stars");
		$challengeRatingStars = $challengeRatingStars[0];
		$challengeRatingStars.style.position = "relative";
		$challengeRatingStars.style.marginLeft = Math.round(iScreenScale*0.4) +"px";
		$challengeRatingStars.style.marginRight = Math.round(iScreenScale*0.4) +"px";
		$challengeRatingStars.style.top = Math.round(iScreenScale*0.4) +"px";
		var $challengeRated = oDiv.getElementsByClassName("challenge-rated");
		$challengeRated = $challengeRated[0];
		var $allStars = [];
		var challengeStarOver = function() {
			var i = +this.rating;
			for (var j=0;j<i;j++)
				$allStars[j].src = "images/star1.png";
			for (var j=i;j<5;j++)
				$allStars[j].src = "images/star0.png";
		};
		var challengeStarOut = function() {
			for (var j=0;j<res.rating;j++)
				$allStars[j].src = "images/star1.png";
			for (var j=res.rating;j<5;j++)
				$allStars[j].src = "images/star0.png";
		};
		var challengeStarClick = function() {
			var i = +this.rating;
			res.rating = (res.rating==i) ? 0:i;
			challengeStarOut();
			$challengeRated.style.visibility = "hidden";
			xhr("challengeRate.php", "challenge="+challenge.id+"&rating="+res.rating, function(reponse) {
				if (reponse == 1) {
					$challengeRated.style.visibility = "visible";
					return true;
				}
				return false;
			});
		};
		for (var i=0;i<5;i++) {
			var $challengeRatingStar = document.createElement("img");
			$challengeRatingStar.alt = "S";
			$challengeRatingStar.src = "images/star0.png";
			$challengeRatingStar.style.width = (iScreenScale*3) +"px";
			$challengeRatingStar.style.marginLeft = Math.round(iScreenScale*0.4) +"px";
			$challengeRatingStar.style.marginRight = Math.round(iScreenScale*0.4) +"px";
			$challengeRatingStar.rating = i+1;
			$challengeRatingStar.onmouseover = challengeStarOver;
			$challengeRatingStar.onmouseout = challengeStarOut;
			$challengeRatingStar.onclick = challengeStarClick;
			$allStars[i] = $challengeRatingStar;
			$challengeRatingStars.appendChild($challengeRatingStar);
		}
		challengeStarOut();
	}
	var oOtherPopup = document.getElementsByClassName("challenge-popup");
	if (oOtherPopup.length)
		$mkScreen.insertBefore(oDiv, oOtherPopup[0]);
	else
		$mkScreen.appendChild(oDiv);
	var opacity = 0;
	function fadeInPopup() {
		if (opacity < 1) {
			oDiv.style.opacity = opacity;
			opacity += 0.2;
			setTimeout(fadeInPopup,40);
		}
		else
			oDiv.style.opacity = 1;
	}
	fadeInPopup();
	if (!pause && document.onkeydown) {
		clLocalVars.forcePause = true;
		doPressKey("pause");
		delete clLocalVars.forcePause;
	}
	if (bMusic || iSfx) {
		if (!challengeMusic) {
			challengeMusic = playSoundEffect("musics/events/challenge.mp3");
			challengeMusic.className = "";
			if (endGPMusic) {
				pauseMusic(endGPMusic);
				challengeMusic.onended = function() {
					unpauseMusic(endGPMusic);
					challengeMusic = null;
				};
			}
			else if (willPlayEndMusic) {
				willPlayEndMusic = false;
				challengeMusic.onended = function() {
					unpauseMusic(endingMusic);
					isEndMusicPlayed = true;
					challengeMusic = null;
				};
			}
			else if (isEndMusicPlayed) {
				pauseMusic(endingMusic);
				challengeMusic.onended = function() {
					unpauseMusic(endingMusic);
					isEndMusicPlayed = true;
					challengeMusic = null;
				};
			}
			else {
				challengeMusic.onended = function() {
					challengeMusic = null;
				};
			}
		}
	}
	if (res.unlocked) {
		for (var i=0;i<res.unlocked.length;i++)
			showChallengeRewardPopup(res.unlocked[i]);
	}
	focusOnChallengeClose();
}
function showChallengeRewardPopup(reward) {
	var lastPopup = document.getElementById("challenge-popup-reward-"+reward.id);
	if (lastPopup) return;
	var oDiv = document.createElement("div");
	oDiv.id = "challenge-popup-reward-"+reward.id;
	oDiv.className = "challenge-popup";
	oDiv.style.width = (iScreenScale*56) +"px";
	oDiv.style.left = (iScreenScale*12) +"px";
	oDiv.style.top = Math.round(iScreenScale*4.5) +"px";
	oDiv.style.padding = Math.round(iScreenScale*1.5) +"px";
	oDiv.style.paddingBottom = (iScreenScale*5) +"px";
	oDiv.style.border = "inset "+ Math.round(iScreenScale*0.5) +"px #7B0";
	oDiv.style.fontSize = (iScreenScale*2) +"px";
	oDiv.style.opacity = 0;
	var challengeTitle = language ? 'New character unlocked!':'Nouveau perso débloqué !';
	var challengeCongrats = language ? 'You can now play with <strong>'+ reward.name +'</strong>!':'Vous pouvez désormais jouer avec <strong>'+ reward.name +'</strong> !';
	var challengeImg = document.createElement("img");
	challengeImg.src = getSpriteSrc(reward.sprites);
	challengeImg.alt = reward.name;
	challengeImg.className = "pixelated";
	challengeImg.style.visibility = "hidden";
	var challengeClose = language ? 'Close':'Fermer';
	oDiv.innerHTML =
		'<div style="font-size: '+ Math.round(iScreenScale*2) +'px">'+
			'<img src="images/cups/cup1.png" alt="star" class="pixelated" style="width:'+ Math.round(iScreenScale*2.5) +'px" /> '+
			'<h1 class="challenge-popup-title" style="margin:'+ Math.round(iScreenScale/2) +'px 0; font-size: '+ Math.round(iScreenScale*3.25) +'px">'+ challengeTitle +'</h1>'+
		'</div>'+
		'<div class="challenge-popup-header" style="font-size: '+ Math.round(iScreenScale*2.25) +'px">'+challengeCongrats+'</div>'+
		'<div class="challenge-popup-reward-ch"></div>' +
		'<div class="challenge-popup-close" style="font-size:'+(iScreenScale*2)+'px;bottom:'+iScreenScale+'px;right:'+Math.round(iScreenScale*1.25)+'px">'+
			'<a href="javascript:closeChallengePopup(&quot;reward-'+reward.id+'&quot;);">'+ challengeClose +'</a>'+
		'</div>';
	oDiv.getElementsByClassName("challenge-popup-reward-ch")[0].appendChild(challengeImg);
	challengeImg.onload = function() {
		var oContainer = this.parentNode;
		var scaleRatio = iScreenScale/8;
		var oWidth = Math.round(scaleRatio*this.naturalWidth/24), oHeight = Math.round(scaleRatio*this.naturalHeight);
		oContainer.style.width = oWidth +"px";
		oContainer.style.height = oHeight +"px";
		this.style.width = (oWidth*24) +"px";
		this.style.height = oHeight +"px";
		this.style.visibility = "";
	}
	var oOtherPopup = document.getElementsByClassName("challenge-popup");
	if (oOtherPopup.length)
		$mkScreen.insertBefore(oDiv, oOtherPopup[0]);
	else
		$mkScreen.appendChild(oDiv);
	var opacity = 0;
	function fadeInPopup() {
		if (opacity < 1) {
			oDiv.style.opacity = opacity;
			opacity += 0.2;
			setTimeout(fadeInPopup,40);
		}
		else
			oDiv.style.opacity = 1;
	}
	fadeInPopup();
}
function focusOnChallengeClose() {
	var $closeBtns = document.querySelectorAll(".challenge-popup .challenge-popup-close a");
	if ($closeBtns.length)
		$closeBtns[$closeBtns.length-1].focus();
	else {
		var resumeButton = document.getElementById("reprendre");
		if (resumeButton)
			resumeButton.focus();
		else {
			var oCtn = document.getElementById("octn");
			if (oCtn) oCtn.focus();
		}
	}
}
window.closeChallengePopup = function(id) {
	var challengePopup = document.getElementById("challenge-popup-"+id);
	if (challengePopup) {
		releaseChallengeCountdown(id);
		if (clHud && (Object.keys(clHud).length === 0) && oChallengeCpts.firstChild)
			oChallengeCpts.innerHTML = "";
		var opacity = 1;
		function fadeOutPopup() {
			if (opacity > 0) {
				challengePopup.style.opacity = opacity;
				opacity -= 0.2;
				setTimeout(fadeOutPopup,40);
			}
			else {
				$mkScreen.removeChild(challengePopup);
				focusOnChallengeClose();
			}
		}
		fadeOutPopup();
	}
}
window.publishChallenge = function(id) {
	for (var type in challenges) {
		for (var cid in challenges[type]) {
			var creationChallenges = challenges[type][cid];
			var challengesList = creationChallenges.list;
			for (var i=0;i<challengesList.length;i++) {
				if (challengesList[i].id == id) {
					if (creationChallenges.main)
						openChallengeEditor();
					else
						document.location.href = "challenges.php?cl="+creationChallenges.id+challengesCollabParam();
				}
			}
		}
	}
}
function showClSelectedPopup() {
	var $popup = document.createElement("div");
	$popup.style.fontSize = (2*iScreenScale) +"px";
	$popup.className = "clselected-popup";
	$popup.style.left = (27*iScreenScale) +"px";
	$popup.style.top = (iHeight*iScreenScale) +"px";
	$popup.innerHTML =
		'<div class="clselected-close">'+
			'<a href="#null">&times;</a>'+
		'</div>'+
		'<div class="clselected-ctn">'+
			'<div>\u2714</div>'+
			'<div><strong>'+ toLanguage('Challenge selected:','Défi sélectionné :') +'</strong> '+ (clSelected.name || clSelected.description.main) +'</div>'+
		'</div>';
	$popup.querySelector(".clselected-close a").onclick = function() {
		document.body.removeChild($popup);
		return false;
	}
	document.body.appendChild($popup);
	var opacity = 1;
	function fadeOutPopup() {
		if (opacity > 0) {
			$popup.style.opacity = opacity;
			opacity -= 0.04;
			setTimeout(fadeOutPopup,40);
		}
		else
			document.body.removeChild($popup);
	}
	setTimeout(fadeOutPopup, 1500);
}
function showClFailedPopup() {
	var $popup = document.createElement("div");
	$popup.style.position = "absolute";
	$popup.style.color = "#C00";
	$popup.style.right = Math.round(iScreenScale/2) +"px";
	$popup.style.top = Math.round(iScreenScale * ($speedometers.length ? 4.8 : 2.5)) +"px";
	$popup.style.fontSize = Math.round(iScreenScale*1.8) +"px";
	$popup.style.display = "flex";
	$popup.style.alignItems = "center";
	$popup.style.fontFamily = "Courier New";
	$popup.style.zIndex = 1000000;
	$popup.style.textShadow = "1px 1px 0 black, -1px 1px 0 black, 1px -1px 0 black, -1px -1px 0 black";
	$popup.innerHTML = '<strong style="color:#800;font-size:1.8em">&times;</strong>&nbsp;' + (language ? 'Challenge failed...':'Défi échoué...');
	var hudScreen = oChallengeCpts.parentNode;
	hudScreen.appendChild($popup);
	if (iSfx && !finishing && !oPlayers[0].cpu)
		playSoundEffect("musics/events/clfail.mp3");
}

function getSessionStorage(key) {
	return sessionStorage.getItem(key);
}
function setSessionStorage(key, value) {
	sessionStorage.setItem(key, value);
	addUpdatingKey(key);
	xhr("sessionStorage.php", "key="+encodeURIComponent(key)+"&value="+encodeURIComponent(value), function(res) {
		if (res == 1) {
			deleteUpdatingKey(key, value);
			return true;
		}
		return false;
	});
}
function deleteSessionStorage(key) {
	sessionStorage.removeItem(key);
	addUpdatingKey(key);
	xhr("sessionStorage.php", "key="+encodeURIComponent(key)+"&delete", function(res) {
		if (res == 1) {
			deleteUpdatingKey(key, null);
			return true;
		}
		return false;
	});
}
function initSessionStorage() {
	var updatingKeys = sessionStorage.getItem("updatingKeys");
	if (updatingKeys) {
		updatingKeys = JSON.parse(updatingKeys);
		for (let updatingKey in updatingKeys) {
			let value = sessionStorage.getItem(updatingKey);
			let params;
			if (value != null)
				params = "key="+encodeURIComponent(updatingKey)+"&value="+encodeURIComponent(value);
			else
				params = "key="+encodeURIComponent(updatingKey)+"&delete";
			xhr("sessionStorage.php", params, function(res) {
				if (res == 1) {
					deleteUpdatingKey(updatingKey, value);
					return true;
				}
				return false;
			});
		}
	}
	else {
		xhr("sessionStorage.php", "", function(res) {
			var resJson;
			try {
				resJson = JSON.parse(res);
			}
			catch (e) {
				return false;
			}
			if (!resJson)
				return false;
			var updatingKeys = sessionStorage.getItem("updatingKeys");
			if (!updatingKeys) {
				sessionStorage.setItem("updatingKeys", "{}");
				updatingKeys = {};
			}
			for (var key in resJson) {
				if (!updatingKeys[key])
					sessionStorage.setItem(key, resJson[key]);
			}
			return true;
		});
	}
}
function addUpdatingKey(key) {
	var updatingKeys = JSON.parse(sessionStorage.getItem("updatingKeys")) || {};
	updatingKeys[key] = 1;
	sessionStorage.setItem("updatingKeys", JSON.stringify(updatingKeys));
}
function deleteUpdatingKey(key, value) {
	var updatingKeys = JSON.parse(sessionStorage.getItem("updatingKeys")) || {};
	if (sessionStorage.getItem(key) === value)
		delete updatingKeys[key];
	else
		updatingKeys[key] = 1;
	sessionStorage.setItem("updatingKeys", JSON.stringify(updatingKeys));
}

var oChallengeCpts;
var clLocalVars, clHud, clSelected;
function incChallengeHits(kart) {
	clLocalVars.nbHits++;
	updateChallengeHud("hits", clLocalVars.nbHits);
	if ((course == "BB") && (kart.ballons.length == 1)) {
		if (clLocalVars.killed && clLocalVars.killed.indexOf(kart) == -1) {
			clLocalVars.killed.push(kart);
			clLocalVars.nbKills++;
			updateChallengeHud("kills", clLocalVars.nbKills);
		}
	}
	challengeCheck("each_hit");
}
function handleChallengeEvents() {
	var oPlayer = oPlayers[0];
	var isJumping = oPlayer.z > 0;
	if (clLocalVars.zonesHit) {
		var posX = oPlayer.x;
		var posY = oPlayer.y;
		for (var i=0;i<clLocalVars.zonesHit.length;i++) {
			var zoneHit = clLocalVars.zonesHit[i];
			if (isJumping && zoneHit.floor)
				continue;
			var zones = zoneHit.zones;
			if (pointInZone(posX,posY, zones))
				zoneHit.ruleVars.hit = true;
		}
	}
	if (clSelected && !clSelectionFail) {
		if (false === challengeRulesSatisfied(clSelected, clSelected.data.constraints))
			challengeHandleFail();
	}
	challengeCheck("each_frame");
}
function setChallengeCountdown(seconds, reachedIsSuccess) {
	var countdown = clLocalVars.countdown;
	if (countdown && (countdown.seconds <= seconds))
		return;
	clLocalVars.countdown = {seconds: seconds, reachedIsSuccess: reachedIsSuccess};
}
function holdChallengeCountdown(challenge) {
	if (clLocalVars.countdown)
		clLocalVars.countdown.held = {timeMS: getActualGameTimeMS(), challengeId: challenge.id};
}
function releaseChallengeCountdown(challengeId) {
	var countdown = clLocalVars.countdown;
	if (countdown && countdown.held && (countdown.held.challengeId == challengeId)) {
		delete countdown.held;
		showRaceTimer(getActualGameTimeMS());
	}
}
function getChallengeCountdown(timeMS) {
	var countdown = clLocalVars.countdown;
	if (!countdown || (course == "CM") || (strPlayer.length > 1))
		return null;
	if (countdown.held)
		timeMS = Math.min(timeMS, countdown.held.timeMS);
	var limitMS = Math.round(countdown.seconds*1000);
	var res = {timeLeftMS: Math.max(limitMS-timeMS, 0)};
	if (countdown.reachedIsSuccess) {
		if ((timeMS >= limitMS) && !clSelectionFail)
			res.state = "reached";
	}
	else if (timeMS > limitMS)
		res.state = "expired";
	if (!clSelected && !countdown.held && (res.state !== "reached"))
		return null;
	return res;
}
function hasChallenges() {
	for (var type in challenges) {
		for (var cid in challenges[type])
			return true;
	}
}
function isChallengeTtCompatible() {
	if (!clSelected) return true;
	var challengeGoal = challengeRules[clSelected.data.goal.type];
	return challengeGoal.is_tt_compatible;
}
function challengesCollabParam() {
	if (typeof challengesCollabKey !== "undefined" && challengesCollabKey)
		return "&collab="+encodeURIComponent(challengesCollabKey);
	return "";
}
function openChallengeEditor() {
	if (clId && !edittingCircuit)
		document.location.href = "challenges.php?cl="+clId+challengesCollabParam();
	else
		document.location.href = document.location.href.replace(/\/(\w+)\.php\?(.+)$/g, '/challenges.php?page=$1&$2');
}
