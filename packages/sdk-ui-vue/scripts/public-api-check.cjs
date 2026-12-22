#!/usr/bin/env node
// @ts-check

// Checks the release tags of @sisense/sdk-ui-vue against its package entries, with the rules
// of sdk-ui's public-api-check (see packages/sdk-ui/scripts/public-api-check/README.md).
// Re-exports from other workspaces resolve through their built declarations, so run it after
// `yarn nx:build:prod`, as the CI job does.

const path = require('path');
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
  { entry: 'src/ai/public-api/beta.ts', requiredTag: '@beta' },
];

/**
 * Every `exports` key of package.json with the release tier its declarations carry.
 * @type {Record<string, import('../../sdk-ui/scripts/public-api-check/validate-entry-tags.cjs').PackageEntry>}
 */
const PACKAGE_ENTRIES = {
  // shortcut: the root still exports two `@internal` APIs (`CustomWidgetsProvider`, `ToRefsExceptFns`) until their tier is decided
  '.': { source: 'src/lib.ts', tier: 'maturity', allowInternal: true },
  './ai': { source: 'src/ai/index.ts', tier: 'maturity' },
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
// shortcut: the TS program cannot read `.vue` components, so their exports are not checked; a
// vue-tsc based program would cover them
const vueExports = new Set(
  program.getSourceFiles().flatMap((sourceFile) => {
    if (!sourceFile.fileName.startsWith(path.join(packageRoot, 'src'))) return [];
    return sourceFile.statements
      .filter(ts.isExportDeclaration)
      .filter(
        ({ moduleSpecifier }) =>
          moduleSpecifier &&
          ts.isStringLiteral(moduleSpecifier) &&
          moduleSpecifier.text.endsWith('.vue'),
      )
      .flatMap(({ exportClause }) =>
        exportClause && ts.isNamedExports(exportClause)
          ? exportClause.elements.map(({ name }) => name.text)
          : [],
      );
  }),
);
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
  ...validateEntryTags(program, packageRoot, PACKAGE_ENTRIES).filter(
    ({ code, name }) => !(code === 'unresolved-export' && name && vueExports.has(name)),
  ),
];

validateTranslationEntries(
  packageRoot,
  ['@sisense/sdk-ui-vue', '@sisense/sdk-ui-preact'],
  listTranslationLocales(),
)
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
