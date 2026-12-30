// A lineup the player is still in outlives the overlay being shut: the lounge keeps polling
// behind the scenes, because it is what navigates this window when the mogi starts. This chip
// is what says so - closing used to leave no trace, and a mogi would run without its player.
var loungeQueuedChip = null;
function showLoungeQueuedChip(state, reopen) {
	if (!loungeQueuedChip) {
		loungeQueuedChip = document.createElement("button");
		loungeQueuedChip.type = "button";
		loungeQueuedChip.id = "lounge-queued-chip";
		loungeQueuedChip.style.position = "fixed";
		loungeQueuedChip.style.right = "16px";
		loungeQueuedChip.style.bottom = "16px";
		loungeQueuedChip.style.zIndex = "20099";
		loungeQueuedChip.style.padding = "8px 14px";
		loungeQueuedChip.style.font = "bold 14px Tahoma, Verdana, sans-serif";
		loungeQueuedChip.style.background = "#2B3150";
		loungeQueuedChip.style.color = "#FEFF3F";
		loungeQueuedChip.style.border = "outset 2px #5A6088";
		loungeQueuedChip.style.borderRadius = "5px";
		loungeQueuedChip.style.cursor = "pointer";
		loungeQueuedChip.style.boxShadow = "0 2px 12px rgba(0,0,0,0.6)";
		document.body.appendChild(loungeQueuedChip);
	}
	loungeQueuedChip.onclick = reopen;
	var label = toLanguage("Ranked lineup", "Lobby classé");
	if (state.threshold && (state.players < state.threshold))
		label += " " + state.players + "/" + state.threshold;
	else
		label += " – " + toLanguage("starting", "démarre");
	if (state.strikes)
		label += " · " + state.strikes + " strike" + ((state.strikes > 1) ? "s":"");
	loungeQueuedChip.textContent = label;
	loungeQueuedChip.title = toLanguage(
		"You are still in a ranked lineup. Click to go back to it.",
		"Vous êtes toujours dans un lobby classé. Cliquez pour y retourner."
	);
}
function hideLoungeQueuedChip() {
	if (loungeQueuedChip && loungeQueuedChip.parentNode)
		loungeQueuedChip.parentNode.removeChild(loungeQueuedChip);
	loungeQueuedChip = null;
}

window.openLoungeOverlay = openLoungeOverlay;
function openLoungeOverlay(opts) {
	var oExisting = document.getElementById("lounge-overlay");
	if (oExisting) {
		// shut earlier while queued, so it is still in there polling: show it again rather
		// than start a second lounge beside the first
		oExisting.style.visibility = "";
		oExisting.style.pointerEvents = "";
		hideLoungeQueuedChip();
		return;
	}
	if (!opts) opts = {};
	var oOverlay = document.createElement("div");
	oOverlay.id = "lounge-overlay";
	oOverlay.style.position = "fixed";
	oOverlay.style.left = "0";
	oOverlay.style.top = "0";
	oOverlay.style.width = "100%";
	oOverlay.style.height = "100%";
	oOverlay.style.backgroundColor = "rgba(0,0,0,0.85)";
	oOverlay.style.zIndex = "20100";
	oOverlay.style.display = "flex";
	oOverlay.style.alignItems = "center";
	oOverlay.style.justifyContent = "center";

	var oFrame = document.createElement("iframe");
	var aFrameParams = [];
	if (opts.perso)
		aFrameParams.push("perso=" + encodeURIComponent(opts.perso));
	if (opts.tab)
		aFrameParams.push("tab=" + encodeURIComponent(opts.tab));
	if (opts.joinTier)
		aFrameParams.push("jointier=" + encodeURIComponent(opts.joinTier));
	oFrame.src = "lounge.php" + (aFrameParams.length ? ("?" + aFrameParams.join("&")) : "");
	oFrame.style.width = "min(960px, 95vw)";
	oFrame.style.height = "min(720px, 92vh)";
	oFrame.style.border = "outset 3px #5A6088";
	oFrame.style.borderRadius = "6px";
	oFrame.style.background = "#0A0C15";
	oFrame.style.boxShadow = "0 8px 32px rgba(0,0,0,0.7)";
	oOverlay.appendChild(oFrame);

	var oClose = document.createElement("button");
	oClose.type = "button";
	oClose.textContent = "✕";
	oClose.title = toLanguage("Close", "Fermer");
	oClose.style.position = "absolute";
	oClose.style.top = "16px";
	oClose.style.right = "16px";
	oClose.style.width = "36px";
	oClose.style.height = "36px";
	oClose.style.fontSize = "18px";
	oClose.style.background = "#2B3150";
	oClose.style.color = "#FEFF3F";
	oClose.style.border = "outset 2px #5A6088";
	oClose.style.borderRadius = "5px";
	oClose.style.cursor = "pointer";
	oClose.onclick = closeLoungeOverlay;
	oOverlay.appendChild(oClose);

	// Opened over the ranked flow there is no game screen underneath - it was replaced to get
	// here - so closing has nowhere to put the player. Not somewhere the cross can be obeyed.
	function canCloseWhileQueued() {
		return !opts.perso;
	}
	function syncCloseButton() {
		var refuses = (oLoungeState.queued && !canCloseWhileQueued());
		oClose.style.opacity = refuses ? "0.45":"";
		oClose.style.cursor = refuses ? "default":"pointer";
		oClose.title = refuses
			? toLanguage("You are in a ranked lineup", "Vous êtes dans un lobby classé")
			: toLanguage("Close", "Fermer");
	}
	var oNotice = null, noticeTimer = null;
	function showLoungeNotice(text) {
		if (!oNotice) {
			oNotice = document.createElement("div");
			oNotice.id = "lounge-notice";
			oNotice.style.position = "absolute";
			oNotice.style.left = "50%";
			// clear of the cross it is explaining, which sits in the corner at 16px
			oNotice.style.top = "62px";
			oNotice.style.transform = "translateX(-50%)";
			oNotice.style.maxWidth = "min(520px, 80vw)";
			oNotice.style.padding = "9px 15px";
			oNotice.style.font = "bold 14px Tahoma, Verdana, sans-serif";
			oNotice.style.textAlign = "center";
			oNotice.style.background = "#6A1A1A";
			oNotice.style.color = "#FFD9CF";
			oNotice.style.border = "outset 2px #9C4444";
			oNotice.style.borderRadius = "5px";
			oNotice.style.boxShadow = "0 2px 12px rgba(0,0,0,0.6)";
			oOverlay.appendChild(oNotice);
		}
		oNotice.textContent = text;
		if (noticeTimer) clearTimeout(noticeTimer);
		noticeTimer = setTimeout(function() {
			if (oNotice.parentNode)
				oNotice.parentNode.removeChild(oNotice);
			oNotice = null;
		}, 5000);
	}

	function onKey(e) {
		if (e.key === "Escape") closeLoungeOverlay();
	}
	var oLoungeState = { queued: false };
	function isLoungeOverlayHidden() {
		return (oOverlay.style.visibility === "hidden");
	}
	function onLoungeMessage(e) {
		if ((e.source !== oFrame.contentWindow) || !e.data || !e.data.mkpcLounge)
			return;
		oLoungeState = e.data;
		syncCloseButton();
		// the lounge plays its own music through the mode vote
		setLoungeVoteMusic(!!oLoungeState.voteMusic);
		// dropped out, or the mogi ended, while the overlay was shut
		if (!oLoungeState.queued && isLoungeOverlayHidden())
			destroyLoungeOverlay();
		else if (oLoungeState.queued && isLoungeOverlayHidden())
			showLoungeQueuedChip(oLoungeState, function() { openLoungeOverlay(); });
	}
	function destroyLoungeOverlay() {
		setLoungeVoteMusic(false);
		document.removeEventListener("keydown", onKey);
		window.removeEventListener("message", onLoungeMessage);
		hideLoungeQueuedChip();
		if (oOverlay.parentNode)
			oOverlay.parentNode.removeChild(oOverlay);
	}
	function closeLoungeOverlay() {
		if (oLoungeState.queued) {
			// Nowhere to go: hiding the overlay would leave a dark screen and a chip, which is
			// no use to anybody. Say why it will not close instead - the lounge has to stay
			// put, because it is what takes this window to the race.
			if (!canCloseWhileQueued()) {
				showLoungeNotice(toLanguage(
					"You are in a ranked lineup - leave it below before closing the lounge.",
					"Vous êtes dans un lobby classé : quittez-le ci-dessous avant de fermer le lounge."
				));
				return;
			}
			// Still in a lineup, and there is a screen to go back to: keep the lounge running
			// out of sight, and leave the chip behind as the way back in.
			// visibility rather than display: display:none takes the frame out of the tree and
			// its timers with it, and this lounge still has a race to send the player to.
			oOverlay.style.visibility = "hidden";
			oOverlay.style.pointerEvents = "none";
			showLoungeQueuedChip(oLoungeState, function() { openLoungeOverlay(); });
			return;
		}
		destroyLoungeOverlay();
		// the ranked flow replaces the game screen, so there is nothing to go back to
		if (opts.perso)
			document.location.reload();
	}
	document.addEventListener("keydown", onKey);
	window.addEventListener("message", onLoungeMessage);

	document.body.appendChild(oOverlay);
}

function goToLoungeResults() {
	window.onbeforeunload = undefined;
	document.location.href = "lounge.php?key=" + encodeURIComponent(shareLink.key);
}
