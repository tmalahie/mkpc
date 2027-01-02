<?php
// Joins the files of scripts/mk/ into the single script that releases minify.
//   php php/tools/build-mk.php > mk.js
//   php php/tools/build-mk.php --locate 20150   prints the file and line behind line 20150 of
//                                               scripts/mk.php, as seen in a raw stack trace
if (PHP_SAPI !== 'cli') {
	http_response_code(404);
	exit;
}

require_once(__DIR__ .'/../includes/mk/source.php');

$build = mkBuild();
if (($argv[1] ?? '') === '--locate') {
	$line = $build['lines'][($argv[2] ?? 0) - 1] ?? null;
	if (!$line) {
		fwrite(STDERR, "No source line there\n");
		exit(1);
	}
	echo "scripts/mk/$line[0]:$line[1]\n";
	exit;
}
echo $build['code'];
