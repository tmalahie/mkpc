<?php
function preventRecursiveCalls() {
	if ($_SERVER['REMOTE_ADDR'] === $_SERVER['SERVER_ADDR']) {
		http_response_code(508);
		exit;
	}
}
