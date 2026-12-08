---
title: ActionRejectedEvent
---

# Interface ActionRejectedEvent <Badge type="beta" text="Beta" />

Event of [BindDashboardByIdWithAssistantOptions.onActionRejected](interface.BindDashboardByIdWithAssistantOptions.md#onactionrejected).

## Properties

### action

> **action**: `"addWidget"`

The action that did not succeed.

***

### error

> **error**?: `unknown`

The underlying error, when the dashboard threw one.

***

### reason

> **reason**: `string`

The reason reported to the Assistant.
