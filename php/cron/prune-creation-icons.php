<?php
// Keeps images/creation_icons/ to the CREATION_ICONS_MAX most recently used track icons
// (trackicon.php and the creation lists refresh an icon's atime when they use it),
// and drops the temp files of renders that died midway.
require_once(__DIR__ .'/bootstrap.php');
require_once(__DIR__ .'/../includes/cache_creations.php');
define('CREATION_ICONS_MAX', 100000);
exit(cron_job('prune-creation-icons', function() {
	$dir = __DIR__ .'/../../'. CACHE_FOLDER;
	$icons = array();
	foreach (scandir($dir) as $file) {
		if (preg_match('/^(map|race|course|mcup)preview\d+\.png$/', $file)) {
			$accessedAt = @fileatime($dir.$file);
			if ($accessedAt !== false)
				$icons[$file] = $accessedAt;
		}
	}
	$toRemove = count($icons) - CREATION_ICONS_MAX;
	if ($toRemove > 0) {
		asort($icons, SORT_NUMERIC);
		foreach (array_slice(array_keys($icons), 0, $toRemove) as $file)
			@unlink($dir.$file);
	}
	echo 'icons: '. count($icons) .', removed '. max($toRemove,0) ."\n";
	foreach (glob($dir.'.*.tmp') as $file) {
		if (@filemtime($file) < time()-3600)
			@unlink($file);
	}
}));
