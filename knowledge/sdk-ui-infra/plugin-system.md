---
type: Module
title: Plugin system
description: How sdk-ui accepts host-supplied `Plugin` manifests — version and name validation, plain-data sanitization and data-slot warnings at registration, conversion of each widget plugin into a `custom:` widget definition, and the mounts that put the definition registry and `PluginContext` in the tree.
resource: packages/sdk-ui/src/infra/plugins
tags: [sdk-ui, infra, plugins, extension-point, widgets]
---

## Purpose

A plugin is a declarative manifest (`name`, `version`, `requiredApiVersion`, `pluginType`, payload) a host passes to `SisenseContextProvider` or, in Angular/Vue, through the plugin context connector. This directory validates the list once per `plugins` reference, makes each manifest safe to serialize, turns every widget plugin's `customWidget` into a widget definition in the registry's `'plugin'` tier, and exposes the valid plugins on `PluginContext`. Only `pluginType: 'widget'` exists today; design intent lives in `packages/sdk-ui/src/infra/plugins/__dev-docs__/`.

## Entry point

| What                                               | Where                                                                                                                                               | API level                                                                                                               |
| -------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `Plugin`, `BasePluginInfo`                         | `packages/sdk-ui/src/infra/plugins/types.ts#Plugin`, `#BasePluginInfo`                                                                              | @beta (`packages/sdk-ui/src/public-api/beta.ts#Plugin`, `#BasePluginInfo`)                                              |
| `WidgetPlugin` and `CustomVisualization*` types    | `infra/plugins/widget-plugins/types.ts#WidgetPlugin`                                                                                                | @beta (`public-api/beta.ts#WidgetPlugin`); see [CustomWidget](../sdk-ui-widgets/custom-widget.md)                       |
| `PluginValidationResult`                           | `infra/plugins/types.ts#PluginValidationResult`                                                                                                     | not exported                                                                                                            |
| `getValidPlugins`                                  | `infra/plugins/validate-plugins.ts#getValidPlugins` (`#validatePlugins`, `#withPlainDataPanel`, `#warnAboutDataSlotProblems`)                       | not exported                                                                                                            |
| `asPlainData`                                      | `infra/plugins/as-plain-data.ts#asPlainData`                                                                                                        | not exported                                                                                                            |
| `findDataSlotProblems`, `RESERVED_DATA_SLOT_NAMES` | `infra/plugins/data-slot-checks.ts#findDataSlotProblems`, `#RESERVED_DATA_SLOT_NAMES`                                                               | not exported                                                                                                            |
| `useValidatedPlugins`, `EMPTY_PLUGINS`             | `infra/plugins/use-validated-plugins.ts#useValidatedPlugins`, `#EMPTY_PLUGINS`                                                                      | not exported                                                                                                            |
| `PluginContext`, `PLUGIN_CONTEXT_MISSING_MESSAGE`  | `infra/plugins/plugin-context.ts#PluginContext`, `#PLUGIN_CONTEXT_MISSING_MESSAGE`                                                                  | not exported                                                                                                            |
| `PluginProvider`, `usePlugins`                     | `infra/plugins/plugin-provider.tsx#PluginProvider`, `infra/plugins/use-plugins.ts#usePlugins`                                                       | not exported                                                                                                            |
| `PluginRegistryMount`                              | `infra/plugins/plugin-registry-mount.tsx#PluginRegistryMount`                                                                                       | not exported                                                                                                            |
| `DefaultWidgetRegistryMount`                       | `infra/plugins/default-registry-mount.tsx#DefaultWidgetRegistryMount`                                                                               | not exported                                                                                                            |
| `CustomPluginContextProvider`                      | `infra/plugins/custom-plugin-context-provider.tsx#CustomPluginContextProvider`                                                                      | @internal (`packages/sdk-ui/src/modules/internal/public-api/internal.ts#CustomPluginContextProvider`)                   |
| `toWidgetDefinition`, `toLegacyWidgetDefinition`   | `infra/plugins/widget-plugins/to-widget-definition.ts#toWidgetDefinition`, `widget-plugins/to-legacy-widget-definition.ts#toLegacyWidgetDefinition` | not exported                                                                                                            |
| `resolvePluginAbilities`                           | `infra/plugins/widget-plugins/resolve-plugin-abilities.ts#resolvePluginAbilities`                                                                   | @sisenseInternal (`packages/sdk-ui/src/modules/sisense-internal/public-api/sisense-internal.ts#resolvePluginAbilities`) |
| `plugins` prop                                     | `packages/sdk-ui/src/props.tsx#plugins` on `SisenseContextProviderProps`                                                                            | @internal                                                                                                               |

## Contract

### Validation (`infra/plugins/validate-plugins.ts#getValidPlugins`)

Run once per `plugins` reference, in this order:

1. **Name** — a `plugin.name` already seen is invalid; the first occurrence wins (`#validatePlugins`).
2. **API version** — `requiredApiVersion` is a semver range checked with `semver.satisfies` against `__PACKAGE_VERSION__` with any prerelease suffix stripped (`2.20.0-alpha.1` → `2.20.0`, `#normalizeSdkVersion`); an empty range is incompatible (`#isVersionCompatible`).
3. **Plain data** — `customWidget.dataPanel` goes through `asPlainData`; dropped leaves are warned about by path, the plugin stays valid (`#withPlainDataPanel`).
4. **Data slots** — `findDataSlotProblems(customWidget.dataPanel.config.inputs)` warns per problem; the plugin stays valid (`#warnAboutDataSlotProblems`).

`useValidatedPlugins` then keeps `pluginType === 'widget'` and maps each `customWidget` through `toWidgetDefinition` (a plugin with no `customWidget` stays in the context but adds no definition).

Console messages (verbatim templates; invalid plugins are logged as `` `[Plugin] ${result.reason}` ``):

```text
Plugin "${plugin.name}" is duplicated. Only the first occurrence will be loaded.
Plugin "${plugin.name}" requires API versions ${plugin.requiredApiVersion}, but current SDK version is ${sdkVersion}.
[Plugin] "${plugin.name}": the value at "${path}" is not plain data and was dropped. A data panel configuration must survive structuredClone.
[Plugin] "${plugin.name}": data slot "${String(slotName)}" ${message}
[Plugin] Plugin "${pluginName}" declares invalid widget abilities (${invalid.join(', ')}); they are ignored and the defaults apply.
```

### Data-slot checks (`infra/plugins/data-slot-checks.ts`)

```ts
export const RESERVED_DATA_SLOT_NAMES: readonly string[] = ['filters', 'color'];
```

| Check                 | Flags                                                                 | Message (follows `data slot "<name>"`)                                                                                                              |
| --------------------- | --------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `#checkMaxItems`      | `maxItems` present but not an integer ≥ 1                             | `has maxItems ${JSON.stringify(slot.maxItems)}; maxItems must be a whole number of at least 1.`                                                     |
| `#checkCamelCaseName` | `name !== camelCase(name)`                                            | `has a name that is not camelCase; saved widgets load its items under "${camelCase(slot.name)}".`                                                   |
| `#checkReservedName`  | `camelCase(name)` in `RESERVED_DATA_SLOT_NAMES` (`Filters` too)       | `has a name reserved by hosts; choose another name.`                                                                                                |
| `#checkUniqueName`    | same `camelCase(name)` as an earlier slot (a `filters` key is exempt) | `has the same saved key "${key}" as data slot "${String(earlier.name)}"; saved widgets keep the items of only one of them.`                         |
| `#checkDisplayName`   | `displayName` equals another slot's `name`                            | `has the displayName "${slot.displayName}", which is the name of another data slot; a host may apply that slot's color settings to the wrong slot.` |
| `#checkVisibleWhen`   | `visibleWhen` that `isValidCondition` rejects                         | `has a visibleWhen condition the SDK cannot read; the slot is always shown.`                                                                        |

Non-array `inputs` and non-object slots are ignored, not rejected (`#findDataSlotProblems`).

### Plain data (`infra/plugins/as-plain-data.ts#asPlainData`)

Keeps what `JSON.stringify`, `structuredClone` and `postMessage` agree on; recasts any `[object Object]` (class instances included) into a fresh plain object; drops functions, symbols, non-finite numbers, `undefined` array elements, `Date`/`Map`/`Set`/`RegExp`/typed arrays and cycles by path. Returns the original object when nothing changed — compare by identity, not by empty `droppedPaths`. The host-visible consequences are recorded in [Widget definitions](../sdk-ui-widgets/widget-definitions.md) and [Widget metadata](../sdk-ui-widgets/widget-metadata.md).

### Context

```ts
export const PLUGIN_CONTEXT_MISSING_MESSAGE =
  'PluginContext is missing. Ensure PluginProvider (or a compatible provider) is an ancestor.';
```

`PluginContext` defaults to `null`; `usePlugins` throws that message without a provider and returns `{ hasPlugin(name), getPlugin(name) }` over `widgetPlugins` (`infra/plugins/use-plugins.ts#usePlugins`).

## How it connects

- **Mount points**: `SisenseContextTree` renders `<PluginRegistryMount plugins={plugins ?? EMPTY_PLUGINS}>` inside `ModuleProvider` (`packages/sdk-ui/src/infra/contexts/sisense-context/sisense-context-tree.tsx#SisenseContextTree`); `CustomPluginContextProvider` renders the same mount for the wrappers and throws its `error` prop first (`custom-plugin-context-provider.tsx#CustomPluginContextProvider`). The wrappers feed it through `createPluginContextConnector` (`packages/sdk-ui-angular/src/lib/component-wrapper-helpers/context-connectors.ts#createPluginContextConnector`, `packages/sdk-ui-vue/src/helpers/context-connectors/plugin-context-connector.ts#createPluginContextConnector`).
- **Registry**: `PluginRegistryMount` renders `WidgetDefinitionRegistryProvider` with `BUILT_IN_WIDGET_DEFINITIONS` and the plugin definitions, around `PluginProvider` (`plugin-registry-mount.tsx#PluginRegistryMount`). Tiers, keys and lookup are in [Widget definitions](../sdk-ui-widgets/widget-definitions.md).
- **Default mount**: `DefaultWidgetRegistryMount` mounts built-ins only when no registry is above; the public `Chart` uses it to render without a provider (`packages/sdk-ui/src/domains/visualizations/components/chart/chart.tsx#Chart`).
- **Conversion**: `toWidgetDefinition` keys `custom:<customWidget.name>`, `widgetType: 'custom'`, abilities from `resolvePluginAbilities`; `toLegacyWidgetDefinition` serves `useCustomWidgets` and the wrappers' adapter (`packages/sdk-ui/src/infra/contexts/custom-widgets-provider/use-custom-widgets.ts#registerCustomWidget`) with `PLUGIN_ABILITY_DEFAULTS`. Ability rules: [Widget identity](../sdk-ui-widgets/widget-identity.md). Rendering: [CustomWidget](../sdk-ui-widgets/custom-widget.md).
- `usePlugins` has no production caller today; widget rendering reads the definition registry, not `PluginContext`.

## Invariants and traps

1. Plugins are never fatal: a bad name, version, data panel, slot or ability is a `console.warn` and the plugin is skipped or registered with defaults. Contrast the [module system](./module-system.md), which throws at boot.
2. `PluginRegistryMount` is a component, not a hook in the provider, so validation runs inside the provider's error boundary (`plugin-registry-mount.tsx#PluginRegistryMount`); keep it below `ErrorBoundary`.
3. Validation is memoized on the `plugins` reference (`use-validated-plugins.ts#useValidatedPlugins`); a new array each render re-validates, re-warns and reconciles the registry. Default to `EMPTY_PLUGINS`, never an inline `[]`. The Angular connector passes `?? []` on each app load (`packages/sdk-ui-angular/src/lib/component-wrapper-helpers/context-connectors.ts#createPluginContextConnector`).
4. Uniqueness is by `plugin.name`, but definitions are keyed by `customWidget.name`; two plugins declaring the same widget name collapse onto one key (see [Widget identity](../sdk-ui-widgets/widget-identity.md)).
5. The plugin returned by `getValidPlugins` may differ from the manifest passed in (plain-data recast); downstream code must read the validated copy, never the host's original.
6. `Plugin` is @beta but the `plugins` prop on `SisenseContextProviderProps` is @internal (`packages/sdk-ui/src/props.tsx#plugins`), so the prop is absent from public docs.

## Related

- [Widget definitions](../sdk-ui-widgets/widget-definitions.md) - the registry this feeds and its tiers
- [CustomWidget](../sdk-ui-widgets/custom-widget.md) - how a plugin's visualization renders
- [Widget metadata](../sdk-ui-widgets/widget-metadata.md) - `DataPanelInput`, slot rules, plain-data promise
- [Widget identity](../sdk-ui-widgets/widget-identity.md) - abilities and `custom:` keys
- [Module system](./module-system.md) - the internal extension point mounted just above
- [Sisense context providers](./sisense-context.md) - the provider tree that renders the mount
