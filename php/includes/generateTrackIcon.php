<?php
require_once('cache_creations.php');
function getSrcFromType($type) {
    switch ($type) {
    case 0 :
        return 'mappreview';
    case 1 :
        return 'racepreview';
    case 2 :
        return 'coursepreview';
    case 4 :
        return 'mcuppreview';
    }
}
function cachedTrackIcon($id,$type) {
    $isrc = getSrcFromType($type);
    if (!isset($isrc) || !is_numeric($id))
        return null;
    $res = cachePath($isrc.$id.'.png');
    if (!file_exists($res))
        return null;
    touch_cache_file($res);
    return $res;
}
function cache($file,$id) {
    $cacheSrc = $file.$id.'.png';
    $res = cachePath($cacheSrc);
    if (file_exists($res)) {
        touch_cache_file($res);
        return $res;
    }
    $lock = lockCacheFile($cacheSrc);
    if (!file_exists($res)) {
        $w_ic = 120; $h_ic = $w_ic;
        $temp = true;
        include(__DIR__.'/../pages/'.$file .'.php');
        if (isset($tempName)) {
            setCacheFile($tempName, $cacheSrc, $w_ic,$h_ic, ($file!=='mcuppreview'));
            @unlink($tempName);
        }
    }
    unlockCacheFile($lock);
    return $res;
}
function generateTrackIcon($id,$type) {
	$isrc = getSrcFromType($type);
	if (isset($isrc) && is_numeric($id))
		return cache($isrc,$id);
}
