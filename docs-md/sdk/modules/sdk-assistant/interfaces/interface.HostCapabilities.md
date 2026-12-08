---
title: HostCapabilities
---

# Interface HostCapabilities <Badge type="beta" text="Beta" />

What the embedding page offers the Assistant, grouped by the Sisense
application it concerns.

Each member is present only when the page can perform it, and each provided
handler is one interaction the Assistant may perform. Most members need their
application on screen; a group's `navigation` members need only a page that
can show it. Every member is optional: the Assistant offers only what is
provided.

## Properties

### dashboard

> **dashboard**?: [`DashboardHostCapabilities`](interface.DashboardHostCapabilities.md)

Provided when the page shows a dashboard, or (for `dashboard.navigation`
alone) when it can show one.

***

### host

> **host**?: `HostOwnCapabilities`

The page itself, described by the host. May be provided on any page,
alone or beside `dashboard` / `widget`: the one way a page that shows no
Sisense dashboard or widget (a home page, a portal) tells the Assistant
where the user is.

***

### pulse

> **pulse**?: [`PulseHostCapabilities`](interface.PulseHostCapabilities.md)

Provided when the host shows the user's Pulse alerts (for example the
Sisense Fusion Pulse page): opening the Pulse page, and refreshing it
after the Assistant changes an alert.

***

### widget

> **widget**?: [`WidgetHostCapabilities`](interface.WidgetHostCapabilities.md)

Provided only when the page shows a single widget: an editor, a
single-widget view. A widget editor opened from its dashboard provides
**both** `dashboard` and `widget`; a standalone widget page provides
`widget` alone.
