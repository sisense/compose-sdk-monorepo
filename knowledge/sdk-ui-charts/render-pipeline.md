---
type: Module
title: Chart render pipeline
description: The chart helpers `RegularChart` runs between receiving a chart type's builder and drawing the chart — data-options translation, data loading and syncing, design options, chart data, renderer props and `onReady` readiness — each with its builder call and its legacy fallback.
resource: packages/sdk-ui/src/domains/visualizations/components/chart
tags: [sdk-ui, charts, pipeline, hooks]
---

## Purpose

`RegularChart` turns the public props of one non-tabular chart plus the `chartBuilder` its chart
body closes over into a drawn chart. Every step is a helper under `helpers/` that takes the
builder as an argument and branches on it: a builder (and no trend or forecast) means the
restructured path, `undefined` means the legacy core processors. No helper resolves a builder by
chart type. How the builder reaches `RegularChart` (`asChartBody`, `AdvancedChart`) is in
[Chart component](./chart-component.md); the builder contract itself is in
[ChartBuilder contract](./chart-builder.md).

## Entry point

Paths are relative to `packages/sdk-ui/src/domains/visualizations/components/chart/`. Every symbol
below is on no entry and carries no release tag; the consumer-facing callbacks they wire
(`onDataReady`, `onBeforeRender`, `onDataPoint*`) are props of the @public chart components, and
`onReady` is an @internal member of `BaseChartEventProps` (`packages/sdk-ui/src/props.tsx#BaseChartEventProps`).

| What              | Where                                                                                                                                                            |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Orchestrator      | `RegularChart` `components/regular-chart/regular-chart.tsx#RegularChart`, props `#ChartRenderProps`                                                              |
| Empty-state check | `hasNoResults` `components/regular-chart/has-no-results.ts#hasNoResults`                                                                                         |
| Renderer props    | `ChartRendererProps` `types.ts#ChartRendererProps`; built by `helpers/use-chart-renderer-props.ts#useChartRendererProps`                                         |
| Readiness         | `useChartOnReady` `helpers/use-chart-on-ready.ts#useChartOnReady`; predicates `restructured-charts/helpers/readiness.ts#isRendererReady`, `#isRendererDataReady` |
| Context gate      | `shouldSkipSisenseContextWaiting` `helpers/should-skip-sisense-context-waiting.ts#shouldSkipSisenseContextWaiting`                                               |
| Chart family      | `deriveChartFamily` `helpers/derive-chart-family.ts#deriveChartFamily`                                                                                           |

## Contract

### Pipeline (in `RegularChart` hook order)

| #   | Step                   | Helper                                                                                                                                                           | Builder call                                                                                                                                                                                 | Legacy fallback (no builder; with trend/forecast, every step but 4 and 6)                                                                                                                                |
| --- | ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0   | Route trend/forecast   | `restructured-charts/utils.ts#hasForecastOrTrend`                                                                                                                | —                                                                                                                                                                                            | `true` sends steps 1–3, 5 and 8 to the legacy branch; steps 4 and 6 still use the builder when there is one                                                                                              |
| 1   | Translate data options | `helpers/translate-data-options.ts#useTranslatedDataOptions` → `#translateDataOptionsWith`                                                                       | `dataOptions.isCorrectDataOptions`, `translateDataOptionsToInternal`, `getAttributes`, `getMeasures`                                                                                         | `packages/sdk-ui/src/domains/visualizations/core/chart-data-options/get-translated-data-options.ts#getTranslatedDataOptions`                                                                             |
| 2   | Pick the loader        | `helpers/get-load-data-function.ts#getLoadDataFunction`                                                                                                          | `data.loadData`                                                                                                                                                                              | `#loadDataForBoxplotChart` for `boxplot`, else `#loadDataForRegularChart`                                                                                                                                |
| 3   | Load and sync          | `helpers/use-synced-data.ts#useSyncedData`                                                                                                                       | (runs the loader of step 2)                                                                                                                                                                  | same                                                                                                                                                                                                     |
| 4   | Design options         | `packages/sdk-ui/src/domains/visualizations/core/chart-options-processor/style-to-design-options-translator/prepare-design-options.ts#prepareChartDesignOptions` | `designOptions.translateLegacyStyleOptionsToModern?`, `getDefaultStyleOptions?`, `isCorrectStyleOptions`, `dataOptions.isCorrectDataOptionsInternal`, `translateStyleOptionsToDesignOptions` | `packages/sdk-ui/src/domains/visualizations/core/chart-options-processor/style-to-design-options-translator/translate-style-to-design-options.ts#translateStyleOptionsToDesignOptions` (no builder only) |
| 5   | Chart data             | `helpers/use-chart-data-preparation.ts#useChartDataPreparation` → `#getChartData`                                                                                | `dataOptions.isCorrectDataOptionsInternal`, `data.getChartData`                                                                                                                              | `packages/sdk-ui/src/domains/visualizations/core/chart-data/chart-data-service.ts#chartDataService`                                                                                                      |
| 6   | Readiness              | `helpers/use-chart-on-ready.ts#useChartOnReady`                                                                                                                  | `renderer.isReady`                                                                                                                                                                           | none (no builder only): no paint handler, `onReady` never fires                                                                                                                                          |
| 7   | Renderer props         | `helpers/use-chart-renderer-props.ts#useChartRendererProps`                                                                                                      | —                                                                                                                                                                                            | —                                                                                                                                                                                                        |
| 8   | Draw                   | `components/regular-chart/regular-chart.tsx#renderChartWithSize`                                                                                                 | `renderer.isCorrectRendererProps`, `renderer.ChartRendererComponent`                                                                                                                         | `SisenseChart` (scatter, boxplot, arearange), `Scattermap`, `IndicatorCanvas`                                                                                                                            |

Step 5 builds the data table with `createDataTableFromData`
(`packages/sdk-ui/src/domains/visualizations/core/chart-data-processor/table-creators.ts#createDataTableFromData`);
explicit `Data` is also grouped and aggregated (not filtered) by
`packages/sdk-ui/src/domains/visualizations/core/chart-data/filter-and-aggregate-chart-data.ts#filterAndAggregateChartData`.
The legacy Highcharts path draws in `components/sisense-chart/sisense-chart.tsx#SisenseChart`, which
calls `packages/sdk-ui/src/domains/visualizations/core/chart-options-processor/chart-options-service.ts#highchartsOptionsService`.
The builder path for Highcharts types is in [Highcharts-based charts](./highcharts-based-charts.md).

### Draw decision (`#renderChartWithSize`, first match wins)

1. `hasNoResults(chartType, chartData)` or no attributes and no measures → `NoResultsOverlay`.
2. No renderer props (no internal data options or no design options) → `null`.
3. No chart data yet and loading → `VisualizationLoadingIndicator` (skeleton from the widget metadata).
4. Otherwise the renderer inside `VisualizationLoadingOverlay` (`isVisible={isLoading}`, `isRefresh={!!chartData}`).

### `useSyncedData`

- Data source: runs `loadData` in an effect with `count: app.settings.queryLimit`, then
  `applyDateFormats` (`packages/sdk-ui/src/domains/query-execution/core/query-result-date-formatting.ts#applyDateFormats`).
  A rejected query is rethrown during render through `useSetError` → error boundary.
- Explicit `Data`: `validateDataOptionsAgainstData`, then `applyDateFormats`; no request.
- Re-queries only when the query changes: data set, options, filters and highlights each pass
  through `helpers/use-synced-data.ts#useQueryStable` with a content comparator (`#isDataSetChanged`, `#isDeepChanged`,
  `#isFilterQueryChanged`); `refreshCounter`, `chartType`, `app` and `enabled` are plain deps.
- Results are stored per chart family (`helpers/use-synced-data.ts#chartDataOptionsFamily`: `deriveChartFamily`, with
  `funnel` split out). The returned `dataOptions` are the ones the data was loaded for.

### Callback order (pinned by `helpers/use-synced-data.chart-callbacks.test.tsx`)

```text
firstLoad:   onDataReady, onBeforeRender, onReady
queryChange: onBeforeRender, onDataReady, onBeforeRender, onReady
refresh:     onBeforeRender, onDataReady, onBeforeRender, onReady
```

`onDataReady` runs inside the step-5 memo and must return `Data`, else:

```text
errors.incorrectOnDataReadyHandler  → "'onDataReady' handler must return a valid data object"
errors.optionsTranslation.invalidStyleOptions         (step 4, builder path)
errors.optionsTranslation.invalidInternalDataOptions  (step 4, builder path)
Incorrect data options                                (step 1, plain Error)
Incorrect internal data options for restructured chart (step 5, plain Error)
```

### Readiness (`useChartOnReady`)

Fires the consumer `onReady` on each rising edge of `chartBuilder.renderer.isReady(state)`, where
`state` is `ChartReadinessState` (`restructured-charts/types.ts#ChartReadinessState`): `chartType`,
`isLoading`, `rendererPainted`, `hasNoDimensions`, `chartData`. It returns `onRendererReady`, the
paint handler passed to the renderer as `ChartRendererProps.onReady`; `undefined` without a builder.

| Predicate                                                  | Ready when                                                                          | Used by                   |
| ---------------------------------------------------------- | ----------------------------------------------------------------------------------- | ------------------------- |
| `restructured-charts/helpers/readiness.ts#isRendererReady` | not loading and painted, or settled on the empty overlay                            | every builder but areamap |
| `#isRendererDataReady`                                     | not loading and (chart data present or settled on the empty overlay); ignores paint | areamap                   |

## How it connects

- Caller: `asChartBody` renders `RegularChart` directly or through `AdvancedChart`
  (`components/advanced-chart/advanced-chart.tsx#AdvancedChart`), which re-renders it with
  filtered data options — see [Chart component](./chart-component.md).
- `shouldSkipSisenseContextWaiting` is the `asSisenseComponent` gate of `asChartBody` and of each
  typed chart component: complete `Data` renders without waiting for the Sisense context.
- `deriveChartFamily` is also read by `packages/sdk-ui/src/modules/analytics-composer/query/query-translator.ts#deriveChartFamily`.
- Runtime readers that have only a chart type translate with `getTranslatedDataOptions`, not this
  path — see [Chart type registry](./chart-type-registry.md).

## Invariants and traps

1. Every render-path input takes `chartBuilder` as a required key, possibly `undefined`, so a
   forgotten builder does not compile (`helpers/chart-builder-required.test.ts`).
2. The render path never imports `CHART_DATA_OPTIONS` or `getTranslatedDataOptions`; an ESLint
   guard enforces it — see [Chart type registry](./chart-type-registry.md).
3. Trend/forecast routing is not uniform: steps 1, 2, 5 and 8 fall back to legacy, but step 4
   (`prepareChartDesignOptions`) and step 6 still use the builder when one is present.
4. Step 5 keys its memo on the synced `dataOptions` from `useSyncedData`, never on step 1's
   output: only that pair describes the same result.
5. `onRendererReady` keeps one identity for the chart's life (refs moved in
   `helpers/use-chart-on-ready.ts#useBeforeLayoutEffect`); a new identity would rebuild Highcharts options and force a
   `chart.update()` (`helpers/use-chart-on-ready.test.ts`).
6. A loading phase clears `rendererPainted`, so an empty → empty refetch still yields a rising
   edge. A failed query never fires `onReady` (`components/regular-chart/regular-chart.readiness.test.tsx`).
7. `useChartRendererProps` receives `filters` but does not forward them, and `ChartRendererProps`
   has no `filters` key: `Scattermap`'s tooltip query runs with its default `filters = []` for the
   chart filters. `useTooltipHandler` still merges in the location's own member filters
   (`components/scattermap/hooks/use-tooltip-handler.tsx#useTooltipHandler`), so the query is
   filtered to the location but ignores the chart's filters.
8. Switching chart type within one family keeps the previous family's data visible until the new
   query lands; switching family shows the loading skeleton.

## Related

- [Charts overview](./overview.md) - area map and the built vs legacy split
- [ChartBuilder contract](./chart-builder.md) - the methods each step calls
- [Highcharts-based charts](./highcharts-based-charts.md) - what step 8 draws for 12 chart types
- [ChartWidget](../sdk-ui-widgets/chart-widget.md) - the host that chains `onBeforeRender` and passes `refreshCounter`
