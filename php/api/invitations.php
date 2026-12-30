<?php
header('Content-Type: text/plain');
include('../includes/session.php');
if ($id) {
	include('../includes/initdb.php');
	$tier = isset($_POST['tier']) ? intval($_POST['tier']) : 0;
	for ($i=0;isset($_POST['j'.$i]);$i++) {
		if ($tier) {
			include_once('../includes/lounge/common.php');
			$tierOpen = false;
			foreach (lounge_invite_tiers($id, $_POST['j'.$i]) as $inviteTier) {
				if (($inviteTier['id'] === $tier) && $inviteTier['open'])
					$tierOpen = true;
			}
			if (!$tierOpen) {
				echo 0;
				mysql_close();
				exit;
			}
			mysql_query('DELETE FROM `mkinvitations` WHERE demandeur='. $id .' AND receveur="'. $_POST['j'.$i] .'" AND tier>0 AND reponse=-1');
		}
		if (!mysql_numrows(mysql_query('SELECT * FROM `mkignores` WHERE ignorer="'. $_POST['j'.$i] .'" AND ignored="'. $id .'"')))
			mysql_query('INSERT IGNORE INTO `mkinvitations` (demandeur,receveur,reponse,connecte,message,battle,tier) VALUES('. $id .',"'. $_POST['j'.$i] .'",-1,'.time().',"",'.(isset($_POST['battle'])?1:0).','. $tier .')');
	}
	mysql_close();
}
echo 1;
?>
