---
title: StarterPrompt
---

# Interface StarterPrompt <Badge type="beta" text="Beta" />

A starter prompt the host adds to the welcome screen of the Assistant.

## Properties

### icon

> **icon**?: [`StarterPromptIcon`](../type-aliases/type-alias.StarterPromptIcon.md)

Icon next to the label. If not specified, a default icon is shown.

***

### label

> **label**: `string`

Text of the button on the welcome screen. Shown exactly as passed.
A label too long for its button is cut with "…" and shown in full on
hover; keep labels to about 40 characters so they fit in a narrow panel.

***

### prompt

> **prompt**: `string`

Text sent to the Assistant when the user picks the starter prompt.
Sent exactly as passed.
