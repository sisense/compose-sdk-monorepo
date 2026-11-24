---
title: UseCustomWidgetsResult
---

# Type alias UseCustomWidgetsResult

> **UseCustomWidgetsResult**: `object`

Result of the `useCustomWidgets` hook.

## Type declaration

### `getCustomWidget`

**getCustomWidget**: (`customWidgetType`) => [`CustomWidgetComponent`](type-alias.CustomWidgetComponent.md) \| `undefined`

Gets a custom widget registered through this hook (or the framework adapter). Answers for that
registration only: a widget plugin's widget is not returned, and a registration under a key a
plugin also holds is returned although the plugin's widget renders until the plugin is removed.

#### Parameters

| Parameter | Type |
| :------ | :------ |
| `customWidgetType` | `string` |

#### Returns

[`CustomWidgetComponent`](type-alias.CustomWidgetComponent.md) \| `undefined`

***

### `hasCustomWidget`

**hasCustomWidget**: (`customWidgetType`) => `boolean`

Checks if a custom widget is registered through this hook (or the framework adapter). Answers
for that registration only: a widget plugin's widget is not reported, and a registration under
a key a plugin also holds is reported although the plugin's widget renders until the plugin is
removed.

#### Parameters

| Parameter | Type |
| :------ | :------ |
| `customWidgetType` | `string` |

#### Returns

`boolean`

***

### `registerCustomWidget`

**registerCustomWidget**: <`T`>(`customWidgetType`, `customWidget`) => `void`

Registers a custom widget. A key a widget plugin also holds is kept and takes effect when the
plugin is removed.

#### Type parameters

| Parameter | Default |
| :------ | :------ |
| `T` | [`CustomWidgetComponentProps`](../interfaces/interface.CustomWidgetComponentProps.md) |

#### Parameters

| Parameter | Type |
| :------ | :------ |
| `customWidgetType` | `string` |
| `customWidget` | [`CustomWidgetComponent`](type-alias.CustomWidgetComponent.md)\< `T` \> |

#### Returns

`void`

***

### `unregisterCustomWidget`

**unregisterCustomWidget**: (`customWidgetType`) => `void`

Unregisters a legacy custom widget for the given type name.

#### Parameters

| Parameter | Type |
| :------ | :------ |
| `customWidgetType` | `string` |

#### Returns

`void`
