<?php
header('Content-Type: text/plain');
if (isset($_POST['perso'])) {
	include('../includes/initdb.php');
	// A player can retune the stats of a character they did not make (mkchisto): with `own`, the
	// stats they race it with, as myPersos.php gives them, rather than its author's.
	if (isset($_POST['own'])) {
		include('../includes/getId.php');
		$perso = mysql_fetch_array(mysql_query(
			'SELECT c.name,c.sprites,
			IFNULL(h.acceleration,c.acceleration) AS acceleration,IFNULL(h.speed,c.speed) AS speed,IFNULL(h.handling,c.handling) AS handling,IFNULL(h.mass,c.mass) AS mass
			FROM `mkchars` c
			LEFT JOIN `mkchisto` h
			ON c.id=h.id AND h.identifiant='.$identifiants[0].' AND h.identifiant2='.$identifiants[1].' AND h.identifiant3='.$identifiants[2].' AND h.identifiant4='.$identifiants[3] .'
			WHERE c.sprites="'. $_POST['perso'] .'"'
		));
	}
	else
		$perso = mysql_fetch_array(mysql_query('SELECT name,acceleration,speed,handling,mass,sprites FROM `mkchars` WHERE sprites="'. $_POST['perso'] .'"'));
	if ($perso) {
		require_once('../includes/persos.php');
		$spriteSrcs = get_sprite_srcs($perso['sprites']);
		$res = array (
			'name' => $perso['name'],
			'acceleration' => +$perso['acceleration'],
			'speed' => +$perso['speed'],
			'handling' => +$perso['handling'],
			'mass' => +$perso['mass'],
			'map' => $spriteSrcs['map'],
			'podium' => $spriteSrcs['podium'],
			'music' => get_perso_music($perso)
		);
		echo json_encode($res);
	}
	else
		echo '-1';
	mysql_close();
}
?>