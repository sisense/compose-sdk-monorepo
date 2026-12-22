---
title: KpiDataPoint
---

# Type alias KpiDataPoint

> **KpiDataPoint**: `object`

Data point in a KPI chart: either the card as a whole or one point of its sparkline, as
`origin` tells.

A click or right-click on the card reports the card itself (`origin: 'card'`). Like
[IndicatorDataPoint](../../sdk-ui/type-aliases/type-alias.IndicatorDataPoint.md), the whole card is then one data point: its headline value, the
bucket that value belongs to, and its comparison. `comparison` carries the resolved comparison
math, since figures such as `deltaPercent` or `toGo` are derived rather than queried and so have
no data option of their own.

A click or right-click on the sparkline reports the point it lands on (`origin: 'sparkline'`):
on a line, spline or area sparkline, the point under or nearest the pointer (the one
the tooltip shows); on a column sparkline, the column under the pointer. Such a data point describes
that one bucket, its value and its category, and carries no comparison, which describes the
headline rather than a bucket. It goes to the same handler as the card's, and the card's own
event does not fire with it.

In a dashboard, a sparkline point is what cross-filters: clicking one selects its bucket of the
category, as clicking a point of a line chart over the same category would. The card as a whole
selects nothing.

Either way, every zone is exposed through the standard `entries` structure, keyed by the
[KpiChartDataOptions](../interfaces/interface.KpiChartDataOptions.md) field it comes from.

## Example

Reading a clicked KPI card or sparkline point:
```ts
<KpiChart
  dataSet={DM.DataSource}
  dataOptions={{
    value: measureFactory.sum(DM.Commerce.Revenue),
    category: DM.Commerce.Date.Months,
  }}
  onDataPointClick={(point) => {
    point.origin; // 'card', or 'sparkline' for a sparkline point
    point.entries?.value?.displayValue; // '1.5K'
    point.entries?.category?.value; // '2026-03-01T00:00:00'
    point.comparison?.label; // 'vs prior month' (on the card only)
  }}
/>
```

## Type declaration

### `comparison`

**comparison**?: [`KpiComparisonInfo`](type-alias.KpiComparisonInfo.md)

Resolved comparison shown on the card, when a comparison is active.

***

### `entries`

**entries**?: `object`

A collection of data point entries that represents values for all related `dataOptions`.

> #### `entries.category`
>
> **category**?: [`DataPointEntry`](../../sdk-ui/type-aliases/type-alias.DataPointEntry.md)
>
> Data point entry for the `category` data option: the bucket the headline value belongs to,
> or the bucket of a sparkline point. Absent when no category is set, and on the card when
> `valueMode: 'total'` makes the headline an aggregate over every bucket rather than one of
> them.
>
> #### `entries.comparison`
>
> **comparison**?: [`DataPointEntry`](../../sdk-ui/type-aliases/type-alias.DataPointEntry.md)
>
> Data point entry for the comparison's own measure, carrying that measure's queried value:
> the baseline of a `'delta'` comparison, the target of a measure-backed `'target'`, or the
> secondary value of a `'value'` comparison. Absent for `'previous-period'` and fixed-number
> `'target'` comparisons, which have no measure of their own, and for a sparkline point.
>
> #### `entries.value`
>
> **value**?: [`DataPointEntry`](../../sdk-ui/type-aliases/type-alias.DataPointEntry.md)
>
> Data point entry for the `value` data option: the headline value, or a sparkline point's
> own value. Absent for a sparkline point at a gap in the line.
>
>

***

### `origin`

**origin**?: `"card"` \| `"sparkline"`

The part of the card the event came from. `'card'`: the card as a whole, reporting the
headline value, its bucket and its comparison. `'sparkline'`: one sparkline point, reporting
that bucket's value and category and no comparison.

Always set by the KPI chart; optional so that data points built by hand stay valid.
