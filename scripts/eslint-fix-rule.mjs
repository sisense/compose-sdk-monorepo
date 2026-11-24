#!/usr/bin/env node
// Applies (or, with --list, only lists) the violations of ONE ESLint rule in one workspace,
// including the ones frozen in its eslint-suppressions.json (the ESLint API does not apply
// suppressions). Run `yarn lint:prune` in the workspace afterwards to drop the cleared entries.
//
//   yarn lint:fix-rule --cwd packages/sdk-data jsdoc/require-description-complete-sentence src
//   yarn lint:fix-rule --cwd packages/sdk-data --list jsdoc/require-returns src
//
// Unused eslint-disable directives are neither reported nor removed: during --fix the API strips
// them by default, which would mix directive cleanup into every single-rule debt MR.
import { createRequire } from 'node:module';
import { relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
// Resolve the root ESLint 9: several workspaces pin eslint@^8 in their own node_modules.
const { ESLint } = createRequire(resolve(root, 'package.json'))('eslint');

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { cwd: { type: 'string' }, list: { type: 'boolean', default: false } },
});
const [ruleId, ...patterns] = positionals;
if (!values.cwd || !ruleId || patterns.length === 0) {
  console.error('Usage: yarn lint:fix-rule --cwd <workspace> [--list] <ruleId> <path...>');
  process.exit(64);
}

const eslint = new ESLint({
  cwd: resolve(root, values.cwd),
  fix: !values.list,
  ruleFilter: ({ ruleId: id }) => id === ruleId,
  overrideConfig: { linterOptions: { reportUnusedDisableDirectives: 'off' } },
});
const results = await eslint.lintFiles(patterns);
if (!values.list) await ESLint.outputFixes(results);

// A file that fails to parse is never checked; its fatal message carries no ruleId.
const fatal = results.flatMap((result) =>
  result.messages
    .filter((message) => message.fatal)
    .map(
      (message) =>
        `${relative(root, result.filePath)}:${message.line}:${message.column} ${message.message}`,
    ),
);
fatal.forEach((line) => console.error(line));

// ruleFilter only narrows the configured rules, so a mistyped or inactive rule would otherwise
// report "0 violation(s)" as if the workspace were clean.
const isActive = (entry) =>
  ![undefined, 0, 'off'].includes(Array.isArray(entry) ? entry[0] : entry);
const configs = await Promise.all(
  results.map((result) => eslint.calculateConfigForFile(result.filePath)),
);
if (!configs.some((config) => isActive(config?.rules?.[ruleId]))) {
  console.error(`${ruleId}: not enabled for any linted file (unknown rule or turned off)`);
  process.exit(2);
}

const remaining = results.flatMap((result) =>
  result.messages
    .filter((message) => message.ruleId === ruleId)
    .map(
      (message) =>
        `${relative(root, result.filePath)}:${message.line}:${message.column} ${message.message}`,
    ),
);
remaining.forEach((line) => console.log(line));
const fixed = results.filter((result) => result.output !== undefined).length;
console.error(
  values.list
    ? `${ruleId}: ${remaining.length} violation(s)`
    : `${ruleId}: ${fixed} file(s) fixed, ${remaining.length} violation(s) left for manual work`,
);
if (fatal.length > 0) {
  console.error(`${fatal.length} file(s) could not be parsed and were not checked`);
  process.exit(1);
}
