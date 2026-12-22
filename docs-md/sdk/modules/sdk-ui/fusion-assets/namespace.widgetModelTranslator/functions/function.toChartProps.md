---
title: toChartProps
---

# Function toChartProps

> **toChartProps**(`widgetModel`): [`ChartProps`](../../../interfaces/interface.ChartProps.md)

Translates a [WidgetModel](../../interface.WidgetModel.md) to the props for rendering a chart.

## Parameters

| Parameter | Type | Description |
| :------ | :------ | :------ |
| `widgetModel` | [`WidgetModel`](../../interface.WidgetModel.md) | The widget model to translate. |

## Returns

[`ChartProps`](../../../interfaces/interface.ChartProps.md)

The props for the `Chart` component.

## Example

```ts
<Chart {...widgetModelTranslator.toChartProps(widgetModel)} />
```

Note: this method is not supported for pivot widgets.
Use [toPivotTableProps](function.toPivotTableProps.md) instead for getting props for the `<PivotTable>`  component.
It throws for a widget without a chart type, such as a custom widget.
