---
type: Module
title: KPI chart
description: The kpi ChartBuilder, which loads a headline measure (with an extra ungrouped query for a total) and draws a React card with a comparison readout and an optional Highcharts sparkline.
resource: packages/sdk-ui/src/domains/visualizations/components/chart/restructured-charts/kpi-chart
tags: [sdk-ui, charts, kpi, builder]
---

## Purpose

Shows one headline metric as a card: title, value, an optional comparison (previous period,
second measure, target or plain value) and, with a `category`, a sparkline of the trend. The card
is plain React; only the sparkline is a Highcharts chart, built inside the card, so the shared
Highcharts renderer is not used.

## Entry point

Paths are relative to the `resource` directory.

| What           | Where                                                                                                                                                                                      |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Builder        | `kpi-chart-builder.ts#kpiChartBuilder` (on no entry)                                                                                                                                       |
| Data options   | `data-options/data-options.ts#kpiDataOptions`, filed as `kpi` in `CHART_DATA_OPTIONS` ([registry](chart-type-registry.md))                                                                 |
| Data loading   | `data/load-data.ts#loadKpiData`, `#withNonMemberHighlightsAsFilters`, `#toTotalQueryDescription`, `#mergeTotalIntoResult`                                                                  |
| Chart data     | `data/data.ts#getKpiChartData`; shape `types.ts#KpiChartData`; comparison math `data/comparison.ts#calcDeltaComparison`                                                                    |
| Design options | `design-options/design-options.ts#translateKpiStyleOptionsToDesignOptions`, `#getDefaultKpiStyleOptions`                                                                                   |
| Renderer       | `renderer/kpi-chart-renderer.tsx#KpiChartRenderer`, `#isKpiChartRendererProps`; sparkline `renderer/kpi-sparkline.tsx#KpiSparkline`                                                        |
| Style defaults | `packages/sdk-ui/src/domains/widgets/built-in-widgets/kpi/style-defaults.ts#KPI_STYLE_DEFAULTS`                                                                                            |
| Body           | `packages/sdk-ui/src/domains/widgets/built-in-widgets/kpi/definition.tsx#KpiChartBody`                                                                                                     |
| Public         | `KpiChart` (@public, `packages/sdk-ui/src/public-api/public.ts#KpiChart`); `KpiChartDataOptions`, `KpiComparison`, `KpiStyleOptions`, `KpiRenderOptions`, `KpiBeforeRenderHandler` @public |

## Contract

### Builder parts

| Part                     | Value                                                                                               |
| ------------------------ | --------------------------------------------------------------------------------------------------- |
| `loadData`               | `loadKpiData` — overrides the single query (below)                                                  |
| `getDefaultStyleOptions` | deep copy of `KPI_STYLE_DEFAULTS`; replaces the common defaults for this type                       |
| `isReady`                | `isRendererReady`; the renderer reports paint itself (`renderer/kpi-chart-renderer.tsx#hasLaidOut`) |

### Data options

```text
public    { value: MeasureColumn | CalculatedMeasureColumn | StyledMeasureColumn;  category?: Column | StyledColumn;
            valueMode?: 'last' | 'total';  comparison?: KpiComparison }
KpiComparison  { type: 'previous-period' } | { type: 'delta'; value } | { type: 'target'; target: measure | number } | { type: 'value'; value }
internal  { value; category?; valueMode (default 'last'); comparison?; colorConditionMeasures? }
```

- `isKpiChartDataOptions` needs a single `value` and rejects an array `category` and any of
  `x`, `y`, `geo`, `locations`, `min`, `max` (`data-options/data-options.ts#isKpiChartDataOptions`).
- Measures sent: `value`, the hidden `colorConditionMeasures`, and the comparison's measure
  (`#getKpiMeasures`).
- Widget slots (`packages/sdk-ui/src/domains/widgets/built-in-widgets/kpi/manifest.ts#kpi`):

```text
value            measure    minItems: 1, maxItems: 1
category         dimension  maxItems: 1         (Category (Sparkline))
target           measure    never visible        (legacy; keeps slot positions)
comparisonValue  measure    visible by settings.comparison.type
```

### Data loading (`data/load-data.ts#loadKpiData`)

1. Highlights that are not member filters move into `filters`; only member selections highlight.
2. `valueMode: 'total'` with a `category` runs a second, ungrouped query (`dimensions: []`, every
   highlight as a filter) in parallel; otherwise one query.
3. The two results merge into one, with a marker column on every row:

```text
$kpiRowType   'bucket' | 'total'      (KPI_ROW_TYPE_COLUMN)
```

`getKpiChartData` splits rows on that column; without it every row is a bucket.

### Design option defaults (`KPI_STYLE_DEFAULTS`)

| Group        | Defaults                                                                                        |
| ------------ | ----------------------------------------------------------------------------------------------- |
| `layout`     | `'standard'`                                                                                    |
| `title`      | enabled, `showValueTitle`, `showCategoryTitle`, `align: 'space-between'`, weight 600, uppercase |
| `value`      | `textSize: 'auto'`, weight 700                                                                  |
| `comparison` | `display: 'percent'`, `showIcon: true`; `color` unset → sign-based green/red                    |
| `sparkline`  | `chartType: 'area'`; enabled only when `category` is set                                        |
| `card`       | `textAlign: 'left'`, `showBorder: false`, `cornerRadius: 8`                                     |

### i18n keys

```text
kpi.comparison.vsPriorYear | vsPriorQuarter | vsPriorMonth | vsPriorWeek | vsPriorDay | vsPriorPeriod
kpi.comparison.vsBaseline  kpi.comparison.withBaseline  kpi.target.ofGoal  kpi.target.toGo  kpi.percentFormat
kpi.caption.periodRange    kpi.caption.selectedCount    kpi.caption.latestOfSelected
```

The previous-period key follows the category granularity (`data/comparison.ts#inferPeriodLabelKey`).

## KPI vs the legacy `indicator`

| Chart type  | Drawn by                                                                                                                                                                                                                       | Public component |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------- |
| `kpi`       | `KpiChartRenderer` through `kpiChartBuilder` (restructured)                                                                                                                                                                    | `KpiChart`       |
| `indicator` | `IndicatorCanvas` (canvas: numeric simple, numeric bar, gauge), chosen by chart type in `RegularChart` (`packages/sdk-ui/src/domains/visualizations/components/chart/components/regular-chart/regular-chart.tsx#RegularChart`) | `IndicatorChart` |

They are separate chart types with separate widget keys and Fusion types (`kpi`, `indicator`); no
code converts one into the other. `isKpiStyleOptions` rejects style options carrying `subtype`, which
indicator style options do (`design-options/design-options.ts#isKpiStyleOptions`).

## Invariants and traps

1. `hasNoResults` never reports a KPI as empty; the renderer owns both empty states (no rows,
   or no headline value) and shows `NoResultsOverlay` or `value.noDataText`
   (`packages/sdk-ui/src/domains/visualizations/components/chart/components/regular-chart/has-no-results.ts#hasNoResults`).
2. Paint is signalled from a passive effect on every commit after the first measured layout, so
   the empty overlay signals too. Pinned by `kpi-chart-builder.test.ts` and `renderer/kpi-chart-renderer.test.tsx`.
3. `onBeforeRender` receives `KpiRenderOptions`, not Highcharts options (`renderer/helpers.ts#toKpiRenderOptions`);
   the renderer casts the generic handler to `KpiBeforeRenderHandler`.
4. `$kpiRowType` is reserved: a real column of that name would be read as the marker.
5. A total is never summed from buckets; it comes from the ungrouped query (correct for
   averages and distinct counts).
6. Layout degrades by size tier, the smaller axis winning (`renderer/use-size-tier.ts#getSizeTier`).

## Related

- [ChartBuilder contract](chart-builder.md) - the four builder parts
- [Render pipeline](render-pipeline.md) - where `loadData` and readiness are called
- [Built-in widgets](../sdk-ui-widgets/built-in-widgets.md) - the `kpi` manifest and its data-options mapping
- [Chart component and chart bodies](chart-component.md) - the legacy renderers' branch
