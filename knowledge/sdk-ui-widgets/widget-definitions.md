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
| Mounts           | `PluginRegistryMount` — `packages/sdk-ui/src/infra/plugins/plugin-registry-mount.tsx#PluginRegistryMount`; `DefaultWidgetRegistryMount` — `packages/sdk-ui/src/infra/plugins/default-registry-mount.tsx#DefaultWidgetRegistryMount`                                                                                   |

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
- Each chart type's definition builds its body from its own manifest and builder with
  `asChartBody(manifest, builder)`
  (`packages/sdk-ui/src/domains/visualizations/components/chart/chart-body.tsx#asChartBody`), the shared
  chart body: one component per chart type, which fixes that chart type and keeps the
  advanced/regular branch. The manifest alone types the body — its props come from the manifest's
  literal `chartType` through `ChartPropsOf` (`#ChartPropsOf`, keyed by `ChartPropsByChartType`
  `#ChartPropsByChartType`), so a definition names its manifest once and a body built from another
  chart type's manifest does not compile — except between two chart types that declare the same
  props type, `bar` and `column`, which no type-level check tells apart. No chart definition renders
  the typed public chart (`LineChart`, …), so a chart widget reaches its chart without `Chart`.
  `table` keeps `Table` and `pivot` keeps `PivotTable`.
- The tabber definition (`custom:tabber-buttons`, body `TabberButtonsWidget`) is built inline (`built-in-definitions.ts#tabberButtonsDefinition`) and appended (`#builtInWidgetDefinitions`).
- Keys with a manifest and no definition (`#BUILT_IN_WIDGET_KEYS_WITHOUT_DEFINITION`, verbatim):

```ts
export const BUILT_IN_WIDGET_KEYS_WITHOUT_DEFINITION = [
  'text',
  'filter',
  'narrative',
] as const satisfies readonly BuiltInWidgetKey[];
```

### The builder of a chart type is reached only through its body

- A chart type's Highcharts builder is reached only through the chart body its definition module
  builds with `asChartBody(manifest, builder)`
  (`packages/sdk-ui/src/domains/visualizations/components/chart/chart-body.tsx#asChartBody`): the
  body closes over it, and that closure is the only binding of a builder to its chart type. Two
  overloads key the builder to the manifest's chart type, so the fourteen chart types the
  restructured architecture builds must be given their own builder and the five the legacy
  renderers draw must be given none.
  `packages/sdk-ui/src/domains/widgets/built-in-widgets/line/definition.tsx#LineChartBody` is the
  shape every chart definition follows.
- The definition record carries no builder (`types.ts#WidgetDefinition`, `#ErasedWidgetDefinition`):
  nothing reads one there, so the definition contract stays free of `ChartBuilder` — plugins
  produce the same type — and a reference held on the record would keep the builder in the main
  chunk once bodies load lazily. There is no table of builders and no lookup of one by chart type.
- The body hands that builder to `RegularChart` as the required key `chartBuilder`, `undefined` for
  a legacy-drawn chart type (`ChartRenderProps`,
  `packages/sdk-ui/src/domains/visualizations/components/chart/components/regular-chart/regular-chart.tsx#ChartRenderProps`),
  which hands it on to each chart helper as an argument (`getLoadDataFunction`,
  `useChartDataPreparation`, `useChartOnReady`, `useTranslatedDataOptions`,
  `prepareChartDesignOptions`). A helper branches on the builder it was handed, never on the chart
  type. The key is required on every one of those inputs, so a caller that forgets the builder does
  not compile instead of silently drawing a restructured chart type with the legacy renderers;
  `packages/sdk-ui/src/domains/visualizations/components/chart/helpers/chart-builder-required.test.ts`
  pins that at the type level.
- **A reader that only translates data options never touches a builder.** The query definition, a
  widget export and the narrative query call `getTranslatedDataOptions`
  (`packages/sdk-ui/src/domains/visualizations/components/chart/helpers/use-translated-data-options.ts#getTranslatedDataOptions`),
  unchanged in name and signature, which resolves `CHART_DATA_OPTIONS`
  (`packages/sdk-ui/src/domains/visualizations/components/chart/restructured-charts/chart-data-options-map.ts#CHART_DATA_OPTIONS`,
  read through `chartDataOptionsOf` `#chartDataOptionsOf`): the `dataOptions` part of all fourteen
  builders, by chart type. That table imports data-options translators and nothing else — pure
  functions over data options — so it reaches no renderer, no chart body and no widget definition.
  A table of _builders_ in the same place would drag every chart type's Highcharts renderer into
  every entry that translates data options, which is what the removed `chartBuildersMap` did; a
  lookup of builders through the definitions was measured on the `ai` entry and rejected for the
  same reason.
- `CHART_DATA_OPTIONS` is the **named exception** to "every built-in in one place": a second
  by-chart-type table beside the definitions, kept because it is pure and small and because the
  other way costs every translating entry the renderers.
- Each entry of that table is the very object the matching builder module holds, not a copy, and
  the chart types whose body is built with a builder are exactly its keys:
  `packages/sdk-ui/src/domains/widgets/widget-definitions/built-in-definitions.data-options.test.ts`
  imports every builder module directly (`#BUILDERS`) and pins both, the second by recording the
  builder each `asChartBody` call receives as the definitions load. `isRestructuredChartType` and
  `RESTRUCTURED_CHART_TYPES` remain for readers that hold only a chart type, and a type test keeps
  the list equal to the table's keys; the list sits in its own leaf module so that such a reader
  does not reach the translators — a reachability guard, not a cycle guard.
- An ESLint guard keeps the chart render path — the shared body, the chart helpers, the renderers
  and the design-options translator — from importing the built-in definitions table, a definition,
  `CHART_DATA_OPTIONS` or `getTranslatedDataOptions`, with a fixture for every spelling (alias,
  relative path, barrel, `/index`, file suffix) in `internal-definitions-import-guard.test.ts`.
  The render path applies its own chart type's translation through
  `packages/sdk-ui/src/domains/visualizations/components/chart/helpers/translate-data-options.ts#translateDataOptionsWith`,
  which resolves nothing; that module and `use-translated-data-options.ts` are split for exactly
  this reason.
- **What this buys today.** No real app shrinks at this step: the registry mount and the package's
  shared chunk still keep every chart type in an app's bundle. What does shrink is the `ai` entry,
  which no longer reaches any renderer because its data-options readers moved onto
  `CHART_DATA_OPTIONS`, and the `sisense-internal` entry, which no longer reaches the builders now
  that each body closes over its own; the import graph is also ready for loading a widget's body on
  its own. The measured figures are in the merge request that made the change, since exact sizes go
  stale with every build.

## How it connects

- **Mount**: `PluginRegistryMount` renders the provider with `BUILT_IN_WIDGET_DEFINITIONS` and the plugins' definitions around `PluginProvider` (`infra/plugins/plugin-registry-mount.tsx#PluginRegistryMount`). It is rendered by the provider tree of `SisenseContextProvider`, with or without a `client` (`packages/sdk-ui/src/infra/contexts/sisense-context/sisense-context-tree.tsx#SisenseContextTree`), and by `CustomPluginContextProvider`, the Angular/Vue connector (`infra/plugins/custom-plugin-context-provider.tsx#CustomPluginContextProvider`).
- **Plugin feed**: `useValidatedPlugins` (`infra/plugins/use-validated-plugins.ts#useValidatedPlugins`) validates the `plugins` prop through `getValidPlugins`, keeps widget plugins, and maps each `customWidget` through `toWidgetDefinition` (`infra/plugins/widget-plugins/to-widget-definition.ts#toWidgetDefinition`): key `custom:<customWidget.name>`, `widgetType: 'custom'`, `customWidgetType: customWidget.name`, abilities from `resolvePluginAbilities`. `getValidPlugins` also makes each plugin's `customWidget.dataPanel` plain data with `asPlainData` (`infra/plugins/as-plain-data.ts#asPlainData`), so the serializability the [metadata](./widget-metadata.md) promises holds for a plugin's entry too. What a host can observe of that sanitization (the full rule, with the types it keeps and drops, is `asPlainData`'s TSDoc; the public `dataPanel` type says nothing about it, because `DataPanelInput` admits no field a serializer could lose, so a manifest that goes around the types learns of it from the warning):
  - **Validation boundary**: it keeps what `JSON.stringify`, `structuredClone` and `postMessage` all agree on and drops the rest by its path, with one console warning per path, or drops the whole panel when it is not plain data at all. A non-finite number is dropped like any other value JSON loses. `undefined` is the one place the three part: it is kept as an object field, though `JSON.stringify` omits such a field, because the entry is built without it too, so the entry and its JSON round trip hold the same fields; as an array element it is dropped, because JSON would write it as `null` in place.
  - **Class-slot recasting**: an object tagged `[object Object]`, an instance of a host's class included, is a container, not a leaf: its own string-keyed fields are copied into a fresh plain object in its place, with no warning.
  - **Array compaction**: a dropped array element is removed, not replaced, so the elements after it move up one position and the warning names the path of the element that went; a hole in a sparse array closes the same way, with no path to report.
  - **Identity-based reuse**: because the recast drops nothing, "keep the original" is decided by identity, not by an empty `droppedPaths`, in `asPlainData` and in `withPlainDataPanel` alike.
- **Legacy feed**: `toLegacyWidgetDefinition` (`infra/plugins/widget-plugins/to-legacy-widget-definition.ts#toLegacyWidgetDefinition`): `displayName` is the type name, `widgetType` is `'custom'` and `customWidgetType` the type name, abilities are `PLUGIN_ABILITY_DEFAULTS`.
- **Body rendering, custom keys**: `CustomWidget` reads `useCustomWidgetDefinition(customWidgetKey(type))` against the view and wraps the body through `widgetBodyAs` (`../components/custom-widget/custom-widget.tsx#widgetKey`); see [CustomWidget](./custom-widget.md).
- **Body rendering, built-in keys**: `PivotTableWidget` reads `useBuiltInWidgetDefinition('pivot')` against the root and reads the body as a `PivotTableProps` component with `widgetBodyAs` (`../components/pivot-table-widget/pivot-table-widget.tsx#definition`, `#PivotBody`, `#PivotTableWidget`); see [PivotTableWidget](./pivot-table-widget.md). `ChartWidget` does the same under the widget's `chartType`, as a `ChartBodyProps` component (`../components/chart-widget/chart-widget.tsx#definition`, `#ChartBody`, `#ChartWidget`); see [ChartWidget](./chart-widget.md).
- **Body rendering, the public `Chart`**: `Chart` resolves its body as the chart host does — `useBuiltInWidgetDefinition(chartType)` against the root, accepted only for a chart-family key, read as a `ChartProps` component with `widgetBodyAs` (`../../visualizations/components/chart/chart.tsx#ChartFromRegistry`). Where the host renders the unsupported box, `Chart` throws `errors.unexpectedChartType`, which reaches `onError` and `sdkError` under the name `Chart`: the named exception to the hosts' "render what you can", because for a typed public component a wrong `chartType` is a caller error. It renders that lookup inside `DefaultWidgetRegistryMount` (`#Chart`), so a chart on explicit data keeps rendering with no `SisenseContextProvider`; see [ChartWidget](./chart-widget.md) for the host and the shared body.
- **Body rendering, the typed public charts**: `LineChart` and its 18 siblings render the body of their own definition directly. Each chart `definition.tsx` exports the body constant it is built from (`../built-in-widgets/line/definition.tsx#LineChartBody`, held by the definition `#lineDefinition`) and the typed chart imports that constant and renders it inside its own `asSisenseComponent` (`../../visualizations/components/line-chart.tsx#LineChartBody`, `#LineChart`), so a component bound to its chart type statically needs no registry, no default mount and no hop through `Chart`, and still renders under a provider whose registry omits its type. The constant, not `definition.visualization.Component`: the same binding, without a property chain the minifier cannot shorten, nineteen times over. `built-in-definitions.bodies.test.ts` pins for all 19 that the definition holds that very constant and that the built-in tier serves it, so the registry and the typed chart cannot draw different bodies; `built-in-definitions.render.test.tsx` renders every typed chart and asserts its Highcharts type, which is what catches a typed chart wired to another type's body between `bar` and `column`, whose props are one type. The Vue and Angular typed chart components mount that same React chart through the preact adapter (`packages/sdk-ui-vue/src/helpers/setup-helper.ts#setupHelper`, `packages/sdk-ui-angular/src/lib/component-wrapper-helpers/typed-chart-mount.ts#createTypedChartMount`), so a typed chart renders its own type's body in all three frameworks and none of them looks a chart type up in the registry. The Angular side has the counterpart of the render test: `packages/sdk-ui-angular/src/lib/components/charts/typed-charts.test.ts#HIGHCHARTS_CHARTS` renders every one of the 19 components and reads back the chart it drew, except the two Leaflet-drawn maps, which jsdom never lets Leaflet attach and which are pinned instead by the identity of the body their component mounts, and pins the two differences from the former hop through `Chart` — the component name each reports to tracking, and the plain `errors.noSisenseContext` message they carry instead of `errors.chartNoSisenseContext`.
- **Out-of-tree render paths**: nothing in sdk-ui mounts a chart outside the app tree. The only `renderToString` callers are the forecast and trend tooltips (`../../visualizations/core/chart-options-processor/advanced-analytics/tooltips/forecast-tooltip.tsx#renderForecastTooltipString`, `../../visualizations/core/chart-options-processor/advanced-analytics/tooltips/trend-tooltip.tsx#renderTrendTooltipString`), which render text, not a chart; `createRoot` appears only in the demo app's entry. The Angular and Vue wrappers mount every chart through `ComponentAdapter` with the plugin context connector, which carries the registry, and their coverage scans require it at every mount site — the generic chart component mounts `Chart`, which resolves the chart type given to it, and a typed chart component mounts its own type's body. So every production render that resolves a body in a registry does so under one: a widget host under the view or the root, `Chart` under its own default mount, and a wrapper's mount under the plugin context connector. A typed chart resolves nothing and needs none, as the bullet above it records.
- **Metadata out**: `useWidgetMetadata` projects the view to plain metadata for the `sisense-internal` entry; the registry, its types and its hooks stay in this directory.
- **Abilities and metadata**: view readers pass the registry to `abilitiesOf` / `widgetMetadataOfKey` — `packages/sdk-ui/src/domains/dashboarding/use-composed-dashboard.tsx#widgetRegistry`, `components/content-panel.tsx#widgetRegistry`, `components/editable-layout/editable-layout.tsx#widgetRegistry`, `common-filters/use-common-filters.tsx#abilities`, `../components/widget-by-id/widget-by-id.tsx#widgetRegistry`.
- **Root readers**: the dashboard runtime (`domains/dashboarding/state/use-dashboard-runtime.ts#widgetRegistry`) and dashboard persistence (`domains/dashboarding/dashboard-model/use-dashboard-model/use-dashboard-persistence.ts#widgetRegistry`).

## Invariants and traps

1. The context defaults are `null` (`widget-definition-registry-context.tsx#WidgetDefinitionRegistryContext`, `#WidgetDefinitionRegistryRootContext`): no registry exists at module load. A component rendered without a `WidgetDefinitionRegistryProvider` ancestor throws the message above — `SisenseContextProvider` and `CustomPluginContextProvider` each mount one; tests mount the provider directly. The one named exception is `DefaultWidgetRegistryMount` (`packages/sdk-ui/src/infra/plugins/default-registry-mount.tsx#DefaultWidgetRegistryMount`), which the public `Chart` renders around its body: when the root context is `null` it mounts a registry over `BUILT_IN_WIDGET_DEFINITIONS` with no plugin definitions — what `SisenseContextProvider` mounts without `plugins` — so a chart on explicit data renders with no provider at all. It is created per mount and on render, never at module load, and under a provider it renders its children unchanged, so a narrowed registry narrows `Chart` too. Its output shape follows the root context, so a subtree whose root went from `null` to a registry would remount — as it would anyway, since inserting an ancestor replaces the parent fiber. No mount point does that: the provider creates its registry in a `useState` initializer and gives `registry.root` from the first render, and both mount points render it unconditionally; `infra/plugins/default-registry-mount.test.tsx` pins that premise on both.
2. Never keep the view in a long-lived object, and never write through it: it is replaced after a change to the definition a key resolves to. A write confined to a shadowed tier — a legacy definition registered under a key a plugin already holds — changes `getAll('legacy')` without changing what any key resolves to, so no update is scheduled (`widget-definition-registry.ts#setSlots`). Writers and controllers take the root.
3. A registration that changes what a key resolves to schedules the view's refresh on a microtask (`widget-definition-registry-context.tsx#scheduleFlush`); a shadowed registration schedules nothing (invariant 2). The microtask only sets state, so the caller holds the new view from the following render on, not one microtask later. A changed `definitions` prop is reconciled one render later (`#reconcilePluginTier`). The deferral is also a guard, but only while a flush is pending: `flush` clears the pending flag before anything else (`#flush`), so changes made before it runs fold into one update, while a change made after it ran schedules another — two changes in one event-loop turn can give two updates, and in a React 17 legacy root two renders. The registry's own `notifyChange` is synchronous and unbatched (`widget-definition-registry.ts#notifyChange`). The first render already serves the initial plugins (`widget-definition-registry-context.tsx#WidgetDefinitionRegistryProvider`).
4. `internalDefinitions` is read once; a later map is ignored (`widget-definition-registry-context.tsx#WidgetDefinitionRegistryProviderProps`, `#WidgetDefinitionRegistryProvider`). The prop is required so that code reading the registry does not import every built-in body.
5. `eraseWidgetDefinition` and `widgetBodyAs` hold the only casts between strict and erased types (`erase-widget-definition.ts#opaque`, `#opaque`); each widens to `unknown` first. They are the whole contract: erasure on the way in, a family's declared body props on the way out. Readers forward props and never inspect them. A family host reads its body with `widgetBodyAs<FamilyBodyProps>` and so has its own props checked where it passes them, against the declared family type rather than against the body the registry holds; the definition render tests check each body against the output of its family's mapping.
6. Memoize values derived from a custom definition on `definition.visualization.Component`, not on the registry, or every registration remounts the body (`use-custom-widget-definition.ts#useCustomWidgetDefinition`).
7. `BUILT_IN_WIDGET_DEFINITIONS` is a frozen `Map`; `Object.freeze` does not stop `Map.prototype.set`, so never cast it to a mutable map (`built-in-definitions.ts#BUILT_IN_WIDGET_DEFINITIONS`).
8. Both built-in body families render through the registry. `useBuiltInWidgetDefinition(key)` (`use-built-in-widget-definition.ts#useBuiltInWidgetDefinition`) reads the **root**, and the host renders `UnsupportedWidgetBox` when the key holds no definition — see [PivotTableWidget](./pivot-table-widget.md) and [ChartWidget](./chart-widget.md). The chart host's key is the widget's `chartType`, and only a built-in key of the `chart` family resolves, so a key of another family cannot supply its body (`../components/chart-widget/chart-widget.tsx#isChartKey`). Four ESLint `no-restricted-imports` blocks hold the line, each with its own message: the registry, its provider and this barrel may not import the built-in definitions table (`INTERNAL_DEFINITIONS_PATTERNS`, `eslint.config.mjs#INTERNAL_DEFINITIONS_PATTERNS`, block `#INTERNAL_DEFINITIONS_PATTERNS`); the chart and pivot hosts may import neither that table, nor any `built-in-widgets/*/definition`, nor a visualization component — including the shared chart body, which sits one level below its folder — nor a package entry by its `@/` alias other than type-only (`WIDGET_HOST_PATTERNS`, `eslint.config.mjs#WIDGET_HOST_PATTERNS`, block `#WIDGET_HOST_PATTERNS`); `Chart` and the shared chart body may import neither that table, nor a `definition.tsx`, nor a typed public chart — by its alias and by the relative path a file inside `components/chart/` would write, which carries no `visualizations/components/` segment — nor a package entry by its `@/` alias other than type-only, since `Chart` reaches the built-in bodies through the default mount and every one of those modules imports the shared body rather than the other way (`CHART_FACADE_PATTERNS`, `eslint.config.mjs#CHART_FACADE_PATTERNS`, block `#CHART_FACADE_PATTERNS`); and a `built-in-widgets/*/definition.tsx` may import neither the `components/chart` folder, the file inside it or its barrel — the cycle definition → `Chart` → default mount → table → definition — nor a typed public chart, which now renders that very definition's body — the cycle definition → typed chart → definition — nor a package entry by its `@/` alias other than type-only, which re-exports both, while the shared body's own deep path stays allowed (`CHART_BARREL_MESSAGE` `eslint.config.mjs#CHART_BARREL_MESSAGE`, `TYPED_CHART_MESSAGE` `#TYPED_CHART_MESSAGE`, both in `DEFINITION_PATTERNS` `#DEFINITION_PATTERNS`, block `#DEFINITION_PATTERNS`). `internal-definitions-import-guard.test.ts` runs every case for both hosts, for `chart.tsx` and the shared body, and for a definition. The guards promise only what they check: a relative path to a package entry is not matched, and no file in the package writes one.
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
