function direction(fDir, rotation) {
	return Math[["sin","cos"][fDir]](rotation * Math.PI / 180)
}

function pointInRectangle(x,y, oBox) {
	return (x > oBox[0] && x <= oBox[0]+oBox[2] && y > oBox[1] && y <= oBox[1]+oBox[3]);
}
function pointInPolygon(x,y, vs) {
	var inside = false;
	for (var i = 0, j = vs.length - 1; i < vs.length; j = i++) {
		var xi = vs[i][0], yi = vs[i][1];
		var xj = vs[j][0], yj = vs[j][1];

		var intersect = ((yi > y) != (yj > y))
			&& (x < (xj - xi) * (y - yi) / (yj - yi) + xi);
		if (intersect) inside = !inside;
	}

	return inside;
}
function pointInQuad(x,y, quad) {
	var l = projete(x,y, quad.A[0],quad.A[1], quad.B[0],quad.B[1]);
	if ((l > 0) && (l <= 1)) {
		l = projete(x,y, quad.A[0],quad.A[1], quad.C[0],quad.C[1]);
		if ((l > 0) && (l <= 1))
			return true;
	}
	return false;
}

function pointCrossRectangle(iX,iY,iI,iJ, oBox) {
	var aPos = [iX,iY], aMove = [iI,iJ];
	var dir = [(iI>0), (iJ>0)];
	for (var j=0;j<2;j++) {
		var l = dir[j];
		if ((l ? ((aPos[j] <= oBox[j])&&((aPos[j]+aMove[j]) >= oBox[j])):((aPos[j] >= (oBox[j]+oBox[j+2]))&&((aPos[j]+aMove[j]) <= (oBox[j]+oBox[j+2]))))) {
			var dim = 1-j;
			var croiseJ = aPos[dim] + ((l?oBox[j]:oBox[j]+oBox[j+2])-aPos[j])*aMove[dim]/aMove[j];
			if ((croiseJ >= oBox[dim]) && (croiseJ <= (oBox[dim]+oBox[dim+2])))
				return true;
		}
	}
	return false;
}
function pointCrossPolygon(iX,iY,nX,nY, oPoints) {
	for (var j=0;j<oPoints.length;j++) {
		var oPoint1 = oPoints[j], oPoint2 = oPoints[(j+1)%oPoints.length];
		if (secants(iX,iY,nX,nY, oPoint1[0],oPoint1[1],oPoint2[0],oPoint2[1]))
			return true;
	}
	return false;
}
function rectIntersect(iX,iY,iI,iJ, oBox) {
	var aPos = [iX,iY], aMove = [iI,iJ];
	var dir = [(iI>0), (iJ>0)];
	var res = Infinity;
	for (var j=0;j<2;j++) {
		var l = dir[j];
		if ((l ? ((aPos[j] <= oBox[j])&&((aPos[j]+aMove[j]) >= oBox[j])):((aPos[j] >= (oBox[j]+oBox[j+2]))&&((aPos[j]+aMove[j]) <= (oBox[j]+oBox[j+2]))))) {
			var dim = 1-j;
			var m = ((l?oBox[j]:oBox[j]+oBox[j+2])-aPos[j])/aMove[j];
			var croiseJ = aPos[dim] + m*aMove[dim];
			if ((croiseJ >= oBox[dim]) && (croiseJ <= (oBox[dim]+oBox[dim+2])))
				res = Math.min(res, m);
		}
	}
	return res;
}
function polygonIntersect(iX,iY,nX,nY, oPoints) {
	var res = Infinity;
	for (var j=0;j<oPoints.length;j++) {
		var oPoint1 = oPoints[j], oPoint2 = oPoints[(j+1)%oPoints.length];
		var aIntersect = secants(iX,iY,nX,nY, oPoint1[0],oPoint1[1],oPoint2[0],oPoint2[1]);
		if (aIntersect)
			res = Math.min(res, aIntersect[0]);
	}
	return res;
}

function secants(x11,y11,x21,y21, x12,y12,x22,y22) {
	var den = -x21*y22 + x21*y12 + x11*y22 - x11*y12 + x22*y21 - x22*y11 - x12*y21 + x12*y11;
	var l = (-x22*y11 + x12*y11 - x11*y12 + x11*y22 + x22*y12 - x12*y22)/den;
	if ((l >= 0) && (l <= 1)) {
		var m = (x11*y21 - x21*y11 + x21*y12 - x11*y12 - x12*y21 + x12*y11)/den;
		if ((m >= 0) && (m <= 1))
			return [l, m];
	}
	return null;
}
function intersectionLineLine(x11,y11,x21,y21, x12,y12,x22,y22) {
	var den = -x21*y22 + x21*y12 + x11*y22 - x11*y12 + x22*y21 - x22*y11 - x12*y21 + x12*y11;
	var l = (-x22*y11 + x12*y11 - x11*y12 + x11*y22 + x22*y12 - x12*y22)/den;
	var m = (x11*y21 - x21*y11 + x21*y12 - x11*y12 - x12*y21 + x12*y11)/den;
	return [l,m];
}
function projete(x,y, x1,y1, x2,y2) {
	var d = (x2-x1)*(x2-x1) + (y2-y1)*(y2-y1);
	if (d)
		return (-x1*x2+x1*x1+x*x2-x*x1-y1*y2+y1*y1+y*y2-y*y1)/d;
	return 1;
}
function intersectionLineCircle(x0,y0,r, x1,y1,u,v) {
	var r2 = r*r, u2 = u*u, v2 = v*v, x02 = x0*x0, y02 = y0*y0, x12 = x1*x1, y12 = y1*y1;
	var delta = (-u2*y12)+2*u2*y0*y1+2*u*v*x1*y1-2*u*v*x0*y1-u2*y02-2*u*v*x1*y0+2*u*v*x0*y0-v2*x12+2*v2*x0*x1-v2*x02+r2*v2+r2*u2;
	if (delta >= 0) {
		var a = u2+v2, b = v*y1-v*y0+u*x1-u*x0;
		return (Math.sqrt(delta)-b)/a;
	}
	return NaN;
}
function followCircleWithAngle(x1,y1,x2,y2,u,v) {
	var w = Math.hypot(u,v);
	var l = Math.hypot(x2-x1,y2-y1);
	var theta = Math.atan2(v,u)-Math.atan2(y2-y1,x2-x1);
	var sinTheta = Math.sin(theta);
	if (w && sinTheta) {
		var r = l/(2*sinTheta);
		var x0 = x2 - v*r/w, y0 = y2 + u*r/w;
		return [x0,y0,r];
	}
	return [x2,y2,l];
}
function rotateVector(u,v,theta) {
	var cs = Math.cos(theta), sn = Math.sin(theta);
	return [u*cs-v*sn, u*sn+v*cs];
}
function normalizeAngle(angle, modulo) {
	return angle-modulo*Math.round(angle/modulo);
}
function nearestAngle(angle1,angle2, modulo) {
	return angle1 + modulo*Math.round((angle2-angle1)/modulo);
}
function nearestAngleMirrored(angle1,angle2, modulo) {
	return nearestAngle(angle1*getMirrorFactor(), angle2, modulo);
}
