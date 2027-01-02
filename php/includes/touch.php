<?php
function touch_cache_file($f) {
	$accessedAt = @fileatime($f);
	if ($accessedAt !== false && $accessedAt < time()-3600)
		@touch($f, filemtime($f), time());
}
?>
