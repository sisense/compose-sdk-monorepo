---
title: AreaRangeMeasureColumn
---

# Interface AreaRangeMeasureColumn

## Properties

### chartType

> **chartType**?: `"arearange"`

Series chart type, which is used with [StyledMeasureColumn](interface.StyledMeasureColumn.md) to customize
series in a mixed chart.

***

### color

> **color**?: [`DataColorOptions`](../type-aliases/type-alias.DataColorOptions.md)

All possible color options for data.

***

### connectNulls

> **connectNulls**?: `boolean`

Boolean flag whether to connect a graph line across null points or render a gap.

***

### dataBars

> **dataBars**?: `boolean`

Boolean flag whether to display data bars for this measure in the pivot table.

***

### dataBarsColor

> **dataBarsColor**?: [`ConditionalDataColorOptions`](../type-aliases/type-alias.ConditionalDataColorOptions.md) \| [`UniformDataColorOptions`](../type-aliases/type-alias.UniformDataColorOptions.md) \| `string`

Color options for data bars for this measure in the pivot table.

***

### dateFormat

> **dateFormat**?: `string`

Date format for a measure that produces a date, namely a `min` or `max` aggregation over a date
column. Uses [date-fns `format` token syntax](https://date-fns.org/v2.29.3/docs/format), the
same as [StyledColumn.dateFormat](interface.StyledColumn.md#dateformat). When it is not set, such a measure is displayed with
the same format as a date column of the same granularity. It has no effect on a numeric
measure.

Applied by the `Table`, `IndicatorChart` and `PivotTable` components. Other charts do not use
it.

***

### lowerBound

> **lowerBound**: [`CalculatedMeasureColumn`](../../sdk-data/interfaces/interface.CalculatedMeasureColumn.md) \| [`MeasureColumn`](../../sdk-data/interfaces/interface.MeasureColumn.md)

***

### name

> **name**?: `string`

Name of the measure.

***

### numberFormatConfig

> **numberFormatConfig**?: [`NumberFormatConfig`](../type-aliases/type-alias.NumberFormatConfig.md)

Configuration for number formatting.

***

### seriesStyleOptions

> **seriesStyleOptions**?: [`SeriesStyleOptions`](../type-aliases/type-alias.SeriesStyleOptions.md)

Specific style options to be applied to specific series in Chart.
Supported only for cartesian and polar charts.

***

### showOnRightAxis

> **showOnRightAxis**?: `boolean`

Boolean flag whether to show this value/measure
on the right axis (`true`) or on the left axis (`false`).

***

### sortType

> **sortType**?: [`SortDirection`](../type-aliases/type-alias.SortDirection.md)

Sorting direction: `'sortAsc'` for ascending, `'sortDesc'` for descending, or `'sortNone'` for no
sorting.

***

### title

> **title**: `string`

***

### totalsCalculation

> **totalsCalculation**?: [`TotalsCalculation`](../../sdk-data/type-aliases/type-alias.TotalsCalculation.md)

Calculation for the totals of this measure in the pivot table.

***

### treatNullDataAsZeros

> **treatNullDataAsZeros**?: `boolean`

Boolean flag whether null values are treated as zeros in the chart.

On the `value` of a KPI chart, it applies to the sparkline only: a null value is drawn as zero
and, for a date `category`, so is every date bucket between the first and the last one that
the query returned no row for. The headline value and its comparison are unaffected.

***

### upperBound

> **upperBound**: [`CalculatedMeasureColumn`](../../sdk-data/interfaces/interface.CalculatedMeasureColumn.md) \| [`MeasureColumn`](../../sdk-data/interfaces/interface.MeasureColumn.md)
