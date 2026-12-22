---
title: toChartWidgetProps
---

# Function toChartWidgetProps

> **toChartWidgetProps**(`widgetModel`): [`ChartWidgetProps`](../../../interfaces/interface.ChartWidgetProps.md)

Translates a [WidgetModel](../../interface.WidgetModel.md) to the props for rendering a chart widget.

## Parameters

| Parameter | Type | Description |
| :------ | :------ | :------ |
| `widgetModel` | [`WidgetModel`](../../interface.WidgetModel.md) | The widget model to translate. |

## Returns

[`ChartWidgetProps`](../../../interfaces/interface.ChartWidgetProps.md)

The props for the `ChartWidget` component.

## Example

```ts
<ChartWidget {...widgetModelTranslator.toChartWidgetProps(widgetModel)} />
```

Note: this method is not supported for pivot widgets.
It throws for a widget without a chart type, such as a custom widget.
