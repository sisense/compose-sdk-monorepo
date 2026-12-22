---
type: Module
title: Built-in widget manifests
description: The static table of SDK-shipped widget types — one React-free manifest per built-in widget key, the per-type directory layout, the helpers that turn a manifest into a definition or into exported metadata, and the steps the code requires to add a type.
resource: packages/sdk-ui/src/domains/widgets/built-in-widgets
tags: [sdk-ui, widgets, manifest, built-in]
---

## Purpose

`built-in-widgets` is the single list of widget types the SDK ships. Each type declares a manifest (identity, Fusion type, abilities, data slots, style defaults) in its own directory, and `BUILT_IN_WIDGETS` collects them statically. Everything else in the widget type system — keys, abilities, Fusion mapping, the registry's internal tier, the exported metadata — is a projection of this table.

## Entry point

Paths are relative to `packages/sdk-ui/src/domains/widgets/built-in-widgets`.

| What                               | Where                                                                                                                                                                                                                                                              |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Table (not exported)               | `BUILT_IN_WIDGETS` `index.ts#BUILT_IN_WIDGETS`, `#BuiltInWidgetTable`, `#TABBER_WIDGET` — `index.ts`                                                                                                                                                               |
| Metadata export (@sisenseInternal) | `getWidgetMetadata` — `get-widget-metadata.ts#getWidgetMetadata`; `packages/sdk-ui/src/modules/sisense-internal/public-api/sisense-internal.ts#getWidgetMetadata`; also `modules/analytics-composer/index.ts#getWidgetMetadata`, `index-node.ts#getWidgetMetadata` |
| Definition builder (not exported)  | `defineBuiltInDefinition` — `define-built-in-definition.ts#defineBuiltInDefinition`                                                                                                                                                                                |
| Manifest declarer (not exported)   | `defineBuiltInWidget` — `../widget-metadata/built-in-widget.ts#defineBuiltInWidget`                                                                                                                                                                                |
| Example type                       | `line/manifest.ts#line`, `line/definition.tsx#LineChartBody` (the exported body constant) and `#lineDefinition` (the definition)                                                                                                                                   |
| Slot history (test fixture)        | `SLOT_HISTORY` — `__snapshots__/slot-history.ts#SLOT_HISTORY`                                                                                                                                                                                                      |

## Contract

### Table and compile-time guarantee (`index.ts#BuiltInWidgetTable`, verbatim)

```ts
export type BuiltInWidgetTable = {
  readonly [K in BuiltInWidgetKey]: BuiltInWidget & { readonly key: K };
};
```

`BUILT_IN_WIDGETS` is declared `as const satisfies BuiltInWidgetTable` (`index.ts#BUILT_IN_WIDGETS`): a missing key, an extra key, or a manifest filed under another key does not compile. No manifest registers itself. `TABBER_WIDGET` (`custom:tabber-buttons`) sits beside the table because its key is a custom key.

### Per-type directory

| File                        | Present                                                                   | Holds                                                                                                                  |
| --------------------------- | ------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `manifest.ts`               | every type                                                                | `defineBuiltInWidget({...})`, except `tabber`, a plain object literal (`tabber/manifest.ts#tabberButtons`); React-free |
| `definition.tsx`            | every chart type and `pivot`; not `text`, `filter`, `narrative`, `tabber` | `defineBuiltInDefinition(manifest, { visualization: { Component } }) satisfies WidgetDefinition<Props>`                |
| `style-defaults.ts`         | `pie`, `funnel`, `sunburst`, `treemap`, `sankey`, `kpi`, `streamgraph`    | `<TYPE>_STYLE_DEFAULTS`, the only copy, referenced by `styleOptions.defaults`                                          |
| `data-options-mapping.ts`   | `kpi`                                                                     | `kpiDataOptionsMapping` (`kpi/data-options-mapping.ts#kpiDataOptionsMapping`), a custom `WidgetDataOptionsMapping`     |
| `style-schema.generated.ts` | every type                                                                | `styleOptionsSchema`, the generated JSON Schema of the type's style options; never hand-edited                         |

`defineBuiltInDefinition(manifest, parts)` returns `{ ...manifest, ...parts }`; a metadata or behaviour field among `parts` is a compile error, so a definition cannot override its manifest (`define-built-in-definition.ts#defineBuiltInDefinition`).

### Built-in keys, in table order

Abilities bases are defined in [widget-identity](./widget-identity.md). "drillable" = `DRILLABLE_CHART_ABILITIES`, "chart" = `CHART_ABILITIES`, "no-query" = `NO_QUERY_ABILITIES`. The chart bases signal readiness and `no-query` does not, so a row names the readiness signal only where its manifest overrides that base.

| Key                                        | `widgetType` | `fusionType` (aliases)           | Abilities                                                                                                     | Extras                                                                                |
| ------------------------------------------ | ------------ | -------------------------------- | ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `line`                                     | `chart`      | `chart/line`                     | drillable                                                                                                     |                                                                                       |
| `area`                                     | `chart`      | `chart/area`                     | drillable                                                                                                     |                                                                                       |
| `bar`                                      | `chart`      | `chart/bar`                      | drillable                                                                                                     |                                                                                       |
| `column`                                   | `chart`      | `chart/column`                   | drillable                                                                                                     |                                                                                       |
| `polar`                                    | `chart`      | `chart/polar`                    | drillable                                                                                                     |                                                                                       |
| `streamgraph`                              | `chart`      | none (`undefined`)               | drillable                                                                                                     | style defaults                                                                        |
| `pie`                                      | `chart`      | `chart/pie`                      | drillable                                                                                                     | style defaults                                                                        |
| `funnel`                                   | `chart`      | `chart/funnel`                   | drillable                                                                                                     | style defaults                                                                        |
| `treemap`                                  | `chart`      | `treemap`                        | drillable                                                                                                     | style defaults                                                                        |
| `sunburst`                                 | `chart`      | `sunburst`                       | drillable                                                                                                     | style defaults                                                                        |
| `sankey`                                   | `chart`      | `sankey`                         | drillable                                                                                                     | style defaults                                                                        |
| `scatter`                                  | `chart`      | `chart/scatter`                  | drillable; no readiness signal                                                                                |                                                                                       |
| `indicator`                                | `chart`      | `indicator`                      | chart; `dataPointClick` only, no highlights, no table view, indicator size, no readiness signal               |                                                                                       |
| `kpi`                                      | `chart`      | `kpi`                            | chart; click + context menu, highlights, no table view                                                        | style defaults, settings, custom mapping                                              |
| `boxplot`                                  | `chart`      | `chart/boxplot`                  | drillable; no readiness signal                                                                                | settings (`boxType` required)                                                         |
| `scattermap`                               | `chart`      | `map/scatter`                    | chart; `dataPointClick` only, no readiness signal                                                             |                                                                                       |
| `areamap`                                  | `chart`      | `map/area`                       | chart; `dataPointClick` only                                                                                  |                                                                                       |
| `calendar-heatmap`                         | `chart`      | `heatmap`                        | chart                                                                                                         |                                                                                       |
| `arearange`                                | `chart`      | none (`undefined`)               | drillable; no readiness signal                                                                                |                                                                                       |
| `table`                                    | `chart`      | `tablewidget` (`tablewidgetagg`) | chart; no interactions, no highlights, no table view, auto height, table size, no readiness signal            |                                                                                       |
| `pivot`                                    | `pivot`      | `pivot2` (`pivot`)               | chart; click + context menu, drilldown, no table view, auto height, pivot size, readiness signal              | settings (`grandTotals`)                                                              |
| `text`                                     | `text`       | `richtexteditor`                 | no-query; `widgetClick`, title not editable                                                                   | no definition, no skeleton                                                            |
| `narrative`                                | `narrative`  | `dashboardnarrative`             | no-query; not duplicable, auto height, signals readiness                                                      | no definition                                                                         |
| `filter`                                   | `filter`     | `filter`                         | no-query; `data: 'members'`, not duplicable, auto height, signals readiness                                   | no definition, no skeleton                                                            |
| `custom:tabber-buttons` (beside the table) | `custom`     | `WidgetsTabber`                  | own value: `data: 'none'`, no interactions, no readiness signal, size 512×32 (`tabber/manifest.ts#abilities`) | definition in `../widget-definitions/built-in-definitions.ts#tabberButtonsDefinition` |

### `getWidgetMetadata()` (`get-widget-metadata.ts#toWidgetMetadata`)

Returns one `WidgetMetadata<BuiltInWidgetKey>` per table entry, in table order, tabber and plugins excluded. Each entry is a deep-frozen copy of the manifest without `BEHAVIOR_FIELDS` and without `undefined` keys, so it survives a JSON round trip. Built once (`once`, `#buildWidgetMetadataOnce`); every call returns the same array. It imports no React or chart code. A React host under a registry provider reads the same shape for the registered types, the tabber and the plugins included, with `useWidgetMetadata` ([widget-definitions](./widget-definitions.md)), which projects each definition through this module's `toFrozenPlainData` (`#toFrozenPlainData`).

## How it connects

- [widget-identity](./widget-identity.md) projects the table: `isBuiltInWidgetKey` and `familyOfKey` (`../widget-identity/widget-key.ts#isBuiltInWidgetKey`), `manifestByFusionType` (`../widget-identity/descriptors.ts#ALL_MANIFESTS`), the manifest lookup (`../widget-identity/widget-metadata-lookup.ts#MANIFEST_BY_KEY`).
- [widget-definitions](./widget-definitions.md) imports every `definition.tsx` into `VISUALIZATION_DEFINITIONS` (`../widget-definitions/built-in-definitions.ts#VISUALIZATION_DEFINITIONS`), the registry's internal tier.
- The manifest schema (`BuiltInWidget`, slots, conditions, settings) is documented in [widget-metadata](./widget-metadata.md).
- Chart builders read the style defaults, so manifest and renderer share one copy: for example `packages/sdk-ui/src/domains/visualizations/components/chart/restructured-charts/highchart-based-charts/categoricals/pie-chart/design-options/index.ts#getDefaultStyleOptions` and `restructured-charts/kpi-chart/design-options/design-options.ts#getDefaultKpiStyleOptions` return `cloneDeep(<TYPE>_STYLE_DEFAULTS)`.
- Visualization components read their own manifest's skeleton directly, for example `packages/sdk-ui/src/domains/visualizations/components/line-chart.tsx#loadingSkeleton` and `pivot-table/pivot-table.tsx#loadingSkeleton`; a chart definition's body is built from the manifest itself, which carries the skeleton with it (`asChartBody`, `packages/sdk-ui/src/domains/visualizations/components/chart/chart-body.tsx#asChartBody`).
- `getWidgetMetadata()` feeds chart JSON validation (`packages/sdk-ui/src/modules/analytics-composer/nlq-v3-translator/chart/translate-chart-from-json.ts#dataOptions`) and external hosts through the `sisense-internal` and `analytics-composer` entries.
- Each type's style options are also published as JSON Schema, generated at build time into its own directory; see [widget-schemas](./widget-schemas.md).
- Chart rendering internals (builders, design options, Highcharts translation) are documented in [how-it-works.md](../../packages/sdk-ui/src/domains/visualizations/components/chart/restructured-charts/how-it-works.md), not here.

## Adding a built-in widget

1. Extend the key union. Chart type: add it to `ChartType` (`packages/sdk-ui/src/types.ts#ChartType`) and build the chart per [how-it-works.md](../../packages/sdk-ui/src/domains/visualizations/components/chart/restructured-charts/how-it-works.md). Non-chart type: add it to `BuiltInWidgetKey` (`../widget-identity/types.ts#BuiltInWidgetKey`) and `WidgetType` (`../components/widget/types.ts#WidgetType`). Steps 3-5 then fail to compile until done.
2. Create `<key>/manifest.ts` with `defineBuiltInWidget`: `key`, `displayName`, `description`, `widgetType`, `chartType` and `fusionType` where they apply, `abilities` from a base in `../widget-identity/ability-defaults.ts`, `dataPanel.config`, `loadingSkeleton`.
3. Add the manifest to `BUILT_IN_WIDGETS` (`index.ts#BUILT_IN_WIDGETS`) at the intended position and update the expected count in `index.test.ts`.
4. Create `<key>/definition.tsx` — for a chart type, its body is `asChartBody(manifest, builder)`, whose props type comes from the manifest's chart type, which must be listed in `ChartPropsByChartType`; the body closes over that builder and the definition record carries none. A chart type the restructured architecture does not build takes no builder; one that does also adds its data-options translation, the very object its builder holds, to `CHART_DATA_OPTIONS`, and `../widget-definitions/built-in-definitions.data-options.test.ts#BUILDERS` pins that the two sets of chart types match — and add it to `VISUALIZATION_DEFINITIONS` (`../widget-definitions/built-in-definitions.ts#VISUALIZATION_DEFINITIONS`), or add the key to `BUILT_IN_WIDGET_KEYS_WITHOUT_DEFINITION` (`#BUILT_IN_WIDGET_KEYS_WITHOUT_DEFINITION`) for a type without a body.
5. Record the slots in `SLOT_HISTORY` (`__snapshots__/slot-history.ts#SLOT_HISTORY`); when the type has slots, add it to `DataOptionsOf` and `KEYS_WITH_DATA_OPTIONS` (`../../../modules/widget-schemas/data-options-types.ts#DataOptionsOf`, `#KEYS_WITH_DATA_OPTIONS`), which `slots.test.ts` checks against; and update the reviewed snapshot `__snapshots__/slots.test.ts.snap`.
6. Optional parts each have a pinned list: own style defaults → `style-defaults.ts`, returned by the chart builder's `getDefaultStyleOptions`, and `TYPES_WITH_STYLE_DEFAULTS` (`style-defaults.test.ts#TYPES_WITH_STYLE_DEFAULTS`); `settings` → the expected keys in `settings-defaults.test.ts`; no loading skeleton → `WITHOUT_LOADING_SKELETON` (`index.test.ts#WITHOUT_LOADING_SKELETON`).
7. List the type's style options type in `StyleOptionsOf` (`../../../modules/widget-schemas/style-options-types.ts#StyleOptionsOf`) and run `yarn workspace @sisense/sdk-ui widget-schemas:generate` (from the repo root; `yarn widget-schemas:generate` inside `packages/sdk-ui`) to write its `style-schema.generated.ts`; see [widget-schemas](./widget-schemas.md).
8. Add the row to the table above and regenerate API docs when `ChartType` or `WidgetType` changed.

## Invariants and traps

1. Key order of `BUILT_IN_WIDGETS` is contract (`index.ts#BUILT_IN_WIDGETS`): `getWidgetMetadata`, `SUPPORTED_FUSION_WIDGET_TYPES` and the abilities matrix read it through `Object.keys` / `Object.values`. Insert deliberately; never sort.
2. Slot lists are append-only. `slots.test.ts` requires each list to start with its `SLOT_HISTORY` entry (`__snapshots__/slot-history.ts#SLOT_HISTORY`) and to have the same length; `vitest -u` does not rewrite the history file. Never edit or delete a history entry.
3. Manifests stay React-free: `getWidgetMetadata` is served from `@sisense/sdk-ui/analytics-composer/node`. Component imports belong in `definition.tsx`.
4. `getWidgetMetadata` copies and freezes; it never freezes the manifests, whose abilities, slots and style defaults are shared with the renderer (`get-widget-metadata.ts#toWidgetMetadata`).
5. Manifest style defaults replace the renderer's common defaults for that type and do not merge with them; `streamgraph` is the one type whose builder merges them over the common defaults (`style-defaults.test.ts#TYPES_WITH_STYLE_DEFAULTS`).
6. `streamgraph` and `arearange` set `fusionType: undefined` explicitly: they have no Fusion widget type, so `fusionTypesOfKey` returns `[]` and no DTO translates to them.
7. `description` is pinned by `description.test.ts#MAX_DESCRIPTION_LENGTH`: plain text, starts with a capital, ends with a period, at most 160 characters, at most two sentences, unique per type.
8. `kpi` keeps a legacy `target` slot with `visibleWhen: NEVER_VISIBLE` to preserve slot positions (`kpi/manifest.ts#inputs`). It selects its `category`, as Fusion does (`#selection`), and is highlighted by selections: a sparkline point selects its bucket, while the card clicked outside its sparkline (`origin: 'card'`) selects nothing (`isSelectablePoint` in `selection-utils.ts`).
9. Every type with a data panel declares `dataPanel.config.selection` explicitly, and treemap, sunburst and pivot declare a `selectionMode`: cross-filtering reads them instead of a per-type strategy, so a type that declares none would silently fall to "every data options key holding a non-measure column". `slots.test.ts` pins the declared slots and mode per key, and a `selection` may only name an input that can hold a dimension (both checks in `slots.test.ts`). See [common filters](../sdk-ui-dashboarding/common-filters.md).

## Related

- [Widget metadata schema](./widget-metadata.md) - the manifest schema and its readers
- [Widget JSON Schemas](./widget-schemas.md) - the generated style schemas beside these manifests
- [Widget keys, abilities and descriptors](./widget-identity.md) - ability bases and the projections of this table
- [Widget definition registry](./widget-definitions.md) - where the definitions are stored
- [ChartWidget](./chart-widget.md) - renders the chart types
- [PivotTableWidget](./pivot-table-widget.md) - renders `pivot`
- [FilterWidget](./filter-widget.md) - renders `filter`
- [WidgetById and Fusion widget translation](./widget-by-id.md) - maps Fusion types to these keys
