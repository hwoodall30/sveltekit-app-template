import { createHash } from 'node:crypto';
import { cpSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { basename, dirname, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkDatabaseRuntime, checkRuntime, run } from './runtime.mjs';
import { refresh } from './refresh.mjs';

const source = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const excluded = new Set([
	'.git',
	'node_modules',
	'.svelte-kit',
	'build',
	'.output',
	'.vercel',
	'.netlify',
	'.wrangler',
	'.scratch',
	'test-results',
	'playwright-report',
	'.DS_Store',
	// Generated projects are apps, not starters.
	'create-project.mjs'
]);

// The starter's own identity, replaced in each generated project.
const starter = {
	name: 'sveltekit-app-starter',
	title: 'SvelteKit App Starter',
	database: 'sveltekit_app_starter',
	port: '25432'
};

/** Which parts of the identity each file contains. Keep in step with those files. */
const identityFiles = {
	'.env.example': ['port', 'database'],
	'README.md': ['title', 'database'],
	'bun.lock': ['name'],
	'compose.yaml': ['name', 'port', 'database'],
	'src/lib/app-name.ts': ['title'],
	'tests/test-env.ts': ['port', 'database']
};

function isPortFree(port) {
	return new Promise((done) => {
		const server = createServer();
		server.once('error', () => done(false));
		server.listen(port, '127.0.0.1', () => server.close(() => done(true)));
	});
}

/** Derived from the name, so projects rarely share a port even while the others are stopped. */
async function pickPort(name) {
	const start = createHash('sha256').update(name).digest().readUInt32BE() % 10_000;
	for (let offset = 0; offset < 100; offset++) {
		const port = String(20_000 + ((start + offset) % 10_000));
		if (port !== starter.port && (await isPortFree(Number(port)))) return port;
	}
	throw new Error('No free database port found between 20000 and 29999.');
}

function applyIdentity(root, identity) {
	for (const [file, keys] of Object.entries(identityFiles)) {
		const path = resolve(root, file);
		let content = readFileSync(path, 'utf8');
		for (const key of keys) {
			if (!content.includes(starter[key]))
				throw new Error(`${file} no longer contains the starter's ${key} (${starter[key]}).`);
			content = content.replaceAll(starter[key], identity[key]);
		}
		writeFileSync(path, content);
	}
}

function removeStarterDocs(root) {
	const path = resolve(root, 'README.md');
	const content = readFileSync(path, 'utf8');
	const section = /<!-- starter-only -->[\s\S]*?<!-- \/starter-only -->\n+/g;
	writeFileSync(path, content.replace(section, ''));
}

try {
	if (process.argv.length !== 3) throw new Error('Usage: bun run create-project ../my-app');
	const destination = resolve(process.argv[2]);
	const name = basename(destination);
	if (!/^[a-z0-9][a-z0-9-]*$/.test(name))
		throw new Error('Use a lowercase directory name containing letters, numbers, and hyphens.');
	// Postgres truncates identifiers at 63 characters, including the _test suffix.
	if (name.length > 50) throw new Error('Use a directory name of at most 50 characters.');
	if (existsSync(destination))
		throw new Error('Destination already exists; choose a new directory.');
	if (destination.startsWith(source + sep))
		throw new Error('Create the project outside the starter directory.');
	checkRuntime();
	checkDatabaseRuntime();
	const port = await pickPort(name);
	cpSync(source, destination, {
		recursive: true,
		filter: (path) =>
			relative(source, path)
				.split(sep)
				.every(
					(part) => !excluded.has(part) && (part === '.env.example' || !part.startsWith('.env'))
				)
	});
	const manifestPath = resolve(destination, 'package.json');
	const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
	manifest.name = name;
	delete manifest.scripts['create-project'];
	writeFileSync(manifestPath, `${JSON.stringify(manifest, null, '\t')}\n`);
	removeStarterDocs(destination);
	applyIdentity(destination, {
		name,
		title: name
			.split('-')
			.filter(Boolean)
			.map((word) => word[0].toUpperCase() + word.slice(1))
			.join(' '),
		database: name.replaceAll('-', '_'),
		port
	});
	console.log(`Created ${destination}. Refreshing dependencies and validating...`);
	refresh(destination);
	run('git', ['init', '-b', 'main'], destination);
	console.log(
		[
			`Ready: ${destination}`,
			`Its database is configured on port ${port}. No remote or commits were created.`,
			'Next, in that directory:',
			'  1. Copy .env.example to .env and fill it in (README.md covers Google sign-in).',
			'  2. bun run db:up',
			'  3. bun run db:migrate',
			'  4. bun run dev'
		].join('\n')
	);
} catch (error) {
	console.error(
		`Setup incomplete: ${error.message}\nAny created files are retained for inspection and fixes.`
	);
	process.exitCode = 1;
}
