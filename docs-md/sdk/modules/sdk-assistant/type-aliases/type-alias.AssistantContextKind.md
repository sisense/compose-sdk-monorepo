---
title: AssistantContextKind
---

# Type alias AssistantContextKind <Badge type="beta" text="Beta" />

> **AssistantContextKind**: `"dashboard"` \| `"data-home"` \| `"data-model"` \| `"data-model-table"` \| `"pulse"` \| `"widget"`

What kind of thing a context item is: picks the icon of its badge, and
which of the Assistant's welcome ideas fit the page that lends it.

New kinds may be added in a minor release: a consumer that keys a record or
a switch on this union should keep a default for kinds it does not know.
`'data-model'`, `'data-model-table'` and `'data-home'` name a data model,
a table selected in it, and a page listing the user's data models.
