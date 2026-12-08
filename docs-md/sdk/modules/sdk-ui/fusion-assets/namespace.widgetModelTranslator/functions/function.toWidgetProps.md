---
title: toWidgetProps
---

# Function toWidgetProps

> **toWidgetProps**(`widgetModel`): [`WidgetProps`](../../../type-aliases/type-alias.WidgetProps.md)

Translates [WidgetModel](../../interface.WidgetModel.md) to [WidgetProps](../../../type-aliases/type-alias.WidgetProps.md).

## Parameters

| Parameter | Type | Description |
| :------ | :------ | :------ |
| `widgetModel` | [`WidgetModel`](../../interface.WidgetModel.md) | The widget model to translate. |

## Returns

[`WidgetProps`](../../../type-aliases/type-alias.WidgetProps.md)

The props for the `Widget` component, with the widget's `oid` as `id`.

## Example

```ts
<Widget {...widgetModelTranslator.toWidgetProps(widgetModel)} />
```
