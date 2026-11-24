---
title: CriteriaFilterTileProps
---

# Interface CriteriaFilterTileProps

Props of the [CriteriaFilterTile](../filter-tiles/function.CriteriaFilterTile.md) component.

## Properties

### arrangement

> **arrangement**?: [`FilterVariant`](../type-aliases/type-alias.FilterVariant.md)

Arrangement of the filter inputs. Use vertical for standard filter tiles and horizontal for toolbars.

***

### config

> **config**?: [`FilterTileConfig`](interface.FilterTileConfig.md)

Configuration for the filter tile.

***

### filter

> **filter**: [`Filter`](../../sdk-data/interfaces/interface.Filter.md)

Text or numeric filter object to initialize filter type and default values.

***

### measures

> **measures**?: [`Measure`](../../sdk-data/interfaces/interface.Measure.md)[]

List of available measures to rank by. Required only for ranking filters.

***

### onDelete

> **onDelete**?: () => `void`

Filter delete callback.

#### Returns

`void`

***

### onEdit

> **onEdit**?: () => `void`

Filter edit callback.

#### Returns

`void`

***

### onUpdate

> **onUpdate**: (`filter`) => `void`

Callback called with the updated filter object.

#### Parameters

| Parameter | Type |
| :------ | :------ |
| `filter` | [`Filter`](../../sdk-data/interfaces/interface.Filter.md) |

#### Returns

`void`

***

### title

> **title**: `string`

Title for the filter tile, which is rendered into the header.
