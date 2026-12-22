// @ts-check

/**
 * Size budgets for the built package entries — the root bundle and every module sub-bundle.
 * Each entry is bundled by `@size-limit/esbuild` starting from its built ESM
 * file in `dist/`, following the full chunk graph, so the measured number is the real cost a
 * consumer pays for importing that entry (react/react-dom stay external as peer dependencies).
 *
 * Budgets exist to catch tree-shaking regressions: an accidental value-import from a barrel
 * file can silently pull hundreds of KB of unrelated internals into a module sub-bundle.
 * Budgets are set from the measured size at the time of introduction plus ~20% headroom for
 * organic growth. If a check fails, first look for unintended imports; raise the budget only for intentional module growth.
 *
 * Run with a fresh build in dist/: `yarn size-check`.
 */
module.exports = [
  {
    // Query module: hooks + ExecuteQuery only. Measured 87 KB on introduction. Measured 106.64 KB
    // once sdk-ui's English dictionary, which the entry carries, held the formula editor's function
    // texts (about 4.3 KB, in every entry that carries the dictionary).
    name: 'query',
    path: 'dist/query.js',
    limit: '110 KB',
    ignore: ['react', 'react-dom'],
  },
  {
    // AI sub-bundle legitimately includes chart rendering (NlqChartWidget); the budget is a
    // coarse growth guard only. Measured 765 KB on check introduction. Measured 803 KB once the
    // mount points passed the built-in widget definitions to the registry, so reading the registry
    // context no longer pulls every widget body (926 KB while it did).
    name: 'ai',
    path: 'dist/ai.js',
    limit: '920 KB',
    ignore: ['react', 'react-dom'],
  },
  {
    // Measured 407 KB on check introduction.
    name: 'analytics-composer',
    path: 'dist/analytics-composer.js',
    limit: '490 KB',
    ignore: ['react', 'react-dom'],
  },
  {
    // Measured 66 KB on check introduction. Measured 82.73 KB once the entry exported the
    // built-in widget metadata, which brings the React-free widget manifests into the entry.
    // Measured 85.06 KB once the translator projected its slot tables from the widget metadata.
    // Measured 88.68 KB once sdk-ui's English dictionary, which the entry carries, held the formula
    // editor's texts (about 3 KB, in every entry that carries the dictionary). Measured 92.92 KB
    // once the NLQ translator carried filter widgets (their translator and JSON shape checks).
    // Measured 99.15 KB once it carried drilldown options, Jump to Dashboard configs and
    // pass-through filters, with their JSON shape checks. Measured 101.03 KB once filter JSON
    // normalization combined one-column AND groups inside logic.or. Measured 105.24 KB once the
    // English dictionary held the formula editor's function texts (about 4.2 KB). Measured
    // 107.08 KB once the English dictionary held the widget browser's texts.
    name: 'analytics-composer/node',
    path: 'dist/analytics-composer/node.js',
    limit: '108 KB',
    ignore: ['react', 'react-dom'],
  },
  {
    // Widget schemas: generated JSON Schema data only, one dynamic chunk per widget type, which
    // size-limit counts into the entry. Measured 19.71 KB on introduction: 24 style schemas, the
    // translator's item schemas, and the TSDoc of every style option as its `description`.
    name: 'widget-schemas',
    path: 'dist/widget-schemas.js',
    limit: '25 KB',
    ignore: ['react', 'react-dom'],
  },
  {
    // Root bundle contains all modules by design; the budget guards against runaway growth.
    // Measured 1.01 MB on check introduction.
    name: 'index',
    path: 'dist/index.js',
    limit: '1.2 MB',
    ignore: ['react', 'react-dom'],
  },
];
