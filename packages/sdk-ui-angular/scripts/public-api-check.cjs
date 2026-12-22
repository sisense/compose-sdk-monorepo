#!/usr/bin/env node
// @ts-check

// Checks the release tags of @sisense/sdk-ui-angular against its package entries, with the rules
// of sdk-ui's public-api-check (see packages/sdk-ui/scripts/public-api-check/README.md).
// Re-exports from other workspaces resolve through their built declarations, so run it after
// `yarn nx:build:prod`, as the CI job does.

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
const {
  listTranslationLocales,
  validateTranslationEntries,
} = require('../../sdk-ui/scripts/public-api-check/validate-translation-entries.cjs');

/**
 * Tier barrel files: named exports only, each tagged with the barrel's tag.
 * @type {readonly { entry: string; requiredTag: string }[]}
 */
const PUBLIC_API_ENTRIES = [
  { entry: 'src/public-api/public.ts', requiredTag: '@public' },
  { entry: 'src/public-api/beta.ts', requiredTag: '@beta' },
  { entry: 'src/public-api/alpha.ts', requiredTag: '@alpha' },
  { entry: 'src/public-api/internal.ts', requiredTag: '@internal' },
  { entry: 'src/ai/public-api/public.ts', requiredTag: '@public' },
];

/**
 * Every `exports` key of package.json with the release tier its declarations carry.
 * @type {Record<string, import('../../sdk-ui/scripts/public-api-check/validate-entry-tags.cjs').PackageEntry>}
 */
const PACKAGE_ENTRIES = {
  // shortcut: the root also serves `@internal` helpers to `./ai`, until an `./internal` entry exists
  '.': {
    source: 'src/public-api.ts',
    tier: 'maturity',
    allowInternal: [
      'createCustomWidgetsContextConnector',
      'createPluginContextConnector',
      'createSisenseContextConnector',
      'createThemeContextConnector',
      'TrackableService',
    ],
  },
  './ai': { source: 'src/ai/public-api.ts', tier: 'maturity' },
  './translations/*': { source: null },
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

validateTranslationEntries(packageRoot, ['@sisense/sdk-ui-angular'], listTranslationLocales())
  .then((translationViolations) => {
    const allViolations = [...violations, ...translationViolations];
    if (allViolations.length === 0) {
      console.log('Public API check passed.');
    } else {
      console.error(`Public API check failed. Total violation(s): ${allViolations.length}`);
      allViolations.forEach(({ message, file, line }) =>
        console.error(`- ${message} (${file}:${line})`),
      );
      process.exitCode = 1;
    }
  })
  .catch((error) => {
    console.error('Public API check failed to check the translations entries:', error);
    process.exitCode = 1;
  });
