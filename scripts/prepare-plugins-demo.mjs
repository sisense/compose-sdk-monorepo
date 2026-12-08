#!/usr/bin/env node
// Builds the plugin the examples/plugins-demo apps load, the way a client gets one: the CSDK
// packages are packed (yarn replaces `workspace:` ranges, as on publish), the packed CLI
// scaffolds the plugin outside the checkout, and npm installs it from the tarballs and the
// public registry. The plugin is built, tested, linted and type-checked there; its package.json
// entry points and dist/ then replace the stub in examples/plugins-demo/demo-plugin.
import { execFileSync } from 'node:child_process';
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = fileURLToPath(new URL('..', import.meta.url));
const DEMO_PLUGIN_DIR = path.join(REPO_ROOT, 'examples', 'plugins-demo', 'demo-plugin');
/** The CLI and what a plugin project installs; packing adds their workspace dependencies. */
const PACKAGES = [
  '@sisense/sdk-plugins-cli',
  '@sisense/sdk-plugins-dev',
  '@sisense/sdk-ui',
  '@sisense/sdk-ui-preact',
  '@sisense/sdk-data',
];
/** The package.json fields the host apps resolve the plugin through. */
const ENTRY_FIELDS = ['name', 'version', 'type', 'main', 'types', 'exports', 'typesVersions'];

const run = (command, args, cwd) => {
  console.log(`\n> ${command} ${args.join(' ')}`);
  execFileSync(command, args, { cwd, stdio: 'inherit' });
};
const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));
const writeJson = (file, value) => writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);

run('yarn', ['nx', 'run-many', '-t', 'build:prod', '-p', PACKAGES.join(',')], REPO_ROOT);

// Outside the checkout: Node resolves packages from parent directories, so a project inside the
// repo would find the hoisted monorepo node_modules and hide a missing dependency.
const cleanRoom = mkdtempSync(path.join(tmpdir(), 'plugins-demo-'));
const tarballsDir = path.join(cleanRoom, 'tarballs');
const cliDir = path.join(cleanRoom, 'cli');
const pluginDir = path.join(cleanRoom, 'demo-plugin');
console.log(`\nClean room: ${cleanRoom}`);
mkdirSync(tarballsDir);

const packArgs = [
  'workspaces',
  'foreach',
  '--recursive',
  '--from',
  `{${PACKAGES.join(',')}}`,
  '--no-private',
  'pack',
  '--out',
  path.join(tarballsDir, '%s-%v.tgz'),
];
try {
  // yarn lists every packed file; keep that out of the log unless packing fails.
  execFileSync('yarn', packArgs, { cwd: REPO_ROOT, stdio: 'pipe' });
} catch (error) {
  throw new Error(`yarn ${packArgs.join(' ')} failed:\n${error.stdout}${error.stderr}`);
}
/** Package name → `file:` spec of its tarball. */
const tarballs = Object.fromEntries(
  readdirSync(tarballsDir).map((file) => {
    const tarball = path.join(tarballsDir, file);
    const manifest = execFileSync('tar', ['-xOzf', tarball, 'package/package.json'], {
      encoding: 'utf8',
    });
    return [JSON.parse(manifest).name, `file:${tarball}`];
  }),
);
console.log(`Packed ${Object.keys(tarballs).join(', ')}`);

// No --dev-mode: the templates come from the CLI tarball, the CSDK versions from its package.json.
mkdirSync(cliDir);
writeJson(path.join(cliDir, 'package.json'), { name: 'cli', private: true });
run('npm', ['install', '--no-audit', '--no-fund', tarballs['@sisense/sdk-plugins-cli']], cliDir);
run(
  'node',
  [
    path.join(cliDir, 'node_modules', '@sisense', 'sdk-plugins-cli', 'dist', 'cli.js'),
    'create-plugin',
    '--name',
    'demo-plugin',
    '--template',
    'line-chart',
    '--path',
    pluginDir,
    '--install',
    'none',
  ],
  cleanRoom,
);

// Every @sisense package, direct or transitive, comes from the tarballs. npm rejects an
// override that differs from a direct dependency's range, so direct ones get the same spec.
const manifestPath = path.join(pluginDir, 'package.json');
const manifest = readJson(manifestPath);
for (const field of ['dependencies', 'devDependencies', 'peerDependencies']) {
  for (const name of Object.keys(manifest[field] ?? {})) {
    if (tarballs[name]) manifest[field][name] = tarballs[name];
  }
}
manifest.overrides = { ...manifest.overrides, ...tarballs };
writeJson(manifestPath, manifest);

// Default log level, so the job log shows the warnings a client would see.
run('npm', ['install', '--no-audit', '--no-fund'], pluginDir);
run('npm', ['run', 'build'], pluginDir);
run('npm', ['test'], pluginDir);
run('npm', ['run', 'lint'], pluginDir);
run('npm', ['exec', '--', 'tsc', '--noEmit'], pluginDir);

// Only the entry fields: the plugin's own dependencies would change the monorepo install.
const entry = Object.fromEntries(
  ENTRY_FIELDS.filter((field) => field in manifest).map((field) => [field, manifest[field]]),
);
writeJson(path.join(DEMO_PLUGIN_DIR, 'package.json'), { ...entry, private: true });
rmSync(path.join(DEMO_PLUGIN_DIR, 'dist'), { recursive: true, force: true });
cpSync(path.join(pluginDir, 'dist'), path.join(DEMO_PLUGIN_DIR, 'dist'), { recursive: true });

rmSync(cleanRoom, { recursive: true, force: true });
console.log(`\nThe plugins-demo apps now load the built plugin from ${DEMO_PLUGIN_DIR}`);
