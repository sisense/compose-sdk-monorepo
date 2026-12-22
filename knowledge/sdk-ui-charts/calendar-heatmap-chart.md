---
type: Module
title: Calendar heatmap chart
description: The calendar-heatmap ChartBuilder, which loads one day-level query and draws one Highcharts heatmap per month (split) or per group of months (continuous) under its own month pagination bar.
resource: packages/sdk-ui/src/domains/visualizations/components/chart/restructured-charts/highchart-based-charts/calendar-heatmap-chart
tags: [sdk-ui, charts, calendar-heatmap, highcharts, builder]
---

## Purpose

Draws one measure per calendar day as coloured cells laid out in month grids. It is Highcharts
based, but unlike the other Highcharts builders it does not use the shared renderer: its own
renderer splits the data into months, builds Highcharts options for each month chart and adds a
pagination bar. Shared options pipeline: [Highcharts-based charts](highcharts-based-charts.md).

## Entry point

Paths are relative to the `resource` directory.

| What             | Where                                                                                                                                         |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Builder          | `calendar-heatmap-chart-builder.ts#calendarHeatmapChartBuilder` (on no entry)                                                                 |
| Data options     | `data-options/data-options.ts#calendarHeatmapDataOptions`, also filed in `CHART_DATA_OPTIONS` ([registry](chart-type-registry.md))            |
| Chart data       | `data.ts#getCalendarHeatmapChartData`, `#CalendarHeatmapChartData`, `#isCalendarHeatmapChartData`                                             |
| Design options   | `design-options.ts#translateCalendarHeatmapStyleOptionsToDesignOptions`; defaults in `constants.ts#CALENDAR_HEATMAP_DEFAULTS`                 |
| Renderer         | `renderer/calendar-heatmap.tsx#CalendarHeatmap`, `#isCalendarHeatmapProps`                                                                    |
| Options builders | `highchart-options-builder/index.ts#getCalendarHeatmapHighchartsOptionsBuilder` (split or continuous)                                         |
| Body             | `CalendarHeatmapChartBody` — `packages/sdk-ui/src/domains/widgets/built-in-widgets/calendar-heatmap/definition.tsx#CalendarHeatmapChartBody`  |
| Public component | `CalendarHeatmapChart` (@public, `packages/sdk-ui/src/public-api/public.ts#CalendarHeatmapChart`); `CalendarHeatmapChartEventProps` is @alpha |

## Contract

### Builder parts

| Part        | Value                                                                                                   |
| ----------- | ------------------------------------------------------------------------------------------------------- |
| `loadData`  | `loadDataBySingleQuery` — no override (`calendar-heatmap-chart-builder.ts#calendarHeatmapChartBuilder`) |
| `isReady`   | `isRendererReady` — waits for the Highcharts paint signal                                               |
| Style guard | `isCalendarHeatmapStyleOptions` accepts any non-null object                                             |

### Data options

```text
public    { date: Column | CalculatedColumn | StyledColumn;  value: MeasureColumn | CalculatedMeasureColumn | StyledMeasureColumn }
internal  { date: StyledColumn;  value: StyledMeasureColumn }
```

- `isCalendarHeatmapChartDataOptions` needs both slots and a `date` column whose type is datetime
  (`data-options/data-options.ts#isCalendarHeatmapChartDataOptions`).
- A date level attribute of any other granularity is converted to days, with this warning
  (`#translateCalendarHeatmapChartDataOptions`):

```text
The calendar heatmap chart’s "date" data option supports only day level granularity. Converted to day level.
```

- `value.color` drives cell colour; without it the default is a range from palette colour 0
  (`utils/with-calendar-heatmap-data-coloring.ts#getCalendarHeatmapDefaultColorOptions`).

### Chart data

One `{ date, value?, blur?, color? }` per data-table row (`data.ts#getCalendarHeatmapChartData`):
`value` is `undefined` for NaN or missing values, `blur` marks rows a highlight excludes, `color`
is the result cell's colour. A missing date or value column yields `values: []`.

### Design option defaults (`constants.ts#CALENDAR_HEATMAP_DEFAULTS`)

| Option                                     | Default                                                            |
| ------------------------------------------ | ------------------------------------------------------------------ |
| `subtype`                                  | `'calendar-heatmap/split'`                                         |
| `viewType`                                 | `'month'` (also `quarter`, `half-year`, `year`)                    |
| `startOfWeek`                              | `'sunday'`                                                         |
| `cellLabels` / `dayLabels` / `monthLabels` | enabled                                                            |
| `weekends`                                 | disabled; `['saturday','sunday']`, `'#e6e6e6'`, `hideValues: true` |
| `pagination.enabled`                       | `true`; `startMonth` optional                                      |

### Renderer flow (`renderer/calendar-heatmap.tsx#CalendarHeatmap`)

```text
CalendarHeatmap
├─ useCalendarHeatmapPagination → currentMonth           renderer/hooks/use-calendar-heatmap-pagination.ts#useCalendarHeatmapPagination
├─ getAvailableMonths(chartData, …, currentMonth, viewType) renderer/helpers/view-helpers.ts#getAvailableMonths
├─ useCalendarHeatmapChartOptions → one options object per chart instance
│    colour whole data → getDisplayMonths → getDataPerChartInstance → calculateChartInstanceSize
│    → buildHighchartsOptions(split | continuous options builder)
├─ CalendarPagination (when pagination.enabled and months exist)  renderer/calendar-pagination/calendar-pagination.tsx#CalendarPagination
└─ CalendarHeatmapChartsGrid → HighchartsRenderer per instance   renderer/calendar-heatmap-charts-grid.tsx#CalendarHeatmapChartsGrid
```

Chart instances (`renderer/helpers/data-per-chart-instance.ts#getDataPerChartInstance`): split
draws one chart per month in view (1, 3, 6 or 12); continuous draws one chart for month, quarter
and half-year views and two charts of six months for the year view.

### Highcharts series (`highchart-options-builder/options/series-options/series-options.ts#getSplitSeriesOptions`, `#getContinuousSeriesOptions`)

```text
type: 'heatmap'
keys: ['x', 'y', 'value', 'date', 'color', 'custom']
nullColor: '#f5f5f5'
```

Legend is disabled; the cell label shows `point.custom.monthDay` (`highchart-options-builder/options/plot-options.ts#getPlotOptions`).

### i18n keys (pagination `aria-label`s)

```text
calendarHeatmap.navigation.firstMonth      calendarHeatmap.navigation.lastMonth
calendarHeatmap.navigation.previousMonth   calendarHeatmap.navigation.nextMonth
calendarHeatmap.navigation.previousGroup   calendarHeatmap.navigation.nextGroup
```

## Invariants and traps

1. The builder's renderer is not `createHighchartsBasedChartRenderer`: it calls
   `buildHighchartsOptions` itself per chart instance, so the shared renderer's alerts and
   wiring do not apply. A change to the shared renderer must be mirrored here by hand.
2. Dates are rebuilt at local midnight from their UTC parts (`data.ts#toLocalCalendarDate`), or
   UTC-negative time zones shift every cell back a day. Pinned by `__tests__/data.test.ts`.
3. Colouring runs on the whole data before it is split into months, so the colour scale spans
   every month; a colour already on the result cell wins over the generated one
   (`utils/with-calendar-heatmap-data-coloring.ts#withCalendarHeatmapDataColoring`).
4. Only the first rendered month chart receives `onReady`
   (`renderer/calendar-heatmap-charts-grid.tsx#firstRenderableIndex`); readiness follows that chart's paint.
5. The redraw animation is forced to `0` (`renderer/hooks/use-calendar-heatmap-chart-options.ts#useCalendarHeatmapExtraConfig`).
6. Pagination pages through months that have data, not every calendar month: a month with no
   rows between two data months is skipped (`renderer/helpers/view-helpers.ts#generateAvailableMonthsFromData`).
   A changed `pagination.startMonth` (compared by time) moves the view; a removed one does not.
7. Labels hide below size thresholds: cell labels under a 16 px cell, day labels under a
   120 px chart (`constants.ts#CALENDAR_HEATMAP_DEFAULTS`).

## Related

- [Highcharts-based charts](highcharts-based-charts.md) - `buildHighchartsOptions` and `HighchartsOptionsBuilder`
- [ChartBuilder contract](chart-builder.md) - the four builder parts
- [Render pipeline](render-pipeline.md) - data loading and readiness around the renderer
- [Built-in widgets](../sdk-ui-widgets/built-in-widgets.md) - the `calendar-heatmap` widget definition
