---
title: PulseHostCapabilities
---

# Interface PulseHostCapabilities <Badge type="beta" text="Beta" />

Pulse host capabilities, provided by a host that can show the user's Pulse alerts (for
example the Sisense Fusion Pulse page).

Reading and changing alerts is not here: the Assistant does that with its own Pulse tools.
The host provides only what those tools cannot do.

## Properties

### navigation

> **navigation**?: `object`

Page navigation, provided wherever the host can show its Pulse page — on every page, not
only the Pulse page. Same contract as `dashboard.navigation`: the host only takes the
request, and the Assistant asks it once the reply ends.

#### Type declaration

> ##### `navigation.openPulsePage`
>
> **openPulsePage**?: (`target`) => `Promise`\< [`NavigationResult`](interface.NavigationResult.md) \>
>
> Show the Pulse page, highlighting `alertId` when one is given.
>
> ###### Parameters
>
>
> | Parameter | Type |
> | :------ | :------ |
> | `target` | `object` |
> | `target.alertId`? | `string` |
>
>
> ###### Returns
>
> `Promise`\< [`NavigationResult`](interface.NavigationResult.md) \>
>
>
>
>

***

### refresh

> **refresh**?: (`change`?) => `Promise`\< `void` \>

Asks the host to refresh what it shows after the Assistant persisted a change to an alert,
without a reload. After a create it names the new alert, so the host can show it first. A
rejection is ignored: the change is already persisted.

#### Parameters

| Parameter | Type |
| :------ | :------ |
| `change`? | [`PulseChange`](interface.PulseChange.md) |

#### Returns

`Promise`\< `void` \>
