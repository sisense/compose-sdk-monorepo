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
  // Both spellings of the rule: a built-in widget's `definition.tsx` is guarded by the
  // typescript-eslint one, so it can tell a type-only import apart; every other guarded file by
  // the core one.
  ruleFilter: ({ ruleId }) => !!ruleId?.endsWith('no-restricted-imports'),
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
      // The shared chart body sits one level below its folder, so it needs its own pattern: a
      // host that imported it would draw a chart without asking the registry for the body.
      '@/domains/visualizations/components/chart/chart-body',
      '../../../visualizations/components/chart/chart-body',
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

  /** The restricted-import messages a source would raise at a path, by either spelling of the rule. */
  const messagesAt = async (file: string, source: string) => {
    const [result] = await eslint.lintText(source, { filePath: resolve(REPO_ROOT, file) });
    return result.messages.filter((message) => message.ruleId?.endsWith('no-restricted-imports'));
  };

  // The public `Chart` reaches every built-in body through the default registry mount, and the
  // shared body is one of those bodies: neither may import the table and close the cycle.
  describe.each([
    ['the public Chart', 'packages/sdk-ui/src/domains/visualizations/components/chart/chart.tsx'],
    [
      'the shared chart body',
      'packages/sdk-ui/src/domains/visualizations/components/chart/chart-body.tsx',
    ],
  ])('%s', (_name, file) => {
    it.each([
      '@/domains/widgets/widget-definitions/built-in-definitions',
      '../../../widgets/widget-definitions/built-in-definitions',
      '@/domains/widgets/widget-definitions/built-in-definitions.js',
    ])('rejects an import of the built-in definitions table (%s)', async (specifier) => {
      const messages = await messagesAt(
        file,
        `import { BUILT_IN_WIDGET_DEFINITIONS } from '${specifier}';\n` +
          'export const table = BUILT_IN_WIDGET_DEFINITIONS;\n',
      );

      expect(messages).toHaveLength(1);
      expect(messages[0].message).toContain('default registry mount');
    });

    it.each([
      '@/domains/widgets/built-in-widgets/line/definition',
      '../../../widgets/built-in-widgets/line/definition',
    ])(
      'rejects an import of a widget definition (%s), which imports the body',
      async (specifier) => {
        const messages = await messagesAt(
          file,
          `import { lineDefinition } from '${specifier}';\n` +
            'export const definition = lineDefinition;\n',
        );

        expect(messages).toHaveLength(1);
        expect(messages[0].message).toContain('never import the built-in definitions table');
      },
    );

    // Both spellings: the alias, and the relative path a file inside `components/chart/` would
    // actually write — which carries no `visualizations/components/` segment to anchor on.
    it.each([
      '@/domains/visualizations/components/line-chart',
      '@/domains/visualizations/components/pie-chart/pie-chart',
      '../line-chart',
      '../line-chart.js',
      '../pie-chart/pie-chart',
      '../pie-chart',
    ])('rejects an import of the typed public chart %s', async (specifier) => {
      const messages = await messagesAt(
        file,
        `import { LineChart } from '${specifier}';\n` + 'export const chart = LineChart;\n',
      );

      expect(messages).toHaveLength(1);
      expect(messages[0].message).toContain('typed public chart');
    });

    // The package entries re-export every typed chart, so they are a way around the patterns above.
    it('rejects a value import of a package entry, which re-exports every typed chart', async () => {
      const messages = await messagesAt(
        file,
        "import { LineChart } from '@/index';\n" + 'export const chart = LineChart;\n',
      );

      expect(messages).toHaveLength(1);
    });

    // The renderers the shared body draws with sit below its own folder and end in `-chart` too;
    // the relative pattern is anchored on `../`, so they stay allowed.
    it.each(['./components/regular-chart', './components/advanced-chart'])(
      "allows the body's own renderer %s",
      async (specifier) => {
        const messages = await messagesAt(file, `export { RegularChart } from '${specifier}';\n`);

        expect(messages).toEqual([]);
      },
    );

    it('allows the default registry mount, which is how Chart reaches the built-in bodies', async () => {
      const messages = await messagesAt(
        file,
        "export { DefaultWidgetRegistryMount } from '@/infra/plugins/default-registry-mount';\n",
      );

      expect(messages).toEqual([]);
    });
  });

  // A definition's body is the shared chart body, by its own deep path. Importing `Chart` instead
  // would close the cycle definition → Chart → default mount → table → definition.
  describe("a built-in widget's definition", () => {
    const definitionFile =
      'packages/sdk-ui/src/domains/widgets/built-in-widgets/line/definition.tsx';

    it.each([
      '@/domains/visualizations/components/chart',
      '@/domains/visualizations/components/chart/chart',
      '@/domains/visualizations/components/chart/index',
      '@/domains/visualizations/components/chart/chart.js',
      '../../../visualizations/components/chart',
      '../../../visualizations/components/chart/chart',
    ])('rejects an import of Chart through %s', async (specifier) => {
      const messages = await messagesAt(
        definitionFile,
        `import { Chart } from '${specifier}';\n` + 'export const body = Chart;\n',
      );

      expect(messages).toHaveLength(1);
      expect(messages[0].message).toContain('never the components/chart barrel or Chart');
    });

    it.each([
      '@/domains/visualizations/components/line-chart',
      '@/domains/visualizations/components/pie-chart/pie-chart',
      '@/domains/visualizations/components/pie-chart',
      '../../../visualizations/components/line-chart',
    ])('rejects an import of the typed public chart %s', async (specifier) => {
      const messages = await messagesAt(
        definitionFile,
        `import { LineChart } from '${specifier}';\n` + 'export const body = LineChart;\n',
      );

      expect(messages).toHaveLength(1);
      expect(messages[0].message).toContain('never imports a typed public chart');
    });

    // The package entries re-export `Chart` and every typed chart, so a definition reaching one
    // through `@/index` would close the same cycle the two patterns above forbid.
    it('rejects a value import of a package entry, which re-exports Chart and every typed chart', async () => {
      const messages = await messagesAt(
        definitionFile,
        "import { LineChart } from '@/index';\n" + 'export const body = LineChart;\n',
      );

      expect(messages).toHaveLength(1);
      expect(messages[0].message).toContain('never imports a typed public chart');
    });

    it('allows a type-only import of a package entry, which carries no component', async () => {
      const messages = await messagesAt(
        definitionFile,
        "import type { LineChartProps } from '@/index';\nexport type Props = LineChartProps;\n",
      );

      expect(messages).toEqual([]);
    });

    it.each([
      '@/domains/visualizations/components/chart/chart-body',
      '../../../visualizations/components/chart/chart-body',
    ])('allows the shared chart body by its own path (%s)', async (specifier) => {
      const messages = await messagesAt(
        definitionFile,
        `import { asChartBody } from '${specifier}';\n` + 'export const body = asChartBody;\n',
      );

      expect(messages).toEqual([]);
    });
  });

  // The chart render path draws with the builder its body was handed. Every spelling that would
  // reach a builder by chart type instead — the table, a definition, or the registry-free lookup
  // that reads the table — is a forbidden import, by alias, by relative path, through the
  // `widget-definitions` barrel, with or without a file suffix and with or without `/index`.
  describe.each([
    [
      'the shared chart body',
      'packages/sdk-ui/src/domains/visualizations/components/chart/chart-body.tsx',
    ],
    [
      'a chart helper',
      'packages/sdk-ui/src/domains/visualizations/components/chart/helpers/translate-data-options.ts',
    ],
    [
      'the chart renderer',
      'packages/sdk-ui/src/domains/visualizations/components/chart/components/regular-chart/regular-chart.tsx',
    ],
    [
      'a chart builder',
      'packages/sdk-ui/src/domains/visualizations/components/chart/restructured-charts/highchart-based-charts/cartesians/line-chart/line-chart-builder.ts',
    ],
    [
      'the design options translator',
      'packages/sdk-ui/src/domains/visualizations/core/chart-options-processor/style-to-design-options-translator/prepare-design-options.ts',
    ],
  ])('%s', (_name, file) => {
    it.each([
      // alias
      '@/domains/visualizations/components/chart/restructured-charts/chart-data-options-map',
      // file suffix, both spellings
      '@/domains/visualizations/components/chart/restructured-charts/chart-data-options-map.js',
      '@/domains/visualizations/components/chart/restructured-charts/chart-data-options-map.ts',
      // relative paths, which carry no `visualizations/` segment to anchor on from these files
      './chart-data-options-map',
      '../restructured-charts/chart-data-options-map.js',
      '../../restructured-charts/chart-data-options-map',
    ])('rejects an import of the by-chart-type data-options table %s', async (specifier) => {
      const messages = await messagesAt(
        file,
        `import { CHART_DATA_OPTIONS } from '${specifier}';\n` +
          'export const table = CHART_DATA_OPTIONS;\n',
      );

      expect(messages).toHaveLength(1);
      expect(messages[0].message).toContain('takes its builder as an argument');
    });

    it.each([
      '@/domains/visualizations/components/chart/helpers/use-translated-data-options',
      '@/domains/visualizations/components/chart/helpers/use-translated-data-options.js',
      './use-translated-data-options',
      '../helpers/use-translated-data-options.js',
      '../../helpers/use-translated-data-options',
    ])(
      'rejects an import of the by-chart-type entry point %s, which reads that table',
      async (specifier) => {
        const messages = await messagesAt(
          file,
          `import { getTranslatedDataOptions } from '${specifier}';\n` +
            'export const translate = getTranslatedDataOptions;\n',
        );

        expect(messages).toHaveLength(1);
        expect(messages[0].message).toContain('takes its builder as an argument');
      },
    );

    it('allows the translation itself, which resolves nothing by chart type', async () => {
      const messages = await messagesAt(
        file,
        "export { translateDataOptionsWith } from '@/domains/visualizations/components/chart/helpers/translate-data-options';\n",
      );

      expect(messages).toEqual([]);
    });

    it.each([
      '@/domains/widgets/widget-definitions/built-in-definitions',
      '../../../../widgets/widget-definitions/built-in-definitions',
      '@/domains/widgets/widget-definitions/built-in-definitions.js',
    ])('rejects an import of the built-in definitions table (%s)', async (specifier) => {
      const messages = await messagesAt(
        file,
        `import { BUILT_IN_WIDGET_DEFINITIONS } from '${specifier}';\n` +
          'export const table = BUILT_IN_WIDGET_DEFINITIONS;\n',
      );

      // The shared body is covered by the Chart facade block as well, whose own message names the
      // same import; either message is a rejection of the same thing.
      expect(messages).toHaveLength(1);
      expect(messages[0].message).toContain('built-in definitions table');
    });

    it.each([
      '@/domains/widgets/built-in-widgets/line/definition',
      '../../../../widgets/built-in-widgets/line/definition',
    ])("rejects an import of a chart type's definition (%s)", async (specifier) => {
      const messages = await messagesAt(
        file,
        `import { lineDefinition } from '${specifier}';\n` +
          'export const definition = lineDefinition;\n',
      );

      expect(messages).toHaveLength(1);
      expect(messages[0].message).toContain('a widget definition');
    });

    it('allows the widget-definitions barrel, which re-exports neither', async () => {
      const messages = await messagesAt(
        file,
        "export type { WidgetDefinition } from '@/domains/widgets/widget-definitions';\n",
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
