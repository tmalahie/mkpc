<?php
include('../includes/language.php');
include('../includes/session.php');
include('../includes/initdb.php');
?>
<!DOCTYPE html>
<html lang="<?php echo $language ? 'en':'fr'; ?>	">
<head>
<title><?php echo $language ? 'Topic deleted':'Suppression'; ?></title>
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
<h1><?php echo $language ? 'Topic deleted':'Suppression'; ?></h1>
<?php
require_once('../includes/utils-ads.php');
showRegularAdSection();
?>
<?php
if (isset($_GET['topic'])) {
	$getBanned = mysql_query('SELECT banned FROM `mkjoueurs` WHERE id="'. $id .'"');
	if (($banned=mysql_fetch_array($getBanned)) && $banned['banned'])
		include('../includes/ban_msg.php');
	else {
		require_once('../includes/getRights.php');
		require_once('../includes/utils-logs.php');
		if (!isset($_SESSION['csrf']) || !isset($_GET['token']) || ($_SESSION['csrf'] != $_GET['token'])) {
			echo '<p style="text-align: center">'. ($language ? 'Invalid token, please try again' : 'Token invalide, veuillez réessayer') .'</p>';
		}
		else {
			$topicId = intval($_GET['topic']);
			if ($firstMessage = mysql_fetch_array(mysql_query('SELECT auteur FROM `mkmessages` WHERE topic="'. $topicId .'" ORDER BY id LIMIT 1'))) {
				if (($firstMessage['auteur'] == $id) || hasRight('moderator')) {
					if ($firstMessage['auteur'] != $id) {
						$topic = snapshotQuery('SELECT titre,category,nbmsgs FROM `mktopics` WHERE id="'. $topicId .'"');
						insertLog($id, 'Suppr '. $topicId, array_merge(array(
							'type' => 'forum_topic',
							'id' => $topicId,
							'author' => snapshotMember($firstMessage['auteur']),
							'first_message' => snapshotForumMessage($topicId, 1)
						), $topic ? $topic : array()));
					}
					$allMsgs = mysql_query('SELECT auteur,COUNT(auteur) AS nb FROM `mkmessages` WHERE topic="'. $topicId .'" GROUP BY auteur');
					while ($msg = mysql_fetch_array($allMsgs))
						mysql_query('UPDATE `mkprofiles` SET nbmessages=nbmessages-'.$msg['nb'].' WHERE id="'.$msg['auteur'].'"');
					$getCat = mysql_fetch_array(mysql_query('SELECT category FROM `mktopics` WHERE id="'. $topicId .'"'));
					mysql_query('DELETE FROM `mkfollowers` WHERE topic="'. $topicId .'"');
					mysql_query('DELETE FROM `mkmessages` WHERE topic="'. $topicId .'"');
					mysql_query('DELETE FROM `mktopics` WHERE id="'. $topicId .'"');
					mysql_query('DELETE FROM `mkreactions` WHERE type="topic" AND link LIKE "'. $topicId .',%"');
					mysql_query('DELETE FROM `mkreports` WHERE type="topic" AND link LIKE "'. $topicId .',%"');
					mysql_query('DELETE FROM `mkreportshist` WHERE type="topic" AND link LIKE "'. $topicId .',%"');
					echo $language ? '<p id="successSent">Topic deleted successfully<br />
					<a href="category.php?category='. $getCat['category'] .'">Click here</a> to return to the category.<br />
					<a href="forum.php">Click here</a> to return to the forum.</p>':
					'<p id="successSent">Topic supprim&eacute; avec succ&egrave;s<br />
					<a href="category.php?category='. $getCat['category'] .'">Cliquez ici</a> pour retourner à la catégorie.<br />
					<a href="forum.php">Cliquez ici</a> pour retourner au forum.</p>';
				}
				else
					echo '<p style="text-align: center">'. ($language ? 'Error while deleting topic.':'Erreur lors de la suppression du topic.') .'</p>';
			}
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