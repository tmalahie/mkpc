<?php
// Analytics events sent by the browser: only those listed here, with only these fields.
// A pair of numbers is the range a count must be in, a list of strings the only values accepted.
// 'tools' is a table: one row of counts per editor tool, at most once each.
$undoCounts = array_fill_keys(array(
	'exposed', 'edited',
	'inherited_undo', 'inherited_first', 'inherited_steps', 'inherited_rebuilt',
	'edited_after', 'saved_after', 'redone',
	'own_undo', 'own_steps', 'own_rebuilt'
), array(0, 1000));
$events = array(
	'editor_undo_measured' => array(
		'members_only' => true,
		'fields' => array(
			'editor' => array('race', 'battle'),
			'unsaved' => array(0, 1)
		),
		'tables' => array(
			'tools' => array(
				'keys' => array(
					'start', 'aipoints', 'walls', 'offroad', 'holes', 'checkpoints', 'items', 'jumps', 'boosts',
					'decor', 'cannons', 'teleports', 'mobiles', 'elevators', 'rails', 'options'
				),
				'fields' => $undoCounts
			)
		)
	)
);

function browser_event_fields($fields, $values) {
	if (!is_array($values) || array_diff_key($values, $fields))
		return null;
	$data = array();
	foreach ($fields as $key => $accepted) {
		if (!isset($values[$key]) || !is_string($values[$key]))
			return null;
		$value = $values[$key];
		if (is_string($accepted[0])) {
			if (!in_array($value, $accepted, true))
				return null;
			$data[$key] = $value;
		}
		else {
			if (!ctype_digit($value) || (strlen($value) > 9) || ($value < $accepted[0]) || ($value > $accepted[1]))
				return null;
			$data[$key] = intval($value);
		}
	}
	return $data;
}

function browser_event_data($definition, $values) {
	unset($values['event']);
	$tables = isset($definition['tables']) ? $definition['tables'] : array();
	$data = browser_event_fields($definition['fields'], array_diff_key($values, $tables));
	if (null === $data)
		return null;
	foreach ($tables as $name => $table) {
		if (empty($values[$name]) || !is_array($values[$name]))
			return null;
		foreach ($values[$name] as $key => $row) {
			if (!in_array($key, $table['keys'], true))
				return null;
			$data[$name][$key] = browser_event_fields($table['fields'], $row);
			if (null === $data[$name][$key])
				return null;
		}
	}
	return $data;
}

function is_same_origin_request() {
	if (isset($_SERVER['HTTP_SEC_FETCH_SITE']))
		return $_SERVER['HTTP_SEC_FETCH_SITE'] === 'same-origin';
	if (!isset($_SERVER['HTTP_ORIGIN']))
		return false;
	return preg_replace('#^https?://#', '', $_SERVER['HTTP_ORIGIN']) === $_SERVER['HTTP_HOST'];
}

function reject_browser_event($code) {
	http_response_code($code);
	exit;
}

header('Content-Type: text/plain');
$event = (isset($_POST['event']) && is_string($_POST['event'])) ? $_POST['event'] : '';
$data = isset($events[$event]) ? browser_event_data($events[$event], $_POST) : null;
if (null === $data)
	reject_browser_event(400);
if (!is_same_origin_request())
	reject_browser_event(403);
include('../includes/getId.php');
include('../includes/session.php');
if (!$id && !empty($events[$event]['members_only']))
	reject_browser_event(403);
include('../includes/initdb.php');
require_once('../includes/analytics.php');
track_event($event, $data);
mysql_close();
echo 1;
