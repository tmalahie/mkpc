<?php
// Analytics events sent by the browser: only those listed here, with only these fields.
// A pair is the range a number is kept in, a list of strings the only values accepted.
$events = array(
	// Temporary, see .claude/docs/analytics.md
	'race_lag_measured' => array(
		'required' => array('track' => '232181'),
		'fields' => array(
			'mode' => array('VS', 'GP', 'CM'),
			'online' => array(0, 1),
			'screens' => array(1, 2),
			'mobile' => array(0, 1),
			'webgl' => array(0, 1),
			'fps' => array(15, 240),
			'finished' => array(0, 1),
			'duration_ms' => array(0, 3600000),
			'worst_ms' => array(0, 10000),
			'slow_frames' => array(0, 100000),
			'freezes' => array(0, 100000),
			'freeze_ms' => array(0, 3600000),
			'zone_changes' => array(0, 10000),
			'zone_worst_ms' => array(0, 10000),
			'zone_slow_frames' => array(0, 100000),
			'zone_freezes' => array(0, 100000),
			'zone_freeze_ms' => array(0, 3600000)
		)
	)
);

function browser_event_data($definition) {
	$data = array();
	foreach ($definition['required'] as $key => $expected) {
		if (!isset($_POST[$key]) || ($_POST[$key] !== $expected))
			return null;
		$data[$key] = intval($expected);
	}
	foreach ($definition['fields'] as $key => $accepted) {
		if (!isset($_POST[$key]) || !is_string($_POST[$key]))
			return null;
		$value = $_POST[$key];
		if (is_string($accepted[0])) {
			if (!in_array($value, $accepted, true))
				return null;
			$data[$key] = $value;
		}
		else {
			if (!is_numeric($value))
				return null;
			$data[$key] = intval(max($accepted[0], min($accepted[1], $value)));
		}
	}
	return $data;
}

header('Content-Type: text/plain');
$event = (isset($_POST['event']) && is_string($_POST['event'])) ? $_POST['event'] : '';
$data = isset($events[$event]) ? browser_event_data($events[$event]) : null;
if (null === $data) {
	http_response_code(400);
	exit;
}
include('../includes/getId.php');
include('../includes/session.php');
include('../includes/initdb.php');
require_once('../includes/analytics.php');
track_event($event, $data);
mysql_close();
echo 1;
