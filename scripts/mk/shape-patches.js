// Partial overrides: instead of replacing all the walls (or the off-road) of the track, an override
// can store the changes it makes to them in collisionPatch (or in horspistesPatch, one per type):
// - remove: positions, in the list of the base track, of the shapes it removes
// - edit: {position: shape}, the shapes it changes
// - add: the shapes it adds
// - editProps: {position: props}, addProps: {index in add: props}, their props, like collisionProps
// Also loaded by the tests in Node. Everything here is pure: the arguments are not modified.
var offroadTypesOrder = ["herbe","eau","glace","choco"];

// base: {shapes,props}. layers: the active overrides, from the first to the last of the track, as
// {shapes,props} if it replaces everything, {patch} if it is partial, {} if it changes nothing.
// - The last override wins when several of them change the same shape
// - An override that replaces everything also hides the changes of the previous ones. As positions
//   refer to the base track, the next ones can then only add shapes
function resolveShapes(base, layers) {
	var lastFull = -1;
	for (var i=0;i<layers.length;i++) {
		if (layers[i].shapes)
			lastFull = i;
	}
	var isBase = (lastFull === -1);
	var source = isBase ? base : layers[lastFull];
	var sourceProps = source.props || {};
	var items = (source.shapes || []).map(function(shape,i) {
		return {shape:shape,props:sourceProps[i]};
	});
	function isPosition(position) {
		return position >= 0 && position < items.length;
	}
	var added = [];
	for (var i=lastFull+1;i<layers.length;i++) {
		var patch = layers[i].patch;
		if (!patch) continue;
		if (isBase) {
			(patch.remove || []).forEach(function(position) {
				if (isPosition(position))
					items[position] = null;
			});
			var editProps = patch.editProps || {};
			for (var position in patch.edit) {
				if (isPosition(position))
					items[position] = {shape:patch.edit[position],props:editProps[position]};
			}
		}
		var addProps = patch.addProps || {};
		(patch.add || []).forEach(function(shape,j) {
			added.push({shape:shape,props:addProps[j]});
		});
	}
	var res = {shapes:[]};
	items.concat(added).forEach(function(item) {
		if (!item) return;
		if (item.props) {
			if (!res.props) res.props = {};
			res.props[res.shapes.length] = item.props;
		}
		res.shapes.push(item.shape);
	});
	return res;
}

// Sets the walls and the off-road of lMap, where these overrides are active. Only if one of them is
// partial: otherwise the last one that defines them replaced the others already
function applyShapePatches(lMap, base, overrides) {
	if (overrides.some(function(override) { return override.collisionPatch })) {
		var walls = resolveShapes({shapes:base.collision,props:base.collisionProps}, overrides.map(function(override) {
			return {shapes:override.collision,props:override.collisionProps,patch:override.collisionPatch};
		}));
		lMap.collision = walls.shapes;
		lMap.collisionProps = walls.props;
	}
	if (overrides.some(function(override) { return override.horspistesPatch })) {
		var baseOffroad = base.horspistes || {};
		// The first type wins where several of them overlap: the order is the one of the editor
		var types = offroadTypesOrder.slice();
		[baseOffroad].concat(overrides).forEach(function(source) {
			[source === baseOffroad ? source : source.horspistes, source.horspistesPatch].forEach(function(byType) {
				for (var type in byType) {
					if (types.indexOf(type) === -1)
						types.push(type);
				}
			});
		});
		lMap.horspistes = {};
		types.forEach(function(type) {
			var shapes = resolveShapes({shapes:baseOffroad[type]}, overrides.map(function(override) {
				return {
					shapes: override.horspistes && (override.horspistes[type] || []),
					patch: override.horspistesPatch && override.horspistesPatch[type]
				};
			})).shapes;
			if (shapes.length)
				lMap.horspistes[type] = shapes;
		});
	}
}

if (typeof module !== "undefined")
	module.exports = {resolveShapes:resolveShapes,applyShapePatches:applyShapePatches};
