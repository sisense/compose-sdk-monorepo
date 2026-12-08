// Run: node --test scripts/knowledge-anchors.test.mjs
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const SCRIPT = join(dirname(fileURLToPath(import.meta.url)), 'knowledge-anchors.mjs');
const repos = [];
after(() => repos.forEach((r) => rmSync(r, { recursive: true, force: true })));

/** A throwaway git repository holding `files` ({ path: content }), committed. */
function repo(files) {
  const root = mkdtempSync(join(tmpdir(), 'knowledge-anchors-'));
  repos.push(root);
  for (const [p, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, p)), { recursive: true });
    writeFileSync(join(root, p), content);
  }
  const git = (...args) => execFileSync('git', args, { cwd: root, stdio: 'ignore' });
  git('init', '-q');
  git('add', '-A');
  git('-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-qm', 'init');
  return root;
}

function run(root, mode, ...args) {
  const r = spawnSync('node', [SCRIPT, mode, join(root, 'knowledge'), ...args], {
    cwd: root,
    encoding: 'utf8',
  });
  return { code: r.status, out: r.stdout.trim() };
}

const SRC = {
  'src/widgets/a.ts': [
    '// a',
    'export const foo = 1;',
    'export function bar() {',
    '  return foo;',
    '}',
    '',
  ].join('\n'),
  'src/other/a.ts': 'export const baz = 2;\n',
};
const doc = (body) =>
  `---\ntype: Module\ntitle: T\ndescription: D.\nresource: src/widgets\n---\n\n${body}\n`;

test('a symbol anchor the cited file contains passes, a bare continuation reads the last path', () => {
  const root = repo({
    ...SRC,
    'knowledge/index.md': '',
    'knowledge/x.md': doc(
      "`foo` (`src/widgets/a.ts#foo`) and `bar` (`#bar`); colours `#c0c0c0` and `'#fff'`.",
    ),
  });
  assert.deepEqual(run(root, 'gate'), { code: 0, out: '' });
});

test('an identifier the file lacks, a missing file and a line anchor are findings', () => {
  const root = repo({
    ...SRC,
    'knowledge/x.md': doc(
      [
        '`src/widgets/a.ts#gone`',
        '`src/widgets/missing.ts#foo`',
        '`src/widgets/a.ts:2` and `:3`',
        'then `src/widgets/a.ts#foo`, `#baz`',
      ].join('\n'),
    ),
  });
  const { code, out } = run(root, 'gate');
  assert.equal(code, 1);
  const lines = out.split('\n');
  assert.match(lines[0], /no such identifier.*x\.md:8 cites src\/widgets\/a\.ts#gone/);
  assert.match(lines[1], /no such file.*x\.md:9 cites src\/widgets\/missing\.ts#foo/);
  assert.match(lines[2], /LINE ANCHOR.*x\.md:10 cites src\/widgets\/a\.ts:2/);
  assert.match(lines[3], /LINE ANCHOR.*x\.md:10 cites :3/);
  assert.match(lines[4], /no such identifier.*x\.md:11 cites #baz/);
  assert.equal(lines.length, 5);
});

test('a bare file name resolves through the doc resource; log.md is never checked', () => {
  const root = repo({
    ...SRC,
    'knowledge/x.md': doc('`a.ts#bar`'),
    'knowledge/log.md': '- **Update**: `src/widgets/a.ts:99` was here.\n',
  });
  assert.deepEqual(run(root, 'gate'), { code: 0, out: '' });
});

test('migrate rewrites line anchors as the identifier declared on the cited line', () => {
  const root = repo({
    ...SRC,
    'knowledge/x.md': doc('`src/widgets/a.ts:2`; `bar` `:3`; inside it (`:4`).'),
  });
  run(root, 'migrate');
  const text = readFileSync(join(root, 'knowledge/x.md'), 'utf8');
  assert.match(text, /`src\/widgets\/a\.ts#foo`; `#bar`; inside it \(`#bar`\)\./);
  assert.deepEqual(run(root, 'gate'), { code: 0, out: '' });
});

test('review prints the declaration of each anchor citing a changed file', () => {
  const root = repo({ ...SRC, 'knowledge/x.md': doc('`src/widgets/a.ts#bar`') });
  const changed = join(root, 'changed.txt');
  writeFileSync(changed, 'src/widgets/a.ts\n');
  const { code, out } = run(root, 'review', changed);
  assert.equal(code, 0);
  assert.match(out, /x\.md:8 +a\.ts#bar +\| export function bar\(\) \{/);
});

test('a path written from the repository root names that file over same-named ones in packages', () => {
  const root = repo({
    'eslint.config.mjs': 'export const BARREL_IMPORT_PATHS = [];\n',
    'packages/vue/eslint.config.mjs': 'export default [];\n',
    'knowledge/x.md': doc('`eslint.config.mjs#BARREL_IMPORT_PATHS`').replace(
      'resource: src/widgets',
      'resource: packages',
    ),
  });
  assert.deepEqual(run(root, 'gate'), { code: 0, out: '' });
});

test('a path whose directory exists is not looked for under the resource by its file name', () => {
  const root = repo({
    'src/widgets/a.ts': 'export const foo = 1;\n',
    'src/other/keep.ts': 'export const keep = 1;\n',
    'knowledge/x.md': doc('`src/other/a.ts#foo`'),
  });
  const { code, out } = run(root, 'gate');
  assert.equal(code, 1);
  assert.match(out, /no such file.*cites src\/other\/a\.ts#foo/);
});

test('without git the gate still resolves anchors from the files on disk', () => {
  const root = repo({ ...SRC, 'knowledge/x.md': doc('`src/widgets/a.ts#gone`') });
  rmSync(join(root, '.git'), { recursive: true, force: true });
  const { code, out } = run(root, 'gate');
  assert.equal(code, 1);
  assert.match(out, /no such identifier.*cites src\/widgets\/a\.ts#gone/);
});

test('review lists an anchor whose path matches several files through the one that holds it', () => {
  const root = repo({
    'src/x/a.ts': 'export const foo = 1;\n',
    'src/y/a.ts': 'export const bar = 1;\n',
    'knowledge/x.md': doc('`a.ts#foo`').replace('resource: src/widgets', 'resource: src'),
  });
  const changed = join(root, 'changed.txt');
  writeFileSync(changed, 'src/x/a.ts\n');
  const { out } = run(root, 'review', changed);
  assert.match(out, /x\.md:8 +a\.ts#foo +\| export const foo = 1;/);
});

test('migrate writes prose continuations as code spans and colour-like names with their path', () => {
  const root = repo({
    ...SRC,
    'src/widgets/a.ts':
      SRC['src/widgets/a.ts'] + 'export function fade() {}\nexport function bad1() {}\n',
    'knowledge/x.md': doc('`src/widgets/a.ts:2`, :3, :6; `src/widgets/a.ts:2`, :7.'),
  });
  run(root, 'migrate');
  const text = readFileSync(join(root, 'knowledge/x.md'), 'utf8');
  assert.match(
    text,
    /`src\/widgets\/a\.ts#foo`, `#bar`, `#fade`; `src\/widgets\/a\.ts#foo`, a\.ts#bad1\./,
  );
  assert.deepEqual(run(root, 'gate'), { code: 0, out: '' });
});

test('migrate leaves symbol text it did not write alone', () => {
  const root = repo({
    ...SRC,
    'knowledge/x.md': doc('`foo`: `#foo` stays.\n\n`src/widgets/a.ts:2`'),
  });
  run(root, 'migrate');
  const text = readFileSync(join(root, 'knowledge/x.md'), 'utf8');
  assert.match(text, /`foo`: `#foo` stays\./);
  assert.match(text, /`src\/widgets\/a\.ts#foo`/);
});

test('migrate leaves symbol text on the same line as an anchor it converted alone', () => {
  const root = repo({
    ...SRC,
    'knowledge/x.md': doc('`src/widgets/a.ts:2`; `foo`: `#foo` stays; `bar` — `:3`.'),
  });
  run(root, 'migrate');
  const text = readFileSync(join(root, 'knowledge/x.md'), 'utf8');
  assert.match(text, /`src\/widgets\/a\.ts#foo`; `foo`: `#foo` stays; `#bar`\./);
});

test('a hex-letter continuation is an anchor; a continuation after a missing file is a finding', () => {
  const root = repo({
    ...SRC,
    'knowledge/x.md': doc(
      ['`src/widgets/a.ts#foo` then `#fade`', '`src/widgets/gone.ts` then `#foo`'].join('\n'),
    ),
  });
  const { code, out } = run(root, 'gate');
  assert.equal(code, 1);
  const lines = out.split('\n');
  assert.match(lines[0], /no such identifier.*x\.md:8 cites #fade/);
  assert.match(lines[1], /no such file.*x\.md:9 cites #foo after src\/widgets\/gone\.ts/);
  assert.equal(lines.length, 2);
});

test('the file an identifier picked among same-named files is the one later continuations read', () => {
  const root = repo({
    'src/x/a.ts': 'export const foo = 1;\n',
    'src/y/a.ts': 'export const bar = 1;\n',
    'knowledge/x.md': doc('`a.ts#foo` then `#bar`').replace(
      'resource: src/widgets',
      'resource: src',
    ),
  });
  const { code, out } = run(root, 'gate');
  assert.equal(code, 1);
  assert.match(out, /no such identifier.*cites #bar but src\/x\/a\.ts does not contain it/);
});

test('a bare file name followed by continuations keeps the file the first continuation picked', () => {
  const root = repo({
    'src/x/a.ts': 'export const foo = 1;\n',
    'src/y/a.ts': 'export const bar = 1;\n',
    'knowledge/x.md': doc('`a.ts`, `#foo`, then `#bar`').replace(
      'resource: src/widgets',
      'resource: src',
    ),
  });
  const { code, out } = run(root, 'gate');
  assert.equal(code, 1);
  assert.match(out, /no such identifier.*cites #bar but src\/x\/a\.ts does not contain it/);
});

test('review lists a bare continuation that several same-named changed files hold', () => {
  const root = repo({
    'src/x/a.ts': 'export const foo = 1;\n',
    'src/y/a.ts': 'export const foo = 2;\n',
    'knowledge/x.md': doc('`a.ts` then `#foo`').replace('resource: src/widgets', 'resource: src'),
  });
  const changed = join(root, 'changed.txt');
  writeFileSync(changed, 'src/x/a.ts\n');
  const { out } = run(root, 'review', changed);
  assert.match(out, /x\.md:8 +#foo +\(2 files match: src\/x\/a\.ts, src\/y\/a\.ts\)/);
});

test('without git a nested bundle resolves anchors from the repository root', () => {
  const root = repo({
    'package.json': '{}\n',
    ...SRC,
    'docs/knowledge/x.md': doc('`src/widgets/a.ts#gone`'),
  });
  rmSync(join(root, '.git'), { recursive: true, force: true });
  const r = spawnSync('node', [SCRIPT, 'gate', join(root, 'docs/knowledge')], {
    cwd: root,
    encoding: 'utf8',
  });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /no such identifier.*cites src\/widgets\/a\.ts#gone/);
});

test('without git a bundle inside a workspace package resolves anchors across its sibling packages', () => {
  const root = repo({
    'package.json': '{"workspaces":["packages/*"]}\n',
    'packages/ui/package.json': '{}\n',
    'packages/data/src/a.ts': 'export const foo = 1;\n',
    'packages/ui/knowledge/index.md': '',
    'packages/ui/knowledge/x.md': doc('`packages/data/src/a.ts#gone`'),
  });
  rmSync(join(root, '.git'), { recursive: true, force: true });
  const r = spawnSync(join(SCRIPT, '..', 'check-knowledge.sh'), ['packages/ui/knowledge'], {
    cwd: root,
    encoding: 'utf8',
  });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /no such identifier.*cites packages\/data\/src\/a\.ts#gone/);
});
