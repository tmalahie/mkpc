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
var timerElements = [];
var oMap;
var lMaps, pMaps;
var iDificulty = (cupOpts && cupOpts.gp && cupOpts.gp.difficulty != null) ? (4 + cupOpts.gp.difficulty * 0.5) : 5, iTeamPlay = selectedTeams, fSelectedClass, bSelectedMirror;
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


var timer = 0;
var timerMS;
var lapTimers = new Array();
var aKarts = new Array();
var bRunning = false;
var bCounting = false;
function getActualGameTimeMS() {
	if (timerMS != undefined)
		return timerMS;
	return (timer-1)*SPF;
}
function getActualGameTime() {
	return getActualGameTimeMS()/1000;
}
