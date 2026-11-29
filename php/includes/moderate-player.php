<?php
if (!isset($action)) exit;
include('session.php');
if (!$id) {
	echo "Vous n'&ecirc;tes pas connect&eacute;";
	exit;
}
include('language.php');
include('initdb.php');
require_once('getRights.php');
if (!hasRight('moderator')) {
	echo "Vous n'&ecirc;tes pas mod&eacute;rateur";
	mysql_close();
	exit;
}
require_once('banUtils.php');
require_once('utils-logs.php');
require_once('tokens.php');
assign_token();
liftExpiredSanctions();
$defaultWarnEnd = date('Y-m-d', strtotime('+14 days'));
$autocompleteNick = '';
if (isset($_GET['member'])) {
	if ($getPseudo = mysql_fetch_array(mysql_query('SELECT nom FROM `mkjoueurs` WHERE id="'. $_GET['member'] .'"')))
		$autocompleteNick = $getPseudo['nom'];
}
?>
<!DOCTYPE html>
<html lang="<?php echo $language ? 'en':'fr'; ?>">
<head>
<title><?php
    switch ($action) {
    case 'ban':
        echo $language ? 'Ban member':'Bannir un membre';
        break;
    case 'warn':
        echo $language ? 'Warn member':'Avertir un membre';
    }
?> - Mario Kart PC</title>
<?php
include('heads.php');
?>
<link rel="stylesheet" type="text/css" href="styles/classement.css?reload=2" />
<link rel="stylesheet" type="text/css" href="styles/auto-complete.css" />
<style type="text/css">
h1 {
    margin-bottom: 0;
}
h1 + p {
    margin-top: 6px;
    margin-bottom: 12px;
}
#ban_msg {
	display: none;
}
.show_form_details {
    font-size: 0.7em;
    padding: 0.25em 0.5em;
}
#member-filter {
    position: relative;
    top: -10px;
    margin-bottom: 3px;
}
#titres td:nth-child(2) {
	width: 300px;
}
table a.profile {
	color: #820;
}
table a.profile:hover {
	color: #B50;
}
</style>
<?php
include('o_online.php');
?>
</head>
<body>
<?php
include('header.php');
$page = 'forum';
include('menu.php');
$ban = isset($_POST['joueur']) ? $_POST['joueur']:null;
if ($ban) {
    $origin = (isset($_SERVER['HTTPS'])?'https':'http') . '://' . $_SERVER['HTTP_HOST'];
    $profileUrl = "$origin/profil.php?id=";
    if (str_starts_with($ban, $profileUrl)) {
        $banId = substr($ban, strlen($profileUrl));
        $getId = mysql_fetch_array(mysql_query('SELECT id,nom FROM `mkjoueurs` WHERE id="'. $banId .'"'));
    }
    else
        $getId = mysql_fetch_array(mysql_query('SELECT id FROM `mkjoueurs` WHERE nom="'. $ban .'"'));
    
	if ($getId) {
        if (isset($getId['nom']))
            $ban = $getId['nom'];
        switch ($action) {
        case 'ban':
            $banEndDate = empty($_POST['ban_until_date']) ? null:$_POST['ban_until_date'];
            mysql_query('UPDATE `mkjoueurs` SET banned=2 WHERE id='. $getId['id']);
            mysql_query('DELETE FROM `mkbans` WHERE player="'. $getId['id'] .'"');
            mysql_query('DELETE FROM `mkwarns` WHERE player="'. $getId['id'] .'"');
            mysql_query('INSERT INTO `mkbans` SET player='. $getId['id'] .',msg="'. $_POST['msg'] .'"'. ($banEndDate ? ',end_date="'. $banEndDate .'"':''));
            $banSnapshot = array(
                'type' => 'ban',
                'member' => snapshotMember($getId['id']),
                'ban' => snapshotQuery('SELECT msg,ban_date,end_date FROM `mkbans` WHERE player="'. $getId['id'] .'"'),
                'ban_ip' => isset($_POST['ip']),
                'delete_content' => isset($_POST['full_delete'])
            );
            if (isset($_POST['full_delete']))
                $banSnapshot['deleted_content'] = countMemberContent($getId['id']);
            insertLog($id, 'Ban '. $getId['id'], $banSnapshot);
            addSanction($getId['id'], $id, $banEndDate ? 'tempban':'ban', $_POST['msg'], $banEndDate);
            if (isset($_POST['ip'])) {
                $getIp = mysql_fetch_array(mysql_query('SELECT identifiant,identifiant2,identifiant3,identifiant4 FROM `mkprofiles` WHERE id="'.$getId['id'].'"'));
                mysql_query('INSERT INTO `ip_bans` (player,ip1,ip2,ip3,ip4) VALUES('.$getId['id'].','.$getIp['identifiant'].','.$getIp['identifiant2'].','.$getIp['identifiant3'].','.$getIp['identifiant4'].') ON DUPLICATE KEY UPDATE created_at=CURRENT_TIMESTAMP');
            }
            if (isset($_POST['full_delete'])) {
                mysql_query('DELETE m,t,r,p,h FROM mkmessages m
                    LEFT JOIN mktopics t ON m.id=1 AND m.topic=t.id
                    LEFT JOIN mkreactions r ON r.type="topic" AND r.link=CONCAT(m.topic,",",m.id)
                    LEFT JOIN mkreports p ON p.type="topic" AND p.link=CONCAT(m.topic,",",m.id)
                    LEFT JOIN mkreportshist h ON h.type="topic" AND h.link=CONCAT(m.topic,",",m.id)
                    WHERE m.auteur="'. $getId['id'] .'"
                ');
                mysql_query('DELETE FROM mkreactions WHERE member="'. $getId['id'] .'"');
                mysql_query('DELETE FROM mknewscoms WHERE author="'. $getId['id'] .'"');
                mysql_query('DELETE FROM mknews WHERE author="'. $getId['id'] .'"');
                mysql_query('DELETE FROM mkcomments WHERE auteur="'. $getId['id'] .'"');
            }
            break;
        case 'warn':
            $warnEndDate = (isset($_POST['warn_until']) && !empty($_POST['warn_until_date'])) ? $_POST['warn_until_date']:null;
            mysql_query('DELETE FROM `mkwarns` WHERE player="'. $getId['id'] .'"');
            mysql_query('INSERT INTO `mkwarns` SET player='. $getId['id'] .',msg="'. $_POST['msg'] .'",seen=0'. ($warnEndDate ? ',end_date="'. $warnEndDate .'"':''));
            insertLog($id, 'Warn '. $getId['id'], array(
                'type' => 'warn',
                'member' => snapshotMember($getId['id']),
                'warn' => snapshotQuery('SELECT msg,warn_date,end_date FROM `mkwarns` WHERE player="'. $getId['id'] .'"')
            ));
            addSanction($getId['id'], $id, 'warn', $_POST['msg'], $warnEndDate);
            break;
        }
	}
    else
        $ban = null;
}
$unban = isset($_GET['unban'], $_GET['token'], $_SESSION['csrf']) && $_GET['token'] === $_SESSION['csrf'] ? $_GET['unban']:null;
if ($unban) {
    switch ($action) {
    case 'ban':
        $liftedSnapshot = array(
            'type' => 'unban',
            'member' => snapshotMember($unban),
            'lifted_ban' => snapshotQuery('SELECT msg,ban_date,end_date FROM `mkbans` WHERE player="'. $unban .'"')
        );
        mysql_query('UPDATE `mkjoueurs` SET banned=0 WHERE id="'. $unban .'"');
        mysql_query('DELETE FROM `ip_bans` WHERE player="'. $unban .'"');
        mysql_query('DELETE FROM `mkbans` WHERE player="'. $unban .'"');
        mysql_query('DELETE FROM `mkwarns` WHERE player="'. $unban .'"');
        insertLog($id, 'Unban '. $unban, $liftedSnapshot);
        break;
    case 'warn':
        $liftedSnapshot = array(
            'type' => 'unwarn',
            'member' => snapshotMember($unban),
            'lifted_warn' => snapshotQuery('SELECT msg,warn_date,end_date FROM `mkwarns` WHERE player="'. $unban .'"')
        );
        mysql_query('DELETE FROM `mkwarns` WHERE player="'. $unban .'"');
        insertLog($id, 'Unwarn '. $unban, $liftedSnapshot);
        break;
    }
}
?>
<main>
	<?php
	if ($ban) {
        switch ($action) {
        case 'ban':
            if ($language)
                echo '<p><strong>'. htmlspecialchars($ban) .'</strong> has been banned</p>';
            else
                echo '<p><strong>'. htmlspecialchars($ban) .'</strong> a été banni</p>';
            break;
        case 'warn':
            if ($language)
                echo '<p><strong>'. htmlspecialchars($ban) .'</strong> has been warned</p>';
            else
                echo '<p>Un avertissement a été envoyé à <strong>'. htmlspecialchars($ban) .'</strong></p>';
        }
    }
	elseif ($unban) {
		if ($getNom = mysql_fetch_array(mysql_query('SELECT nom FROM `mkjoueurs` WHERE id="'. $unban .'"'))) {
            switch ($action) {
            case 'ban':
                if ($language)
                    echo '<p><strong>'. htmlspecialchars($getNom['nom']) .'</strong> has been unbanned</p>';
                else
                    echo '<p><strong>'. htmlspecialchars($getNom['nom']) .'</strong> a été débanni</p>';
                break;
            case 'warn':
                if ($language)
                    echo '<p>Warning removed for <strong>'. htmlspecialchars($getNom['nom']) .'</strong></p>';
                else
                    echo '<p>Avertissement retiré pour <strong>'. htmlspecialchars($getNom['nom']) .'</strong></p>';
            }
        }
	}
	?>
	<h1><?php
    switch ($action) {
    case 'ban':
        echo $language ? 'Ban member':'Bannir un membre';
        break;
    case 'warn':
        echo $language ? 'Warn member':'Avertir un membre';
    }
    ?></h1>
    <p>
    <?php
    switch ($action) {
    case 'ban':
		if ($language)
			echo "When you ban a member, they can no longer post anything on the site. This action should therefore be used as a last resort.";
		else
            echo "Lorsque vous bannissez un membre, celui-ci ne peut plus rien poster sur le site. Cette action est donc à utiliser en dernier recours";
        break;
    case 'warn':
		if ($language)
			echo "This page allows you to warn a member for inappropriate behavior. The member will see the message next time they go to the site";
		else
			echo "Cette page vous permet de donner un avertissement à un membre pour comportement inapproprié. Le membre verra le message à sa prochaine connexion sur le site";
        break;
    }
	?>
	</p>
	<div class="ranking-modes">
        <?php
        switch ($action) {
        case 'ban':
            echo '<a href="warn-player.php">'. ($language ? 'Warned members':'Membres avertis') .'</a>';
            echo '<span>'. ($language ? 'Banned members':'Membres bannis') .'</span>';
            break;
        case 'warn':
            echo '<span>'. ($language ? 'Warned members':'Membres avertis') .'</span>';
            echo '<a href="ban-player.php">'. ($language ? 'Banned members':'Membres bannis') .'</a>';
            break;
        }
        ?>
		<a href="ban-ip.php"><?php echo $language ? 'Banned IPs':'IP bannies'; ?></a>
		<a href="sanction-logs.php"><?php echo $language ? 'Infraction log':'Historique des sanctions'; ?></a>
	</div>
	<form method="post" action="<?php echo $action; ?>-player.php">
	<blockquote>
	<p>
		<label for="joueur"><strong><?php
        switch ($action) {
        case 'ban':
            echo $language ? 'Ban a member:':'Bannir un membre :';
            break;
        case 'warn':
            echo $language ? 'Warn a member:':'Avertir un membre :';
            break;
        }
        ?></strong></label> &nbsp;<input type="text" name="joueur" id="joueur"<?php if ($autocompleteNick) echo ' value="'. htmlspecialchars($autocompleteNick) .'"'; ?> /> <input type="button" value="&rarr;" class="action_button show_form_details" onclick="showBanFormDetails()" />
		<div id="ban_msg"<?php if ($autocompleteNick) echo ' style="display: block"'; ?>>
			<?= t('common.message'); ?> <textarea name="msg" cols="30" rows="4"<?php if ($action === 'warn') echo ' required="required"'; ?>></textarea><br />
            <?php
            if ($action === 'ban') {
                ?>
                <label><input type="checkbox" name="ban_until" onclick="hanleBanUntil(this.checked)" /> <?php echo $language ? "Ban until:":"Bannir jusqu'à :"; ?> <input type="date" name="ban_until_date" disabled /></label><br />
                <label><input type="checkbox" name="ip" /> <?php echo $language ? 'Also ban IP address':'Bannir également l\'adresse IP'; ?></label><br />
                <label><input type="checkbox" name="full_delete" /> <?php echo $language ? 'Delete all messages from member':'Supprimer les messages du membre'; ?></label><br />
                <?php
            }
            else {
                ?>
                <label><input type="checkbox" name="warn_until" checked="checked" onclick="handleWarnUntil(this.checked)" /> <?php echo $language ? 'Warning expires on:':'Avertissement expire le :'; ?> <input type="date" name="warn_until_date" value="<?php echo $defaultWarnEnd; ?>" required="required" /></label><br />
                <?php
            }
            ?>
            <input type="submit" value="<?php echo $language ? 'Confirm' : 'Valider'; ?>" class="action_button" />
		</div>
	</p>
	</blockquote>
	</form>
	<h2><?php
    switch ($action) {
    case 'ban':
        echo $language ? 'Banned people list':'Liste des membres bannis';
        break;
    case 'warn':
        echo $language ? 'Warned people list':'Liste des membres avertis';
        break;
    }
    ?></h2>
    <div id="member-filter">
		<label for="search"><?php
        echo $language ? 'Search for a member:':'Rechercher un membre :';
        ?></label> &nbsp;<input type="text" id="search" />
	</div>
	<table>
	<tr id="titres">
	<td><?php echo $language ? 'Username':'Pseudo'; ?></td>
	<td>Message</td>
	<td><?php echo $language ? 'End date':'Date de fin'; ?></td>
	<td><?php
    switch ($action) {
    case 'ban':
        echo $language ? 'Unban':'Débannir';
        break;
    case 'warn':
        echo $language ? 'Unwarn':'Retirer';
    }
    ?></td>
	</tr>
	<?php
    switch ($action) {
    case 'ban':
        $bannished = mysql_query('SELECT j.id,j.nom,b.msg,b.end_date FROM `mkjoueurs` j LEFT JOIN `mkbans` b ON j.id=b.player WHERE j.banned ORDER BY b.ban_date DESC,j.id DESC');	
        break;
    case 'warn':
        $bannished = mysql_query('SELECT j.id,j.nom,w.msg,w.end_date FROM `mkwarns` w INNER JOIN `mkjoueurs` j ON j.id=w.player WHERE w.end_date IS NULL OR w.end_date>=CURDATE() ORDER BY w.warn_date DESC,j.id DESC');
        break;
    }
	function controlLength($str,$maxLength) {
		$pts = '...';
		if (strlen($str) > $maxLength)
			return substr($str,0,$maxLength-strlen($pts)).$pts;
		return $str;
	}
	while ($joueur = mysql_fetch_array($bannished)) {
		?>
		<tr>
		<td><a class="profile" href="profil.php?id=<?php echo $joueur['id']; ?>"><?php echo htmlspecialchars($joueur['nom']); ?></a></td>
		<td title="<?php if ($joueur['msg']) echo htmlspecialchars($joueur['msg']); ?>"><?php
			if ($joueur['msg']) echo nl2br(htmlspecialchars(controlLength($joueur['msg'],150)));
		?></td>
		<td><?php echo $joueur['end_date'] ? $joueur['end_date']:($language ? 'Never':'Jamais'); ?></td>
		<td><a href="?unban=<?php echo $joueur['id']; ?>&amp;token=<?php echo $_SESSION['csrf']; ?>" class="action_button"><?php
        switch ($action) {
        case 'ban':
            echo $language ? 'Unban':'Débannir';
            break;
        case 'warn':
            echo $language ? 'Unwarn':'Retirer';
        }
        ?></a></td>
		</tr>
		<?php
	}
	?>
	</table>
	<p><a href="forum.php"><?php echo $language ? 'Back to the forum':'Retour au forum'; ?></a><br />
	<a href="index.php"><?php echo $language ? 'Back to Mario Kart PC':'Retour &agrave; Mario Kart PC'; ?></a></p>
</main>
<?php
include('footer.php');
?>
<script type="text/javascript" src="scripts/jquery.min.js"></script>
<script type="text/javascript" src="scripts/auto-complete.min.js"></script>
<script type="text/javascript" src="scripts/autocomplete-player.js?reload=1"></script>
<script type="text/javascript">
autocompletePlayer('#joueur', {
	onSelect: function(event, term, item) {
		preventSubmit(event);
        showBanFormDetails();
	}
});
function showBanFormDetails() {
    $("#ban_msg").show("fast");
}
function handleWarnUntil(checked) {
	var $warnUntilDate = $('input[name="warn_until_date"]');
	$warnUntilDate.prop("disabled", !checked);
	$warnUntilDate.prop("required", checked);
}
function hanleBanUntil(checked) {
	var $banUntilDate = $('input[name="ban_until_date"]');
	$banUntilDate.prop("disabled", !checked);
	$banUntilDate.prop("required", checked);
	if (checked)
		$banUntilDate.focus();
}
$("#search").on('input', function() {
    var search = $(this).val().toLowerCase();
    $("table tr:gt(1)").each(function() {
        var $this = $(this);
        var pseudo = $this.find("td:first").text().toLowerCase();
        if (pseudo.indexOf(search) >= 0)
            $this.show();
        else
            $this.hide();
    });
});
</script>
<?php
mysql_close();
?>
</body>
</html>