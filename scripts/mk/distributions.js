var metaItemPosition = 0.5, metaItemRange = 1000;
var itemDistributions = {
	"BB": [{
		name: toLanguage("Standard", "Classique"),
		value: [{
			"fauxobjet": 4,
			"banane": 5,
			"carapacerouge": 1,
			"carapace": 4
		}, {
			"carapace": 4,
			"carapacerouge": 7,
			"bobomb": 2,
			"bananeX3": 1,
			"boomerang": 2
		}, {
			"carapace": 1,
			"bobomb": 2,
			"carapace": 4,
			"carapaceX3": 2,
			"banane": 1,
			"fauxobjet": 1,
			"carapacerouge": 4,
			"boomerang": 3
		}, {
			"carapacerougeX3": 1,
			"carapacerouge": 2,
			"megachampi": 3,
			"etoile": 3,
			"champi": 3,
			"champior": 1,
			"champiX3": 1,
			"bloops": 1
		}]
	}, {
		name: toLanguage("Explosive mode", "Mode explosif"),
		value: [{
			"fauxobjet": 1,
			"banane": 3,
			"carapacerouge": 3,
			"carapace": 5
		}, {
			"bananeX3": 1,
			"carapacerouge": 12,
			"carapace": 6,
			"bobomb": 4,
			"boomerang": 4
		}, {
			"carapacerouge": 8,
			"carapace": 5,
			"bobomb": 4,
			"carapaceX3": 3,
			"boomerang": 4
		}, {
			"carapacerouge": 7,
			"carapacebleue": 4,
			"carapacerougeX3": 3,
			"megachampi": 5,
			"etoile": 5,
			"champi": 1,
			"champior": 1,
			"champiX3": 1,
			"bloops": 1,
			"pow": 1
		}]
	}, {
		name: toLanguage("Shells", "Carapaces"),
		value: [{
			"carapacerouge": 1,
			"carapace": 4,
		}, {
			"carapacerouge": 7,
			"carapace": 4
		}, {
			"carapacerouge": 4,
			"carapace": 4,
			"carapaceX3": 2
		}, {
			"carapacerouge": 6,
			"carapacebleue": 1,
			"carapacerougeX3": 3
		}]
	}, {
		name: toLanguage("Bob-ombs", "Bob-ombs"),
		value: [{
			"bobomb": 1
		}, {
			"bobomb": 1
		}, {
			"bobomb": 1
		}, {
			"bobomb": 1
		}]
	}, {
		name: toLanguage("Mushrooms", "Champis"),
		value: [{
			"champi": 1,
			"poison": 1
		}, {
			"megachampi": 1,
			"champi": 3,
			"champiX3": 1
		}, {
			"megachampi": 2,
			"champi": 2,
			"champior": 1,
			"champiX3": 2
		}, {
			"megachampi": 1,
			"champior": 1,
			"champiX3": 1
		}]
	}],
	"VS": [{
		name: toLanguage("Standard", "Classique"),
		value: [{
			"fauxobjet": 10,
			"banane": 6,
			"carapace": 6,
			"bananeX3": 2,
			"carapacerouge": 2
		}, {
			"carapace": 8,
			"bananeX3": 4,
			"carapacerouge": 5,
			"champi": 3
		}, {
			"carapaceX3": 7,
			"carapacerouge": 7,
			"poison": 5,
			"champi": 5,
			"bobomb": 3,
			"bloops": 3
		}, {
			"champi": 6,
			"poison": 4,
			"carapaceX3": 6,
			"carapacerouge": 5,
			"bobomb": 3,
			"bloops": 2,
			"boomerang": 3
		}, {
			"champi": 8,
			"carapacerouge": 6,
			"bobomb": 3,
			"champiX3": 2,
			"boomerang": 3
		}, {
			"bobomb": 4,
			"champi": 5,
			"carapacerouge": 4,
			"champiX3": 3,
			"carapacerougeX3": 3,
			"pow": 1,
			"boomerang": 4
		}, {
			"champi": 8,
			"carapacerougeX3": 7,
			"champiX3": 6,
			"megachampi": 3,
			"pow": 1
		}, {
			"champiX3": 8,
			"carapacerougeX3": 8,
			"megachampi": 6,
			"etoile": 4,
			"champior": 2,
			"carapacebleue": 5,
			"pow": 1
		}, {
			"megachampi": 7,
			"champiX3": 6,
			"etoile": 5,
			"champior": 3,
			"carapacebleue": 5
		}, {
			"megachampi": 8,
			"champiX3": 6,
			"etoile": 6,
			"billball": 3,
			"champior": 3,
			"carapacebleue": 5
		}, {
			"etoile": 6,
			"megachampi": 6,
			"billball": 5,
			"champior": 4,
			"eclair": 5
		}, {
			"billball": 4,
			"etoile": 3,
			"eclair": 6,
			"champior": 5
		}]
	}, {
		name: toLanguage("Aggressive mode", "Mode explosif"),
		"value": [{
			"fauxobjet": 5,
			"banane": 2,
			"carapace": 10,
			"bananeX3": 1,
			"carapacerouge": 3
		}, {
			"carapace": 10,
			"bananeX3": 4,
			"carapacerouge": 15,
			"carapaceX3": 4,
			"champi": 1
		}, {
			"carapacerouge": 10,
			"carapaceX3": 10,
			"champi": 2,
			"poison": 5,
			"bobomb": 10,
			"bloops": 3
		}, {
			"carapacerouge": 10,
			"carapaceX3": 12,
			"champi": 3,
			"poison": 4,
			"bobomb": 8,
			"bloops": 2,
			"boomerang": 8
		}, {
			"carapacerouge": 12,
			"champi": 4,
			"bobomb": 8,
			"boomerang": 8
		}, {
			"carapacerouge": 8,
			"champi": 5,
			"bobomb": 6,
			"champiX3": 1,
			"carapacerougeX3": 6,
			"pow": 2,
			"boomerang": 8
		}, {
			"champi": 4,
			"champiX3": 3,
			"carapacerougeX3": 10,
			"megachampi": 3,
			"pow": 2
		}, {
			"champiX3": 4,
			"carapacerougeX3": 10,
			"megachampi": 6,
			"etoile": 4,
			"carapacebleue": 12,
			"pow": 3
		}, {
			"champiX3": 3,
			"megachampi": 7,
			"etoile": 5,
			"champior": 1,
			"carapacebleue": 10,
			"pow": 2
		}, {
			"champiX3": 3,
			"megachampi": 8,
			"etoile": 6,
			"champior": 1,
			"carapacebleue": 10,
			"billball": 5,
			"pow": 0
		}, {
			"megachampi": 6,
			"etoile": 6,
			"champior": 1,
			"billball": 5,
			"eclair": 8
		}, {
			"etoile": 3,
			"champior": 2,
			"billball": 6,
			"eclair": 8
		}]
	}, {
		name:  toLanguage("Shells", "Carapaces"),
		value: [{
			"carapace": 6
		}, {
			"carapace": 8,
			"carapacerouge": 8
		}, {
			"carapace": 6,
			"carapacerouge": 5
		}, {
			"carapace": 6,
			"carapacerouge": 7
		}, {
			"carapace": 4,
			"carapacerouge": 5
		}, {
			"carapace": 4,
			"carapacerouge": 6,
			"carapaceX3": 2,
			"carapacerougeX3": 2
		}, {
			"carapace": 2,
			"carapacerouge": 4,
			"carapaceX3": 2,
			"carapacerougeX3": 2,
			"carapacebleue": 4
		}, {
			"carapace": 2,
			"carapacerouge": 2,
			"carapaceX3": 4,
			"carapacerougeX3": 4,
			"carapacebleue": 6
		}, {
			"carapacerouge": 2,
			"carapaceX3": 4,
			"carapacerougeX3": 4,
			"carapacebleue": 6
		}, {
			"carapaceX3": 6,
			"carapacerougeX3": 6,
			"carapacebleue": 4
		}, {
			"carapaceX3": 6,
			"carapacerougeX3": 6
		}, {
			"carapaceX3": 8,
			"carapacerougeX3": 8
		}]
	}, {
		name: toLanguage("Bob-ombs", "Bob-ombs"),
		value: [{
			"bobomb": 1
		}, {
			"bobomb": 1
		}, {
			"bobomb": 1
		}, {
			"bobomb": 1
		}, {
			"bobomb": 1
		}, {
			"bobomb": 1
		}, {
			"bobomb": 1
		}, {
			"bobomb": 1
		}, {
			"bobomb": 1
		}, {
			"bobomb": 1
		}, {
			"bobomb": 1
		}, {
			"bobomb": 1
		}]
	}, {
		name: toLanguage("Mushrooms", "Champis"),
		value: [{
			"champi": 1
		}, {
			"champi": 1,
			"poison": 1
		}, {
			"champi": 4,
			"poison": 1,
			"megachampi": 1
		}, {
			"champi": 3,
			"poison": 1,
			"megachampi": 1
		}, {
			"champi": 3,
			"poison": 1,
			"champiX3": 1,
			"megachampi": 2
		}, {
			"champi": 2,
			"champiX3": 1,
			"megachampi": 2
		}, {
			"champi": 1,
			"champiX3": 2,
			"megachampi": 3
		}, {
			"champiX3": 2,
			"megachampi": 2,
			"champior": 1
		}, {
			"champiX3": 1,
			"megachampi": 1,
			"champior": 1
		}, {
			"champiX3": 1,
			"champior": 1
		}, {
			"champiX3": 1,
			"champior": 2
		}, {
			"champior": 1
		}]
	}, {
		name: toLanguage("None", "Aucun"),
		value: []
	}]
};
var ptDistributions = [{
	name: toLanguage("Default", "Par défaut")
}];
var customItemDistrib = localStorage.getItem("itemsets");
if (customItemDistrib)
	customItemDistrib = JSON.parse(customItemDistrib);
else {
	customItemDistrib = {
		"VS": [],
		"BB": []
	}
}
var customPtDistrib = localStorage.getItem("ptsets");
if (customPtDistrib)
	customPtDistrib = JSON.parse(customPtDistrib);
else
	customPtDistrib = [];
function getItemMode() {
	return (course=="BB") ? "BB":"VS";
}

function getPointDistribution() {
	if (!ptsDistribution.value) return getDefaultPointDistribution(aKarts.length);
	var res = new Array(aKarts.length);
	for (var i=0;i<aKarts.length;i++)
		res[i] = ptsDistribution.value[i] || 0;
	return res;
}
function getDefaultPointDistribution(nbPlayers) {
	if (nbPlayers == 12) {
		// hardcoded scores to fit wii point system
		return [15,12,10,8,7,6,5,4,3,2,1,0];
	}
	var maxPts = Math.round(nbPlayers*1.25);
	var res = new Array(nbPlayers);
	for (var i=0;i<nbPlayers;i++) {
		var xPts = (nbPlayers-i-1)/(nbPlayers-1);
		res[i] = Math.round(maxPts*(Math.exp(xPts)-1)/(Math.E-1));
	}
	return res;

}


function isSameDistrib(d1,d2) {
	if (d1.length !== d2.length)
		return false;
	for (var i=0;i<d1.length;i++) {
		var d1i = d1[i], d2i = d2[i];
		for (var key in d1i) {
			if (d1i[key] !== d2i[key])
				return false;
		}
		for (var key in d2i) {
			if (d1i[key] !== d2i[key])
				return false;
		}
	}
	return true;
}
function getItemDistributionRange(oKart, algorithm) {
	var nbRacingKarts = getNbRacingKarts();
	var a = (oKart.place-1)/nbRacingKarts, b = oKart.place/nbRacingKarts;
	if (course != "BB") {
		var x, d;
		if (oKart.place == 1) {
			var distToSecond = -distanceToSecond(oKart);
			x = 0;
			d = 0.18*Math.exp(distToSecond/150);
		}
		else {
			var distToFirst = distanceToFirst(oKart);
			x = Math.pow(distToFirst/metaItemRange,0.75);
			d = 0.07;
		}
		var a2 = Math.min(1,x), b2 = Math.min(1,x+d);
		a = getItemAvgRange(a2,a,algorithm);
		b = getItemAvgRange(b2,b,algorithm);
	}
	else {
		var maxBalloons = 0;
		for (var i=0;i<aKarts.length;i++)
			maxBalloons = Math.max(maxBalloons, aKarts[i].ballons.length+aKarts[i].reserve);
		var myBalloons = oKart.ballons.length+oKart.reserve;
		var x = (maxBalloons-myBalloons)/2.5;
		var d = 0.07;
		var a2 = x, b2 = x+d;
		a = getItemAvgRange(a2,a,algorithm);
		b = getItemAvgRange(b2,b,algorithm);
	}
	return [a*itemDistribution.value.length,b*itemDistribution.value.length];
}
function getItemAvgRange(x1,x2,algorithm) {
	var res;
	switch (algorithm) {
	case "dist":
		res = x1;
		break;
	case "rank":
		res = x2;
		break;
	default:
		res = Math.pow(x1,1-metaItemPosition)*Math.pow(x2,metaItemPosition);
	}
	return Math.min(0.99999, res);
}
function isLightningRankBased() {
	return (itemDistribution.lightningrank == 1) && (itemDistribution.algorithm != "rank") && (course != "BB");
}
function randObj(oKart) {
	var distrib = getItemDistributionRange(oKart, itemDistribution.algorithm);
	if (isLightningRankBased()) {
		var rankObj = randObjInRange(getItemDistributionRange(oKart, "rank"));
		if ((rankObj === "eclair") || !hasObjsInRange(distrib, {eclair:1}))
			return rankObj;
		var iObj;
		do {
			iObj = randObjInRange(distrib);
		} while (iObj === "eclair");
		return iObj;
	}
	return randObjInRange(distrib);
}
function randObjInRange(distrib) {
	var a = distrib[0], b = distrib[1];
	/*if (oKart == oPlayers[0]) { // Uncomment to test item distribution
		var pdf = {};
		var a_ = Math.floor(a), b_ = Math.ceil(b);
		for (var i=a_;i<b_;i++) {
			var x = 1;
			if (i == a_)
				x -= (a-a_);
			if (i == b_-1)
				x -= (b_-b);
			var distribution = itemDistribution.value[i];
			for (var key in distribution) {
				if (!pdf[key]) pdf[key] = 0;
				pdf[key] += x*distribution[key];
			}
		}
		var totalProb = 0;
		for (var key in pdf)
			totalProb += pdf[key];
		for (var key in pdf)
			pdf[key] = Math.round(pdf[key]*100/totalProb);
		alert(JSON.stringify(pdf,null,2));
	}*/
	var i = Math.floor(a + (b-a)*Math.random());
	var distribution = itemDistribution.value[i];
	var nbObjs = 0;
	for (var key in distribution)
		nbObjs += distribution[key];
	var randId = Math.floor(Math.random()*nbObjs);
	nbObjs = 0;
	for (var key in distribution) {
		nbObjs += distribution[key];
		if (nbObjs > randId)
			return key;
	}
}
function possibleObjs(oKart, except) {
	var distrib = getItemDistributionRange(oKart, itemDistribution.algorithm);
	if (isLightningRankBased()) {
		var rankObjs = objsInRange(getItemDistributionRange(oKart, "rank"), {});
		var objs = objsInRange(distrib, {eclair:1});
		if (!hasKeys(objs))
			objs = rankObjs;
		else {
			if (rankObjs.eclair && (Object.keys(rankObjs).length === 1))
				objs = {};
			if (rankObjs.eclair)
				objs.eclair = true;
		}
		var res = {};
		for (var key in objs) {
			if (!except[key])
				res[key] = true;
		}
		return res;
	}
	return objsInRange(distrib, except);
}
function hasObjsInRange(distrib, except) {
	return hasKeys(objsInRange(distrib, except));
}
function objsInRange(distrib, except) {
	var d = 0.005; // Safety belt to avoid infinite loops
	var a = Math.floor(distrib[0]+d), b = Math.ceil(distrib[1]-d);
	var res = {};
	if (a >= itemDistribution.value.length) {
		a = itemDistribution.value.length-1;
		b = itemDistribution.value.length;
	}
	for (var i=a;i<b;i++) {
		var distribution = itemDistribution.value[i];
		for (var key in distribution) {
			if (!except[key])
				res[key] = true;
		}
	}
	return res;
}
function otherObjects(oKart, blackList) {
	var pObjs = possibleObjs(oKart, blackList);
	return Object.getOwnPropertyNames(pObjs).length>0;
}
