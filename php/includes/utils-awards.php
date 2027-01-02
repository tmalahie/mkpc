<?php
// SQL expression reading a bilingual award column (`name`, `value`) in the visitor's language,
// or in the other one when it was left empty.
function awardTextSql($column) {
	global $language;
	$current = $column . ($language ? '_en':'_fr');
	$other = $column . ($language ? '_fr':'_en');
	return 'IF('. $current .'!="",'. $current .','. $other .')';
}
?>
