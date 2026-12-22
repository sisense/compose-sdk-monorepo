---
type: Module
title: Jump to dashboard
description: Jump To Dashboard (JTD) — the public config types, their normalization to the internal legacy shape, the filter-carrying rules, the per-widget-family click handlers, and the read-only modal that renders the target dashboard.
resource: packages/sdk-ui/src/domains/dashboarding/hooks/jtd
tags: [sdk-ui, dashboarding, module, navigation]
---

## Purpose

JTD lets a click or right-click on a widget open another dashboard in a modal, pre-filtered by the clicked point plus a configurable subset of dashboard and widget filters. This doc also covers `hooks/use-jtd.ts` (dashboard-level hook and the shared `applyJtdToWidget`), `hooks/use-jtd-widget.ts` (the public standalone hook) and `components/jtd-dashboard.tsx` (the modal content).

## Entry point

| What                | Where                                                                                                                                                                                                                                                                                                   |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Public types        | `JumpToDashboardConfig` — `packages/sdk-ui/src/domains/dashboarding/hooks/jtd/jtd-types.ts#JumpToDashboardConfig`; `#JumpToDashboardConfigForPivot`; `#JtdTarget`; `#TriggerMethod` (all public, `public-api/public.ts#JumpToDashboardConfig`)                                                          |
| Public hook         | `useJtdWidget(widgetProps, config)` — `hooks/use-jtd-widget.ts#useJtdWidget` (public, `public-api/public.ts#useJtdWidget`; wrapped in `withTracking`)                                                                                                                                                   |
| Dashboard hook      | `useJtdInternal` — `hooks/use-jtd.ts#useJtdInternal`; shared `#applyJtdToWidget` (neither is exported from sdk-ui)                                                                                                                                                                                      |
| Normalization       | `normalizeToJtdConfig` — `jtd-config-transformers.ts#normalizeToJtdConfig` (not exported); internal shape `JtdConfig` — `jtd-types.ts#JtdConfig`                                                                                                                                                        |
| Filters             | `getFiltersFromDataPoint` — `jtd-filters.ts#getFiltersFromDataPoint`; `#filterByAllowedDimensions`; `#getFormulaContextFilters`; `#handleFormulaDuplicateFilters`                                                                                                                                       |
| Handlers            | `getJtdClickHandler` — `jtd-handlers.tsx#getJtdClickHandler`; `#getJtdClickHandlerForMultiplePoints`; `#handleDataPointClick`; `#handlePivotDataPointClick`; `#handleTextWidgetClick`                                                                                                                   |
| Menu                | `getJumpToDashboardMenuItem` — `jtd-menu.ts#getJumpToDashboardMenuItem`; `#getJumpToDashboardMenuItemForMultiplePoints`; `jumpToDashboardMenuId = 'jump-to-dashboard-menu'` — `#jumpToDashboardMenuId`                                                                                                  |
| Widget transforms   | `jtd-widget-transforms.tsx`: `#addPointerCursorToChart`, `#applyClickNavigationForChart`, `#applyClickNavigationForPivot`, `#applyClickNavigationForText`, `#applyRightClickNavigation`, `#applyRightClickNavigationForPivot`, `#applyPivotLinkStyling`, `#addJtdIconToHeader`                          |
| Pivot actionability | `isPivotClickHandlerActionable` — `jtd-formatters.ts#isPivotClickHandlerActionable`; `#getPivotTargetActionability`                                                                                                                                                                                     |
| Modal content       | `JtdDashboard` — `components/jtd-dashboard.tsx#JtdDashboard`; `#JTD_READ_ONLY_CONFIG`                                                                                                                                                                                                                   |
| Widget type gates   | Loading: `JTD_SUPPORTED_WIDGET_KEYS` — `jtd-supported-widget-keys.ts#JTD_SUPPORTED_WIDGET_KEYS`, `widgetTypeSupportsJtd(fusionType)` — `#widgetTypeSupportsJtd`. Run time: `canJumpToDashboard(widgetProps, navigateType)` — `can-jump-to-dashboard.ts#canJumpToDashboard`; `#JTD_TRIGGER_INTERACTIONS` |
| DTO read gate       | `jumpToDashboardConfigFromJtdDtoSlice` — `dashboard-model/translate-dashboard-utils.ts#jumpToDashboardConfigFromJtdDtoSlice`                                                                                                                                                                            |

## Contract

```ts
export type TriggerMethod = 'click' | 'rightclick'; // jtd-types.ts#TriggerMethod
export type JtdTarget =
  | { caption: string; id: string }
  | { caption: string; dashboard: DashboardProps };
```

`JumpToDashboardConfig` fields (`jtd-types.ts#JumpToDashboardConfig`): `enabled?`, `targets`, `interaction?: { triggerMethod?, captionPrefix?, showIcon? }`, `targetDashboardConfig?`, `filtering?: { extraFilters?, includeDashboardFilters?, includeWidgetFilters?, mergeWithTargetFilters? }`, `modal?: { width?, height?, measurementUnit? }`. `JumpToDashboardConfigForPivot` replaces `targets` with a `Map<Attribute | { dimension, location: 'row' | 'column' | 'value' } | Measure, JtdTarget[]>` (`#JumpToDashboardConfigForPivot`).

Normalization (`transformJumpToDashboardConfigToJtdConfigCommon`, `jtd-config-transformers.ts#transformJumpToDashboardConfigToJtdConfigCommon`) applies the documented defaults: `enabled ?? true`, `navigateType ?? 'rightclick'`, `showJtdIcon ?? true`, `mergeTargetDashboardFilters ?? false`, modal `85`/`85` when `measurementUnit === '%'` else `1200`/`800`, `modalWindowMeasurement ?? 'px'`. Internal field names (`JtdConfig`): `includeDashFilterDims` ← `filtering.includeDashboardFilters`, `includeWidgetFilterDims` ← `filtering.includeWidgetFilters`, `jumpTargets` ← `targets`. `normalizeToJtdConfig` (`#normalizeToJtdConfig`) returns an input that already is a `JtdConfig` unchanged, maps a pivot `Map` to `jumpTargets[].pivotDimensions` (`PivotDimId` such as `rows.0`, built at `#findDimensionInPanel` and `#findInPanels`) via `mapTargetsToArrayTargets` (`#mapTargetsToArrayTargets`), and returns `{ enabled: false, jumpTargets: [] }` with a `console.warn` when a pivot config meets a non-pivot widget or vice versa (`#normalizeToJtdConfig`).

Legacy `version` gate: the Fusion DTO (`JtdConfigDto`, `jtd-types.ts#JtdConfigDto`) carries `version?: string` (`#version`). `jumpToDashboardConfigFromJtdDtoSlice` restores a JTD config only when `drillToDashboardConfig.version` is set (`translate-dashboard-utils.ts#jumpToDashboardConfigFromJtdDtoSlice`), and the write path stamps `version: '1'` (`#jtdConfigDtoCommonFields`) so a config saved from Compose SDK survives the next load. Nothing in `jtd-config-transformers.ts` reads `version`.

Filter rules. Include lists (`filterByAllowedDimensions`, `jtd-filters.ts#filterByAllowedDimensions`): `undefined` → all, `[]` → none, otherwise match `filter.attribute.expression`; a cascading filter keeps only matching levels and collapses to a plain filter when one level remains. Point filters (`getFiltersFromDataPoint`, `#getFiltersFromDataPoint`): `category` and `breakBy` entries, plus scatter `breakByColor`/`breakByPoint`; KPI points go through `getFiltersFromKpiDataPoint` (`jtd-filters.ts#getFiltersFromKpiDataPoint`) by their `origin`: a `'sparkline'` point's filter comes from its own `entries.category` alone, while card and origin-less points are lifted from single entries to arrays first (`convertKpiToDataPoint`, `#convertKpiToDataPoint`); pivot points become `category = [...rows, ...columns]` (`convertPivotToDataPoint`, `jtd-handlers.tsx#convertPivotToDataPoint`). Date-level values are normalized to the start of their granularity in `yyyy-MM-dd'T'HH:mm:ss` (`normalizeDateForGranularity`, `jtd-filters.ts#normalizeDateForGranularity`). Formula-context filters come from `dataOptions.value[*].column.context` of the clicked widget only (`#getFormulaContextFilters`), de-duplicated per dimension by `sendFormulaFiltersDuplicate` (`'none'` | 1-based index | other → first, `#handleFormulaDuplicateFilters`). Merge order in `getJtdClickHandler` (`jtd-handlers.tsx#mergedFilters`), later wins: dashboard filters → widget filters → formula-context filters → point filters → `extraFilters`. Multi-point selection unions members per dimension before merging (`#allGeneratedFilters`).

Widget type gates, two on purpose.

- Loading (external compatibility): `JTD_SUPPORTED_WIDGET_KEYS` (`jtd-supported-widget-keys.ts#JTD_SUPPORTED_WIDGET_KEYS`: `pie`, `indicator`, `text`, `column`, `bar`, `line`, `area`, `pivot`, `scatter`, `polar`) mirrors the Fusion Jump to Dashboard add-on; on load, `widgetTypeSupportsJtd` drops the saved JTD config of any other Fusion type (`translate-dashboard-utils.ts#translateToJtdConfig`).
- Run time: `canJumpToDashboard(widgetProps, navigateType)` (`can-jump-to-dashboard.ts#canJumpToDashboard`). Policy: no custom widgets (`widgetType !== 'custom'`), a temporary limit of the feature, so no plugins and no tabber yet. Ability: the widget's `interactions` (`abilitiesOf`) include a trigger of the mode (`JTD_TRIGGER_INTERACTIONS`, `#JTD_TRIGGER_INTERACTIONS`):

| Mode           | Required interaction (any)      | Built-in widgets left out                                                    |
| -------------- | ------------------------------- | ---------------------------------------------------------------------------- |
| `'click'`      | `dataPointClick`, `widgetClick` | `table`, `filter`, `narrative`                                               |
| `'rightclick'` | `dataPointContextMenu`          | `table`, `filter`, `narrative`, `indicator`, `scattermap`, `areamap`, `text` |

- Props without a known widget or chart type get no interactions, and an unknown trigger method fails too; neither throws.
- Config gating stays with the caller: `applyJtdToWidget` (`use-jtd.ts#applyJtdToWidget`) checks `enabled`, non-empty `jumpTargets` and `navigateType` before the gate. `addPointerCursorToChart` (`jtd-widget-transforms.tsx#addPointerCursorToChart`, click mode) and `addJtdIconToHeader` (`#addJtdIconToHeader`, the config's mode) check only the gate, so no widget shows the icon without a working handler.
- A config given in code (`widgetsOptions`, `useJtdWidget`) works on chart types the loader would drop.

Per-family dispatch (`applyJtdToWidget`, `use-jtd.ts#applyJtdToWidget`): `'click'` + chart → `applyClickNavigationForChart` (adds pointer cursor, `onDataPointClick` → `handleDataPointClick`: one target jumps directly, several open the menu); `'click'` + text → `applyClickNavigationForText` (always first target, no point filters); `'click'` + pivot → `applyClickNavigationForPivot` + `applyPivotLinkStyling` (hyperlink formatters on actionable cells); `'rightclick'` + chart → `applyRightClickNavigation` (`onDataPointContextMenu` and `onDataPointsSelected`); `'rightclick'` + pivot → `applyRightClickNavigationForPivot`; `'rightclick'` + text never gets here (text emits no context menu). The pointer cursor is per-type behaviour: set only in `'click'` mode, on chart widgets that pass the gate, by chaining `onBeforeRender` to set `plotOptions.series.cursor` on the Highcharts options (the widget's own `onBeforeRender` runs after it). Charts that do not render through Highcharts options (scatter map, area map, indicator, KPI) get no JTD cursor. The JTD header icon (`WidgetHeaderTargets.JtdIcon`, tooltip `jumpToDashboard.jumpableTooltip`) is added to every widget `canJumpToDashboard` accepts in the config's mode (text in click mode only), when `showJtdIcon` (`#showJtdIcon`). Zero targets throws `TranslatableError('jumpToDashboard.noJumpTargets')` (`jtd-handlers.tsx#noJumpTargetsError`).

Pivot actionability (`jtd-formatters.ts`): a cell is actionable when some target's `pivotDimensions` includes the cell's dimension id; when no target has `pivotDimensions` at all, every cell falls back to the first target (`getJtdActionabilityResult`, `#getJtdActionabilityResult`).

Modal (`JtdDashboard`): `openModal({ title: target.caption, width, height, measurement: 'px' | '%' })` (`jtd-handlers.tsx#getJtdClickHandler`). A target by `id` loads via `useDashboardModel({ persist: false })` (`jtd-dashboard.tsx#useJtdTargetDashboardProps`) and gets `JTD_READ_ONLY_CONFIG` pinned _over_ its permission-derived config (`#readOnlyTargetConfig`, `#baseConfig`); a target given as `dashboard` props gets the pin only under its own config (`#proCodeReadOnlyDefaults`). `targetDashboardConfig` deep-merges on top, arrays replaced (`#dashboardConfig`). `mergeTargetDashboardFilters` chooses `mergeFilters(targetFilters, runtimeFilters)` vs replace (`#dashboardFilters`).

## How it connects

- `useComposedDashboardInternal` calls `useJtdInternal({ widgetOptions, dashboardFilters, widgetFilters, openMenu })` (`dashboarding/use-composed-dashboard.tsx#useComposedDashboardInternal`) and maps every widget after common filters (`#setFilterWidgetOptions`); per-widget config comes from `widgetsOptions[id].jtdConfig` (`dashboard-model/types.ts#jtdConfig`, see [dashboard-model](./dashboard-model.md)). `dashboardFilters` are the connected [common filters](./common-filters.md).
- Both hooks are gated by `app.settings.jumpToDashboardConfig.enabled` (`use-jtd.ts#connectToWidgetProps`, `use-jtd-widget.ts#useJtdWidget`; setting at `infra/app/settings/settings.ts#jumpToDashboardConfig`).
- Menu coexistence: `useJtdWidget` uses `useCombinedMenu` with `combineWidgetMenus` (`hooks/use-jtd-widget.ts#combineWidgetMenus`) to append JTD sections to the drilldown menu; the composed dashboard does the same for crossfiltering + drilldown + JTD (`dashboarding/use-composed-dashboard.tsx#combineWidgetMenus`).
- Vue and Angular consume `useJtdWidget` through sdk-ui-preact (`packages/sdk-ui-vue/src/composables/use-jtd-widget.ts`, `packages/sdk-ui-angular/src/lib/services/widget.service.ts#createJtdWidget`); dashboards get JTD via `useComposedDashboardInternal` ([composed-dashboard](./composed-dashboard.md)).
- The modal renders the full `Dashboard` ([dashboard-components](./dashboard-components.md)), so cross-filtering and nested JTD work inside it.

## Invariants and traps

1. Point filters outrank dashboard and widget filters, `extraFilters` outrank everything (`jtd-handlers.tsx#mergedFilters`); changing the nesting order changes which same-dimension filter survives `mergeFilters`.
2. `useJtdWidget` passes `dashboardFilters: []` and `originalWidgetFilters: []` (`use-jtd-widget.ts#dashboardFilters`): `filtering.includeDashboardFilters` has no effect outside a dashboard, as its TSDoc says.
3. A JTD config without `version` on the DTO is dropped on load (`translate-dashboard-utils.ts#jumpToDashboardConfigFromJtdDtoSlice`); any new serializer must stamp `version: '1'`.
4. `hooks/index.ts#applyJtdToWidget` says `applyJtdToWidget` / `normalizeToJtdConfig` are "used by framework adapters" — `grep` over `sdk-ui-vue`, `sdk-ui-angular`, `sdk-ui-preact` finds no such use; adapters only import `useJtdWidget`. Treat the comment as stale.
5. Mutation inside `applyRightClickNavigation`: `registerDataPoint*Handler` mutates the spread copy (`jtd-widget-transforms.tsx#applyRightClickNavigation`), and `useJtdWidget` reassigns `enhancedWidgetProps.onBeforeMenuOpen` (`use-jtd-widget.ts#useJtdWidget`) — a deviation from the repo's immutability rule; do not rely on referential equality of the returned props.
6. Pivot handlers forward to the widget's own `onDataPointClick` only when the cell is _not_ actionable (`jtd-widget-transforms.tsx#pivotHandler`); actionable clicks swallow the original handler.
7. `JTD_READ_ONLY_CONFIG` must list every structural flag in the permission mapping (`jtd-dashboard.tsx#JTD_READ_ONLY_CONFIG`); download actions are deliberately left out. Selections in the popup never add filter widgets: `JtdDashboard` renders the target inside `SelectionAddsFilterWidgetsProvider value={false}` (`components/jtd-dashboard.tsx#withErrorBoundary`, `#withErrorBoundary`), which no config can turn back on — a filter widget a selection adds would change a layout the popup discards.

## Related

- [Composed dashboard](./composed-dashboard.md) - wires `useJtdInternal` into the widget pipeline
- [Common filters](./common-filters.md) - source of `dashboardFilters` and of the combined context menu
- [Dashboard model](./dashboard-model.md) - `widgetsOptions[id].jtdConfig` and the DTO translation that gates on `version`
- [Dashboard components](./dashboard-components.md) - the `Dashboard` rendered inside the modal
- [Filters & filterFactory](../sdk-data/filters.md) - `filterFactory.members` / `cascading` used to build carried filters
