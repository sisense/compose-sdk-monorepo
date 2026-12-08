---
title: toPivotTableProps
---

# Function toPivotTableProps

> **toPivotTableProps**(`widgetModel`): [`PivotTableProps`](../../../interfaces/interface.PivotTableProps.md)

Translates a [WidgetModel](../../interface.WidgetModel.md) to the props for rendering a pivot table.

## Parameters

| Parameter | Type | Description |
| :------ | :------ | :------ |
| `widgetModel` | [`WidgetModel`](../../interface.WidgetModel.md) | The widget model to translate. |

## Returns

[`PivotTableProps`](../../../interfaces/interface.PivotTableProps.md)

The props for the `PivotTable` component.

## Example

```ts
<PivotTable {...widgetModelTranslator.toPivotTableProps(widgetModel)} />
```

Note: this method is not supported for chart or table widgets.
Use [toChartProps](function.toChartProps.md) instead for getting props for the `<Chart>`  component.
Use [toTableProps](function.toTableProps.md) instead for getting props for the `<Table>`  component.
