function baseCustomPersos() {
	var res = {};
	if (typeof characterRoster !== "undefined") {
		for (var i=0;i<characterRoster.length;i++) {
			var perso = characterRoster[i];
			if (!baseCp0[perso.sprites])
				res[perso.sprites] = perso;
		}
	}
	return res;
}

var itemDistribution;
var ptsDistribution;

var oBgLayers = new Array();
var oPlayers = new Array();
if (!pause) {
	if (!baseCp0) {
		baseCp0 = {};
		pUnlockMap = {};
		var i = 0;
		for (joueurs in cp) {
			baseCp0[joueurs] = cp[joueurs];
			pUnlockMap[joueurs] = pUnlocked[i];
			i++;
		}
		if (typeof characterRoster !== "undefined") {
			cp = {};
			for (var i=0;i<characterRoster.length;i++) {
				var perso = characterRoster[i];
				if (baseCp0[perso.sprites])
					cp[perso.sprites] = baseCp0[perso.sprites];
				else {
					cp[perso.sprites] = [perso.acceleration,perso.speed,perso.handling,perso.mass];
					pUnlockMap[perso.sprites] = perso.unlocked;
				}
			}
		}
	}
	if (baseCp)
		cp = baseCp;
	baseCp = {};
	customPersos = baseCustomPersos();
	nBasePersos = 0;
	for (joueurs in cp) {
		aPlayers.push(joueurs);
		baseCp[joueurs] = cp[joueurs];
		nBasePersos++;
	}
}

var strPlayer = new Array();
var oMap;
var lMaps, pMaps;
var iDificulty = (cupOpts && cupOpts.gp && cupOpts.gp.difficulty != null) ? (4 + cupOpts.gp.difficulty * 0.5) : 5, iTeamPlay = selectedTeams, fSelectedClass, bSelectedMirror;
var gpDefaultRoster = false;
function buildCpuRoster() {
	aPlayers = [];
	for (var joueurs in cp) {
		if (pUnlockMap[joueurs])
			aPlayers.push(joueurs);
	}
	aPlayers.sort(function(){return 0.5-Math.random()});
	var gpNbPlayers = (cupOpts && cupOpts.gp && cupOpts.gp.cpus && cupOpts.gp.cpus.length) ? (cupOpts.gp.cpus.length + 1) : 8;
	var nbPlayers = (course!="GP") ? fInfos.nbPlayers : gpNbPlayers;
	if (aPlayers.length < nbPlayers) {
		var aLength = aPlayers.length;
		aPlayers.length = aPlayers.length*Math.ceil(nbPlayers/aPlayers.length);
		for (var i=aLength;i<aPlayers.length;i++)
			aPlayers[i] = aPlayers[i%aLength];
	}
	else {
		for (var i=0;i<aPlayers.length;i++) {
			var joueur = aPlayers[i];
			for (var j=0;j<strPlayer.length;j++) {
				if (strPlayer[j] == joueur) {
					aPlayers.splice(i,1);
					i--;
					break;
				}
			}
		}
	}
	var oSuppr = aPlayers.length-nbPlayers+strPlayer.length;
	aPlayers.splice(0,oSuppr);
	if (course == "GP" && cupOpts && cupOpts.gp && cupOpts.gp.cpus) {
		var cpus = cupOpts.gp.cpus;
		function assignDriver(i, perso) {
			if (aPlayers[i] === perso)
				return;
			for (var j=0;j<aPlayers.length;j++) {
				if (j != i && aPlayers[j] === perso) {
					if (j < i && cpus[j] && cpus[j].driver)
						continue;
					aPlayers[j] = aPlayers[i];
					aPlayers[i] = perso;
					return;
				}
			}
			aPlayers[i] = perso;
		}
		for (var i=0;i<cpus.length && i<aPlayers.length;i++) {
			var pickedDriver = cpus[i].driver;
			if (typeof pickedDriver === "number") {
				var cc = (typeof cupCustomChars !== "undefined") ? cupCustomChars[pickedDriver] : null;
				if (cc) {
					if (!cp[cc.sprites]) {
						cp[cc.sprites] = [cc.acceleration,cc.speed,cc.handling,cc.mass];
						if (typeof customPersos !== "undefined")
							customPersos[cc.sprites] = cc;
					}
					assignDriver(i, cc.sprites);
				}
			}
			else if (pickedDriver && (cp[pickedDriver] || isCustomPerso(pickedDriver)))
				assignDriver(i, pickedDriver);
		}
	}
}
function applyMulticupCupOpts(cupIdx) {
	if (typeof cupPayloads === 'undefined' || !cupPayloads[cupIdx]) return;
	var cupOptions = cupPayloads[cupIdx].options || {};
	cupOpts.gp = cupOptions.gp;
	if (course == "GP") {
		if (cupOpts.gp && cupOpts.gp.cc != null) {
			fSelectedClass = getRelSpeedFromCc(cupOpts.gp.cc);
			bSelectedMirror = !!cupOpts.gp.mirror;
		}
		else {
			fSelectedClass = getRelSpeedFromCc(+selectedCc);
			bSelectedMirror = selectedMirror;
		}
		iDificulty = (cupOpts.gp && cupOpts.gp.difficulty != null) ? (4 + cupOpts.gp.difficulty * 0.5) : 5;
		if (gpDefaultRoster) {
			buildCpuRoster();
			resetScores();
		}
	}
}
var iRecord;
var iTrajet;
var jTrajets;
var iLapTimes;
var gPersos = new Array();
var gRecord;
var gSelectedPerso;
var gOverwriteRecord;
var selectedItemDistrib;
var selectedPtDistrib;
var oDoubleItemsEnabled;
if (pause) {
	strPlayer = fInfos.player;
	selectedItemDistrib = fInfos.distribution;
	selectedPtDistrib = fInfos.ptsdistrib;
	fSelectedClass = fInfos.cc;
	bSelectedMirror = fInfos.mirror;
	oDoubleItemsEnabled = !!fInfos.double_items;
	oMap = oMaps["map"+fInfos.map];
	clSelected = fInfos.cl;
	if (course != "CM")
		iDificulty = fInfos.difficulty;
	else {
		iTrajet = fInfos.my_route;
		gPersos = fInfos.perso;
		jTrajets = fInfos.cpu_route;
		gRecord = fInfos.my_record;
		gOverwriteRecord = fInfos.ow_record;
		if (gOverwriteRecord == 2) gOverwriteRecord = 1;
		iRecord = fInfos.record;
		iLapTimes = fInfos.lap_times;
		gSelectedPerso = fInfos.selPerso;
	}
}

function resetGame(strMap) {
	oMap = oMaps[strMap];
	loadMap();
}

