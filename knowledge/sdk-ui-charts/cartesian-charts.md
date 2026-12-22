---
type: Module
title: Cartesian charts
description: The six chart builders drawn on an x/y axis (line, polar, column, bar, area, streamgraph) and the data-options, chart-data, design-options, Highcharts-options and alert helpers they share.
resource: packages/sdk-ui/src/domains/visualizations/components/chart/restructured-charts/highchart-based-charts/cartesians
tags: [sdk-ui, charts, cartesian, highcharts, builder]
---

## Purpose

The cartesian family builds every `CartesianChartType` (`'line' | 'area' | 'bar' | 'column' | 'streamgraph' | 'polar'`)
with one `ChartBuilder` per chart type. All six share one data-options object, load with a single
query, compute chart data with the cartesian processor and render through the shared Highcharts
renderer. They differ in style-to-design translation and in which Highcharts sections they build
themselves. See [ChartBuilder contract](chart-builder.md), [Highcharts-based charts](highcharts-based-charts.md).

## Entry point

Paths are relative to the `resource`; every path outside it is written in full from `packages/`. No builder or helper here is on a package entry. The public
surface is types only, all `@public` on `packages/sdk-ui/src/public-api/public.ts#CartesianChartDataOptions`:
`CartesianChartDataOptions`, `CartesianChartType`, `LineStyleOptions`, `AreaStyleOptions`,
`StackableStyleOptions`, `PolarStyleOptions`, `StreamgraphStyleOptions`.

| Type          | Builder                                                                             | Chart data                                                                  | Design options                                                                                                                                | Highcharts options                                                                                                 |
| ------------- | ----------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `line`        | `line-chart/line-chart-builder.tsx#lineChartBuilder`                                | `helpers/data.ts#getCartesianChartData`                                     | `line-chart/helpers/design-options.ts#translateLineStyleOptionsToDesignOptions`                                                               | `line-chart/highcharts-options-builder.tsx#lineHighchartsOptionsBuilder`                                           |
| `polar`       | `polar-chart/polar-chart-builder.tsx#polarChartBuilder`                             | `polar-chart/data/index.ts#dataTranslators` (cartesian)                     | `polar-chart/design-options/index.ts#translateStyleOptionsToDesignOptions`                                                                    | `polar-chart/highchart-options/highcharts-options-builder.tsx#polarHighchartsOptionsBuilder`                       |
| `column`      | `stackable/column-chart/column-chart-builder.tsx#columnChartBuilder`                | `helpers/data.ts#getCartesianChartData`                                     | `stackable/helpers/design-options.ts#translateStackableStyleOptionsToDesignOptions`, curried with `'column'`                                  | `stackable/column-chart/highcharts-options-builder.tsx#columnHighchartsOptionsBuilder`                             |
| `bar`         | `stackable/bar-chart/bar-chart-builder.tsx#barChartBuilder`                         | `helpers/data.ts#getCartesianChartData`                                     | `stackable/helpers/design-options.ts#translateStackableStyleOptionsToDesignOptions`, curried with `'bar'`                                     | `stackable/bar-chart/highchart-options/highcharts-options-builder.ts#barHighchartsOptionsBuilder`                  |
| `area`        | `stackable/area-chart/area-chart-builder.tsx#areaChartBuilder`                      | `helpers/data.ts#getCartesianChartData`                                     | `stackable/area-chart/helpers/design-options.ts#translateAreaStyleOptionsToDesignOptions`                                                     | `stackable/area-chart/highchart-options/highcharts-options-builder.tsx#areaHighchartsOptionsBuilder`               |
| `streamgraph` | `stackable/streamgraph-chart/streamgraph-chart-builder.tsx#streamgraphChartBuilder` | `stackable/streamgraph-chart/helpers/chart-data.ts#getStreamgraphChartData` | `stackable/streamgraph-chart/helpers/design-options.ts#translateStreamgraphStyleOptionsToDesignOptions`, `#getDefaultStreamgraphStyleOptions` | `stackable/streamgraph-chart/highchart-options/highcharts-options-builder.tsx#streamgraphHighchartsOptionsBuilder` |

Every row shares: `dataOptions` = `helpers/data-options.ts#cartesianDataOptions` (polar
re-exports the same object as `polar-chart/data-options/index.ts#dataOptionsTranslators`),
`loadData` = `loadDataBySingleQuery`, `getAlerts` = `helpers/alerts.ts#getCommonCartesianAlerts`,
`isReady` = `isRendererReady`. Family unions: `types.ts#CartesianChartTypes`,
`stackable/types.ts#StackableChartTypes` (`'column' | 'bar' | 'area'`, no streamgraph).

## Contract

### Data options (`helpers/data-options.ts`)

```text
CartesianChartDataOptions (@public)                                  CartesianChartDataOptionsInternal
category: (Column | CalculatedColumn | StyledColumn)[]               → x: StyledColumn[]
value: (MeasureColumn | CalculatedMeasureColumn | StyledMeasureColumn)[] → y: StyledMeasureColumn[]
breakBy: (Column | CalculatedColumn | StyledColumn)[]                → breakBy: StyledColumn[]   (undefined → [])
seriesToColorMap?: ValueToColorMap                                   → seriesToColorMap
```

Types: `packages/sdk-ui/src/domains/visualizations/core/chart-data-options/types.ts#CartesianChartDataOptions`, `#CartesianChartDataOptionsInternal`.
Translator `helpers/data-options.ts#translateCartesianChartDataOptions`; query attributes
are `x` then `breakBy` (`#getCartesianAttributes`), measures are `y` (`#getCartesianMeasures`).
`#isCartesianChartDataOptions` requires `category`, `value` **and** `breakBy` to be arrays.
`#shouldHaveY2Axis` is true when any `y` has `showOnRightAxis`; it gates `y2Axis` design options.

### Style subtypes (verbatim)

```text
line    'line/basic' | 'line/spline' | 'line/step'                       default 'line/basic'
area    'area/basic' | 'area/stacked' | 'area/stacked100' | 'area/spline' | 'area/stackedspline' | 'area/stackedspline100'
column  'column/classic' | 'column/stackedcolumn' | 'column/stackedcolumn100'
bar     'bar/classic' | 'bar/stacked' | 'bar/stacked100'
polar   'polar/column' | 'polar/area' | 'polar/line'                     default 'polar/column'
```

Each `isCorrectStyleOptions` accepts a missing subtype or one from its list (polar: any
`'polar/'` prefix, `polar-chart/design-options/index.ts#isCorrectStyleOptions`). Streamgraph has no
subtype; `stackable/streamgraph-chart/helpers/design-options.ts#isStreamgraphStyleOptions` returns `true`.

### Stacking

Stack type comes from the subtype: column/bar via `stackable/helpers/design-options.ts#subtypeToStackTypeDictionary`
(no subtype → `DefaultStackType`, `'classic'`), area via `stackable/area-chart/helpers/design-options.ts#areaSubtypeToDesignOptions`.
Series stacking comes from the legacy plot options; the y-axis side is
`stackable/helpers/highchart-options/stacking.ts#withStacking`, applied by the column, bar and area
`getAxes` only. Highcharts strings:

```text
stackType 'stacked'  → stacking 'normal'
stackType 'stack100' → stacking 'percent'   (axis labels get a '%' suffix)
streamgraph          → plotOptions.series.stacking 'stream', chart.type 'streamgraph'
```

### Alerts (`helpers/alerts.ts#getCommonCartesianAlerts`)

Plain English strings, not i18n keys (`packages/sdk-ui/src/shared/utils/data-limit-warning.ts#seriesSliceWarning`, `#categoriesSliceWarning`):

```text
'X-Axis:' Maximum number of categories (${categoriesCapacity}) exceeded (${categoriesLength})   when xValues.length > categoriesCapacity
Maximum number of series (${seriesCapacity}) exceeded (${seriesLength})                          when series.length > seriesCapacity
```

## How it connects

- Highcharts sections: `getAxes`, `getLegend` (`helpers/highchart-options/legend.ts#getBasicCartesianLegend`)
  and `getTooltip` (`helpers/highchart-options/tooltip.ts#getBasicCartesianTooltip`) are
  family code; `getChart`, `getSeries`, `getPlotOptions` and `getExtras` slice the legacy options from
  `helpers/highchart-options/get-legacy-cartesian-chart-options.tsx#getLegacyCartesianChartOptions`.
- Axes start from `helpers/highchart-options/axis.ts#getCartesianXAxis` (`'vertical'` for
  bar only) and `helpers/highchart-options/y-axis.ts#getBasicYAxisSettings`, then per-type transformers.
- Design options start from `packages/sdk-ui/src/domains/visualizations/core/chart-options-processor/style-to-design-options-translator/translate-to-highcharts-options.ts#getCartesianChartStyle`.
- Each chart type's body is `asChartBody(manifest, builder)` in its widget definition — see
  [Widget definitions](../sdk-ui-widgets/widget-definitions.md); `CHART_DATA_OPTIONS` files
  `cartesianDataOptions` under all six types — see [Chart type registry](chart-type-registry.md).

### Forecast and trend

A cartesian chart whose `value` carries `forecast` or `trend` renders through `AdvancedChart`
(`packages/sdk-ui/src/domains/visualizations/components/chart/helpers/is-advanced-chart.ts#isAdvancedChart`). Inside it, `hasForecastOrTrend`
(`packages/sdk-ui/src/domains/visualizations/components/chart/restructured-charts/utils.ts#hasForecastOrTrend`) routes data-options translation, loading, chart
data and rendering to the **legacy** path (`packages/sdk-ui/src/domains/visualizations/components/chart/helpers/get-load-data-function.ts#getLoadDataFunction`,
`packages/sdk-ui/src/domains/visualizations/components/chart/components/regular-chart/regular-chart.tsx#isForecastOrTrendChart`), but design options still
come from the builder: `prepareChartDesignOptions` has no forecast gate
(`packages/sdk-ui/src/domains/visualizations/core/chart-options-processor/style-to-design-options-translator/prepare-design-options.ts#prepareChartDesignOptions`).

## Per-type deviations

| Type        | Deviation                                                                                                                                                                                            |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| polar       | `getChart` forces `polar: true`; never a right axis (`getCartesianChartStyle(styleOptions, false)`); y-axis titles off via `withYAxisNormalizationForPolar`                                          |
| bar         | x-axis `'vertical'`; legend `margin` 80 when `x.length > 1` and legend on the right (`stackable/bar-chart/highchart-options/legend.ts#getLegend`)                                                    |
| area        | `totalLabels` default `{ enabled: false, rotation: 0 }`; default line width `thin` (line: `bold`)                                                                                                    |
| streamgraph | legacy options built as `'area'`; null/NaN values become 0 (`stackable/streamgraph-chart/helpers/chart-data.ts#withNormalizedStreamgraphSeries`); y-axis `min`/`max` dropped; markers off by default |

## Invariants and traps

1. All six types must keep one shared `cartesianDataOptions` object: `built-in-definitions.data-options.test.ts`
   pins `CHART_DATA_OPTIONS` entries to the builder modules' objects by identity.
2. Cartesian design options always carry the cartesian data limits (50 series, 100000 categories);
   `styleOptions.dataLimits` is not read
   (`packages/sdk-ui/src/domains/visualizations/core/chart-options-processor/style-to-design-options-translator/translate-to-highcharts-options.ts#getCartesianChartStyle`). The alerts fire against those.
3. Each legacy-sliced section calls `getLegacyCartesianChartOptions` again: one render builds the full
   legacy options up to five times. Moving a section into family code removes a call.
4. Streamgraph is the only cartesian type with own style defaults, and its builder merges
   `STREAMGRAPH_STYLE_DEFAULTS` over the common defaults
   (`stackable/streamgraph-chart/helpers/design-options.ts#getDefaultStreamgraphStyleOptions`); see
   [Built-in widgets](../sdk-ui-widgets/built-in-widgets.md). The other five fall back to the common
   `getDefaultStyleOptions()`.
5. `convertLineWidthToNumber` and `convertMarkersToInternal` are copied in the line, area and
   streamgraph design-options files; change all three together.
6. A typed caller must pass `breakBy` (it is required on `CartesianChartDataOptions`); the
   translator tolerates `undefined`, but the type guard rejects it and the chart throws
   `'Incorrect data options'` (`packages/sdk-ui/src/domains/visualizations/components/chart/helpers/translate-data-options.ts#translateDataOptionsWith`).

## Related

- [Highcharts-based charts](highcharts-based-charts.md) - `HighchartsOptionsBuilder`, renderer, options pipeline
- [Categorical charts](categorical-charts.md) - the sibling family
- [Render pipeline](render-pipeline.md) - where the builder's parts are called; [Chart component](chart-component.md) - the advanced vs regular branch
