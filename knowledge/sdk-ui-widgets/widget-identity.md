---
type: Module
title: Widget keys, abilities and descriptors
description: The identity layer of the widget type system — the `WidgetKey` of every widget type, the `WidgetAbilities` each type declares, the Fusion widget type mapping, and the one lookup that resolves a key to its metadata.
resource: packages/sdk-ui/src/domains/widgets/widget-identity
tags: [sdk-ui, widgets, identity, abilities]
---

## Purpose

`widget-identity` answers "which widget type is this, and what can it do" without rendering anything. Hosts (dashboard, drilldown, downloads, Fusion translation) call it instead of switching on `widgetType` / `chartType` themselves. It holds no data of its own: every fact is projected from the manifests in [built-in-widgets](./built-in-widgets.md) or read from the [definition registry](./widget-definitions.md).

## Entry point

Paths are relative to `packages/sdk-ui/src/domains/widgets/widget-identity`. "sisense-internal" = `packages/sdk-ui/src/modules/sisense-internal/public-api/sisense-internal.ts`.

| What                            | Where                                                                                                                                                                                                                                                                         |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Barrel                          | `index.ts`                                                                                                                                                                                                                                                                    |
| Key types (@sisenseInternal)    | `BuiltInWidgetKey` — `types.ts#BuiltInWidgetKey`; `CustomWidgetKey` `widget-key.ts#CustomWidgetKey`, `#WidgetKey` — `widget-key.ts`; sisense-internal `sisense-internal.ts#WidgetKey`                                                                                         |
| Key helpers (not exported)      | `widget-key.ts#customWidgetKey`, `#customWidgetTypeOfKey`, `#isBuiltInWidgetKey`, `#isCustomWidgetKey`, `#isBuiltInChartKey` — `widget-key.ts`                                                                                                                                |
| Key resolution (not exported)   | `#familyOfKey`, `#widgetKeyOf` — `widget-key.ts`                                                                                                                                                                                                                              |
| Abilities (@sisenseInternal)    | `WidgetAbilities` `types.ts#WidgetAbilities`, `#WidgetInteraction` — `types.ts`; sisense-internal `#duplicable`                                                                                                                                                               |
| Ability readers (not exported)  | `abilitiesOfMetadata` `abilities.ts#abilitiesOfMetadata`, `#abilitiesOfKey`, `#abilitiesOfAnyKey`, `#abilitiesOf` — `abilities.ts`                                                                                                                                            |
| Ability defaults (not exported) | `CHART_ABILITIES` `ability-defaults.ts#CHART_ABILITIES`, `#DRILLABLE_CHART_ABILITIES`, `#NO_QUERY_ABILITIES`, `#UNKNOWN_WIDGET_ABILITIES`, `#PLUGIN_ABILITY_DEFAULTS`, `#withAbilityOverrides`, `#freezeAbilities` — `ability-defaults.ts`                                    |
| Validation lists (not exported) | `#WIDGET_DATA_KINDS`, `#WIDGET_INTERACTIONS` — `ability-defaults.ts`                                                                                                                                                                                                          |
| Descriptors (not exported)      | `TABBER_FUSION_TYPE` `descriptors.ts#TABBER_FUSION_TYPE`, `#OFFICIAL_PLUGIN_WIDGETS`, `#manifestByFusionType`, `#widgetKeyOfFusionType`, `#SUPPORTED_FUSION_WIDGET_TYPES`, `#fusionTypesOfKey`, `#officialPluginByCsdkType`, `#officialPluginByFusionType` — `descriptors.ts` |
| Metadata lookup (not exported)  | `WidgetMetadataLookup` `widget-metadata-lookup.ts#WidgetMetadataLookup`, `#widgetMetadataOfKey`, `#widgetMetadataOfAnyKey` — `widget-metadata-lookup.ts`                                                                                                                      |

"Not exported" means no package entry re-exports the symbol. The five @sisenseInternal types are also re-exported from the `analytics-composer` entries (`packages/sdk-ui/src/modules/analytics-composer/index.ts#WidgetKey`, `index-node.ts#WidgetKey`) and from the `widget-schemas` entry (`packages/sdk-ui/src/modules/widget-schemas/public-api/widget-schemas.ts#BuiltInWidgetKey`).

## Contract

### Keys (`widget-key.ts#CustomWidgetKey`, `types.ts#BuiltInWidgetKey`, verbatim)

```ts
export type BuiltInWidgetKey = ChartType | 'pivot' | 'text' | 'filter' | 'narrative';
export type CustomWidgetKey = `custom:${string}`;
export type WidgetKey = BuiltInWidgetKey | CustomWidgetKey;
```

| Props (`widgetKeyOf`, `widget-key.ts#widgetKeyOf`) | Key                         | Family (`familyOfKey`, `#familyOfKey`) |
| -------------------------------------------------- | --------------------------- | -------------------------------------- |
| `widgetType: 'chart'`                              | `chartType`                 | manifest `widgetType` (`'chart'`)      |
| `widgetType: 'custom'`                             | `custom:<customWidgetType>` | `'custom'`                             |
| any other `widgetType`                             | the `widgetType` itself     | manifest `widgetType`                  |

The key is derived at runtime; widget DTOs never store it.

### Abilities (`types.ts#WidgetAbilities`)

| Field                | Type                                | Meaning                                                    |
| -------------------- | ----------------------------------- | ---------------------------------------------------------- |
| `data`               | `'none' \| 'members' \| 'query'`    | no data, members of an attribute (filter), or a query      |
| `interactions`       | `readonly WidgetInteraction[]`      | events emitted to the host                                 |
| `highlights`         | `boolean`                           | selections highlight; `false` → selections filter the data |
| `drilldown`          | `boolean`                           | accepts drilled data options                               |
| `duplicable`         | `boolean`                           | host may offer "Duplicate"                                 |
| `editableTitle`      | `boolean`                           | title renames in place                                     |
| `tableView`          | `boolean`                           | offers the chart-table toggle                              |
| `signalsReady`       | `boolean`                           | calls the host's `onReady` when it has finished rendering  |
| `layout.autoHeight`  | `boolean`                           | offers the "auto height" style option                      |
| `layout.defaultSize` | `{ width: number; height: number }` | default body size, header excluded                         |

Validation lists for untrusted input (`ability-defaults.ts#WIDGET_DATA_KINDS`, verbatim):

```ts
export const WIDGET_DATA_KINDS = Object.freeze([
  'none',
  'members',
  'query',
] as const satisfies readonly WidgetAbilities['data'][]);

export const WIDGET_INTERACTIONS = Object.freeze([
  'widgetClick',
  'dataPointClick',
  'dataPointContextMenu',
  'dataPointsSelect',
] as const satisfies readonly WidgetInteraction[]);
```

Defaults (all deep-frozen; `layout.defaultSize` is `DEFAULT_CHART_SIZE` unless overridden):

| Constant                    | data    | interactions           | highlights | drilldown | duplicable | editableTitle | tableView | signalsReady |
| --------------------------- | ------- | ---------------------- | ---------- | --------- | ---------- | ------------- | --------- | ------------ |
| `CHART_ABILITIES`           | `query` | the three `dataPoint*` | true       | false     | true       | true          | true      | true         |
| `DRILLABLE_CHART_ABILITIES` | `query` | the three `dataPoint*` | true       | **true**  | true       | true          | true      | true         |
| `NO_QUERY_ABILITIES`        | `none`  | none                   | false      | false     | true       | true          | false     | false        |
| `PLUGIN_ABILITY_DEFAULTS`   | `query` | the three `dataPoint*` | true       | false     | true       | true          | false     | false        |
| `UNKNOWN_WIDGET_ABILITIES`  | `query` | none                   | false      | false     | false      | false         | false     | false        |

Manifests override a base with `withAbilityOverrides(base, overrides)` (`#withAbilityOverrides`); `layout` merges field by field. Per-type values are listed in [built-in-widgets](./built-in-widgets.md).

`signalsReady` says whether the widget calls the host's `onReady` callback once it has finished
rendering (the host's export and "dashboard ready" signal). It is declared from what each renderer
really does, so one rule serves built-ins and plugins: wait only for widgets that answer.

**The signal is terminal, not exclusive.** A type that declares it gives one of two signals and
the host waits for whichever comes first: `onReady` for a state it draws — data, the empty
overlay, or an error state it renders itself — and the widget's `onError` for a failure it does
not draw. A failed chart query is caught in `useSyncedData`
(`packages/sdk-ui/src/domains/visualizations/components/chart/helpers/use-synced-data.ts#useSyncedData`)
and re-thrown through `useSetError`
(`packages/sdk-ui/src/infra/error-boundary/use-set-error.ts#useSetError`) into the boundary `Chart`'s own
decorator puts around it, which calls `context.errorBoundary.onError`
(`packages/sdk-ui/src/infra/decorators/component-decorators/with-error-boundary.tsx#extendedOnError`) — so
the host is told, and no `onReady` follows; a plugin's thrown error reaches the custom host's
boundary the same way. An **advanced chart** — a cartesian chart whose data options carry a
`trend` or a `forecast`
(`packages/sdk-ui/src/domains/visualizations/components/chart/helpers/is-advanced-chart.ts#isAdvancedChart`,
asked by the shared chart body, which draws every chart) — answers through
that same boundary: its own two boundaries exist to retry the query without the failed analytics
measures, never to terminate an error, so a failure the retry cannot fix is handed on instead of
ending in an error box
(`packages/sdk-ui/src/domains/visualizations/components/chart/components/advanced-chart/advanced-chart.tsx#fallbackErrorHandler`, `#fallbackErrorHandler`).
It is not thrown from the fallback render: a fallback whose render throws is never committed, so
that boundary's `onError` never runs and the message never reaches the widget errors context
behind the header info button. The fallback renders `UnretryableFailureReporter` (`#UnretryableFailureReporter`), which
reports the failure from an effect, and `AdvancedChart` throws it from its own body (`#AdvancedChart`,
`#extractErrorMessages`) — which neither of its boundaries wraps, so it reaches the chart's. Every value a boundary
hands this component passes `asError` first (`#asError`): the thrown value need not be an `Error`,
and `undefined.toString()` would raise a `TypeError` from a fallback render that replaces the real
failure, while a falsy value re-thrown at the chart's boundary would read there as no error at
all. A failed
members query of the filter widget is drawn inline instead, so it signals `onReady`, and so do
both of its no-dimension empty states and every filter mode that publishes its own filter and runs
no members query — condition, rank, the two range modes and
Time Frame — which the gate must list in step with `membersQueryAligned`
(`packages/sdk-ui/src/domains/widgets/components/filter-widget/filter-widget-dropdown.tsx#membersQueryAligned`,
`#alignedMembersFailed`, `#useFireOnReady`). A members failure is tied to the query that produced it (`#membersQueryJustChanged`): the
query hook keeps `isError` with `isLoading` false through the render that changes the query, and
alignment alone does not catch that render, so an untied failure would report the previous
dimension as drawn.

One chart path answers neither: a chart widget whose **narrative is configured
`displayLocation: 'alone'`**. The narrative replaces the chart body outright
(`packages/sdk-ui/src/domains/widgets/components/chart-widget/chart-widget.tsx#ChartWidget`,
`packages/sdk-ui/src/domains/widgets/components/chart-widget/use-chart-widget-narrative.tsx#narrativeNode`), and nothing under `packages/sdk-ui/src/domains/narrative`
takes an `onReady`, so the chart renderer that would report the paint never runs. The ability is
declared per chart type and cannot see a per-widget narrative setting, so it keeps saying `true`.
A host waiting on that path needs its own timeout. The same holds for a pivot widget whose
narrative replaces the pivot body
(`packages/sdk-ui/src/domains/widgets/components/pivot-table-widget/pivot-table-widget.tsx#narrativeShouldShow`).

| Value   | Widget types                                                                                                                                                                                                |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `true`  | every chart type with a `ChartBuilder` (`packages/sdk-ui/src/domains/visualizations/components/chart/restructured-charts/restructured-chart-types.ts#RESTRUCTURED_CHART_TYPES`), `pivot`, filter, narrative |
| `false` | `scatter`, `scattermap`, `boxplot`, `indicator`, `arearange`, `table` (no chart builder), `text`, the tabber, and plugins unless they declare otherwise                                                     |

### Fusion descriptors (`descriptors.ts#TABBER_FUSION_TYPE`, verbatim)

```ts
export const TABBER_FUSION_TYPE = TABBER_WIDGET.fusionType;

export const OFFICIAL_PLUGIN_WIDGETS = [
  { csdkType: customWidgetTypeOfKey(TABBER_WIDGET.key), fusionType: TABBER_FUSION_TYPE },
] as const satisfies readonly OfficialPluginWidgetDescriptor[];
```

Resolved values, from `built-in-widgets/tabber/manifest.ts#key`:

```text
key:        custom:tabber-buttons
csdkType:   tabber-buttons
fusionType: WidgetsTabber
```

- `manifestByFusionType` maps every manifest `fusionType` and every `fusionTypeAliases` entry to its manifest; `SUPPORTED_FUSION_WIDGET_TYPES` is its frozen key list (`descriptors.ts#SUPPORTED_FUSION_WIDGET_TYPES`).
- `widgetKeyOfFusionType(type)` returns the built-in key for a canonical type or alias and the input unchanged otherwise (`#widgetKeyOfFusionType`): `pivot` and `pivot2` both give `pivot`.
- `fusionTypesOfKey(key)` returns canonical type first, then aliases; `[]` for a type with no Fusion type (`#fusionTypesOfKey`).

### Metadata lookup (`widget-metadata-lookup.ts#widgetMetadataOfKey`)

| Key                                      | Result                                           |
| ---------------------------------------- | ------------------------------------------------ |
| built-in key, or `custom:tabber-buttons` | its manifest; the `registry` argument is ignored |
| any other `custom:` key                  | `registry?.get(key)`                             |
| anything else, or no registry            | `undefined` → `UNKNOWN_WIDGET_ABILITIES`         |

`WidgetMetadataLookup` is structural (`get(key)` only), so both the registry view and its root satisfy it.

## How it connects

- Reads `BUILT_IN_WIDGETS` and `TABBER_WIDGET` from [built-in-widgets](./built-in-widgets.md) (`widget-key.ts#familyOfKey`, `descriptors.ts#ALL_MANIFESTS`, `widget-metadata-lookup.ts#MANIFEST_BY_KEY`); the returned shape is [WidgetMetadata](./widget-metadata.md).
- Dashboard gating, each passing the registry: data-source assignment and auto height (`packages/sdk-ui/src/domains/dashboarding/utils.ts#withResolvedWidgetDataSource`, `#isAutoHeightEnabled`), common filters (`common-filters/use-common-filters.tsx#abilities`), rename (`hooks/rename-widget/use-widget-renaming.ts#widgetsWithRenaming`), duplicate (`hooks/duplicate-widget/use-duplicate-widget-menu-item.ts#widgetsWithDuplicateMenuItem`), downloads (`hooks/download-actions-config.ts#abilitiesOf`), persistence (`dashboard-model/use-dashboard-model/dashboard-model-reducer/persist-dashboard-model-middleware.ts#abilitiesOfAnyKey`).
- Without a registry (built-in keys only): drilldown (`packages/sdk-ui/src/domains/drilldown/drilldown-utils.ts#isSupportedChartForDrilldown`), chart-table toggle (`../chart-table-toggle/chart-to-table-toggle.ts#supportsChartToTableToggle`), default sizes (`packages/sdk-ui/src/shared/components/dynamic-size-container/default-size.ts#abilitiesOfAnyKey`, `#size`), Jump To Dashboard (`domains/dashboarding/hooks/jtd/can-jump-to-dashboard.ts#canJumpToDashboard`, `jtd-supported-widget-keys.ts#JTD_SUPPORTED_WIDGET_TYPES`).
- Fusion translation: `../components/widget-by-id/utils.ts#getChartType` reads `manifestByFusionType` and the `officialPluginBy*` maps (see [WidgetById](./widget-by-id.md)); `domains/dashboarding/hooks/use-tabber.ts#isTabberButtonsWidget` detects the tabber.
- Plugins: `packages/sdk-ui/src/infra/plugins/widget-plugins/resolve-plugin-abilities.ts#validateDeclaredAbilities` validates the declared abilities field by field — the two lists become the guards `isDataKind` and `isInteraction` (`#isInteraction`) — and `#resolvePluginAbilities` merges the valid overrides over `PLUGIN_ABILITY_DEFAULTS`; `to-widget-definition.ts#key` and `to-legacy-widget-definition.ts#key` build the `custom:` keys. `resolvePluginAbilities` is @sisenseInternal and exported from the `sisense-internal` entry (`packages/sdk-ui/src/modules/sisense-internal/public-api/sisense-internal.ts#resolvePluginAbilities`), so a host that holds a plugin manifest resolves the same abilities without the registry — with one exception: plugins are identified by `plugin.name`, while a definition is keyed on `customWidgetKey(customWidget.name)` (`to-widget-definition.ts#key`), so two differently named plugins declaring the same custom widget name collapse onto one key and the registry keeps one of them; resolving the other manifest then gives abilities the registry does not use.

## Invariants and traps

1. Abilities have exactly one source: `metadata.abilities` (`abilities.ts#abilitiesOfMetadata`). Add a per-type fact to the manifest, never a `switch` on `chartType` in a host.
2. `abilitiesOf(widget)` without a registry returns `UNKNOWN_WIDGET_ABILITIES` for every custom widget except `custom:tabber-buttons`, which resolves from its manifest (`widget-metadata-lookup.ts#widgetMetadataOfKey`). Pass the registry wherever custom widgets can appear.
3. `UNKNOWN_WIDGET_ABILITIES.data` is `'query'`, not `'none'`, so the dashboard does not assign its own data source to an unknown widget (`ability-defaults.ts#editableTitle`).
4. `custom:tabber-buttons` is a custom key served from a manifest: it resolves without a registry and `isBuiltInWidgetKey` is `false` for it (`widget-key.ts#isBuiltInWidgetKey`).
5. `tabber/manifest.ts#key` writes the key as a literal because `widget-key.ts` imports the manifests; calling `customWidgetKey` there creates an import cycle. Its `customWidgetType` is a literal for the same reason (`#WidgetKey`).
6. `familyOfKey` and `fusionTypesOfKey` index `BUILT_IN_WIDGETS` directly. Validate untyped input with `isBuiltInWidgetKey` first, or use the `*OfAnyKey` variants. `isBuiltInChartKey` (`widget-key.ts#isBuiltInChartKey`) is that pair applied to one question — "does this `chartType` name a built-in chart" — for the readers of an untyped `chartType`: the chart host before it looks its body up, and the chart widget's download hooks before they translate its data options.
7. `signalsReady` is a fact about the renderer, not a wish. Declare it `true` only for a type whose every drawn state ends in `onReady` and whose every undrawn failure ends in `onError`; a path that reaches neither leaves a host waiting until it times out, and is a bug in the declaration rather than a documentation gap.
8. The key helpers stay unexported, and the key's format is not a contract: a host outside this repo reads the family from `widgetType` and a custom type's bare name from `customWidgetType`, both on the [metadata](./widget-metadata.md) record, and never parses a key.
9. `widgetKeyOfFusionType` returns `string`, not `WidgetKey`: unknown Fusion types pass through unprefixed. Use it only to compare two DTO types (`domains/dashboarding/dashboard-model/translate-dashboard-utils.ts#widgetKeyOfFusionType`).

## Related

- [Built-in widget manifests](./built-in-widgets.md) - the data every lookup here projects
- [Widget metadata schema](./widget-metadata.md) - the shape `widgetMetadataOfKey` returns
- [Widget definition registry](./widget-definitions.md) - the `registry` argument
- [WidgetById and Fusion widget translation](./widget-by-id.md) - main reader of the descriptors
- [Widget, CommonWidget and change events](./widget-component.md) - the `WidgetProps` union keys derive from
- [Dashboard store and DashboardController](../sdk-ui-dashboarding/dashboard-controller.md) - reads abilities through the registry root
