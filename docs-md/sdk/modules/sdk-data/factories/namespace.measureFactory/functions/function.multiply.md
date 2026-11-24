---
title: multiply
---

# Function multiply

> **multiply**(
  `value1`,
  `value2`,
  `name`?,
  `withParentheses`?): [`CalculatedMeasure`](../../../interfaces/interface.CalculatedMeasure.md)

Creates a calculated measure by multiplying two given numbers or measures.

Note: Only numbers and numeric measures are supported.

## Parameters

| Parameter | Type | Description |
| :------ | :------ | :------ |
| `value1` | [`Measure`](../../../interfaces/interface.Measure.md) \| `number` | First value. |
| `value2` | [`Measure`](../../../interfaces/interface.Measure.md) \| `number` | Second value. |
| `name`? | `string` | Optional name for the new measure. |
| `withParentheses`? | `boolean` | Optional boolean flag whether to wrap the arithmetic operation with parentheses. |

## Returns

[`CalculatedMeasure`](../../../interfaces/interface.CalculatedMeasure.md)

A calculated measure instance.

## Example

```ts
const measure1 = measureFactory.sum(DM.Dimension.Attribute1);
const measure2 = measureFactory.sum(DM.Dimension.Attribute2);
const measureProduct = measureFactory.multiply(measure1, measure2);
```
