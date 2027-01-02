<?php
require_once('touch.php');
define('CACHE_FOLDER', 'images/creation_icons/');
define('CACHE_LOCK_FOLDER', '.locks/');
define('CACHE_LOCK_COUNT', 256);
function thumbnail($original_src,$cache_src, $maxw, $maxh) {
    list($width, $height) = getimagesize($original_src);
    $thumb = imagecreatetruecolor($maxw,$maxh);

    switch (exif_imagetype($original_src)) {
    case 1 :
        $source = imagecreatefromgif($original_src);
        break;
    case 2 :
        $source = imagecreatefromjpeg($original_src);
        break;
    case 3 :
        $source = imagecreatefrompng($original_src);
        break;
    default :
        return false;
    }
    
    $x = 0;
    $y = 0;
    
    $newWidth = $maxw;
    $newHeight = $maxh;
    
    if ($height*$maxw > $maxh*$width) {
        $newHeight = round($maxw*$height/$width);
        $y = round(($newHeight-$maxh)/2);
    }
    else {
        $newWidth = round($maxh*$width/$height);
        $x = round(($newWidth-$maxw)/2);
    }

    imagecopyresampled($thumb, $source, -$x,-$y, 0, 0, $newWidth,$newHeight, $width,$height);

    imagepng($thumb, $cache_src);
    imagedestroy($thumb);
    imagedestroy($source);
    return true;
}
function cachePath($cache_src) {
    return '../../'.CACHE_FOLDER.$cache_src;
}
function cachePathRelative($cache_src) {
    return CACHE_FOLDER.$cache_src;
}
function cacheExists($cache_src) {
    return file_exists(cachePath($cache_src));
}
function setCacheFile($original_src,$cache_src, $minW,$minH, $thumbnailize=true) {
	$absolutePath = cachePath($cache_src);
	if (file_exists($absolutePath)) {
		touch_cache_file($absolutePath);
		return $absolutePath;
	}
	$tmpPath = cachePath('.'.$cache_src.'.'.getmypid().'.tmp');
	if ($thumbnailize)
		$created = thumbnail($original_src,$tmpPath, $minW,$minH);
	else
		$created = copy($original_src,$tmpPath);
	if (!$created || !rename($tmpPath,$absolutePath))
		@unlink($tmpPath);
	return $absolutePath;
}
function lockCacheFile($cache_src) {
	$lockDir = cachePath(CACHE_LOCK_FOLDER);
	if (!is_dir($lockDir))
		@mkdir($lockDir);
	$lockName = preg_replace('/\d*\.png$/', '', $cache_src) .'-'. (crc32($cache_src)%CACHE_LOCK_COUNT);
	$lock = @fopen($lockDir.$lockName.'.lock', 'c');
	if ($lock)
		flock($lock, LOCK_EX);
	return $lock;
}
function unlockCacheFile($lock) {
	if ($lock) {
		flock($lock, LOCK_UN);
		fclose($lock);
	}
}
?>