---
title: FilterWidgetDimension
---

# Type alias FilterWidgetDimension <Badge type="beta" text="Beta" />

> **FilterWidgetDimension**: `object`

One dimension of a multi-dimension filter widget (see [FilterWidgetProps.dimensions](../interfaces/interface.FilterWidgetProps.md#dimensions)):
the attribute it filters and how its filter is drawn — the per-dimension subset of
[FilterWidgetProps](../interfaces/interface.FilterWidgetProps.md). Each dimension is a filter of its own, with its own type, options
and dashboard filter.

## Example

```ts
const dimension: FilterWidgetDimension = {
  attribute: DM.Commerce.AgeRange,
  filterType: 'chips',
};
```

## Type declaration

### `attribute`

**attribute**: [`Attribute`](../../sdk-data/interfaces/interface.Attribute.md)

Attribute (dimension) the filter is on.

***

### `filter`

**filter**?: [`Filter`](../../sdk-data/interfaces/interface.Filter.md) \| `null`

The dimension's current filter. Injected automatically when placed inside a Dashboard.

***

### `filterType`

**filterType**?: [`FilterWidgetFilterType`](type-alias.FilterWidgetFilterType.md)

How the filter is rendered — see [FilterWidgetProps.filterType](../interfaces/interface.FilterWidgetProps.md#filtertype).

#### Default Value

```ts
'members'
```

***

### `isMultiselect`

**isMultiselect**?: `boolean`

Whether the filter takes several members — see [FilterWidgetProps.isMultiselect](../interfaces/interface.FilterWidgetProps.md#ismultiselect).

#### Default Value

```ts
true
```

***

### `label`

**label**?: `string`

The label above the filter. Defaults to `attribute.name`.

***

### `rankBy`

**rankBy**?: [`Measure`](../../sdk-data/interfaces/interface.Measure.md)

The measure a `'rank'` filter ranks by — see [FilterWidgetProps.rankBy](../interfaces/interface.FilterWidgetProps.md#rankby).

***

### `showAsChips`

**showAsChips**?: `boolean`

Time Frame drawn as chips — see [FilterWidgetProps.showAsChips](../interfaces/interface.FilterWidgetProps.md#showaschips).

***

### `timeFrames`

**timeFrames**?: `string`[]

Time Frame's curated frames — see [FilterWidgetProps.timeFrames](../interfaces/interface.FilterWidgetProps.md#timeframes).
