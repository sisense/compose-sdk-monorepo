---
title: AssistantPermissions
---

# Interface AssistantPermissions <Badge type="beta" text="Beta" />

What the current user may do, grouped like [HostCapabilities](interface.HostCapabilities.md). A
separate prop on purpose: describe the page in `capabilities` and the user's
rights here, so one capabilities object serves every user of the page.

An absent group or member means permitted.

## Properties

### dashboard

> **dashboard**?: [`DashboardPermissions`](interface.DashboardPermissions.md)
