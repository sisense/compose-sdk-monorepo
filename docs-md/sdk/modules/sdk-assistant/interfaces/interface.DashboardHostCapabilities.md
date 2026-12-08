---
title: DashboardHostCapabilities
---

# Interface DashboardHostCapabilities <Badge type="beta" text="Beta" />

What the dashboard on screen offers the Assistant. Provide it while the page
shows a dashboard or, for `navigation` alone, while it can show one.

- Provide a member only when the page can do it.
- Every handler except `subscribe` is async; reject to report a failure.
  `subscribe` returns its unsubscribe function.
- These describe the page; [DashboardPermissions](interface.DashboardPermissions.md) describe the user.

## Properties

### addWidget

> **addWidget**?: (`widget`, `options`?) => `Promise`\< [`AddWidgetResult`](interface.AddWidgetResult.md) \>

Adds a widget to the dashboard on screen. The host updates its own state
and saves the change. `options` carries the options of the new widget on
the dashboard and the layout to apply.

#### Parameters

| Parameter | Type |
| :------ | :------ |
| `widget` | [`WidgetProps`](../../sdk-ui/type-aliases/type-alias.WidgetProps.md) |
| `options`? | `AddWidgetOptions` |

#### Returns

`Promise`\< [`AddWidgetResult`](interface.AddWidgetResult.md) \>

***

### getDashboard

> **getDashboard**?: () => `Promise`\< [`DashboardProps`](../../sdk-ui/interfaces/interface.DashboardProps.md) \>

Read the dashboard currently on screen: its live state, including unsaved
changes.

The Assistant reads it once per message, for the model and for the
dashboard's badge, and again after `addWidget` to report what changed.

Must resolve to plain serializable data: strip callbacks and managers
(`onChange`, `persistence`), since the dashboard is sent to the model and
saved with the chat.

#### Returns

`Promise`\< [`DashboardProps`](../../sdk-ui/interfaces/interface.DashboardProps.md) \>

***

### navigation

> **navigation**?: [`DashboardNavigationCapabilities`](interface.DashboardNavigationCapabilities.md)

Changing which dashboard is shown. Concerns the page, so it may be
provided without any of the members above.

***

### subscribe

> **subscribe**?: (`listener`) => () => `void`

Tells the Assistant that what `getDashboard` would return has changed:
title, filters, widgets, layout, or *which* dashboard is open.

The same contract as React's `useSyncExternalStore`: call the listener
whenever what `getDashboard` would return has changed, after the new
state is readable. Calls are coalesced, so a host may call it on every
keystroke. On a call the Assistant refreshes the dashboard's badge; the
content is still read when the next message is sent.

Returns the unsubscribe function. Optional: without it, the badge is
refreshed when a handler changes and when a message is sent.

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
