---
title: toTextWidgetProps
---

# Function toTextWidgetProps

> **toTextWidgetProps**(`widgetModel`): [`TextWidgetProps`](../../../interfaces/interface.TextWidgetProps.md)

Translates a [WidgetModel](../../interface.WidgetModel.md) to the props for rendering a text widget.

## Parameters

| Parameter | Type | Description |
| :------ | :------ | :------ |
| `widgetModel` | [`WidgetModel`](../../interface.WidgetModel.md) | The widget model to translate. |

## Returns

[`TextWidgetProps`](../../../interfaces/interface.TextWidgetProps.md)

The props for the `TextWidget` component.

## Example

```ts
<TextWidget {...widgetModelTranslator.toTextWidgetProps(widgetModel)} />
```

Note: this method is not supported for chart or pivot widgets.
Use [toChartWidgetProps](function.toChartWidgetProps.md) instead for getting props for the `<ChartWidget>`  component.
Use [toPivotTableWidgetProps](function.toPivotTableWidgetProps.md) instead for getting props for the `<PivotTableWidget>`  component.
