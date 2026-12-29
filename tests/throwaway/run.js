// Runs Playwright on a site and a database of its own, removed afterwards: this is `npm test`.
// Usage: node tests/throwaway/run.js [--keep | --down] [playwright test arguments]
//   --keep  leave the site and database up at the end; the next --keep run starts from new ones
//   --down  only remove what --keep left up for this checkout
// The containers stop by themselves after MKPC_E2E_TIME_LIMIT (2h by default), whatever happens to this process.

const { spawn, spawnSync } = require('child_process');
const { createHash, randomBytes } = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');

const ROOT = fs.realpathSync(path.join(__dirname, '..', '..'));
const COMPOSE_FILE = path.join(__dirname, 'compose.yml');
const LABEL = 'net.mkpc.e2e.';
const START_TIMEOUT = 120000;

const args = process.argv.slice(2);
const keep = takeFlag('--keep');
const downOnly = takeFlag('--down');

const run = 'mkpc-e2e-' + randomBytes(4).toString('hex');

let interrupted = 0;
let starting = null;
let playwright = null;

function takeFlag(flag) {
	const i = args.indexOf(flag);
	if (i === -1) return false;
	args.splice(i, 1);
	return true;
}

function sha(content) {
	return createHash('sha1').update(content).digest('hex').slice(0, 8);
}

// Tagged by content, so that checkouts with different Dockerfiles don't share an image
function imageName() {
	const context = path.join(ROOT, 'docker', 'php');
	const files = ['Dockerfile', 'apache/default.conf', 'conf.d/xdebug.ini'];
	return 'mkpc-e2e-web:' + sha(files.map((f) => fs.readFileSync(path.join(context, f), 'utf8')).join('\0'));
}

// Detached, like compose() below: a Ctrl-C would make the command fail
function docker(dockerArgs) {
	const res = spawnSync('docker', dockerArgs, { encoding: 'utf8', detached: true });
	if (res.error) throw new Error('docker is needed to run the tests: ' + res.error.message);
	if (res.status !== 0) throw new Error('docker ' + dockerArgs.join(' ') + ' failed: ' + res.stderr.trim());
	return res.stdout.trim();
}

// In a process group of its own: the Ctrl-C of a terminal must not reach it, see the signals below
function compose(name, composeArgs) {
	return spawn('docker', ['compose', '-p', name, '-f', COMPOSE_FILE, ...composeArgs], {
		detached: true,
		stdio: ['ignore', 'ignore', 'inherit'],
		env: {
			...process.env,
			MKPC_E2E_RUN: name,
			MKPC_E2E_IMAGE: imageName(),
			MKPC_E2E_PID: String(process.pid),
			MKPC_E2E_STARTED: String(startTime(process.pid)),
			MKPC_E2E_WORKTREE: ROOT,
			MKPC_E2E_KEEP: keep ? '1' : '',
		},
	});
}

function finished(child) {
	return new Promise((resolve, reject) => {
		child.on('error', reject);
		child.on('exit', (code, signal) => resolve(signal ? 1 : code));
	});
}

// Several times if needed: docker may still be creating a container when an interrupted start is killed
async function remove(name) {
	for (let i = 0; i < 3; i++) {
		await finished(compose(name, ['--progress', 'quiet', 'down', '--remove-orphans', '--volumes', '--timeout', '0']));
		if (!listRuns().some((r) => r.name === name)) return;
		await new Promise((resolve) => setTimeout(resolve, 1000));
	}
	console.error('Could not remove ' + name + ', the next run will try again.');
}

// Every run with something left in docker, from any checkout
function listRuns() {
	const columns = ['com.docker.compose.project', ...['pid', 'started', 'worktree', 'keep'].map((l) => LABEL + l)];
	const format = columns.map((c) => '{{.Label "' + c + '"}}').join('\t');
	const list = (...command) => docker([...command, '--filter', 'label=' + LABEL + 'pid', '--format', format]).split('\n').filter(Boolean);
	const running = new Set(list('ps').map((line) => line.split('\t')[0]));
	const runs = new Map();
	for (const line of [...list('network', 'ls'), ...list('ps', '-a')]) {
		const [name, pid, started, worktree, kept] = line.split('\t');
		runs.set(name, { name, worktree, keep: kept === '1', running: running.has(name), alive: isAlive(Number(pid), Number(started)) });
	}
	return [...runs.values()];
}

// In milliseconds, NaN if it is unknown
function startTime(pid) {
	const res = spawnSync('ps', ['-o', 'lstart=', '-p', String(pid)], { encoding: 'utf8', env: { ...process.env, LC_ALL: 'C', TZ: 'UTC' } });
	return Date.parse((res.stdout || '').trim() + ' UTC');
}

// The start time tells a runner from an unrelated process that got the same id since.
// Linux derives it from the clock, so it can move a little when the clock is adjusted.
function isAlive(pid, started) {
	try {
		process.kill(pid, 0);
	}
	catch (e) {
		if (e.code === 'ESRCH') return false;
	}
	return !(Math.abs(startTime(pid) - started) > 60000);
}

function isKeptHere(other) {
	return other.keep && other.worktree === ROOT;
}

// What a run killed before its end could not remove, and the network of a --keep that reached its
// time limit. A --keep run also takes the place of the one before it in this checkout.
async function removeAbandoned() {
	for (const other of listRuns()) {
		if (other.alive || (other.keep && other.running && !(keep && isKeptHere(other)))) continue;
		console.log('Removing ' + other.name + ', left by an earlier run');
		await remove(other.name);
	}
}

function containerId(service) {
	return docker(['ps', '-q', '--filter', 'label=com.docker.compose.project=' + run, '--filter', 'label=com.docker.compose.service=' + service]);
}

// `docker compose run`, because `up` cannot create containers that docker removes when they stop by themselves
async function startService(service) {
	starting = compose(run, ['run', '--detach', '--rm', '--no-deps', '--service-ports', '--use-aliases', service]);
	const code = await finished(starting);
	starting = null;
	return code === 0;
}

async function waitUntilHealthy(service) {
	const id = containerId(service);
	let output = '';
	// Followed from the start: a container that stops is removed with its logs
	const logs = id && spawn('docker', ['logs', '--follow', id], { stdio: ['ignore', 'pipe', 'pipe'] });
	if (logs) for (const stream of [logs.stdout, logs.stderr]) stream.on('data', (data) => { output += data; });
	try {
		const deadline = Date.now() + START_TIMEOUT;
		while (!interrupted && containerId(service) && Date.now() < deadline) {
			if (docker(['ps', '-q', '--filter', 'id=' + id, '--filter', 'health=healthy'])) return true;
			await new Promise((resolve) => setTimeout(resolve, 500));
		}
		if (!interrupted) console.error('The ' + service + ' container did not start:\n' + (output || 'It stopped before its output could be read. Is MKPC_E2E_TIME_LIMIT valid?').split('\n').slice(-40).join('\n'));
		return false;
	}
	finally {
		if (logs) logs.kill();
	}
}

async function start() {
	for (const service of ['db', 'web'])
		if (interrupted || !await startService(service)) return false;
	return await waitUntilHealthy('db') && await waitUntilHealthy('web');
}

function publishedPort(service, port) {
	return docker(['port', containerId(service), String(port)]).split('\n')[0].split(':').pop();
}

// Playwright empties its output folder a while after it starts, with all that another run of this
// checkout could have written there
function outputOptions() {
	const others = listRuns().some((r) => r.name !== run && r.alive && r.worktree === ROOT);
	if (!others) return { args: [], env: {} };
	const folder = path.join(os.tmpdir(), run);
	console.log('Another run is using the output folders of this checkout, the results go to ' + folder);
	return { args: ['--output', path.join(folder, 'results')], env: { PLAYWRIGHT_HTML_OUTPUT_DIR: path.join(folder, 'report') } };
}

async function runTests() {
	const baseURL = 'http://127.0.0.1:' + publishedPort('web', 80);
	const dbPort = publishedPort('db', 3306);
	console.log('Site: ' + baseURL + ' - database: 127.0.0.1:' + dbPort);
	const output = outputOptions();
	playwright = spawn(process.execPath, [require.resolve('@playwright/test/cli'), 'test', ...output.args, ...args], {
		cwd: ROOT,
		stdio: 'inherit',
		env: {
			// serving the report after a failure would keep the site up until Ctrl-C
			PLAYWRIGHT_HTML_OPEN: 'never',
			...process.env,
			...output.env,
			BASE_URL: baseURL,
			MKPC_E2E_RUN: run,
			MKPC_DB_HOST: '127.0.0.1',
			MKPC_DB_PORT: dbPort,
			MKPC_DB_USER: 'mkpc_user',
			MKPC_DB_PASSWORD: 'mkpc_pwd',
			MKPC_DB_NAME: 'mkpc',
		},
	});
	return finished(playwright);
}

async function main() {
	if (downOnly) {
		for (const other of listRuns().filter(isKeptHere)) await remove(other.name);
		return 0;
	}
	await removeAbandoned();
	let ready = false;
	try {
		if (!await start()) return interrupted || 1;
		ready = true;
		const code = await runTests();
		return interrupted || code;
	}
	finally {
		if (keep && ready)
			console.log('The site and the database are still up. To remove them: npm test -- --down');
		else
			await remove(run);
	}
}

for (const [signal, code] of [['SIGINT', 130], ['SIGTERM', 143], ['SIGHUP', 129]]) {
	process.on(signal, () => {
		interrupted = code;
		// docker compose can wait forever when it is interrupted at the wrong moment
		if (starting) process.kill(-starting.pid, 'SIGKILL');
		starting = null;
		// Ctrl-C in a terminal already reaches Playwright, and a second one would cut its own cleanup short
		if (playwright && !(signal === 'SIGINT' && process.stdin.isTTY)) playwright.kill(signal);
	});
}

main().then((code) => process.exit(code), (e) => {
	console.error(e.message);
	process.exit(1);
});
