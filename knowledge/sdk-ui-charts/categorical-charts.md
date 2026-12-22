---
type: Module
title: Categorical charts
description: The four chart builders without x/y axes (pie, funnel, treemap, sunburst), their shared data-options and chart-data helpers, per-type column limits, alerts and style defaults, and the treemap/sunburst hierarchy.
resource: packages/sdk-ui/src/domains/visualizations/components/chart/restructured-charts/highchart-based-charts/categoricals
tags: [sdk-ui, charts, categorical, highcharts, builder]
---

## Purpose

The categorical family builds every `CategoricalChartType` (`'pie' | 'funnel' | 'treemap' | 'sunburst'`)
with one `ChartBuilder` per chart type. All four read `category` + `value`, cap the number of
columns per type, compute chart data with the categorical processor, and render through the shared
Highcharts renderer. Unlike the [cartesian family](cartesian-charts.md), each type owns its
data-options object and builds every Highcharts section itself, with no legacy options slicing.
Builder contract: [ChartBuilder contract](chart-builder.md).

## Entry point

Paths are relative to the `resource`; every path outside it is written in full from `packages/`. No builder or helper here is on a package entry. The public
surface is types only, all `@public` on `packages/sdk-ui/src/public-api/public.ts#CategoricalChartDataOptions`:
`CategoricalChartDataOptions`, `CategoricalChartType`, `PieStyleOptions`, `FunnelStyleOptions`,
`TreemapStyleOptions`, `SunburstStyleOptions`.

| Type       | Builder                                                         | Data options                                                  | Design options                                                    | Highcharts options                                                                                | Alerts                                              |
| ---------- | --------------------------------------------------------------- | ------------------------------------------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| `pie`      | `pie-chart/pie-chart-builder.ts#pieChartBuilder`                | `pie-chart/data-options/index.ts#dataOptionsTranslators`      | `pie-chart/design-options/index.ts#designOptionsTranslators`      | `pie-chart/highchart-options/highcharts-options-builder.ts#pieHighchartsOptionsBuilder`           | `pie-chart/alerts/index.ts#getPieChartAlerts`       |
| `funnel`   | `funnel-chart/funnel-chart-builder.ts#funnelChartBuilder`       | `funnel-chart/data-options/index.ts#dataOptionsTranslators`   | `funnel-chart/design-options/index.ts#designOptionsTranslators`   | `funnel-chart/highchart-options/highcharts-options-builder.ts#funnelHighchartsOptionsBuilder`     | `funnel-chart/alerts/index.ts#getFunnelChartAlerts` |
| `treemap`  | `treemap-chart/treemap-chart-builder.ts#treemapChartBuilder`    | `treemap-chart/data-options/index.ts#dataOptionsTranslators`  | `treemap-chart/design-options/index.ts#designOptionsTranslators`  | `treemap-chart/highchart-options/highcharts-options-builder.ts#treemapHighchartsOptionsBuilder`   | `treemap-chart/alerts/index.ts#getTreemapAlerts`    |
| `sunburst` | `sunburst-chart/sunburst-chart-builder.ts#sunburstChartBuilder` | `sunburst-chart/data-options/index.ts#dataOptionsTranslators` | `sunburst-chart/design-options/index.ts#designOptionsTranslators` | `sunburst-chart/highchart-options/highcharts-options-builder.ts#sunburstHighchartsOptionsBuilder` | `sunburst-chart/alerts/index.ts#getSunburstAlerts`  |

Chart data: each type's `<type>/data/index.ts` exports `dataTranslators`; all load with
`loadDataBySingleQuery` (pie and funnel through its alias `helpers/data.ts#loadCategoricalData`).
Family union: `types.ts#CategoricalChartTypes`. Each `<type>/types.ts` aliases the
shared categorical data, data-options and design-options types.

## Contract

### Data options (`helpers/data-options.ts`)

```text
CategoricalChartDataOptions (@public)                                CategoricalChartDataOptionsInternal
value: (MeasureColumn | CalculatedMeasureColumn | StyledMeasureColumn)[]  → y: StyledMeasureColumn[]
category: (Column | CalculatedColumn | StyledColumn)[]               → breakBy: StyledColumn[]
seriesToColorMap?: ValueToColorMap | MultiColumnValueToColorMap      → seriesToColorMap   (multi-column: sunburst only)
```

Types: `packages/sdk-ui/src/domains/visualizations/core/chart-data-options/types.ts#CategoricalChartDataOptions`, `#CategoricalChartDataOptionsInternal`.
Translator `helpers/data-options.ts#translateCategoricalDataOptionsToInternal` (pie, funnel);
treemap and sunburst call the identical `packages/sdk-ui/src/domains/visualizations/core/chart-data-options/translate-data-options.ts#translateCategoricalChartDataOptions`.
Attributes are `breakBy` (`helpers/data-options.ts#getCategoricalAttributes`), measures are `y` (`#getCategoricalMeasures`).

### Column limits (`helpers/data-options.ts#withDataOptionsLimitations`)

| Type     | Max `category` | Max `value` | Applied when                                     |
| -------- | -------------- | ----------- | ------------------------------------------------ |
| pie      | 1              | 1           | `category.length > 0`; else any number of values |
| funnel   | 1              | 1           | `category.length > 0`; else any number of values |
| treemap  | 3              | 1           | always                                           |
| sunburst | 6              | 1           | always                                           |

Extra columns are dropped from the end with a console warning (verbatim,
`packages/sdk-ui/src/domains/visualizations/core/chart-data-options/validate-data-options/validate-categorical-data-options.ts#withCategoryLimitation`, `#withValueLimitation`):

```text
Maximum 'category' length is limited to ${maxCategories}. Taken first ${maxCategories} categories
Maximum 'value' length is limited to ${maxValues}. Taken first ${maxValues} values
```

Funnel also clamps the query row count to `FUNNEL_CHART_DATA_LIMIT` = 50
(`funnel-chart/data/index.ts#withFunnelChartDataLimit`).

### Alerts

Pie and funnel share one rule (`packages/sdk-ui/src/domains/visualizations/core/chart-options-processor/translations/pie-series.ts#getPieAlerts`,
`packages/sdk-ui/src/domains/visualizations/core/chart-options-processor/translations/funnel-series.ts#getAlerts`): with no category, warn when
`series.length > seriesCapacity`; with a category, when `xValues.length > seriesCapacity`. The message is a
plain English string, not an i18n key (`packages/sdk-ui/src/shared/utils/data-limit-warning.ts#seriesSliceWarning`):

```text
Maximum number of series (${seriesCapacity}) exceeded (${seriesLength})
```

Treemap and sunburst return `[]`.

### Style defaults and design options

| Type     | `getDefaultStyleOptions` returns     | Legacy translation (`translateLegacyStyleOptionsToModern`)                                             | Design options built by                                                                                                                                                       |
| -------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| pie      | `cloneDeep(PIE_STYLE_DEFAULTS)`      | none; `translateStyleOptionsToDesignOptions` reads `seriesLabels ?? labels` inline                     | `pie-chart/design-options/index.ts#translateStyleOptionsToDesignOptions`                                                                                                      |
| funnel   | `cloneDeep(FUNNEL_STYLE_DEFAULTS)`   | `labels` → `seriesLabels` (`funnel-chart/design-options/index.ts#translateLegacyStyleOptionsToModern`) | `funnel-chart/design-options/index.ts#translateStyleOptionsToDesignOptions`                                                                                                   |
| treemap  | `cloneDeep(TREEMAP_STYLE_DEFAULTS)`  | `labels.category[]` → `seriesLabels[]` when `seriesLabels` is unset                                    | `packages/sdk-ui/src/domains/visualizations/core/chart-options-processor/style-to-design-options-translator/translate-to-highcharts-options.ts#getTreemapChartDesignOptions`  |
| sunburst | `cloneDeep(SUNBURST_STYLE_DEFAULTS)` | same as treemap                                                                                        | `packages/sdk-ui/src/domains/visualizations/core/chart-options-processor/style-to-design-options-translator/translate-to-highcharts-options.ts#getSunburstChartDesignOptions` |

The `*_STYLE_DEFAULTS` live in `domains/widgets/built-in-widgets/<type>/style-defaults.ts` and replace
the common defaults for that type; see [Built-in widgets](../sdk-ui-widgets/built-in-widgets.md).
`prepareChartDesignOptions` applies the legacy translation, then the defaults, then the type guard
(`packages/sdk-ui/src/domains/visualizations/core/chart-options-processor/style-to-design-options-translator/prepare-design-options.ts#prepareChartDesignOptions`).
Pie and funnel default `dataLimits` to 50000 categories and 50000 series (`pie-chart/design-options/index.ts#getDataLimits`).

### Highcharts chart types (verbatim)

```text
pie       chart.type 'pie'        pieType from subtype 'pie/classic' | 'pie/donut' | 'pie/ring' (default 'classic')
funnel    chart.type 'funnel'
treemap   chart.type 'treemap'    series layoutAlgorithm 'strip', legend { enabled: false }
sunburst  chart.type 'sunburst'   root point id 'SUNBURST_ROOT_PARENT_ID', turboThreshold 0
```

### Treemap and sunburst hierarchy

- Each `category` column is one level. `packages/sdk-ui/src/domains/visualizations/core/chart-options-processor/translations/treemap/treemap-series.ts#prepareTreemapDataItems`
  emits one parent point per member of every level but the last, then one leaf per row; `id` and
  `parent` are the member raw values joined with `'_'` (`#createTreemapParents`).
- Sunburst reuses those points and reparents the top level onto a root point named after the measure
  (`packages/sdk-ui/src/domains/visualizations/core/chart-options-processor/translations/sunburst/sunburst-series.ts#prepareSunburstDataItems`).
  With no category it emits only the root, carrying the total.
- Sunburst's legend lists the categories as empty series, one per `breakBy` column, and its
  `legendItemClick` is prevented (`packages/sdk-ui/src/domains/visualizations/core/chart-options-processor/translations/sunburst/sunburst-options.ts#prepareSunburstSeries`).

## Invariants and traps

1. Each type's data-options object is the one `CHART_DATA_OPTIONS` files under it, pinned by identity in
   `packages/sdk-ui/src/domains/widgets/widget-definitions/built-in-definitions.data-options.test.ts`. Export it from
   `<type>/data-options/index.ts`, never inline it in the builder: see [Chart type registry](chart-type-registry.md).
2. Every type with style defaults must return them through `getDefaultStyleOptions` as a `cloneDeep`;
   `TYPES_WITH_STYLE_DEFAULTS` in `packages/sdk-ui/src/domains/widgets/built-in-widgets/style-defaults.test.ts` pins the list.
3. The legacy limits table `packages/sdk-ui/src/domains/visualizations/core/chart-data-options/validate-data-options/validate-categorical-data-options.ts#maxCategoricalDataOptionsLengthsMap` keeps
   **3** pie categories, the builder keeps 1. `widgetModelTranslator.toExecuteQueryParams`
   (`packages/sdk-ui/src/domains/widgets/widget-model/widget-model-translator/widget-model-translator.ts#toExecuteQueryParams`)
   still translates through the legacy path, so its pie query can differ from the chart's, and it
   does not apply funnel's 50-row clamp.
4. Pie and funnel `getChartData` drop the third argument, so their chart data always uses
   `categoricalData`'s default `defaultNumberFormattingEnabled = true`; treemap and sunburst forward it
   (`pie-chart/data/index.ts#dataTranslators`, `treemap-chart/data/index.ts#dataTranslators`).
5. Treemap ids join raw values with `'_'`, so members that themselves contain `'_'` can produce
   colliding ids across levels (by construction in
   `packages/sdk-ui/src/domains/visualizations/core/chart-options-processor/translations/treemap/treemap-series.ts#createTreemapParents`; no test covers it).
6. Pie's design-options `DefaultPieSeriesLabels.showValue` is `false`; the legacy translator's copy in
   `translate-to-highcharts-options.ts#DefaultPieSeriesLabels` is `true`. `PIE_STYLE_DEFAULTS.labels.value`
   (`false`) decides in practice, because the translator reads `seriesLabels ?? labels ?? default`.

## Related

- [Highcharts-based charts](highcharts-based-charts.md) - `HighchartsOptionsBuilder`, renderer, options pipeline
- [Cartesian charts](cartesian-charts.md) - the sibling family
- [Widget definitions](../sdk-ui-widgets/widget-definitions.md) - where each body is built with `asChartBody`
