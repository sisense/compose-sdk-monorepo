---
title: BindDashboardByIdWithAssistantResult
---

# Interface BindDashboardByIdWithAssistantResult <Badge type="beta" text="Beta" />

What [useBindDashboardByIdWithAssistant](../generative-ai/function.useBindDashboardByIdWithAssistant.md) returns.

## Properties

### assistantProps

> **assistantProps**: [`AssistantProps`](interface.AssistantProps.md)

Props for `Assistant`: the input props plus the dashboard's capabilities and permissions.

***

### dashboardByIdProps

> **dashboardByIdProps**: [`DashboardByIdProps`](../../sdk-ui/interfaces/interface.DashboardByIdProps.md)

Props for `DashboardById`: the input props plus the binding.

***

### status

> **status**: [`AssistantAvailabilityStatus`](../type-aliases/type-alias.AssistantAvailabilityStatus.md)

Whether the Assistant can be used by the current user: `loading` until the app settings are
known, `unavailable` when the user has no AI Assistant access, `ready` otherwise. Use it to
hide your own "Ask AI" button while the Assistant is `unavailable`.
