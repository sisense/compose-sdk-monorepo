---
title: DashboardFiltersPanelPendingChangesChangedEvent
---

# Interface DashboardFiltersPanelPendingChangesChangedEvent <Badge type="beta" text="Beta" />

Event triggered when filter changes start or stop waiting for the user to apply them, which
can only happen while "Update on Every Change" is off.

## Properties

### payload

> **payload**: `boolean`

Is there a filter change the user has not applied yet?

***

### type

> **type**: `"filtersPanel/pendingChanges/changed"`

Event type.
