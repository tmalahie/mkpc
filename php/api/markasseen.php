<?php
header('Content-Type: text/plain');
include('../includes/session.php');
if ($id && isset($_POST['member'])) {
	include('../includes/initdb.php');
	$tier = isset($_POST['tier']) ? intval($_POST['tier']) : 0;
	$invitation = 'demandeur="'. $id .'" AND receveur="'. $_POST['member'] .'" AND battle='. (isset($_POST['battle']) ? 1:0) .' AND tier='. $tier;
	if ($tier && isset($_POST['join'])) {
		$q = mysql_query('DELETE FROM `mkinvitations` WHERE '. $invitation .' AND reponse=1');
		if (mysql_affected_rows()) {
			include_once('../includes/lounge/common.php');
			lounge_grant_invite_join($tier);
		}
	}
	mysql_query('DELETE FROM `mkinvitations` WHERE '. $invitation .' AND reponse!=-1');
	echo 1;
	mysql_close();
}
?>
