import type { ESLint as ESLintClass } from 'eslint';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

/**
 * Lints probe sources as if they were translator files, with the repo's ESLint config and only the
 * `no-restricted-imports` rule, to show the guard fires for every spelling of a React, widget
 * definition, manifest or key lookup import — `.js` specifiers included, which is how sdk-ui `src`
 * writes most relative imports.
 */
const REPO_ROOT = resolve(__dirname, '../../../../../../..');
const TRANSLATOR_DIR = 'packages/sdk-ui/src/modules/analytics-composer/nlq-v3-translator/chart';

const BLOCKED_SPECIFIERS = [
  'react',
  'react-dom/client',
  '@/domains/widgets/widget-definitions',
  '@/domains/widgets/widget-definitions/built-in-definitions.js',
  '@/domains/widgets/built-in-widgets/areamap/definition',
  '@/domains/widgets/built-in-widgets/areamap/definition.js',
  '@/domains/widgets/built-in-widgets/areamap/definition.tsx',
  '@/domains/widgets/built-in-widgets/areamap/manifest',
  '@/domains/widgets/built-in-widgets/areamap/manifest.js',
  '../../../../domains/widgets/built-in-widgets/areamap/manifest.js',
  '@/domains/widgets/built-in-widgets',
  '@/domains/widgets/built-in-widgets/index',
  '@/domains/widgets/built-in-widgets/index.js',
  '@/domains/widgets/widget-identity/widget-metadata-lookup',
  '@/domains/widgets/widget-identity/widget-metadata-lookup.js',
] as const;

/** What the translator may still import: the metadata export and the React-free metadata types. */
const ALLOWED_SPECIFIERS = [
  '@/domains/widgets/built-in-widgets/get-widget-metadata.js',
  '@/domains/widgets/widget-metadata/data-options-mapping.js',
  '@/domains/widgets/widget-metadata/types.js',
] as const;

// The repo's flat config needs the root ESLint 9; this package's own devDependency is ESLint 8.
const { ESLint } = createRequire(resolve(REPO_ROOT, 'package.json'))('eslint') as {
  ESLint: typeof ESLintClass;
};

const eslint = new ESLint({
  cwd: REPO_ROOT,
  ruleFilter: ({ ruleId }) => ruleId === 'no-restricted-imports',
  // The rule needs no type information; skipping the type-aware program keeps each lint fast.
  overrideConfig: { languageOptions: { parserOptions: { project: null, projectService: false } } },
});

const restrictedImportMessages = async (source: string) => {
  const [result] = await eslint.lintText(source, {
    filePath: resolve(REPO_ROOT, TRANSLATOR_DIR, 'translate-chart-from-json.ts'),
  });
  return result.messages.filter((message) => message.ruleId === 'no-restricted-imports');
};

describe('chart translator import guard', () => {
  // The first lint loads the repo config and every plugin it uses.
  beforeAll(async () => {
    await restrictedImportMessages('');
  }, 60_000);

  it.each(BLOCKED_SPECIFIERS)('rejects an import of %s', async (specifier) => {
    const messages = await restrictedImportMessages(
      `import { thing } from '${specifier}';\nexport const used = thing;\n`,
    );

    expect(messages).toHaveLength(1);
    expect(messages[0].message).toContain('getWidgetMetadata()');
  });

  it.each(BLOCKED_SPECIFIERS)('rejects a type-only import of %s', async (specifier) => {
    const messages = await restrictedImportMessages(
      `import type { Thing } from '${specifier}';\nexport type Used = Thing;\n`,
    );

    expect(messages).toHaveLength(1);
  });

  it.each(ALLOWED_SPECIFIERS)('allows an import of %s', async (specifier) => {
    const messages = await restrictedImportMessages(
      `import { thing } from '${specifier}';\nexport const used = thing;\n`,
    );

    expect(messages).toEqual([]);
  });
});
