---
title: AssistantConfig
---

# Interface AssistantConfig <Badge type="beta" text="Beta" />

Configuration of the Assistant.

## Properties

### artifacts

> **artifacts**?: `object`

Configuration for the artifacts

#### Type declaration

> ##### `artifacts.chart`
>
> **chart**?: [`ChartArtifactConfig`](../type-aliases/type-alias.ChartArtifactConfig.md)
>
> Configuration for the chart artifact
>
>

***

### contextItems

> **contextItems**?: `object`

Configuration for the context items: what the user and the host put in
front of the model.

#### Type declaration

> ##### `contextItems.maxSelectedWidgets`
>
> **maxSelectedWidgets**?: `number`
>
> How many dashboard widgets not yet sent with a message may be
> selected at once ("Ask AI" on a widget). Past the limit the oldest
> of them is dropped. `1` gives replace-only behaviour for widgets not
> yet sent. A widget already sent stays selected and does not count
> against the limit, so the selection may hold more widgets than the
> limit; it is dropped only when the chat has no room for more chips.
> The limit applies to the widgets the host passes in
> `AssistantProps.selectedWidgetIds` as well: of `[a, b, c]`, none of
> them sent, with a limit of `2`, `[b, c]` stay, and
> `onWidgetSelectionChange` reports `[b, c]`.
>
> The Assistant sends at most 8 active context items with a message,
> among them the page, the dashboard, the selected widgets and the
> items added with `+`.
> Widgets of the open dashboard added with `+` count with the
> selections. Past 8, the other items added with `+` are left out
> first, then the host's `contextItems`, then the widgets of the open
> dashboard added with `+`. Selections are left out only when the
> page, the dashboard and the selections alone exceed 8. The badges of
> items left out stay.
>
> If not specified, the default value is `1`.
>
> ##### `contextItems.separators`
>
> **separators**?: `object`
>
> The separators in the chat thread: a labelled line above a user
> message whose referenced dashboards and widgets differ from the
> previous user message's.
>
> > ###### `separators.enabled`
> >
> > **enabled**?: `boolean`
> >
> > Boolean flag indicating whether the separators are drawn.
> >
> > If not specified, the default value is `true`.
> >
> >
>
>
