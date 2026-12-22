---
type: Module
title: ChartBuilder contract
description: The four-part `ChartBuilder<CT>` interface each of the 14 restructured chart types implements, the `SupportedChartType` union and the `Typed*` conditional mappings that key every part to its chart type, the default single-query loader and the two readiness predicates.
resource: packages/sdk-ui/src/domains/visualizations/components/chart/restructured-charts
tags: [sdk-ui, charts, chart-builder, types]
---

## Purpose

A `ChartBuilder<CT>` is everything the shared render path needs to draw one chart type: how to
translate its data options, load and shape its data, translate its style options, and render it.
One builder object per chart type, handed to `asChartBody` by that type's definition module and
passed down as an argument; nothing looks a builder up by chart type.

## Entry point

Paths are relative to `packages/sdk-ui/src/domains/visualizations/components/chart/restructured-charts/`.
Every symbol here is on no entry (no release tag).

| What             | Where                                                                                                                                                                                                                                                                             |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Interface        | `ChartBuilder<CT extends SupportedChartType = SupportedChartType>` — `packages/sdk-ui/src/domains/visualizations/components/chart/restructured-charts/types.ts#ChartBuilder`                                                                                                      |
| Chart-type union | `#SupportedChartType` — `packages/sdk-ui/src/domains/visualizations/components/chart/restructured-charts/types.ts`                                                                                                                                                                |
| Mappings         | `#TypedChartDataOptions`, `#TypedDataOptionsInternal`, `#TypedChartStyleOptions`, `#TypedDesignOptions`, `#TypedChartData`, `#TypedChartRendererProps`, `#TypedLoadDataFunction` — `packages/sdk-ui/src/domains/visualizations/components/chart/restructured-charts/types.ts`     |
| Readiness input  | `#ChartReadinessState` — `packages/sdk-ui/src/domains/visualizations/components/chart/restructured-charts/types.ts`                                                                                                                                                               |
| Default loader   | `loadDataBySingleQuery` — `helpers/data-loading.ts#loadDataBySingleQuery`                                                                                                                                                                                                         |
| Readiness        | `isRendererReady` — `helpers/readiness.ts#isRendererReady`, `#isRendererDataReady`                                                                                                                                                                                                |
| Example builders | `lineChartBuilder` — `packages/sdk-ui/src/domains/visualizations/components/chart/restructured-charts/highchart-based-charts/cartesians/line-chart/line-chart-builder.tsx#lineChartBuilder`; `areamapChartBuilder` — `areamap-chart/areamap-chart-builder.ts#areamapChartBuilder` |

## Contract

### `SupportedChartType` (verbatim members)

```text
'areamap' | 'column' | 'bar' | 'line' | 'area' | 'polar' | 'pie' | 'funnel' | 'calendar-heatmap' | 'kpi' | 'treemap' | 'sunburst' | 'streamgraph' | 'sankey'
```

### The four parts and who reads them

| Part            | Members (`?` = optional)                                                                                                           | Read by                                                                                                                                                                                                                                                                                   |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `dataOptions`   | `translateDataOptionsToInternal`, `getAttributes`, `getMeasures`, `isCorrectDataOptions`, `isCorrectDataOptionsInternal`           | `RegularChart` → `translateDataOptionsWith` (`packages/sdk-ui/src/domains/visualizations/components/chart/helpers/translate-data-options.ts#translateDataOptionsWith`); also filed in `CHART_DATA_OPTIONS`                                                                                |
| `data`          | `loadData: TypedLoadDataFunction<CT>`, `getChartData(internal, dataTable, { defaultNumberFormattingEnabled }?)`                    | `getLoadDataFunction` (`packages/sdk-ui/src/domains/visualizations/components/chart/helpers/get-load-data-function.ts#getLoadDataFunction`); `useChartDataPreparation` (`packages/sdk-ui/src/domains/visualizations/components/chart/helpers/use-chart-data-preparation.ts#getChartData`) |
| `designOptions` | `translateStyleOptionsToDesignOptions`, `isCorrectStyleOptions`, `getDefaultStyleOptions?`, `translateLegacyStyleOptionsToModern?` | `prepareChartDesignOptions` (`packages/sdk-ui/src/domains/visualizations/core/chart-options-processor/style-to-design-options-translator/prepare-design-options.ts#prepareChartDesignOptions`)                                                                                            |
| `renderer`      | `ChartRendererComponent`, `isCorrectRendererProps`, `isReady(state: ChartReadinessState)`                                          | `RegularChart` (`packages/sdk-ui/src/domains/visualizations/components/chart/components/regular-chart/regular-chart.tsx#RegularChart`); `useChartOnReady` (`packages/sdk-ui/src/domains/visualizations/components/chart/helpers/use-chart-on-ready.ts#useChartOnReady`)                   |

Optional members in use: `getDefaultStyleOptions` — pie, funnel, treemap, sunburst, streamgraph,
sankey, kpi; `translateLegacyStyleOptionsToModern` — funnel, treemap, sunburst.

### `Typed*` mappings

Each is a conditional type over `CT`; a chart type not matched resolves to `never`.

| Mapping                    | Families                                                                                                                                                                            |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `TypedChartDataOptions`    | areamap → `AreamapChartDataOptions`; pie/funnel/treemap/sunburst → `Categorical…`; column/bar/line/area/polar/streamgraph → `Cartesian…`; calendar-heatmap, sankey, kpi → their own |
| `TypedDataOptionsInternal` | same families, `…Internal` types                                                                                                                                                    |
| `TypedChartStyleOptions`   | one per chart type; column and bar share `StackableStyleOptions`                                                                                                                    |
| `TypedDesignOptions`       | `DesignOptions<CT>`                                                                                                                                                                 |
| `TypedChartData`           | areamap → `AreamapData`; categorical / cartesian families; `CalendarHeatmapChartData`, `SankeyChartData`, `KpiChartData`                                                            |
| `TypedChartRendererProps`  | areamap → `AreamapProps`; kpi → `KpiChartRendererProps`; the 12 Highcharts types → `HighchartsBasedChartRendererProps<CT>`                                                          |

### Error and i18n keys thrown with a builder

```text
'Incorrect data options'                                    translateDataOptionsWith (data options fail isCorrectDataOptions)
'Incorrect internal data options for restructured chart'    use-chart-data-preparation.ts#getChartData
errors.optionsTranslation.invalidStyleOptions        → "Invalid style options for '{{chartType}}' chart"
errors.optionsTranslation.invalidInternalDataOptions → "Data options are not correctly converted for '{{chartType}}' chart"
```

The two i18n keys are thrown by `prepareChartDesignOptions`.

### Shared helpers

- `loadDataBySingleQuery({ app, queryDescription, executionConfig })` runs one query, through
  `executeQueryWithCache` when `app.settings.queryCacheConfig.enabled`, else `executeQuery`. It is
  `data.loadData` of 12 builders directly or as `loadCategoricalData` (pie); funnel wraps it to
  clamp `count` to `FUNNEL_CHART_DATA_LIMIT` = 50 (`packages/sdk-ui/src/domains/visualizations/components/chart/restructured-charts/highchart-based-charts/categoricals/funnel-chart/data/index.ts#withFunnelChartDataLimit`);
  kpi's `loadKpiData` runs it once, or twice in parallel (grouped + ungrouped total) when
  `valueMode === 'total'` with a `category` (`kpi-chart/data/load-data.ts#loadKpiData`).
- `isRendererReady(state)`: `!isLoading && rendererPainted`, or settled on the empty overlay
  (not loading, and no dimensions or `hasNoResults`). Used by 13 builders.
- `isRendererDataReady(state)`: ignores paint; not loading and (empty overlay or `chartData`).
  Used by areamap only, whose renderer never reports paint. Pinned by `helpers/readiness.test.ts`.

## How it connects

- The definition module hands the builder to `asChartBody` — see [Chart component](./chart-component.md).
- `CHART_DATA_OPTIONS` holds the same `dataOptions` object by identity — see
  [Chart type registry](./chart-type-registry.md).
- Highcharts-based builders get `ChartRendererComponent` from `createHighchartsBasedChartRenderer`,
  except calendar heatmap, whose builder sets its own `CalendarHeatmap` — see
  [Highcharts-based charts](./highcharts-based-charts.md).

## Invariants and traps

1. **Trend/forecast bypasses most of the builder.** When `hasForecastOrTrend` is true,
   `RegularChart` uses the legacy translation, loader, chart-data service and renderer, but still
   calls `prepareChartDesignOptions` and `useChartOnReady` with the builder
   (`packages/sdk-ui/src/domains/visualizations/components/chart/components/regular-chart/regular-chart.tsx#designOptions`, `#onRendererReady`).
2. **The builder is a required key, possibly `undefined`**, on every render-path input, so a
   caller that forgets it does not compile (`packages/sdk-ui/src/domains/visualizations/components/chart/helpers/chart-builder-required.test.ts`).
3. **`dataOptions` must be a shared exported constant**, the same object in the builder and in
   `CHART_DATA_OPTIONS` (`built-in-definitions.data-options.test.ts`, `toBe`).
4. **Builder modules sit on the render path**: the ESLint render-path guard covers
   `restructured-charts/**`, so a builder may not import the by-chart-type table or a definition
   — see [Chart type registry](./chart-type-registry.md#invariants-and-traps).
5. `renderer.isReady` is required; pick `isRendererReady` unless the renderer never signals paint.

## Adding a chart type

Follow the `csdk-new-chart-type` skill (`.claude/skills/csdk-new-chart-type/SKILL.md`) and
[how-it-works.md](../../packages/sdk-ui/src/domains/visualizations/components/chart/restructured-charts/how-it-works.md).
Touch points the type system and tests enforce: `SupportedChartType` and each `Typed*` mapping;
the builder; `asChartBody(manifest, builder)` in `built-in-widgets/<key>/definition.tsx`;
`ChartPropsByChartType`; `CHART_DATA_OPTIONS` and `RESTRUCTURED_CHART_TYPES`; the test-local
`BUILDERS` in `built-in-definitions.data-options.test.ts`.

## Related

- [Render pipeline](./render-pipeline.md) - the helpers that consume each part
- [Chart type registry](./chart-type-registry.md) - the by-chart-type tables off the render path
- [Chart component and chart bodies](./chart-component.md) - where the builder enters
