<?php
require_once(__DIR__.'/reportBan.php');
http_response_code(429);
reportBan($_SERVER['REMOTE_ADDR'], 'attack-fingerprint');
