<?php
$adventYear = 2026;
$adventTopicId = 19219;
$adventTopicUrl = "topic.php?topic=$adventTopicId";
$adventNow = new DateTime('now', new DateTimeZone('Europe/Paris'));
$adventDay = ($adventNow->format('n') == 12) ? intval($adventNow->format('j')) : 0;
$adventEnabled = !empty($id) && $adventNow->format('n') == 12;
