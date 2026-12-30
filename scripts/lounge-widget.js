// The ranked queue's mini-player: keeps a queued player in their lineup on every page of the
// site, and tells them when the mogi moves on. Loaded by php/includes/lounge/widget.php.
(function() {
	var widget = window.mkLoungeWidget;
	if (!widget || widget.wake) return;

	var QUEUED_KEY = 'lounge.queued';
	var STATE_KEY = 'lounge.widget.state';
	var POLLED_KEY = 'lounge.widget.polled';
	var ROOM_KEY = 'lounge.room';
	var COLLAPSED_KEY = 'lounge.widget.collapsed';
	var POLL_INTERVALS = { voting: 3000, drafting: 3000, launching: 3000, launched: 20000 };
	var POLL_INTERVAL = 5000;
	var REQUEST_TIMEOUT = 15000;
	var STALE_AFTER = 45000;
	var SHARED_FOR = 25000;
	// one question for all the player's queues, so one alert
	var CONFIRM_CLAIM = 'player';
	// a background tab only gets to run once a minute
	var ROOM_ALIVE = 70000;

	var queues = [];
	var receivedAt = 0;
	var polledAt = 0;
	var answered = false;
	var failures = 0;
	var polling = false;
	var acting = false;
	// answers to a request sent before the player's last action no longer tell the truth
	var epoch = 0;
	var timer = null;
	var root = null;
	var pill, panel, list;
	var rows = {};
	var lastUrgent = '';
	var forcedOpen = null;

	function text(en, fr) {
		return widget.language ? en : fr;
	}

	function now() {
		return new Date().getTime();
	}

	function load(key) {
		try { return localStorage.getItem(key); } catch (e) { return null; }
	}

	function save(key, value) {
		try {
			if (value === null) localStorage.removeItem(key);
			else localStorage.setItem(key, value);
		} catch (e) {}
	}

	function loadJSON(key) {
		try { return JSON.parse(load(key)); } catch (e) { return null; }
	}

	function post(endpoint, cb, params) {
		var request = new XMLHttpRequest();
		request.open('POST', 'api/lounge/' + endpoint, true);
		request.setRequestHeader('Content-Type', 'application/x-www-form-urlencoded');
		request.timeout = REQUEST_TIMEOUT;
		request.onload = function() {
			var data = null;
			if (request.status === 200) {
				try { data = JSON.parse(request.responseText); } catch (e) {}
			}
			cb(data);
		};
		request.onerror = request.ontimeout = function() { cb(null); };
		request.send('from=widget' + (params ? '&' + params : ''));
	}

	function isGamePage() {
		return !!document.getElementById('mariokartcontainer');
	}

	// A race or a half-made track would be lost by going to the lounge in the same tab.
	function hasWorkInProgress() {
		return isCompactPage() || !!window.onbeforeunload;
	}

	function isCompactPage() {
		return isGamePage() || !!document.querySelector('#toolbox, .editor-section, .editor-content, .challenge-edit-form');
	}

	function ownRoomKey() {
		if (!/\/online\.php$/.test(location.pathname) || !/[?&]ranked\b/.test(location.search)) return 0;
		var match = /[?&]key=(\d+)/.exec(location.search);
		return match ? +match[1] : 0;
	}

	function isInRoom(queue) {
		return !!queue.privgame_key && (ownRoomKey() === queue.privgame_key);
	}

	function isRoomOpenElsewhere(queue) {
		var room = loadJSON(ROOM_KEY);
		return !!room && (room.key === queue.privgame_key) && (now() - room.at < ROOM_ALIVE);
	}

	// The lounge does its own polling and alerting wherever it is open on the page.
	function isLoungeOpen() {
		return !!document.getElementById('lounge-overlay');
	}

	function apply(data, at) {
		queues = data;
		// one answer holds for every queue, so only the first of them asks
		var asked = false;
		for (var i = 0; i < queues.length; i++) {
			if (asked) queues[i].confirm_due = false;
			else asked = queues[i].confirm_due;
		}
		receivedAt = at;
	}

	function receive(data) {
		var at = now();
		save(STATE_KEY, JSON.stringify({ at: at, queues: data }));
		save(QUEUED_KEY, data.length ? '1' : null);
		apply(data, at);
	}

	function pollInterval() {
		var interval = POLL_INTERVAL;
		for (var i = 0; i < queues.length; i++)
			interval = Math.min(interval, POLL_INTERVALS[queues[i].status] || POLL_INTERVAL);
		if (queues.length && queues.every(function(queue) { return queue.status === 'launched'; }))
			interval = POLL_INTERVALS.launched;
		return interval * Math.pow(2, Math.min(failures, 3));
	}

	function poll() {
		var startEpoch = epoch;
		polling = true;
		polledAt = now();
		save(POLLED_KEY, String(polledAt));
		post('status.php', function(data) {
			polling = false;
			if (startEpoch !== epoch) return;
			if (data && data.queues) {
				failures = 0;
				answered = true;
				receive(data.queues);
			}
			else if (data && (data.error === 'auth'))
				receive([]);
			else
				failures++;
			update();
		});
	}

	// An empty answer only counts against a lineup this tab is showing: to one just woken up,
	// it dates from before the player joined.
	function isUsable(shared) {
		return !!shared && !!shared.queues && !acting && !isRoomUnsure()
			&& (shared.at > receivedAt) && (now() - shared.at < SHARED_FOR)
			&& (shared.queues.length || queues.length);
	}

	// In a ranked room, until the server says whether it is the player's own.
	function isRoomUnsure() {
		return !!ownRoomKey() && !answered;
	}

	// One request serves every open tab: the answer is shared, and so is the clock that says
	// when the next one is due.
	function tick() {
		timer = null;
		var shared = loadJSON(STATE_KEY);
		if (isUsable(shared))
			apply(shared.queues, shared.at);
		// dropped out from the lounge open on this page
		if (isLoungeOpen() && queues.length && !load(QUEUED_KEY))
			queues = [];

		if (queues.length && queues.every(isInRoom)) {
			save(ROOM_KEY, JSON.stringify({ key: ownRoomKey(), at: now() }));
			render();
			timer = setTimeout(tick, 1000);
			return;
		}
		if (!isLoungeOpen() && !polling && !acting && !queues.some(isRoomOpenElsewhere)) {
			var since = now() - Math.max(polledAt, +load(POLLED_KEY) || 0);
			var interval = (receivedAt || failures) ? pollInterval() : 1000;
			if ((since < 0) || (since >= interval))
				poll();
		}
		update();
	}

	function update() {
		if (timer) clearTimeout(timer);
		timer = null;
		render();
		if (queues.length && !isLoungeOpen())
			loungeAlerts.exclusively(announce);
		// nothing left to follow, until the lounge says otherwise
		if (queues.length || !receivedAt || polling)
			timer = setTimeout(tick, 1000);
	}

	function secondsLeft(seconds) {
		return Math.max(0, seconds - Math.floor((now() - receivedAt) / 1000));
	}

	function formatCountdown(seconds) {
		if (seconds < 60) return seconds + 's';
		var s = seconds % 60;
		return Math.floor(seconds / 60) + ':' + (s < 10 ? '0' : '') + s;
	}

	function eventOf(queue) {
		if (queue.confirm_due) return 'confirm';
		if (queue.status === 'drafting') return queue.draft_picking ? 'drafting' : 'launched';
		if (queue.status === 'launching') return 'launched';
		return (queue.status === 'open') ? null : queue.status;
	}

	function announce() {
		for (var i = 0; i < queues.length; i++) {
			var queue = queues[i];
			if (isInRoom(queue) || isRoomOpenElsewhere(queue)) continue;
			// what was already going on when this browser first heard of the queue is not news
			var isNew = loungeAlerts.claim(queue.id, 'seen');
			var event = eventOf(queue);
			if (!event) continue;
			var isFirst;
			if (event === 'confirm')
				isFirst = loungeAlerts.claim(CONFIRM_CLAIM, event, queue.confirm_seconds_left + 1);
			else if ((event === 'locked') || (event === 'voting'))
				isFirst = loungeAlerts.claimStatus(queue);
			else
				isFirst = loungeAlerts.claim(queue.id, event);
			if (isFirst && (!isNew || (event === 'confirm')) && loungeAlerts.enabled())
				loungeAlerts.fire(event, widget.language, queue.tier_label);
		}
	}

	function describe(queue) {
		var count = queue.players + '/' + queue.ready_threshold;
		var res = { count: count, short: queue.tier_label + ' · ' + count, urgent: '', link: text('Back to lounge', 'Retour au lounge') };
		var left;
		if (queue.confirm_due) {
			left = formatCountdown(secondsLeft(queue.confirm_seconds_left));
			res.urgent = 'confirm';
			res.short = text('Still there? ', 'Toujours là ? ') + left;
			res.status = (queues.length > 1)
				? text(
					'Still there? Confirm within ' + left + ' or you will be dropped from all your queues.',
					'Toujours là ? Confirmez sous ' + left + ' ou vous serez retiré de toutes vos files.'
				)
				: text(
					'Still there? Confirm within ' + left + ' or you will be dropped.',
					'Toujours là ? Confirmez sous ' + left + ' ou vous serez retiré.'
				);
			return res;
		}
		switch (queue.status) {
			case 'open':
				res.status = text('Waiting for more players…', 'En attente d\'autres joueurs…');
				break;
			case 'locked':
				left = (queue.lock_seconds_left === null) ? '' : formatCountdown(secondsLeft(queue.lock_seconds_left));
				res.status = left
					? text('Lineup complete — vote in ' + left + '.', 'File complète — vote dans ' + left + '.')
					: text('Lineup complete — the vote is about to open.', 'File complète — le vote va s\'ouvrir.');
				if (left) res.short = text('Vote in ', 'Vote dans ') + left;
				if (queue.released && queue.released.length)
					res.status += ' ' + text(
						'You are no longer queued in ' + queue.released.join(', ') + ', with no penalty.',
						'Vous n\'êtes plus en file dans ' + queue.released.join(', ') + ', sans pénalité.'
					);
				break;
			case 'voting':
				left = (queue.vote_seconds_left === null) ? '' : ' ' + formatCountdown(secondsLeft(queue.vote_seconds_left));
				res.urgent = 'voting';
				res.short = text('Time to vote!', 'À vous de voter !') + left;
				res.status = text('Time to vote for the game mode!', 'C\'est l\'heure de voter pour le mode de jeu !') + left;
				res.link = text('Vote now', 'Voter');
				break;
			case 'drafting':
				if (queue.draft_picking) {
					res.urgent = 'drafting';
					res.short = text('Teams being picked', 'Choix des équipes');
					res.status = text('The captains are picking their teams.', 'Les capitaines composent leurs équipes.');
					break;
				}
				// falls through
			case 'launching':
				res.urgent = 'starting';
				res.short = text('Mogi starting!', 'Le mogi commence !');
				res.status = text('Your mogi is about to start!', 'Votre mogi va commencer !');
				break;
			case 'launched':
				res.urgent = 'launched';
				res.short = text('Mogi started!', 'Mogi lancé !');
				res.status = text('Your mogi has started — join the room!', 'Votre mogi a commencé — rejoignez la partie !');
				res.link = text('Join the race', 'Rejoindre la course');
		}
		return res;
	}

	function el(tag, className, parent) {
		var element = document.createElement(tag);
		element.className = className;
		if (tag === 'button') element.type = 'button';
		if (parent) parent.appendChild(element);
		return element;
	}

	// only touched when it changes, so a button is never replaced under the player's finger
	function setText(element, value) {
		if (element.textContent !== value) element.textContent = value;
	}

	function setShown(element, shown) {
		if (element.hidden === shown) element.hidden = !shown;
	}

	function collapsedKey() {
		return COLLAPSED_KEY + (isCompactPage() ? '.compact' : '');
	}

	function isCollapsed() {
		if (forcedOpen) return false;
		var saved = load(collapsedKey());
		return (saved === null) ? isCompactPage() : (saved === '1');
	}

	function setCollapsed(collapsed) {
		forcedOpen = null;
		save(collapsedKey(), collapsed ? '1' : '0');
		render();
	}

	function build() {
		root = el('div', 'lounge-widget');
		root.id = 'lounge-widget';
		root.setAttribute('role', 'region');
		root.setAttribute('aria-label', 'CT Lounge');

		pill = el('button', 'lounge-widget-pill', root);
		pill.title = text('Show the ranked queue', 'Afficher la file classée');
		pill.addEventListener('click', function() {
			this.blur();
			setCollapsed(false);
		});

		panel = el('div', 'lounge-widget-panel', root);
		var head = el('div', 'lounge-widget-head', panel);
		setText(el('span', 'lounge-widget-title', head), 'CT Lounge');
		var collapse = el('button', 'lounge-widget-collapse', head);
		collapse.title = text('Minimize', 'Réduire');
		collapse.setAttribute('aria-label', collapse.title);
		setText(collapse, '–');
		collapse.addEventListener('click', function() {
			this.blur();
			setCollapsed(true);
		});
		list = el('div', 'lounge-widget-queues', panel);
	}

	function createRow(queueId) {
		var row = { el: el('div', 'lounge-widget-queue', list) };
		var top = el('div', 'lounge-widget-line', row.el);
		row.tier = el('span', 'lounge-widget-tier', top);
		row.count = el('span', 'lounge-widget-count', top);
		row.status = el('p', 'lounge-widget-status', row.el);
		row.error = el('p', 'lounge-widget-error', row.el);
		row.error.setAttribute('role', 'alert');
		row.error.hidden = true;
		var actions = el('div', 'lounge-widget-actions', row.el);
		row.confirm = el('button', 'lounge-widget-btn lounge-widget-confirm', actions);
		setText(row.confirm, text('Keep me in', 'Je reste !'));
		row.confirm.addEventListener('click', function() {
			this.blur();
			act(row, 'confirm.php', queueId, function(data) {
				loungeAlerts.exclusively(function() { loungeAlerts.release(CONFIRM_CLAIM, 'confirm'); });
				mkNotify.clear();
				if (data.queues) receive(data.queues);
			});
		});
		row.link = el('a', 'lounge-widget-btn lounge-widget-link', actions);
		row.drop = el('button', 'lounge-widget-btn lounge-widget-drop', actions);
		row.drop.addEventListener('click', function() {
			this.blur();
			act(row, 'leave.php', queueId, function(data) {
				if (data.error)
					showError(row, dropError(data));
				else {
					mkNotify.clear();
					if (data.queues) receive(data.queues);
				}
			});
		});
		return row;
	}

	function showError(row, message) {
		row.errorUntil = now() + 6000;
		setText(row.error, message);
	}

	function dropError(data) {
		switch (data.error) {
			case 'drop_too_soon': return text(
				'You can drop in ' + data.seconds_left + 's.',
				'Vous pourrez quitter dans ' + data.seconds_left + 's.'
			);
			case 'queue_locked': return text(
				'The lineup is locked: you can no longer drop.',
				'La file est verrouillée : vous ne pouvez plus quitter.'
			);
			case 'auth': return text('You are no longer logged in.', 'Vous n\'êtes plus connecté.');
			default: return text('That did not work, please try again.', 'Échec, veuillez réessayer.');
		}
	}

	function act(row, endpoint, queueId, cb) {
		if (acting) return;
		acting = true;
		epoch++;
		render();
		post(endpoint, function(data) {
			acting = false;
			if (data) cb(data);
			if (!data || (data.error === 'auth'))
				showError(row, dropError(data || {}));
			// the next tick asks the server where things stand now
			if (queues.length) {
				polledAt = 0;
				save(POLLED_KEY, '0');
			}
			update();
		}, 'queue=' + queueId);
	}

	function renderRow(row, queue, info, isFirst) {
		var isStale = (now() - receivedAt > STALE_AFTER) && (queue.status !== 'launched');
		setText(row.tier, queue.tier_label);
		setText(row.count, text(info.count + ' players', info.count + ' joueurs'));
		setText(row.status, isStale
			? text('Connection lost, reconnecting…', 'Connexion perdue, reconnexion…')
			: info.status);
		row.el.classList.toggle('is-urgent', !!info.urgent);

		var hasError = !!row.errorUntil && (row.errorUntil > now());
		setShown(row.error, hasError);

		setShown(row.confirm, queue.confirm_due);
		row.confirm.disabled = acting;

		var href = ((queue.status === 'launched') && queue.privgame_key)
			? 'online.php?mid=' + queue.multicup_id + '&ranked&key=' + queue.privgame_key
			: 'lounge.php';
		if (row.link.getAttribute('href') !== href) row.link.setAttribute('href', href);
		row.link.target = hasWorkInProgress() ? '_blank' : '';
		setText(row.link, info.link);
		// the lounge shows every queue: one way in is enough
		setShown(row.link, isFirst || !!info.urgent);
		row.link.classList.toggle('is-primary', !!info.urgent && !queue.confirm_due);

		var wait = secondsLeft(queue.drop_seconds_left);
		setShown(row.drop, queue.status === 'open');
		row.drop.disabled = acting || (wait > 0);
		setText(row.drop, text('Drop', 'Quitter') + (wait ? ' (' + wait + 's)' : ''));
	}

	// Only the fullscreen element and what is inside it is drawn.
	function host() {
		var fullscreen = document.fullscreenElement || document.webkitFullscreenElement;
		return (fullscreen && (fullscreen !== document.documentElement)) ? fullscreen : document.body;
	}

	// the game zooms its own container to fill the screen
	function hostZoom(element) {
		var zoom = 1;
		for (; element && (element !== document.documentElement); element = element.parentNode) {
			var value = parseFloat(element.style.zoom);
			if (value > 0) zoom *= /%$/.test(element.style.zoom) ? value / 100 : value;
		}
		return zoom;
	}

	function removeCopies() {
		var copies = document.querySelectorAll('.lounge-widget');
		for (var i = 0; i < copies.length; i++) {
			if (copies[i] !== root) copies[i].parentNode.removeChild(copies[i]);
		}
	}

	function removeRoot() {
		if (root.parentNode) root.parentNode.removeChild(root);
		root = null;
		rows = {};
	}

	function render() {
		var shown = isLoungeOpen() ? [] : queues.filter(function(queue) {
			return !isInRoom(queue) && !isRoomOpenElsewhere(queue);
		});
		if (!shown.length) {
			if (root) removeRoot();
			removeCopies();
			return;
		}
		if (!root) build();
		// the game empties the page for its podium, and goes in and out of fullscreen
		if (root.parentNode !== host()) {
			host().appendChild(root);
			// rewriting the page's HTML can leave a copy of the widget that answers to nothing
			removeCopies();
		}
		var zoom = hostZoom(root.parentNode);
		root.style.zoom = (zoom === 1) ? '' : String(1 / zoom);

		var alive = {}, urgent = '', label = '';
		for (var i = 0; i < shown.length; i++) {
			var queue = shown[i], info = describe(queue);
			alive[queue.id] = true;
			if (!rows[queue.id]) rows[queue.id] = createRow(queue.id);
			renderRow(rows[queue.id], queue, info, !i);
			if (info.urgent && !urgent) {
				urgent = queue.id + ':' + info.urgent;
				label = info.short;
			}
			else if (!label)
				label = info.short;
		}
		for (var id in rows) {
			if (!alive[id]) {
				list.removeChild(rows[id].el);
				delete rows[id];
			}
		}

		// Something to answer opens the panel again, except over a race or an editor, where it
		// would cover what the player is doing: there the pill says it.
		if (urgent !== lastUrgent) {
			lastUrgent = urgent;
			forcedOpen = urgent && !isCompactPage();
		}
		if (!urgent && (shown.length > 1))
			label += ' (+' + (shown.length - 1) + ')';
		var collapsed = isCollapsed();
		setText(pill, label);
		setShown(pill, collapsed);
		setShown(panel, !collapsed);
		root.classList.toggle('is-urgent', !!urgent);
		root.classList.toggle('is-game', isGamePage());
	}

	widget.wake = function() {
		// woken by a join: a poll still on its way may have been answered before it
		if (polling) {
			epoch++;
			polling = false;
		}
		else if (timer) return;
		if (timer) clearTimeout(timer);
		// what this tab last heard is that there was no queue
		if (!queues.length) receivedAt = 0;
		tick();
	};

	// A page taken out of the back/forward cache, or a tab brought back to the front, catches
	// up at once rather than a second later.
	document.addEventListener('visibilitychange', function() {
		if (!document.hidden && timer) {
			clearTimeout(timer);
			tick();
		}
	});

	window.addEventListener('pagehide', function() {
		var room = loadJSON(ROOM_KEY);
		if (room && (room.key === ownRoomKey())) save(ROOM_KEY, null);
	});

	if (document.body) widget.wake();
	else document.addEventListener('DOMContentLoaded', widget.wake);
})();
