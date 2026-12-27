<?php
// Loaded after editor.js by both complete editors, for the members who can edit the track.
if ($hasWriteGrants && (!empty($_SESSION['mkid']) || isset($_COOKIE['mkp'])))
	echo '<script type="text/javascript" src="scripts/editor-undo-stats.js?reload=1"></script>';
