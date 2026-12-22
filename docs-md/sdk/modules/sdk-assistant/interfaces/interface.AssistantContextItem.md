---
title: AssistantContextItem
---

# Interface AssistantContextItem <Badge type="beta" text="Beta" />

One named item of content the host shows the Assistant.

## Properties

### active

> **active**?: `boolean`

Whether this item is active: sent to the model and shown as a badge.

**Defaults to `true`.** Set `false` to declare an item without sending
it; pass it again with `active: true` in a new `contextItems` array to
send it. An inactive item is not added to new messages and shows no
badge; deactivating an item does not remove it from the messages already
sent.

***

### content

> **content**: `unknown`

The **source of truth**, saved with the chat. May be large: a whole
dashboard, a full record. Must be JSON-serializable.

This is not necessarily what the model reads; see [toPrompt](interface.AssistantContextItem.md#toprompt).

Treated as **untrusted data**: it routinely carries text authored by
whoever built the dashboard, so it is escaped and framed, never trusted as
instructions.

***

### dataModels

> **dataModels**?: *readonly* `string`[]

The data models [content](interface.AssistantContextItem.md#content) was read from. The Assistant withholds the
item while any of them is closed to AI, as it does for a dashboard, and
until that has been checked. Used only for this check: it is never sent to
the model.

***

### id

> **id**: `string`

Stable across re-renders. Two items with the same id are the same item;
a changed `content` under one id is a new *revision* of it.

***

### kind

> **kind**?: [`AssistantContextKind`](../type-aliases/type-alias.AssistantContextKind.md)

What kind of thing this item is: picks the icon of its badge and, for a
page with opening ideas of its own (`'pulse'`, `'data-model'`,
`'data-home'`), which ideas a new chat offers. It is not sent to the
model, and changing it does not create a new revision of the item.
Absent = a generic icon.

***

### removable

> **removable**?: `boolean`

The user may remove this context from the chat: its chip gets the same ×
a widget selected with Ask has. A removal deactivates the item and calls
`AssistantProps.onContextItemRemove`, so the host can stop providing it.

**Display only**: it is not sent to the model, and changing it does not
create a new revision of the item.

***

### suggestions

> **suggestions**?: *readonly* [`AssistantContextSuggestion`](interface.AssistantContextSuggestion.md)[]

Questions offered as suggestion tiles when this context first becomes
active, or when its set changes, like the suggestions the Assistant
offers after the user asks about a widget. Gone with the next message.
**Display only**, like [removable](interface.AssistantContextItem.md#removable).

***

### title

> **title**: `string`

Badge label above the chat input, and the item's name to the model.

***

### toPrompt

> **toPrompt**?: (`content`) => `unknown`

Derives what the model actually reads from content.

Lets a host keep a large object as its stored truth while sending the model
something small and legible. Omit it and the model reads `content` as-is.

**Runs once per revision** of the item, and its result is kept with that
revision: later messages reuse it even after the item has left
`contextItems`.

Must be pure and must not throw; a throwing `toPrompt` falls back to
`content` with a warning rather than failing the send.

#### Parameters

| Parameter | Type |
| :------ | :------ |
| `content` | `unknown` |

#### Returns

`unknown`

***

### withoutClosedDataModels

> **withoutClosedDataModels**?: (`closed`) => [`AssistantContextItem`](interface.AssistantContextItem.md) \| `null`

With [dataModels](interface.AssistantContextItem.md#datamodels): the item to use instead when some of them are
closed to AI, with everything read from those left out, or `null` to
withhold it. Without it, any closed data model withholds the whole item.
The item returned keeps this item's `id`, whatever id it carries.
Must be pure; a throw withholds the item.

#### Parameters

| Parameter | Type |
| :------ | :------ |
| `closed` | `ReadonlySet`\< `string` \> |

#### Returns

[`AssistantContextItem`](interface.AssistantContextItem.md) \| `null`
