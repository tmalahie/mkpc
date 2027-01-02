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
require_once('../includes/utils-awards.php');
if (!hasRight('organizer')) {
	echo "Vous n'&ecirc;tes pas animateur";
	mysql_close();
	exit;
}
$editting = isset($_GET['user']) && isset($_GET['award']);
if ($editting) {
	$awarded = mysql_fetch_array(mysql_query('SELECT j.nom,a.user,a.award,a.value_en,a.value_fr FROM mkawarded a INNER JOIN mkjoueurs j ON a.user=j.id WHERE user="'. $_GET['user'] .'" AND award="'. $_GET['award'] .'"'));
	if (!$awarded) {
		echo 'Award not found';
		exit;
	}
}
else
	$awarded = array();
if (isset($_POST['nom']) && isset($_POST['award']) && isset($_POST['value_en']) && isset($_POST['value_fr'])) {
	$getMember = mysql_fetch_array(mysql_query('SELECT id FROM `mkjoueurs` WHERE nom="'. $_POST['nom'] .'"'));
	$getAward = mysql_fetch_array(mysql_query('SELECT id FROM `mkawards` WHERE id="'. $_POST['award'] .'"'));
	if ($getMember && $getAward) {
		if ($editting) {
			$formerAwarded = snapshotQuery('SELECT user,award,value_en,value_fr FROM mkawarded WHERE user="'. $_GET['user'] .'" AND award="'. $_GET['award'] .'"');
			mysql_query('UPDATE mkawarded SET user="'. $getMember['id'] .'",award="'. $getAward['id'] .'",value_en="'. $_POST['value_en'] .'",value_fr="'. $_POST['value_fr'] .'" WHERE user="'. $_GET['user'] .'" AND award="'. $_GET['award'] .'"');
			insertLog($id, 'EAwarded '. $getMember['id'] .' '. $getAward['id'], array(
				'type' => 'awarded',
				'member' => snapshotMember($getMember['id']),
				'award' => snapshotQuery('SELECT id,name_en,name_fr FROM mkawards WHERE id="'. $getAward['id'] .'"'),
				'before' => $formerAwarded,
				'after' => snapshotQuery('SELECT user,award,value_en,value_fr FROM mkawarded WHERE user="'. $getMember['id'] .'" AND award="'. $getAward['id'] .'"')
			));
			header('location: awards.php?awarded-edited');
		}
		else {
			mysql_query('INSERT INTO mkawarded SET user="'. $getMember['id'] .'",award="'. $getAward['id'] .'",value_en="'. $_POST['value_en'] .'",value_fr="'. $_POST['value_fr'] .'"');
			mysql_query('INSERT INTO `mknotifs` SET type="award", user="'. $getMember['id'] .'", link="'. $getAward['id'] .'"');
			$grantedAward = snapshotQuery('SELECT value_en,value_fr FROM mkawarded WHERE user="'. $getMember['id'] .'" AND award="'. $getAward['id'] .'"');
			insertLog($id, 'CAwarded '. $getMember['id'] .' '. $getAward['id'], array_merge(array(
				'type' => 'awarded',
				'member' => snapshotMember($getMember['id']),
				'award' => snapshotQuery('SELECT id,name_en,name_fr FROM mkawards WHERE id="'. $getAward['id'] .'"')
			), $grantedAward ? $grantedAward : array()));
			header('location: awards.php?awarded-created');
		}
	}
	else
		$awarded = $_POST;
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
<link rel="stylesheet" type="text/css" href="styles/auto-complete.css" />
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
				echo $language ? 'Edit member award':'Modifier récompense d\'un membre';
			else
				echo $language ? 'New assigned award':'Attribuer une récompense';
		?></h1>
		<table>
			<tr>
				<td class="ligne">
					<label for="nom"><?php echo $language ? 'Member':'Membre'; ?></label>
				</td>
				<td>
					<input type="text" name="nom" id="nom" value="<?php if (isset($awarded['nom'])) echo htmlspecialchars($awarded['nom']); ?>" placeholder="Wagar" />
				</td>
			</tr>
			<tr>
				<td class="ligne">
					<label for="award"><?php echo $language ? 'Event':'Événement'; ?></label>
				</td>
				<td>
					<select name="award">
						<?php
						$awards = mysql_query('SELECT id,'. awardTextSql('name') .' AS name FROM `mkawards` ORDER BY ordering DESC');
						$selectedAward = isset($awarded['award']) ? $awarded['award']:null;
						while ($award = mysql_fetch_array($awards))
							echo '<option value="'.$award['id'].'"'. (($award['id']===$selectedAward)?' selected="selected"':'') .'>'.htmlspecialchars($award['name']).'</option>';
						?>
					</select>
				</td>
			</tr>
			<tr>
				<td class="ligne">
					<label for="value_en"><?php echo $language ? 'Award(s) EN':'Récompense(s) EN'; ?></label>
				</td>
				<td>
					<input type="text" name="value_en" id="value_en" value="<?php if (isset($awarded['value_en'])) echo htmlspecialchars($awarded['value_en']); ?>" placeholder="Best racer, Player of the year" list="titles_en" autocomplete="off" />
				</td>
			</tr>
			<tr>
				<td class="ligne">
					<label for="value_fr"><?php echo $language ? 'Award(s) FR':'Récompense(s) FR'; ?></label>
				</td>
				<td>
					<input type="text" name="value_fr" id="value_fr" value="<?php if (isset($awarded['value_fr'])) echo htmlspecialchars($awarded['value_fr']); ?>" placeholder="Meilleur coureur, Joueur de l'année" list="titles_fr" autocomplete="off" />
				</td>
			</tr>
			<tr>
				<td colspan="2">
					<input type="submit" class="action_button" value="<?php echo $language ? 'Submit':'Valider'; ?>" />
				</td>
			</tr>
		</table>
		<?php
		$titles = array();
		$getTitles = mysql_query('SELECT value_en,value_fr FROM mkawarded WHERE value_en!="" AND value_fr!="" GROUP BY value_en,value_fr ORDER BY MAX(award) DESC,COUNT(*) DESC');
		while ($title = mysql_fetch_array($getTitles))
			$titles[] = array('en' => $title['value_en'], 'fr' => $title['value_fr']);
		foreach (array('en', 'fr') as $titleLanguage) {
			echo '<datalist id="titles_'. $titleLanguage .'">';
			foreach (array_unique(array_column($titles, $titleLanguage)) as $title)
				echo '<option value="'. htmlspecialchars($title) .'"></option>';
			echo '</datalist>';
		}
		?>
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
<script type="text/javascript" src="scripts/auto-complete.min.js"></script>
<script type="text/javascript" src="scripts/autocomplete-player.js"></script>
<script type="text/javascript">
autocompletePlayer('#nom', {
	onSelect: function(event, term, item) {
		preventSubmit(event);
	}
});
var titles = <?php echo json_encode($titles, JSON_HEX_TAG); ?>;
function autofillTranslation(from, to) {
	var $from = document.getElementById("value_"+ from);
	var $to = document.getElementById("value_"+ to);
	$from.addEventListener("change", function() {
		for (var i=0;i<titles.length;i++) {
			if (titles[i][from] === $from.value) {
				$to.value = titles[i][to];
				return;
			}
		}
	});
}
autofillTranslation("en", "fr");
autofillTranslation("fr", "en");
</script>
<?php
mysql_close();
?>
</body>
</html>