<?php
// Award names and titles get an English and a French version. They used to be a single text, and
// the advent calendars had one award per language ("Calendrier de l'Avent 2025" and "Advent
// Calendar 2025"): these pairs are merged into the English one.
// The former `name` and `value` columns are kept, unused, until no deployed code reads them.
$dbh->exec('SET NAMES utf8mb4');
$dbh->exec(
	'ALTER TABLE `mkawards`
		MODIFY `name` varchar(255) NOT NULL DEFAULT "",
		ADD COLUMN IF NOT EXISTS `name_en` varchar(255) NOT NULL DEFAULT "" AFTER `name`,
		ADD COLUMN IF NOT EXISTS `name_fr` varchar(255) NOT NULL DEFAULT "" AFTER `name_en`'
);
$dbh->exec(
	'ALTER TABLE `mkawarded`
		MODIFY `value` varchar(255) NOT NULL DEFAULT "",
		ADD COLUMN IF NOT EXISTS `value_en` varchar(255) NOT NULL DEFAULT "",
		ADD COLUMN IF NOT EXISTS `value_fr` varchar(255) NOT NULL DEFAULT ""'
);

// English => French
$names = array(
	'MKPC Festival' => 'Festival MKPC',
	'Winter Fanfic Contest' => 'Concours de Fanfic Hivernal',
	'Track Builder Contest - Winter 2020' => 'Concours de création de circuits - Hiver 2020',
	'Track Builder Contest - Spring 2021' => 'Concours de création de circuits - Printemps 2021',
	'CTP Season 0 Master' => 'CTP Saison 0 Master',
	'CTP Season 0 Grandmaster' => 'CTP Saison 0 Grandmaster'
);
$sameNames = '#^(Oscars \d+|Rainbow Chaos Tournament|Balloon Fight Tournament|Mario Kart (Tour )?World Cup \d+)$#';
$titles = array(
	'Best event host' => 'Meilleur animateur',
	'Most popular member' => 'Membre le plus populaire',
	'Best racer' => 'Meilleur coureur',
	'Best track builder' => 'Meilleur créateur de circuit',
	'Best fanfic writer' => 'Meilleur créateur de fanfic',
	'Best news publisher' => 'Meilleur rédacteur de news',
	'Player of the year' => 'Joueur de l\'année',
	'Festival Goer' => 'Festivalier',
	'Great Festival Goer' => 'Grand Festivalier',
	'Artistic Creation Contest Winner' => 'Gagnant du Concours de Création Artistique',
	'Level Building Contest Winner' => 'Gagnant du Concours de Création de Niveaux',
	'Nintendo Blind Test Winner' => 'Gagnante du Blindtest Nintendo',
	'Chaos Herald' => 'Héraut du Chaos',
	'Bronze Chaotic Hero' => 'Héros Chaotique de Bronze',
	'Silver Chaotic Hero' => 'Héros Chaotique d\'Argent',
	'Golden Chaotic Hero' => 'Héros Chaotique d\'Or',
	'Advent Adventurer' => 'Aventurier de l\'Avent',
	'Christmas Challenger' => 'Challenger de Noël',
	'Snowy Flake' => 'Flocon Enneigé',
	'Winter Prodigy' => 'Prodige Hivernal',
	'Aerial Fighter' => 'Combattant Aérien',
	'Bronze Celestial Warrior' => 'Guerrier Céleste de Bronze',
	'Silver Celestial Warrior' => 'Guerrier Céleste d\'Argent',
	'Golden Celestial Warrior' => 'Guerrier Céleste d\'Or',
	'Writer by the Fireplace' => 'Écrivain devant la Cheminée',
	'Writer with a Hot Chocolate' => 'Écrivain avec un Chocolat Chaud',
	'Contest Winner' => 'Gagnant du concours'
);
$countries = array(
	'France' => 'France',
	'United States North' => 'États-Unis du Nord',
	'United States' => 'États-Unis',
	'Mexico' => 'Mexique',
	'Japan' => 'Japon',
	'England' => 'Angleterre'
);

$lookup = function($text, $translations) {
	if (isset($translations[$text]))
		return array($text, $translations[$text]);
	$english = array_search($text, $translations, true);
	return ($english === false) ? null : array($english, $text);
};
$translateName = function($name) use ($lookup, $names, $sameNames) {
	if (preg_match('#^(?:Advent Calendar|Calendrier de l\'Avent) (\d+)$#', $name, $match))
		return array('Advent Calendar '. $match[1], 'Calendrier de l\'Avent '. $match[1]);
	if (preg_match($sameNames, $name))
		return array($name, $name);
	return $lookup($name, $names);
};
$translateValue = function($value) use ($lookup, $titles, $countries) {
	if (preg_match('#^Correct winner(s?) ?(\(.+\))? - (.+)$#', $value, $match))
		return array($value, ($match[1] ? 'Bons pronostics' : 'Bon pronostic') . ($match[2] ? ' '. $match[2] : '') .' - '. strtr($match[3], $countries));
	if (preg_match('#^Peak MMR - (\d+)$#', $value, $match))
		return array($value, 'MMR max - '. $match[1]);
	$english = array();
	$french = array();
	foreach (explode(', ', $value) as $title) {
		$translation = $lookup($title, $titles);
		if (!$translation)
			return null;
		$english[] = $translation[0];
		$french[] = $translation[1];
	}
	return array(implode(', ', $english), implode(', ', $french));
};

$dbh->beginTransaction();

$setName = $dbh->prepare('UPDATE `mkawards` SET name_en=?, name_fr=? WHERE id=?');
foreach ($dbh->query('SELECT id, name FROM `mkawards` WHERE name_en="" AND name_fr=""')->fetchAll(PDO::FETCH_ASSOC) as $award) {
	$translation = $translateName($award['name']);
	if (!$translation) {
		echo "\nNo translation for award ". $award['id'] .' "'. $award['name'] .'": same text used in both languages';
		$translation = array($award['name'], $award['name']);
	}
	$setName->execute(array($translation[0], $translation[1], $award['id']));
}

$setValue = $dbh->prepare('UPDATE `mkawarded` SET value_en=?, value_fr=? WHERE BINARY value=BINARY ? AND value_en="" AND value_fr=""');
foreach ($dbh->query('SELECT DISTINCT BINARY value FROM `mkawarded` WHERE value!="" AND value_en="" AND value_fr=""')->fetchAll(PDO::FETCH_COLUMN) as $value) {
	$translation = $translateValue($value);
	if (!$translation) {
		echo "\nNo translation for title \"$value\": same text used in both languages";
		$translation = array($value, $value);
	}
	$setValue->execute(array($translation[0], $translation[1], $value));
}

$pairs = $dbh->query(
	'SELECT en.id AS en, fr.id AS fr, en.name_en AS name FROM `mkawards` en
	INNER JOIN `mkawards` fr ON fr.name=CONCAT("Calendrier de l\'Avent ", SUBSTRING(en.name, 17))
	WHERE en.name REGEXP "^Advent Calendar [0-9]+$"'
)->fetchAll(PDO::FETCH_ASSOC);
foreach ($pairs as $pair) {
	$ids = array($pair['en'], $pair['fr']);
	$twice = $dbh->prepare('SELECT en.user FROM `mkawarded` en INNER JOIN `mkawarded` fr ON fr.user=en.user WHERE en.award=? AND fr.award=?');
	$twice->execute($ids);
	if ($users = $twice->fetchAll(PDO::FETCH_COLUMN))
		throw new RuntimeException('Members '. implode(', ', $users) .' hold both '. $pair['name'] .' awards ('. implode(' and ', $ids) .'): remove one of the two first');
	$dbh->prepare('UPDATE `mkawarded` SET award=? WHERE award=?')->execute($ids);
	$dbh->prepare('UPDATE `mknotifs` SET link=? WHERE type="award" AND link=?')->execute($ids);
	$dbh->prepare(
		'UPDATE `mkawards` en INNER JOIN `mkawards` fr ON en.id=? AND fr.id=?
		SET en.link=IF(en.link="", fr.link, en.link),
			en.notif_msg_en=IF(en.notif_msg_en="", fr.notif_msg_en, en.notif_msg_en),
			en.notif_msg_fr=IF(fr.notif_msg_fr="", en.notif_msg_fr, fr.notif_msg_fr)'
	)->execute($ids);
	$dbh->prepare('DELETE FROM `mkawards` WHERE id=?')->execute(array($pair['fr']));
	echo "\n". $pair['name'] .': award '. $pair['fr'] .' merged into '. $pair['en'];
}

$untranslated = $dbh->query(
	'SELECT (SELECT COUNT(*) FROM `mkawards` WHERE name!="" AND name_en="" AND name_fr="")
		+ (SELECT COUNT(*) FROM `mkawarded` WHERE value!="" AND value_en="" AND value_fr="")'
)->fetchColumn();
if ($untranslated)
	throw new RuntimeException("$untranslated award names or titles were left empty");

$dbh->commit();
echo "\n";
