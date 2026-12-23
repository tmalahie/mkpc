<?php
// The game runtime as dev loads it: the files of scripts/mk/ joined on the fly, with a source
// map so that devtools show the original files. Production loads the minified scripts/mk.vNNN.js.
require_once('../php/includes/mk/source.php');

try {
	$build = mkBuild();
}
catch (Exception $e) {
	header('Content-Type: text/javascript; charset=utf-8');
	echo 'throw new Error('. json_encode($e->getMessage()) .');';
	exit;
}
if (isset($_GET['map'])) {
	header('Content-Type: application/json');
	header('Cache-Control: no-cache');
	echo json_encode(mkSourceMap($build['lines']), JSON_UNESCAPED_SLASHES);
	exit;
}
$hash = md5($build['code']);
header('Content-Type: text/javascript; charset=utf-8');
header('Cache-Control: no-cache');
header("ETag: \"$hash\"");
// Not an exact match: Apache adds "-gzip" to the ETag of compressed responses
if (str_contains($_SERVER['HTTP_IF_NONE_MATCH'] ?? '', $hash)) {
	http_response_code(304);
	exit;
}
echo $build['code'];
echo "//# sourceMappingURL=mk.php?map\n";
