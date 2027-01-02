function removeIfExists(elt) {
	if (!elt)
		return;
	if (elt.yt) {
		if (elt.yt.destroy)
			elt.yt.destroy();
		delete elt.yt;
		delete elt.tasks;
		delete elt.opts;
	}
	if (document.body.contains(elt))
		document.body.removeChild(elt);
	if (oMusicEmbed == elt)
		oMusicEmbed = undefined;
}
function hasKeys(obj) {
	for (var key in obj)
		return true;
	return false;
}
function timeStr(timeMS) {
	var timeMins = Math.floor(timeMS / 60000);
	var timeSecs = Math.floor((timeMS % 60000) / 1000);
	var timeMs = timeMS % 1000;
	var sMins = timeMins + "";
	var sSecs = timeSecs < 10 ? "0" + timeSecs : "" + timeSecs;
	if (timeMs < 10) timeMs = "00" + timeMs;
	else if (timeMs < 100) timeMs = "0" + timeMs;
	else timeMs = "" + timeMs;
	return sMins + "'" + sSecs + '"' + timeMs;
}

function toLanguage(english, french) {
	return language ? english:french;
}
function toPlace(place) {
	var term;
	if (language) {
		var dec = place%100;
		if ((dec >= 10) && (dec < 20))
			term = 'th';
		else {
			switch (place%10) {
			case 1 :
				term = "st";
				break;
			case 2 :
				term = "nd";
				break;
			case 3 :
				term = "rd";
				break;
			default :
				term = "th";
			}
		}
	}
	else
		term = (place!=1) ? "e":"er";
	return place +"<sup>"+ term +"</sup>";
}
function toTitle(text, top) {
	var oTitle = document.createElement("div");
	oTitle.style.width = (iWidth*iScreenScale)+"px";
	oTitle.style.fontSize = Math.round(8*iScreenScale)+"px";
	oTitle.style.fontWeight = "normal";
	oTitle.style.position = "absolute";
	oTitle.style.left = "0px";
	oTitle.style.top = Math.round(top*iScreenScale)+"px";
	oTitle.style.textAlign = "center";
	oTitle.style.color = primaryColor;
	oTitle.innerHTML = text;
	oTitle.style.fontFamily = "Tahoma";
	return oTitle;
}
function ucwords(str) {
	return str.replace(/(^([a-zA-Z\p{M}]))|([ -][a-zA-Z\p{M}])/g, function(s){
		return s.toUpperCase();
	});
}
function escapeSpecialChars(s) {
	if (!s) return "";
	return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
}
function stripSpecialChars(s) {
	return s.replace(/&[#\w]+;/g, "_").replace(/<\w+>(.+?)<\/\w+>/g, '$1');
}
