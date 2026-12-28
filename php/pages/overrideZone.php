<?php
$_GET['type'] = 'zones';
// Read before challengeZone.php escapes $_GET for SQL
if (isset($_GET['img']))
	$overrideImgUrl = $_GET['img'];
include('./challengeZone.php');