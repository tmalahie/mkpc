<?php
function isKnockoutAvailable() {
	static $available = null;
	if ($available === null)
		$available = computeKnockoutAvailable();
	return $available;
}
function computeKnockoutAvailable() {
	$parisTz = new DateTimeZone('Europe/Paris');
	if (new DateTime('now', $parisTz) >= new DateTime('2026-12-24 00:00:00', $parisTz))
		return true;
	if (isset($_SERVER['HTTP_HOST']) && str_starts_with($_SERVER['HTTP_HOST'], 'mkpc-test.'))
		return true;
	if ((session_status() === PHP_SESSION_NONE) && isset($_COOKIE[session_name()]) && !headers_sent()) {
		require_once(__DIR__.'/session-config.php');
		@session_start();
	}
	$playerId = empty($_SESSION['mkid']) ? getKnockoutRememberedPlayer() : $_SESSION['mkid'];
	if (!$playerId)
		return false;
	require_once(__DIR__.'/getRights.php');
	$rights = getUserRights($playerId);
	return isset($rights['clvalidator']);
}
function getKnockoutRememberedPlayer() {
	if (!isset($_COOKIE['mkp']))
		return null;
	require_once(__DIR__.'/credentials.php');
	$playerCredentials = credentials_decrypt($_COOKIE['mkp']);
	$playerId = intval($playerCredentials[0]);
	if (!$playerId)
		return null;
	$getCode = mysql_fetch_array(mysql_query('SELECT code FROM `mkjoueurs` WHERE id='. $playerId .' AND deleted=0'));
	if ($getCode && password_verify($playerCredentials[1], $getCode['code']))
		return $playerId;
	return null;
}
