<?php
// Lays out a former single-file scripts/mk.js like the files of scripts/mk/.
//   php php/tools/split-mk.php path/to/mk.js
//
// Only useful to bring a branch that still edits scripts/mk.js over to the split files:
//   SPLIT=$(git log -1 --diff-filter=D --format=%H origin/development -- scripts/mk.js)
//   LAYOUT=$(git log -1 --diff-filter=A --format=%H origin/development -- scripts/mk/teams.js)
//   git merge $SPLIT~1                                # resolve conflicts in mk.js as usual
//   git show HEAD:scripts/mk.js > /tmp/mk.js
//   git merge --no-commit $LAYOUT                     # conflicts: mk.js was deleted
//   php php/tools/split-mk.php /tmp/mk.js
//   git rm --cached -q scripts/mk.js; rm -f scripts/mk.js
//   git add scripts/mk && git commit --no-edit
//   git merge origin/development
// Each function or statement goes where scripts/mk/ has the one of the same name. A new one follows
// the code it followed in mk.js: the tool lists them, so that they can be moved to a better file.
// Delete this tool once no such branch is left.
if (PHP_SAPI !== 'cli') {
	http_response_code(404);
	exit;
}

require_once(__DIR__ .'/../includes/mk/source.php');

function fail(string $message): never {
	fwrite(STDERR, $message ."\n");
	exit(1);
}

// Cuts code into its top-level statements, each with the comments above it. Relies on the
// indentation of the game code: what continues a statement is indented or starts with a closing
// bracket, "else" or "catch", and a function ends at the first unindented "}".
// $counts numbers the statements that start alike, across calls.
function mkStatements(string $code, array &$counts): array {
	$statements = array();
	$current = null;
	$pending = '';
	$inFunction = false;
	foreach (explode("\n", rtrim($code, "\n")) as $line) {
		if ($inFunction) {
			$current['code'] .= $line ."\n";
			if (str_starts_with($line, '}'))
				$inFunction = false;
			continue;
		}
		if (trim($line) === '' || str_starts_with($line, '//')) {
			$pending .= $line ."\n";
			continue;
		}
		if ($current && preg_match('#^(\s|[}\])]|else\b|catch\b)#', $line)) {
			$current['code'] .= $pending . $line ."\n";
			$pending = '';
			continue;
		}
		if ($current)
			$statements[$current['key']] = $current;
		$isFunction = preg_match('#^function (\w+)#', $line, $matches);
		if (!$isFunction)
			preg_match('#^(var|let|const) [\w$]+|.+#', $line, $matches);
		$name = $matches[0];
		$counts[$name] = ($counts[$name] ?? 0) + 1;
		$code = ltrim($pending, "\n") . $line ."\n";
		$current = array(
			'key' => $name .'#'. $counts[$name],
			'space' => str_repeat("\n", strspn($pending, "\n")),
			'code' => $code
		);
		$pending = '';
		$inFunction = $isFunction && !str_contains($line, '}');
	}
	if ($current) {
		$current['code'] .= rtrim($pending, "\n") . (trim($pending) === '' ? '' : "\n");
		$statements[$current['key']] = $current;
	}
	return $statements;
}

function sortedLines(string $code): array {
	$lines = array_filter(explode("\n", $code), fn($line) => trim($line) !== '');
	sort($lines);
	return $lines;
}

if (empty($argv[1]) || !is_file($argv[1]))
	fail('Usage: php php/tools/split-mk.php path/to/mk.js');
$source = file_get_contents($argv[1]);

$start = strpos($source, "\n". MK_GAME_OPEN);
$end = strrpos($source, "\n". MK_GAME_CLOSE);
if ($start === false || $end === false)
	fail('MarioKart() not found in '. $argv[1]);
$start++;
$end++;
$gameStart = $start + strlen(MK_GAME_OPEN);
$sourceCounts = array();
$statements = mkStatements(substr($source, $gameStart, $end - $gameStart), $sourceCounts);

$layout = array();
$fileOf = array();
$layoutCounts = array();
foreach (mkSourceFiles()['game'] as $file) {
	$layout[$file] = mkStatements(file_get_contents(MK_SOURCE_DIR .'/'. $file), $layoutCounts);
	foreach ($layout[$file] as $key => $statement)
		$fileOf[$key] = $file;
}

$followers = array();
$added = array();
$previous = null;
foreach ($statements as $key => $statement) {
	if (!isset($fileOf[$key])) {
		if ($previous === null)
			fail("$key comes before any code found in scripts/mk/");
		$followers[$previous][] = $key;
		$added[$key] = $fileOf[$previous];
		continue;
	}
	$previous = $key;
}

$parts = array('globals.js' => substr($source, 0, $start));
foreach ($layout as $file => $fileStatements) {
	$content = '';
	foreach ($fileStatements as $key => $statement) {
		if (isset($statements[$key]))
			$content .= $statement['space'] . $statements[$key]['code'];
		foreach ($followers[$key] ?? array() as $follower)
			$content .= $statements[$follower]['space'] . $statements[$follower]['code'];
	}
	$parts[$file] = $content;
}
$parts['youtube-api.js'] = substr($source, $end + strlen(MK_GAME_CLOSE));
if (sortedLines(implode('', $parts)) !== sortedLines(substr($source, 0, $start) . substr($source, $gameStart, $end - $gameStart) . $parts['youtube-api.js']))
	fail('Some code would be lost or duplicated, nothing was written');

foreach ($parts as $name => $content)
	file_put_contents(MK_SOURCE_DIR .'/'. $name, $content);
echo count($parts) ." files written to scripts/mk/\n";
foreach ($added as $key => $file)
	echo "New: $key in $file\n";
foreach (array_diff_key($fileOf, $statements) as $key => $file)
	echo "Not in $argv[1], removed from $file: $key\n";
