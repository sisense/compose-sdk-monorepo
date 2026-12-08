---
type: Module
title: sdk-ui widgets overview
description: Map of the widgets domain of @sisense/sdk-ui — the Widget component and its per-family components, the Fusion widget model and its translation to props, the widget type system, and the shared widget header.
resource: packages/sdk-ui/src/domains/widgets
tags: [sdk-ui, widgets, overview]
---

## Purpose

`packages/sdk-ui/src/domains/widgets` renders one widget: a header and container around a body
chosen by the widget's family (chart, pivot, filter, text, narrative, custom). `Widget` takes
props the caller owns; `WidgetById` fetches a Fusion widget and translates its DTO into those
props. Beside the components sits the widget type system: a key per widget type, the abilities
and metadata declared for it, and the registry that resolves a key to a definition.

Paths below are relative to `packages/sdk-ui/src/domains/widgets/` unless they start with
`packages/` or another `src` folder name.

## Entry point

The domain has no root barrel; each subdirectory is imported by path.

| What        | Where                                                                                                                                                                                                                                                                                                                        |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dispatch    | `Widget` — `components/widget/widget.tsx#Widget`; `CommonWidget` — `components/common-widget/common-widget.tsx#CommonWidget`; `FAMILY_HOSTS` — `common-widget.tsx#FAMILY_HOSTS`                                                                                                                                              |
| Families    | `ChartWidget` — `components/chart-widget/chart-widget.tsx#ChartWidget`; `PivotTableWidget` — `components/pivot-table-widget/pivot-table-widget.tsx#PivotTableWidget`; `FilterWidget` — `components/filter-widget/filter-widget.tsx#FilterWidget`; `CustomWidget` — `components/custom-widget/custom-widget.tsx#CustomWidget` |
| By id       | `WidgetById` — `components/widget-by-id/widget-by-id.tsx#WidgetById`                                                                                                                                                                                                                                                         |
| Model       | sub-barrel `widget-model/index.ts`; `useGetWidgetModel` — `widget-model/use-get-widget-model.ts#useGetWidgetModel`; `widgetModelTranslator` — `widget-model/index.ts#widgetModelTranslator`                                                                                                                                  |
| Type guards | `isChartWidgetProps` and siblings — `components/widget-by-id/utils.ts#isChartWidgetProps`                                                                                                                                                                                                                                    |
| Type system | sub-barrels `widget-identity/index.ts` and `widget-definitions/index.ts`; `BUILT_IN_WIDGETS` — `built-in-widgets/index.ts#BUILT_IN_WIDGETS`                                                                                                                                                                                  |
| Registry    | `WidgetDefinitionRegistry` — `widget-definitions/widget-definition-registry.ts#WidgetDefinitionRegistry`; provider mounted by `PluginRegistryMount` — `infra/plugins/plugin-registry-mount.tsx#PluginRegistryMount`                                                                                                          |
| Events      | `WidgetChangeEvent` union — `change-events.ts`; `widgetChangeEventToDelta` — `event-to-delta.ts#widgetChangeEventToDelta`                                                                                                                                                                                                    |

Public-API level is decided per symbol by which barrel re-exports it (`public.ts`, `beta.ts`,
`alpha.ts` under `packages/sdk-ui/src/public-api/`, or the `internal` and `sisense-internal`
module barrels). In this domain: `Widget`, `WidgetById`, `ChartWidget`, `PivotTableWidget`, their
props and config types, the widget header config types with `WidgetHeaderTargets` and
`WidgetHeaderMenuTargets`, `useGetWidgetModel`, `WidgetModel` and `widgetModelTranslator` are
**public**; the filter and narrative widget props, style and config types are **@beta**;
the `FilterWidget` and `NarrativeWidget` components are **@alpha**; `CommonWidget`,
`TabberButtonsWidget`, `getWidgetModel` and `widgetHelpers` are **@internal**; the type system
(`WidgetKey`, `getWidgetMetadata`, the metadata and condition types) and the chart-table toggle
are **@sisenseInternal**, as are the widget schema functions, which `@sisense/sdk-ui/widget-schemas`
serves from an entry of its own. The `CustomWidget` component, the change-event types and
`widgetChangeEventToDelta` are exported from no package entry. Each concept doc lists the level
of every symbol it names.

## Module map

| Concept doc                                                     | Source                                                                                   | What it covers                                                           |
| --------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| [Widget, CommonWidget and change events](./widget-component.md) | `components/widget`, `components/common-widget`, `change-events.ts`, `event-to-delta.ts` | `WidgetProps` union, dispatch, `onChange` events, text/narrative/tabber  |
| [ChartWidget](./chart-widget.md)                                | `components/chart-widget`                                                                | Definition lookup, body props, drilldown wrapper, narrative, downloads   |
| [PivotTableWidget](./pivot-table-widget.md)                     | `components/pivot-table-widget`                                                          | Body props, pivot drilldown, downloads                                   |
| [FilterWidget](./filter-widget.md)                              | `components/filter-widget`                                                               | Setup, dropdown and chips controls, time frame, dimension restriction    |
| [CustomWidget](./custom-widget.md)                              | `components/custom-widget`                                                               | Custom body props, definition lookup, downloads                          |
| [Widget header, menu and header features](./widget-header.md)   | `shared`, `helpers`, `hooks`, `chart-table-toggle`                                       | Header slots and targets, item resolution, menu, download items, toggle  |
| [WidgetById and Fusion widget translation](./widget-by-id.md)   | `components/widget-by-id`                                                                | Fetch path, `translate-*` functions, type guards, scroller-location save |
| [WidgetModel and translator](./widget-model.md)                 | `widget-model`                                                                           | `WidgetModel`, REST fetch, DTO to model to props and back, tabber        |
| [Widget keys, abilities and descriptors](./widget-identity.md)  | `widget-identity`                                                                        | `WidgetKey` families, abilities, Fusion-type mapping, official plugins   |
| [Widget definition registry](./widget-definitions.md)           | `widget-definitions`                                                                     | `WidgetDefinition`, registry tiers, root and view contexts, erasure      |
| [Widget metadata schema](./widget-metadata.md)                  | `widget-metadata`                                                                        | `WidgetMetadata`, data panels, conditions, settings, slot presets        |
| [Built-in widget manifests](./built-in-widgets.md)              | `built-in-widgets`                                                                       | Static manifest table, per-type layout, adding a built-in widget         |
| [Widget JSON Schemas](./widget-schemas.md)                      | `../../modules/widget-schemas`, `../../../scripts/generate-widget-schemas`               | Style and data options JSON Schemas, the generator and its drift check   |

## Cross-cutting invariants

1. **Family is decided by a host lookup on `widgetType`, in one place.** `CommonWidget` reads the
   host of the widget's family out of the `FAMILY_HOSTS` table, one entry per `WidgetType`
   (`common-widget.tsx#FAMILY_HOSTS`), and renders it with the props spread in (`#Host`). The lookup is
   guarded by `Object.prototype.hasOwnProperty.call`, so an untyped caller passing an inherited
   member name such as `toString` reaches no host; a type no host handles renders
   `UnsupportedWidgetBox` (`shared/unsupported-widget-box.tsx#UnsupportedWidgetBox`) instead of nothing. A chart
   reached through `Widget` always gets `highlightSelectionDisabled={true}`, which the
   `ChartFamilyHost` wrapper adds (`common-widget.tsx#ChartFamilyHost`). The `is*WidgetProps` guards in
   `components/widget-by-id/utils.ts` are no longer part of this dispatch; they remain what
   `widgetChangeEventToDelta` and other consumers narrow with. See
   [widget-component](./widget-component.md).
2. **One event type string, two payloads.** Chart and pivot both emit
   `'drilldownSelections/changed'`; the delta reducer checks widget family and payload shape and
   returns `{}` on a mismatch or an unhandled type (`event-to-delta.ts#widgetChangeEventToDelta`). See
   [widget-component](./widget-component.md).
3. **Built-in keys are reserved.** A registration under a key the internal tier holds is
   dropped: with a warning for a plugin, silently for a legacy registration
   (`widget-definition-registry.ts#register`). See [widget-definitions](./widget-definitions.md).
4. **Two registry contexts.** The view is a new read-only object after a change to a resolved
   definition: the refresh is scheduled on a microtask and reaches readers on the following render,
   and changes made while that flush is still pending fold into one update
   (`widget-definition-registry-context.tsx#flush`); writers, long-lived objects and built-in key
   lookups take the stable root
   (`widget-definition-registry-context.tsx#snapshot`). The dashboard runtime and persistence
   manager depend on the root never changing under a mount point. See
   [widget-definitions](./widget-definitions.md) and
   [dashboard controller](../sdk-ui-dashboarding/dashboard-controller.md).
5. **Table order and slot lists are contracts.** The key order of `BUILT_IN_WIDGETS` feeds the
   abilities matrix and `getWidgetMetadata` (`built-in-widgets/index.ts#BUILT_IN_WIDGETS`); each type's data
   slots are append-only, enforced against `SLOT_HISTORY`
   (`built-in-widgets/__snapshots__/slot-history.ts#SLOT_HISTORY`). See
   [built-in-widgets](./built-in-widgets.md).
6. **Custom keys need a registry to be known.** `widgetMetadataOfKey` resolves a custom key only
   through the registry argument (`widget-identity/widget-metadata-lookup.ts#widgetMetadataOfKey`); a widget type
   with no metadata gets `UNKNOWN_WIDGET_ABILITIES`, whose `data` is `'query'`, not `'none'`
   (`widget-identity/ability-defaults.ts#editableTitle`). See [widget-identity](./widget-identity.md).
7. **Header features compose in a fixed order.** Built-in header items must claim an id in
   `WIDGET_HEADER_SLOTS` or the header throws (`shared/widget-header/widget-header-slots.ts#buildWidgetHeaderSkeleton`);
   `useWidgetHeaderMenu` runs after every feature that contributes menu entries
   (`shared/widget-header/features/use-widget-header-menu.tsx#useWidgetHeaderMenu`). See
   [widget-header](./widget-header.md).
8. **WidgetById loads the whole dashboard and saves around the store.** It fetches through
   `useGetDashboardModelInternal` (`components/widget-by-id/widget-by-id.tsx#WidgetById`) and PATCHes the
   scroller location directly, debounced and fire-and-forget with `console.error`
   (`components/widget-by-id/use-scroller-location-save.ts#debounce`). See
   [widget-by-id](./widget-by-id.md) and
   [persistence manager](../sdk-ui-dashboarding/persistence-manager.md).
9. **`fromWidgetDto` needs theme settings for palette colours.** It reads `themeSettings` only for
   the variant colours (`widget-model/widget-model-translator/widget-model-translator.ts#variantColors`);
   a caller that omits it gets an empty palette. See [widget-model](./widget-model.md).

## Known deviations from repo patterns

Recorded so nobody copies them; each concept doc carries the detail.

- `custom:tabber-buttons` has a custom key but is served from a manifest beside the built-in
  table, with its key written as a literal to avoid an import cycle
  (`built-in-widgets/tabber/manifest.ts#key`).
- Built-in bodies partly bypass the registry: `ChartWidget` and `PivotTableWidget` render the body
  the registry resolves for the widget's key, the text, filter and narrative hosts have no body,
  and the tabber's body is served from the registry under a custom key.
- The `WidgetProps` type guards live in the `widget-by-id` component folder although every
  family and the dashboarding domain use them.
- `getWidgetType` throws `errors.widgetModel.unsupportedFusionWidgetType` with a
  `fusionWidgetType` argument, but the template interpolates `{{widgetType}}`
  (`components/widget-by-id/utils.ts#getWidgetType`, `infra/translation/resources/en.ts#onlyTextWidgetSupported`).
- Two 32px header-height constants (`constants.ts#DEFAULT_WIDGET_HEADER_HEIGHT`, `shared/widget-header/constants.ts#WIDGET_HEADER_MIN_HEIGHT`) and
  two functions named `numberFormatConfigToNumericMask`
  (`helpers/number-format-config-to-numeric-mask.ts#numberFormatConfigToNumericMask`,
  `components/widget-by-id/translate-widget-data-options.ts#numberFormatConfigToNumericMask`).
- The TSDoc in `change-events.ts#CustomWidgetVisualizationStateChangedEvent` names `useWidgetUpdatesPersistence`, which no longer
  exists in source.
- `PivotTableWidget` inlines its own copy of the chart narrative logic; see
  [pivot-table-widget](./pivot-table-widget.md).

## Related

- [sdk-ui dashboarding overview](../sdk-ui-dashboarding/overview.md) - the domain that composes
  these widgets into a dashboard and persists their changes.
- [Widget actions](../sdk-ui-dashboarding/widget-actions.md) - the dashboard-level menu items
  and persistence paths built on this domain's header and download hooks.
- [Monorepo architecture invariants](../architecture/overview.md) - the layer model this domain
  sits in, and invariant 9, the entries serving each release tag.
- [Chart architecture](../../packages/sdk-ui/src/domains/visualizations/components/chart/restructured-charts/how-it-works.md) -
  chart internals behind `ChartWidget`.
