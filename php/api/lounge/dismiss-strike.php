<?php
header('Content-Type: application/json');
include('../../includes/session.php');
if (!$id) {
	echo json_encode(array('error' => 'auth'));
	exit;
}
include('../../includes/initdb.php');
include('../../includes/lounge/common.php');

lounge_dismiss_strike_notice($id, isset($_POST['strike']) ? intval($_POST['strike']) : 0);
echo json_encode(array('ok' => 1));
mysql_close();
