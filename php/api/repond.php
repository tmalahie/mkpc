<?php
header('Content-Type: text/plain');
if (isset($_POST['demande']) && isset($_POST['rep']) && isset($_POST['msg'])) {
	include('../includes/session.php');
	include('../includes/initdb.php');
	$tier = isset($_POST['tier']) ? intval($_POST['tier']) : 0;
	$q = mysql_query('UPDATE `mkinvitations` SET reponse="'. $_POST['rep'] .'", message="'. $_POST['msg'] .'" WHERE demandeur="'. $_POST['demande'] .'" AND receveur="'. $id .'" AND battle="'. (isset($_POST['battle']) ? 1:0) .'" AND tier="'. $tier .'"');
	if ($tier && $_POST['rep'] && mysql_affected_rows()) {
		include_once('../includes/lounge/common.php');
		lounge_grant_invite_join($tier);
	}
	mysql_close();
	echo 1;
}
?>
