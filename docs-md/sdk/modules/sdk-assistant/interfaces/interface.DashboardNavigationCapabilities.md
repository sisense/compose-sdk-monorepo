---
title: DashboardNavigationCapabilities
---

# Interface DashboardNavigationCapabilities <Badge type="beta" text="Beta" />

Changing which dashboard, or which single widget, the host page shows.

Concerns the page, unlike the other members of
[DashboardHostCapabilities](interface.DashboardHostCapabilities.md): provide it whenever the page **can** show
a dashboard, including pages that show none (e.g. a home page).

The Assistant never calls these while a reply is streaming, so a host that
remounts the Assistant on navigation does not cut the reply short. A
navigation the Assistant asks for runs after the reply that asked for it has
ended and the chat has been saved (or the save has failed). One the user
clicks runs at once, or, during a reply, once the reply has ended.

## Properties

### openAnalyticsHome

> **openAnalyticsHome**?: () => `Promise`\< [`NavigationResult`](interface.NavigationResult.md) \>

Show the Analytics home page in the host: the page listing the user's
dashboards. The host decides on routing, unsaved changes and policy; it
may refuse with `accepted: false`. Reject to report a failure.

Provide it on the same pages as `openDashboardById`: whenever the page
can show the Analytics home, including pages that show no dashboard.

#### Returns

`Promise`\< [`NavigationResult`](interface.NavigationResult.md) \>

***

### openDashboardById

> **openDashboardById**?: (`target`) => `Promise`\< [`NavigationResult`](interface.NavigationResult.md) \>

Show a saved Sisense dashboard in the host, for hosts that work with
saved dashboards. The host decides on routing, unsaved changes and policy;
it may refuse with `accepted: false`. Reject to report a failure.

The Assistant has already read the dashboard from the server with the
user's rights, so the host is never asked to open an invented or foreign
id.

#### Parameters

| Parameter | Type |
| :------ | :------ |
| `target` | [`OpenDashboardByIdTarget`](interface.OpenDashboardByIdTarget.md) |

#### Returns

`Promise`\< [`NavigationResult`](interface.NavigationResult.md) \>

***

### openWidgetById

> **openWidgetById**?: (`target`) => `Promise`\< [`NavigationResult`](interface.NavigationResult.md) \>

Show one saved Sisense widget in the host. The host decides how to show
it (Sisense Fusion, for example, opens the widget editor or a full-screen
view, depending on the user's rights on the widget) and may refuse with
`accepted: false`. Reject to report a failure.

The Assistant calls it when the user opens a widget from its list of
assets, never on the model's request. During a reply the call waits for
the reply to end, and the last navigation asked for wins. Leave it out
when the host cannot show a single widget: the Assistant then offers no
way to open one.

#### Parameters

| Parameter | Type |
| :------ | :------ |
| `target` | [`OpenWidgetByIdTarget`](interface.OpenWidgetByIdTarget.md) |

#### Returns

`Promise`\< [`NavigationResult`](interface.NavigationResult.md) \>
