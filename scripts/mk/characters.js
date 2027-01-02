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
function isCustomPerso(playerName, opts) {
	if (!opts) opts = {};
	if (playerName.startsWith("cp-")) {
		if (!customPersos[playerName] || opts.forceReload) {
			cp[playerName] = [0.5,0.5,0.5,0.5];
			var defaultIc = PERSOS_DIR + playerName + "-ld.png";
			customPersos[playerName] = {
				"name": language ? "Deleted character":"Perso supprimé",
				"map": defaultIc,
				"podium": defaultIc,
				"music" : "mario"
			};
			xhr("getCP.php", "perso="+playerName+(opts.own ? "&own=1":""), function(res) {
				if (res == -1) {
					if (opts.callback)
						opts.callback(perso);
					return true;
				}
				if (!res)
					return false;
				var perso;
				try {
					perso = JSON.parse(res);
				}
				catch (e) {
					return false;
				}
				cp[playerName][0] = perso.acceleration;
				cp[playerName][1] = perso.speed;
				cp[playerName][2] = perso.handling;
				cp[playerName][3] = perso.mass;
				customPersos[playerName] = perso;
				if (opts.callback)
					opts.callback(perso);
				return true;
			});
		} else if (opts.callback)
			opts.callback(perso);
		return true;
	}
	return false;
}
function getWinnerSrc(playerName) {
	if (isCustomPerso(playerName))
		return customPersos[playerName].podium;
	return "images/winners/w_"+ playerName +".png";
}
function getEndingSrc(playerName) {
	if (isCustomPerso(playerName))
		playerName = customPersos[playerName].music;
	if (baseCp0[playerName])
		return "musics/endings/ending_"+playerName+".mp3";
	return playerName;
}
function getStarSrc(playerName) {
	if (isCustomPerso(playerName))
		return PERSOS_DIR + playerName + "-star.png";
	return "images/star/star_" + playerName +".png";
}
function getSpriteSrc(playerName) {
	if (isCustomPerso(playerName))
		return PERSOS_DIR + playerName + ".png";
	return "images/sprites/sprite_" + playerName +".png";
}
function toPerso(sPerso) {
	if (isCustomPerso(sPerso))
		return customPersos[sPerso].name;
	var res = sPerso;
	if (language) {
		if (sPerso == "maskass")
			res = "shy guy";
		else if (sPerso == "skelerex")
			res = "dry bones";
		else if (sPerso == "harmonie")
			res = "rosalina";
		else if (sPerso == "roi_boo")
			res = "king boo";
		else if (sPerso == "frere_marto")
			res = "hammer bro";
		else if (sPerso == "bowser_skelet")
			res = "dry bowser";
		else if (sPerso == "flora_piranha")
			res = "petey piranha";
	}
	else {
		if (sPerso == "frere_marto")
			res = "frère marto";
	}
	res = res.replace(/_/g, " ");
	res = ucwords(res);
	return res;
}
