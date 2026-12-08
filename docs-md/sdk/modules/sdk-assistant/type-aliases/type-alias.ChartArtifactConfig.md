---
title: ChartArtifactConfig
---

# Type alias ChartArtifactConfig <Badge type="beta" text="Beta" />

> **ChartArtifactConfig**: `object`

Configuration of the chart the Assistant draws in the chat.

## Type declaration

### `embedCode`

**embedCode**?: `object`

Configuration for the embed code the chart offers

> #### `embedCode.enabled`
>
> **enabled**?: `boolean`
>
> Boolean flag indicating whether the embed code is enabled.
>
> If not specified, the default value is `true`.
>
>

***

### `narrative`

**narrative**?: `object`

Configuration for the narrative the chart shows

> #### `narrative.enabled`
>
> **enabled**?: `boolean`
>
> Boolean flag indicating whether the narrative is enabled.
>
> If not specified in `AssistantConfig`, the default value is `false`.
>
>
