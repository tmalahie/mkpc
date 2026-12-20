<?php
// Analytics events are kept 13 months, long enough to compare a month with the same month a year before.
require_once(__DIR__ .'/bootstrap.php');
exit(cron_run('prune-analytics', array(
	'DELETE FROM mkanalytics WHERE created_at<NOW()-INTERVAL 13 MONTH'
)));
