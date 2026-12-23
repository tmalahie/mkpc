var defaultGameOptions = {
	team: false,
	manualTeams: false,
	friendlyFire: false,
	nbTeams: 2,
	teamOpts: 0,
	localScore: false,
	friendly: false,
	minPlayers: 2,
	maxPlayers: 12,
	cc: 150,
	mirror: false,
	itemDistrib: 0,
	ptDistrib: 0,
	cpu: false,
	cpuCount: 2,
	cpuLevel: 0,
	cpuNames: null,
	cpuChars: null,
	timeTrial: false,
	noBumps: false,
	noJump: false,
	noRd: false,
	doubleItems: true
};
function isCustomOptions(linkOptions) {
	if (linkOptions) {
		for (var key in defaultGameOptions) {
			if ((linkOptions[key] !== undefined) && (linkOptions[key] != defaultGameOptions[key]))
				return true;
		}
	}
	return false;
}
var ccInterpolations = [
	[0,0],
	[50,0.7],
	[100,0.85],
	[150,1],
	[200,1.5],
	[1000,10]
];
function getRelSpeedFromCc(cc) {
	for (var i=0;i<ccInterpolations.length;i++) {
		if (cc < ccInterpolations[i][0])
			return (ccInterpolations[i-1][1] + (ccInterpolations[i][1]-ccInterpolations[i-1][1]) * (cc - ccInterpolations[i-1][0]) / (ccInterpolations[i][0]-ccInterpolations[i-1][0]));
	}
	return ccInterpolations[ccInterpolations.length-1][1];
}
function getCcConstraint(cl) {
	var clConstraints = cl.data.constraints;
	for (var i=0;i<clConstraints.length;i++) {
		var clConstraint = clConstraints[i];
		if (clConstraint.type === "cc")
			return clConstraint.value + (clConstraint.mirror ? "m":"");
	}
}
function getActualCc() {
	for (var i=0;i<ccInterpolations.length;i++) {
		if (fSelectedClass < ccInterpolations[i][1])
			return Math.round((ccInterpolations[i-1][0] + (ccInterpolations[i][0]-ccInterpolations[i-1][0]) * (fSelectedClass - ccInterpolations[i-1][1]) / (ccInterpolations[i][1]-ccInterpolations[i-1][1])));
	}
	return ccInterpolations[ccInterpolations.length-1][0];
}
function cappedRelSpeed(oKart) {
	var fSize = (oKart && oKart.size!==undefined) ? sizeSpeedRatio(oKart) : 1;
	return Math.min(Math.max(fSelectedClass*fSize, 0.37), 2.7);
}
function getMirrorFactor() {
	return bSelectedMirror ? -1 : 1;
}
function handleCcSelectChange(oSelect,oScr, onSubmit) {
	if (oSelect.value == -1) {
		var oForm = showGamePopup({
			container: oScr,
			elements: [
				'<label>'+toLanguage("Class", "Cylindrée&nbsp;")+': <input type="number" style="font-size: '+ Math.round(iScreenScale*2.5) +'px" name="cc" value="'+ parseInt(oSelect.currentValue) +'" style="width: 3em" required min="1" max="999" /></label>',
				'<label><input type="checkbox" style="transform: scale('+ Math.round(iScreenScale/4) +')" name="mirror" '+ (oSelect.currentValue.endsWith("m") ? ' checked="checked"':'') +' />&nbsp;'+ toLanguage("Mirror", "Miroir") +'</label>',
			],
			submitVal: toLanguage("Confirm", "Valider"),
			submit: function(e) {
				var customNb = +e.target.elements["cc"].value;
				var customMirror = +e.target.elements["mirror"].checked;
				onSubmit(oSelect, customNb,customMirror);
				oSelect.currentValue = oSelect.value;
			},
			close: function() {
				oSelect.value = oSelect.currentValue;
			}
		});
		oForm.querySelector('input[name="cc"]').select();
	}
	else
		oSelect.currentValue = oSelect.value;
}

function isJumpEnabled() {
    return !(isOnline && shareLink.options && shareLink.options.noJump);
}
function isRdDisabled() {
	if (clLocalVars.rdDisabled) return true;
    if (isOnline && shareLink.options && shareLink.options.noRd) return true;
	return false;
}
function isLocalScore() {
	if (isOnline)
		return (shareLink.options && shareLink.options.localScore);
	return true;
}
function timeTrialMode() {
	if (course == "CM")
		return true;
	if (isOnline && shareLink.options && shareLink.options.timeTrial)
		return true;
	return false;
}
