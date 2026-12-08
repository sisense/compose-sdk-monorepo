---
title: AddWidgetResult
---

# Interface AddWidgetResult <Badge type="beta" text="Beta" />

What the host reports back for an `addWidget` request.

## Properties

### accepted

> **accepted**: `boolean`

The host accepted the widget. A host that cannot wait for the save may
report that it accepted the request.

***

### reason

> **reason**?: `string`

Short, actionable, non-sensitive reason when not accepted.

***

### widgetId

> **widgetId**?: `string`

Id of the added widget when known: lets the Assistant refer to it later.
