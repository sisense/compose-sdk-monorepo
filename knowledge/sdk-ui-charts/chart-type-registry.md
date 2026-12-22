---
type: Module
title: Chart type registry
description: The by-chart-type lookups that sit off the chart render path — `RESTRUCTURED_CHART_TYPES`, the `CHART_DATA_OPTIONS` table of data-options translators, `isRestructuredChartType`, `hasForecastOrTrend` and `getTranslatedDataOptions` — the ESLint guard that keeps the render path from importing them, and the tests that pin the table to the builders.
resource: packages/sdk-ui/src/domains/visualizations/components/chart
tags: [sdk-ui, charts, registry, eslint-guard]
---

## Purpose

The render path never resolves anything by chart type: the body hands its builder down. Readers
that know a chart type only at runtime (query definition, widget export, narrative query) still
need to translate data options. This module set serves them with a small, pure table of
data-options translators that reaches no renderer, body or definition.

## Entry point

Paths are relative to `packages/sdk-ui/src/domains/visualizations/components/chart/`. Every
symbol is on no entry (no release tag).

| What             | Where                                                                                                                                    |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Chart-type list  | `RESTRUCTURED_CHART_TYPES` — `restructured-charts/restructured-chart-types.ts#RESTRUCTURED_CHART_TYPES` (leaf module, type-only imports) |
| Translator table | `CHART_DATA_OPTIONS`, `chartDataOptionsOf` — `restructured-charts/chart-data-options-map.ts#CHART_DATA_OPTIONS`, `#chartDataOptionsOf`   |
| Predicates       | `isRestructuredChartType`, `hasForecastOrTrend` — `restructured-charts/utils.ts#isRestructuredChartType`, `#hasForecastOrTrend`          |
| Runtime entry    | `getTranslatedDataOptions` — `helpers/use-translated-data-options.ts#getTranslatedDataOptions`                                           |
| Shared core      | `translateDataOptionsWith` — `helpers/translate-data-options.ts#translateDataOptionsWith` (render-path safe)                             |

## Contract

### `RESTRUCTURED_CHART_TYPES` (verbatim order)

```ts
[
  'areamap',
  'area',
  'column',
  'bar',
  'line',
  'polar',
  'streamgraph',
  'pie',
  'funnel',
  'treemap',
  'sunburst',
  'calendar-heatmap',
  'sankey',
  'kpi',
] as const satisfies readonly SupportedChartType[];
```

### `CHART_DATA_OPTIONS`

Typed `{ [K in SupportedChartType]: ChartBuilder<K>['dataOptions'] }`. The six cartesian types
share one object, `cartesianDataOptions`; the others hold their own translators. The module
imports translators and nothing else. `chartDataOptionsOf(chartType)` reads it through a generic
so the result is that chart type's own translation, not a contravariant union.

### Predicates

| Function                                     | Returns true when                                                                 |
| -------------------------------------------- | --------------------------------------------------------------------------------- |
| `isRestructuredChartType(chartType)`         | `chartType` is in `RESTRUCTURED_CHART_TYPES` (type guard to `SupportedChartType`) |
| `hasForecastOrTrend(dataOptions, chartType)` | chart type is cartesian and some `value` entry has `forecast` or `trend` set      |

`hasForecastOrTrend` is the render path's switch to legacy processing
(`components/regular-chart/regular-chart.tsx#isForecastOrTrendChart`). `isAdvancedChart` asks
the same question independently in `helpers/is-advanced-chart.ts#isAdvancedChart`.

### `getTranslatedDataOptions(chartDataOptions, chartType, options?)`

Restructured type → `chartDataOptionsOf(chartType)`, else `undefined` (legacy), then
`translateDataOptionsWith`. Returns `{ dataOptions, attributes, measures, dataColumnNamesMapping }`.
With a translation and no forecast/trend it throws `Error('Incorrect data options')` for data
options that fail `isCorrectDataOptions`; the legacy route does not.

| Caller (outside the render path)                           | Anchor                                                                                                                  |
| ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Query definition (chart props → query params)              | `packages/sdk-ui/src/domains/visualizations/core/query-definition/query-definition.tsx#chartPropsToQueryParams`         |
| ChartWidget CSV export                                     | `packages/sdk-ui/src/domains/widgets/components/chart-widget/use-chart-widget-csv-download.ts#chartExportColumns`       |
| ChartWidget Excel export                                   | `packages/sdk-ui/src/domains/widgets/components/chart-widget/use-chart-widget-excel-download.ts#chartExportColumns`     |
| Narrative query (also reads `CHART_DATA_OPTIONS` directly) | `packages/sdk-ui/src/domains/narrative/core/get-narrative-dimensions-and-measures.ts#getNarrativeDimensionsAndMeasures` |

The two export hooks call it only when `isBuiltInChartKey(chartType)`; the narrative calls it only
when the data options pass `CHART_DATA_OPTIONS[chartType].isCorrectDataOptions`, else the legacy
translation.

## How it connects

- Each table entry is the very object its builder's `dataOptions` holds — see
  [ChartBuilder contract](./chart-builder.md).
- The render path gets the same translation from the builder the body closes over — see
  [Chart component and chart bodies](./chart-component.md) and [Render pipeline](./render-pipeline.md).
- `abilities.test.ts` (`packages/sdk-ui/src/domains/widgets/widget-identity/abilities.test.ts`)
  uses the table's keys as "chart types with a builder" — see
  [Widget identity](../sdk-ui-widgets/widget-identity.md).

## Invariants and traps

1. **The render path never imports the table or the runtime entry.** `no-restricted-imports` in
   `eslint.config.mjs` (`CHART_DATA_OPTIONS_TABLE_PATTERN`, `CHART_RENDER_PATH_PATTERNS`) applies
   to `chart/helpers/**`, `chart/components/**`, `chart/restructured-charts/**`, the
   style-to-design-options translator, and (via the facade block) `chart.tsx`/`chart-body.tsx`;
   it ignores tests and the two guarded modules themselves. In the render-path block the same
   message also covers the built-in definitions table, any `built-in-widgets/*/definition` and
   value imports from `@/index` / `@/public-api` (the facade block covers those with
   `CHART_FACADE_MESSAGE`, see [Chart component](./chart-component.md#invariants-and-traps)).
   Message, verbatim:

```text
The chart render path takes its builder as an argument from the definition its body was built from: it never imports the built-in definitions table, a widget definition, the by-chart-type CHART_DATA_OPTIONS table or getTranslatedDataOptions, each of which reaches every chart type. Use helpers/translate-data-options, which translates with what it is given.
```

Every spelling (alias, relative, `.js`/`.ts`) is fixtured in
`packages/sdk-ui/src/domains/widgets/widget-definitions/internal-definitions-import-guard.test.ts`. 2. **List, table and builders agree.** `restructured-charts/utils.test.ts` pins
`RESTRUCTURED_CHART_TYPES` to the table's keys and to `SupportedChartType` (type and runtime,
no duplicates) and `isRestructuredChartType` false for `scatter`, `indicator`, `boxplot`,
`scattermap`, `arearange`, `table`.
`packages/sdk-ui/src/domains/widgets/widget-definitions/built-in-definitions.data-options.test.ts`
pins each table entry `toBe` its builder's `dataOptions`, and that the chart types whose body
`asChartBody` received a builder are exactly the table's keys, each with its own builder. 3. **The builder stays required.** `helpers/chart-builder-required.test.ts` pins `chartBuilder`
as a required (possibly `undefined`) key of `ChartRenderProps` and the hook inputs, and the
first parameter of `getLoadDataFunction` and `prepareChartDesignOptions`, so dropping it cannot
silently fall back to the legacy renderers. 4. `RESTRUCTURED_CHART_TYPES` lives in a leaf module so `isRestructuredChartType` does not pull the
14 translators into a reader's import graph. Do not import the table from `utils.ts`. 5. Never add a second by-chart-type table of builders: it would drag every renderer into each
reader. `CHART_DATA_OPTIONS` is the one named exception.

## Related

- [ChartBuilder contract](./chart-builder.md) - the `dataOptions` part filed here
- [Render pipeline](./render-pipeline.md) - `translateDataOptionsWith` on the render path
- [ChartWidget](../sdk-ui-widgets/chart-widget.md) - the export hooks that call the runtime entry
