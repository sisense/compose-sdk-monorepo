---
type: Module
title: Highcharts-based charts
description: The shared infrastructure of the twelve restructured chart types drawn with Highcharts — the `HighchartsOptionsBuilder` contract and its build context, the `buildHighchartsOptions` pipeline, the renderer factory that every builder except calendar heatmap plugs into its renderer slot, and the `HighchartsRenderer` wrapper around Highcharts itself.
resource: packages/sdk-ui/src/domains/visualizations/components/chart/restructured-charts/highchart-based-charts
tags: [sdk-ui, charts, highcharts, renderer]
---

## Purpose

A Highcharts-based chart type supplies a `HighchartsOptionsBuilder` and an alerts function; a
shared factory turns them into the component that fills the `renderer.ChartRendererComponent`
slot of its [`ChartBuilder`](./chart-builder.md). Calendar heatmap is the exception: it fills
the slot with its own `CalendarHeatmap` (Invariants 4). Per-type options live in the family docs under
Related; the how-to is `packages/sdk-ui/src/domains/visualizations/components/chart/restructured-charts/highchart-based-charts/how-it-works.md` (partly stale, see Invariants).

## Entry point

Paths are relative to `resource`; `core/` is `packages/sdk-ui/src/domains/visualizations/core/`.
Every symbol here is on no entry and has no release tag. Caller-facing types: `HighchartsOptions` and
`isHighchartsOptions` are @alpha (`packages/sdk-ui/src/public-api/alpha.ts#HighchartsOptions`),
`BeforeRenderHandler` is @public (`packages/sdk-ui/src/public-api/public.ts#BeforeRenderHandler`).

| What               | Where                                                                                                                                                                                                                       |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Chart type union   | `HighchartBasedChartTypes` — `types.ts#HighchartBasedChartTypes`                                                                                                                                                            |
| Options builder    | `HighchartsOptionsBuilder<CT>` `types.ts#HighchartsOptionsBuilder`, `#BuildContext`                                                                                                                                         |
| Options pipeline   | `buildHighchartsOptions` `highcharts-based-chart-renderer/build-highchart-options.ts#buildHighchartsOptions`, `#withUserCustomizations`                                                                                     |
| Renderer factory   | `createHighchartsBasedChartRenderer` `highcharts-based-chart-renderer/highcharts-based-chart-renderer.tsx#createHighchartsBasedChartRenderer`, `#HighchartsBasedChartRendererProps`, `#isHighchartsBasedChartRendererProps` |
| App settings       | `useExtraConfig` — `highcharts-based-chart-renderer/use-extra-config.ts#useExtraConfig`                                                                                                                                     |
| Type check         | `isHighchartsBasedChart` — `highcharts-based-chart-renderer/utils.ts#isHighchartsBasedChart`                                                                                                                                |
| Highcharts wrapper | `HighchartsRenderer` — `packages/sdk-ui/src/domains/visualizations/core/highcharts-renderer.tsx#HighchartsRenderer`                                                                                                         |
| Paint hook-up      | `applyOnReadyToHighchartsOptions` — `packages/sdk-ui/src/domains/visualizations/core/apply-on-ready-to-highcharts-options.ts#applyOnReadyToHighchartsOptions`                                                               |

## Contract

### Options builder and build context (`types.ts`)

`HighchartsOptionsBuilder<CT>` has seven getters, each `(ctx: BuildContext<CT>) => …`:
`getChart`, `getSeries`, `getLegend`, `getPlotOptions`, `getTooltip` return that section of
`HighchartsOptionsInternal`; `getAxes` returns `{ xAxis, yAxis }`; `getExtras` returns
`Partial<HighchartsOptionsInternal>`. The context, verbatim:

```ts
export type BuildContext<CT extends HighchartBasedChartTypes> = {
  chartData: TypedChartData<CT>;
  dataOptions: TypedDataOptionsInternal<CT>;
  designOptions: TypedDesignOptions<CT>;
  extraConfig: {
    translate: TFunction;
    themeSettings: CompleteThemeSettingsInternal;
    dateFormatter: (date: Date, format: string, timeZone?: string) => string;
    accessibilityEnabled: boolean;
    defaultNumberFormattingEnabled: boolean;
  };
};
```

`useExtraConfig` fills `extraConfig` from i18n, theme, `useDateFormatter` and app settings
(`accessibilityConfig.enabled` default `false`, `chartConfig.defaultNumberFormatting.enabled` default `true`).

### Options pipeline (`buildHighchartsOptions`)

```text
{ chart: getChart, series: getSeries, ...getAxes, legend: getLegend,
  plotOptions: getPlotOptions, tooltip: getTooltip, ...getExtras }      (each called with ctx)
→ withCommonHighchartsOptions(themeSettings, accessibilityEnabled)   core/chart-options-processor/common-highcharts-option-service.ts
→ withEventHandlers(dataOptions, dataPointsEventHandlers)            core/chart-options-processor/apply-event-handlers.ts
→ withThemeOptions(themeSettings)                                    core/chart-options-processor/theme-option-service.ts
→ withUserCustomizations(onBeforeRender)                             onBeforeRender's return value replaces the options
```

`getExtras` is spread last, so it can override any section above it.

### Plugging into the renderer slot (every builder but calendar-heatmap)

```ts
renderer: {
  ChartRendererComponent: createHighchartsBasedChartRenderer({
    highchartsOptionsBuilder: lineHighchartsOptionsBuilder,
    getAlerts: getCommonCartesianAlerts,
  }),
  isCorrectRendererProps: isHighchartsBasedChartRendererProps,
  isReady: isRendererReady,
},
```

(`cartesians/line-chart/line-chart-builder.tsx#lineChartBuilder`.) The factory's component,
`HighchartsBasedChartRenderer`, memoizes `buildHighchartsOptions`, overrides
`chart.width` / `chart.height` with the container `size`, and renders a `data-testid="chart-root"`
`role="img"` div labelled with i18n key `chart.visualization.label`, an `AlertBox` when
`getAlerts(ctx)` returns any, and `HighchartsRenderer` with the `onReady` paint signal.

### `HighchartsRenderer` (the wrapper around Highcharts)

- Renders `HighchartsReact` (`highcharts-react-official`) with `Highcharts` imported from
  `@sisense/sisense-charts`; importing the module runs `applyHighchartOverrides`
  (`packages/sdk-ui/src/domains/visualizations/core/highcharts-overrides.ts#applyHighchartOverrides`) once.
- Deep-clones `options` (Highcharts mutates its input), then wraps `chart.events.load` and
  `render` to call `onReady` after any existing handler.
- Sets `immutable` (re-init, not `chart.update()`) when axis type, navigator, chart type, category
  count, series count or length, or data-label colours change, or all highlight markers go away.
- Clears `chart.container.onclick` without point `click` / `contextmenu` handlers, so the parent gets the click.

### Families

| Directory                 | Chart types                                               | Type union (`*/types.ts`)                     | Doc                                                   |
| ------------------------- | --------------------------------------------------------- | --------------------------------------------- | ----------------------------------------------------- |
| `cartesians/`             | line, polar; `stackable/`: area, bar, column, streamgraph | `cartesians/types.ts#CartesianChartTypes`     | [Cartesian charts](./cartesian-charts.md)             |
| `categoricals/`           | pie, funnel, treemap, sunburst                            | `categoricals/types.ts#CategoricalChartTypes` | [Categorical charts](./categorical-charts.md)         |
| `calendar-heatmap-chart/` | calendar-heatmap                                          | —                                             | [Calendar heatmap chart](./calendar-heatmap-chart.md) |
| `sankey-chart/`           | sankey                                                    | —                                             | [Sankey chart](./sankey-chart.md)                     |

kpi and areamap are restructured but not Highcharts-based; scatter, boxplot and arearange draw
with Highcharts through the legacy `SisenseChart`. The runtime family string (`cartesian`,
`categorical`, …) is `deriveChartFamily`'s — see [Render pipeline](./render-pipeline.md).

## How it connects

- `RegularChart` renders `ChartRendererComponent` with `ChartRendererProps` plus `size`, and
  `onReady` set to `useChartOnReady`'s paint handler — see [Render pipeline](./render-pipeline.md).
- `SisenseChart` (`packages/sdk-ui/src/domains/visualizations/components/chart/components/sisense-chart/sisense-chart.tsx#SisenseChart`) runs the uncurried
  forms of the same steps (`applyCommonHighchartsOptions`, `applyEventHandlersToChart`,
  `applyThemeToChart`, then `onBeforeRender`) and draws through the same `HighchartsRenderer`.
- Cartesian options builders still take sections they have not ported from the legacy processor
  through `cartesians/helpers/highchart-options/get-legacy-cartesian-chart-options.tsx#getLegacyCartesianChartOptions`.

## Invariants and traps

1. `isHighchartsBasedChart` lists its chart types literally and must match
   `HighchartBasedChartTypes` and the Highcharts branch of `TypedChartRendererProps`
   (`packages/sdk-ui/src/domains/visualizations/components/chart/restructured-charts/types.ts#TypedChartRendererProps`) (enforced by intent only); a type missing from the list
   makes `isCorrectRendererProps` fail and `RegularChart` render `null` (it also fails on null `chartData`).
2. `onBeforeRender` runs last and its return value is the options: a handler that returns nothing
   blanks the chart. `ChartWidget` chains its own handlers in front of the caller's — see
   [ChartWidget](../sdk-ui-widgets/chart-widget.md).
3. The `onReady` paint handler sits inside the options; a new identity rebuilds them. Keep it
   stable (`useChartOnReady` does). `getAlerts` runs on every render, outside the memo: keep it cheap.
4. calendar-heatmap is the exception to the factory: its own `CalendarHeatmap`
   (`calendar-heatmap-chart/renderer/calendar-heatmap.tsx#CalendarHeatmap`) picks a split or
   continuous options builder by subtype (`calendar-heatmap-chart/highchart-options-builder/index.ts#getCalendarHeatmapHighchartsOptionsBuilder`),
   calls `buildHighchartsOptions` per month in `calendar-heatmap-chart/renderer/hooks/use-calendar-heatmap-chart-options.ts#useCalendarHeatmapChartOptions`,
   and attaches `onReady` to the first renderable month chart only.
5. `how-it-works.md` here is stale: four chart types, no `defaultNumberFormattingEnabled` or
   `isReady`, a renderer barrel and a "chart builder factory" step that do not exist.

## Related

- [ChartBuilder contract](./chart-builder.md) - the renderer slot this fills
- [Render pipeline](./render-pipeline.md) - what feeds the renderer its props and `onReady`
- [Cartesian charts](./cartesian-charts.md), [Categorical charts](./categorical-charts.md), [Calendar heatmap chart](./calendar-heatmap-chart.md), [Sankey chart](./sankey-chart.md) - per-family options builders
