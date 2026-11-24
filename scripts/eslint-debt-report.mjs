#!/usr/bin/env node
// Reports the ESLint debt frozen in every tracked eslint-suppressions.json.
//
//   yarn lint:debt                                  totals by baseline and by rule
//   yarn lint:debt --workspace packages/sdk-ui      totals by directory in one workspace (--depth N)
//   yarn lint:debt --compare <git-ref>              delta vs <ref>; exit 1 if any total grew
//
// --compare guards the ratchet's blind spot: ESLint only stops a file from exceeding its recorded
// count, so regenerating a baseline with --suppress-all / --suppress-rule would re-freeze new debt
// unnoticed. Totals per (baseline, rule) are compared, so moving a file that carries debt passes.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';

import { byDirectory, findRegressions, flatten, totalsBy } from './eslint-debt.mjs';

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 1 << 26 });
const isBaseline = (path) => path.endsWith('eslint-suppressions.json');

const readTree = (ref) => {
  const paths = (ref ? git('ls-tree', '-r', '--name-only', ref) : git('ls-files'))
    .split('\n')
    .filter(isBaseline);
  return new Map(
    paths.map((path) => [
      path,
      JSON.parse(ref ? git('show', `${ref}:${path}`) : readFileSync(path, 'utf8')),
    ]),
  );
};

const print = (title, totals) => {
  console.log(`\n${title}`);
  [...totals]
    .sort((a, b) => b[1] - a[1])
    .forEach(([key, count]) => console.log(`${String(count).padStart(7)}  ${key}`));
};

const { values } = parseArgs({
  options: {
    compare: { type: 'string' },
    workspace: { type: 'string' },
    depth: { type: 'string', default: '3' },
  },
});

const head = readTree();
const rows = flatten(head);
console.log(`Total suppressed violations: ${rows.reduce((sum, row) => sum + row.count, 0)}`);

if (values.workspace) {
  const workspace = values.workspace.replace(/\/+$/, '');
  print(
    `By directory in ${workspace}`,
    byDirectory(rows, `${workspace}/eslint-suppressions.json`, Number(values.depth)),
  );
} else {
  print(
    'By baseline',
    totalsBy(rows, (row) => row.baseline),
  );
  print(
    'By rule',
    totalsBy(rows, (row) => row.rule),
  );
}

if (values.compare) {
  const base = readTree(values.compare);
  const keyOf = (row) => `${row.baseline}  ${row.rule}`;
  const before = totalsBy(flatten(base), keyOf);
  const after = totalsBy(rows, keyOf);
  console.log(`\nDelta vs ${values.compare}`);
  new Set([...before.keys(), ...after.keys()]).forEach((key) => {
    const [was, now] = [before.get(key) ?? 0, after.get(key) ?? 0];
    if (was !== now) console.log(`  ${key}  ${was} → ${now}`);
  });
  const regressions = findRegressions(base, head);
  if (regressions.length > 0) {
    console.error('\nLint debt grew. Fix the code instead of re-freezing it:');
    regressions.forEach(({ baseline, rule, before: was, after: now }) =>
      console.error(`  ${baseline}  ${rule}  ${was} → ${now}`),
    );
    process.exit(1);
  }
}
