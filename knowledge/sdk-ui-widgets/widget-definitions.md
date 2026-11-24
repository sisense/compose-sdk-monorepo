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

Paths are relative to `packages/sdk-ui/src/domains/widgets/widget-definitions`. "sisense-internal" = `packages/sdk-ui/src/modules/sisense-internal/public-api/sisense-internal.ts`. One symbol of this directory is exported from that entry, @sisenseInternal: `useWidgetMetadata` (`use-widget-metadata.ts:52`, sisense-internal `:75`), which hands a host plain [metadata](./widget-metadata.md), never a definition. The registry itself is on no entry and so carries no release tag — the view hook `useWidgetDefinitionRegistry`, the root, the provider, the contexts, `WidgetDefinitionRegistry`, `ErasedWidgetDefinition`, `ReadonlyWidgetDefinitionRegistry`, `WidgetDefinitionSource` and every writer. A host registers through `useCustomWidgets` (@public). The barrel `index.ts:15-21` also re-exports metadata and condition symbols whose levels are listed in [widget-metadata](./widget-metadata.md).

| What             | Where                                                                                                                                                                                                                                                                              |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Definition types | `WidgetDefinition<Props>` `:26`, `ErasedWidgetDefinition` `:60`, `VisualizationLikeProps` `:10`, `ErasedVisualizationProps` `:54` — `types.ts`                                                                                                                                     |
| Registry class   | `WidgetDefinitionRegistry` — `widget-definition-registry.ts:108`                                                                                                                                                                                                                   |
| Registry types   | `WidgetDefinitionSource` `:9`, `RuntimeWidgetDefinitionSource` `:15`, `InternalWidgetDefinitions` `:21`, `ReadonlyWidgetDefinitionRegistry` `:28` — `widget-definition-registry.ts`; `ErasedWidgetDefinition` — `types.ts:60`                                                      |
| Contexts         | `WidgetDefinitionRegistryContext` (view) `:33`, `WidgetDefinitionRegistryRootContext` (root) `:43` — `widget-definition-registry-context.tsx`                                                                                                                                      |
| Provider         | `WidgetDefinitionRegistryProvider` — `widget-definition-registry-context.tsx:197`                                                                                                                                                                                                  |
| Hooks            | `useWidgetDefinitionRegistry` `:266` (view), `useWidgetDefinitionRegistryRoot` `:285` (root) — `widget-definition-registry-context.tsx`; `useCustomWidgetDefinition` — `use-custom-widget-definition.ts:26`; `useBuiltInWidgetDefinition` — `use-built-in-widget-definition.ts:24` |
| Metadata view    | `useWidgetMetadata` `:52`, `toWidgetMetadata` `:20` — `use-widget-metadata.ts` (@sisenseInternal, sisense-internal `:75`)                                                                                                                                                          |
| Erasure          | `eraseWidgetDefinition` `:17`, `widgetBodyAs` `:39` — `erase-widget-definition.ts`                                                                                                                                                                                                 |
| Built-in tier    | `BUILT_IN_WIDGET_DEFINITIONS` `:111`, `BUILT_IN_WIDGET_KEYS_WITHOUT_DEFINITION` `:54` — `built-in-definitions.ts`                                                                                                                                                                  |
| Mount            | `PluginRegistryMount` — `packages/sdk-ui/src/infra/plugins/plugin-registry-mount.tsx:31`                                                                                                                                                                                           |

## Contract

### Definition

`WidgetDefinition<Props> = WidgetMetadata & WidgetBehavior & { icon?, config?.header?.visible?, visualization: { Component: FunctionComponent<Props> }, designPanel?: { Component? } }` (`types.ts:26-49`). `ErasedWidgetDefinition` is the same with `visualization.Component` typed `CustomVisualization<ErasedVisualizationProps>` and `designPanel.Component` typed `DesignPanel<unknown>` (`:60-74`).

### Tiers (`widget-definition-registry.ts:9`, `:65`, verbatim)

```ts
export type WidgetDefinitionSource = 'internal' | 'plugin' | 'legacy';
const RUNTIME_TIERS_BY_PRECEDENCE: readonly RuntimeWidgetDefinitionSource[] = ['plugin', 'legacy'];
```

| Tier         | Filled by                                                                                                                                                                               | Mutable |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| `'internal'` | `BUILT_IN_WIDGET_DEFINITIONS`, passed by reference to the constructor (`:112-117`)                                                                                                      | no      |
| `'plugin'`   | the provider's `definitions` prop: registered on first render (`widget-definition-registry-context.tsx:202-206`), then reconciled by diff in a layout effect (`:214-218`)               | yes     |
| `'legacy'`   | `useCustomWidgets` (`packages/sdk-ui/src/infra/contexts/custom-widgets-provider/use-custom-widgets.ts:42-45`) and the Angular/Vue adapter (`custom-widgets-provider-adapter.tsx:46-51`) | yes     |

### Registry methods

| Method                                              | Behaviour                                                                                                |
| --------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `get(key, source?)` `:244`                          | no `source`: internal over plugin over legacy; with `source`: that tier only                             |
| `has(key, source?)` `:262`                          | `get(...) !== undefined`                                                                                 |
| `getAll(source?)` `:274`                            | built-ins first, then runtime keys in registration order, one definition per key                         |
| `register(definition, source)` `:204`               | first registration per tier wins; a key held by the internal tier is never registered into               |
| `unregister(key, source)` `:229`                    | removes from that tier only; reveals the lower tier's definition                                         |
| `subscribe(listener)` `:157`, `getVersion()` `:170` | notified, and version bumped, only when the definition a key resolves to changes (`:141-149`)            |
| `root` `:178`, `view()` `:188`                      | `view()` returns a new object over the same shared state; `root` is the first registry and never changes |

Warning logged when a plugin registers a built-in key (`:209-211`, verbatim):

```text
[Plugin] Widget key "${key}" is reserved by a built-in widget; the plugin widget is ignored.
```

A legacy registration on a built-in key is ignored silently (`:207-214`).

### Contexts

| Context | Hook                              | Value                                   | Changes                                                                                                                                                                                                                      | Use for                                                                |
| ------- | --------------------------------- | --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| view    | `useWidgetDefinitionRegistry`     | `ReadonlyWidgetDefinitionRegistry`      | new object after a resolved-definition change: the refresh is scheduled on a microtask and reaches readers on the following render; changes made while that flush is still pending fold into one update (`:145-159`, `:222`) | render-time reads and memo keys; `useWidgetMetadata` reads it          |
| root    | `useWidgetDefinitionRegistryRoot` | `WidgetDefinitionRegistry` (read/write) | never, for the provider's lifetime (`:225`)                                                                                                                                                                                  | writers; long-lived objects reading at call time; built-in key lookups |

Both hooks, `useCustomWidgetDefinition` and `useBuiltInWidgetDefinition` throw this when no provider is an ancestor (`widget-definition-registry-context.tsx:24-25`, verbatim):

```text
WidgetDefinitionRegistryContext is missing. Ensure WidgetDefinitionRegistryProvider (mounted by SisenseContextProvider and CustomPluginContextProvider) is an ancestor.
```

### The metadata view (`use-widget-metadata.ts`)

`useWidgetMetadata(): readonly WidgetMetadata[]` (`:52`) is the one symbol of this directory a package entry exports, and the React twin of `getWidgetMetadata()` ([built-in widget manifests](./built-in-widgets.md)): the built-in entries of `getWidgetMetadata()`, in its order, then the `custom:` keys the registry resolves in registration order — the SDK tabber of the internal tier, the widget plugins of the `plugins` prop and the `useCustomWidgets` registrations. Both readers return `WidgetMetadata`, so a host writes one reader for built-in and plugin types alike. A custom entry is told by its `widgetType`, `'custom'`, and carries its bare type name in `customWidgetType`; the key is never parsed (`use-widget-metadata.ts:43-49`).

- The built-in half comes from `getWidgetMetadata()`, not from the registry, so the three built-in types with a manifest and no definition (`text`, `filter`, `narrative`) are listed like the rest, and each built-in entry is the very object `getWidgetMetadata()` returns.
- Each custom entry is `pick(definition, METADATA_FIELDS)` (`:20-21`), deep-frozen through the same `toFrozenPlainData` the built-in projection uses (`../built-in-widgets/get-widget-metadata.ts:26`): no body component, no `dataOptionsMapping` and no registry object reaches a host through it.
- It reads the view, so it throws without a provider (the message above) and memoises on the view (`:53-63`): a registration or an unregistration re-renders the caller with a new array.

### Built-in tier (`built-in-definitions.ts`)

- `VISUALIZATION_DEFINITIONS` (`:71-95`) holds one definition per chart type plus `pivot`; the `satisfies` clause makes a missing key, an extra key or a definition filed under another key a compile error.
- The tabber definition (`custom:tabber-buttons`, body `TabberButtonsWidget`) is built inline (`:34-36`) and appended (`:97-100`).
- Keys with a manifest and no definition (`:54-58`, verbatim):

```ts
export const BUILT_IN_WIDGET_KEYS_WITHOUT_DEFINITION = [
  'text',
  'filter',
  'narrative',
] as const satisfies readonly BuiltInWidgetKey[];
```

## How it connects

- **Mount**: `PluginRegistryMount` renders the provider with `BUILT_IN_WIDGET_DEFINITIONS` and the plugins' definitions around `PluginProvider` (`infra/plugins/plugin-registry-mount.tsx:35-40`). It is rendered by `SisenseContextProvider` (`packages/sdk-ui/src/infra/contexts/sisense-context/sisense-context-provider.tsx:181`) and by `CustomPluginContextProvider`, the Angular/Vue connector (`infra/plugins/custom-plugin-context-provider.tsx:32`).
- **Plugin feed**: `useValidatedPlugins` (`infra/plugins/use-validated-plugins.ts:36-51`) validates the `plugins` prop through `getValidPlugins` — which also makes each plugin's `customWidget.dataPanel` plain data with `asPlainData` (`infra/plugins/as-plain-data.ts:185`), which keeps what `JSON.stringify`, `structuredClone` and `postMessage` all agree on and drops the rest with one console warning per path — a function, a non-finite number, a `Date`, a `Map`, a `Set`, a `RegExp`, an enumerable symbol key, a reference back into the panel, or the whole panel when it is not plain data at all — so the serializability the [metadata](./widget-metadata.md) promises holds for a plugin's entry too. The rule is literal, JSON included: a non-finite number (`NaN`, `Infinity`, `-Infinity`) is dropped by its path like any other value `JSON.stringify` loses, so a host that caches an entry as JSON reads back what it stored. `undefined` is kept as an object FIELD and dropped as an array ELEMENT, which is one rule, not an exception: `JSON.stringify` omits an `undefined` field and `toFrozenPlainData` drops it before an entry exists, so the entry and its round trip hold the same fields and there is nothing to warn about, while nothing drops an `undefined` array element before the entry and JSON writes it as `null` in place — so it goes by its path like any other value JSON changes. An object tagged `[object Object]`, an instance of a host's class included, is a container, not a leaf: its own string-keyed fields are copied into a fresh plain object in its place, with no warning, so a slot declared as a class keeps its place and its neighbours. A dropped array element is removed, not replaced: the elements after it move up one position, and the warning names the path of the element that went — a hole in a sparse array closes the same way, with no path to report. Because that recast drops nothing, "keep the original" is decided by identity, not by an empty `droppedPaths`, in `asPlainData` and in `withPlainDataPanel` alike. The rule is written out, with the types it keeps and the types it drops, on `asPlainData`'s own TSDoc (`:149-184`); the public `dataPanel` type says nothing about it, because `DataPanelInput` admits no field a serializer could lose, and a manifest that goes around the types learns of it from the warning — keeps widget plugins, and maps each `customWidget` through `toWidgetDefinition` (`infra/plugins/widget-plugins/to-widget-definition.ts:16-30`): key `custom:<customWidget.name>`, `widgetType: 'custom'`, `customWidgetType: customWidget.name`, abilities from `resolvePluginAbilities`.
- **Legacy feed**: `toLegacyWidgetDefinition` (`infra/plugins/widget-plugins/to-legacy-widget-definition.ts:18-28`): `displayName` is the type name, `widgetType` is `'custom'` and `customWidgetType` the type name, abilities are `PLUGIN_ABILITY_DEFAULTS`.
- **Body rendering, custom keys**: `CustomWidget` reads `useCustomWidgetDefinition(customWidgetKey(type))` against the view and wraps the body through `widgetBodyAs` (`../components/custom-widget/custom-widget.tsx:51-63`); see [CustomWidget](./custom-widget.md).
- **Body rendering, built-in keys**: `PivotTableWidget` reads `useBuiltInWidgetDefinition('pivot')` against the root and reads the body as a `PivotTableProps` component with `widgetBodyAs` (`../components/pivot-table-widget/pivot-table-widget.tsx:123`, `:127-129`, `:337`); see [PivotTableWidget](./pivot-table-widget.md). `ChartWidget` does the same under the widget's `chartType`, as a `ChartBodyProps` component (`../components/chart-widget/chart-widget.tsx:108`, `:113-116`, `:321-325`); see [ChartWidget](./chart-widget.md).
- **Metadata out**: `useWidgetMetadata` projects the view to plain metadata for the `sisense-internal` entry; the registry, its types and its hooks stay in this directory.
- **Abilities and metadata**: view readers pass the registry to `abilitiesOf` / `widgetMetadataOfKey` — `packages/sdk-ui/src/domains/dashboarding/use-composed-dashboard.tsx:281`, `components/content-panel.tsx:129`, `components/editable-layout/editable-layout.tsx:198`, `common-filters/use-common-filters.tsx:64`, `../components/widget-by-id/widget-by-id.tsx:124`.
- **Root readers**: the dashboard runtime (`domains/dashboarding/state/use-dashboard-runtime.ts:144`) and dashboard persistence (`domains/dashboarding/dashboard-model/use-dashboard-model/use-dashboard-persistence.ts:160`).

## Invariants and traps

1. The context defaults are `null` (`widget-definition-registry-context.tsx:33`, `:43`): no registry exists at module load. A component rendered without a `WidgetDefinitionRegistryProvider` ancestor throws the message above — `SisenseContextProvider` and `CustomPluginContextProvider` each mount one; tests mount the provider directly.
2. Never keep the view in a long-lived object, and never write through it: it is replaced after a change to the definition a key resolves to. A write confined to a shadowed tier — a legacy definition registered under a key a plugin already holds — changes `getAll('legacy')` without changing what any key resolves to, so no update is scheduled (`widget-definition-registry.ts:141-149`). Writers and controllers take the root.
3. A registration that changes what a key resolves to schedules the view's refresh on a microtask (`:155-159`); a shadowed registration schedules nothing (invariant 2). The microtask only sets state, so the caller holds the new view from the following render on, not one microtask later. A changed `definitions` prop is reconciled one render later (`:208-218`). The deferral is also a guard, but only while a flush is pending: `flush` clears the pending flag before anything else (`:145-146`), so changes made before it runs fold into one update, while a change made after it ran schedules another — two changes in one event-loop turn can give two updates, and in a React 17 legacy root two renders. The registry's own `notifyChange` is synchronous and unbatched (`widget-definition-registry.ts:129-132`). The first render already serves the initial plugins (`:202-206`).
4. `internalDefinitions` is read once; a later map is ignored (`:95-101`, `:202-203`). The prop is required so that code reading the registry does not import every built-in body.
5. `eraseWidgetDefinition` and `widgetBodyAs` hold the only casts between strict and erased types (`erase-widget-definition.ts:20-22`, `:44-45`); each widens to `unknown` first. They are the whole contract: erasure on the way in, a family's declared body props on the way out. Readers forward props and never inspect them. A family host reads its body with `widgetBodyAs<FamilyBodyProps>` and so has its own props checked where it passes them, against the declared family type rather than against the body the registry holds; the definition render tests check each body against the output of its family's mapping.
6. Memoize values derived from a custom definition on `definition.visualization.Component`, not on the registry, or every registration remounts the body (`use-custom-widget-definition.ts:19-20`).
7. `BUILT_IN_WIDGET_DEFINITIONS` is a frozen `Map`; `Object.freeze` does not stop `Map.prototype.set`, so never cast it to a mutable map (`built-in-definitions.ts:106-109`).
8. Both built-in body families render through the registry. `useBuiltInWidgetDefinition(key)` (`use-built-in-widget-definition.ts:24`) reads the **root**, and the host renders `UnsupportedWidgetBox` when the key holds no definition — see [PivotTableWidget](./pivot-table-widget.md) and [ChartWidget](./chart-widget.md). The chart host's key is the widget's `chartType`, and only a built-in key of the `chart` family resolves, so a key of another family cannot supply its body (`../components/chart-widget/chart-widget.tsx:109`). Two ESLint `no-restricted-imports` blocks hold the line: the registry, its provider and this barrel may not import the built-in definitions table (`INTERNAL_DEFINITIONS_PATTERNS`, `eslint.config.mjs:443-450`, block `:749-765`), and the chart and pivot hosts may import neither that table, nor any `built-in-widgets/*/definition`, nor a visualization component, nor a package entry other than type-only (`WIDGET_HOST_PATTERNS`, `:469-486`, block `:767-783`). `internal-definitions-import-guard.test.ts` runs every case for both hosts.
9. Within a tier the first registration wins (`widget-definition-registry.ts:216-217`): replacing a definition requires `unregister` then `register`, as the reconciler does (`widget-definition-registry-context.tsx:84-85`).

## Related

- [Widget keys, abilities and descriptors](./widget-identity.md) - registry keys and the lookups that take the registry
- [Widget metadata schema](./widget-metadata.md) - the metadata half of a definition
- [Built-in widget manifests](./built-in-widgets.md) - `defineBuiltInDefinition` and the per-type `definition.tsx`
- [CustomWidget](./custom-widget.md) - the body host for the plugin and legacy tiers
- [PivotTableWidget](./pivot-table-widget.md) - the first built-in host that renders its body from the registry
- [ChartWidget](./chart-widget.md) - the chart host, which resolves its body under the widget's chart type
- [Dashboard store and DashboardController](../sdk-ui-dashboarding/dashboard-controller.md) - holds the registry root
- [Persistence manager](../sdk-ui-dashboarding/persistence-manager.md) - reads the root at call time
