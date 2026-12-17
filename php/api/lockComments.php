<?php
header('Content-Type: text/plain');
if (isset($_POST['type']) && isset($_POST['circuit'])) {
    include('../includes/circuitTables.php');
    include('../includes/initdb.php');
    $type = $_POST['type'];
    if (in_array($type, $circuitTables)) {
        $circuit = $_POST['circuit'];
        if ($getCircuit = mysql_fetch_array(mysql_query('SELECT identifiant FROM `'. $type .'` WHERE id="'. $circuit .'"'))) {
            include('../includes/getId.php');
            include('../includes/session.php');
            require_once('../includes/getRights.php');
            require_once('../includes/utils-comments.php');
            $formerSettings = mysql_fetch_array(mysql_query('SELECT lock_comments FROM mktracksettings WHERE circuit="'. $circuit .'" AND type="'. $type .'"'));
            $formerLock = $formerSettings ? intval($formerSettings['lock_comments']) : COMMENTS_UNLOCKED;
            $unlocking = empty($_POST['locked']);
            $isOwner = ($getCircuit['identifiant'] == $identifiants[0]);
            $newLock = null;
            if ($isOwner && ($formerLock != COMMENTS_LOCKED_BY_MODERATOR))
                $newLock = $unlocking ? COMMENTS_UNLOCKED : COMMENTS_LOCKED_BY_AUTHOR;
            elseif (hasRight('moderator')) {
                $newLock = $unlocking ? COMMENTS_UNLOCKED : COMMENTS_LOCKED_BY_MODERATOR;
                require_once('../includes/utils-logs.php');
                $action = $unlocking ? 'ULComments' : 'LComments';
                insertLog($id, $action .' '. $type .' '. $circuit, array_merge(snapshotTrack($type, $circuit), array(
                    'before' => array('lock_comments' => $formerLock),
                    'after' => array('lock_comments' => $newLock)
                )));
            }
            if (null !== $newLock) {
                if ($newLock == COMMENTS_UNLOCKED) {
                    mysql_query(
                        'UPDATE mktracksettings SET lock_comments='. $newLock .'
                        WHERE circuit="'. $circuit .'" AND type="'. $type .'"'
                    );
                }
                else {
                    mysql_query(
                        'INSERT INTO mktracksettings
                        SET circuit="'. $circuit .'", type="'. $type .'", lock_comments='. $newLock .'
                        ON DUPLICATE KEY UPDATE lock_comments=VALUES(lock_comments)'
                    );
                }
                echo $newLock;
            }
            else
                echo $formerLock;
        }
    }
}
?>