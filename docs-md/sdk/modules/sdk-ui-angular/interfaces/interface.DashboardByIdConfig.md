---
title: DashboardByIdConfig
---

# Interface DashboardByIdConfig

Configuration for the [DashboardByIdComponent](../fusion-assets/class.DashboardByIdComponent.md).

## Properties

### filtersPanel

> **filtersPanel**?: [`DashboardFiltersPanelConfig`](interface.DashboardFiltersPanelConfig.md)

Configuration for the filters panel.

***

### header

> **header**?: [`DashboardHeaderConfig`](interface.DashboardHeaderConfig.md)

Configuration for the dashboard header.

***

### persist

> **persist**?: `boolean`

Boolean flag indicating whether changes to the embedded dashboard should be saved to the dashboard in Fusion.

If not specified, the default value is `false`.

Limitations:
- WAT authentication does not support persistence.
- Currently only changes to dashboard filters are persisted.

***

### tabbers

> **tabbers**?: [`TabbersConfig`](../../sdk-ui/type-aliases/type-alias.TabbersConfig.md)

Configuration for tabber widgets in the dashboard.

***

### toolbar

> **toolbar**?: `object`

Configuration for the toolbar.

::: warning Deprecated
Use the `header` configuration section instead (`header.visible`).
:::

#### Type declaration

> ##### `toolbar.visible`
>
> **visible**: `boolean`
>
> Determines whether the toolbar is visible.
>
> If not specified, the default value is `true`.
>
> ::: warning Deprecated
> Use `header.visible` instead.
> :::
>
>

***

### widgetsPanel

> **widgetsPanel**?: [`WidgetsPanelConfig`](../../sdk-ui/interfaces/interface.WidgetsPanelConfig.md)

Configuration for the widgets panel.
