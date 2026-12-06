<?php
require_once('utils-date.php');
require_once('getRights.php');
function bbcode($msg) {
	global $language, $isNews;
	static $smileyDict = null;
	if (null === $smileyDict) {
		include('smileys.php');
		$smileyDict = array();
		for ($i=0;$i<$nbSmileys;$i++)
			$smileyDict[$smileys[$i]] = '<img src="images/smileys/smiley'.$i.'.png" alt="'. $smileys[$i] .'" />';
		for ($i=0;$i<$nbSmileys2;$i++)
			$smileyDict[':'.$smileyNames[$i].':'] = '<img src="images/smileys/smiley'.$i.'.gif" alt="'. $smileyNames[$i] .'" />';
		for ($i=0;$i<$nbSmileys2;$i++)
			$smileyDict[":$i:"] = '<img src="images/smileys/smiley'.$i.'.gif" alt="'. $smileyNames[$i] .'" />';
	}
	$msg = htmlspecialchars($msg);
	$msg = preg_replace('#\[center\](.*)\[/center\]#isU', '<div style="text-align: center;">$1</div>', $msg);
	$msg = preg_replace('#\[right\](.*)\[/right\]#isU', '<div style="text-align: right;">$1</div>', $msg);
	$msg = preg_replace('#\[left\](.*)\[/left\]#isU', '<div style="text-align: left;">$1</div>', $msg);
	$msg = preg_replace('#\[b\](.*)\[/b\]#isU', '<strong>$1</strong>', $msg);
	$msg = preg_replace('#\[i\](.*)\[/i\]#isU', '<em>$1</em>', $msg);
	$msg = preg_replace('#\[u\](.*)\[/u\]#isU', '<u>$1</u>', $msg);
	$msg = preg_replace('#\[s\](.*)\[/s\]#isU', '<s>$1</s>', $msg);
	$msg = preg_replace('#\[url\](http[^\[]*)\[/url\]#isU', '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>', $msg);
	$msg = preg_replace('#\[img\](http[^\[]*)\[/img\]#isU', '<img src="$1" alt="$1" />', $msg);
	$msg = preg_replace('#\[url=(http[^\]]+)\](.*)\[/url\]#isU', '<a href="$1" class="type1" target="_blank" rel="noopener noreferrer">$2</a>', $msg);
	$msg = preg_replace('#\[color=([^;\]]+)\](.*)\[/color\]#isU', '<span style="color: $1">$2</span>', $msg);
	$msg = preg_replace('#\[font=([a-zA-Z ]+)\](.*)\[/font\]#isU', '<span style="font-family: $1">$2</span>', $msg);
	$msg = preg_replace('#\[size=([0-9]{1,2})\](.*)\[/size\]#isU', '<span style="font-size: $1pt;">$2</span>', $msg);
	$msg = preg_replace('#\[yt\].*(?:youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=)([^\#\&\?\[]*).*\[\/yt\]#', '<iframe src="https://www.youtube.com/embed/$1" frameborder="0" gesture="media" allow="encrypted-media" allowfullscreen></iframe>', $msg);
	$msg = preg_replace('#\[(fr|en)\](.*)\[/\1\][ \r\n\t]*\[(fr|en)\](.*)\[/\3\]#isU', '<div class="tr-ctn tr-ctn-'.($language ? 'en':'fr').'"><div class="tr-tabs"><div class="tr-tab-$1" onclick="this.parentNode.parentNode.className=\'tr-ctn tr-ctn-$1\'"></div><div class="tr-tab-$3" onclick="this.parentNode.parentNode.className=\'tr-ctn tr-ctn-$3\'"></div></div><div class="tr-msgs"><div class="tr-msg-$1">$2</div><div class="tr-msg-$3">$4</div></div></div>', $msg);
	do {
		$aMsg = $msg;
		$msg = preg_replace('#\[quote\](.*)\[\/quote\]#isU', '<div class="quote1">$1</div>', $msg);
		$msg = preg_replace('#\[quote=(.+)\](.*)\[\/quote\]#isU', '<div class="quote1"><div class="quote1author"><a href="profil.php?pseudo=$1" target="_blank">$1</a> '. ($language ? 'wrote':'a écrit ') .':</div>$2</div>', $msg);
	} while ($msg != $aMsg);
	do {
		$aMsg = $msg;
		$msg = preg_replace('#\[spoiler\](.*)\[\/spoiler\]#isU', '<div class="spoiler1"><div class="spoiler1disp">Spoiler [<a class="spoiler1show" href="#null" onclick="this.parentNode.parentNode.className=\'spoiler1 spoiler1shown\';return false">'. ($language ? 'Show':'Afficher') .'</a><a class="spoiler1hide" href="#null" onclick="this.parentNode.parentNode.className=\'spoiler1\';return false">'. ($language ? 'Hide':'Masquer') .'</a>]</div><div class="spoiler1cont">$1</div></div>', $msg);
	} while ($msg != $aMsg);
	$msg = preg_replace('#\B@([a-zA-Z0-9\-_]+?)#isU', '<a class="ref1" href="profil.php?pseudo=$1" target="_blank">@$1</a>', $msg);
	$msg = str_replace('  ', ' &nbsp;', $msg);
	$msg = nl2br($msg);
	$msg = str_replace('\t', ' &nbsp; &nbsp; &nbsp; &nbsp;', $msg);
	$msg = strtr($msg,$smileyDict);
	return $msg;
}
function print_league($pts,$ic) {
	echo '<div class="player-league" style="color:'.get_league_color($pts).'">';
	echo '<img src="images/'.$ic.'_pts.png" alt="'.$ic.'" class="mPtsIc" />';
		echo $pts . ' pt'. (($pts != 1) ? 's':'') .' ';
		echo '&#9733;&nbsp;'.get_league_name($pts);
	echo '</div>';
}
function print_lounge_league($playerId) {
	static $states = array();
	if (!isset($states[$playerId])) {
		require_once(__DIR__.'/lounge/common.php');
		$states[$playerId] = lounge_get_player_state($playerId);
	}
	$state = $states[$playerId];
	if (!$state['games'] && !$state['placed'])
		return;
	echo '<div class="player-league">';
	echo '<img src="images/cups/cup2.png" alt="CT Lounge" class="mPtsIc" />';
	echo $state['mmr'] .' MMR';
	if ($state['rank'])
		echo ' &#9733;&nbsp;<a href="lounge.php?season='. LOUNGE_CURRENT_SEASON .'&amp;tab=leaderboard&amp;player='. $playerId .'" target="_blank" onclick="return (typeof openLoungePopup !== \'function\') || openLoungePopup(this)" class="player-league-tier" style="background-color:'. htmlspecialchars($state['rank']['color']) .';color:'. lounge_rank_ink($state['rank']['color']) .'">'. htmlspecialchars($state['rank']['label']) .'</a>';
	echo '</div>';
}
require_once('trials.php');
function print_forum_msg($message,$options=array()) {
	global $id, $language;
	if (isset($_GET['topic']))
		$topicId = intval($_GET['topic']);
	elseif (isset($message['topic']))
		$topicId = $message['topic'];
	else
		$topicId = 0;
	$mayEdit = !empty($options['mayEdit']);
	$mayQuote = isset($options['mayQuote']) ? $options['mayQuote'] : $mayEdit;
	$mayReact = isset($options['mayReact']) ? $options['mayReact'] : $mayQuote;
	$mayReport = isset($options['mayReport']) ? $options['mayReport'] : $mayEdit;
	$canModerate = isset($options['canModerate']) ? $options['canModerate'] : false;

	echo '<div class="fMessage" data-msg="'. $message['id'] .'">';
	echo '<div class="mAuteur">';
	if ($getAuteur = mysql_fetch_array(mysql_query('SELECT j.nom,r.privilege,p.nick_color,j.pts_vs,j.pts_battle,j.deleted FROM `mkjoueurs` j INNER JOIN `mkprofiles` p ON j.id=p.id LEFT JOIN `mkrights` r ON j.id=r.player AND r.privilege IN ("admin","moderator","organizer") WHERE j.id='. $message['auteur']))) {
		$byAuthor = '<strong>'. get_pseudo_bbcolor($getAuteur['nick_color']) .'</strong>';
		switch ($getAuteur['privilege']) {
		case 'admin':
			$byAuthor .= ' <strong><em>(admin)</em></strong>';
			break;
		case 'moderator':
			$byAuthor .= ' <strong><em>('. ($language ? 'moderator':'modérateur') .')</em></strong>';
			break;
		case 'organizer':
			$byAuthor .= ' <strong><em>('. ($language ? 'event&nbsp;host':'animateur') .')</em></strong>';
			break;
		}
		echo '<div class="mPseudo"><a href="profil.php?id='.$message['auteur'].'" title="'. $getAuteur['nom'] .'">'.$byAuthor.'</a></div>';
		echo '<a href="profil.php?id='.$message['auteur'].'">';
		print_avatar($message['auteur'], 100);
		echo '</a>';
		if (hasRight('moderator'))
			print_nb_msgs($message['auteur']);
		if (!$getAuteur['deleted']) {
			print_league($getAuteur['pts_vs'],'vs');
			print_league($getAuteur['pts_battle'],'battle');
			print_lounge_league($message['auteur']);
			print_flag($message['auteur']);
		}
	}
	else {
		echo '<div class="mPseudo"><em>'. ($language ? 'Deleted account':'Compte supprimé') .'</em></div>';
		print_avatar($message['auteur'], 100);
	}
	echo '</div>';
	echo '<div class="mContent">';
		echo '<div class="mHeader'. ($mayEdit ? ' mCanEdit':'') .'">';
			echo '<div class="mDate">'
			. pretty_dates($message['date'])
			. (isset($message['infosDate']) ? $message['infosDate']:'')
			. '</div>';
			echo '<div class="mOptions">'
			. ($id&&$mayReport ? '<a href="#null" onclick="reportMsg('.$topicId.','.$message['id'].');return false" class="mReport" title="'. ($language ? 'Report as inappropriate':'Signaler comme inapproprié') .'"><img src="images/forum/report.png" alt="'. ($language ? 'Report':'Signaler') .'" /></a>':'')
			. ($mayEdit ? (($message['id']!=1) ? '<a href="edit.php?id='. $message['id'] .'&amp;topic='. $topicId .'" class="mEdit" title="'. ($language ? 'Edit':'Modifier') .'"><img src="images/forum/edit.png" alt="'. ($language ? 'Edit':'Modifier') .'" /></a><a href="delete.php?id='. $message['id'] .'&amp;topic='. $topicId .'&amp;token='. $_SESSION['csrf'] .'" onclick="return confirmSuppr()" class="mDelete" title="'. ($language ? 'Delete':'Supprimer') .'"><img src="images/forum/delete.png" alt="'. ($language ? 'Delete':'Supprimer') .'" /></a>' : '<a href="edittopic.php?topic='. $topicId .'" class="mEdit" title="'. ($language ? 'Edit':'Modifier') .'"><img src="images/forum/edit.png" alt="'. ($language ? 'Edit':'Modifier') .'" /></a><a href="supprtopic.php?topic='. $topicId .'&amp;token='. $_SESSION['csrf'] .'" class="mDelete" title="'. ($language ? 'Delete':'Supprimer') .'" onclick="return confirm(\''. ($language ? 'Warning, this will delete the topic. Continue?':'Attention, cela supprimera le topic. Continuer ?') .'\')"><img src="images/forum/delete.png" alt="'. ($language ? 'Delete':'Supprimer') .'" /></a>'):null)
			. ($id&&$mayQuote ? '<a href="repondre.php?topic='. $topicId .'&amp;quote='. $message['id'] .'" class="mQuote" title="'. ($language ? 'Quote':'Citer') .'"><img src="images/forum/quote.png" alt="'. ($language ? 'Quote':'Citer') .'" /></a>':'')
			. ($id&&$mayReact ? '<a href="#null" onclick="openReactions(\'topic\',\''.$topicId.','. $message['id'] .'\',this);return false" class="mReact" title="'. ($language ? 'Add reaction':'Ajouter une réaction') .'"><img src="images/forum/react.png" alt="'. ($language ? 'React':'Réagir') .'" /></a>':'')
			. ($canModerate&&empty($options['archived']) ? '<a href="#null" onclick="archiveReport('.$message['reportid'].');return false" class="mArchive" title="'. ($language ? 'Archive report':'Archiver le signalement') .'"><img src="images/forum/archive.png" alt="'. ($language ? 'Archive':'Archiver') .'" /></a>':'')
			. ($canModerate&&!empty($options['archived']) ? '<a href="#null" onclick="unarchiveReport('.$message['reportid'].');return false" class="mArchive" title="'. ($language ? 'Unarchive report':'Désarchiver le signalement') .'"><img src="images/forum/unarchive.png" alt="'. ($language ? 'Unarchive':'Désarchiver') .'" /></a>':'')
			. '</div>';
		echo '</div>';
		echo '<div class="mBody">'. bbcode($message['message']) .'</div>';
		echo '<div class="mReactions">';
		if (isset($message['reactions']))
			printReactions('topic', $message['topic'].','.$message['id'], $message['reactions'], $id&&$mayReact);
		echo '</div>';
		echo '</div>';
	echo '</div>';
}
?>