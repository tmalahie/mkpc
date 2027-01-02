<?php
function getMentionedNicks($message) {
	$ownText = $message;
	do {
		// Innermost quotes first, so that nested ones are removed entirely
		$ownText = preg_replace('#\[quote(?:=[^\]]+)?\][^\[]*+(?:\[(?!quote[=\]]|/quote\])[^\[]*+)*+\[/quote\]#i', ' ', $ownText, -1, $nbQuotes);
	} while ($nbQuotes);
	preg_match_all('#\B@([a-zA-Z0-9\-_]+)#', $ownText, $mentions);
	return $mentions[1];
}
