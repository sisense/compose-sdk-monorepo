import type { ESLint as ESLintClass } from 'eslint';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

/**
 * Lints probe sources as if they were the guarded files, with the repo's ESLint config and only the
 * `no-restricted-imports` rule, to show the guard fires when the built-in definitions table is
 * imported again by the registry, its provider or the `widget-definitions` barrel.
 */
const REPO_ROOT = resolve(__dirname, '../../../../../..');
const WIDGET_DEFINITIONS_DIR = 'packages/sdk-ui/src/domains/widgets/widget-definitions';

const GUARDED_FILES = [
  'index.ts',
  'widget-definition-registry.ts',
  'widget-definition-registry-context.tsx',
] as const;

const TABLE_SPECIFIERS = [
  './built-in-definitions',
  './built-in-definitions.js',
  './built-in-definitions.ts',
  '../widget-definitions/built-in-definitions',
  '@/domains/widgets/widget-definitions/built-in-definitions',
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

const restrictedImportMessages = async (source: string, file: string) => {
  const [result] = await eslint.lintText(source, {
    filePath: resolve(REPO_ROOT, WIDGET_DEFINITIONS_DIR, file),
  });
  return result.messages.filter((message) => message.ruleId === 'no-restricted-imports');
};

describe('built-in definitions import guard', () => {
  // The first lint loads the repo config and every plugin it uses.
  beforeAll(async () => {
    await eslint.lintText('', { filePath: resolve(REPO_ROOT, WIDGET_DEFINITIONS_DIR, 'index.ts') });
  }, 60_000);

  describe.each(GUARDED_FILES)('%s', (file) => {
    it.each(TABLE_SPECIFIERS)('rejects an import of %s', async (specifier) => {
      const messages = await restrictedImportMessages(
        `import { BUILT_IN_WIDGET_DEFINITIONS } from '${specifier}';\n` +
          'export const table = BUILT_IN_WIDGET_DEFINITIONS;\n',
        file,
      );

      expect(messages).toHaveLength(1);
      expect(messages[0].message).toContain('internalDefinitions');
    });

    it('rejects a re-export of the table', async () => {
      const messages = await restrictedImportMessages(
        "export { BUILT_IN_WIDGET_DEFINITIONS } from './built-in-definitions';\n",
        file,
      );

      expect(messages).toHaveLength(1);
    });

    it('allows the other widget-definitions modules', async () => {
      const messages = await restrictedImportMessages(
        "export { eraseWidgetDefinition } from './erase-widget-definition';\n",
        file,
      );

      expect(messages).toEqual([]);
    });
  });

  // Every widget family host with a body is guarded the same way, so each case runs for each of
  // them. The props type is the one the host declares for its family's body.
  describe.each([
    [
      'pivot',
      'packages/sdk-ui/src/domains/widgets/components/pivot-table-widget/pivot-table-widget.tsx',
      'PivotTableProps',
    ],
    [
      'chart',
      'packages/sdk-ui/src/domains/widgets/components/chart-widget/chart-widget.tsx',
      'ChartProps',
    ],
  ])('the %s widget family host', (_family, hostFile, bodyPropsType) => {
    const hostMessages = async (source: string) => {
      const [result] = await eslint.lintText(source, {
        filePath: resolve(REPO_ROOT, hostFile),
      });
      return result.messages.filter((message) => message.ruleId === 'no-restricted-imports');
    };

    it('rejects an import of the built-in definitions table', async () => {
      const messages = await hostMessages(
        "import { BUILT_IN_WIDGET_DEFINITIONS } from '@/domains/widgets/widget-definitions/built-in-definitions';\n" +
          'export const table = BUILT_IN_WIDGET_DEFINITIONS;\n',
      );

      expect(messages).toHaveLength(1);
      expect(messages[0].message).toContain('renders the body of the definition');
    });

    it.each([
      '@/domains/widgets/built-in-widgets/pivot/definition',
      '@/domains/widgets/built-in-widgets/line/definition',
      '../../built-in-widgets/table/definition',
    ])("rejects an import of a built-in widget's definition (%s)", async (specifier) => {
      const messages = await hostMessages(
        `import { definition } from '${specifier}';\n` + 'export const body = definition;\n',
      );

      expect(messages).toHaveLength(1);
      expect(messages[0].message).toContain('renders the body of the definition');
    });

    // Both specifier forms, since the rule matches the string as written: the alias the package
    // uses, and the relative path that would otherwise walk around the guard.
    it.each([
      '@/domains/visualizations/components/pivot-table',
      '@/domains/visualizations/components/pivot-table/pivot-table',
      '@/domains/visualizations/components/chart',
      '@/domains/visualizations/components/chart/chart',
      '@/domains/visualizations/components/table/table',
      '@/domains/visualizations/components/line-chart',
      '../../../visualizations/components/table/table',
      '../../../visualizations/components/pivot-table',
      '../../../visualizations/components/line-chart',
      // The package entries re-export every body, so they are a way around the patterns above.
      '@/index',
      '@/public-api/public',
      // The folder's barrel re-exports the body, so the explicit `/index` form reaches it too.
      '@/domains/visualizations/components/pivot-table/index',
      '@/domains/visualizations/components/pivot-table/index.ts',
      '../../../visualizations/components/pivot-table/index',
    ])('rejects a direct import of the visualization body %s', async (specifier) => {
      const messages = await hostMessages(
        `import { Body } from '${specifier}';\n` + 'export const body = Body;\n',
      );

      expect(messages).toHaveLength(1);
      expect(messages[0].message).toContain('never imports a widget body');
    });

    it.each([
      '@/domains/visualizations/components/pivot-table/formatters/types',
      '../../../visualizations/components/pivot-table/formatters/types',
    ])('allows the types that live below a visualization module (%s)', async (specifier) => {
      const messages = await hostMessages(
        `export type { CustomDataCellFormatter } from '${specifier}';\n`,
      );

      expect(messages).toEqual([]);
    });

    it('allows the widget-definitions barrel the host resolves its definition through', async () => {
      const messages = await hostMessages(
        "export { widgetBodyAs } from '@/domains/widgets/widget-definitions';\n",
      );

      expect(messages).toEqual([]);
    });

    it('allows a type-only import of a package entry, which carries no body', async () => {
      const messages = await hostMessages(
        `import type { ${bodyPropsType} } from '@/index';\n` +
          `export type Props = ${bodyPropsType};\n`,
      );

      expect(messages).toEqual([]);
    });
  });

  it('leaves the mount component free to import the table', async () => {
    const [result] = await eslint.lintText(
      "import { BUILT_IN_WIDGET_DEFINITIONS } from '@/domains/widgets/widget-definitions/built-in-definitions';\n" +
        'export const table = BUILT_IN_WIDGET_DEFINITIONS;\n',
      {
        filePath: resolve(REPO_ROOT, 'packages/sdk-ui/src/infra/plugins/plugin-registry-mount.tsx'),
      },
    );

    expect(result.messages).toEqual([]);
  });
});
