---
title: DashboardPermissions
---

# Interface DashboardPermissions <Badge type="beta" text="Beta" />

What the current user may do on the dashboard. An absent member means
permitted.

## Properties

### widgetViewOnly

> **widgetViewOnly**?: `boolean`

The user may view the dashboard's widgets but not change them. When
`true`, the Assistant offers no action that changes the dashboard, and
its charts offer neither "add to dashboard" nor embed code, whatever
`capabilities` provide.
