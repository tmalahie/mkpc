<?php
// Partial overrides: the changes that an override makes to the walls and the off-road of the track.
// The format is described in scripts/mk/shape-patches.js

function hasShapePatches($circuitPayload) {
	if (isset($circuitPayload->lapOverrides)) {
		foreach ($circuitPayload->lapOverrides as $lapOverride) {
			if (isset($lapOverride->collisionPatch) || isset($lapOverride->horspistesPatch))
				return true;
		}
	}
	return false;
}
// The game wants rectangles one pixel larger than they are saved, except for the off-road of battles
function getGameShapePatch($patch, $growRectangles=true) {
	if (!$growRectangles)
		return $patch;
	foreach (array('edit','add') as $key) {
		if (!isset($patch->$key)) continue;
		foreach ($patch->$key as &$shape) {
			if (isset($shape[3]) && is_numeric($shape[3])) {
				$shape[2]++;
				$shape[3]++;
			}
		}
		unset($shape);
	}
	return $patch;
}
function printShapePatches($lapOverride, $growOffroad) {
	if (isset($lapOverride->collisionPatch))
		echo '"collisionPatch":'. json_encode(getGameShapePatch($lapOverride->collisionPatch)) .',';
	if (isset($lapOverride->horspistesPatch)) {
		foreach ($lapOverride->horspistesPatch as $patch)
			getGameShapePatch($patch, $growOffroad);
		echo '"horspistesPatch":'. json_encode($lapOverride->horspistesPatch) .',';
	}
}
