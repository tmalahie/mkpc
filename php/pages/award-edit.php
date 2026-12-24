<?php
include('../includes/session.php');
if (!$id) {
	echo "Vous n'&ecirc;tes pas connect&eacute;";
	exit;
}
include('../includes/language.php');
include('../includes/initdb.php');
if (!$id) {
	echo "Vous n'&ecirc;tes pas connect&eacute;";
	mysql_close();
	exit;
}
require_once('../includes/getRights.php');
require_once('../includes/utils-logs.php');
if (!hasRight('organizer')) {
	echo "Vous n'&ecirc;tes pas animateur";
	mysql_close();
	exit;
}
$editting = isset($_GET['id']);
if ($editting) {
	$award = mysql_fetch_array(mysql_query('SELECT * FROM mkawards WHERE id="'. $_GET['id'] .'"'));
	if (!$award) {
		echo 'Award not found';
		mysql_close();
		exit;
	}
}
else
	$award = array();
if (isset($_POST['name_en']) && isset($_POST['name_fr']) && isset($_POST['link']) && isset($_POST['notif_msg_en']) && isset($_POST['notif_msg_fr'])) {
	if ($editting) {
		$formerAward = snapshotQuery('SELECT name_en,name_fr,link,notif_msg_en,notif_msg_fr FROM mkawards WHERE id="'. $_GET['id'] .'"');
		mysql_query('UPDATE mkawards SET link="'. $_POST['link'] .'",name_en="'. $_POST['name_en'] .'",name_fr="'. $_POST['name_fr'] .'",notif_msg_en="'. $_POST['notif_msg_en'] .'",notif_msg_fr="'. $_POST['notif_msg_fr'] .'" WHERE id="'. $_GET['id'] .'"');
		insertLog($id, 'EAward '. $_GET['id'], array(
			'type' => 'award',
			'id' => intval($_GET['id']),
			'before' => $formerAward,
			'after' => snapshotQuery('SELECT name_en,name_fr,link,notif_msg_en,notif_msg_fr FROM mkawards WHERE id="'. $_GET['id'] .'"')
		));
		header('location: awards.php?award-edited');
	}
	else {
		$newOrdering = mysql_fetch_array(mysql_query('SELECT 1+MAX(ordering) AS ordering FROM mkawards'));
		if (!$newOrdering['ordering']) $newOrdering['ordering'] = 0;
		mysql_query('INSERT INTO mkawards SET ordering="'. $newOrdering['ordering'] .'",link="'. $_POST['link'] .'",name_en="'. $_POST['name_en'] .'",name_fr="'. $_POST['name_fr'] .'",notif_msg_en="'. $_POST['notif_msg_en'] .'",notif_msg_fr="'. $_POST['notif_msg_fr'] .'"');
		$awardId = mysql_insert_id();
		insertLog($id, 'CAward '. $awardId, array_merge(
			array('type' => 'award', 'id' => intval($awardId)),
			snapshotWord('mkawards', $awardId, 'name_en,name_fr,link,notif_msg_en,notif_msg_fr')
		));
		header('location: awards.php?award-created');
	}
}
?>
<!DOCTYPE html>
<html lang="<?php echo $language ? 'en':'fr'; ?>">
<head>
<title><?php echo $language ? 'Manage awards':'Gérer les récompenses'; ?> - Mario Kart PC</title>
<?php
include('../includes/heads.php');
?>
<link rel="stylesheet" type="text/css" href="styles/forum.css?reload=1" />
<link rel="stylesheet" type="text/css" href="styles/forms.css" />
<style type="text/css">
.advanced-search ::placeholder {
    color: #CA8;
    opacity: 1;
}
.advanced-search :-ms-input-placeholder {
    color: #CA8;
}
.advanced-search ::-ms-input-placeholder {
    color: #CA8;
}
</style>
<?php
include('../includes/o_online.php');
?>
</head>
<body>
<?php
include('../includes/header.php');
$page = 'forum';
include('../includes/menu.php');
?>
<main>
	<form method="post" class="advanced-search" action="">
		<h1><?php
			if ($editting)
				echo $language ? 'Edit award':'Modifier récompense';
			else
				echo $language ? 'New award':'Nouvelle récompense';
		?></h1>
		<table>
			<tr>
				<td class="ligne">
					<label for="name_en"><?php echo $language ? 'Name EN':'Nom EN'; ?></label>
				</td>
				<td>
					<input type="text" name="name_en" id="name_en" value="<?php if (isset($award['name_en'])) echo htmlspecialchars($award['name_en']); ?>" placeholder="Advent Calendar 2026" required="required" />
				</td>
			</tr>
			<tr>
				<td class="ligne">
					<label for="name_fr"><?php echo $language ? 'Name FR':'Nom FR'; ?></label>
				</td>
				<td>
					<input type="text" name="name_fr" id="name_fr" value="<?php if (isset($award['name_fr'])) echo htmlspecialchars($award['name_fr']); ?>" placeholder="Calendrier de l'Avent 2026" required="required" />
				</td>
			</tr>
			<tr>
				<td class="ligne">
					<label for="link"><?php echo $language ? '&quot;[?]&quot; link':'Lien &quot;[?]&quot;'; ?><br /><em style="font-size:0.8em">(<?php echo $language ? 'Optional':'Facultatif'; ?>)</em></label>
				</td>
				<td>
					<input type="text" name="link" id="link" value="<?php if (isset($award['link'])) echo htmlspecialchars($award['link']); ?>" placeholder="https://mkpc.malahieude.net/news.php?id=14430" />
				</td>
			</tr>
			<tr>
				<td class="ligne">
					<label for="notif_msg_en"><?php echo $language ? 'Notification message EN':'Message de notification EN'; ?><br /><em style="font-size:0.8em">(<?php echo $language ? 'Optional':'Facultatif'; ?>)</em></label>
				</td>
				<td>
					<textarea name="notif_msg_en" id="notif_msg_en" placeholder="Congratulations for your correct prediction for MKWC 2023"><?php if (isset($award['notif_msg_en'])) echo htmlspecialchars($award['notif_msg_en']); ?></textarea>
				</td>
			</tr>
			<tr>
				<td class="ligne">
					<label for="notif_msg_fr"><?php echo $language ? 'Notification message FR':'Message de notification FR'; ?><br /><em style="font-size:0.8em">(<?php echo $language ? 'Optional':'Facultatif'; ?>)</em></label>
				</td>
				<td>
					<textarea name="notif_msg_fr" id="notif_msg_fr" placeholder="Félicitations pour votre prédiction correcte à la MKWC 2023 !"><?php if (isset($award['notif_msg_fr'])) echo htmlspecialchars($award['notif_msg_fr']); ?></textarea>
				</td>
			</tr>
			<tr>
				<td colspan="2">
					<input type="submit" class="action_button" value="<?php echo $language ? 'Submit':'Valider'; ?>" />
				</td>
			</tr>
		</table>
		<p class="forumButtons">
			<a href="awards.php"><?php echo $language ? 'Back to awards list':'Retour à la liste des récompenses'; ?></a><br />
			<a href="forum.php"><?php echo $language ? 'Back to the forum':'Retour au forum'; ?></a><br />
			<a href="index.php"><?php echo $language ? 'Back to Mario Kart PC':'Retour &agrave; Mario Kart PC'; ?></a>
		</p>
	</form>
</main>
<?php
include('../includes/footer.php');
?>
<?php
mysql_close();
?>
</body>
</html>