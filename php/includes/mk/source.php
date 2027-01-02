<?php
// The game runtime is written as several files in scripts/mk/, joined in the order of
// scripts/mk/files.json. The "game" files are all pieces of the body of a single function,
// MarioKart(): they share its variables, and calling it again starts from a fresh state.
const MK_SOURCE_DIR = __DIR__ .'/../../../scripts/mk';
const MK_GAME_OPEN = "function MarioKart() {\n";
const MK_GAME_CLOSE = "}\n";

function mkSourceFiles(): array {
	$files = json_decode(file_get_contents(MK_SOURCE_DIR .'/files.json'), true);
	if (!is_array($files))
		throw new RuntimeException('scripts/mk/files.json is invalid: '. json_last_error_msg());
	$listed = array_merge(...array_values($files));
	$existing = array_map('basename', glob(MK_SOURCE_DIR .'/*.js'));
	if ($unlisted = array_diff($existing, $listed))
		throw new RuntimeException('Missing from scripts/mk/files.json: '. implode(', ', $unlisted));
	if ($missing = array_diff($listed, $existing))
		throw new RuntimeException('Listed in scripts/mk/files.json but missing from scripts/mk/: '. implode(', ', $missing));
	return $files;
}

// 'code' is the joined source, 'lines' maps each of its lines to array(file, line), or null for
// the lines that wrap the game files
function mkBuild(): array {
	$files = mkSourceFiles();
	$code = '';
	$lines = array();
	$append = function(string $name) use (&$code, &$lines) {
		$content = file_get_contents(MK_SOURCE_DIR .'/'. $name);
		if ($content !== '' && !str_ends_with($content, "\n"))
			$content .= "\n";
		$code .= $content;
		$count = substr_count($content, "\n");
		for ($i=1;$i<=$count;$i++)
			$lines[] = array($name, $i);
	};
	foreach ($files['before'] as $name)
		$append($name);
	$code .= MK_GAME_OPEN;
	$lines[] = null;
	foreach ($files['game'] as $name)
		$append($name);
	$code .= MK_GAME_CLOSE;
	$lines[] = null;
	foreach ($files['after'] as $name)
		$append($name);
	return array('code' => $code, 'lines' => $lines);
}

// Line-level source map (https://tc39.es/ecma426/) of the joined source
function mkSourceMap(array $lines): array {
	$sources = array();
	$mappings = array();
	$lastSource = 0;
	$lastLine = 0;
	foreach ($lines as $line) {
		if (!$line) {
			$mappings[] = '';
			continue;
		}
		$source = $sources[$line[0]] ??= count($sources);
		$mappings[] = 'A'. mkVlq($source-$lastSource) . mkVlq($line[1]-1-$lastLine) .'A';
		$lastSource = $source;
		$lastLine = $line[1]-1;
	}
	return array(
		'version' => 3,
		'sourceRoot' => 'mk/',
		'sources' => array_keys($sources),
		'names' => array(),
		'mappings' => implode(';', $mappings)
	);
}
function mkVlq(int $value): string {
	$digits = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
	$value = $value < 0 ? (-$value << 1) | 1 : $value << 1;
	$res = '';
	do {
		$digit = $value & 31;
		$value >>= 5;
		$res .= $digits[$value ? $digit | 32 : $digit];
	} while ($value);
	return $res;
}
