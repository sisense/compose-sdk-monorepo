# sdk-ui charts

Descriptive map of `packages/sdk-ui/src/domains/visualizations/components/chart` — the `Chart`
component, the chart bodies that widget definitions render, the helpers that drive a chart from
data options to a renderer, and the restructured chart architecture: one `ChartBuilder` per chart
type. One concept doc per subsystem or chart family; start with the overview.

## Orientation

- [Charts overview](overview.md) - Area purpose, module map, built vs legacy chart types, public-API levels, cross-cutting invariants.

## Shell and contract

- [Chart component and chart bodies](chart-component.md) - `Chart`, `asChartBody`, `ChartPropsByChartType`, the advanced vs regular branch.
- [ChartBuilder contract](chart-builder.md) - `ChartBuilder<CT>`, `SupportedChartType`, the typed data, style and renderer mappings.
- [Chart type registry](chart-type-registry.md) - `RESTRUCTURED_CHART_TYPES`, `CHART_DATA_OPTIONS`, `isRestructuredChartType`, `getTranslatedDataOptions`, the render-path import guard.
- [Render pipeline](render-pipeline.md) - The chart helpers: data loading, data preparation, synced data, renderer props, on-ready and readiness.

## Chart families

- [Highcharts-based charts](highcharts-based-charts.md) - `HighchartsOptionsBuilder`, the options pipeline, the shared Highcharts renderer, chart families.
- [Cartesian charts](cartesian-charts.md) - Line, polar, column, bar, area and streamgraph builders and their shared helpers.
- [Categorical charts](categorical-charts.md) - Pie, funnel, treemap and sunburst builders and their shared helpers.
- [Calendar heatmap chart](calendar-heatmap-chart.md) - The calendar-heatmap builder, its pagination and options builder.
- [Sankey chart](sankey-chart.md) - The sankey builder, its data shape and options.
- [KPI chart](kpi-chart.md) - The kpi builder and its non-Highcharts renderer.
- [Areamap chart](areamap-chart.md) - The areamap builder and its map renderer.
