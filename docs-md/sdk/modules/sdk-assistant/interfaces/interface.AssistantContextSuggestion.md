---
title: AssistantContextSuggestion
---

# Interface AssistantContextSuggestion <Badge type="beta" text="Beta" />

One question a host offers with a context item (see [AssistantContextItem.suggestions](interface.AssistantContextItem.md#suggestions)).

## Properties

### key

> **key**: `string`

Stable id for tracking and for telling one set from another.

***

### requiresSkills

> **requiresSkills**?: *readonly* `string`[]

Hidden unless the assistant serves these skills.

***

### requiresTools

> **requiresTools**?: *readonly* `string`[]

Hidden unless the assistant offers these tools (same gate as the Ideas).

***

### text

> **text**: `string`

The text shown on the tile and sent as the user's message when picked.
