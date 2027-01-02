// The alerts a queued player gets, shared by the lounge and the mini-player that follows them
// around the site. Every tab polls on its own clock, so whichever sees an event first claims it
// in localStorage and the others stay quiet.
var loungeAlerts = (function() {
	var ENABLED_KEY = 'lounge.alerts';
	var CLAIMS_KEY = 'lounge.alerted';
	var CLAIM_DURATION = 3 * 3600;
	var SOUND = 'musics/events/ctalert.mp3';

	var MESSAGES = {
		locked: {
			title: ['Lineup complete', 'File complète'],
			body: ['Everyone is here — the mode vote is about to open.', 'Tout le monde est là — le vote du mode va s\'ouvrir.']
		},
		voting: {
			title: ['Time to vote!', 'À vous de voter !'],
			body: ['Pick the game mode before the timer runs out.', 'Choisissez le mode de jeu avant la fin du chrono.']
		},
		drafting: {
			title: ['Teams are being picked', 'Les équipes se composent'],
			body: ['The captains are choosing — the race starts right after.', 'Les capitaines choisissent — la course commence juste après.']
		},
		confirm: {
			title: ['Still there?', 'Toujours là ?'],
			body: ['Confirm you are still queuing, or you will be taken out of the list.', 'Confirmez que vous êtes toujours en file, sinon vous en serez retiré.']
		},
		launched: {
			title: ['The race is starting!', 'La course commence !'],
			body: ['Your mogi is launching — get back to the game.', 'Votre mogi se lance — revenez sur le jeu.']
		}
	};

	function enabled() {
		try { return localStorage.getItem(ENABLED_KEY) !== '0'; }
		catch (e) { return true; }
	}

	function setEnabled(on) {
		try { localStorage.setItem(ENABLED_KEY, on ? '1' : '0'); } catch (e) {}
	}

	function volume() {
		try {
			var settings = JSON.parse(localStorage.getItem('settings.vol'));
			if (settings && settings.sfx != null) return settings.sfx;
		} catch (e) {}
		return 1;
	}

	function readClaims() {
		var claims = null;
		try { claims = JSON.parse(localStorage.getItem(CLAIMS_KEY)); } catch (e) {}
		if (!claims || (typeof claims !== 'object')) claims = {};
		var now = new Date().getTime();
		for (var key in claims) {
			if (!(claims[key] > now)) delete claims[key];
		}
		return claims;
	}

	function writeClaims(claims) {
		try { localStorage.setItem(CLAIMS_KEY, JSON.stringify(claims)); } catch (e) {}
	}

	// true for the first tab to claim this event of this queue
	function claim(queueId, event, seconds) {
		var claims = readClaims();
		var key = queueId + ':' + event;
		if (claims[key]) return false;
		claims[key] = new Date().getTime() + (seconds || CLAIM_DURATION) * 1000;
		writeClaims(claims);
		return true;
	}

	function release(queueId, event) {
		var claims = readClaims();
		delete claims[queueId + ':' + event];
		writeClaims(claims);
	}

	// A lineup can lock, lose a player and lock again: each time is its own event.
	function claimStatus(queue) {
		return claim(queue.id, (queue.status === 'locked') ? ('locked:' + queue.locked_at) : queue.status);
	}

	function fire(key, english, tier) {
		var message = MESSAGES[key];
		if (!message) return;
		var i = english ? 0 : 1;
		mkNotify.fire({
			title: 'CT Lounge — ' + message.title[i],
			body: (tier ? tier + (english ? ': ' : ' : ') : '') + message.body[i],
			flash: '▶ ' + message.title[i],
			tag: 'lounge-queue',
			sound: SOUND,
			volume: volume()
		});
	}

	// Reading the claims and writing one back has to happen in one tab at a time.
	function exclusively(callback) {
		if (navigator.locks)
			navigator.locks.request('lounge.alerts', callback);
		else
			callback();
	}

	return {
		exclusively: exclusively,
		enabled: enabled,
		setEnabled: setEnabled,
		has: function(key) { return !!MESSAGES[key]; },
		claim: claim,
		claimStatus: claimStatus,
		release: release,
		fire: fire
	};
})();
