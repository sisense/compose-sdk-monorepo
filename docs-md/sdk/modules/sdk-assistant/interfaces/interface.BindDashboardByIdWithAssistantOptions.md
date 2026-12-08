---
title: BindDashboardByIdWithAssistantOptions
---

# Interface BindDashboardByIdWithAssistantOptions <Badge type="beta" text="Beta" />

Options of [useBindDashboardByIdWithAssistant](../generative-ai/function.useBindDashboardByIdWithAssistant.md).

## Properties

### onActionRejected

> **onActionRejected**?: (`event`) => `void`

Called when an action of the Assistant on the dashboard did not succeed.

Not called for the user's own edits in the dashboard.

#### Parameters

| Parameter | Type |
| :------ | :------ |
| `event` | [`ActionRejectedEvent`](interface.ActionRejectedEvent.md) |

#### Returns

`void`

***

### onWidgetAdded

> **onWidgetAdded**?: (`event`) => `void`

Called after the Assistant added a widget to the dashboard.

Not called for the user's own edits in the dashboard.

#### Parameters

| Parameter | Type |
| :------ | :------ |
| `event` | [`WidgetAddedEvent`](interface.WidgetAddedEvent.md) |

#### Returns

`void`
