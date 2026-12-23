function addNewBalloon(oKart,team) {
	oKart.ballons.push(createBalloonSprite(oKart,team));
}
function popBalloon(oKart) {
	let lg = oKart.ballons.length - 1;
	if (lg < 0) return;
	oKart.ballons[lg][0].suppr();
	oKart.ballons.pop();
}
function inflateNewBalloons(oKart) {
	var f = 1+Math.round(Math.random());
	for (var i=0;(i<f)&&(oKart.reserve);i++) {
		addNewBalloon(oKart);
		oKart.reserve--;
	}
}
function createBalloonSprite(oKart,team) {
	if (team === undefined) team = oKart.team;
	return new Sprite("ballon" + ((team!=-1) ? team:""));
}
function balloonSrc(team) {
	return 'images/sprites/sprite_'+(team==-1?'ballon':('ballon'+team))+'.png';
}
function updateBalloonHud(oCompteur,oPlayer) {
	var oSrc = balloonSrc(oPlayer.team);
	oCompteur.innerHTML = "";
	for (var i=0;i<oPlayer.reserve;i++)
		oCompteur.innerHTML += '<img src="'+oSrc+'" style="width:'+(iScreenScale*3)+'px;margin:0 '+Math.round(iScreenScale*0.5)+'px 0 '+Math.round(iScreenScale*0.2)+'px" />';
}

function loseBall(i) {
	if (course == "BB" && !aKarts[i].autoplay) {
		var lg = aKarts[i].ballons.length-1;
		if (!aKarts[i].tourne && aKarts[i].ballons[lg]) {
			popBalloon(aKarts[i]);
			if (!aKarts[i].cpu) {
				clLocalVars.lostBalloons++;
				updateChallengeHud("balloons", clLocalVars.lostBalloons);
			}
			if (isOnline) {
				var sID = getScreenPlayerIndex(i);
				if ((sID < oPlayers.length) && !aKarts[i].ballons.length) {
					supprArme(i);
					document.getElementById("infoPlace"+sID).style.visibility = "hidden";
				}
			}
		}
	}
}
