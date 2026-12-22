---
type: System
title: sdk-ui charts overview
description: Map of the sdk-ui chart area — the public Chart and typed chart components, the chart bodies widget definitions render, the render pipeline, and the restructured chart architecture that builds fourteen chart types from one ChartBuilder each.
resource: packages/sdk-ui/src/domains/visualizations/components/chart
tags: [sdk-ui, charts, visualizations, overview]
---

## Purpose

`packages/sdk-ui/src/domains/visualizations/components/chart` turns data options, style options
and a data source into a drawn chart. Two callers reach it: an app that renders `Chart` or a
typed chart (`LineChart`, …), and a widget host that renders the body of a chart widget
definition. Both end in the same body, which renders `RegularChart` (or `AdvancedChart` for
trend and forecast). For a built chart type the body also hands over the type's `ChartBuilder`,
and the helpers use it to translate data options, load data, prepare chart data and design
options, and pick a renderer. A trend or forecast measure is the exception: data and drawing
then take the legacy path, while the builder still supplies design options and readiness
(invariant 3). A legacy chart type has no builder: the same helpers fall back to
the core processors and the legacy renderers in the table below.

## Chart types: built vs legacy

`ChartType` (`packages/sdk-ui/src/types.ts#ChartType`) minus `table` is the set of chart types
with a shared chart body (`chart-body.tsx#SharedBodyChartType`). It splits in two:

| Kind                                                        | Chart types                                                                                                                                     | Drawn by                                                                                                                                                                                                                                                                                                            |
| ----------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Built: one `ChartBuilder` each (`RESTRUCTURED_CHART_TYPES`) | `areamap`, `area`, `column`, `bar`, `line`, `polar`, `streamgraph`, `pie`, `funnel`, `treemap`, `sunburst`, `calendar-heatmap`, `sankey`, `kpi` | the builder's `renderer.ChartRendererComponent`; with a trend or forecast measure, the legacy path (invariant 3)                                                                                                                                                                                                    |
| Legacy: no builder                                          | `scatter`, `boxplot`, `arearange`, `indicator`, `scattermap`                                                                                    | `components/sisense-chart/sisense-chart.tsx#SisenseChart`, `components/indicator-canvas/indicator-canvas.tsx#IndicatorCanvas`, `components/scattermap/scattermap.tsx#Scattermap`, fed by the processors under `packages/sdk-ui/src/domains/visualizations/core` (`chart-data-processor`, `chart-options-processor`) |

The list is `restructured-charts/restructured-chart-types.ts#RESTRUCTURED_CHART_TYPES`. The
legacy renderers and the core processors are outside this bundle. They are named here so that a
reader knows where the builder path stops.

## Module map

| Concept doc                                              | Source                                                                                                             | Covers                                                                                                        |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| [Chart component and chart bodies](./chart-component.md) | `chart.tsx`, `chart-body.tsx`, `helpers/is-advanced-chart.ts`                                                      | `Chart`, `asChartBody`, `ChartPropsByChartType`, the advanced vs regular branch, the `'Chart'` component name |
| [ChartBuilder contract](./chart-builder.md)              | `restructured-charts/types.ts`, `restructured-charts/helpers`                                                      | `ChartBuilder<CT>`, `SupportedChartType`, typed mappings, `loadDataBySingleQuery`, readiness predicates       |
| [Chart type registry](./chart-type-registry.md)          | `restructured-charts/restructured-chart-types.ts`, `#CHART_DATA_OPTIONS`, `helpers/use-translated-data-options.ts` | the by-chart-type tables, `getTranslatedDataOptions` for runtime readers, the render-path import guard        |
| [Render pipeline](./render-pipeline.md)                  | `helpers/`, `components/regular-chart/regular-chart.tsx#RegularChart`                                              | data loading, data preparation, `useSyncedData`, renderer props, callback order, `onReady`                    |
| [Highcharts-based charts](./highcharts-based-charts.md)  | `restructured-charts/highchart-based-charts/`                                                                      | `HighchartsOptionsBuilder`, `buildHighchartsOptions`, the shared Highcharts renderer, chart families          |
| [Cartesian charts](./cartesian-charts.md)                | `highchart-based-charts/cartesians/`                                                                               | line, polar, column, bar, area, streamgraph                                                                   |
| [Categorical charts](./categorical-charts.md)            | `highchart-based-charts/categoricals/`                                                                             | pie, funnel, treemap, sunburst                                                                                |
| [Calendar heatmap chart](./calendar-heatmap-chart.md)    | `highchart-based-charts/calendar-heatmap-chart/`                                                                   | per-month charts, pagination, split vs continuous options                                                     |
| [Sankey chart](./sankey-chart.md)                        | `highchart-based-charts/sankey-chart/`                                                                             | stages, links, the too-many-stages alert                                                                      |
| [KPI chart](./kpi-chart.md)                              | `restructured-charts/kpi-chart/`                                                                                   | the only builder that overrides `loadData`; a React card renderer; vs legacy `indicator`                      |
| [Areamap chart](./areamap-chart.md)                      | `restructured-charts/areamap-chart/`                                                                               | Leaflet renderer, GeoJSON loading, data-only readiness; vs legacy `scattermap`                                |

Paths in the Source column are relative to the doc's `resource`.

## Public-API levels

- `@public`, from the main entry (`packages/sdk-ui/src/public-api/public.ts`): `Chart`
  (`public.ts#Chart`) and the 19 typed charts (`LineChart`, `ColumnChart`, …, `KpiChart`), with
  their props, data-option and style-option types.
- `@alpha`: `HighchartsOptions` and `isHighchartsOptions` (`packages/sdk-ui/src/public-api/alpha.ts`),
  and `CalendarHeatmapChartEventProps`.
- On no entry, so no release tag: `asChartBody`, `ChartPropsByChartType`, `ChartBuilder`,
  `SupportedChartType`, `RESTRUCTURED_CHART_TYPES`, `CHART_DATA_OPTIONS`,
  `isRestructuredChartType`, `getTranslatedDataOptions`, every render-pipeline helper and every
  per-type builder.

## Cross-cutting invariants

1. **The render path never resolves a builder by chart type.** A definition module passes the
   builder to `asChartBody(manifest, builder)`, and the body hands it down. Each helper takes
   `chartBuilder` as a required key that may be `undefined`. Enforced by the `asChartBody`
   overloads, `helpers/chart-builder-required.test.ts`, and an ESLint guard on the render path.
   See [chart type registry](./chart-type-registry.md) and [render pipeline](./render-pipeline.md).
2. **Four lists are one set:** `SupportedChartType`, `RESTRUCTURED_CHART_TYPES`, the keys of
   `CHART_DATA_OPTIONS`, and the chart types whose body is built with a builder. Each table
   entry is the very object its builder holds. Pinned by `restructured-charts/utils.test.ts` and
   `built-in-definitions.data-options.test.ts`. See [chart type registry](./chart-type-registry.md).
3. **Trend and forecast measures bypass the builder for data and drawing only.** They send
   even a built chart type through legacy translation, loading, chart data and renderer
   (`AdvancedChart`), while design options and `onReady` still use the builder. See
   [render pipeline](./render-pipeline.md) and [chart component](./chart-component.md).
4. **Every chart failure is reported as `'Chart'`,** whichever path drew it, because the body's
   own error boundary catches first. See [chart component](./chart-component.md).
5. **`onReady` fires only for the fourteen built chart types.** It fires on a rising edge of
   `renderer.isReady`: `isRendererReady` waits for a paint signal, and `isRendererDataReady`
   (used only by areamap) waits for data alone. A failed query never fires it. See
   [render pipeline](./render-pipeline.md) and [areamap](./areamap-chart.md).
6. **Data is cached per chart family.** Switching chart type within a family keeps the old data
   visible, while switching family shows the skeleton. Funnel is its own family. See
   [render pipeline](./render-pipeline.md).
7. **Not every Highcharts builder uses the shared renderer.** Calendar heatmap builds options
   per month itself, and KPI's sparkline uses `HighchartsReact` inside a React card. Features
   added to `createHighchartsBasedChartRenderer` do not reach them. See
   [Highcharts-based charts](./highcharts-based-charts.md).
8. **Style defaults have one copy**, in `domains/widgets/built-in-widgets/<key>/style-defaults.ts`,
   which a builder's `getDefaultStyleOptions` clones. Calendar heatmap and areamap instead apply
   their defaults inside the design-option translator. See
   [built-in widgets](../sdk-ui-widgets/built-in-widgets.md).
9. **Data-limit alerts are untranslated English.** The cartesian and categorical builders build
   them with `seriesSliceWarning` and `categoriesSliceWarning`
   (`packages/sdk-ui/src/shared/utils/data-limit-warning.ts`), not with i18n keys. Sankey's
   alert is the exception, with its own key. See [cartesian charts](./cartesian-charts.md) and
   [sankey](./sankey-chart.md).

## Known traps

- `RegularChart` passes `filters` to `helpers/use-chart-renderer-props.ts#useChartRendererProps`,
  which drops them. As a result, `Scattermap`'s details query runs with its default `filters = []`
  for the chart filters: it still applies the location's own member filters, but never the chart's. See [render pipeline](./render-pipeline.md).
- The in-repo write-ups `restructured-charts/how-it-works.md` and
  `restructured-charts/highchart-based-charts/how-it-works.md` predate `renderer.isReady`,
  `getDefaultStyleOptions` and most of today's Highcharts chart types. Where they disagree with
  the concept docs here, the concept docs follow the code.

## Related

- [Chart widget](../sdk-ui-widgets/chart-widget.md) - the widget that hosts a chart body
- [Widget definition registry](../sdk-ui-widgets/widget-definitions.md) - where chart bodies are registered
- [Built-in widgets](../sdk-ui-widgets/built-in-widgets.md) - manifests, style defaults, adding a widget type
- [Architecture overview](../architecture/overview.md) - package layering
