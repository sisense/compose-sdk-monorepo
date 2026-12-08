---
title: AssistantProps
---

# Interface AssistantProps <Badge type="beta" text="Beta" />

Props of the [Assistant](../generative-ai/function.Assistant.md) component. Every prop may change while the
Assistant is mounted: it follows the new values without being remounted.

## Properties

### autoFocus

> **autoFocus**?: `boolean`

Move focus into the chat input when the Assistant mounts with `true`, and
each time the prop changes from `false` to `true`. Focus moves when the
input is shown, which can be after the first render. Does nothing while
the input is disabled, or when focus is already inside the Assistant.

A host that keeps the Assistant mounted while hidden can pass its own
"is open" flag.

#### Default

```ts
false
```

***

### capabilities

> **capabilities**?: [`HostCapabilities`](interface.HostCapabilities.md)

What the page on screen offers the Assistant: the dashboard or widget it
shows and the actions the Assistant may take on it. Leave out what the
page cannot do.

Memoize the handlers: when a handler changes, the Assistant updates its
actions, and the chat in progress is kept.

***

### config

> **config**?: [`AssistantConfig`](interface.AssistantConfig.md)

Configuration of the Assistant. Changes are applied without remounting:
the chat in progress is kept.

***

### contextItems

> **contextItems**?: [`AssistantContextItem`](interface.AssistantContextItem.md)[]

Named items for content the Assistant cannot read by itself, such as a
record or a custom page. An active item is shown as a badge above the chat
input and sent to the model with the next message.

The order is the display order. Keep the array stable between renders: a
new array resets which items are active to their `active` flags, so an
item the user removed comes back while you still pass it as active. New
`content` under the same `id` is a new revision: earlier messages keep the
content they were sent with.

***

### onClose

> **onClose**?: () => `void`

Called when the user closes the Assistant with its close button. The close
button is shown only when this prop is set.

#### Returns

`void`

***

### onContextItemRemove

> **onContextItemRemove**?: (`id`) => `void`

Called with the id of a `removable` context item when the user removes it
from the chat with its ×. The item is already inactive; stop passing it in
`contextItems`.

#### Parameters

| Parameter | Type |
| :------ | :------ |
| `id` | `string` |

#### Returns

`void`

***

### onWidgetSelectionChange

> **onWidgetSelectionChange**?: (`widgetIds`) => `void`

Called with the ids of the widgets in the chat: the selected ones
(`selectedWidgetIds`), oldest first, then the ones of the open dashboard
the user added with `+`. Called on mount, whenever that list or the open
dashboard changes, and with `[]` when the Assistant unmounts. While the
Assistant re-reads the dashboard after a `subscribe` notification, calls
wait for that read. Use it to mark those widgets on the dashboard.

Store the list as given and pass it back in `selectedWidgetIds`: it
already holds the result of the Assistant's own rules and of the limit,
and passing it back changes nothing.

#### Parameters

| Parameter | Type |
| :------ | :------ |
| `widgetIds` | `string`[] |

#### Returns

`void`

***

### permissions

> **permissions**?: [`AssistantPermissions`](interface.AssistantPermissions.md)

What the current user may do. The Assistant does not offer an action the
user may not take.

When this prop is absent, every action that `capabilities` offers is
allowed: pass the user's rights, or use
[useBindDashboardByIdWithAssistant](../generative-ai/function.useBindDashboardByIdWithAssistant.md), which derives them.

***

### selectedWidgetIds <Badge type="beta" text="Beta" />

> **selectedWidgetIds**?: `string`[]

The ids of the widgets of the open dashboard in the chat, as the host
wants them: your "Ask AI" on a widget adds its id. The same list that
`onWidgetSelectionChange` reports, so you can pass the reported list
straight back.

The Assistant compares the list by content: a new array with the same
ids is no change. When the list changes, and once on mount, the chat is
made to match it:

- a widget in the list and not in the chat is selected, in list order.
  It gets a badge above the chat input and the Widget Suggestions, and
  counts against `config.contextItems.maxSelectedWidgets`: past the
  limit the oldest selection not yet sent with a message is dropped;
- a widget in the chat and not in the list leaves the chat, also when the
  user added it with `+`;
- a widget already in the chat stays as it is.

Between changes of the list, the chat follows the Assistant's own rules:
when the open dashboard changes, the selected widgets move into the
chat's chips, as many as the chat has room for, and leave the reported
list; when the user returns to their dashboard outside the editor, they
are selected again, and `onWidgetSelectionChange` reports their ids
again. When the widget editor opens, they move into the chips the same
way but stay in the reported list, because their dashboard is still the
one open; they are selected again when the editor closes. A widget that
left the dashboard is dropped, and the user may remove a widget with its
× or add one with `+`. The Assistant does not undo these changes because the
list still holds the old ids: it reports the result through
`onWidgetSelectionChange`. Store the reported list and pass it back, and
the two stay in sync.

When this prop is absent, the host selects nothing, and the chat holds
only the widgets the user adds with `+`. Going from a list to absent
leaves the chat as it is.

#### Example

```ts
const [widgetIds, setWidgetIds] = useState<string[]>([]);
// your own "Ask AI" button on a widget:
const askAi = (id: string) =>
  setWidgetIds((ids) => (ids.includes(id) ? ids : [...ids, id]));

<Assistant
  selectedWidgetIds={widgetIds}
  onWidgetSelectionChange={setWidgetIds}
/>;
```
