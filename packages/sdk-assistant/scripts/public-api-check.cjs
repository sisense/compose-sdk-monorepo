#!/usr/bin/env node
// @ts-check

// Checks the release tags of @sisense/sdk-assistant against its package entry, with the rules
// of sdk-ui's public-api-check (see packages/sdk-ui/scripts/public-api-check/README.md).
// It validates the package's own declarations (`Assistant` and
// `useBindDashboardByIdWithAssistant`); the types re-exported from @sisense/sdk-assistant-internal
// belong to another package and are skipped, as every re-export from another package is.

const console = require('console');
const path = require('path');
const process = require('process');
const ts = require('typescript');

const {
  validateEntryTags,
} = require('../../sdk-ui/scripts/public-api-check/validate-entry-tags.cjs');
const {
  validatePublicApiEntry,
} = require('../../sdk-ui/scripts/public-api-check/validate-public-api-entries.cjs');

/**
 * Barrel files: named exports only (no `export *`), so every public name is listed one by one.
 * The required tag applies to re-exports of the package's own modules; the package has none
 * today, and every one of its own declarations is `@beta`.
 * @type {readonly { entry: string; requiredTag: string }[]}
 */
const PUBLIC_API_ENTRIES = [{ entry: 'src/index.ts', requiredTag: '@beta' }];

/**
 * Every `exports` key of package.json with the release tier its declarations carry.
 * @type {Record<string, import('../../sdk-ui/scripts/public-api-check/validate-entry-tags.cjs').PackageEntry>}
 */
const PACKAGE_ENTRIES = {
  '.': { source: 'src/index.ts', tier: 'maturity' },
};

const packageRoot = process.cwd();
const config = ts.getParsedCommandLineOfConfigFile(
  path.join(packageRoot, 'tsconfig.json'),
  {},
  {
    ...ts.sys,
    onUnRecoverableConfigFileDiagnostic(diagnostic) {
      throw new Error(ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n'));
    },
  },
);
if (!config) throw new Error('Cannot parse tsconfig.json');

const program = ts.createProgram({ rootNames: config.fileNames, options: config.options });
const violations = [
  ...PUBLIC_API_ENTRIES.flatMap(({ entry, requiredTag }) =>
    validatePublicApiEntry(program, packageRoot, entry, requiredTag, undefined).map(
      ({ exportName, file, line, reason }) => ({
        message: `${reason} "${exportName}"`,
        file,
        line,
      }),
    ),
  ),
  ...validateEntryTags(program, packageRoot, PACKAGE_ENTRIES),
];

if (violations.length === 0) {
  console.log('Public API check passed.');
} else {
  console.error(`Public API check failed. Total violation(s): ${violations.length}`);
  violations.forEach(({ message, file, line }) => console.error(`- ${message} (${file}:${line})`));
  process.exitCode = 1;
}
