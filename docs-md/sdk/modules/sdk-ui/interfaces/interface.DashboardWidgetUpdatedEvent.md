---
title: DashboardWidgetUpdatedEvent
---

# Interface DashboardWidgetUpdatedEvent <Badge type="beta" text="Beta" />

Event triggered when a widget's props are updated, for example when it is renamed.

## Properties

### payload

> **payload**: `object`

The updated widget and the changed props.

#### Type declaration

> ##### `payload.delta`
>
> **delta**: `Partial`\< [`WidgetProps`](../type-aliases/type-alias.WidgetProps.md) \>
>
> The changed props.
>
> ##### `payload.widgetId`
>
> **widgetId**: `string`
>
> The id of the updated widget.
>
>

***

### type

> **type**: `"widget/updated"`

Event type.
