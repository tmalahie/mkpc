function isChatting() {
	if (!isOnline) return false;
	var oChatMsg = document.querySelector('form.online-chat-answer input[name="rMessage"]');
	if (!oChatMsg) return false;
	return (document.activeElement == oChatMsg);
}

function setChat() {
	if (chatting) return;
	chatting = true;
	var oChats = document.getElementsByClassName("online-chat");
	while (oChats.length)
		document.body.removeChild(oChats[0]);

	var oChat = document.createElement("div");
	oChat.className = "online-chat";

	var oConnectes = document.createElement("p");
	oConnectes.className = "online-chat-connecteds";
	var oPlayersListCtn = document.createElement("div");
	oPlayersListCtn.className = "online-chat-playerlistctn";
	var iConnectes = document.createElement("span");
	iConnectes.innerHTML = toLanguage("Currently online: ", "Actuellement en ligne : ");
	oPlayersListCtn.appendChild(iConnectes);
	var jConnectes = document.createElement("span");
	jConnectes.style.color = "white";
	oPlayersListCtn.appendChild(jConnectes);
	oConnectes.appendChild(oPlayersListCtn);
	var oChatActions = document.createElement("div");
	oChatActions.className = "online-chat-actions";

	var vConnectes = document.createElement("button");
	vConnectes.className = "disablable";
	vConnectes.title = language ? "Join voice chat" : "Rejoindre salon vocal";
	var viConnectes = document.createElement("img");
	viConnectes.alt = "Voc";
	viConnectes.src = "images/ic_voc.png";
	vConnectes.appendChild(viConnectes);
	vConnectes.onclick = function() {
		function resetBtn() {
			vtConnectes.nodeValue = language ? "Voice chat" : "Chat vocal";
			vConnectes.disabled = false;
		}
		rtcService.joinVocChat({
			success: function() {
				vConnectes.style.display = "none";
				vChatActions.style.display = "inline-block";
				vcLoading.style.display = "";
				var lastUpdate = ++vcLoading.dataset.lastUpdate;
				setTimeout(function() {
					if (vcLoading.dataset.lastUpdate == lastUpdate)
						vcLoading.style.display = "none";
				}, 1000);
				resetBtn();
			},
			error: function(e) {
				alert((language ? "Unable to join voice chat:" : "Impossible de rejoindre le chat vocal : ") + e);
				resetBtn();
			},
			muted: !!vcaMute.dataset.muted
		});
		vConnectes.disabled = true;
		vtConnectes.nodeValue = language ? "Joining..." : "Chargement...";
	}
	vConnectes.onmouseover = function() {
		viConnectes.src = "images/ic_voc_h.png";
	};
	vConnectes.onmouseout = function() {
		viConnectes.src = "images/ic_voc.png";
	};
	var vtConnectes = document.createTextNode(language ? "Voice chat" : "Chat vocal");
	vConnectes.appendChild(vtConnectes);
	vConnectes.style.marginRight = "10px";
	oChatActions.appendChild(vConnectes);

	var vChatActions = document.createElement("div");
	vChatActions.className = "vocal-chat-actions";
	vChatActions.style.display = "none";

	var vcaMute = document.createElement("button");
	vcaMute.title = language ? "Mute" : "Muet";
	var vcaiMute = document.createElement("img");
	vcaiMute.src = "images/ic_mic.png";
	vcaMute.appendChild(vcaiMute);
	vcaMute.onmouseover = function() {
		if (vcaMute.dataset.muted)
			vcaiMute.src = "images/ic_muted_h.png";
		else
			vcaiMute.src = "images/ic_mic_h.png";
	};
	vcaMute.onmouseout = function() {
		if (vcaMute.dataset.muted)
			vcaiMute.src = "images/ic_muted.png";
		else
			vcaiMute.src = "images/ic_mic.png";
	};
	vcaMute.onclick = function() {
		function onToggleMute() {
			vcaMute.disabled = false;
		}
		vcaMute.disabled = true;
		if (vcaMute.dataset.muted) {
			vcaMute.dataset.muted = "";
			rtcService.toggleMute(false, onToggleMute);
			vcaiMute.src = "images/ic_mic.png";
		}
		else {
			vcaMute.dataset.muted = 1;
			rtcService.toggleMute(true, onToggleMute);
			vcaiMute.src = "images/ic_muted.png";
		}
	};
	vChatActions.appendChild(vcaMute);

	var vcaHangup = document.createElement("button");
	vcaHangup.title = language ? "Hang up" : "Raccrocher";
	var vcaiHangup = document.createElement("img");
	vcaiHangup.src = "images/ic_hangup.png";
	vcaHangup.appendChild(vcaiHangup);
	vcaHangup.onmouseover = function() {
		vcaiHangup.src = "images/ic_hangup_h.png";
	};
	vcaHangup.onmouseout = function() {
		vcaiHangup.src = "images/ic_hangup.png";
	};
	vcaHangup.onclick = function() {
		cPlayerPeers = {};
		rtcService.quitVocChat({
			callback: function() {
				vConnectes.style.display = "";
			}
		});
		vChatActions.style.display = "none";
	};
	vChatActions.appendChild(vcaHangup);

	var vcLoading = document.createElement("span");
	vcLoading.className = "vocal-chat-loading";
	vcLoading.style.display = "none";
	if (!vcLoading.dataset) vcLoading.dataset = {};
	vcLoading.dataset.lastUpdate = 0;
	var vciLoading = document.createElement("img");
	vciLoading.src = "images/ic_loading.png";
	vcLoading.appendChild(vciLoading);
	vChatActions.appendChild(vcLoading);

	oChatActions.appendChild(vChatActions);

	var bConnectes = document.createElement("button");
	bConnectes.title = language ? "Ignore player..." : "Ignorer un joueur...";
	bConnectes.onmouseover = function() {
		biConnectes.src = "images/ic_block_h.png";
	};
	bConnectes.onmouseout = function() {
		biConnectes.src = "images/ic_block.png";
	};
	oChatActions.appendChild(bConnectes);
	var oBlockDialog;
	function removeBlockDialog() {
		if (oBlockDialog) {
			oChat.removeChild(oBlockDialog);
			oBlockDialog = null;
			return true;
		}
		return false;
	}
	function showMemberList(title, blockedFn,onSelect) {
		if (removeBlockDialog()) return;
		oBlockDialog = document.createElement("div");
		oBlockDialog.className = "online-chat-blockdialog";
		oBlockDialog.style.position = "absolute";
		oBlockDialog.style.left = "85px";
		oBlockDialog.style.top = "8%";
		oBlockDialog.style.width = "200px";
		oBlockDialog.style.border = "double 4px silver";
		oBlockDialog.style.backgroundColor = "#222";

		var oBlockTitle = document.createElement("h1");
		oBlockTitle.innerHTML = title;
		oBlockDialog.appendChild(oBlockTitle);

		var oBlockClose = document.createElement("input");
		oBlockClose.type = "button";
		oBlockClose.onclick = function() {
			removeBlockDialog();
		};
		oBlockClose.value = "\xD7";
		oBlockDialog.appendChild(oBlockClose);

		var oBlockMembers = document.createElement("div");
		oBlockMembers.className = "online-chat-blockdialog-members";
		xhr("listCoursePlayers.php", (onlineSpectatorId ? "spectator="+onlineSpectatorId : ""), function(reponse) {
			if (reponse) {
				try {
					var rCode = eval(reponse);
				}
				catch(e) {
					return false;
				}
				for (var i=0;i<rCode.length;i++) {
					var memberId = rCode[i][0];
					var memberPseudo = rCode[i][1];
					var memberBlocked = blockedFn(rCode[i]);
					var oBlockMember = document.createElement("div");
					if (!oBlockMember.dataset)
						oBlockMember.dataset = {};
					oBlockMember.dataset.id = memberId;
					oBlockMember.dataset.blocked = memberBlocked ? "1":"";
					oBlockMember.innerHTML = memberPseudo;
					oBlockMember.onclick = function() {
						var that = this;
						onSelect(this.dataset.id,!this.dataset.blocked, function() {
							that.dataset.blocked = that.dataset.blocked ? "":"1";
						});
					}
					oBlockMembers.appendChild(oBlockMember);
				}
				return true;
			}
			return false;
		});
		oBlockDialog.appendChild(oBlockMembers);
		oChat.appendChild(oBlockDialog);
	}
	bConnectes.onclick = function() {
		showMemberList(language ? "Ignore member":"Ignorer un membre", function(member) {
			return member[2];
		}, function(id,checked, resolve) {
			xhr(checked ? "ignore.php":"unignore.php", "member="+ id, function(reponse) {
				if (reponse == 1)
					return true;
				return false;
			});
			resolve();
		});

		return false;
	};
	var biConnectes = document.createElement("img");
	biConnectes.alt = "Block";
	biConnectes.src = "images/ic_block.png";
	bConnectes.appendChild(biConnectes);
	bConnectes.appendChild(document.createTextNode(language ? "Ignore..." : "Ignorer..."));
	oChatActions.appendChild(bConnectes);

	if (mIsModerator) {
		var mConnectes = document.createElement("button");
		mConnectes.title = language ? "Mute player (admin)" : "Muter un joueur (admin)";
		mConnectes.onmouseover = function() {
			miConnectes.src = "images/ic_mute_h.png";
		};
		mConnectes.onmouseout = function() {
			miConnectes.src = "images/ic_mute.png";
		};
		mConnectes.onclick = function() {
			showMemberList(language ? "Mute member":"Muter un membre", function(member) {
				return member[3];
			}, function(id,checked, resolve) {
				var duration = 1;
				if (checked)
					duration = prompt(language ? "Mute for (minutes):" : "Muter pendant (minutes) :", 10);
				if (duration > 0) {
					xhr(checked ? "mute.php":"unmute.php", "member="+ id +"&duration="+ duration, function(reponse) {
						if (reponse == 1)
							return true;
						return false;
					});
					resolve();
				}
			});

			return false;
		};
		var miConnectes = document.createElement("img");
		miConnectes.alt = "Mute";
		miConnectes.src = "images/ic_mute.png";
		mConnectes.appendChild(miConnectes);
		mConnectes.appendChild(document.createTextNode(language ? "Mute..." : "Muter..."));
		oChatActions.appendChild(mConnectes);
	}
	oConnectes.appendChild(oChatActions);

	var oCloseChatCtn = document.createElement("div");
	oCloseChatCtn.className = "online-chat-closectn";
	var oCloseChat = document.createElement("button");
	oCloseChat.className = "online-chat-close";
	oCloseChat.innerHTML = "&times";
	oCloseChat.onclick = function() {
		oChat.classList.add("online-chat-closed");
	};
	oCloseChatCtn.appendChild(oCloseChat);
	var oOpenChat = document.createElement("button");
	oOpenChat.className = "online-chat-open";
	oOpenChat.innerHTML = "\u25A1";
	oOpenChat.onclick = function() {
		oChat.classList.remove("online-chat-closed");
	};
	oCloseChatCtn.appendChild(oOpenChat);
	oChat.appendChild(oCloseChatCtn);

	var oMessages = document.createElement("div");
	oMessages.className = "online-chat-messages";

	var oRepondre = document.createElement("form");
	oRepondre.className = "online-chat-answer";
	var rMessage = document.createElement("input");
	rMessage.type = "text";
	rMessage.name = "rMessage";
	rMessage.onkeydown = function(e) {
		if (e.keyCode == 38)
			this.blur();
		else
			e.stopPropagation();
	};
	rMessage.onkeyup = function(e) {
		e.stopPropagation();
	};
	var rEnvoi = document.createElement("input");
	rEnvoi.type = "submit";
	rEnvoi.value = toLanguage("Send", "Envoyer");
	oRepondre.appendChild(rMessage);
	oRepondre.appendChild(rEnvoi);
	oRepondre.onsubmit = function() {
		if (rMessage.value) {
			var msgValue = rMessage.value;
			xhr("parler.php", "msg="+encodeURIComponent(msgValue).replace(/\+/g, "%2B") + (onlineSpectatorId ? "&spectator="+onlineSpectatorId : ""), function(reponse) {
				var failureMsg;
				switch (+reponse) {
				case -1:
					failureMsg = toLanguage("inappropriate words", "mots inappropriés");
					break;
				case -2:
					failureMsg = toLanguage("spam", "spam");
					break;
				case -3:
					failureMsg = toLanguage("too long", "trop long");
					break;
				case -4:
					addMsgToChat(mPseudo, msgValue);
					break;
				}
				if (failureMsg) {
					var oP = document.createElement("p");
					oP.className = "chatlog";
					oP.innerHTML = "<em>" + toLanguage("Message not sent (reason: "+ failureMsg +")", "Message non envoyé (raison : "+ failureMsg +")") +"</em>";
					oMessages.appendChild(oP);
					oMessages.scrollTop = oMessages.scrollHeight - oMessages.clientHeight;
				}
				return true;
			});
			rMessage.value = "";
		}
		return false;
	}

	oChat.appendChild(oConnectes);
	oChat.appendChild(oMessages);
	oChat.appendChild(oRepondre);

	var iChatLastMsg = 0;
	if (!rtcService) {
		rtcService = RTCService({
			spectatorId: onlineSpectatorId
		});
	}
	function refreshChat() {
		if (chatting) {
			xhr("chat.php", "lastmsg="+iChatLastMsg + (onlineSpectatorId ? "&spectator="+onlineSpectatorId : ""), function(reponse) {
				if (reponse) {
					try {
						var rCode = eval(reponse);
					}
					catch(e) {
						return false;
					}
					if (rCode != -1) {
						var cPlayers = rCode[0];
						var currentConnectedPlayers = {};
						var msgScrolledToBottom = oMessages.scrollHeight - oMessages.clientHeight <= oMessages.scrollTop + 1;
						for (var i=0;i<cPlayers.length;i++) {
							var cPlayer = cPlayers[i];
							currentConnectedPlayers[cPlayer.id] = 1;
							if (cPlayer.id === identifiant) {
								if (cPlayerPeers[cPlayer.id] !== cPlayer.peer) {
									if (vChatActions.style.display === "inline-block") {
										if (cPlayerPeers[cPlayer.id]) {
											(function(cPlayerId) {
												vChatActions.style.display = "none";
												rtcService.quitVocChat({
													callback: function() {
														delete cPlayerPeers[cPlayerId];
														rtcService.joinVocChat({
															success: function() {
																vChatActions.style.display = "inline-block";
															},
															error: function(e) {
																vConnectes.style.display = "";
															},
															muted: !!vcaMute.dataset.muted
														});
													}
												});
											})(cPlayer.id);
										}
										cPlayerPeers[cPlayer.id] = cPlayer.peer;
									}
								}
								continue;
							}
							var sNom = jConnectes.querySelector("[data-player='"+cPlayer.id+"']");
							if (!sNom) {
								sNom = document.createElement("div");
								if (!sNom.dataset) sNom.dataset = {};
								sNom.dataset.player = cPlayer.id;
								sNom.className = "online-chat-playerlistelt";
								sNom.innerHTML = '<span class="online-chat-playerlistname"></span>' +
									'<div class="online-chat-playerlisticon">'+
										'<img class="online-chat-spectator" alt="Spectator" title="'+ toLanguage("Spectator mode", "Mode spectateur") +'" src="images/ic_spectator.png" />'+
										'<div class="online-chat-playerlisticonwrapper">'+
											'<div class="online-chat-playerlistvolume"></div>'+
											'<img alt="Voc" />'+
										'</div>'+
									'</div>';
								jConnectes.appendChild(sNom);
							}
							var isIcon = false;
							sNom.querySelector(".online-chat-playerlistname").innerText = cPlayer.name;
							if (cPlayer.spectator) {
								sNom.querySelector(".online-chat-spectator").style.display = "";
								isIcon = true;
							}
							else
								sNom.querySelector(".online-chat-spectator").style.display = "none";
							if (cPlayer.peer) {
								isIcon = true;
								sNom.querySelector(".online-chat-playerlisticonwrapper").style.display = "";
								sNom.querySelector(".online-chat-playerlisticonwrapper img").src = 'images/'+ (cPlayer.muted ? "ic_muted" : "ic_voc") +'.png';
								var cPeer = rtcService.getPeer(cPlayer.peer);
								if (cPeer && cPeer.audio) {
									if (!cPeer.recorderHandler) {
										(function(cPeer, oPlayerVolume) {
											if (!oPlayerVolume) return;

											var audioCtx = new AudioContext();
											var analyser = audioCtx.createAnalyser();
											audioCtx.createMediaStreamSource(cPeer.audio.srcObject).connect(analyser);
											var data = new Uint8Array(analyser.fftSize);
											cPeer.recorderHandler = setInterval(function() {
												if (!cPeer.audio.parentNode || !document.body.contains(oPlayerVolume) || !cPlayerPeers[identifiant]) {
													clearInterval(cPeer.recorderHandler);
													delete cPeer.recorderHandler;
													analyser.disconnect();

													oPlayerVolume.style.width = "";
													oPlayerVolume.style.height = "";
													oPlayerVolume.style.left = "";
													oPlayerVolume.style.top = "";
													return;
												}
												analyser.getByteTimeDomainData(data);
												var avgVolum = 0;
												for (var i=0;i<data.length;i++) {
													avgVolum += Math.abs(data[i]-128);
												}
												avgVolum /= data.length;

												var rVolum = Math.pow(avgVolum/128, 0.15);
												var l = 6 + rVolum*18;
												if (l < 14) l = 0;
												var x = (16-l)/2;
												oPlayerVolume.style.width = Math.round(l) +"px";
												oPlayerVolume.style.height = Math.round(l) +"px";
												oPlayerVolume.style.left = Math.round(x-1) +"px";
												oPlayerVolume.style.top = Math.round(x+1) +"px";

											}, 300);
										})(cPeer, sNom.querySelector(".online-chat-playerlistvolume"));
									}
								}

								cPlayerPeers[cPlayer.id] = cPlayer.peer;
								if (cPlayer.ignored)
									rtcService.removePeer(cPlayer.peer);
								else {
									var lastUpdate;
									rtcService.addPeer(cPlayer.peer, {
										loading: function() {
											vcLoading.style.display = "";
											lastUpdate = ++vcLoading.dataset.lastUpdate;
										},
										success: function() {
											if (vcLoading.dataset.lastUpdate == lastUpdate)
												vcLoading.style.display = "none";
										},
										error: function() {
											if (vcLoading.dataset.lastUpdate == lastUpdate)
												vcLoading.style.display = "none";
										}
									});
								}
							}
							else {
								sNom.querySelector(".online-chat-playerlisticonwrapper").style.display = "none";

								rtcService.removePeer(cPlayerPeers[cPlayer.id]);
								delete cPlayerPeers[cPlayer.id];
							}
							sNom.querySelector(".online-chat-playerlisticon").style.display = isIcon ? "" : "none";
						}
						for (var cPlayerId in cPlayerPeers) {
							if (!currentConnectedPlayers[cPlayerId]) {
								rtcService.removePeer(cPlayerPeers[cPlayerId], {
									disconnectReceiver: true
								});
								delete cPlayerPeers[cPlayerId];
							}
						}
						var sNoms = jConnectes.querySelectorAll("[data-player]");
						for (var i=0;i<sNoms.length;i++) {
							var sNom = sNoms[i];
							if (!currentConnectedPlayers[sNom.dataset.player])
								jConnectes.removeChild(sNom);
						}
						var messages = rCode[1];
						if (messages.length) {
							var lastMsgId = messages.length-1;
							iChatLastMsg = messages[lastMsgId][2];
							for (var i=0;i<=lastMsgId;i++)
								addMsgToChat(messages[i][0],messages[i][1]);
							var pMessages = oMessages.getElementsByTagName("p");
							var cMessages = oMessages.getElementsByClassName("online-chat-message");
							var maxElements = isRankedRoom() ? 200 : 40;
							while (pMessages.length+cMessages.length > maxElements)
								oMessages.removeChild(pMessages[0]);
						}
						if (isRankedRoom() && iChatLastMsg && !oChat.classList.contains("online-chat-closed"))
							rememberRankedChatRead(iChatLastMsg);
						if (msgScrolledToBottom)
							oMessages.scrollTop = oMessages.scrollHeight - oMessages.clientHeight;
						setTimeout(refreshChat, 1000);
					}
					else {
						chatting = false;
						stopVocChat();
					}
					return true;
				}
				return false;
			});
		}
		else
			document.body.removeChild(oChat);
	}
	function addMsgToChat(pseudo, message) {
		var $lastMsg = oMessages.children[oMessages.children.length - 1];
		var oP;
		if (!$lastMsg || $lastMsg.dataset.pseudo !== pseudo || $lastMsg.dataset.lastts < Date.now() - 40000) {
			oP = document.createElement("p");
			oP.dataset.pseudo = pseudo;
			oP.dataset.lastts = Date.now();
			var sPseudo = document.createElement("div");
			sPseudo.className = "online-chat-pseudo";
			sPseudo.innerHTML = pseudo;
			oP.appendChild(sPseudo);
		}
		var sMessage = document.createElement("div");
		sMessage.style.color = "white";
		sMessage.className = "online-chat-message";
		sMessage.style.fontWeight = "normal";
		sMessage.innerHTML = message;
		if (oP)
			oP.appendChild(sMessage);
		var isScrolledToBottom = oMessages.scrollHeight - oMessages.clientHeight <= oMessages.scrollTop + 1;
		if (oP)
			oMessages.appendChild(oP);
		else {
			$lastMsg.dataset.lastts = Date.now();
			$lastMsg.appendChild(sMessage);
		}
		if (isScrolledToBottom)
			oMessages.scrollTop = oMessages.scrollHeight - oMessages.clientHeight;
	}
	refreshChat();

	vConnectes.disabled = true;
	rtcService.getVocChat({
		callback: function(vocChat) {
			if (vocChat) {
				vConnectes.style.display = "none";
				vChatActions.style.display = "inline-block";
			}
			vConnectes.disabled = false;
		}
	});

	document.body.insertBefore(oChat, $mkScreen);

	try {
		handleChatPos();
	}
	catch (e) {
		console.error(e);
	}
}
function isRankedRoom() {
	return (typeof shareLink !== "undefined") && shareLink.options && !!shareLink.options.lounge;
}
// The results page goes on with this conversation, and counts as unread what was not read here.
function rememberRankedChatRead(lastMsg) {
	try {
		localStorage.setItem("lounge.chat.roomSeen", JSON.stringify({ key: +shareLink.key, lastMsg: +lastMsg }));
	}
	catch (e) {
	}
}
function stopVocChat() {
	if (rtcService) {
		cPlayerPeers = {};
		rtcService.quitVocChat();
	}
}
function handleChatPos() {
	if (document.getElementById("chat-offset-style")) return;
	var $vPub = document.getElementById("vPub");
	if (!$vPub.querySelector("ins.adsbygoogle[data-ad-status='filled']")) return;
	var $chatOffsetStyle = document.createElement("style");
	$chatOffsetStyle.id = "chat-offset-style";
	$chatOffsetStyle.setAttribute("type", "text/css");
	$chatOffsetStyle.innerHTML = '@media screen and (max-width: 849px) {'+
		'.online-chat {'+
			'margin-top: '+ ($vPub.offsetHeight+10) +'px;'+
		'}'+
	'}';
	document.getElementsByTagName("head")[0].appendChild($chatOffsetStyle);
}
