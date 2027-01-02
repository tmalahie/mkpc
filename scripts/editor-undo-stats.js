// Measures how members use undo in the complete editor: one editor_undo_measured event per page,
// described in .claude/docs/analytics.md. It only watches the functions of editor.js from the
// outside, so the editor behaves the same whether this file loads, fails or is removed.
//
// Opening a tool replays the clicks that draw its shapes, which fills the undo history with steps
// the member never made ("inherited"). The steps of the member's own edits are "own".
(function() {
	var MAX_COUNT = 1000;
	var MAX_OWN_STATES = 30;
	var FIELDS = [
		"exposed", "edited",
		"inherited_undo", "inherited_first", "inherited_steps", "inherited_rebuilt",
		"edited_after", "saved_after", "redone",
		"own_undo", "own_steps", "own_rebuilt"
	];

	var broken = false, sent = false;
	var openings = [], opening = null;
	var stepOrigins;
	var selecting = 0, replaying = 0;
	var knownVersion, unsaved = false;

	function safely(callback, arg) {
		if (broken) return;
		try {
			return callback(arg);
		}
		catch (e) {
			broken = true;
		}
	}
	function watch(name, before, after) {
		var original = window[name];
		window[name] = function() {
			var context = safely(before);
			try {
				return original.apply(this, arguments);
			}
			finally {
				safely(after, context);
			}
		};
	}

	// A replay leaves out some of the lists that are empty
	function isBlank(value) {
		return (value === undefined) || (Array.isArray(value) && !value.length);
	}
	function sameState(a, b) {
		if ((a === b) || (isBlank(a) && isBlank(b))) return true;
		if (!a || !b || (typeof a !== "object") || (typeof b !== "object")) return false;
		if (Array.isArray(a) !== Array.isArray(b) || (a.length !== b.length)) return false;
		for (var key in a) {
			if (!sameState(a[key], b[key])) return false;
		}
		for (var key in b) {
			if (!(key in a) && !isBlank(b[key])) return false;
		}
		return true;
	}

	// A refresh of the same tool (paste, change of decor type...) also replays the shapes, and
	// replaces the member's own steps. Those that lead back to a state they edited are still theirs.
	function labelReplayedSteps(rebuilt) {
		var firstOwn = historyData.length;
		for (var i=0;i<firstOwn;i++) {
			for (var j=0;j<opening.ownStates.length;j++) {
				if (sameState(historyData[i], opening.ownStates[j])) {
					firstOwn = i;
					break;
				}
			}
		}
		for (var i=0;i<historyData.length;i++) {
			if (!stepOrigins.has(historyData[i]))
				stepOrigins.set(historyData[i], { own: i >= firstOwn, rebuilt: rebuilt });
		}
		if (historyData.length && !stepOrigins.get(historyData[0]).own)
			opening.exposed = true;
	}

	// The server only gives a new version once the track is stored
	function noteSave() {
		if (dataVersion === knownVersion) return;
		knownVersion = dataVersion;
		unsaved = false;
		for (var i=0;i<openings.length;i++) {
			if (openings[i].undone > 0)
				openings[i].saved_after = true;
		}
	}

	function onModeSelected() {
		var override = lapOverrides[selectedLapOverride].modesData;
		var isSet = override[currentMode].isSet;
		var isSameTool = opening && (opening.tool === currentMode) && (opening.override === override) && (opening.isSet === isSet);
		if (!isSameTool) {
			// An opening left behind is only counted from then on
			if (opening)
				opening.ownStates = opening.override = null;
			opening = {
				tool: currentMode, override: override, isSet: isSet,
				ownStates: [], undone: 0,
				inherited_steps: 0, own_steps: 0
			};
			openings.push(opening);
		}
		labelReplayedSteps(!!isSameTool);
	}

	function onEdited() {
		var state = historyData[historyData.length-1];
		stepOrigins.set(state, { own: true, rebuilt: false });
		opening.ownStates.push(state);
		if (opening.ownStates.length > MAX_OWN_STATES)
			opening.ownStates.shift();
		opening.edited = true;
		if (opening.undone > 0)
			opening.edited_after = true;
		unsaved = true;
	}

	function beforeReplay(steps, customHandler) {
		replaying++;
		noteSave();
		var tool = editorTools[currentMode];
		if (tool[customHandler] || !steps.length) return null;
		return { origin: stepOrigins.get(steps[steps.length-1]), data: tool.data };
	}
	function onUndone(step) {
		replaying--;
		if (!step) return;
		stepOrigins.set(step.data, step.origin);
		labelReplayedSteps(false);
		unsaved = true;
		if (step.origin.own) {
			opening.own_undo = true;
			opening.own_steps++;
			if (step.origin.rebuilt)
				opening.own_rebuilt = true;
			return;
		}
		if (!opening.inherited_undo) {
			opening.inherited_undo = true;
			opening.inherited_first = !opening.edited;
		}
		opening.inherited_steps++;
		opening.undone++;
		if (step.origin.rebuilt)
			opening.inherited_rebuilt = true;
	}
	function onRedone(step) {
		replaying--;
		if (!step) return;
		stepOrigins.set(step.data, step.origin);
		unsaved = true;
		if (!step.origin.own)
			opening.undone--;
	}

	function summarize() {
		var tools = {};
		var isExposed = false;
		for (var i=0;i<openings.length;i++) {
			var iOpening = openings[i];
			if (!iOpening.exposed) continue;
			isExposed = true;
			iOpening.redone = iOpening.inherited_undo && !iOpening.undone && !iOpening.saved_after;
			var counts = tools[iOpening.tool];
			if (!counts) {
				counts = tools[iOpening.tool] = {};
				for (var j=0;j<FIELDS.length;j++)
					counts[FIELDS[j]] = 0;
			}
			for (var j=0;j<FIELDS.length;j++)
				counts[FIELDS[j]] = Math.min(counts[FIELDS[j]] + Number(iOpening[FIELDS[j]] || 0), MAX_COUNT);
		}
		return isExposed ? tools : null;
	}
	function send() {
		if (sent) return;
		sent = true;
		noteSave();
		var tools = summarize();
		if (!tools) return;
		var data = new FormData();
		data.append("event", "editor_undo_measured");
		data.append("editor", isBattle ? "battle" : "race");
		data.append("unsaved", unsaved ? 1 : 0);
		for (var tool in tools) {
			for (var field in tools[tool])
				data.append("tools["+ tool +"]["+ field +"]", tools[tool][field]);
		}
		navigator.sendBeacon("api/browserEvent.php", data);
	}

	safely(function() {
		stepOrigins = new WeakMap();
		knownVersion = dataVersion;
		watch("selectMode", function() {
			selecting++;
			noteSave();
		}, function() {
			selecting--;
			if (!selecting && !replaying)
				onModeSelected();
		});
		watch("storeHistoryData", function() {
			if (!selecting)
				noteSave();
		}, function() {
			if (!selecting)
				onEdited();
		});
		watch("undo", function() {
			return beforeReplay(historyData, "onundo");
		}, onUndone);
		watch("redo", function() {
			return beforeReplay(historyUndo, "onredo");
		}, onRedone);
		window.addEventListener("pagehide", function() {
			safely(send);
		});
	});
})();
