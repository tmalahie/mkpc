// How many race updates may be in flight at once. A player with a high but steady ping needs
// several of them to send as often as the others; on a connection that can't keep up, they would
// only queue up and arrive late.
//
// So updates overlap only as long as the round trips stay close to the shortest recent one. When
// they get longer, fail or time out, it goes back to one update at a time, which slows down by
// itself with the connection.
//
// Times are passed by the caller, in ms: nothing here reads the clock or the game state.
var SYNC_WINDOW_MAX = 4;
function createSyncWindow(tick) {
	var OVERLAP_INTERVAL = 2*tick;
	var BASE_PERIOD = 5000;
	var MIN_TIMEOUT = 5000, MAX_TIMEOUT = 30000;
	var MIN_HOLD = 500, MAX_HOLD = 30000;

	var pending = [];
	var size = 1;
	var lastSentAt = -Infinity;
	var retryAt = -Infinity;
	var failures = 0, lastFailedAt = -Infinity;
	// Shortest round trips of the current period and of the one before. Only an update sent alone can
	// start a new period: the others may be waiting for each other, which would pass for a high ping.
	var minRtt = Infinity, previousMinRtt = Infinity, periodStart = null;
	var lateSince = null, lastLateRtt = null, longerCount = 0;
	var lastCutAt = -Infinity, growAt = -Infinity, hold = MIN_HOLD;

	function baseRtt() {
		return Math.min(minRtt, previousMinRtt);
	}
	function lateRtt() {
		return baseRtt()*1.25 + tick;
	}
	// Close enough to the shortest one to try one more update at once: on a slow link, the first ones to
	// overlap already take longer.
	function steadyRtt() {
		return baseRtt()*1.1 + tick;
	}
	function maxSize() {
		var base = baseRtt();
		if (base === Infinity) return 1;
		if (base <= OVERLAP_INTERVAL) return 1;
		return Math.min(SYNC_WINDOW_MAX, Math.ceil(base/OVERLAP_INTERVAL) + 1);
	}
	function recordRtt(rtt, now, isAlone) {
		if (periodStart === null)
			periodStart = now;
		else if (isAlone && (now - periodStart >= BASE_PERIOD)) {
			previousMinRtt = minRtt;
			minRtt = Infinity;
			periodStart = now;
		}
		minRtt = Math.min(minRtt, rtt);
	}
	// A passing stall delays the updates that were in flight, which then arrive together: the last ones
	// waited less. A queue is when each one waits longer than the one before, or when an update sent
	// after a first late answer is late too.
	function isQueuing(request, rtt, now) {
		if (rtt <= lateRtt()) {
			lateSince = null;
			return false;
		}
		if (lateSince === null) {
			lateSince = now;
			lastLateRtt = rtt;
			longerCount = 0;
			return false;
		}
		longerCount = (rtt > lastLateRtt) ? longerCount+1 : 0;
		lastLateRtt = rtt;
		return (request.sentAt >= lateSince) || (longerCount >= 2);
	}
	function shrink(now, newSize, newHold) {
		hold = newHold;
		size = newSize;
		lastCutAt = now;
		growAt = now + hold;
	}
	function remove(request) {
		var index = pending.indexOf(request);
		if (index === -1) return false;
		pending.splice(index, 1);
		return true;
	}

	return {
		canSend: function(now) {
			if (now < retryAt) return false;
			if (!pending.length) return true;
			// the game ticks are a few ms early or late
			if (now - lastSentAt < OVERLAP_INTERVAL - tick/2) return false;
			if (now - pending[0].sentAt > lateRtt()) return false;
			return pending.length < Math.floor(size);
		},
		sent: function(now) {
			var request = {sentAt: now, isAlone: !pending.length};
			pending.push(request);
			lastSentAt = now;
			return request;
		},
		received: function(request, now) {
			if (!remove(request)) return;
			var rtt = now - request.sentAt;
			recordRtt(rtt, now, request.isAlone);
			failures = 0;
			if (isQueuing(request, rtt, now)) {
				lateSince = null;
				if (size > 1) {
					// a connection that slows down whenever updates overlap is tried less and less often
					var isRepeated = (now - lastCutAt <= 2*hold + 5000);
					shrink(now, Math.max(1, size/2), isRepeated ? Math.min(MAX_HOLD, hold*2) : MIN_HOLD);
				}
			}
			else if ((rtt <= steadyRtt()) && (now >= growAt))
				size += 1/size;
			size = Math.min(size, maxSize());
		},
		failed: function(request, now) {
			if (!remove(request)) return;
			// several updates lost together count as one failure
			var isSameFailure = (request.sentAt <= lastFailedAt);
			shrink(now, 1, MIN_HOLD);
			lastFailedAt = now;
			if (isSameFailure) return;
			// the first retry is immediate, the next ones are spaced out
			if (failures)
				retryAt = now + Math.min(1000, tick*Math.pow(2, failures));
			failures++;
		},
		// Updates to give up on: no answer for too long, or still none a round trip after the answer to
		// one sent later.
		getLost: function(now) {
			var timeout = Math.min(MAX_TIMEOUT, MIN_TIMEOUT*Math.pow(2, failures));
			return pending.filter(function(request) {
				return (now - request.sentAt > timeout) || (now - request.overtakenAt > lateRtt());
			});
		},
		markOvertaken: function(request, now) {
			for (var i=0;i<pending.length && pending[i]!==request;i++)
				pending[i].overtakenAt = pending[i].overtakenAt || now;
		},
		getState: function() {
			return {size: Math.floor(size), max: maxSize(), pending: pending.length, baseRtt: baseRtt()};
		}
	};
}
