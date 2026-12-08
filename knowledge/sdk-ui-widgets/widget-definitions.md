---
type: Module
title: Widget definition registry
description: The `WidgetDefinition` type, the three-tier `WidgetDefinitionRegistry` that stores built-in, plugin and legacy custom widget definitions, the root and view React contexts that expose it, the `useWidgetMetadata` view that projects it to plain metadata, and the type-erasure helpers used to store and render heterogeneous definitions.
resource: packages/sdk-ui/src/domains/widgets/widget-definitions
tags: [sdk-ui, widgets, registry, plugins]
---

## Purpose

A widget definition is a widget type's [metadata](./widget-metadata.md) plus its React parts (body, design panel, icon). The registry holds one definition per [widget key](./widget-identity.md) per tier, so that plugin widgets, legacy `useCustomWidgets` registrations and SDK-shipped widgets resolve through one lookup. Hosts read it to render widget bodies — every custom body, and the chart and pivot bodies — and to resolve the abilities of plugin widget types.

## Entry point

Paths are relative to `packages/sdk-ui/src/domains/widgets/widget-definitions`. "sisense-internal" = `packages/sdk-ui/src/modules/sisense-internal/public-api/sisense-internal.ts`. One symbol of this directory is exported from that entry, @sisenseInternal: `useWidgetMetadata` (`use-widget-metadata.ts#useWidgetMetadata`, sisense-internal `sisense-internal.ts#useWidgetMetadata`), which hands a host plain [metadata](./widget-metadata.md), never a definition. The registry itself is on no entry and so carries no release tag — the view hook `useWidgetDefinitionRegistry`, the root, the provider, the contexts, `WidgetDefinitionRegistry`, `ErasedWidgetDefinition`, `ReadonlyWidgetDefinitionRegistry`, `WidgetDefinitionSource` and every writer. A host registers through `useCustomWidgets` (@public). The barrel `index.ts#evaluateCondition` also re-exports metadata and condition symbols whose levels are listed in [widget-metadata](./widget-metadata.md).

| What             | Where                                                                                                                                                                                                                                                                                                                 |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Definition types | `WidgetDefinition<Props>` `types.ts#WidgetDefinition`, `#ErasedWidgetDefinition`, `#VisualizationLikeProps`, `#ErasedVisualizationProps` — `types.ts`                                                                                                                                                                 |
| Registry class   | `WidgetDefinitionRegistry` — `widget-definition-registry.ts#WidgetDefinitionRegistry`                                                                                                                                                                                                                                 |
| Registry types   | `#WidgetDefinitionSource`, `#RuntimeWidgetDefinitionSource`, `#InternalWidgetDefinitions`, `#ReadonlyWidgetDefinitionRegistry` — `widget-definition-registry.ts`; `ErasedWidgetDefinition` — `types.ts#ErasedWidgetDefinition`                                                                                        |
| Contexts         | `WidgetDefinitionRegistryContext` (view) `widget-definition-registry-context.tsx#WidgetDefinitionRegistryContext`, `WidgetDefinitionRegistryRootContext` (root) `#WidgetDefinitionRegistryRootContext` — `widget-definition-registry-context.tsx`                                                                     |
| Provider         | `WidgetDefinitionRegistryProvider` — `widget-definition-registry-context.tsx#WidgetDefinitionRegistryProvider`                                                                                                                                                                                                        |
| Hooks            | `#useWidgetDefinitionRegistry` (view), `#useWidgetDefinitionRegistryRoot` (root) — `widget-definition-registry-context.tsx`; `useCustomWidgetDefinition` — `use-custom-widget-definition.ts#useCustomWidgetDefinition`; `useBuiltInWidgetDefinition` — `use-built-in-widget-definition.ts#useBuiltInWidgetDefinition` |
| Metadata view    | `useWidgetMetadata` `use-widget-metadata.ts#useWidgetMetadata`, `#toWidgetMetadata` — `use-widget-metadata.ts` (@sisenseInternal, sisense-internal `sisense-internal.ts#useWidgetMetadata`)                                                                                                                           |
| Erasure          | `eraseWidgetDefinition` `erase-widget-definition.ts#eraseWidgetDefinition`, `#widgetBodyAs` — `erase-widget-definition.ts`                                                                                                                                                                                            |
| Built-in tier    | `BUILT_IN_WIDGET_DEFINITIONS` `built-in-definitions.ts#BUILT_IN_WIDGET_DEFINITIONS`, `#BUILT_IN_WIDGET_KEYS_WITHOUT_DEFINITION` — `built-in-definitions.ts`                                                                                                                                                           |
| Mount            | `PluginRegistryMount` — `packages/sdk-ui/src/infra/plugins/plugin-registry-mount.tsx#PluginRegistryMount`                                                                                                                                                                                                             |

## Contract

### Definition

`WidgetDefinition<Props> = WidgetMetadata & WidgetBehavior & { icon?, config?.header?.visible?, visualization: { Component: FunctionComponent<Props> }, designPanel?: { Component? } }` (`types.ts#WidgetDefinition`). `ErasedWidgetDefinition` is the same with `visualization.Component` typed `CustomVisualization<ErasedVisualizationProps>` and `designPanel.Component` typed `DesignPanel<unknown>` (`#ErasedWidgetDefinition`).

### Tiers (`widget-definition-registry.ts#WidgetDefinitionSource`, `#RUNTIME_TIERS_BY_PRECEDENCE`, verbatim)

```ts
export type WidgetDefinitionSource = 'internal' | 'plugin' | 'legacy';
const RUNTIME_TIERS_BY_PRECEDENCE: readonly RuntimeWidgetDefinitionSource[] = ['plugin', 'legacy'];
```

| Tier         | Filled by                                                                                                                                                                                                               | Mutable |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| `'internal'` | `BUILT_IN_WIDGET_DEFINITIONS`, passed by reference to the constructor (`#WidgetDefinitionRegistry`)                                                                                                                     | no      |
| `'plugin'`   | the provider's `definitions` prop: registered on first render (`widget-definition-registry-context.tsx#WidgetDefinitionRegistryProvider`), then reconciled by diff in a layout effect (`#useLayoutEffect`)              | yes     |
| `'legacy'`   | `useCustomWidgets` (`packages/sdk-ui/src/infra/contexts/custom-widgets-provider/use-custom-widgets.ts#registerCustomWidget`) and the Angular/Vue adapter (`custom-widgets-provider-adapter.tsx#reconcileLegacyWidgets`) | yes     |

### Registry methods

| Method                                                           | Behaviour                                                                                                |
| ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `get(key, source?)` `widget-definition-registry.ts#get`          | no `source`: internal over plugin over legacy; with `source`: that tier only                             |
| `has(key, source?)` `#has`                                       | `get(...) !== undefined`                                                                                 |
| `getAll(source?)` `#getAll`                                      | built-ins first, then runtime keys in registration order, one definition per key                         |
| `register(definition, source)` `#register`                       | first registration per tier wins; a key held by the internal tier is never registered into               |
| `unregister(key, source)` `#unregister`                          | removes from that tier only; reveals the lower tier's definition                                         |
| `subscribe(listener)` `#subscribe`, `getVersion()` `#getVersion` | notified, and version bumped, only when the definition a key resolves to changes (`#setSlots`)           |
| `root` `#root`, `view()` `#view`                                 | `view()` returns a new object over the same shared state; `root` is the first registry and never changes |

Warning logged when a plugin registers a built-in key (`#register`, verbatim):

```text
[Plugin] Widget key "${key}" is reserved by a built-in widget; the plugin widget is ignored.
```

A legacy registration on a built-in key is ignored silently (`#register`).

### Contexts

| Context | Hook                              | Value                                   | Changes                                                                                                                                                                                                                                                                                  | Use for                                                                |
| ------- | --------------------------------- | --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| view    | `useWidgetDefinitionRegistry`     | `ReadonlyWidgetDefinitionRegistry`      | new object after a resolved-definition change: the refresh is scheduled on a microtask and reaches readers on the following render; changes made while that flush is still pending fold into one update (`widget-definition-registry-context.tsx#scheduleFlush`, `#useRegistrySnapshot`) | render-time reads and memo keys; `useWidgetMetadata` reads it          |
| root    | `useWidgetDefinitionRegistryRoot` | `WidgetDefinitionRegistry` (read/write) | never, for the provider's lifetime (`#WidgetDefinitionRegistryRootContext`)                                                                                                                                                                                                              | writers; long-lived objects reading at call time; built-in key lookups |

Both hooks, `useCustomWidgetDefinition` and `useBuiltInWidgetDefinition` throw this when no provider is an ancestor (`widget-definition-registry-context.tsx#WIDGET_DEFINITION_REGISTRY_MISSING_MESSAGE`, verbatim):

```text
WidgetDefinitionRegistryContext is missing. Ensure WidgetDefinitionRegistryProvider (mounted by SisenseContextProvider and CustomPluginContextProvider) is an ancestor.
```

### The metadata view (`use-widget-metadata.ts`)

`useWidgetMetadata(): readonly WidgetMetadata[]` (`#useWidgetMetadata`) is the one symbol of this directory a package entry exports, and the React twin of `getWidgetMetadata()` ([built-in widget manifests](./built-in-widgets.md)): the built-in entries of `getWidgetMetadata()`, in its order, then the `custom:` keys the registry resolves in registration order — the SDK tabber of the internal tier, the widget plugins of the `plugins` prop and the `useCustomWidgets` registrations. Both readers return `WidgetMetadata`, so a host writes one reader for built-in and plugin types alike. A custom entry is told by its `widgetType`, `'custom'`, and carries its bare type name in `customWidgetType`; the key is never parsed (`use-widget-metadata.ts#useWidgetMetadata`).

- The built-in half comes from `getWidgetMetadata()`, not from the registry, so the three built-in types with a manifest and no definition (`text`, `filter`, `narrative`) are listed like the rest, and each built-in entry is the very object `getWidgetMetadata()` returns.
- Each custom entry is `pick(definition, METADATA_FIELDS)` (`#toWidgetMetadata`), deep-frozen through the same `toFrozenPlainData` the built-in projection uses (`../built-in-widgets/get-widget-metadata.ts#toFrozenPlainData`): no body component, no `dataOptionsMapping` and no registry object reaches a host through it.
- It reads the view, so it throws without a provider (the message above) and memoises on the view (`use-widget-metadata.ts#useWidgetMetadata`): a registration or an unregistration that changes what a key resolves to re-renders the caller with a new array; a shadowed write does not (invariant 2).

### Built-in tier (`built-in-definitions.ts`)

- `VISUALIZATION_DEFINITIONS` (`#VISUALIZATION_DEFINITIONS`) holds one definition per chart type plus `pivot`; the `satisfies` clause makes a missing key, an extra key or a definition filed under another key a compile error.
- The tabber definition (`custom:tabber-buttons`, body `TabberButtonsWidget`) is built inline (`#tabberButtonsDefinition`) and appended (`#builtInWidgetDefinitions`).
- Keys with a manifest and no definition (`#BUILT_IN_WIDGET_KEYS_WITHOUT_DEFINITION`, verbatim):

```ts
export const BUILT_IN_WIDGET_KEYS_WITHOUT_DEFINITION = [
  'text',
  'filter',
  'narrative',
] as const satisfies readonly BuiltInWidgetKey[];
```

## How it connects

- **Mount**: `PluginRegistryMount` renders the provider with `BUILT_IN_WIDGET_DEFINITIONS` and the plugins' definitions around `PluginProvider` (`infra/plugins/plugin-registry-mount.tsx#PluginRegistryMount`). It is rendered by `SisenseContextProvider` (`packages/sdk-ui/src/infra/contexts/sisense-context/sisense-context-provider.tsx#SisenseContextProvider`) and by `CustomPluginContextProvider`, the Angular/Vue connector (`infra/plugins/custom-plugin-context-provider.tsx#CustomPluginContextProvider`).
- **Plugin feed**: `useValidatedPlugins` (`infra/plugins/use-validated-plugins.ts#useValidatedPlugins`) validates the `plugins` prop through `getValidPlugins`, keeps widget plugins, and maps each `customWidget` through `toWidgetDefinition` (`infra/plugins/widget-plugins/to-widget-definition.ts#toWidgetDefinition`): key `custom:<customWidget.name>`, `widgetType: 'custom'`, `customWidgetType: customWidget.name`, abilities from `resolvePluginAbilities`. `getValidPlugins` also makes each plugin's `customWidget.dataPanel` plain data with `asPlainData` (`infra/plugins/as-plain-data.ts#asPlainData`), so the serializability the [metadata](./widget-metadata.md) promises holds for a plugin's entry too. What a host can observe of that sanitization (the full rule, with the types it keeps and drops, is `asPlainData`'s TSDoc; the public `dataPanel` type says nothing about it, because `DataPanelInput` admits no field a serializer could lose, so a manifest that goes around the types learns of it from the warning):
  - **Validation boundary**: it keeps what `JSON.stringify`, `structuredClone` and `postMessage` all agree on and drops the rest by its path, with one console warning per path, or drops the whole panel when it is not plain data at all. A non-finite number is dropped like any other value JSON loses. `undefined` is the one place the three part: it is kept as an object field, though `JSON.stringify` omits such a field, because the entry is built without it too, so the entry and its JSON round trip hold the same fields; as an array element it is dropped, because JSON would write it as `null` in place.
  - **Class-slot recasting**: an object tagged `[object Object]`, an instance of a host's class included, is a container, not a leaf: its own string-keyed fields are copied into a fresh plain object in its place, with no warning.
  - **Array compaction**: a dropped array element is removed, not replaced, so the elements after it move up one position and the warning names the path of the element that went; a hole in a sparse array closes the same way, with no path to report.
  - **Identity-based reuse**: because the recast drops nothing, "keep the original" is decided by identity, not by an empty `droppedPaths`, in `asPlainData` and in `withPlainDataPanel` alike.
- **Legacy feed**: `toLegacyWidgetDefinition` (`infra/plugins/widget-plugins/to-legacy-widget-definition.ts#toLegacyWidgetDefinition`): `displayName` is the type name, `widgetType` is `'custom'` and `customWidgetType` the type name, abilities are `PLUGIN_ABILITY_DEFAULTS`.
- **Body rendering, custom keys**: `CustomWidget` reads `useCustomWidgetDefinition(customWidgetKey(type))` against the view and wraps the body through `widgetBodyAs` (`../components/custom-widget/custom-widget.tsx#widgetKey`); see [CustomWidget](./custom-widget.md).
- **Body rendering, built-in keys**: `PivotTableWidget` reads `useBuiltInWidgetDefinition('pivot')` against the root and reads the body as a `PivotTableProps` component with `widgetBodyAs` (`../components/pivot-table-widget/pivot-table-widget.tsx#definition`, `#PivotBody`, `#PivotTableWidget`); see [PivotTableWidget](./pivot-table-widget.md). `ChartWidget` does the same under the widget's `chartType`, as a `ChartBodyProps` component (`../components/chart-widget/chart-widget.tsx#definition`, `#ChartBody`, `#ChartWidget`); see [ChartWidget](./chart-widget.md).
- **Metadata out**: `useWidgetMetadata` projects the view to plain metadata for the `sisense-internal` entry; the registry, its types and its hooks stay in this directory.
- **Abilities and metadata**: view readers pass the registry to `abilitiesOf` / `widgetMetadataOfKey` — `packages/sdk-ui/src/domains/dashboarding/use-composed-dashboard.tsx#widgetRegistry`, `components/content-panel.tsx#widgetRegistry`, `components/editable-layout/editable-layout.tsx#widgetRegistry`, `common-filters/use-common-filters.tsx#abilities`, `../components/widget-by-id/widget-by-id.tsx#widgetRegistry`.
- **Root readers**: the dashboard runtime (`domains/dashboarding/state/use-dashboard-runtime.ts#widgetRegistry`) and dashboard persistence (`domains/dashboarding/dashboard-model/use-dashboard-model/use-dashboard-persistence.ts#widgetRegistry`).

## Invariants and traps

1. The context defaults are `null` (`widget-definition-registry-context.tsx#WidgetDefinitionRegistryContext`, `#WidgetDefinitionRegistryRootContext`): no registry exists at module load. A component rendered without a `WidgetDefinitionRegistryProvider` ancestor throws the message above — `SisenseContextProvider` and `CustomPluginContextProvider` each mount one; tests mount the provider directly.
2. Never keep the view in a long-lived object, and never write through it: it is replaced after a change to the definition a key resolves to. A write confined to a shadowed tier — a legacy definition registered under a key a plugin already holds — changes `getAll('legacy')` without changing what any key resolves to, so no update is scheduled (`widget-definition-registry.ts#setSlots`). Writers and controllers take the root.
3. A registration that changes what a key resolves to schedules the view's refresh on a microtask (`widget-definition-registry-context.tsx#scheduleFlush`); a shadowed registration schedules nothing (invariant 2). The microtask only sets state, so the caller holds the new view from the following render on, not one microtask later. A changed `definitions` prop is reconciled one render later (`#reconcilePluginTier`). The deferral is also a guard, but only while a flush is pending: `flush` clears the pending flag before anything else (`#flush`), so changes made before it runs fold into one update, while a change made after it ran schedules another — two changes in one event-loop turn can give two updates, and in a React 17 legacy root two renders. The registry's own `notifyChange` is synchronous and unbatched (`widget-definition-registry.ts#notifyChange`). The first render already serves the initial plugins (`widget-definition-registry-context.tsx#WidgetDefinitionRegistryProvider`).
4. `internalDefinitions` is read once; a later map is ignored (`widget-definition-registry-context.tsx#WidgetDefinitionRegistryProviderProps`, `#WidgetDefinitionRegistryProvider`). The prop is required so that code reading the registry does not import every built-in body.
5. `eraseWidgetDefinition` and `widgetBodyAs` hold the only casts between strict and erased types (`erase-widget-definition.ts#opaque`, `#opaque`); each widens to `unknown` first. They are the whole contract: erasure on the way in, a family's declared body props on the way out. Readers forward props and never inspect them. A family host reads its body with `widgetBodyAs<FamilyBodyProps>` and so has its own props checked where it passes them, against the declared family type rather than against the body the registry holds; the definition render tests check each body against the output of its family's mapping.
6. Memoize values derived from a custom definition on `definition.visualization.Component`, not on the registry, or every registration remounts the body (`use-custom-widget-definition.ts#useCustomWidgetDefinition`).
7. `BUILT_IN_WIDGET_DEFINITIONS` is a frozen `Map`; `Object.freeze` does not stop `Map.prototype.set`, so never cast it to a mutable map (`built-in-definitions.ts#BUILT_IN_WIDGET_DEFINITIONS`).
8. Both built-in body families render through the registry. `useBuiltInWidgetDefinition(key)` (`use-built-in-widget-definition.ts#useBuiltInWidgetDefinition`) reads the **root**, and the host renders `UnsupportedWidgetBox` when the key holds no definition — see [PivotTableWidget](./pivot-table-widget.md) and [ChartWidget](./chart-widget.md). The chart host's key is the widget's `chartType`, and only a built-in key of the `chart` family resolves, so a key of another family cannot supply its body (`../components/chart-widget/chart-widget.tsx#isChartKey`). Two ESLint `no-restricted-imports` blocks hold the line: the registry, its provider and this barrel may not import the built-in definitions table (`INTERNAL_DEFINITIONS_PATTERNS`, `eslint.config.mjs#INTERNAL_DEFINITIONS_PATTERNS`, block `#INTERNAL_DEFINITIONS_PATTERNS`), and the chart and pivot hosts may import neither that table, nor any `built-in-widgets/*/definition`, nor a visualization component, nor a package entry other than type-only (`WIDGET_HOST_PATTERNS`, `#WIDGET_HOST_PATTERNS`, block `#WIDGET_HOST_PATTERNS`). `internal-definitions-import-guard.test.ts` runs every case for both hosts.
9. Within a tier the first registration wins (`widget-definition-registry.ts#slots`): replacing a definition requires `unregister` then `register`, as the reconciler does (`widget-definition-registry-context.tsx#reconcilePluginTier`).

## Related

- [Widget keys, abilities and descriptors](./widget-identity.md) - registry keys and the lookups that take the registry
- [Widget metadata schema](./widget-metadata.md) - the metadata half of a definition
- [Built-in widget manifests](./built-in-widgets.md) - `defineBuiltInDefinition` and the per-type `definition.tsx`
- [CustomWidget](./custom-widget.md) - the body host for the plugin and legacy tiers
- [PivotTableWidget](./pivot-table-widget.md) - the first built-in host that renders its body from the registry
- [ChartWidget](./chart-widget.md) - the chart host, which resolves its body under the widget's chart type
- [Dashboard store and DashboardController](../sdk-ui-dashboarding/dashboard-controller.md) - holds the registry root
- [Persistence manager](../sdk-ui-dashboarding/persistence-manager.md) - reads the root at call time
