---
type: Component
title: Chart component and chart bodies
description: The public `Chart` facade that resolves its chart type's body in the widget registry, the `asChartBody` factory every chart widget definition builds its body with, the typed public charts that render that body directly, and the advanced vs regular branch inside the body.
resource: packages/sdk-ui/src/domains/visualizations/components/chart
tags: [sdk-ui, charts, component, chart-body]
---

## Purpose

Every chart in sdk-ui is drawn by one **shared chart body** per chart type. `asChartBody` builds it
from the chart type's manifest (and, for the 14 restructured types, its `ChartBuilder`). Three
callers render the same body: the widget host (`ChartWidget`), the public `Chart` (through the
registry) and the typed public chart of that type (`LineChart`, …, imported directly).

## Entry point

Paths are relative to `packages/sdk-ui/src/domains/visualizations/components/chart/`.

| What                 | Where                                                                                                                                                                                                                                                                                                                       | Level / entry                                                 |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| Facade               | `Chart` — `packages/sdk-ui/src/domains/visualizations/components/chart/chart.tsx#Chart`; lookup in `#ChartFromRegistry`                                                                                                                                                                                                     | @public, `packages/sdk-ui/src/public-api/public.ts#Chart`     |
| Body factory         | `asChartBody` (two overloads + implementation) — `packages/sdk-ui/src/domains/visualizations/components/chart/chart-body.tsx#asChartBody`                                                                                                                                                                                   | on no entry                                                   |
| Props map            | `#ChartPropsByChartType`, `#ChartPropsOf`, `#SharedBodyChartType` — `packages/sdk-ui/src/domains/visualizations/components/chart/chart-body.tsx`                                                                                                                                                                            | on no entry                                                   |
| Body name            | `#CHART_COMPONENT_NAME` (module-private) — `packages/sdk-ui/src/domains/visualizations/components/chart/chart-body.tsx`                                                                                                                                                                                                     | —                                                             |
| Branch               | `isAdvancedChart` — `helpers/is-advanced-chart.ts#isAdvancedChart`                                                                                                                                                                                                                                                          | on no entry                                                   |
| Renderers            | `AdvancedChart` — `packages/sdk-ui/src/domains/visualizations/components/chart/components/advanced-chart/advanced-chart.tsx#AdvancedChart`; `RegularChart`, `ChartRenderProps` — `packages/sdk-ui/src/domains/visualizations/components/chart/components/regular-chart/regular-chart.tsx#RegularChart`, `#ChartRenderProps` | on no entry                                                   |
| Context skip         | `shouldSkipSisenseContextWaiting` — `helpers/should-skip-sisense-context-waiting.ts#shouldSkipSisenseContextWaiting`                                                                                                                                                                                                        | on no entry                                                   |
| Typed charts (19)    | e.g. `LineChart` — `packages/sdk-ui/src/domains/visualizations/components/line-chart.tsx#LineChart`                                                                                                                                                                                                                         | @public, `packages/sdk-ui/src/public-api/public.ts#LineChart` |
| Definition body (19) | e.g. `LineChartBody`, `lineDefinition` — `packages/sdk-ui/src/domains/widgets/built-in-widgets/line/definition.tsx#LineChartBody`, `#lineDefinition`                                                                                                                                                                        | on no entry                                                   |

## Contract

### Verbatim strings

```text
componentName: 'Chart'                      chart-body.tsx#CHART_COMPONENT_NAME, chart.tsx#Chart
customContextErrorMessageKey: 'errors.chartNoSisenseContext'   (both Chart and every body)
errors.unexpectedChartType  → 'Unexpected chart type: {{chartType}}'   thrown by #ChartFromRegistry
```

Typed charts carry their own name (`'LineChart'`, `'PieChart'`, …) and no custom context key.

### `asChartBody` overloads (`packages/sdk-ui/src/domains/visualizations/components/chart/chart-body.tsx#asChartBody`)

```ts
asChartBody<CT extends BuiltChartType>(manifest: ChartManifest<CT>, builder: NoInfer<ChartBuilder<CT>>)
asChartBody<CT extends LegacyBodyChartType>(manifest: ChartManifest<CT>)
// both → FunctionComponent<ChartPropsOf<CT>>
```

| Type                  | Definition                                                   | Members                                                                   |
| --------------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------- |
| `SharedBodyChartType` | `Exclude<ChartType, 'table'>`                                | 19 chart types; `table`'s body is `Table`                                 |
| `BuiltChartType`      | `Extract<SharedBodyChartType, SupportedChartType>`           | 14 — must pass their own builder                                          |
| `LegacyBodyChartType` | `Exclude<SharedBodyChartType, SupportedChartType>`           | `scatter`, `indicator`, `boxplot`, `scattermap`, `arearange` — no builder |
| `ChartManifest<CT>`   | `Pick<BuiltInWidget, 'loadingSkeleton'> & { chartType: CT }` | read for chart type and skeleton                                          |

The body is `asSisenseComponent({ componentName: CHART_COMPONENT_NAME, loadingSkeleton,
shouldSkipSisenseContextWaiting, customContextErrorMessageKey })` around:

```text
chartProps = { ...props, chartType: manifest.chartType }   // manifest overrides caller's chartType
Body = isAdvancedChart(chartProps) ? AdvancedChart : RegularChart
<Body {...chartProps} chartBuilder={builder} />            // builder undefined for legacy types
```

### Advanced vs regular branch

`isAdvancedChart` (`helpers/is-advanced-chart.ts#isAdvancedChart`) is true only for a cartesian,
non-table chart where some `dataOptions.value` entry has `forecast` or `trend` set.
`AdvancedChart` requires a data source (throws `errors.missingDataSource` otherwise), appends the
trend/forecast measures, renders `RegularChart` inside two `ErrorBoundary` retries that drop the
failed analytics measures, and re-throws an unretryable failure from its own body so it reaches
the chart's error boundary. Backend codes it parses: `BE#081586` (single), `BE#733473` (multiple)
(`packages/sdk-ui/src/domains/visualizations/components/chart/components/advanced-chart/advanced-chart.tsx#SINGLE_ANALYTICS_FUNCTION_ERROR_CODE`, `#MULTIPLE_ANALYTICS_FUNCTION_ERROR_CODE`).

### Context waiting

`shouldSkipSisenseContextWaiting(props)` is true when `dataSet` is an object with `rows` and
`columns` (explicit `Data`): the chart renders with no `SisenseContextProvider`.

### How typed charts reach the body

```text
LineChart (asSisenseComponent 'LineChart', lineManifest.loadingSkeleton)   line-chart.tsx#LineChart
└─ <LineChartBody {...props}/>  — imported from built-in-widgets/line/definition.tsx, no registry
Chart (asSisenseComponent 'Chart', skeleton from widgetMetadataOfAnyKey(chartType))
└─ DefaultWidgetRegistryMount → ChartFromRegistry
   └─ useBuiltInWidgetDefinition(chartType) + isBuiltInChartKey → widgetBodyAs → createElement
```

## How it connects

- Definitions: each `built-in-widgets/<key>/definition.tsx` exports `<Type>ChartBody =
asChartBody(manifest[, builder])` and `<key>Definition = defineBuiltInDefinition(manifest, {
visualization: { Component: body } }) satisfies WidgetDefinition<Props>`. The record holds no
  builder. Registry and lookup: [Widget definitions](../sdk-ui-widgets/widget-definitions.md).
- `ChartWidget` renders the same body as its content — see [ChartWidget](../sdk-ui-widgets/chart-widget.md).
- `RegularChart` drives the helpers in [Render pipeline](./render-pipeline.md) with the builder
  it was handed — see [ChartBuilder contract](./chart-builder.md).

## Invariants and traps

1. **Every chart failure is named `Chart`** (except `Chart` with `chartType="table"`, see 2), whichever path drew it: the body's own boundary
   catches before a typed chart's (`chart-body.test.tsx`, "reaches onError under the component
   name Chart, from the body boundary"). Init tracking is the outermost tracked component's:
   `LineChart` fires one `LineChart`, `Chart` one `Chart`, a widget-drawn chart none.
2. **`Chart` throws, hosts render a box.** An unresolvable chart type (no built-in chart key, a
   `pivot` key, or a registry that omits it) throws `errors.unexpectedChartType` from `Chart`; a
   typed chart never asks the registry, so it still renders under such a registry
   (`chart.facade.test.tsx`). `Chart` with `chartType="table"` renders `Table` and fails as `Table`.
3. **Builder keyed to manifest.** A wrong builder, a missing builder, or a builder for a legacy
   type does not compile (`chart-body.test.tsx`, `@ts-expect-error` cases). `bar` and `column`
   share a props type, so a swap between them is not caught.
4. **New chart type → new `ChartPropsByChartType` key.** A type test pins its keys to
   `SharedBodyChartType` and each entry to the typed chart's props (`chart-body.test.tsx`, "maps
   every chart type that has a shared body").
5. **Import direction** is definition → shared body ← typed chart. ESLint (`eslint.config.mjs`,
   `CHART_FACADE_MESSAGE`) forbids `chart.tsx`/`chart-body.tsx` from importing the built-in
   definitions table, a definition or a typed chart; `TYPED_CHART_MESSAGE` forbids a definition
   from importing a typed chart:

```text
Chart and the shared chart body never import the built-in definitions table, a widget definition or a typed public chart; Chart reaches the built-in bodies through the default registry mount, and every one of those modules imports the shared body, not the other way.
A built-in widget definition never imports a typed public chart (LineChart, …): the typed chart renders this definition's body, so the import would close a cycle.
```

## Related

- [Charts overview](./overview.md) - area map and public-API levels
- [ChartBuilder contract](./chart-builder.md) - what the body hands down
- [Chart type registry](./chart-type-registry.md) - runtime chart-type lookups off the render path
- [Built-in widgets](../sdk-ui-widgets/built-in-widgets.md) - manifests and definition modules
