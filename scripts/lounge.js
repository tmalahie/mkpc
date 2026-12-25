(function() {
	// Opened from a forum post's rank, the lounge sits in a small popup: whatever leads out of it
	// opens in a page of its own, and the popup stays on the lounge.
	var inPopup = !!window.opener && (window.name === 'mkpc-lounge');
	function isLoungeUrl(url) {
		var a = document.createElement('a');
		a.href = url;
		return (a.host === location.host) && /\/lounge\.php$/.test(a.pathname);
	}
	function navigate(url) {
		if (inPopup && !isLoungeUrl(url) && window.open(url, '_blank'))
			return;
		location.href = url;
	}
	if (inPopup) {
		document.addEventListener('click', function(e) {
			var link = e.target.closest ? e.target.closest('a[href]') : null;
			if (!link || /^(#|javascript:)/.test(link.getAttribute('href'))) return;
			if (link.target && (link.target !== '_top') && (link.target !== '_self')) return;
			if (!isLoungeUrl(link.href))
				link.target = '_blank';
		}, true);
	}

	if (typeof mId !== 'number') return;

	var lastErrorReport = 0;
	window.addEventListener('error', function(e) {
		var now = new Date().getTime();
		if (now - lastErrorReport < 10000) return;
		lastErrorReport = now;
		var stack = (e.error && e.error.stack) ? e.error.stack : (e.message +' at '+ e.filename +':'+ e.lineno);
		xhr('logGameCrash.php', 'error='+ encodeURIComponent('[lounge] '+ stack), function() { return true; });
	});

	var POLL_INTERVAL_TIERS = 5000;
	var POLL_INTERVAL_WAITING = 3000;

	var view = 'tiers';
	// the lineup on screen, out of every one the player is waiting in
	var currentQueue = null;
	var myQueues = [];
	var openTiers = [];
	var seenQueues = {};
	var lastPlayerState = null;
	var pollTimer = null;
	var pollId = 0;
	var actionInFlight = false;
	// Kept out of the DOM so a poll-driven re-render does not wipe a pending choice.

	var announcedStatus = null;
	var unloadGuarded = false;
	var announcedConfirm = false;
	// Set once this client has seen the recap - what the lineup settled on, before the room
	// opens. Someone who opens the lounge to find their mogi already running has not, and is
	// most likely late for it, so they get told it is on and sent straight there instead.
	var sawRecap = false;
	var announcedStart = false;
	var leavingForRoom = false;

	function toLanguage(en, fr) {
		return language ? en : fr;
	}

	function $(id) {
		return document.getElementById(id);
	}

	function postJSON(endpoint, body, cb) {
		xhr(endpoint, body, function(res) {
			var data;
			try { data = JSON.parse(res); }
			catch (e) { return false; }
			cb(data);
			return true;
		});
	}

	function setupTabs() {
		var tabs = document.querySelectorAll('.lounge-tab');
		// Joining needs a character, and the only place to pick one is the game itself. So on
		// the standalone page - reached from the home page's leaderboard link - Queue Up is the
		// way back into online.php rather than a tier list nobody could join from. Only when it
		// would show that tier list: a player already queued, or reading their results, opened
		// this page to see exactly that, and sending them to the game would drop them out of it.
		var inGame = (window.top !== window.self);
		for (var i = 0; i < tabs.length; i++) {
			if (tabs[i].tagName.toLowerCase() === 'a') continue;
			tabs[i].addEventListener('click', onTabClick);
		}
		function onTabClick() {
			var target = this.getAttribute('data-tab');
			if ((target === 'queueup') && !inGame && (view === 'tiers')) {
				navigate('ranked.php');
				return;
			}
			activateLoungeTab(target);
			if (target === 'leaderboard')
				loadLeaderboard();
		}

		var requested = (location.search.match(/[?&]tab=([a-z]+)/) || [])[1];
		if (requested) {
			for (var k = 0; k < tabs.length; k++) {
				if (tabs[k].getAttribute('data-tab') === requested) {
					onTabClick.call(tabs[k]);
					break;
				}
			}
		}
	}

	function activateLoungeTab(target) {
		var tabs = document.querySelectorAll('.lounge-tab');
		var panels = document.querySelectorAll('.lounge-tabpanel');
		for (var i = 0; i < tabs.length; i++)
			tabs[i].classList.toggle('is-active', tabs[i].getAttribute('data-tab') === target);
		for (var j = 0; j < panels.length; j++)
			panels[j].classList.toggle('is-active', panels[j].getAttribute('data-panel') === target);
	}

	function renderPlayerStrip(player) {
		var strip = $('lounge-playerstrip');
		if (!strip) return;
		strip.innerHTML = '';

		if (player.rank) {
			var rankBadge = document.createElement('span');
			rankBadge.className = 'lounge-stat';
			rankBadge.innerHTML = '<span class="lounge-stat-label">'+ toLanguage('Rank','Rang') +'</span>';
			rankBadge.appendChild(rankChip(player.rank));
			strip.appendChild(rankBadge);
		}

		var mmrLabel = document.createElement('span');
		mmrLabel.className = 'lounge-stat';
		mmrLabel.innerHTML = '<span class="lounge-stat-label">MMR</span> <span class="lounge-stat-value">'+ player.mmr +'</span>';
		strip.appendChild(mmrLabel);

		var gamesLabel = document.createElement('span');
		gamesLabel.className = 'lounge-stat';
		gamesLabel.innerHTML = '<span class="lounge-stat-label">'+ toLanguage('Games','Parties') +'</span> <span class="lounge-stat-value">'+ player.games +'</span>';
		strip.appendChild(gamesLabel);

		if (player.strikes > 0) {
			var strikesLabel = document.createElement('span');
			strikesLabel.className = 'lounge-stat lounge-stat--warn';
			strikesLabel.innerHTML = '<span class="lounge-stat-label">Strikes</span> <span class="lounge-stat-value">'+ player.strikes +'</span>';
			strip.appendChild(strikesLabel);
		}

		if (player.banned_until) {
			var ban = document.createElement('span');
			ban.className = 'lounge-stat lounge-stat--ban';
			ban.textContent = player.banned_permanently
				? toLanguage('Banned permanently', 'Banni définitivement')
				: toLanguage('Banned until ', 'Banni jusqu\'au ') + player.banned_until;
			strip.appendChild(ban);
		}
	}

	function rankLabel(rank) {
		if (!rank) return '';
		return rank.label;
	}

	// The ladder's own rank colours run from near-black (Master) to near-white (Silver), so
	// none of them can be ink on the page: the colour is the chip, and the label on it is
	// black or white depending on how dark the chip is.
	function rankChip(rank, move) {
		var chip = document.createElement('span');
		chip.className = 'lounge-rank';
		chip.textContent = ((move > 0) ? '\u25B2\xA0' : (move < 0) ? '\u25BC\xA0' : '') + rankLabel(rank);
		if (!rank || !rank.color) return chip;
		chip.style.backgroundColor = rank.color;
		var hex = rank.color.replace('#', '');
		if (hex.length === 3)
			hex = hex.charAt(0) + hex.charAt(0) + hex.charAt(1) + hex.charAt(1) + hex.charAt(2) + hex.charAt(2);
		var rgb = parseInt(hex, 16);
		var luma = 0.299 * ((rgb >> 16) & 255) + 0.587 * ((rgb >> 8) & 255) + 0.114 * (rgb & 255);
		chip.style.color = (luma > 150) ? '#000' : '#fff';
		return chip;
	}

	var LB_TOP_PLAYERS = 20;
	var LB_RECENT_MATCHES = 10;
	var LB_ALL_PLAYERS = 500;
	var LB_ALL_MATCHES = 100;

	// The game's own team colours, so a table read after the mogi names the same sides the
	// player just raced against. mk.js's light variants: the primaries are ink on a dark page.
	var LB_TEAM_COLORS = ['#69f', '#f96', '#9f6', '#ff7', '#fa4', '#f8f'];

	function lbContainer() {
		return $('lounge-leaderboard');
	}

	function lbBar(en, fr) {
		var bar = $('lounge-lb-bar');
		if (bar) bar.textContent = toLanguage(en, fr);
	}

	function lbLoading() {
		var container = lbContainer();
		if (!container) return null;
		container.innerHTML = '';
		var loading = document.createElement('span');
		loading.className = 'lounge-loading';
		loading.textContent = toLanguage('Loading...', 'Chargement...');
		container.appendChild(loading);
		return container;
	}

	function lbEmpty(container, en, fr) {
		var empty = document.createElement('p');
		empty.className = 'lounge-empty';
		empty.textContent = toLanguage(en, fr);
		container.appendChild(empty);
	}

	function lbCell(tag, className, content) {
		var el = document.createElement(tag);
		if (className) el.className = className;
		if (content === null || content === undefined) el.textContent = '–';
		else if (typeof content === 'object') el.appendChild(content);
		else el.textContent = content;
		return el;
	}

	function lbRow(className, cells) {
		var tr = document.createElement('tr');
		if (className) tr.className = className;
		for (var i = 0; i < cells.length; i++)
			tr.appendChild(cells[i]);
		return tr;
	}

	function lbTable(className, headings) {
		var table = document.createElement('table');
		table.className = className;
		if (!headings) return table;
		var head = document.createElement('tr');
		for (var i = 0; i < headings.length; i++)
			head.appendChild(lbCell('th', headings[i].className, headings[i].label));
		table.appendChild(head);
		return table;
	}

	// Every view has an address of its own. A page rather than a redraw: a mogi can be pasted
	// into the Discord, and the browser's own Back button steps through the leaderboard
	// instead of leaving the lounge altogether.
	function lbUrl(params) {
		var kept = [];
		var query = location.search.replace(/^\?/, '');
		var parts = query ? query.split('&') : [];
		for (var i = 0; i < parts.length; i++) {
			var name = parts[i].split('=')[0];
			// which view is open is what this link sets; perso and key belong to the player's
			// own session in here and have to survive the trip
			if ((name !== 'tab') && (name !== 'view') && (name !== 'player') && (name !== 'match'))
				kept.push(parts[i]);
		}
		kept.push('tab=leaderboard');
		for (var key in params) {
			if (params.hasOwnProperty(key))
				kept.push(key + '=' + encodeURIComponent(params[key]));
		}
		return 'lounge.php?' + kept.join('&');
	}

	function lbLink(className, label, href) {
		var link = document.createElement('a');
		link.className = className;
		link.href = href;
		link.textContent = label;
		return link;
	}

	function lbCard(titleEn, titleFr, viewAll) {
		var card = document.createElement('div');
		card.className = 'lounge-lb-card';
		var head = document.createElement('div');
		head.className = 'lounge-lb-cardhead';
		var title = document.createElement('h3');
		title.textContent = toLanguage(titleEn, titleFr);
		head.appendChild(title);
		if (viewAll)
			head.appendChild(lbLink('lounge-lb-viewall', toLanguage('View all', 'Tout voir'), viewAll));
		card.appendChild(head);
		return card;
	}

	function lbBack(en, fr) {
		return lbLink('lounge-lb-back', '‹ ' + toLanguage(en, fr), lbUrl({}));
	}

	// Coarse on purpose: these read "when was this", not "how long exactly". Seconds come from
	// the server, so a clock that disagrees with it cannot turn a fresh mogi into a future one.
	function timeAgo(seconds) {
		if ((seconds === null) || (seconds === undefined)) return '';
		if (seconds < 60) return toLanguage('now', 'à l\'instant');
		var minutes = Math.floor(seconds / 60);
		if (minutes < 60) return minutes + toLanguage('min', 'min');
		var hours = Math.floor(minutes / 60);
		if (hours < 24) return hours + toLanguage('h', 'h');
		var days = Math.floor(hours / 24);
		if (days < 31) return days + toLanguage('d', 'j');
		var months = Math.floor(days / 30);
		if (months < 12) return months + toLanguage('mo', 'mois');
		return Math.floor(days / 365) + toLanguage('y', 'an');
	}

	function ratio(part, whole) {
		if (!whole) return null;
		return (Math.round(1000 * part / whole) / 10) + '%';
	}

	function signed(value) {
		if ((value === null) || (value === undefined)) return null;
		return (value > 0 ? '+' : '') + value;
	}

	// Green up, red down: the one piece of Lorenzi's colouring the staff asked for by name.
	function deltaEl(value) {
		var span = document.createElement('span');
		if ((value === null) || (value === undefined)) {
			span.className = 'lounge-lb-pending';
			span.textContent = toLanguage('pending', 'en attente');
			return span;
		}
		span.className = 'lounge-delta ' + ((value > 0) ? 'is-up' : ((value < 0) ? 'is-down' : 'is-flat'));
		span.textContent = signed(value);
		return span;
	}

	function arrowEl(value) {
		var span = document.createElement('span');
		span.className = 'lounge-arrow ' + ((value > 0) ? 'is-up' : ((value < 0) ? 'is-down' : 'is-flat'));
		span.textContent = (value > 0) ? '▲' : ((value < 0) ? '▼' : '—');
		return span;
	}

	function placeEl(place) {
		return (place === null) ? '–' : ('#' + place);
	}

	function playerLink(player) {
		return lbLink('lounge-lb-playerlink', player.name, lbUrl({ player: player.id }));
	}

	// Same convention as the site's other leaderboards: the file may not exist for every code,
	// so a missing flag takes itself out rather than leaving a broken image beside a name.
	function flagEl(country) {
		var flag = document.createElement('img');
		flag.className = 'lounge-flag';
		flag.src = 'images/flags/' + country + '.png';
		flag.alt = country;
		flag.addEventListener('error', function() { this.style.display = 'none'; });
		return flag;
	}

	function playerNameEl(player) {
		var wrap = document.createElement('span');
		wrap.className = 'lounge-playername';
		if (player.country) wrap.appendChild(flagEl(player.country));
		wrap.appendChild(playerLink(player));
		return wrap;
	}

	// Sides are numbered by where they finished, which is how the staff read a results post.
	function teamName(index) {
		return toLanguage('Team ', 'Équipe ') + (index + 1);
	}

	function matchScoreChips(match) {
		var wrap = document.createElement('span');
		wrap.className = 'lounge-matchchips';
		if (!match.teams.length) {
			var chip = document.createElement('span');
			chip.className = 'lounge-matchchip';
			chip.appendChild(lbCell('span', 'lounge-matchchip-mode', match.mode));
			chip.appendChild(lbCell('span', 'lounge-matchchip-score', match.total));
			wrap.appendChild(chip);
			return wrap;
		}
		for (var i = 0; i < match.teams.length; i++) {
			var team = match.teams[i];
			var teamChip = document.createElement('span');
			teamChip.className = 'lounge-matchchip is-team';
			teamChip.style.borderColor = LB_TEAM_COLORS[team.team % LB_TEAM_COLORS.length];
			teamChip.appendChild(lbCell('span', 'lounge-matchchip-mode', teamName(i)));
			teamChip.appendChild(lbCell('span', 'lounge-matchchip-score', team.score));
			wrap.appendChild(teamChip);
		}
		return wrap;
	}

	function matchTitle(match) {
		if (match.number) return toLanguage('Match #', 'Mogi n°') + match.number;
		return match.cancelled_reason ? toLanguage('Voided mogi', 'Mogi annulé') : 'Mogi';
	}

	function matchListEl(matches, me, showMine) {
		var list = document.createElement('table');
		list.className = 'lounge-matchlist';
		for (var i = 0; i < matches.length; i++) {
			var match = matches[i];
			var href = lbUrl({ match: match.id });
			var voided = !!match.cancelled_reason;
			var cells = [
				lbCell('td', 'lounge-match-id', lbLink('lounge-match-link', voided ? toLanguage('Voided', 'Annulé') : ('#' + match.number), href)),
				lbCell('td', 'lounge-match-chips', voided ? voidedChip(match.cancelled_reason) : matchScoreChips(match))
			];
			if (showMine) {
				var mine = null;
				for (var j = 0; j < match.players.length; j++) {
					if (match.players[j].id === me) mine = match.players[j];
				}
				cells.push(lbCell('td', 'lounge-match-mine', mine ? (voided ? voidedChargeEl(mine) : deltaEl(mine.mmr_delta)) : null));
				cells.push(lbCell('td', 'lounge-match-mmr', mine ? mine.mmr_after : null));
				cells.push(lbCell('td', 'lounge-match-place', mine ? placeEl(mine.place_after) : null));
			}
			cells.push(lbCell('td', 'lounge-match-ago', timeAgo(match.ended_ago)));
			var line = lbRow('lounge-match-row' + (voided ? ' is-voided' : ''), cells);
			// the whole line follows its own link, so the id does not have to be hit exactly
			line.setAttribute('data-href', href);
			line.addEventListener('click', onMatchRowClick);
			list.appendChild(line);
		}
		return list;
	}

	function voidedChip(reason) {
		var chip = document.createElement('span');
		chip.className = 'lounge-matchchip is-voided';
		chip.appendChild(lbCell('span', 'lounge-matchchip-mode', voidedShortLabel(reason)));
		return chip;
	}

	function voidedShortLabel(reason) {
		if (reason === 'no_show') return toLanguage('Lineup never turned up', 'Joueurs absents');
		if (reason === 'too_many_bots') return toLanguage('Too many players left', 'Trop de départs');
		if (reason === 'room_failed') return toLanguage('Room failed to start', 'Salle jamais lancée');
		return toLanguage('Abandoned', 'Abandonné');
	}

	// What a voided mogi cost a player: a voided mogi rates nobody, so it is no change at all
	// unless they were one of the players who got it voided.
	function voidedChargeEl(player) {
		var wrap = document.createElement('span');
		wrap.className = 'lounge-voided-charge';
		wrap.appendChild(deltaEl(player.mmr_delta === null ? 0 : player.mmr_delta));
		var notes = chargeNotes(player.charge);
		if (notes.length) {
			var note = lbCell('span', 'lounge-voided-note', notes.join(', '));
			wrap.appendChild(note);
		}
		wrap.title = (player.id === mId) ? chargeSummary(player.charge, player.mmr_delta) : chargeDescription(player.charge);
		return wrap;
	}

	function strikeReasonLabel(reason) {
		if (reason === 'no_show') return toLanguage('did not join', 'pas venu');
		if (reason === 'disconnect') return toLanguage('left the mogi', 'a quitté le mogi');
		if (reason === 'afk') return toLanguage('inactive in the lineup', 'inactif dans le lobby');
		if (reason === 'staff') return toLanguage('given by a moderator', 'donné par un modérateur');
		return reason;
	}

	function rankedBanText(until, permanent) {
		return permanent
			? toLanguage('You are permanently banned from ranked.', 'Vous êtes banni définitivement du classé.')
			: toLanguage('You are banned from ranked until ', 'Vous êtes banni du classé jusqu\'au ') + (until || '');
	}

	function strikeCountLabel(charge) {
		return (charge.strikes > 1) ? (charge.strikes + ' strikes') : 'strike';
	}

	function chargeNotes(charge) {
		var notes = [];
		if (!charge) return notes;
		if ((charge.penalty < 0) && charge.refunded)
			notes.push(toLanguage('refunded', 'remboursé'));
		if (charge.strike)
			notes.push(charge.strike_waived ? toLanguage(strikeCountLabel(charge) + ' lifted', strikeCountLabel(charge) + ' retiré' + ((charge.strikes > 1) ? 's' : '')) : strikeCountLabel(charge));
		return notes;
	}

	// The same, read by someone else on a player's public page.
	function chargeDescription(charge) {
		var parts = [];
		if (charge && (charge.penalty < 0))
			parts.push(charge.penalty + ' MMR' + (charge.refunded ? toLanguage(', refunded by a moderator', ', remboursé par un modérateur') : ''));
		if (charge && charge.strike)
			parts.push(strikeCountLabel(charge) + ' (' + strikeReasonLabel(charge.strike) + ')'
				+ (charge.strike_waived ? toLanguage(', lifted by a moderator', ', retiré par un modérateur') : ''));
		return parts.length ? parts.join(' — ') : toLanguage('No penalty', 'Aucune pénalité');
	}

	// `delta` is what the rating actually moved, which the floor can make less than the penalty
	function chargeSummary(charge, delta) {
		var parts = [];
		if (charge && (charge.penalty < 0)) {
			var lost = ((delta === null) || (delta === undefined)) ? -charge.penalty : -delta;
			parts.push(charge.refunded
				? toLanguage('the ' + charge.penalty + ' MMR penalty was refunded by a moderator', 'la pénalité de ' + charge.penalty + ' MMR a été remboursée par un modérateur')
				: toLanguage('you lost ' + lost + ' MMR', 'vous avez perdu ' + lost + ' MMR'));
		}
		if (charge && charge.strike) {
			parts.push(charge.strike_waived
				? ((charge.strikes > 1)
					? toLanguage('your ' + charge.strikes + ' strikes were lifted by a moderator', 'vos ' + charge.strikes + ' strikes ont été retirés par un modérateur')
					: toLanguage('your strike was lifted by a moderator', 'votre strike a été retiré par un modérateur'))
				: ((charge.strikes > 1)
					? toLanguage('you got ' + charge.strikes + ' strikes (' + strikeReasonLabel(charge.strike) + ')', 'vous avez reçu ' + charge.strikes + ' strikes (' + strikeReasonLabel(charge.strike) + ')')
					: toLanguage('you got a strike (' + strikeReasonLabel(charge.strike) + ')', 'vous avez reçu un strike (' + strikeReasonLabel(charge.strike) + ')')));
		}
		if (!parts.length)
			return toLanguage('No impact on your MMR or strike count.', 'Aucun impact sur votre MMR ou votre compteur de strikes.');
		var text = parts.join(toLanguage(' and ', ' et '));
		return text.charAt(0).toUpperCase() + text.slice(1) + '.';
	}

	function onMatchRowClick(e) {
		// the link in the row does its own navigating, modifier clicks included
		if (e.target.tagName.toLowerCase() === 'a') return;
		navigate(this.getAttribute('data-href'));
	}

	function topPlayersTable(players, me) {
		var table = lbTable('lounge-leaderboard-table', [
			{ className: 'lounge-lb-place', label: toLanguage('Place', 'Place') },
			{ className: 'lounge-lb-name', label: toLanguage('Player', 'Joueur') },
			{ className: 'lounge-lb-mmr', label: 'MMR' },
			{ className: 'lounge-lb-rank', label: toLanguage('Rank', 'Rang') }
		]);
		for (var i = 0; i < players.length; i++) {
			var p = players[i];
			table.appendChild(lbRow(
				'lounge-leaderboard-row' + ((p.id === me) ? ' is-self' : ''),
				[
					lbCell('td', 'lounge-lb-place', p.place),
					lbCell('td', 'lounge-lb-name', playerLink(p)),
					lbCell('td', 'lounge-lb-mmr', p.mmr),
					lbCell('td', 'lounge-lb-rank', p.rank ? rankChip(p.rank) : null)
				]
			));
		}
		return table;
	}

	function liveMatchPlayers(match) {
		var wrap = document.createElement('span');
		wrap.className = 'lounge-live-players';
		var team = undefined;
		for (var i = 0; i < match.players.length; i++) {
			var player = match.players[i];
			if ((player.team !== null) && (player.team !== team)) {
				team = player.team;
				var teamEl = document.createElement('span');
				teamEl.className = 'lounge-live-team';
				teamEl.style.borderColor = LB_TEAM_COLORS[team % LB_TEAM_COLORS.length];
				wrap.appendChild(teamEl);
			}
			var target = (player.team !== null) ? wrap.lastChild : wrap;
			target.appendChild(playerLink(player));
		}
		return wrap;
	}

	function liveMatchListEl(matches, me, multicupId) {
		var list = document.createElement('table');
		list.className = 'lounge-matchlist lounge-livelist';
		for (var i = 0; i < matches.length; i++) {
			var match = matches[i];
			var mine = false;
			for (var j = 0; j < match.players.length; j++) {
				if (match.players[j].id === me) mine = true;
			}
			var watch = lbLink('lounge-live-watch',
				mine ? toLanguage('Back to it', 'Y retourner') : toLanguage('Watch', 'Regarder'),
				'online.php?mid=' + multicupId + '&ranked&key=' + match.key);
			watch.target = '_top';
			var race = Math.min(match.race + 1, match.races);
			list.appendChild(lbRow('lounge-match-row', [
				lbCell('td', 'lounge-live-mode', match.tier_label + ' · ' + match.mode),
				lbCell('td', 'lounge-live-race', toLanguage('Race ', 'Course ') + race + '/' + match.races),
				lbCell('td', 'lounge-live-players-cell', liveMatchPlayers(match)),
				lbCell('td', 'lounge-live-action', watch)
			]));
		}
		return list;
	}

	function liveMatchCard(matches, me, multicupId) {
		var card = lbCard('Live now', 'En cours');
		card.className += ' lounge-lb-live';
		card.appendChild(liveMatchListEl(matches, me, multicupId));
		return card;
	}

	function showLoungeOverview() {
		var container = lbLoading();
		if (!container) return;
		lbBar('Season leaderboard', 'Classement de la saison');
		var split = document.createElement('div');
		split.className = 'lounge-lb-split';
		var playersCard = lbCard('Top players', 'Meilleurs joueurs', lbUrl({ view: 'players' }));
		var matchesCard = lbCard('Recent matches', 'Derniers mogis', lbUrl({ view: 'matches' }));
		split.appendChild(playersCard);
		split.appendChild(matchesCard);
		container.innerHTML = '';
		container.appendChild(split);

		postJSON('lounge/leaderboard.php', 'limit=' + LB_TOP_PLAYERS, function(data) {
			if (!data || data.error || !data.players) return;
			if (!data.players.length) {
				lbEmpty(playersCard,
					'No mogi has been played yet this season.',
					'Aucun mogi n\'a encore été joué cette saison.');
				return;
			}
			playersCard.appendChild(topPlayersTable(data.players, data.me));
		});
		postJSON('lounge/matches.php', 'limit=' + LB_RECENT_MATCHES, function(data) {
			if (!data || data.error || !data.matches) return;
			if (data.live && data.live.length)
				container.insertBefore(liveMatchCard(data.live, data.me, data.multicup_id), split);
			if (data.can_edit)
				matchesCard.firstChild.appendChild(editButton(toLanguage('Add a table', 'Ajouter un tableau'), function() {
					location.href = lbUrl({ view: 'newtable' });
				}));
			if (!data.matches.length) {
				lbEmpty(matchesCard, 'No mogi yet.', 'Aucun mogi pour le moment.');
				return;
			}
			matchesCard.appendChild(matchListEl(data.matches, data.me, false));
		});
	}

	// Every column the staff kept off Lorenzi's table, in their order. "Avg Rating Gain" and
	// "Total Points" are the two they struck out: they are not computed here either. The
	// columns with a page are shown a page at a time beside the ones without, so the table
	// fits without a scrollbar that would end up far below the top of a long ladder.
	function statsColumns() {
		return [
			{ en: 'Ranking', fr: 'Rang', className: 'lounge-lb-place',
				value: function(p) { return placeEl(p.place); } },
			{ en: 'Name', fr: 'Nom', className: 'lounge-lb-name',
				value: function(p) { return playerLink(p); } },
			{ en: 'Rating', fr: 'MMR', className: 'lounge-lb-mmr is-strong',
				value: function(p) { return p.mmr; } },
			{ en: 'Tier', fr: 'Tier', className: 'lounge-lb-rank',
				value: function(p) { return p.rank ? rankChip(p.rank) : null; } },
			{ page: 1, en: 'Matches Played', fr: 'Mogis joués', className: 'lounge-lb-num',
				value: function(p) { return p.games; } },
			{ page: 1, en: 'Wins', fr: 'Victoires', className: 'lounge-lb-num is-up',
				value: function(p) { return p.wins; } },
			{ page: 1, en: 'Losses', fr: 'Défaites', className: 'lounge-lb-num is-down',
				value: function(p) { return p.games - p.wins; } },
			{ page: 1, en: 'Win Ratio', fr: 'Ratio', className: 'lounge-lb-num',
				value: function(p) { return ratio(p.wins, p.games); } },
			{ page: 2, en: 'Best Ranking', fr: 'Meilleur rang', className: 'lounge-lb-num',
				value: function(p) { return p.stats ? placeEl(p.stats.best_place) : null; } },
			{ page: 2, en: 'Worst Ranking', fr: 'Pire rang', className: 'lounge-lb-num',
				value: function(p) { return p.stats ? placeEl(p.stats.worst_place) : null; } },
			{ page: 2, en: 'Max Rating', fr: 'MMR max', className: 'lounge-lb-num',
				value: function(p) { return p.stats ? p.stats.max_mmr : p.peak_mmr; } },
			{ page: 2, en: 'Min Rating', fr: 'MMR min', className: 'lounge-lb-num',
				value: function(p) { return p.stats ? p.stats.min_mmr : null; } },
			{ page: 3, en: 'Max Rating Gain', fr: 'Meilleur gain', className: 'lounge-lb-num is-up',
				value: function(p) { return p.stats ? signed(p.stats.max_gain) : null; } },
			{ page: 3, en: 'Max Rating Loss', fr: 'Pire perte', className: 'lounge-lb-num is-down',
				value: function(p) { return p.stats ? signed(p.stats.max_loss) : null; } },
			{ page: 3, en: 'Top Score', fr: 'Meilleur score', className: 'lounge-lb-num',
				value: function(p) { return p.stats ? p.stats.max_score : null; } },
			{ page: 3, en: 'Avg Score', fr: 'Score moyen', className: 'lounge-lb-num',
				value: function(p) { return p.avg_score; } },
			{ page: 3, en: 'Last Played', fr: 'Dernier mogi', className: 'lounge-lb-num',
				value: function(p) { return p.stats ? timeAgo(p.stats.last_played_ago) : null; } }
		];
	}

	function statsColumnClass(column) {
		return column.className + (column.page ? (' lounge-lb-page' + column.page) : '');
	}

	var LB_STATS_PAGES = 3;

	function statsPager(table) {
		var page = 1;
		var wrap = document.createElement('span');
		wrap.className = 'lounge-lb-pagerbuttons';
		var button = function(label, titleEn, titleFr, step) {
			var b = document.createElement('button');
			b.type = 'button';
			b.className = 'lounge-lb-pagerbutton';
			b.textContent = label;
			b.title = toLanguage(titleEn, titleFr);
			b.setAttribute('aria-label', b.title);
			b.addEventListener('click', function() { showPage(page + step); });
			wrap.appendChild(b);
			return b;
		};
		var previous = button('‹', 'Previous stats', 'Stats précédentes', -1);
		var next = button('›', 'More stats', 'Plus de stats', 1);
		var showPage = function(target) {
			page = Math.min(Math.max(target, 1), LB_STATS_PAGES);
			table.className = table.className.replace(/ is-page\d/, '') + ' is-page' + page;
			previous.disabled = (page === 1);
			next.disabled = (page === LB_STATS_PAGES);
		};
		showPage(1);
		return lbCell('th', 'lounge-lb-pager', wrap);
	}

	function showLoungePlayers() {
		var container = lbLoading();
		if (!container) return;
		lbBar('Season standings', 'Classement complet');
		postJSON('lounge/leaderboard.php', 'limit=' + LB_ALL_PLAYERS + '&full=1', function(data) {
			if (!data || data.error || !data.players) return;
			container.innerHTML = '';
			container.appendChild(lbBack('Back to the leaderboard', 'Retour au classement'));
			if (!data.players.length) {
				lbEmpty(container,
					'No mogi has been played yet this season.',
					'Aucun mogi n\'a encore été joué cette saison.');
				return;
			}
			var columns = statsColumns();
			var headings = [];
			for (var c = 0; c < columns.length; c++)
				headings.push({ className: statsColumnClass(columns[c]), label: toLanguage(columns[c].en, columns[c].fr) });
			var table = lbTable('lounge-leaderboard-table lounge-lb-stats is-page1', headings);
			table.firstChild.appendChild(statsPager(table));
			for (var i = 0; i < data.players.length; i++) {
				var cells = [];
				for (var j = 0; j < columns.length; j++)
					cells.push(lbCell('td', statsColumnClass(columns[j]), columns[j].value(data.players[i])));
				cells.push(lbCell('td', 'lounge-lb-pager', ''));
				table.appendChild(lbRow(
					'lounge-leaderboard-row' + ((data.players[i].id === data.me) ? ' is-self' : ''),
					cells
				));
			}
			var scroller = document.createElement('div');
			scroller.className = 'lounge-lb-scroll';
			scroller.appendChild(table);
			container.appendChild(scroller);
		});
	}

	function showLoungeMatches() {
		var container = lbLoading();
		if (!container) return;
		lbBar('Recent matches', 'Derniers mogis');
		postJSON('lounge/matches.php', 'limit=' + LB_ALL_MATCHES, function(data) {
			if (!data || data.error || !data.matches) return;
			container.innerHTML = '';
			container.appendChild(lbBack('Back to the leaderboard', 'Retour au classement'));
			if (!data.matches.length) {
				lbEmpty(container, 'No mogi yet.', 'Aucun mogi pour le moment.');
				return;
			}
			container.appendChild(matchListEl(data.matches, data.me, false));
		});
	}

	function statLine(labelEn, labelFr, value) {
		var line = document.createElement('div');
		line.className = 'lounge-profile-stat';
		line.appendChild(lbCell('span', 'lounge-profile-statlabel', toLanguage(labelEn, labelFr)));
		line.appendChild(lbCell('span', 'lounge-profile-statvalue', value));
		return line;
	}

	// The rating history, drawn over the rank bands it crossed - which is what makes a climb
	// read as a climb rather than as a line going up. Ranks come down highest-first.
	function historyChart(history, ranks) {
		var width = 600, height = 150;
		var low = history[0], high = history[0];
		for (var i = 1; i < history.length; i++) {
			if (history[i] < low) low = history[i];
			if (history[i] > high) high = history[i];
		}
		var pad = Math.max(40, Math.round((high - low) * 0.15));
		low -= pad;
		high += pad;
		var span = (high - low) || 1;
		function y(value) {
			return Math.round(1000 * (height * (high - value) / span)) / 1000;
		}

		var svgNS = 'http://www.w3.org/2000/svg';
		var svg = document.createElementNS(svgNS, 'svg');
		svg.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
		svg.setAttribute('preserveAspectRatio', 'none');
		svg.setAttribute('class', 'lounge-profile-chart');

		for (var r = 0; r < ranks.length; r++) {
			var top = (r === 0) ? high : ranks[r - 1].min_mmr;
			var bottom = ranks[r].min_mmr;
			if ((bottom >= high) || (top <= low)) continue;
			var band = document.createElementNS(svgNS, 'rect');
			band.setAttribute('x', 0);
			band.setAttribute('width', width);
			band.setAttribute('y', y(Math.min(top, high)));
			band.setAttribute('height', Math.max(0, y(Math.max(bottom, low)) - y(Math.min(top, high))));
			band.setAttribute('fill', ranks[r].color);
			band.setAttribute('opacity', '0.35');
			svg.appendChild(band);
		}

		var points = [];
		for (var p = 0; p < history.length; p++) {
			var x = (history.length > 1) ? Math.round(1000 * width * p / (history.length - 1)) / 1000 : 0;
			points.push(x + ',' + y(history[p]));
		}
		var line = document.createElementNS(svgNS, 'polyline');
		line.setAttribute('points', points.join(' '));
		line.setAttribute('fill', 'none');
		line.setAttribute('stroke', '#FFF');
		line.setAttribute('stroke-width', '2');
		line.setAttribute('vector-effect', 'non-scaling-stroke');
		svg.appendChild(line);

		var wrap = document.createElement('div');
		wrap.className = 'lounge-profile-chartbox';
		wrap.appendChild(svg);
		wrap.appendChild(lbCell('span', 'lounge-profile-charttop', high - pad));
		wrap.appendChild(lbCell('span', 'lounge-profile-chartbottom', low + pad));
		return wrap;
	}

	function showLoungePlayer(playerId) {
		var container = lbLoading();
		if (!container) return;
		postJSON('lounge/player.php', 'player=' + encodeURIComponent(playerId), function(data) {
			if (!data || data.error) return;
			container.innerHTML = '';
			container.appendChild(lbBack('Back to the leaderboard', 'Retour au classement'));
			if (!data.player) {
				lbBar('Player stats', 'Statistiques du joueur');
				lbEmpty(container,
					'This player has not played a ranked mogi this season.',
					'Ce joueur n\'a pas joué de mogi classé cette saison.');
				return;
			}
			var player = data.player;
			lbBar('Player stats', 'Statistiques du joueur');

			var head = document.createElement('div');
			head.className = 'lounge-profile-head';
			head.appendChild(lbCell('h2', 'lounge-profile-name', player.name));
			if (player.rank) head.appendChild(rankChip(player.rank));
			container.appendChild(head);

			var stats = player.stats;
			var grid = document.createElement('div');
			grid.className = 'lounge-profile-grid';
			grid.appendChild(statLine('Rating', 'MMR', player.mmr));
			grid.appendChild(statLine('Ranking', 'Rang',
				placeEl(player.place) + toLanguage(' of ', ' sur ') + player.ladder_size));
			grid.appendChild(statLine('Best / worst', 'Meilleur / pire',
				stats ? (placeEl(stats.best_place) + ' / ' + placeEl(stats.worst_place)) : null));
			grid.appendChild(statLine('Max / min rating', 'MMR max / min',
				stats ? (stats.max_mmr + ' / ' + stats.min_mmr) : null));
			grid.appendChild(statLine('Initial rating', 'MMR de départ', player.initial_mmr));
			grid.appendChild(statLine('Matches played', 'Mogis joués', player.games));
			grid.appendChild(statLine('Wins / losses', 'Victoires / défaites',
				player.wins + ' / ' + (player.games - player.wins)));
			grid.appendChild(statLine('Win ratio', 'Ratio', ratio(player.wins, player.games)));
			grid.appendChild(statLine('Max gain / loss', 'Gain / perte max',
				stats ? (signed(stats.max_gain) + ' / ' + signed(stats.max_loss)) : null));
			grid.appendChild(statLine('Points', 'Points', player.total_score));
			grid.appendChild(statLine('Top score', 'Meilleur score', stats ? stats.max_score : null));
			grid.appendChild(statLine('Avg score', 'Score moyen', player.avg_score));
			grid.appendChild(statLine('Last played', 'Dernier mogi', stats ? timeAgo(stats.last_played_ago) : null));
			grid.appendChild(statLine('First played', 'Premier mogi', stats ? timeAgo(stats.first_played_ago) : null));
			container.appendChild(grid);

			if (player.history.length > 1 && data.ranks)
				container.appendChild(historyChart(player.history, data.ranks));

			if (player.matches.length) {
				var card = lbCard('Matches played', 'Mogis joués', null);
				card.appendChild(matchListEl(player.matches, player.id, true));
				container.appendChild(card);
			}
		});
	}

	function showLoungeMatch(matchId) {
		var container = lbLoading();
		if (!container) return;
		postJSON('lounge/match.php', 'match=' + encodeURIComponent(matchId), function(data) {
			if (!data || data.error) return;
			container.innerHTML = '';
			container.appendChild(lbBack('Back to the leaderboard', 'Retour au classement'));
			if (!data.match) {
				lbBar('Mogi results', 'Résultats du mogi');
				lbEmpty(container, 'This mogi does not exist.', 'Ce mogi n\'existe pas.');
				return;
			}
			var match = data.match;
			lbBar('Mogi results', 'Résultats du mogi');

			var head = document.createElement('div');
			head.className = 'lounge-profile-head';
			head.appendChild(lbCell('h2', 'lounge-profile-name', matchTitle(match)));
			head.appendChild(matchStepsEl(match));
			head.appendChild(lbCell('span', 'lounge-profile-when', timeAgo(match.ended_ago)));
			container.appendChild(head);
			container.appendChild(matchSummaryEl(match, data.me));
			container.appendChild(matchTableEl(match, data.me));
			container.appendChild(ratingUpdatesEl(match, data.me));
			if (data.can_edit)
				head.appendChild(editButton(toLanguage('Edit', 'Modifier'), function() {
					showTableEditor(container, match.id);
				}));
		});
	}

	// The older and the newer mogi, in the order of the recent list
	function matchStepsEl(match) {
		var wrap = document.createElement('span');
		wrap.className = 'lounge-lb-pagerbuttons';
		var step = function(label, targetId, titleEn, titleFr) {
			var title = toLanguage(titleEn, titleFr);
			var el;
			if (targetId) {
				el = lbLink('lounge-lb-pagerbutton', label, lbUrl({ match: targetId }));
			}
			else {
				el = document.createElement('span');
				el.className = 'lounge-lb-pagerbutton is-disabled';
				el.textContent = label;
				el.setAttribute('aria-disabled', 'true');
			}
			el.title = title;
			el.setAttribute('aria-label', title);
			wrap.appendChild(el);
		};
		step('‹', match.previous_id, 'Previous mogi', 'Mogi précédent');
		step('›', match.next_id, 'Next mogi', 'Mogi suivant');
		return wrap;
	}

	function editButton(label, onClick) {
		var button = document.createElement('button');
		button.type = 'button';
		button.className = 'lounge-ratings-edit';
		button.textContent = label;
		button.addEventListener('click', onClick);
		return button;
	}

	function ratingInput(name, value, placeholder) {
		var input = document.createElement('input');
		input.type = 'number';
		input.step = 'any';
		input.name = name;
		input.id = 'lounge-edit-' + name;
		input.className = 'lounge-ratings-input';
		input.value = ((value === null) || (value === undefined)) ? '' : value;
		if (placeholder !== null) input.placeholder = placeholder;
		return input;
	}

	var LB_TABLE_ERRORS = {
		match_running: ['This mogi is still being played: it can be edited once it has ended.', 'Ce mogi est encore en cours : il pourra être modifié une fois terminé.'],
		team_penalty: ['Team penalties are not supported: give the players an MMR compensation instead.', 'Les pénalités d\'équipe ne sont pas gérées : donnez plutôt une compensation de MMR aux joueurs.'],
		no_score: ['A player line needs a score after the name.', 'Une ligne de joueur doit avoir un score après le nom.'],
		bad_score: ['This score is not a number, or a sum like 70+20+8.', 'Ce score n\'est pas un nombre, ni une somme comme 70+20+8.'],
		no_team: ['This player is not under a team header, while other players are.', 'Ce joueur n\'est pas sous un nom d\'équipe, alors que d\'autres le sont.'],
		unknown_player: ['No member is called %s.', 'Aucun membre ne s\'appelle %s.'],
		duplicate_player: ['%s is in the table twice.', '%s est deux fois dans le tableau.'],
		uneven_teams: ['The teams do not all have the same number of players.', 'Les équipes n\'ont pas toutes le même nombre de joueurs.'],
		too_few: ['A table needs at least two players or two teams.', 'Un tableau doit avoir au moins deux joueurs ou deux équipes.'],
		bad_mult: ['#mult takes a number from 0 to 10, such as #mult 0.5.', '#mult prend un nombre de 0 à 10, comme #mult 0.5.'],
		tier_required: ['Pick the tier the mogi was played in.', 'Choisissez le tier dans lequel le mogi a été joué.'],
		bad_date: ['The date is not valid, or it is in the future.', 'La date n\'est pas valide, ou elle est dans le futur.']
	};

	function tableErrorText(error) {
		var text = LB_TABLE_ERRORS[error[1]] ? toLanguage(LB_TABLE_ERRORS[error[1]][0], LB_TABLE_ERRORS[error[1]][1]) : error[1];
		text = text.replace('%s', error[2] || '');
		return error[0] ? (toLanguage('Line ', 'Ligne ') + error[0] + ' : ' + text) : text;
	}

	// Staff edit a table the way they write one for Lorenzi: as text. A preview replays the
	// season with the change and shows what every rating on the table becomes; nothing is
	// written until they save. Placement (the rating a player starts the season on) and MMR
	// compensation are set per player in the preview, since which players there are depends
	// on the text.
	function showTableEditor(container, matchId) {
		lbBar(matchId ? 'Edit a mogi' : 'Add a table', matchId ? 'Modifier un mogi' : 'Ajouter un tableau');
		container.innerHTML = '';
		container.appendChild(lbBack('Back to the leaderboard', 'Retour au classement'));
		postJSON('lounge/edit-match.php', 'action=load' + (matchId ? '&match=' + matchId : ''), function(data) {
			if (!data || data.error) return;
			var form = document.createElement('form');
			form.className = 'lounge-table-editor';
			form.appendChild(lbCell('h2', 'lounge-profile-name', data.match
				? matchTitle(data.match)
				: toLanguage('New table', 'Nouveau tableau')));

			var tier = null, playedAt = null;
			if (!matchId) {
				var fields = document.createElement('div');
				fields.className = 'lounge-table-fields';
				tier = document.createElement('select');
				tier.id = 'lounge-table-tier';
				for (var t = 0; t < data.tiers.length; t++) {
					var option = document.createElement('option');
					option.value = data.tiers[t].id;
					option.textContent = data.tiers[t].label;
					tier.appendChild(option);
				}
				playedAt = document.createElement('input');
				playedAt.type = 'datetime-local';
				playedAt.id = 'lounge-table-date';
				fields.appendChild(labelled(toLanguage('Tier', 'Tier'), tier));
				fields.appendChild(labelled(toLanguage('Played on (empty: now)', 'Joué le (vide : maintenant)'), playedAt));
				form.appendChild(fields);
			}

			var text = document.createElement('textarea');
			text.id = 'lounge-table-text';
			text.className = 'lounge-table-text';
			text.rows = Math.max(8, data.text.split('\n').length + 2);
			text.spellcheck = false;
			text.value = data.text;
			text.placeholder = 'A\nPlayer1 [fr] 27|33|26\nPlayer2 30|28|12\n\nB\nPlayer3 25|20|31\nPlayer4 14|22|30';
			form.appendChild(text);
			form.appendChild(lbCell('p', 'lounge-ratings-help', toLanguage(
				'Same format as Lorenzi\'s table maker: a team name on its own line, then one line per player with their score per GP separated by |. Leave a blank line between teams. No team names for an FFA.',
				'Même format que le table maker de Lorenzi : le nom d\'une équipe seul sur sa ligne, puis une ligne par joueur avec son score par GP séparé par |. Une ligne vide entre les équipes. Pas de nom d\'équipe pour un FFA.'
			)));

			var errors = document.createElement('ul');
			errors.className = 'lounge-table-errors';
			form.appendChild(errors);
			var preview = document.createElement('div');
			preview.className = 'lounge-table-preview';
			form.appendChild(preview);

			// typed values survive a preview, which redraws the inputs for whoever is on the table
			var edits = {};
			var current = data.match;
			var remember = function() {
				var inputs = preview.querySelectorAll('input');
				for (var i = 0; i < inputs.length; i++) edits[inputs[i].name] = inputs[i].value;
			};
			var body = function(action) {
				remember();
				var parts = ['action=' + action, 'text=' + encodeURIComponent(text.value)];
				if (matchId) parts.push('match=' + matchId);
				if (tier) parts.push('tier=' + encodeURIComponent(tier.value));
				if (playedAt && playedAt.value) parts.push('played_at=' + encodeURIComponent(playedAt.value));
				for (var name in edits) {
					if (edits.hasOwnProperty(name)) parts.push(encodeURIComponent(name) + '=' + encodeURIComponent(edits[name]));
				}
				return parts.join('&');
			};
			var showErrors = function(list) {
				errors.innerHTML = '';
				for (var i = 0; i < list.length; i++) errors.appendChild(lbCell('li', null, tableErrorText(list[i])));
			};
			var drawPreview = function(match) {
				current = match;
				preview.innerHTML = '';
				if (!match) return;
				preview.appendChild(matchTableEl(match, null));
				preview.appendChild(ratingPreviewEl(match, edits));
			};

			var actions = document.createElement('div');
			actions.className = 'lounge-ratings-actions';
			var previewButton = document.createElement('button');
			previewButton.type = 'button';
			previewButton.textContent = toLanguage('Preview', 'Aperçu');
			var save = document.createElement('button');
			save.type = 'submit';
			save.textContent = toLanguage('Save', 'Enregistrer');
			var cancel = document.createElement('button');
			cancel.type = 'button';
			cancel.className = 'is-secondary';
			cancel.textContent = toLanguage('Cancel', 'Annuler');
			cancel.addEventListener('click', function() {
				location.href = matchId ? lbUrl({ match: matchId }) : lbUrl({});
			});
			actions.appendChild(previewButton);
			actions.appendChild(save);
			actions.appendChild(cancel);
			if (matchId) {
				var remove = document.createElement('button');
				remove.type = 'button';
				remove.className = 'is-danger';
				remove.textContent = toLanguage('Delete this mogi', 'Supprimer ce mogi');
				remove.addEventListener('click', function() {
					if (!confirm(toLanguage(
						'Delete this mogi? Every mogi played since is recalculated without it.',
						'Supprimer ce mogi ? Tous les mogis joués depuis sont recalculés sans lui.'))) return;
					postJSON('lounge/edit-match.php', 'action=delete&match=' + matchId, function(res) {
						if (!res) return;
						showErrors(res.errors || []);
						if (res.deleted) location.href = lbUrl({});
					});
				});
				actions.appendChild(remove);
			}
			form.appendChild(actions);

			previewButton.addEventListener('click', function() {
				previewButton.disabled = true;
				postJSON('lounge/edit-match.php', body('preview'), function(res) {
					previewButton.disabled = false;
					if (!res) return;
					showErrors(res.errors || []);
					if (res.match) drawPreview(res.match);
				});
			});
			form.addEventListener('submit', function(e) {
				e.preventDefault();
				save.disabled = true;
				postJSON('lounge/edit-match.php', body('save'), function(res) {
					save.disabled = false;
					if (!res) return;
					showErrors(res.errors || []);
					if (res.saved) location.href = lbUrl({ match: res.match.id });
				});
			});
			container.appendChild(form);
			drawPreview(current);
		});
	}

	function labelled(label, control) {
		var wrap = document.createElement('label');
		wrap.className = 'lounge-table-field';
		wrap.htmlFor = control.id;
		wrap.appendChild(lbCell('span', null, label));
		wrap.appendChild(control);
		return wrap;
	}

	// #mult shows next to the title: what the mogi's own changes were multiplied by, penalties
	// and compensations aside.
	function ratingsTitle(match) {
		var title = toLanguage('Rating updates', 'Évolution du MMR');
		if (match.mmr_mult !== undefined && match.mmr_mult !== 1)
			title += ' (×' + match.mmr_mult + ')';
		return title;
	}

	// The rating updates, with what staff can set in place: a placement on a player's first
	// mogi of the season, and an MMR compensation on any of them.
	function ratingPreviewEl(match, edits) {
		var box = document.createElement('div');
		box.className = 'lounge-ratings';
		box.appendChild(lbCell('h3', 'lounge-ratings-title', ratingsTitle(match)));
		var table = lbTable('lounge-ratings-table', [
			{ className: 'lounge-ratings-name', label: toLanguage('Player', 'Joueur') },
			{ className: 'lounge-ratings-before', label: toLanguage('Placement', 'Placement') },
			{ className: 'lounge-ratings-before', label: toLanguage('Before', 'Avant') },
			{ className: 'lounge-ratings-delta', label: toLanguage('Mogi', 'Mogi') },
			{ className: 'lounge-ratings-delta', label: toLanguage('MMR compensation', 'Compensation MMR') },
			{ className: 'lounge-ratings-after', label: toLanguage('After', 'Après') },
			{ className: 'lounge-ratings-rank', label: '' }
		]);
		var players = ratingOrder(match);
		for (var i = 0; i < players.length; i++) {
			var p = players[i];
			if (p.mmr_after === null) continue;
			var placementName = 'placement_' + p.id, adjustName = 'adjust_' + p.id;
			var gained = (p.mmr_after === null) ? null : (p.mmr_after - p.mmr_before - (p.mmr_adjust || 0));
			table.appendChild(lbRow('lounge-ratings-row', [
				lbCell('td', 'lounge-ratings-name', p.name),
				lbCell('td', 'lounge-ratings-before', p.first_rated
					? ratingInput(placementName, (placementName in edits) ? edits[placementName] : p.placement, p.mmr_before) : ''),
				lbCell('td', 'lounge-ratings-before', p.mmr_before),
				lbCell('td', 'lounge-ratings-delta', deltaEl(gained)),
				lbCell('td', 'lounge-ratings-delta', ratingInput(adjustName, (adjustName in edits) ? edits[adjustName] : p.mmr_adjust, 0)),
				lbCell('td', 'lounge-ratings-after', p.mmr_after),
				lbCell('td', 'lounge-ratings-rank', p.rank ? rankChip(p.rank) : null)
			]));
		}
		box.appendChild(table);
		box.appendChild(lbCell('p', 'lounge-ratings-help', toLanguage(
			'Placement only shows on a player\'s first mogi of the season. Saving recalculates every mogi played since, other players included.',
			'Le placement n\'apparaît que sur le premier mogi de la saison d\'un joueur. Enregistrer recalcule tous les mogis joués depuis, y compris pour les autres joueurs.'
		)));
		return box;
	}

	function matchSummaryEl(match, me) {
		var sub = document.createElement('p');
		sub.className = 'lounge-results-sub';
		sub.textContent = match.tier_label + ' — ' + match.mode + ' — ' + (match.manual
			? toLanguage('added by a moderator', 'ajouté par un modérateur')
			: (match.races + ' ' + toLanguage('races', 'courses')));
		// Otherwise a voided mogi is a table of ratings that never arrive, with nothing on the
		// page to say they never will.
		if (match.cancelled_reason) {
			sub.appendChild(document.createElement('br'));
			sub.appendChild(document.createTextNode(voidedLabel(match.cancelled_reason)));
			for (var i = 0; i < match.players.length; i++) {
				if (match.players[i].id !== me) continue;
				var mine = document.createElement('strong');
				mine.className = 'lounge-voided-mine';
				mine.textContent = chargeSummary(match.players[i].charge, match.players[i].mmr_delta);
				sub.appendChild(document.createElement('br'));
				sub.appendChild(mine);
			}
		}
		return sub;
	}

	function voidedLabel(reason) {
		if (reason === 'no_show')
			return toLanguage('Voided: the lineup never turned up', 'Annulé : les joueurs ne se sont pas présentés');
		if (reason === 'room_failed')
			return toLanguage('Voided: the room never started, nobody who turned up is penalised',
				'Annulé : la salle n\'a jamais démarré, personne parmi ceux présents n\'est pénalisé');
		if (reason === 'too_many_bots')
			return toLanguage('Voided: too many players left, only those who left lose MMR',
				'Annulé : trop de joueurs sont partis, seuls ceux qui sont partis perdent du MMR');
		return toLanguage('Voided: the mogi was abandoned', 'Annulé : le mogi a été abandonné');
	}

	// How a mogi's races are grouped across the table: a GP of four to a column, the way the
	// ladder reads them - 12 races become 27 | 33 | 26 beside the 86 they add up to.
	var LB_RACE_BAND = 4;

	// A band per group of races, even a lone one: the staff read a table by its GPs. A mogi
	// played before the per-race points were recorded has none of them.
	function raceBands(match) {
		// a table typed in by staff comes with its GPs already added up
		var gps = 0;
		for (var g = 0; g < match.players.length; g++) {
			if (match.players[g].gp_scores)
				gps = Math.max(gps, match.players[g].gp_scores.length);
		}
		if (gps > 1) {
			var gpBands = [];
			for (var gp = 0; gp < gps; gp++)
				gpBands.push({ gp: gp, label: 'GP' + (gp + 1) });
			return gpBands;
		}
		if (gps) return [];
		var races = 0;
		for (var i = 0; i < match.players.length; i++) {
			if (match.players[i].race_points)
				races = Math.max(races, match.players[i].race_points.length);
		}
		if (!races) return [];
		var bands = [];
		for (var from = 0; from < races; from += LB_RACE_BAND)
			bands.push({ from: from, to: Math.min(from + LB_RACE_BAND, races), label: 'GP' + (bands.length + 1) });
		return bands;
	}

	function bandTotal(player, band) {
		if (band.gp !== undefined)
			return (player.gp_scores && (band.gp < player.gp_scores.length)) ? player.gp_scores[band.gp] : null;
		var points = player.race_points;
		if (!points) return null;
		var total = null;
		for (var race = band.from; race < band.to; race++) {
			if ((race >= points.length) || (points[race] === null)) continue;
			total = (total === null) ? points[race] : (total + points[race]);
		}
		return total;
	}

	// The standings, as one table whatever the mode: in a team mogi each side gets a header
	// row carrying its colour and its total, and its members sit under it. That is the shape
	// the staff asked for, and it is the same table the mogi ends on.
	function matchTableEl(match, me) {
		var bands = raceBands(match);
		var headings = [
			{ className: 'lounge-results-place', label: toLanguage('Place', 'Place') },
			{ className: 'lounge-results-name', label: toLanguage('Player', 'Joueur') }
		];
		for (var b = 0; b < bands.length; b++) {
			headings.push({
				className: 'lounge-results-band',
				label: bands[b].label
			});
		}
		headings.push({ className: 'lounge-results-score', label: toLanguage('Score', 'Score') });
		headings.push({ className: 'lounge-results-races', label: toLanguage('Races', 'Courses') });
		var table = lbTable('lounge-results-table', headings);

		if (!match.teams.length) {
			appendMatchPlayers(table, match, match.players, me, bands);
			// A cell per column rather than a pair of spans: the mogi's total belongs under the
			// Score heading, and a span wide enough to reach it puts the number somewhere else.
			var total = lbRow('lounge-results-total', [
				lbCell('td', 'lounge-results-totallabel', toLanguage('Total', 'Total')),
				lbCell('td', null, '')
			]);
			for (var b2 = 0; b2 < bands.length; b2++)
				total.appendChild(lbCell('td', null, ''));
			total.appendChild(lbCell('td', 'lounge-results-score', match.total));
			total.appendChild(lbCell('td', null, ''));
			table.appendChild(total);
			return table;
		}
		for (var i = 0; i < match.teams.length; i++) {
			var team = match.teams[i];
			var header = lbRow('lounge-results-teamhead', [
				podiumCell('#' + (i + 1), i + 1),
				lbCell('td', 'lounge-results-teamname', teamName(i)),
				lbCell('td', 'lounge-results-score', team.score),
				lbCell('td', null, '')
			]);
			// the name takes the room the bands leave it; the side's total stays in the score
			// column, over the scores it is the sum of
			header.childNodes[1].colSpan = 1 + bands.length;
			table.appendChild(header);
			var members = [];
			for (var j = 0; j < match.players.length; j++) {
				if (match.players[j].team === team.team) members.push(match.players[j]);
			}
			appendMatchPlayers(table, match, members, me, bands);
		}
		return table;
	}

	var LB_PODIUM = ['is-gold', 'is-silver', 'is-bronze'];

	function podiumCell(label, place) {
		var cell = lbCell('td', 'lounge-results-place', label);
		if (LB_PODIUM[place - 1]) cell.className += ' ' + LB_PODIUM[place - 1];
		return cell;
	}

	function appendMatchPlayers(table, match, players, me, bands) {
		for (var i = 0; i < players.length; i++) {
			var p = players[i];
			var races = lbCell('td', 'lounge-results-races',
				// Zero is "no attendance was recorded", not "raced none of it" - a mogi played
				// before attendance was tracked has it for everyone.
				p.races_played ? (p.races_played + '/' + match.races) : null);
			if (p.races_played && (p.races_played < match.races)) {
				races.className += ' is-short';
				races.title = toLanguage('A bot raced in their place', 'Un bot a couru à sa place');
			}
			var cells = [
				podiumCell(p.position, p.position),
				lbCell('td', 'lounge-results-name', playerNameEl(p))
			];
			for (var b = 0; b < bands.length; b++)
				cells.push(lbCell('td', 'lounge-results-band', bandTotal(p, bands[b])));
			cells.push(lbCell('td', 'lounge-results-score', p.score));
			cells.push(races);
			table.appendChild(lbRow(
				'lounge-results-row' + ((p.id === me) ? ' is-self' : '')
					+ (match.teams.length ? ' is-teamed' : ''),
				cells
			));
		}
	}

	// A side's members move by the same amount, so they are listed together, sides in the
	// order they finished.
	function ratingOrder(match) {
		var sideOf = {};
		for (var t = 0; t < match.teams.length; t++)
			sideOf[match.teams[t].team] = t;
		return match.players.slice().sort(function(a, b) {
			var sideA = (a.team in sideOf) ? sideOf[a.team] : match.teams.length;
			var sideB = (b.team in sideOf) ? sideOf[b.team] : match.teams.length;
			if (sideA !== sideB) return sideA - sideB;
			return (a.position || 99) - (b.position || 99);
		});
	}

	// Lorenzi's "Rating Updates" block: where each player stood, what the mogi moved, and
	// where that left them. The before was the whole point of the staff's request - a delta
	// on its own never says what it was applied to.
	function ratingUpdatesEl(match, me) {
		var box = document.createElement('div');
		box.className = 'lounge-ratings';
		box.appendChild(lbCell('h3', 'lounge-ratings-title', ratingsTitle(match)));
		var table = document.createElement('table');
		table.className = 'lounge-ratings-table';
		var players = ratingOrder(match);
		// a voided mogi only moved the ratings of the players who got it voided
		if (match.cancelled_reason)
			players = players.filter(function(p) { return p.mmr_after !== null; });
		if (!players.length) box.style.display = 'none';
		for (var i = 0; i < players.length; i++) {
			var p = players[i];
			var move = document.createElement('span');
			move.className = 'lounge-placemove';
			move.appendChild(lbCell('span', 'lounge-placemove-from', placeEl(p.place_before)));
			move.appendChild(arrowEl((p.place_before === null || p.place_after === null)
				? 0 : (p.place_before - p.place_after)));
			move.appendChild(lbCell('span', 'lounge-placemove-to', placeEl(p.place_after)));

			// Lorenzi's layout: the mogi's own change on top, and each penalty or compensation
			// under it on its own line, adding up to the total rather than counted in it
			// A rating stopped by the floor moved less than its parts add up to, and which part
			// the floor took is not recorded: the whole move goes on top, the parts stay as notes.
			var raced = ((p.mmr_delta === null) || p.mmr_floored) ? p.mmr_delta : Math.round(p.mmr_delta - (p.mmr_penalty || 0) - (p.mmr_adjust || 0));
			var delta = lbCell('td', 'lounge-ratings-delta', deltaEl(raced));
			if (p.mmr_penalty) {
				var penalty = document.createElement('div');
				penalty.className = 'lounge-results-penalty';
				penalty.textContent = '(' + p.mmr_penalty + ')';
				penalty.title = match.cancelled_reason
					? toLanguage('Penalty for getting the mogi voided', 'Pénalité pour avoir fait annuler le mogi')
					: toLanguage('Absence penalty', 'Pénalité d\'absence');
				delta.appendChild(penalty);
			}
			if (p.mmr_adjust) {
				var adjust = document.createElement('div');
				adjust.className = 'lounge-results-adjust';
				adjust.textContent = '(' + signed(p.mmr_adjust) + ')';
				adjust.title = (p.charge && p.charge.refunded)
					? toLanguage('Penalty refunded by a moderator', 'Pénalité remboursée par un modérateur')
					: toLanguage('Adjusted by a moderator', 'Ajusté par un modérateur');
				delta.appendChild(adjust);
			}
			table.appendChild(lbRow(
				'lounge-ratings-row' + ((p.id === me) ? ' is-self' : ''),
				[
					lbCell('td', 'lounge-ratings-move', move),
					lbCell('td', 'lounge-ratings-name', playerLink(p)),
					lbCell('td', 'lounge-ratings-before', p.mmr_before),
					delta,
					lbCell('td', 'lounge-ratings-arrow', arrowEl(p.mmr_delta)),
					lbCell('td', 'lounge-ratings-after', p.mmr_after),
					lbCell('td', 'lounge-ratings-rank', p.rank ? rankChip(p.rank, p.rank_move) : null)
				]
			));
		}
		box.appendChild(table);
		return box;
	}

	// Which view the address asks for, once: clicking the Leaderboard tab afterwards is a
	// request for the leaderboard itself, not for whatever was last looked up.
	var lbRouted = false;

	function loadLeaderboard() {
		if (!lbRouted) {
			lbRouted = true;
			var match = location.search.match(/[?&]match=(\d+)/);
			if (match) return showLoungeMatch(parseInt(match[1], 10));
			var player = location.search.match(/[?&]player=(\d+)/);
			if (player) return showLoungePlayer(parseInt(player[1], 10));
			if (/[?&]view=newtable\b/.test(location.search)) {
				var editor = lbLoading();
				if (editor) return showTableEditor(editor, null);
			}
			var requested = location.search.match(/[?&]view=(players|matches)/);
			if (requested)
				return (requested[1] === 'players') ? showLoungePlayers() : showLoungeMatches();
		}
		showLoungeOverview();
	}

	function tierLabel(tier) {
		return tier.label;
	}

	function tierRangeLabel(tier) {
		if (tier.code === 'all') return toLanguage('Open to everyone', 'Ouvert à tous');
		if (tier.max_mmr === null) return 'MMR ' + tier.min_mmr + '+';
		return 'MMR ' + tier.min_mmr + '–' + tier.max_mmr;
	}

	// Staff want everyone to have seen the rules once before their first queue, and a player
	// who cannot enter at all should learn why here rather than after clicking Join. Both
	// take over the tier screen, so neither can be clicked past.
	function renderTierScreen(data) {
		var container = $('lounge-tiers');
		if (!container) return;
		if (data.access_error === 'season_not_started') {
			renderSeasonSoon(container, data.season_starts_at);
			return;
		}
		if (!data.rules_accepted) {
			renderRulesGate(container);
			return;
		}
		if (data.access_error && data.access_error !== 'rules_not_accepted') {
			renderAccessBlock(container, data);
			return;
		}
		renderTiers(data.tiers);
		if (data.live && data.live.length)
			container.appendChild(liveMatchCard(data.live, mId, data.multicup_id));
		renderVoidNotice(container, data.voided);
		renderStrikeNotice(container, data.strike_notice);
	}

	// Players used to get strikes without noticing. Said once, until dismissed: the server
	// forgets the strikes up to the last one shown, and a strike lifted or expired in the
	// meantime is never offered.
	var strikeNoticeDismissed = 0;
	function renderStrikeNotice(container, notice) {
		if (!notice || (notice.id <= strikeNoticeDismissed)) return;
		var box = document.createElement('div');
		box.className = 'lounge-strike-notice';
		var text = document.createElement('p');
		var head = document.createElement('strong');
		head.className = 'lounge-strike-head';
		var reasons = notice.reasons.map(strikeReasonLabel).join(', ');
		head.textContent = (notice.strikes > 1)
			? toLanguage('You received ' + notice.strikes + ' strikes (' + reasons + ').', 'Vous avez reçu ' + notice.strikes + ' strikes (' + reasons + ').')
			: toLanguage('You received a strike (' + reasons + ').', 'Vous avez reçu un strike (' + reasons + ').');
		text.appendChild(head);
		text.appendChild(document.createTextNode(' ' + strikeNoticeDetails(notice)));
		box.appendChild(text);
		var close = document.createElement('button');
		close.type = 'button';
		close.className = 'lounge-strike-close';
		close.textContent = 'OK';
		close.addEventListener('click', function() {
			strikeNoticeDismissed = Math.max(strikeNoticeDismissed, notice.id);
			postJSON('lounge/dismiss-strike.php', 'strike=' + notice.id, function() {});
			if (box.parentNode) box.parentNode.removeChild(box);
		});
		box.appendChild(close);
		container.insertBefore(box, container.firstChild);
	}

	function strikeNoticeDetails(notice) {
		if (notice.banned_until)
			return notice.banned_permanently
				? rankedBanText(notice.banned_until, true)
				: toLanguage('That reached the limit of ' + notice.limit + ' strikes: ', 'Cela atteint la limite de ' + notice.limit + ' strikes : ')
					+ rankedBanText(notice.banned_until, false).replace(/^./, function(c) { return c.toLowerCase(); }) + '.';
		var parts = [notice.limit
			? toLanguage('You now have ' + notice.total + '/' + notice.limit + ' strikes.', 'Vous en êtes à ' + notice.total + '/' + notice.limit + ' strikes.')
			: ((notice.total > 1)
				? toLanguage('You now have ' + notice.total + ' active strikes.', 'Vous avez ' + notice.total + ' strikes actifs.')
				: toLanguage('You now have ' + notice.total + ' active strike.', 'Vous avez ' + notice.total + ' strike actif.'))];
		if (notice.expires_on) {
			var date = noticeDate(notice.expires_on);
			parts.push(notice.expiries_differ
				? toLanguage('The first one expires on ' + date + '.', 'Le premier expire le ' + date + '.')
				: ((notice.strikes > 1)
					? toLanguage('They expire on ' + date + '.', 'Ils expirent le ' + date + '.')
					: toLanguage('It expires on ' + date + '.', 'Il expire le ' + date + '.')));
		}
		return parts.join(' ');
	}

	function noticeDate(ymd) {
		var d = ymd.split('-');
		return language ? ymd : (d[2] + '/' + d[1] + '/' + d[0]);
	}

	// A player who was not in the room when their mogi was voided would otherwise only see
	// their rating drop. Shown until dismissed, for the day the server keeps offering it.
	var VOID_SEEN_STORAGE_KEY = 'lounge.voidSeen';
	function renderVoidNotice(container, voided) {
		if (!voided) return;
		var seen = 0;
		try { seen = +localStorage.getItem(VOID_SEEN_STORAGE_KEY) || 0; } catch (e) {}
		if (voided.id <= seen) return;
		var box = document.createElement('div');
		box.className = 'lounge-void-notice';
		var text = document.createElement('p');
		text.appendChild(document.createTextNode(toLanguage(
			'Your last mogi (' + voided.tier_label + ', ' + timeAgo(voided.ended_ago) + ') — ',
			'Votre dernier mogi (' + voided.tier_label + ', ' + timeAgo(voided.ended_ago) + ') — '
		) + voidedLabel(voided.reason) + '. '));
		var mine = document.createElement('strong');
		mine.textContent = chargeSummary(voided.charge, voided.mmr_delta);
		text.appendChild(mine);
		text.appendChild(document.createTextNode(' '));
		text.appendChild(lbLink('lounge-void-link', toLanguage('Details', 'Détails'), lbUrl({ match: voided.id })));
		box.appendChild(text);
		var close = document.createElement('button');
		close.type = 'button';
		close.className = 'lounge-void-close';
		close.textContent = 'OK';
		close.addEventListener('click', function() {
			try { localStorage.setItem(VOID_SEEN_STORAGE_KEY, String(voided.id)); } catch (e) {}
			if (box.parentNode) box.parentNode.removeChild(box);
		});
		box.appendChild(close);
		container.insertBefore(box, container.firstChild);
	}

	function renderRulesGate(container) {
		// the poll keeps ticking behind this screen; rebuilding it would clear the tick box
		// under the reader every few seconds
		if (container.querySelector('.lounge-rules-gate')) return;
		container.innerHTML = '';
		var box = document.createElement('div');
		box.className = 'lounge-rules-gate';

		// cloned from the "?" panel so the gate can never drift from the published rules
		var bar = document.querySelector('[data-panel="howitworks"] .lounge-bar');
		if (bar) box.appendChild(bar.cloneNode(true));
		var body = document.createElement('div');
		body.className = 'lounge-rules-body';
		var panel = document.querySelector('.lounge-rules');
		body.innerHTML = panel ? panel.innerHTML : '';
		box.appendChild(body);

		var label = document.createElement('label');
		label.className = 'lounge-rules-check';
		var check = document.createElement('input');
		check.type = 'checkbox';
		var text = document.createElement('span');
		text.textContent = toLanguage(
			'I have read and accept the lounge rules.',
			'J\'ai lu et j\'accepte les règles du lounge.'
		);
		label.appendChild(check);
		label.appendChild(text);
		box.appendChild(label);

		var btn = document.createElement('button');
		btn.type = 'button';
		btn.className = 'lounge-rules-accept';
		btn.disabled = true;
		btn.textContent = toLanguage('Continue', 'Continuer');
		check.addEventListener('change', function() {
			btn.disabled = !check.checked;
		});
		btn.addEventListener('click', function() {
			if (actionInFlight || !check.checked) return;
			actionInFlight = true;
			btn.disabled = true;
			postJSON('lounge/accept-rules.php', '', function() {
				actionInFlight = false;
				pollOnce();
			});
		});
		box.appendChild(btn);
		container.appendChild(box);
	}

	// The server's clock is French time, so the opening is given in it rather than converted.
	function renderSeasonSoon(container, startsAt) {
		if (container.querySelector('.lounge-season-soon')) return;
		container.innerHTML = '';
		var box = document.createElement('div');
		box.className = 'lounge-access-block lounge-season-soon';
		var title = document.createElement('h2');
		title.textContent = toLanguage('The season has not started yet', 'La saison n\'a pas encore commencé');
		box.appendChild(title);
		var parts = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})/.exec(startsAt || '');
		if (parts) {
			var when = document.createElement('p');
			when.className = 'lounge-access-note';
			when.textContent = toLanguage(
				'Ranked opens on ' + parts[3] + '/' + parts[2] + '/' + parts[1] + ' at ' + parts[4] + ':' + parts[5] + ' (French time).',
				'Le classé ouvre le ' + parts[3] + '/' + parts[2] + '/' + parts[1] + ' à ' + parts[4] + 'h' + parts[5] + ' (heure française).'
			);
			box.appendChild(when);
		}
		container.appendChild(box);
	}

	function renderAccessBlock(container, data) {
		container.innerHTML = '';
		var box = document.createElement('div');
		box.className = 'lounge-access-block';
		var title = document.createElement('h2');
		title.textContent = toLanguage('Not open to you yet', 'Pas encore accessible');
		box.appendChild(title);

		var list = document.createElement('ul');
		var req = data.requirements || {};
		if (req.min_vs_points) {
			list.appendChild(requirementRow(
				toLanguage(
					req.min_vs_points + ' points in online VS mode',
					req.min_vs_points + ' points en mode en ligne VS'
				),
				toLanguage('you have ' + data.vs_points, 'vous en avez ' + data.vs_points),
				data.vs_points >= req.min_vs_points
			));
		}
		if (req.min_account_age_days) {
			var age = data.account_age_days;
			list.appendChild(requirementRow(
				toLanguage(
					'an account at least ' + req.min_account_age_days + ' days old',
					'un compte d\'au moins ' + req.min_account_age_days + ' jours'
				),
				age === null ? '' : toLanguage(age + ' days', age + ' jours'),
				(age === null) || (age >= req.min_account_age_days)
			));
		}
		box.appendChild(list);

		if (data.access_error === 'site_banned') {
			var banned = document.createElement('p');
			banned.className = 'lounge-access-note';
			banned.textContent = toLanguage('Your account is banned.', 'Votre compte est banni.');
			box.appendChild(banned);
		}
		container.appendChild(box);
	}

	function requirementRow(what, have, met) {
		var li = document.createElement('li');
		li.className = met ? 'is-met' : 'is-unmet';
		li.textContent = what + (have ? ' — ' + have : '');
		return li;
	}

	function tierCard(tier) {
		var card = document.createElement('fieldset');
		card.className = 'lounge-tier' + (tier.eligible ? '' : ' is-locked');

		if (tier.eligible && (tier.code === 'B')) {
			card.className += ' has-advice';
			var advice = document.createElement('legend');
			advice.className = 'lounge-tier-advice';
			advice.textContent = toLanguage('Recommended for beginners', 'Recommandé aux débutants');
			card.appendChild(advice);
		}

		var title = document.createElement('h3');
		title.className = 'lounge-tier-title';
		title.textContent = tierLabel(tier);
		card.appendChild(title);

		var range = document.createElement('p');
		range.className = 'lounge-tier-range';
		range.textContent = tierRangeLabel(tier);
		card.appendChild(range);

		var count = document.createElement('p');
		count.className = 'lounge-tier-count';
		count.textContent = tier.queue_count + ' / 8 ' + toLanguage('in queue', 'en file')
			+ ' · ' + toLanguage(
				tier.min_players + ' needed to start',
				tier.min_players + ' requis pour lancer'
			);
		card.appendChild(count);

		var btn = document.createElement('button');
		btn.type = 'button';
		btn.className = 'lounge-tier-join';
		btn.setAttribute('data-tier', tier.id);
		if (!tier.eligible) {
			btn.disabled = true;
			btn.textContent = toLanguage('Locked', 'Verrouillé');
		} else {
			btn.textContent = toLanguage('Join', 'Rejoindre');
			btn.addEventListener('click', onJoinClick);
		}
		card.appendChild(btn);
		return card;
	}

	function renderTiers(tiers) {
		var container = $('lounge-tiers');
		if (!container) return;
		container.innerHTML = '';
		for (var i = 0; i < tiers.length; i++)
			container.appendChild(tierCard(tiers[i]));
	}

	// What else a waiting player could queue in: nothing once a lineup has gathered around them.
	function renderOtherTiers() {
		var container = $('lounge-othertiers');
		if (!container) return;
		container.innerHTML = '';
		if ((view !== 'waiting') || !currentQueue || (currentQueue.status !== 'open')) return;
		var others = openTiers.filter(function(tier) {
			return tier.eligible && !myQueues.some(function(queue) { return queue.tier === tier.id; });
		});
		if (!others.length) return;

		var title = document.createElement('h3');
		title.className = 'lounge-othertiers-title';
		title.textContent = toLanguage('Queue in another tier as well', 'S\'inscrire aussi dans un autre tier');
		container.appendChild(title);
		var hint = document.createElement('p');
		hint.className = 'lounge-othertiers-hint';
		hint.textContent = toLanguage(
			'The first lineup to gather is the one you play: you then leave the others, with no penalty.',
			'Vous jouez avec le premier lobby réuni : vous quittez alors les autres files, sans pénalité.'
		);
		container.appendChild(hint);
		var grid = document.createElement('div');
		grid.className = 'lounge-tiers';
		for (var i = 0; i < others.length; i++)
			grid.appendChild(tierCard(others[i]));
		container.appendChild(grid);
	}

	function onJoinClick() {
		if (actionInFlight) return;
		var tierId = this.getAttribute('data-tier');
		actionInFlight = true;
		this.disabled = true;
		var body = 'tier=' + encodeURIComponent(tierId);
		if (mPerso)
			body += '&perso=' + encodeURIComponent(mPerso);
		requestAlertPermission();
		unlockVoteMusic();
		postJSON('lounge/join.php', body, function(data) {
			actionInFlight = false;
			// already in: another tab, or a mogi that gathered just before the click
			if (data.queue)
				showQueue(data);
			else
				scheduleNextPoll(0);
			if (data.error && (!data.queue || (data.queue.tier !== +tierId)))
				alert(joinErrorMessage(data));
		});
	}

	function joinErrorMessage(data) {
		switch (data.error) {
			case 'not_eligible': return toLanguage('Your MMR is not in this tier\'s range.', 'Votre MMR n\'est pas dans la plage de ce tier.');
			case 'already_queued': return toLanguage(
				'Your mogi has gathered: you cannot join another tier.',
				'Votre mogi est réuni : vous ne pouvez pas rejoindre un autre tier.'
			);
			case 'banned': return rankedBanText(data.banned_until, data.banned_permanently);
			case 'tier_not_found': return toLanguage('That tier no longer exists.', 'Ce tier n\'existe plus.');
			case 'site_banned': return toLanguage('Your account is banned.', 'Votre compte est banni.');
			case 'account_too_new': return toLanguage('Your account is too new for ranked.', 'Votre compte est trop récent pour le classé.');
			case 'not_enough_points': return toLanguage('You do not have enough online VS points for ranked.', 'Vous n\'avez pas assez de points en ligne VS pour le classé.');
			case 'rules_not_accepted': return toLanguage('You must accept the lounge rules first.', 'Vous devez d\'abord accepter les règles du lounge.');
			case 'season_not_started': return toLanguage('The season has not started yet.', 'La saison n\'a pas encore commencé.');
			default: return toLanguage('Could not join queue.', 'Impossible de rejoindre la file.');
		}
	}

	// Closing the tab mid-queue leaves a ghost in the lineup, so warn on the way out. The
	// handler goes on the game page too: this runs in an overlay iframe, and Chrome only
	// raises the dialog for a frame the player has actually interacted with.
	function unloadGuardTargets() {
		var targets = [window];
		try {
			if (window.top !== window && window.top.document) targets.push(window.top);
		}
		catch (e) {}
		return targets;
	}

	// While the lineup gathers, the mini-player holds the place on every other page of the
	// site: going there costs nothing. From the vote on, it has to be answered here.
	var internalLeaveAt = 0;

	function noteLeave(url) {
		var link = document.createElement('a');
		link.href = url;
		var staysOnSite = (link.host === location.host) && /(\/|\.php)$/.test(link.pathname)
			&& !/\/(signout|logout)\.php$/.test(link.pathname);
		internalLeaveAt = staysOnSite ? new Date().getTime() : 0;
	}

	function onNavigate(e) {
		noteLeave(e.destination.url);
	}

	function onLinkClick(e) {
		var link = (e.target && e.target.closest) ? e.target.closest('a[href]') : null;
		if (link) noteLeave(link.href);
	}

	function placeIsKept() {
		if (!currentQueue || ((currentQueue.status !== 'open') && (currentQueue.status !== 'locked')))
			return false;
		return new Date().getTime() - internalLeaveAt < 2000;
	}

	function onBeforeUnload(e) {
		if (placeIsKept()) return;
		var message = toLanguage(
			'You are in a ranked lineup. Closing MKPC now can drop you from it and cost you a strike.',
			'Vous êtes dans un lobby classé. Fermer MKPC maintenant peut vous en retirer et vous coûter un strike.'
		);
		e.preventDefault();
		e.returnValue = message;
		return message;
	}

	function setUnloadGuard(on) {
		if (on === unloadGuarded) return;
		unloadGuarded = on;
		var targets = unloadGuardTargets();
		for (var i = 0; i < targets.length; i++) {
			var method = on ? 'addEventListener' : 'removeEventListener';
			targets[i][method]('beforeunload', onBeforeUnload);
			targets[i].document[method]('click', onLinkClick, true);
			if (targets[i].navigation) targets[i].navigation[method]('navigate', onNavigate);
		}
	}

	// the overlay can be closed without unloading the game page, which would strand the
	// handler we put on it
	window.addEventListener('pagehide', function() {
		setUnloadGuard(false);
		syncVoteMusic(null);
	});

	// The mode vote is where players kept going missing, so it plays music the whole way
	// through - from its own element, which neither the game's music toggle nor its pause on
	// blur can reach. Only a muted tab or the system volume silences it.
	var VOTE_MUSIC = 'musics/menu/selection-remix.mp3';
	var VOTE_MUSIC_MIN_VOLUME = 0.3;
	var voteMusic = null;
	var voteMusicWanted = false;

	function voteMusicVolume() {
		try {
			var settings = JSON.parse(localStorage.getItem('settings.vol'));
			if (settings && settings.music != null) return Math.max(settings.music, VOTE_MUSIC_MIN_VOLUME);
		} catch (e) {}
		return 1;
	}

	function voteMusicElement() {
		if (!voteMusic) {
			voteMusic = new Audio(VOTE_MUSIC);
			voteMusic.loop = true;
			voteMusic.preload = 'auto';
		}
		return voteMusic;
	}

	function tryPlayVoteMusic() {
		var audio = voteMusicElement();
		audio.volume = voteMusicVolume();
		if (!audio.paused) return;
		try {
			var played = audio.play();
			if (played && played['catch']) played['catch'](function() {});
		} catch (e) {}
	}

	// Some browsers unlock playback per element rather than per page, so the element the vote
	// will use is started and stopped inside the join click, while the click still counts.
	function unlockVoteMusic() {
		var audio = voteMusicElement();
		if (!audio.paused) return;
		audio.muted = true;
		try {
			var played = audio.play();
			var settle = function() {
				if (!voteMusicWanted) audio.pause();
				audio.muted = false;
			};
			if (played && played.then) played.then(settle, settle);
			else settle();
		} catch (e) {
			audio.muted = false;
		}
	}

	// a player who reloads mid-vote comes back without a gesture, so the first one they make
	// gets the music going
	function onGestureForVoteMusic() {
		if (voteMusicWanted) tryPlayVoteMusic();
	}
	document.addEventListener('pointerdown', onGestureForVoteMusic, true);
	document.addEventListener('keydown', onGestureForVoteMusic, true);

	// What the other pages go by to bring up the mini-player, without asking the server.
	function setQueuedHint(on) {
		try {
			if (!on) localStorage.removeItem('lounge.queued');
			else if (!localStorage.getItem('lounge.queued')) localStorage.setItem('lounge.queued', '1');
		} catch (e) {}
	}

	function syncVoteMusic(status) {
		voteMusicWanted = (status === 'voting') && loungeAlerts.enabled();
		if (voteMusicWanted)
			tryPlayVoteMusic();
		else if (voteMusic && !voteMusic.paused) {
			voteMusic.pause();
			voteMusic.currentTime = 0;
		}
	}

	function announceStatus(queue) {
		var status = queue.status;
		if (announcedStatus === status) return;
		var wasKnown = (announcedStatus !== null);
		announcedStatus = status;
		// the start is announced off the recap rather than off the status, so it lands when
		// the lineup is told what it is playing rather than a beat later
		if ((status === 'launched') || (status === 'drafting') || !loungeAlerts.has(status)) return;
		// claimed even when nothing is played, so the mini-player does not announce it either
		loungeAlerts.exclusively(function() {
			var isFirst = loungeAlerts.claimStatus(queue);
			if (isFirst && wasKnown && loungeAlerts.enabled())
				loungeAlerts.fire(status, language, queue.tier_label);
		});
	}

	// The recap is where a waiting player finds out the mogi is on, so it carries the alert the
	// launch used to. A player who was not waiting gets no alert, the way they never did.
	function announceStart(queue, wasWatching) {
		if (announcedStart) return;
		var settled = (queue.status === 'launched')
			|| ((queue.status === 'drafting') && queue.draft && !queue.draft.available.length);
		if (!settled) return;
		announcedStart = true;
		sawRecap = (queue.status !== 'launched');
		loungeAlerts.exclusively(function() {
			var isFirst = loungeAlerts.claim(queue.id, 'launched');
			if (isFirst && wasWatching && loungeAlerts.enabled())
				loungeAlerts.fire('launched', language, queue.tier_label);
		});
	}

	// "tout les 10-15 min on reçoit un message d'alerte demandant si on est encore dans la
	// queue": polling alone cannot tell a player apart from a tab they walked away from.
	function renderConfirmPrompt(queue) {
		var box = document.createElement('div');
		box.className = 'lounge-confirm';
		var text = document.createElement('p');
		text.className = 'lounge-confirm-text';
		var left = queue.confirm_seconds_left;
		text.textContent = toLanguage(
			'Still here? Please confirm before ' + formatCountdown(left) + ' or you\'ll be dropped',
			'Toujours là ? Confirmez sous ' + formatCountdown(left) + ' ou vous serez retiré de la liste'
		);
		box.appendChild(text);

		var btn = document.createElement('button');
		btn.type = 'button';
		btn.className = 'lounge-confirm-btn';
		btn.textContent = toLanguage('Keep me in', 'Je reste !');
		btn.addEventListener('click', onConfirmClick);
		box.appendChild(btn);
		return box;
	}

	function onConfirmClick() {
		if (actionInFlight) return;
		actionInFlight = true;
		this.disabled = true;
		postJSON('lounge/confirm.php', focusParam(), function(data) {
			actionInFlight = false;
			announcedConfirm = false;
			mkNotify.clear();
			loungeAlerts.exclusively(function() { loungeAlerts.release(CONFIRM_CLAIM, 'confirm'); });
			if (!data.error) showQueue(data);
		});
	}

	// one question for all the player's queues, so one alert
	var CONFIRM_CLAIM = 'player';

	function announceConfirm(queue) {
		if (!queue.confirm_due) {
			announcedConfirm = false;
			return;
		}
		if (announcedConfirm || !loungeAlerts.enabled()) return;
		announcedConfirm = true;
		loungeAlerts.exclusively(function() {
			if (loungeAlerts.claim(CONFIRM_CLAIM, 'confirm', queue.confirm_seconds_left + 1))
				loungeAlerts.fire('confirm', language);
		});
	}

	function renderAlertControls() {
		var controls = document.createDocumentFragment();
		var toggle = document.createElement('button');
		var on = loungeAlerts.enabled();
		toggle.type = 'button';
		toggle.className = 'lounge-alerts-toggle' + (on ? ' is-on' : '');
		toggle.setAttribute('aria-pressed', on ? 'true' : 'false');
		toggle.title = toLanguage(
			'Plays a sound, shows a notification and flashes the tab title when the queue moves on.',
			'Joue un son, affiche une notification et fait clignoter le titre de l\'onglet quand la file avance.'
		);
		toggle.innerHTML = '<span class="lounge-alerts-icon" aria-hidden="true"></span>'
			+ '<span class="lounge-alerts-label"></span>'
			+ '<span class="lounge-alerts-state"></span>'
			+ '<span class="lounge-alerts-switch" aria-hidden="true"></span>';
		toggle.querySelector('.lounge-alerts-label').textContent = toLanguage('Match alerts', 'Notifications');
		toggle.querySelector('.lounge-alerts-state').textContent = alertStateLabel(on);
		toggle.addEventListener('click', onAlertToggle);
		controls.appendChild(toggle);

		if (on && mkNotify.permission() === 'denied') {
			var warn = document.createElement('span');
			warn.className = 'lounge-alerts-hint';
			warn.textContent = toLanguage(
				'Notifications are blocked for this site — only the sound and the tab title will alert you.',
				'Les notifications sont bloquées pour ce site — seuls le son et le titre de l\'onglet vous alerteront.'
			);
			controls.appendChild(warn);
		}
		return controls;
	}

	function alertStateLabel(on) {
		if (on) return toLanguage('On', 'Activées');
		return toLanguage('Off', 'Désactivées');
	}

	function onAlertToggle() {
		var on = !loungeAlerts.enabled();
		loungeAlerts.setEnabled(on);
		// synchronously, while the click still counts as the user gesture a prompt needs
		if (on) requestAlertPermission();
		else mkNotify.clear();
		// rebuilt rather than patched, so the "blocked" hint follows the new state too
		if (currentQueue) renderWaiting(currentQueue);
	}

	function requestAlertPermission() {
		if (!loungeAlerts.enabled()) return;
		mkNotify.request(function() {
			if (currentQueue) renderWaiting(currentQueue);
		});
	}

	// queues followed from here are no news to the mini-player
	function claimSeen() {
		var unseen = myQueues.filter(function(queue) { return !seenQueues[queue.id]; });
		if (!unseen.length) return;
		unseen.forEach(function(queue) { seenQueues[queue.id] = true; });
		loungeAlerts.exclusively(function() {
			unseen.forEach(function(queue) { loungeAlerts.claim(queue.id, 'seen'); });
		});
	}

	function renderMyQueues(queue) {
		var nav = document.createElement('div');
		nav.className = 'lounge-myqueues';
		nav.setAttribute('role', 'group');
		nav.setAttribute('aria-label', toLanguage('Your queues', 'Vos files'));
		for (var i = 0; i < myQueues.length; i++) {
			var mine = myQueues[i];
			var isShown = (mine.id === queue.id);
			var btn = document.createElement('button');
			btn.type = 'button';
			btn.className = 'lounge-myqueue' + (isShown ? ' is-selected' : '');
			btn.setAttribute('aria-pressed', isShown ? 'true' : 'false');
			btn.setAttribute('data-queue', mine.id);
			btn.innerHTML = '<span class="lounge-myqueue-tier"></span> <span class="lounge-myqueue-count"></span>';
			btn.querySelector('.lounge-myqueue-tier').textContent = mine.tier_label;
			btn.querySelector('.lounge-myqueue-count').textContent =
				(isShown ? queue.members.length : mine.players) + ' / ' + mine.ready_threshold;
			btn.addEventListener('click', onMyQueueClick);
			nav.appendChild(btn);
		}
		return nav;
	}

	function onMyQueueClick() {
		if (actionInFlight) return;
		var queueId = +this.getAttribute('data-queue');
		if (currentQueue && (currentQueue.id === queueId)) return;
		var buttons = document.querySelectorAll('.lounge-myqueue');
		for (var i = 0; i < buttons.length; i++)
			buttons[i].classList.toggle('is-selected', buttons[i] === this);
		pollQueue(queueId);
	}

	function renderReleased(queue) {
		var note = document.createElement('p');
		note.className = 'lounge-released';
		var left = queue.released.join(', ');
		note.textContent = toLanguage(
			'This is the mogi you are playing: ' + queue.tier_label + '. You are no longer queued in ' + left + ', with no penalty.',
			'C\'est le mogi que vous jouez : ' + queue.tier_label + '. Vous n\'êtes plus en file dans ' + left + ', sans pénalité.'
		);
		return note;
	}

	function renderWaiting(queue) {
		var container = $('lounge-queueup');
		if (!container) return;

		loungeChat.setQueue(queue.id);
		var wasWatching = (announcedStatus !== null);
		claimSeen();
		announceStatus(queue);
		announceStart(queue, wasWatching);
		syncVoteMusic(queue.status);
		setQueuedHint(true);
		setUnloadGuard(queue.status !== 'launched');

		if (queue.status === 'launched' && queue.privgame_key) {
			renderOtherTiers();
			// the recap is already on screen and says all of this, so it stays there until the
			// room takes over rather than blinking through a second announcement
			if (sawRecap)
				goToRoom(queue);
			else
				renderLaunching(container, queue);
			return;
		}

		container.innerHTML = '';
		renderOtherTiers();
		if (myQueues.length > 1)
			container.appendChild(renderMyQueues(queue));

		var header = document.createElement('div');
		header.className = 'lounge-waiting-header';
		var label = queue.tier_label;
		header.innerHTML = '<h2>' + label + '</h2>'
			+ '<p class="lounge-waiting-count">' + queue.members.length + ' / ' + queue.ready_threshold + ' ' + toLanguage('players', 'joueurs') + '</p>';
		container.appendChild(header);

		var status = document.createElement('div');
		status.className = 'lounge-waiting-status';
		var statusText = document.createElement('p');
		statusText.className = 'lounge-waiting-text';
		status.appendChild(statusText);
		if (queue.status === 'open') {
			statusText.textContent = toLanguage(
				'Waiting for more players… you can still drop.',
				'En attente d\'autres joueurs… vous pouvez encore quitter.'
			);
		} else if (queue.status === 'locked') {
			// a lineup that divides into nothing has FFA as its only option, so there is no
			// vote to announce - it starts as soon as the wait is over
			var onlyMode = (queue.allowed_modes.length === 1) ? queue.allowed_modes[0] : null;
			var lockLeft = queue.lock_seconds_left;
			if (lockLeft === null) {
				statusText.textContent = onlyMode
					? toLanguage(
						'Queue locked. ' + onlyMode + ' starts soon.',
						'File verrouillée. ' + onlyMode + ' commence bientôt.'
					)
					: toLanguage(
						'Queue locked. Voting starts soon.',
						'File verrouillée. Le vote commence bientôt.'
					);
			} else if (onlyMode) {
				statusText.textContent = toLanguage(
					'Queue locked. ' + onlyMode + ' starts in ' + formatCountdown(lockLeft) + '.',
					'File verrouillée. ' + onlyMode + ' commence dans ' + formatCountdown(lockLeft) + '.'
				);
			} else {
				statusText.textContent = toLanguage(
					'Queue locked. Voting starts in ' + formatCountdown(lockLeft) + '.',
					'File verrouillée. Le vote commence dans ' + formatCountdown(lockLeft) + '.'
				);
			}
		} else if (queue.status === 'voting') {
			var voteLeft = queue.vote_seconds_left;
			statusText.textContent = toLanguage(
				'Vote the game mode (' + formatCountdown(voteLeft) + ' left)',
				'Votez pour le mode de jeu (' + formatCountdown(voteLeft) + ' restant)'
			);
		} else if (queue.status === 'drafting') {
			// what was settled is announced below, in the size it deserves; this line is only
			// what happens next
			statusText.textContent = (queue.draft && queue.draft.current_captain)
				? toLanguage(
					'The captains are picking their teams.',
					'Les capitaines composent leurs équipes.'
				)
				: toLanguage('The race is about to start.', 'La course va commencer.');
		}
		announceConfirm(queue);
		// above the status card: missing this one drops you from the lineup
		if (queue.confirm_due)
			container.appendChild(renderConfirmPrompt(queue));
		status.appendChild(renderAlertControls());
		container.appendChild(status);
		if (queue.released && queue.released.length && ((queue.status === 'locked') || (queue.status === 'voting')))
			container.appendChild(renderReleased(queue));
		if (queue.status === 'drafting')
			container.appendChild(renderModeVerdict(queue));

		// the team columns already account for everyone; an FFA recap has none, so it keeps the
		// lineup it was already showing
		var showLineup = (queue.status !== 'drafting') || !queue.draft || !queue.draft.teams.length;
		var list = document.createElement('ol');
		list.className = 'lounge-member-list';
		for (var i = 0; showLineup && (i < queue.members.length); i++) {
			var m = queue.members[i];
			var li = document.createElement('li');
			li.className = 'lounge-member' + (m.id === mId ? ' is-self' : '');
			li.innerHTML = '<span class="lounge-member-name"></span> <span class="lounge-member-mmr">MMR ' + m.mmr + '</span>';
			li.querySelector('.lounge-member-name').textContent = m.name;
			list.appendChild(li);
		}
		// the empty seats say what the lineup is still waiting for, rather than the count alone
		for (var j = queue.members.length; showLineup && (queue.status === 'open') && (j < queue.lock_threshold); j++) {
			var slot = document.createElement('li');
			slot.className = 'lounge-slot';
			slot.textContent = toLanguage('Waiting for a player…', 'En attente d\'un joueur…');
			list.appendChild(slot);
		}
		if (showLineup)
			container.appendChild(list);

		if (queue.status === 'voting') {
			container.appendChild(renderVoteSection(queue));
		} else if (queue.status === 'drafting') {
			if (queue.draft && queue.draft.teams.length)
				container.appendChild(renderDraft(queue.draft));
		} else {
			container.appendChild(renderQueueActions(queue));
			container.appendChild(renderBrowseHint());
		}
	}

	function renderBrowseHint() {
		var hint = document.createElement('p');
		hint.className = 'lounge-browse';
		hint.appendChild(document.createTextNode(toLanguage(
			'No need to wait here: your place is kept on every page of the site.',
			'Pas besoin d\'attendre ici : votre place est gardée sur toutes les pages du site.'
		) + ' '));
		var link = document.createElement('a');
		link.href = 'index.php';
		link.target = '_top';
		link.textContent = toLanguage('Browse MKPC', 'Retour à MKPC');
		hint.appendChild(link);
		return hint;
	}

	// "2v2" is the ladder's name for pairs, however many pairs that makes, so a lineup of eight
	// is told it is playing 2v2v2v2 rather than left to count the columns.
	function modeShape(queue) {
		var teamCount = (queue.draft && queue.draft.teams.length) ? queue.draft.teams.length : 0;
		var teamSize = parseInt(queue.mode, 10);
		if (!teamCount || !teamSize) return queue.mode;
		var parts = [];
		for (var i = 0; i < teamCount; i++) parts.push(teamSize);
		return parts.join('v');
	}

	// The vote's answer, at the size of an answer. It used to be half of a sentence in the
	// status line, which is not where anyone looks to find out what they are about to play.
	function renderModeVerdict(queue) {
		var box = document.createElement('div');
		box.className = 'lounge-verdict';
		var mode = document.createElement('p');
		mode.className = 'lounge-verdict-mode';
		mode.textContent = modeShape(queue);
		box.appendChild(mode);

		var note = '';
		if (queue.draft && !queue.draft.current_captain) {
			if (!queue.draft.teams.length)
				note = toLanguage('Everyone for themselves.', 'Chacun pour soi.');
			else if (queue.draft.captains.length)
				note = toLanguage('The captains have picked.', 'Les capitaines ont choisi.');
			else
				note = toLanguage('Teams drawn at random.', 'Équipes tirées au sort.');
		}
		if (note) {
			var line = document.createElement('p');
			line.className = 'lounge-verdict-note';
			line.textContent = note;
			box.appendChild(line);
		}
		return box;
	}

	// A drafted side is named after its captain; a drawn one has no captain to name it after.
	function renderDraftTeam(captain, members, index) {
		var col = document.createElement('section');
		col.className = 'lounge-draft-team';
		var title = document.createElement('h3');
		title.textContent = captain
			? toLanguage('Team ' + captain.name, 'Équipe ' + captain.name)
			: toLanguage('Team ' + (index + 1), 'Équipe ' + (index + 1));
		col.appendChild(title);
		var list = document.createElement('ol');
		for (var i = 0; i < members.length; i++) {
			var li = document.createElement('li');
			li.className = (captain && (members[i].id === captain.id)) ? 'is-captain' : '';
			li.textContent = members[i].name;
			list.appendChild(li);
		}
		col.appendChild(list);
		return col;
	}

	function renderDraft(draft) {
		var section = document.createElement('div');
		section.className = 'lounge-draft';

		var myTurn = draft.current_captain && (draft.current_captain.id === mId);
		var turn = document.createElement('p');
		turn.className = 'lounge-draft-turn' + (myTurn ? ' is-mine' : '');
		if (!draft.current_captain) {
			// the verdict above already says the teams are settled and how
			turn = null;
		} else if (myTurn) {
			turn.textContent = toLanguage(
				'Your pick — ' + formatCountdown(draft.seconds_left) + ' left',
				'À vous de choisir — ' + formatCountdown(draft.seconds_left) + ' restant'
			);
		} else {
			turn.textContent = toLanguage(
				draft.current_captain.name + ' is picking (' + formatCountdown(draft.seconds_left) + ' left)',
				draft.current_captain.name + ' choisit (' + formatCountdown(draft.seconds_left) + ' restant)'
			);
		}
		if (turn)
			section.appendChild(turn);

		var teams = document.createElement('div');
		teams.className = 'lounge-draft-teams';
		for (var t = 0; t < draft.teams.length; t++)
			teams.appendChild(renderDraftTeam(draft.captains[t], draft.teams[t], t));
		section.appendChild(teams);

		if (draft.available.length) {
			var pool = document.createElement('div');
			pool.className = 'lounge-draft-pool';
			for (var i = 0; i < draft.available.length; i++) {
				var m = draft.available[i];
				var btn = document.createElement('button');
				btn.type = 'button';
				btn.className = 'lounge-draft-pick';
				btn.setAttribute('data-player', m.id);
				btn.disabled = !myTurn;
				btn.innerHTML = '<span class="lounge-draft-pick-name"></span>'
					+ '<span class="lounge-draft-pick-mmr">MMR ' + m.mmr + '</span>';
				btn.querySelector('.lounge-draft-pick-name').textContent = m.name;
				btn.addEventListener('click', onDraftPickClick);
				pool.appendChild(btn);
			}
			section.appendChild(pool);

			var hint = document.createElement('p');
			hint.className = 'lounge-draft-hint';
			hint.textContent = toLanguage(
				'A captain who runs out of time gets the highest-rated player left.',
				'Un capitaine à court de temps reçoit le joueur le mieux classé restant.'
			);
			section.appendChild(hint);
		}
		return section;
	}

	function onDraftPickClick(e) {
		if (actionInFlight) return;
		var target = e.currentTarget.getAttribute('data-player');
		actionInFlight = true;
		var buttons = document.querySelectorAll('.lounge-draft-pick');
		for (var i = 0; i < buttons.length; i++) buttons[i].disabled = true;
		postJSON('lounge/draft.php', 'player=' + encodeURIComponent(target), function(data) {
			actionInFlight = false;
			if (data && data.queue)
				showQueue(data);
		});
	}

	function renderQueueActions(queue) {
		var actions = document.createElement('div');
		actions.className = 'lounge-waiting-actions';
		if (queue.status === 'open') {
			var dropBtn = document.createElement('button');
			dropBtn.type = 'button';
			dropBtn.className = 'lounge-drop';
			// rule 3a: no flickering in and out of a gathering list
			var dropWait = queue.drop_seconds_left || 0;
			dropBtn.disabled = dropWait > 0;
			dropBtn.textContent = toLanguage('Drop', 'Quitter')
				+ ((myQueues.length > 1) ? ' ' + queue.tier_label : '')
				+ (dropWait ? ' (' + dropWait + 's)' : '');
			dropBtn.addEventListener('click', onDropClick);
			actions.appendChild(dropBtn);
		} else {
			var note = document.createElement('p');
			note.className = 'lounge-waiting-note';
			note.textContent = toLanguage(
				'You can no longer drop. Closing MKPC now will count as a strike.',
				'Vous ne pouvez plus quitter. Fermer MKPC maintenant comptera comme un strike.'
			);
			actions.appendChild(note);
		}
		return actions;
	}

	function renderVoteSection(queue) {
		var section = document.createElement('div');
		section.className = 'lounge-vote';
		var hint = document.createElement('p');
		hint.className = 'lounge-vote-hint';
		hint.textContent = toLanguage(
			'If the timer runs out, the mode with the most votes wins. A tie is drawn at random,'
				+ ' and so is Random.',
			'À l\'expiration du chrono, le mode le plus voté l\'emporte. Une égalité est tirée au sort,'
				+ ' comme le vote Random.'
		);
		section.appendChild(hint);
		section.appendChild(renderModeVote(queue));
		return section;
	}

	function voteGroup(titleEn, titleFr) {
		var group = document.createElement('section');
		group.className = 'lounge-vote-group';
		var title = document.createElement('h3');
		title.className = 'lounge-vote-group-title';
		title.textContent = toLanguage(titleEn, titleFr);
		group.appendChild(title);
		return group;
	}

	function renderModeVote(queue) {
		var group = voteGroup('Game mode', 'Mode de jeu');
		var btns = document.createElement('div');
		btns.className = 'lounge-vote-buttons';
		var modes = queue.allowed_modes.concat(['Random']);
		for (var i = 0; i < modes.length; i++) {
			var mode = modes[i];
			var voteCount = queue.votes && queue.votes[mode] ? queue.votes[mode] : 0;
			var btn = document.createElement('button');
			btn.type = 'button';
			btn.className = 'lounge-vote-btn'
				+ (queue.my_vote === mode ? ' is-selected' : '');
			btn.setAttribute('data-mode', mode);
			btn.innerHTML = '<span class="lounge-vote-label"></span>'
				+ '<span class="lounge-vote-count"></span>';
			btn.querySelector('.lounge-vote-label').textContent = mode;
			btn.querySelector('.lounge-vote-count').textContent = voteCount + ' '
				+ (voteCount === 1 ? toLanguage('vote', 'vote') : toLanguage('votes', 'votes'));
			btn.addEventListener('click', onVoteClick);
			btns.appendChild(btn);
		}
		group.appendChild(btns);
		return group;
	}

	// Only for a player who never saw the recap: they have walked in on a mogi that is already
	// running, so they are told it is on and taken there without a countdown.
	function renderLaunching(container, queue) {
		container.innerHTML = '';
		var box = document.createElement('div');
		box.className = 'lounge-launching';
		box.innerHTML = '<h2></h2><p></p>';
		box.querySelector('h2').textContent = toLanguage('Match found!', 'Partie trouvée !');
		box.querySelector('p').textContent = toLanguage(
			'Launching the game…',
			'Lancement de la partie…'
		);
		container.appendChild(box);
		goToRoom(queue, 1200);
	}

	function goToRoom(queue, delay) {
		if (leavingForRoom) return;
		leavingForRoom = true;
		var url = 'online.php?mid=' + queue.multicup_id + '&ranked&key=' + queue.privgame_key;
		setTimeout(function() {
			if (window.parent && window.parent !== window) {
				window.parent.location.href = url;
			} else {
				navigate(url);
			}
		}, delay || 0);
	}

	function formatCountdown(seconds) {
		if (seconds === null || seconds === undefined) return '–';
		if (seconds < 60) return seconds + 's';
		var m = Math.floor(seconds / 60);
		var s = seconds % 60;
		return m + ':' + (s < 10 ? '0' : '') + s;
	}

	function onVoteClick() {
		sendVote(this.getAttribute('data-mode'));
	}

	function sendVote(mode) {
		if (actionInFlight) return;
		actionInFlight = true;
		var buttons = document.querySelectorAll('.lounge-vote-btn');
		for (var i = 0; i < buttons.length; i++) buttons[i].disabled = true;
		var body = 'mode=' + encodeURIComponent(mode);
		postJSON('lounge/vote.php', body, function(data) {
			actionInFlight = false;
			if (data && data.queue)
				showQueue(data);
		});
	}

	function onDropClick() {
		if (actionInFlight) return;
		actionInFlight = true;
		this.disabled = true;
		postJSON('lounge/leave.php', focusParam(), function(data) {
			actionInFlight = false;
			if (!data.error)
				mkNotify.clear();
			showQueue(data);
		});
	}

	function focusParam() {
		return currentQueue ? 'queue=' + currentQueue.id : '';
	}

	// Where an action left the player. Whatever poll was under way predates it.
	function showQueue(data) {
		if (!data.queue) {
			leaveQueueState();
			switchView('tiers');
			return;
		}
		applyQueue(data);
		if (view !== 'waiting') {
			switchView('waiting');
			return;
		}
		renderWaiting(currentQueue);
		reportStateToParent();
		scheduleNextPoll(POLL_INTERVAL_WAITING);
	}

	function applyQueue(data) {
		currentQueue = data.queue;
		if (data.queues) myQueues = data.queues;
		if (data.tiers) openTiers = data.tiers;
	}

	function leaveQueueState() {
		currentQueue = null;
		myQueues = [];
		openTiers = [];
		seenQueues = {};
		renderOtherTiers();
		announcedStatus = null;
		announcedConfirm = false;
		announcedStart = false;
		sawRecap = false;
		setUnloadGuard(false);
		setQueuedHint(false);
		syncVoteMusic(null);
		mkNotify.clear();
	}

	function renderResults(match) {
		var container = $('lounge-results');
		if (!container) return;
		container.innerHTML = '';

		var header = document.createElement('div');
		header.className = 'lounge-results-header';
		header.appendChild(lbCell('h2', null, toLanguage('Mogi results', 'Résultats du mogi')));
		header.appendChild(matchSummaryEl(match, mId));
		container.appendChild(header);

		// The same table and rating block the match page draws, so a result read on the way out
		// of a mogi and the same result looked up a week later are one screen.
		container.appendChild(matchTableEl(match, mId));
		container.appendChild(ratingUpdatesEl(match, mId));

		var actions = document.createElement('div');
		actions.className = 'lounge-results-actions';

		var back = document.createElement('button');
		back.type = 'button';
		back.className = 'lounge-results-back';
		back.textContent = toLanguage('Back to the lounge', 'Retour au lounge');
		back.addEventListener('click', function() {
			// re-enter through the ranked flow so the character gets picked again
			if (window.top !== window.self)
				window.top.location.href = 'ranked.php';
			else
				navigate('ranked.php');
		});
		actions.appendChild(back);

		var discord = discordLink();
		if (discord)
			actions.appendChild(discord);
		container.appendChild(actions);
	}

	// The results are where a mogi ends, which is where the Discord has something to offer:
	// the post-match talk happens there. Cloned off the rules panel so the invite and the logo
	// are spelled once.
	function discordLink() {
		var source = document.querySelector('.lounge-rules .lounge-discord');
		if (!source) return null;
		var link = source.cloneNode(false);
		var logo = source.querySelector('svg');
		if (logo) link.appendChild(logo.cloneNode(true));
		link.appendChild(document.createTextNode(
			toLanguage('Continue on Discord', 'Continuer sur Discord')
		));
		return link;
	}

	function switchView(next) {
		view = next;
		var queueUp = $('lounge-queueup');
		var tiers = $('lounge-tiers');
		var results = $('lounge-results');
		if (!queueUp || !tiers) return;
		renderOtherTiers();
		if (view === 'results') {
			loungeChat.showResults(mResultKey);
			queueUp.style.display = 'none';
			tiers.style.display = 'none';
			if (results) results.style.display = '';
			return;
		}
		if (results) results.style.display = 'none';
		if (view === 'tiers') {
			loungeChat.hide();
			queueUp.style.display = 'none';
			tiers.style.display = '';
		} else {
			tiers.style.display = 'none';
			queueUp.style.display = '';
		}
		scheduleNextPoll(0);
	}

	function scheduleNextPoll(delay) {
		if (pollTimer) clearTimeout(pollTimer);
		pollId++;
		if (delay <= 0) {
			pollOnce();
		} else {
			pollTimer = setTimeout(pollOnce, delay);
		}
	}

	// The overlay's close button lives in the parent window, which can see none of this. It
	// needs to know whether the player is in a lineup, because goToRoom() navigates the parent
	// - a lounge that has been thrown away can never take anyone to their race.
	function reportStateToParent() {
		if (!window.parent || (window.parent === window)) return;
		// the one closest to gathering, when there are several
		var closest = null;
		for (var i = 0; i < myQueues.length; i++) {
			if (!closest || (myQueues[i].players > closest.players)) closest = myQueues[i];
		}
		window.parent.postMessage({
			mkpcLounge: true,
			queued: !!currentQueue,
			status: currentQueue ? currentQueue.status : null,
			voteMusic: voteMusicWanted,
			players: closest ? closest.players : 0,
			threshold: closest ? closest.lock_threshold : 0,
			strikes: lastPlayerState ? (lastPlayerState.strikes || 0) : 0
		}, location.origin);
	}

	function pollOnce() {
		if (view !== 'tiers') {
			pollQueue(currentQueue ? currentQueue.id : 0);
			return;
		}
		var id = ++pollId;
		postJSON('lounge/tiers.php', '', function(data) {
			if (id !== pollId) return;
			if (!data || data.error) {
				pollTimer = setTimeout(pollOnce, POLL_INTERVAL_TIERS);
				return;
			}
			// joined from another tab
			if (data.queued) {
				initQueueView();
				return;
			}
			lastPlayerState = data.player;
			renderPlayerStrip(data.player);
			renderTierScreen(data);
			reportStateToParent();
			pollTimer = setTimeout(pollOnce, POLL_INTERVAL_TIERS);
		});
	}

	function pollQueue(queueId) {
		if (pollTimer) clearTimeout(pollTimer);
		var id = ++pollId;
		postJSON('lounge/poll.php', 'queue=' + queueId + loungeChat.pollParams(), function(data) {
			if (id !== pollId) return;
			if (!data || data.error) {
				pollTimer = setTimeout(pollOnce, POLL_INTERVAL_WAITING);
				return;
			}
			if (data.player) {
				lastPlayerState = data.player;
				renderPlayerStrip(data.player);
			}
			if (!data.queue) {
				leaveQueueState();
				switchView('tiers');
				reportStateToParent();
				return;
			}
			applyQueue(data);
			loungeChat.receive(data.chat);
			renderWaiting(currentQueue);
			reportStateToParent();
			pollTimer = setTimeout(pollOnce, POLL_INTERVAL_WAITING);
		});
	}

	function init() {
		setupTabs();
		if (mResultKey) {
			loadResults(0);
			return;
		}
		initQueueView();
	}

	// Every player lands here the moment the last race ends, and only one of their requests
	// rates the mogi: the others can arrive first, so an unrated mogi is asked for again.
	var RESULTS_RETRY_INTERVAL = 2000;
	var RESULTS_RETRY_MAX = 30;
	function loadResults(attempt) {
		postJSON('lounge/result.php', 'key=' + encodeURIComponent(mResultKey), function(data) {
			if (data && data.player) renderPlayerStrip(data.player);
			if (data && data.match) {
				renderResults(data.match);
				switchView('results');
				if (!data.match.ended_at && !data.match.cancelled_reason && (attempt < RESULTS_RETRY_MAX))
					setTimeout(function() { loadResults(attempt + 1); }, RESULTS_RETRY_INTERVAL);
			} else if (!attempt) {
				mResultKey = null;
				initQueueView();
			}
		});
	}

	function initQueueView() {
		postJSON('lounge/poll.php', '', function(data) {
			if (data && data.player) renderPlayerStrip(data.player);
			if (data && data.queue) {
				applyQueue(data);
				switchView('waiting');
			} else {
				setQueuedHint(false);
				switchView('tiers');
			}
		});
	}

	if (document.readyState === 'loading')
		document.addEventListener('DOMContentLoaded', init);
	else
		init();
})();
