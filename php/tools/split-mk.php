<?php
// Cuts a single-file scripts/mk.js into the files of scripts/mk/ (see php/includes/mk/source.php).
//   php php/tools/split-mk.php path/to/mk.js
//
// Only useful to bring a branch that still edits scripts/mk.js over to the split files:
//   SPLIT=$(git log -1 --diff-filter=D --format=%H origin/development -- scripts/mk.js)
//   git merge $SPLIT~1                                # resolve conflicts in mk.js as usual
//   git show HEAD:scripts/mk.js > /tmp/mk.js
//   git merge --no-commit $SPLIT                      # conflicts: mk.js was deleted
//   php php/tools/split-mk.php /tmp/mk.js
//   git rm --cached -q scripts/mk.js; rm -f scripts/mk.js
//   git add scripts/mk && git commit --no-edit
//   git merge origin/development
// Delete this tool once no such branch is left.
if (PHP_SAPI !== 'cli') {
	http_response_code(404);
	exit;
}

require_once(__DIR__ .'/../includes/mk/source.php');

// First line of each file, in the order of scripts/mk/files.json
$anchors = array(
	'settings.js' => 'if (typeof MK_DEV !== "undefined" && MK_DEV) eval(mkDevAttach);',
	'cpu-roster.js' => 'function baseCustomPersos(',
	'minimap.js' => 'var oPlanDiv,oPlanDiv2,',
	'map-loading.js' => 'var gameSettings;',
	'item-use.js' => 'var timer = 0;',
	'music.js' => 'var aKarts = new Array();',
	'race-start.js' => 'function handleEndRace(',
	'touch-controls.js' => 'function showVirtualKeyboard(',
	'screen.js' => 'var oMusicEmbed;',
	'race-results.js' => 'function interruptGame(',
	'sprites.js' => 'var mapCanvas;',
	'item-behaviors.js' => 'function byteType(',
	'decor-behaviors.js' => 'var raceLog = {',
	'render.js' => 'function initItemSprite(',
	'items.js' => 'function getItemDistributionRange(',
	'collisions.js' => 'function updateProtectFlag(',
	'challenges.js' => 'function getActualGameTimeMS(',
	'distributions.js' => 'var metaItemPosition = ',
	'item-hits.js' => 'var COL_KART = 0,',
	'knockout.js' => 'var knockoutState = null;',
	'checkpoints.js' => 'function getRankScore(',
	'online-sync.js' => 'function int8ToHexString(',
	'race-finish.js' => 'function resetFall(',
	'move.js' => 'function move(',
	'kart-state.js' => 'function kartIsPlayer(',
	'cheats.js' => 'var clLocalVars, clHud, clSelected;',
	'ai.js' => 'function distToAiPoints(',
	'game-loop.js' => 'var nextBlueShellCooldown,',
	'keyboard.js' => 'function releaseOverEvents(',
	'menu-options.js' => 'function privateGame(',
	'menu-main.js' => 'function selectTypeScreen(',
	'menu-characters.js' => 'var myPersosCache;',
	'menu-tracks.js' => 'var ccInterpolations = [',
	'online-lobby.js' => 'var startMusicHandler;',
	'ghosts.js' => 'function loadGhostScreen(',
	'controls.js' => 'function addOption(',
	'startup.js' => 'formulaire = document.forms.modes;',
	'chat.js' => 'function isChatting(',
	'public-api.js' => 'window.MarioKartControl = {'
);

function fail(string $message): never {
	fwrite(STDERR, $message ."\n");
	exit(1);
}

if (empty($argv[1]) || !is_file($argv[1]))
	fail('Usage: php php/tools/split-mk.php path/to/mk.js');
$source = file_get_contents($argv[1]);

$files = mkSourceFiles();
if (array_keys($anchors) !== $files['game'])
	fail('The anchors no longer match scripts/mk/files.json');

function anchorOffset(string $source, string $anchor): int {
	$count = substr_count("\n". $source, "\n". $anchor);
	if ($count !== 1)
		fail("Expected exactly one line starting with \"$anchor\", found $count");
	return strpos("\n". $source, "\n". $anchor);
}

$parts = array();
$start = anchorOffset($source, MK_GAME_OPEN);
$parts['globals.js'] = substr($source, 0, $start);
$start += strlen(MK_GAME_OPEN);
$offsets = array();
foreach ($anchors as $file => $anchor)
	$offsets[$file] = anchorOffset($source, $anchor);
if (reset($offsets) !== $start)
	fail('Unexpected code between "function MarioKart() {" and the first anchor');
$end = strrpos($source, "\n". MK_GAME_CLOSE) + 1;
$names = array_keys($offsets);
foreach ($names as $i => $name) {
	$next = isset($names[$i+1]) ? $offsets[$names[$i+1]] : $end;
	if ($next <= $offsets[$name])
		fail("$name is not followed by the anchor of the next file");
	$parts[$name] = substr($source, $offsets[$name], $next - $offsets[$name]);
}
$parts['youtube-api.js'] = substr($source, $end + strlen(MK_GAME_CLOSE));

foreach ($parts as $name => $content)
	file_put_contents(MK_SOURCE_DIR .'/'. $name, $content);
if (mkBuild()['code'] !== rtrim($source, "\n") ."\n")
	fail('The files joined back differ from '. $argv[1]);
echo count($parts) ." files written to scripts/mk/, identical to $argv[1] once joined\n";
