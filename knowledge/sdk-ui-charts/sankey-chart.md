---
type: Module
title: Sankey chart
description: The sankey ChartBuilder, which aggregates one multi-category query into stage-to-stage links on the client and draws them through the shared Highcharts renderer.
resource: packages/sdk-ui/src/domains/visualizations/components/chart/restructured-charts/highchart-based-charts/sankey-chart
tags: [sdk-ui, charts, sankey, highcharts, builder]
---

## Purpose

Draws flows between the members of two or more category columns as links whose width is a
measure. One query returns every category plus the measure; the builder sums rows into links
between each adjacent pair of stages. It renders through `createHighchartsBasedChartRenderer`,
so the options pipeline is the shared one: [Highcharts-based charts](highcharts-based-charts.md).

## Entry point

Paths are relative to the `resource` directory.

| What             | Where                                                                                                                                                                                         |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Builder          | `sankey-chart-builder.ts#sankeyChartBuilder` (on no entry)                                                                                                                                    |
| Data options     | `data-options/index.ts#dataOptionsTranslators`, filed as `sankey` in `CHART_DATA_OPTIONS` ([registry](chart-type-registry.md))                                                                |
| Chart data       | `data/index.ts#dataTranslators` (`getSankeyChartData`), `#SANKEY_LINKS_LIMIT`; shape in `types.ts#SankeyChartData`                                                                            |
| Design options   | `design-options/index.ts#designOptionsTranslators`; defaults `SANKEY_STYLE_DEFAULTS` in `packages/sdk-ui/src/domains/widgets/built-in-widgets/sankey/style-defaults.ts#SANKEY_STYLE_DEFAULTS` |
| Options builder  | `highchart-options/highcharts-options-builder.ts#sankeyHighchartsOptionsBuilder`                                                                                                              |
| Alerts           | `alerts/index.ts#getSankeyChartAlerts`                                                                                                                                                        |
| Node colours     | `sankey-node-colors.ts#getSankeyNodeColorFromMap`                                                                                                                                             |
| Body             | `packages/sdk-ui/src/domains/widgets/built-in-widgets/sankey/definition.tsx#SankeyChartBody`                                                                                                  |
| Public component | `SankeyChart` (@public, `packages/sdk-ui/src/public-api/public.ts#SankeyChart`); `SankeyChartDataOptions`, `SankeyStyleOptions` @public                                                       |

## Contract

### Builder parts

| Part                     | Value                                                                                                                                                                                                                                            |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `loadData`               | `loadDataBySingleQuery` — no override                                                                                                                                                                                                            |
| Renderer                 | `createHighchartsBasedChartRenderer({ highchartsOptionsBuilder, getAlerts })`                                                                                                                                                                    |
| `isCorrectRendererProps` | shared `isHighchartsBasedChartRendererProps`                                                                                                                                                                                                     |
| `isReady`                | `isRendererReady`                                                                                                                                                                                                                                |
| `getDefaultStyleOptions` | deep copy of `SANKEY_STYLE_DEFAULTS`; replaces the common defaults for this type (`packages/sdk-ui/src/domains/visualizations/core/chart-options-processor/style-to-design-options-translator/prepare-design-options.ts#getDefaultStyleOptions`) |

### Data options

```text
public    { category: (Column | CalculatedColumn | StyledColumn)[];  value: MeasureColumn | CalculatedMeasureColumn | StyledMeasureColumn;
            seriesToColorMap?: ValueToColorMap | MultiColumnValueToColorMap }
internal  { category: StyledColumn[];  value: StyledMeasureColumn;  seriesToColorMap?: … }
```

- Public guard (`data-options/index.ts#isCorrectDataOptions`): `category` is an array of at least
  two objects, `value` is a single object, and `breakBy` is absent (rejects cartesian shapes). The
  internal guard does not require two categories.
- Widget slots (`packages/sdk-ui/src/domains/widgets/built-in-widgets/sankey/manifest.ts#sankey`):

```text
category   Nodes   dimension  minItems: 2
value      Value   measure    minItems: 1, maxItems: 1
```

### Chart data (`data/index.ts#getSankeyChartData`)

- Node id: `` `${stageIndex}__${displayValue}` `` — the same member in two stages is two nodes.
- Link weight: sum over rows per adjacent `(from, to)` pair; negative or non-numeric values count
  as `0`; a row with an empty category is skipped.
- `blur` is set on every node only while some cell carries highlight state; one unblurred row
  unblurs the node.
- Links beyond `SANKEY_LINKS_LIMIT` (`1000`) are dropped in stage order;
  `totalLinksBeforeTruncation` then holds the original count.

### Highcharts options (`highchart-options/highcharts-options-builder.ts#sankeyHighchartsOptionsBuilder`)

```text
chart.type: 'sankey'        series[0].type: 'sankey'     inverted: orientation === 'vertical'
turboThreshold: 0           xAxis / yAxis: undefined     blurred link / node opacity: 0.1
```

Node colour order (`#resolveSankeyNodeColor`): explicit node colour → `seriesToColorMap` → palette
slot by first appearance of the display name.

### Style defaults (`SANKEY_STYLE_DEFAULTS`)

```text
orientation: 'horizontal'  nodeAlignment: 'top'  curveFactor: 0.33  linkOpacity: 0.5
nodeWidth: 20  nodePadding: 10  minLinkWidth: 1  legend: { enabled: false }
```

### Alerts

```text
chart.sankey.alerts.tooManyStages    (stageCount > 6; params stageCount, softLimit)
```

Truncation adds no alert; it logs `Sankey chart: query returned N links; only the first 1000 are displayed.`

## Invariants and traps

1. Keep the stage prefix in node ids: without it Highcharts merges equal members of different
   stages and draws cross-stage links. Parsers of the id (`sankey-node-colors.ts#parseSankeyNodeColumnIndex`)
   rely on the `__` separator.
2. Palette slots are reserved for every node, coloured or not, so recolouring one node never
   shifts the others (`highchart-options/highcharts-options-builder.ts#resolveSankeyNodeColor`). Covered by `highcharts-options-builder.test.ts`.
3. A clicked node maps to the category of its Highcharts `point.column` and its stored raw value
   (`packages/sdk-ui/src/domains/visualizations/core/chart-options-processor/data-points.ts#getSankeyDataPoint`);
   the node's `custom.rawValue` must stay set for member filters to be exact.
4. `getAxes` must return `undefined` axes, or Highcharts throws error #18; `turboThreshold: 0`
   avoids error #15 for object points.
5. The Highcharts sankey module is registered once in
   `packages/sdk-ui/src/domains/visualizations/core/highcharts-overrides.ts#HighchartsSankey`.
6. An empty result is `links.length === 0`
   (`packages/sdk-ui/src/domains/visualizations/components/chart/components/regular-chart/has-no-results.ts#hasNoResults`).
7. The style defaults have one copy, in the widget's directory; the builder imports it from
   there rather than holding its own.

## Related

- [Highcharts-based charts](highcharts-based-charts.md) - the shared renderer and options pipeline
- [ChartBuilder contract](chart-builder.md) - the four builder parts
- [Built-in widgets](../sdk-ui-widgets/built-in-widgets.md) - the `sankey` manifest and definition
