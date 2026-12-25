// The chat of the ranked lineup on screen: folded to a button under the queue until the player
// opens it. lounge.js feeds it from its own poll; on the results page, which has none, it asks
// for the messages itself.
var loungeChat = (function() {
	var OPEN_KEY = 'lounge.chat.open';
	var SEEN_KEY = 'lounge.chat.seen';
	// written by the ranked room (scripts/mk/chat.js): what was read there is no news here
	var ROOM_SEEN_KEY = 'lounge.chat.roomSeen';
	var MAX_QUEUES_SEEN = 10;
	var MAX_MESSAGES = 200;
	var POLL_INTERVAL_OPEN = 4000;
	var POLL_INTERVAL_FOLDED = 15000;

	var queueId = 0;
	// set on the results page, where the room's key is what the lineup is known by
	var resultKey = 0;
	var lastMsg = 0;
	var received = [];
	var closed = false;
	var timer = null;
	var isOpen = (load(OPEN_KEY) === '1');
	var root = null;
	var toggle, badge, log, form, input, sendButton, ignoreButton, ignoreList;

	function text(en, fr) {
		return language ? en : fr;
	}

	function load(key) {
		try { return localStorage.getItem(key); } catch (e) { return null; }
	}

	function save(key, value) {
		try { localStorage.setItem(key, value); } catch (e) {}
	}

	function loadJSON(key) {
		try { return JSON.parse(load(key)) || {}; } catch (e) { return {}; }
	}

	function seenUntil() {
		return loadJSON(SEEN_KEY)[queueId] || 0;
	}

	function markRoomSeen() {
		var room = loadJSON(ROOM_SEEN_KEY);
		if (resultKey && (room.key === resultKey)) markSeen(room.lastMsg);
	}

	function markSeen(id) {
		if (seenUntil() >= id) return;
		var seen = loadJSON(SEEN_KEY);
		seen[queueId] = id;
		var ids = Object.keys(seen).sort(function(a, b) { return a - b; });
		while (ids.length > MAX_QUEUES_SEEN)
			delete seen[ids.shift()];
		save(SEEN_KEY, JSON.stringify(seen));
	}

	function post(endpoint, body, cb) {
		xhr(endpoint, body, function(res) {
			var data;
			try { data = JSON.parse(res); }
			catch (e) { return false; }
			cb(data);
			return true;
		});
	}

	function target() {
		return resultKey ? ('key=' + resultKey) : ('queue=' + queueId);
	}

	function el(tag, className, parent) {
		var element = document.createElement(tag);
		element.className = className;
		if (tag === 'button') element.type = 'button';
		if (parent) parent.appendChild(element);
		return element;
	}

	function build() {
		root = document.getElementById('lounge-chat');
		if (!root) return false;

		var body = el('div', 'lounge-chat-body', root);
		body.id = 'lounge-chat-body';
		ignoreButton = el('button', 'lounge-chat-ignore', el('div', 'lounge-chat-header', body));
		ignoreButton.textContent = text('Ignore a player...', 'Ignorer un joueur...');
		ignoreButton.setAttribute('aria-expanded', 'false');
		ignoreButton.addEventListener('click', onIgnoreClick);
		ignoreList = el('div', 'lounge-chat-ignorelist', body);
		ignoreList.hidden = true;
		log = el('div', 'lounge-chat-log', body);
		log.setAttribute('role', 'log');
		log.setAttribute('aria-label', text('Lineup chat', 'Chat des joueurs'));

		form = el('form', 'lounge-chat-form', body);
		input = el('input', 'lounge-chat-input', form);
		input.type = 'text';
		input.maxLength = 255;
		input.autocomplete = 'off';
		input.placeholder = text('Message your lineup…', 'Écrire aux autres joueurs…');
		input.setAttribute('aria-label', input.placeholder);
		sendButton = el('button', 'lounge-chat-send', form);
		sendButton.type = 'submit';
		sendButton.textContent = text('Send', 'Envoyer');
		form.addEventListener('submit', onSubmit);

		toggle = el('button', 'lounge-chat-toggle', root);
		toggle.setAttribute('aria-controls', body.id);
		toggle.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M4 3h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-9l-5 4.5V17H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/></svg>'
			+ '<span class="lounge-chat-title">Chat</span>';
		badge = el('span', 'lounge-chat-unread', toggle);
		toggle.addEventListener('click', function() {
			isOpen = !isOpen;
			save(OPEN_KEY, isOpen ? '1' : '0');
			render();
			if (!isOpen) return;
			log.scrollTop = log.scrollHeight;
			// a phone would bring its keyboard up over the queue
			if (!input.disabled && window.matchMedia && matchMedia('(hover: hover)').matches) input.focus();
			if (resultKey && !closed) schedule(0);
		});
		return true;
	}

	// The overlay can be shut while the lounge keeps running inside of it.
	function isOnScreen() {
		if (document.hidden || !log.offsetParent) return false;
		try {
			return !window.frameElement || (getComputedStyle(window.frameElement).visibility !== 'hidden');
		} catch (e) {
			return true;
		}
	}

	function render() {
		if (!root) return;
		var isShown = !!queueId;
		root.hidden = !isShown;
		root.classList.toggle('is-open', isOpen);
		root.parentNode.classList.toggle('has-chat', isShown);
		root.parentNode.classList.toggle('has-open-chat', isShown && isOpen);
		if (!isShown) return;
		markRoomSeen();
		if (isOpen && isOnScreen()) markSeen(lastMsg);
		var seen = seenUntil();
		var unread = received.filter(function(msg) { return (msg.author !== mId) && (msg.id > seen); }).length;
		badge.hidden = !unread;
		badge.textContent = unread;
		var label = isOpen ? text('Hide the chat', 'Masquer le chat') : text('Open the chat', 'Ouvrir le chat');
		if (unread)
			label += ' (' + unread + ' ' + ((unread > 1) ? text('unread messages', 'messages non lus') : text('unread message', 'message non lu')) + ')';
		toggle.title = label;
		toggle.setAttribute('aria-label', label);
		toggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
		input.disabled = sendButton.disabled = closed;
	}

	function reset() {
		lastMsg = 0;
		received = [];
		if (log) log.innerHTML = '';
	}

	function append(line) {
		var atBottom = log.scrollHeight - log.clientHeight <= log.scrollTop + 1;
		log.appendChild(line);
		while (log.children.length > MAX_MESSAGES)
			log.removeChild(log.firstChild);
		if (atBottom) log.scrollTop = log.scrollHeight;
	}

	function appendMessage(author, name, fillContent) {
		var line = el('p', 'lounge-chat-message' + ((author === mId) ? ' is-self' : ''));
		el('span', 'lounge-chat-author', line).textContent = name;
		line.appendChild(document.createTextNode(' '));
		fillContent(el('span', 'lounge-chat-content', line));
		append(line);
	}

	function appendNotice(message) {
		var line = el('p', 'lounge-chat-notice');
		line.textContent = message;
		append(line);
		log.scrollTop = log.scrollHeight;
	}

	function receive(chat) {
		if (!chat || (!root && !build())) return;
		if (chat.id !== queueId) {
			reset();
			queueId = chat.id;
		}
		// asked before the log was emptied: it lacks the messages that were taken out
		if (chat.since > lastMsg) return;
		chat.messages.forEach(function(msg) {
			// an answer to two requests under way at once carries the same messages
			if (msg.id <= lastMsg) return;
			lastMsg = msg.id;
			received.push(msg);
			appendMessage(msg.author, msg.name, function(content) {
				// escaped by the server, which also makes the links
				content.innerHTML = msg.message;
			});
		});
		if (received.length > MAX_MESSAGES)
			received = received.slice(-MAX_MESSAGES);
		render();
	}

	function refresh() {
		var asked = target();
		post('lounge/chat.php', asked + '&lastmsg=' + lastMsg, function(data) {
			if (asked === target()) receive(data.chat);
		});
	}

	function onSubmit(e) {
		e.preventDefault();
		var message = input.value;
		if (!message.trim() || closed) return;
		input.value = '';
		var asked = target();
		post('lounge/chat.php', asked + '&lastmsg=' + lastMsg + '&msg=' + encodeURIComponent(message), function(data) {
			if (asked !== target()) return;
			if (!data.chat) {
				if (!input.value) input.value = message;
				if (resultKey) close();
				else appendNotice(text('Message not sent', 'Message non envoyé'));
				return;
			}
			receive(data.chat);
			showOutcome(data, message);
		});
	}

	function showOutcome(data, message) {
		var reason;
		switch (data.sent) {
			case -1: reason = text('inappropriate words', 'mots inappropriés'); break;
			case -2: reason = 'spam'; break;
			case -3: reason = text('too long', 'trop long'); break;
			// as in the game's chat, a muted player is not told
			case -4:
				appendMessage(mId, data.name, function(content) { content.textContent = message; });
				return;
		}
		if (reason)
			appendNotice(text('Message not sent (reason: ' + reason + ')', 'Message non envoyé (raison : ' + reason + ')'));
	}

	function setIgnoreListShown(shown) {
		ignoreList.hidden = !shown;
		ignoreButton.setAttribute('aria-expanded', shown ? 'true' : 'false');
	}

	function onIgnoreClick() {
		if (!ignoreList.hidden) {
			setIgnoreListShown(false);
			return;
		}
		var asked = target();
		post('lounge/chat.php', asked + '&players=1&lastmsg=' + lastMsg, function(data) {
			if (asked !== target()) return;
			ignoreList.innerHTML = '';
			el('p', 'lounge-chat-ignorehint', ignoreList).textContent = text('Hide the messages of:', 'Masquer les messages de :');
			(data.players || []).forEach(function(player) {
				var option = el('label', 'lounge-chat-ignoreplayer', ignoreList);
				el('span', 'lounge-chat-ignorename', option).textContent = player.name;
				var box = el('input', 'lounge-chat-ignoreswitch', option);
				box.type = 'checkbox';
				box.checked = player.ignored;
				box.addEventListener('change', function() { setIgnored(box, player.id); });
			});
			if (!data.players || !data.players.length)
				ignoreList.firstChild.textContent = text('Nobody else is here yet.', 'Il n\'y a personne d\'autre pour le moment.');
			setIgnoreListShown(true);
		});
	}

	function setIgnored(box, playerId) {
		box.disabled = true;
		xhr(box.checked ? 'ignore.php' : 'unignore.php', 'member=' + playerId, function(res) {
			if (+res !== 1) return false;
			box.disabled = false;
			// their messages leave the log, or come back to it
			reset();
			refresh();
			return true;
		});
	}

	function schedule(delay) {
		if (timer) clearTimeout(timer);
		timer = setTimeout(follow, delay);
	}

	function follow() {
		var asked = target();
		post('lounge/chat.php', asked + '&lastmsg=' + lastMsg, function(data) {
			if (!resultKey || (asked !== target())) return;
			if (!data.chat) {
				close();
				return;
			}
			receive(data.chat);
			schedule((isOpen && !document.hidden) ? POLL_INTERVAL_OPEN : POLL_INTERVAL_FOLDED);
		});
	}

	function close() {
		if (closed) return;
		closed = true;
		if (timer) clearTimeout(timer);
		// a mogi looked up long after it ended has no chat to show
		if (!queueId) return;
		appendNotice(text('This chat is now closed.', 'Ce chat est maintenant fermé.'));
		render();
	}

	document.addEventListener('click', function(e) {
		if (root && !ignoreList.hidden && !ignoreList.contains(e.target) && (e.target !== ignoreButton))
			setIgnoreListShown(false);
	});
	document.addEventListener('visibilitychange', function() {
		if (!document.hidden) render();
	});

	return {
		// what a poll has to say to be given the messages this page lacks
		pollParams: function() {
			return '&chat=' + queueId + '&lastmsg=' + lastMsg;
		},
		receive: receive,
		setQueue: function(id) {
			if (resultKey || (id === queueId) || (!root && !build())) return;
			reset();
			setIgnoreListShown(false);
			queueId = id;
			render();
		},
		showResults: function(key) {
			if ((resultKey === key) || (!root && !build())) return;
			resultKey = key;
			follow();
		},
		hide: function() {
			if (timer) clearTimeout(timer);
			resultKey = 0;
			queueId = 0;
			closed = false;
			reset();
			render();
		}
	};
})();
