<?php
// Several updates of a player can be processed at once, or out of order. Each one carries a
// sequence number: a random session for the race, then a counter in the lower bits.
define('SYNC_COUNTER_SIZE', 1 << 20);

// SQL condition: the row wasn't written by a later update of the same session.
function isNewerSync($syncSeq) {
	$nextSession = (intdiv($syncSeq, SYNC_COUNTER_SIZE) + 1)*SYNC_COUNTER_SIZE;
	return '(sync_seq<'. $syncSeq .' OR sync_seq>='. $nextSession .')';
}

function updateOnlineItem($itemId, $data, $holder, $syncSeq) {
	global $id, $dbh;
	mysql_query('UPDATE items SET data=UNHEX('. $dbh->quote($data) .'),holder="'. $holder .'",updated_at="'. timeInFrames() .'",updated_by="'.$id.'"'. ($syncSeq ? ',sync_seq='.$syncSeq : '') .' WHERE id="'. intval($itemId) .'" AND data!=""'. ($syncSeq ? ' AND (updated_by!="'. $id .'" OR '. isNewerSync($syncSeq) .')' : ''));
}

// The client sends an item under its own key until it knows the id: the row is created by the first
// update to get here, whichever it is, and the others change it.
function createOnlineItem($course, $item, $holder, $syncSeq) {
	global $id, $dbh, $q;
	$q = mysql_query('INSERT INTO items SET course="'. $course .'",type="'. intval($item['type']) .'",holder="'. $holder .'",updated_at="'. timeInFrames() .'",updated_by="'.$id.'",data=UNHEX('. $dbh->quote($item['data']) .'),created_by="'. $id .'",client_key="'. intval($item['key']) .'",sync_seq='. $syncSeq .' ON DUPLICATE KEY UPDATE id=LAST_INSERT_ID(id)');
	$isNew = (mysql_affected_rows() == 1);
	$itemId = mysql_insert_id();
	if (!$isNew)
		updateOnlineItem($itemId, $item['data'], $holder, $syncSeq);
	return $itemId;
}
