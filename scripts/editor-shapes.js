// Geometry of the shapes drawn in the complete-mode editor. Everything here is pure: no DOM, no
// editor state. Loaded before editor.js by draw.php and course.php, and by the tests in Node.
//
// Shapes are plain objects: they are deep copied in the history and the clipboard, and tools
// add their own fields to them (z, dir, respawn, orientation...). So a shape has no methods,
// its behavior is in shapeTypes[shape.type], which leaves the fields it doesn't know untouched.

/**
 * @typedef {{x: number, y: number}} Point
 * @typedef {{w: number, h: number}} Size
 * @typedef {{type: "rectangle", x: number, y: number, w: number, h: number}} Rectangle
 *   Both corners are included: it is drawn on (w+1)x(h+1) pixels
 * @typedef {{type: "polygon", points: Point[]}} Polygon
 * @typedef {{type: "circle", x: number, y: number, r: number}} Circle
 * @typedef {Rectangle|Polygon|Circle} Shape
 *
 * @typedef {Object} ShapeType
 * @property {function(Shape): Array} toData  Saved format
 * @property {function(Array): Shape} fromData
 * @property {function(Shape): Shape} geometry  Copy without the fields added by the tool. A
 *   rectangle of negative size, which a rescale can leave, is turned back
 * @property {function(Shape, Size, number)} rotate  In place, like flip, rescale and centerOn.
 *   Takes the size of the image before the rotation, and an angle in degrees
 * @property {function(Shape, Size, {coord: string, size: string})} flip
 * @property {function(Shape, Point)} rescale
 * @property {function(Shape, Point)} centerOn
 * @property {function(Shape): Point} center  Where to write a label
 * @property {function(Shape): {x: number, y: number, w: number, h: number}} boundingBox
 * @property {function(Shape, number, number, Size, {cap: string}=): Object} translate
 *   The fields to assign to the shape to move it, without leaving the image. The shape itself is
 *   not modified, as it is still needed while it is being dragged
 * @property {function(Shape): Object} attributes  Of the SVG element that draws it
 */

/** @type {Object<string, ShapeType>} */
var shapeTypes = {
	"rectangle": {
		toData: rectToData,
		fromData: function(data) {
			return Object.assign(dataToRect(data), {type:"rectangle"});
		},
		geometry: function(shape) {
			var data = getRectData({x:shape.x,y:shape.y}, {x:shape.x+shape.w,y:shape.y+shape.h});
			return Object.assign(data, {type:"rectangle"});
		},
		rotate: rotateRect,
		flip: flipRect,
		rescale: rescaleRect,
		centerOn: function(shape,point) {
			shape.x = Math.floor(point.x - shape.w/2);
			shape.y = Math.floor(point.y - shape.h/2);
		},
		center: function(shape) {
			return {x:shape.x+shape.w/2,y:shape.y+shape.h/2};
		},
		boundingBox: function(shape) {
			return {x:shape.x,y:shape.y,w:shape.w,h:shape.h};
		},
		translate: function(shape,diffX,diffY,imgSize,options) {
			return capRectangle({x:shape.x+diffX,y:shape.y+diffY,w:shape.w,h:shape.h}, imgSize,options);
		},
		attributes: function(shape) {
			return {x:shape.x,y:shape.y,width:1+shape.w,height:1+shape.h};
		}
	},
	"polygon": {
		toData: function(shape) {
			return polyToData(shape.points);
		},
		fromData: function(data) {
			return {type:"polygon",points:dataToPoly(data)};
		},
		geometry: function(shape) {
			return this.fromData(this.toData(shape));
		},
		rotate: function(shape,screenData,orientation) {
			rotatePoly(shape.points, screenData,orientation);
		},
		flip: function(shape,screenData,axis) {
			flipPoly(shape.points, screenData,axis);
		},
		rescale: function(shape,scale) {
			rescalePoly(shape.points, scale);
		},
		centerOn: function(shape,point) {
			var center = getPolygonCenter(shape.points);
			for (var i=0;i<shape.points.length;i++) {
				shape.points[i].x += point.x - center.x;
				shape.points[i].y += point.y - center.y;
			}
		},
		center: function(shape) {
			return getPolygonCenter(shape.points);
		},
		boundingBox: function(shape) {
			var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
			for (var i=0;i<shape.points.length;i++) {
				var point = shape.points[i];
				minX = Math.min(minX,point.x);
				minY = Math.min(minY,point.y);
				maxX = Math.max(maxX,point.x);
				maxY = Math.max(maxY,point.y);
			}
			return {x:minX,y:minY,w:maxX-minX,h:maxY-minY};
		},
		translate: function(shape,diffX,diffY,imgSize) {
			var box = this.boundingBox(shape);
			// Points can be on the edge of the image, unlike the corners of a rectangle
			var nBox = capRectangle({x:box.x+diffX,y:box.y+diffY,w:box.w-1,h:box.h-1}, imgSize);
			return {
				points: shape.points.map(function(point) {
					return {x:point.x+nBox.x-box.x,y:point.y+nBox.y-box.y};
				})
			};
		},
		attributes: function(shape) {
			return {points:getPolylinePoints(shape.points,true)};
		}
	},
	"circle": {
		toData: circleToData,
		fromData: function(data) {
			return Object.assign(dataToCirc(data), {type:"circle"});
		},
		geometry: function(shape) {
			return this.fromData(this.toData(shape));
		},
		rotate: rotateCircle,
		flip: flipCircle,
		rescale: rescaleCircle,
		centerOn: function(shape,point) {
			shape.x = point.x;
			shape.y = point.y;
		},
		center: function(shape) {
			return {x:shape.x,y:shape.y};
		},
		boundingBox: function(shape) {
			return {x:shape.x-shape.r,y:shape.y-shape.r,w:shape.r*2,h:shape.r*2};
		},
		translate: function(shape,diffX,diffY,imgSize) {
			return capCircle({x:shape.x+diffX,y:shape.y+diffY,r:shape.r}, imgSize);
		},
		attributes: function(shape) {
			return {cx:shape.x,cy:shape.y,r:shape.r};
		}
	}
};

// "box" is not in shapeTypes: the tools that use it (boosts) handle its size themselves
function rotateShape(data,screenData,orientation) {
	if (shapeTypes[data.type])
		shapeTypes[data.type].rotate(data, screenData,orientation);
}
function flipShape(data,screenData,axis) {
	if (shapeTypes[data.type])
		shapeTypes[data.type].flip(data, screenData,axis);
}
function rescaleShape(data, scale) {
	if (shapeTypes[data.type])
		shapeTypes[data.type].rescale(data, scale);
}
function shapeToData(data) {
	if (shapeTypes[data.type])
		return shapeTypes[data.type].toData(data);
}
function dataToShape(data) {
	var type = "polygon";
	if ("number" === typeof(data[0]))
		type = (data.length < 4) ? "circle" : "rectangle";
	return shapeTypes[type].fromData(data);
}

function capRectangle(rectangle, imgSize,options) {
	options = options || {};
	switch (options.cap) {
	case "bounds":
		if (rectangle.x <= -rectangle.w) rectangle.x = -rectangle.w;
		else if (rectangle.x >= imgSize.w) rectangle.x = imgSize.w-1;
		if (rectangle.y <= -rectangle.h) rectangle.y = -rectangle.h;
		else if (rectangle.y >= imgSize.h) rectangle.y = imgSize.h-1;
		break;
	default:
		if (rectangle.x < 0) rectangle.x = 0;
		else if (rectangle.x > (imgSize.w-rectangle.w)) rectangle.x = imgSize.w-rectangle.w-1;
		if (rectangle.y < 0) rectangle.y = 0;
		else if (rectangle.y > (imgSize.h-rectangle.h)) rectangle.y = imgSize.h-rectangle.h-1;
	}
	return rectangle;
}
function capCircle(circle, imgSize) {
	if (circle.x < circle.r) circle.x = circle.r;
	else if (circle.x >= (imgSize.w-circle.r)) circle.x = imgSize.w-circle.r-1;
	if (circle.y < 0) circle.y = 0;
	else if (circle.y > (imgSize.h-circle.r)) circle.y = imgSize.h-circle.r-1;
	return circle;
}
function getRectData(origin,point) {
	return {
		x:Math.min(point.x,origin.x),
		y:Math.min(point.y,origin.y),
		w:Math.abs(point.x-origin.x),
		h:Math.abs(point.y-origin.y)
	};
}
function getPolygonCenter(points) {
	var res = {x:0,y:0};
	for (var i=0;i<points.length;i++) {
		res.x += points[i].x;
		res.y += points[i].y;
	}
	res.x = Math.round(res.x/points.length);
	res.y = Math.round(res.y/points.length);
	return res;
}
function getPolygonRelativeCenter(points) {
	var res = getPolygonCenter(points);
	res.x -= points[0].x;
	res.y -= points[0].y;
	return res;
}
function getPolylinePoints(data,closed) {
	var res = "";
	for (var i=0;i<data.length;i++)
		res += (i?",":"") + data[i].x+","+data[i].y;
	if (closed)
		res += ","+data[0].x+","+data[0].y;
	return res;
}
function rotateDir(data,orientation) {
	for (var i=0;i<orientation;i+=90) {
		var nX = -data.y, nY = data.x;
		data.x = nX;
		data.y = nY;
	}
}
function rotateNullableDir(data,orientation) {
	if (data)
		return rotateDir(data,orientation);
}
function rotatePoint(data,screenData,orientation) {
	var sW = screenData.w, sH = screenData.h;
	for (var i=0;i<orientation;i+=90) {
		var nX = sH-data.y, nY = data.x;
		data.x = nX;
		data.y = nY;
		var aW = sW;
		sW = sH;
		sH = aW;
	}
	return data;
}
function rotatePointCustom(data,orientation) {
	var theta = orientation*Math.PI/2;
	var cosTheta = Math.cos(theta), sinTheta = Math.sin(theta);
	var dX = data.x, dY = data.y;
	data.x = dX*cosTheta + dY*sinTheta;
	data.y = dY*cosTheta - dX*sinTheta;
	return data;
}
function rotateNullablePoint(data,screenData,orientation) {
	if (data)
		return rotatePoint(data,screenData,orientation);
}
function rotateRectangle(data,screenData,orientation) {
	var sW = screenData.w, sH = screenData.h;
	for (var i=0;i<orientation;i+=90) {
		var nX = sH-data.h-data.y, nY = data.x, nW = data.h, nH = data.w;
		data.x = nX;
		data.y = nY;
		data.w = nW;
		data.h = nH;
		var aW = sW;
		sW = sH;
		sH = aW;
	}
	return data;
}
function rotateRect(data,screenData,orientation) {
	return rotateRectangle(data,{w:screenData.w-1,h:screenData.h-1},orientation);
}
function rotatePoly(data,screenData,orientation) {
	for (var i=0;i<data.length;i++)
		rotatePoint(data[i],screenData,orientation);
	return data;
}
function rotateCircle(data,screenData,orientation) {
	return rotatePoint(data,screenData,orientation);
}
function rotateBox(data,screenData,orientation) {
	rotatePoint(data,screenData,orientation);
	if (data.w && data.h && (orientation%90)) {
		var w = data.w;
		data.w = data.h;
		data.h = w;
	}
	return data;
}
function flipDir(data,axis) {
	data[axis.coord] = -data[axis.coord];
	return data;
}
function flipNullableDir(data,axis) {
	if (data)
		return flipDir(data,axis);
}
function flipPoint(data,screenData,axis) {
	data[axis.coord] = screenData[axis.size]-data[axis.coord];
	return data;
}
function flipNullablePoint(data,screenData,axis) {
	if (data)
		return flipPoint(data,screenData,axis);
}
function flipRectangle(data,screenData,axis) {
	data[axis.coord] = screenData[axis.size]-data[axis.size]-data[axis.coord];
	return data;
}
function flipRect(data,screenData,axis) {
	return flipRectangle(data,{w:screenData.w-1,h:screenData.h-1},axis);
}
function flipPoly(data,screenData,axis) {
	for (var i=0;i<data.length;i++)
		flipPoint(data[i],screenData,axis);
	return data;
}
function flipCircle(data,screenData,axis) {
	return flipPoint(data,screenData,axis);
}
function flipBox(data,screenData,axis) {
	return flipPoint(data,screenData,axis);
}
function pointToData(point) {
	return [point.x,point.y];
}
function dataToPoint(data) {
	return {x:data[0],y:data[1]};
}
function nullablePointToData(point) {
	if (point)
		return pointToData(point);
	return [-1,-1];
}
function dataToNullablePoint(data) {
	if (data[0] == -1 && data[1] == -1)
		return undefined;
	return dataToPoint(data);
}
function rectToData(rect) {
	return [rect.x,rect.y,rect.w,rect.h];
}
function dataToRect(data) {
	return {x:data[0],y:data[1],w:data[2],h:data[3]};
}
function polyToData(poly) {
	var res = [];
	for (var i=0;i<poly.length;i++)
		res.push(pointToData(poly[i]));
	return res;
}
function dataToPoly(data) {
	var res = [];
	for (var i=0;i<data.length;i++)
		res.push(dataToPoint(data[i]));
	return res;
}
function circleToData(circle) {
	return [circle.x,circle.y,circle.r];
}
function dataToCirc(data) {
	return {x:data[0],y:data[1],r:data[2]};
}
function rescaleDir(data, scale) {
	rescalePoint(data, scale);
}
function rescaleNullableDir(data, scale) {
	if (data)
		rescaleDir(data, scale);
}
function rescalePoint(data, scale) {
	data.x = Math.round(data.x*scale.x);
	data.y = Math.round(data.y*scale.y);
}
function rescaleNullablePoint(data, scale) {
	if (data)
		rescalePoint(data, scale);
}
function rescaleRect(data, scale) {
	data.w = Math.round((data.x+data.w+1)*scale.x);
	data.h = Math.round((data.y+data.h+1)*scale.y);
	data.x = Math.round(data.x*scale.x);
	data.y = Math.round(data.y*scale.y);
	data.w -= data.x+1;
	data.h -= data.y+1;
}
function rescalePoly(data, scale) {
	for (var i=0;i<data.length;i++) {
		var iData = data[i];
		iData.x = Math.round(iData.x*scale.x);
		iData.y = Math.round(iData.y*scale.y);
	}
}
function rescaleCircle(data, scale) {
	data.x = Math.round(data.x*scale.x);
	data.y = Math.round(data.y*scale.y);
	data.r = Math.round(data.r*Math.sqrt(scale.x*scale.y));
}
function rescaleBox(data, scale) {
	rescalePoint(data, scale);
	if (data.w != null)
		data.w = Math.round(data.w*scale.x);
	if (data.h != null)
		data.h = Math.round(data.h*scale.y);
}

if (typeof module !== "undefined")
	module.exports = {shapeTypes:shapeTypes,rotateShape:rotateShape,flipShape:flipShape,rescaleShape:rescaleShape,shapeToData:shapeToData,dataToShape:dataToShape};
