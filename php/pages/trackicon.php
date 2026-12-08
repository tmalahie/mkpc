<?php
if (!isset($_GET['id']) || !isset($_GET['type']))
	exit;
$id = intval($_GET['id']);
$type = $_GET['type'];
require_once('../includes/generateTrackIcon.php');
$filepath = cachedTrackIcon($id,$type);
if (!$filepath) {
	include('../includes/initdb.php');
	$filepath = generateTrackIcon($id,$type);
	mysql_close();
}
if (!$filepath || !is_file($filepath)) {
	http_response_code(404);
	header('Cache-Control: no-store');
	exit;
}
$modifiedAt = filemtime($filepath);
header('Content-Type: image/png');
header('Cache-Control: public, max-age=3600');
header('Last-Modified: '. gmdate('D, d M Y H:i:s', $modifiedAt) .' GMT');
if (isset($_SERVER['HTTP_IF_MODIFIED_SINCE']) && (strtotime($_SERVER['HTTP_IF_MODIFIED_SINCE']) >= $modifiedAt)) {
	http_response_code(304);
	exit;
}
header('Content-Length: '. filesize($filepath));
readfile($filepath);
