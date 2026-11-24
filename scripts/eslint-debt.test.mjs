import assert from 'node:assert/strict';
import { test } from 'node:test';

import { byDirectory, findRegressions, flatten, totalsBy } from './eslint-debt.mjs';

const tree = (entries) => new Map(Object.entries(entries));

test('flatten yields one row per (baseline, file, rule)', () => {
  const rows = flatten(
    tree({
      'a/eslint-suppressions.json': { 'src/x.ts': { r1: { count: 2 }, r2: { count: 1 } } },
    }),
  );
  assert.deepEqual(rows, [
    { baseline: 'a/eslint-suppressions.json', file: 'src/x.ts', rule: 'r1', count: 2 },
    { baseline: 'a/eslint-suppressions.json', file: 'src/x.ts', rule: 'r2', count: 1 },
  ]);
});

test('totalsBy sums counts per key', () => {
  const rows = [
    { baseline: 'a', file: 'x', rule: 'r1', count: 2 },
    { baseline: 'a', file: 'y', rule: 'r1', count: 3 },
  ];
  assert.deepEqual([...totalsBy(rows, (row) => row.rule)], [['r1', 5]]);
});

test('a moved file with the same debt is not a regression', () => {
  const base = tree({ b: { 'src/old.ts': { r1: { count: 2 } } } });
  const head = tree({ b: { 'src/new.ts': { r1: { count: 2 } } } });
  assert.deepEqual(findRegressions(base, head), []);
});

test('less debt is not a regression', () => {
  const base = tree({ b: { 'src/x.ts': { r1: { count: 2 } } } });
  assert.deepEqual(findRegressions(base, tree({})), []);
});

test('more debt for a (baseline, rule) is a regression', () => {
  const base = tree({ b: { 'src/x.ts': { r1: { count: 2 } } } });
  const head = tree({
    b: { 'src/x.ts': { r1: { count: 2 } }, 'src/y.ts': { r1: { count: 1 } } },
  });
  assert.deepEqual(findRegressions(base, head), [
    { baseline: 'b', rule: 'r1', before: 2, after: 3 },
  ]);
});

test('a new baseline file is a regression from zero', () => {
  const head = tree({ 'new/eslint-suppressions.json': { 'x.ts': { r1: { count: 1 } } } });
  assert.deepEqual(findRegressions(tree({}), head), [
    { baseline: 'new/eslint-suppressions.json', rule: 'r1', before: 0, after: 1 },
  ]);
});

test('byDirectory groups one baseline by the first N path segments', () => {
  const rows = [
    { baseline: 'b', file: 'src/domains/widgets/a.ts', rule: 'r', count: 2 },
    { baseline: 'b', file: 'src/domains/widgets/b/c.ts', rule: 'r', count: 1 },
    { baseline: 'b', file: 'src/types.ts', rule: 'r', count: 4 },
    { baseline: 'other', file: 'src/types.ts', rule: 'r', count: 9 },
  ];
  assert.deepEqual(
    [...byDirectory(rows, 'b', 3)],
    [
      ['src/domains/widgets', 3],
      ['src/types.ts', 4],
    ],
  );
});
