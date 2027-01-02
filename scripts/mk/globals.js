var pause, chatting = false;
var aPlayers = new Array(), aPlaces = new Array(), aScores = new Array(), aTeams = new Array(), aPseudos = new Array(), aControllers = new Array(), aTracksHist = new Array(), iRaceCount = 0;
var fInfos;
var formulaire;
var baseCp, baseCp0, pUnlockMap;
var customDecorData = {};
var customBgData = {};
var customOffroadData = {};
var nBasePersos, customPersos;
// set by online.php only; declared here so the other pages loading mk.js keep them undefined
var isRanked, rankedPerso;
var selectedDifficulty;
var updateCtnFullScreen;
var isFirstLoad = true;
var webGLContextUnrecoverable = false;
var webGLContextLossCount = 0;
var webGLCanvases = [];
var webGLTextureOutOfMemoryLogged = false;
var selectedCc = localStorage.getItem("cc") || "150";
var selectedMirror = !!localStorage.getItem("mirror");
var selectedNbTeams = localStorage.getItem("nbTeams") || "2";
var selectedFriendlyFire = !!localStorage.getItem("friendlyFire");
var selectedTeamOpts = 0;
var selectedDoubleItems = (localStorage.getItem("doubleitems") != 0);
var knockoutOptions = getStoredKnockoutOptions();
var selectedKnockout = localStorage.getItem("knockout") ? knockoutOptions : null;
if (typeof knockoutAvailable === 'undefined') {
	var knockoutAvailable = false;
}
function getStoredKnockoutOptions() {
	try {
		var storedValue = JSON.parse(localStorage.getItem("knockoutOpts"));
		if (storedValue)
			return {elims: +storedValue.elims || 0, laps: +storedValue.laps || 0, interval: +storedValue.interval || 1};
	}
	catch (e) {
	}
	return {elims: 0, laps: 0, interval: 1};
}
if (typeof edittingCircuit === 'undefined') {
	var edittingCircuit = false;
}
if (typeof cupOpts === 'undefined') {
	var cupOpts = {};
}
else {
	if (cupOpts.keyid) {
		try {
			cupOpts = JSON.parse(sessionStorage.getItem("cupopt."+cupOpts.keyid));
		}
		catch (e) {
		}
		if (!cupOpts) cupOpts = {};
	}
}
if (typeof dCircuits === 'undefined') {
	var dCircuits = lCircuits;
}
var isOnline = (page=="OL");
var isMCups = (isCup && (NBCIRCUITS>4));
var clRuleVars = {};
var clGlobalVars;
function xhr(page, send, onload, backoff) {
	if (!backoff)
		backoff = 1000;
	var xhr_object;
	if (window.XMLHttpRequest || window.ActiveXObject) {
		if (window.ActiveXObject) {
			try {
				xhr_object = new ActiveXObject("Msxml2.XMLHTTP");
			}
			catch(e) {
				xhr_object = new ActiveXObject("Microsoft.XMLHTTP");
			}
		}
		else
			xhr_object = new XMLHttpRequest();
	}
	xhr_object.open("POST", "api/"+page, true);
	xhr_object.setRequestHeader("Content-Type", "application/x-www-form-urlencoded");
	xhr_object.setRequestHeader("If-Modified-Since", "Wed, 15 Nov 1995 00:00:00 GMT");
	try {
		xhr_object.onload = function () {
			if (xhr_object.status == 200) {
				if (!onload(xhr_object.responseText)) {
					setTimeout(function() {
						xhr(page,send,onload,backoff*2);
					}, backoff);
				}
			}
			else
				xhr_object.onerror();
		};
		xhr_object.onerror = function () {
			setTimeout(function() {
				xhr(page,send,onload, backoff*2);
			}, backoff);
		};
	}
	catch (e) {
		xhr_object.onreadystatechange = function () {
			if ((xhr_object.readyState == 4) && !onload(xhr_object.responseText)) {
				setTimeout(function() {
					xhr(page,send,onload,backoff*2);
				}, backoff);
			}
		};
	}
	xhr_object.send(send);
}

var selectPerso;
if (typeof selectedTeams === 'undefined') {
	var selectedTeams = 0;
}
if (typeof challenges === 'undefined') {
	var challenges = {mcup:[],cup:[],track:[]};
	var clRewards = [];
}
if (typeof cupPayloads === 'undefined') {
	var cupPayloads = [];
}
var cupIDs = cupPayloads.map(function(cupPayload) {
	return cupPayload.id;
});
//challenges["track"]["4749"].list = [challenges["track"]["4749"].list[1]];
var challengesForCircuit;

var onlineSpectatorId;

var gamepadMenuEventsHandler;
var updateVolumeSettings;

