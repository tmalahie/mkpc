<?php
include('../includes/language.php');
include('../includes/session.php');
include('../includes/initdb.php');
?>
<!DOCTYPE html>
<html lang="<?php echo $language ? 'en':'fr'; ?>">
<head>
<title><?php echo $language ? 'Message deleted':'Suppression'; ?></title>
<?php
include('../includes/heads.php');
?>
<link rel="stylesheet" type="text/css" href="styles/forum.css?reload=1" />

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
<h1><?php echo $language ? 'Message deleted':'Suppression'; ?></h1>
<?php
require_once('../includes/utils-ads.php');
showRegularAdSection();
?>
<?php
if (isset($_GET['id']) && isset($_GET['topic']) && ($_GET['id'] > 1)) {
	$getBanned = mysql_query('SELECT banned FROM `mkjoueurs` WHERE id="'. $id .'"');
	if (($banned=mysql_fetch_array($getBanned)) && $banned['banned'])
		include('../includes/ban_msg.php');
	else {
		if (!isset($_SESSION['csrf']) || !isset($_GET['token']) || ($_SESSION['csrf'] != $_GET['token'])) {
			echo '<p style="text-align: center">'. ($language ? 'Invalid token, please try again' : 'Token invalide, veuillez réessayer') .'</p>';
		}
		else {
			require_once('../includes/getRights.php');
			require_once('../includes/utils-logs.php');
			$topicId = intval($_GET['topic']);
			$msgId = intval($_GET['id']);
			$msg = mysql_fetch_array(mysql_query('SELECT * FROM `mkmessages` WHERE id="'. $msgId .'" AND topic="'. $topicId .'"'));
			$msgSnapshot = hasRight('moderator') ? snapshotForumMessage($topicId, $msgId) : null;
			$q = mysql_query('DELETE FROM `mkmessages` WHERE id="'. $msgId .'" AND topic="'. $topicId .'"'. (hasRight('moderator') ? '':' AND auteur="'. $id .'"'));
			if (mysql_affected_rows()) {
				if (hasRight('moderator'))
					insertLog($id, 'Suppr '. $topicId .' '. $msgId, $msgSnapshot);
				$getLastMessage = mysql_fetch_array(mysql_query('SELECT date FROM `mkmessages` WHERE topic="'. $topicId .'" ORDER BY id DESC limit 1'));
				mysql_query('UPDATE `mktopics` SET dernier="'.$getLastMessage['date'].'",nbmsgs=nbmsgs-1 WHERE id="'. $topicId .'"');
				$getCat = mysql_fetch_array(mysql_query('SELECT category FROM `mktopics` WHERE id="'. $topicId .'"'));
				mysql_query('UPDATE `mkprofiles` SET nbmessages=nbmessages-1 WHERE id="'.$msg['auteur'].'"');
				mysql_query('DELETE FROM `mkreactions` WHERE type="topic" AND link="'. $topicId .','. $msgId .'"');
				mysql_query('DELETE FROM `mkreports` WHERE type="topic" AND link="'. $topicId .','. $msgId .'"');
				mysql_query('DELETE FROM `mkreportshist` WHERE type="topic" AND link="'. $topicId .','. $msgId .'"');
				echo $language ? '<p id="successSent">Message deleted successfully<br />
				<a href="topic.php?topic='. $topicId .'&amp;page='. ceil(mysql_numrows(mysql_query('SELECT * FROM `mkmessages` WHERE topic="'. $topicId .'" AND id<'. $msgId))/20) .'">Click here</a> to go to the topic.<br />
				<a href="category.php?category='. $getCat['category'] .'">Click here</a> to return to the category.<br />
				<a href="forum.php">Click here</a> to return to the forum.</p>':
				'<p id="successSent">Message supprim&eacute; avec succ&egrave;s<br />
				<a href="topic.php?topic='. $topicId .'&amp;page='. ceil(mysql_numrows(mysql_query('SELECT * FROM `mkmessages` WHERE topic="'. $topicId .'" AND id<'. $msgId))/20) .'">Cliquez ici</a> pour acc&eacute;der au topic.<br />
				<a href="category.php?category='. $getCat['category'] .'">Cliquez ici</a> pour retourner à la catégorie.<br />
				<a href="forum.php">Cliquez ici</a> pour retourner au forum.</p>';
			}
			else
				echo '<p style="text-align: center">'. ($language ? 'Error while deleting message.':'Erreur lors de la suppression du message.') .'</p>';
		}
	}
}
?>
</main>
<?php
include('../includes/footer.php');
mysql_close();
?>
</body>
</html>