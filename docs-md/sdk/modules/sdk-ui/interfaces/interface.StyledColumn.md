---
title: StyledColumn
---

# Interface StyledColumn

Wrapped [Column](../../sdk-data/interfaces/interface.Column.md) with styles controlling how the column is visualized in a chart.

## Example

An example of using `StyledColumn` to change the date format of the months displayed on the x-axis.

```ts
<Chart
  dataSet={DM.DataSource}
  chartType={'line'}
  dataOptions={{
    category: [
      {
        column: DM.Commerce.Date.Months,
        dateFormat: 'yy-MM',
      },
    ],
    value: [
      measureFactory.sum(DM.Commerce.Revenue),
      {
        column: measureFactory.sum(DM.Commerce.Quantity),
        showOnRightAxis: true,
        chartType: 'column',
      },
    ],
    breakBy: [],
  }}
/>
```

<img src="../../../img/chart-mixed-series-example-1.png" width="800px" />

Also, see [StyledMeasureColumn](interface.StyledMeasureColumn.md).

## Properties

### color

> **color**?: [`DataColorOptions`](../type-aliases/type-alias.DataColorOptions.md)

All possible color options for data.

***

### column

> **column**: [`CalculatedColumn`](../../sdk-data/interfaces/interface.CalculatedColumn.md) \| [`Column`](../../sdk-data/interfaces/interface.Column.md)

Wrapped Column or CalculatedColumn (calculated dimension).

***

### continuous

> **continuous**?: `boolean`

Boolean flag to toggle continuous timeline on this date column.

***

### dateFormat

> **dateFormat**?: `string`

Date format for display using [date-fns `format` token syntax](https://date-fns.org/v2.29.3/docs/format)
(for example `yyyy`, `MM`, `dd`, `HH:mm:ss`, or `yy-MM`). This is **not** the ECMAScript Date Time String Format.

Note that `YYYY` and `DD` are discouraged since they are often confused with `yyyy` and `dd` and can produce
unexpected results.

***

### geoLevel

> **geoLevel**?: [`ScattermapLocationLevel`](../type-aliases/type-alias.ScattermapLocationLevel.md)

Geographic location level for Scattermap chart.

***

### granularity

> **granularity**?: `string`

Date granularity that works with continuous timeline.

Values from [`DateLevels`](../../sdk-data/variables/variable.DateLevels.md).

***

### includeSubTotals

> **includeSubTotals**?: `boolean`

Boolean flag whether to include subtotals for this dimension in the pivot table.

***

### isColored

> **isColored**?: `boolean`

***

### isHtml

> **isHtml**?: `boolean`

Boolean flag whether to render category/column value as HTML in the Table component.

***

### name

> **name**?: `string`

Name of the column.

***

### numberFormatConfig

> **numberFormatConfig**?: [`NumberFormatConfig`](../type-aliases/type-alias.NumberFormatConfig.md)

Configuration for number formatting.

***

### sortType

> **sortType**?: [`PivotRowsSort`](../type-aliases/type-alias.PivotRowsSort.md) \| [`SortDirection`](../type-aliases/type-alias.SortDirection.md)

Sorting of this category's values: a [SortDirection](../type-aliases/type-alias.SortDirection.md) in charts, or a [PivotRowsSort](../type-aliases/type-alias.PivotRowsSort.md)
for the rows of a pivot table.

In charts, when it is not set, the sort of the category attribute applies, as set with
`attribute.sort()`. A category with neither is sorted ascending on the client, after the query
runs. To keep the order of the query result, or of the data `onDataReady` returns, set
`'sortNone'`, for example to order day names by a day-number column. `'sortNone'` turns off
only the sorting by this category's values: a value with a `sortType`, and the outer category
of a chart with two categories, still order the categories first.

A continuous date axis (`continuous: true`) always runs in ascending time order, whatever the
sort.

It applies only in the wrapped form `{ column, sortType }`. A `sortType` set directly on a
column is ignored.
