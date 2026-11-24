---
title: weekToDateSum
---

# Function weekToDateSum

> **weekToDateSum**(`measure`, `name`?): [`CalculatedMeasure`](../../../interfaces/interface.CalculatedMeasure.md)

Creates a calculated measure that calculates the running total starting from the beginning
of the week up to the current day.

The time resolution is determined by the minimum date level of the date dimension in the query
that uses the returned measure.

Note: Only numeric measures are supported.

## Parameters

| Parameter | Type | Description |
| :------ | :------ | :------ |
| `measure` | [`Measure`](../../../interfaces/interface.Measure.md) | Measure to apply the WTD Sum to. |
| `name`? | `string` | Name for the new measure. |

## Returns

[`CalculatedMeasure`](../../../interfaces/interface.CalculatedMeasure.md)

A calculated measure instance.

## Example

Calculate the running total of total cost from the Sample Ecommerce data model, starting from the
beginning of the week up to the current day.
```ts
measureFactory.weekToDateSum(measureFactory.sum(DM.Commerce.Cost))
```
