---
title: useBindDashboardByIdWithAssistant
---

# Function useBindDashboardByIdWithAssistant <Badge type="beta" text="Beta" />

> **useBindDashboardByIdWithAssistant**(
  `dashboardByIdProps`,
  `assistantProps`?,
  `options`?): [`BindDashboardByIdWithAssistantResult`](../interfaces/interface.BindDashboardByIdWithAssistantResult.md)

Connects a `DashboardById` and an [Assistant](function.Assistant.md): the Assistant can read the dashboard on
screen, add widgets to it and follow its changes, within the current user's rights.

Spread the returned `dashboardByIdProps` into `DashboardById` and `assistantProps` into
`Assistant`. You keep full control of the layout: a side panel, a drawer, a tab or a modal. When
the dashboard switches (a new `dashboardOid`), the Assistant follows it without being remounted.

The Assistant is offered changes only when the user may make them: the user's view-only rights
on the dashboard are applied unless you pass `permissions` yourself.

Must be called inside the `SisenseContextProvider` that `DashboardById` uses.

`status` is also `unavailable` when the Sisense version is older than this package needs (see the
compatibility table in the package README). Mount the `Assistant` for `unavailable` too: it tells
the user why it is not available.

## Parameters

| Parameter | Type | Description |
| :------ | :------ | :------ |
| `dashboardByIdProps` | [`DashboardByIdProps`](../../sdk-ui/interfaces/interface.DashboardByIdProps.md) | The props you would pass to `DashboardById`. |
| `assistantProps`? | [`AssistantProps`](../interfaces/interface.AssistantProps.md) | Optional props of `Assistant`. Explicit `permissions` win over the ones<br />derived from the user's rights. Other props pass through unchanged. |
| `options`? | [`BindDashboardByIdWithAssistantOptions`](../interfaces/interface.BindDashboardByIdWithAssistantOptions.md) | Optional events about the Assistant's actions on the dashboard. |

## Returns

[`BindDashboardByIdWithAssistantResult`](../interfaces/interface.BindDashboardByIdWithAssistantResult.md)

Props to spread into `DashboardById` and into `Assistant`, and whether the Assistant is
available to the user.

## Example

```ts
import { useState } from 'react';
import { DashboardById } from '@sisense/sdk-ui';
import { Assistant, useBindDashboardByIdWithAssistant } from '@sisense/sdk-assistant';

export const AnalyticsPage = () => {
  const [isOpen, setIsOpen] = useState(true);
  const { dashboardByIdProps, assistantProps, status } = useBindDashboardByIdWithAssistant(
    { dashboardOid: 'your-dashboard-oid', config: { persist: true } },
    { onClose: () => setIsOpen(false) },
  );

  return (
    <div className="split-view">
      <DashboardById {...dashboardByIdProps} />
      {status !== 'loading' && isOpen && <Assistant {...assistantProps} />}
    </div>
  );
};
```
