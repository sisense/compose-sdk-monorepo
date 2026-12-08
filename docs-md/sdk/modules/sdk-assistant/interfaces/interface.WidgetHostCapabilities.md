---
title: WidgetHostCapabilities
---

# Interface WidgetHostCapabilities <Badge type="beta" text="Beta" />

What the widget on screen offers the Assistant. Provide it only while the
page shows a single widget: an editor, a single-widget view, a preview.

Same conventions as [DashboardHostCapabilities](interface.DashboardHostCapabilities.md): provide a member only
when the page can do it, `getWidget` is async and a rejection reports a
failure, and `subscribe` returns its unsubscribe function. A page that also
shows the widget's dashboard provides `dashboard` as well.

## Properties

### getWidget

> **getWidget**?: () => `Promise`\< [`WidgetProps`](../../sdk-ui/type-aliases/type-alias.WidgetProps.md) \| `null` \>

The widget currently open in the host: the live working copy, including
edits the user has not applied or saved.

Must resolve to plain, serializable `WidgetProps` with a stable `id`; a
host editing a brand-new widget gives it a stable temporary id for the
editing session. Strip callbacks and managers: the widget is sent to the
model and saved with the chat.

Return the widget in the **same shape** `getDashboard().widgets` carries
it in when unedited: when the two are identical, the Assistant sends the
model a pointer to the dashboard's copy instead of the full widget again.

Resolve `null` when nothing is open; reject only on failure. When the
editor closes, stop providing `widget` altogether.

#### Returns

`Promise`\< [`WidgetProps`](../../sdk-ui/type-aliases/type-alias.WidgetProps.md) \| `null` \>

***

### subscribe

> **subscribe**?: (`listener`) => () => `void`

Same contract as [DashboardHostCapabilities.subscribe](interface.DashboardHostCapabilities.md#subscribe): call the
listener when what `getWidget` would return has changed (the working
copy, or which widget is open), after the new state is readable. Calls are
coalesced. On a call the Assistant refreshes the widget's badge.

#### Parameters

| Parameter | Type |
| :------ | :------ |
| `listener` | () => `void` |

#### Returns

> > (): `void`
>
> ##### Returns
>
> `void`
>
>
