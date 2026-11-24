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

| What                | Where                                                                                                                                                                                                                                                                                                        |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Public types        | `JumpToDashboardConfig` — `packages/sdk-ui/src/domains/dashboarding/hooks/jtd/jtd-types.ts:104`; `JumpToDashboardConfigForPivot` — `:207`; `JtdTarget` — `:248`; `TriggerMethod` — `:348` (all public, `public-api/public.ts:79-84`)                                                                         |
| Public hook         | `useJtdWidget(widgetProps, config)` — `hooks/use-jtd-widget.ts:119` (public, `public-api/public.ts:85`; wrapped in `withTracking`)                                                                                                                                                                           |
| Dashboard hook      | `useJtdInternal` — `hooks/use-jtd.ts:130`; shared `applyJtdToWidget` — `:47` (neither is exported from sdk-ui)                                                                                                                                                                                               |
| Normalization       | `normalizeToJtdConfig` — `jtd-config-transformers.ts:187` (not exported); internal shape `JtdConfig` — `jtd-types.ts:360`                                                                                                                                                                                    |
| Filters             | `getFiltersFromDataPoint` — `jtd-filters.ts:461`; `filterByAllowedDimensions` — `:480`; `getFormulaContextFilters` — `:81`; `handleFormulaDuplicateFilters` — `:132`                                                                                                                                         |
| Handlers            | `getJtdClickHandler` — `jtd-handlers.tsx:39`; `getJtdClickHandlerForMultiplePoints` — `:112`; `handleDataPointClick` — `:212`; `handlePivotDataPointClick` — `:286`; `handleTextWidgetClick` — `:333`                                                                                                        |
| Menu                | `getJumpToDashboardMenuItem` — `jtd-menu.ts:14`; `getJumpToDashboardMenuItemForMultiplePoints` — `:76`; `jumpToDashboardMenuId = 'jump-to-dashboard-menu'` — `:4`                                                                                                                                            |
| Widget transforms   | `jtd-widget-transforms.tsx`: `addPointerCursorToChart :72`, `applyClickNavigationForChart :90`, `applyClickNavigationForPivot :140`, `applyClickNavigationForText :190`, `applyRightClickNavigation :227`, `applyRightClickNavigationForPivot :315`, `applyPivotLinkStyling :430`, `addJtdIconToHeader :519` |
| Pivot actionability | `isPivotClickHandlerActionable` — `jtd-formatters.ts:147`; `getPivotTargetActionability` — `:193`                                                                                                                                                                                                            |
| Modal content       | `JtdDashboard` — `components/jtd-dashboard.tsx:118`; `JTD_READ_ONLY_CONFIG` — `:41`                                                                                                                                                                                                                          |
| Widget type gates   | Loading: `JTD_SUPPORTED_WIDGET_KEYS` — `jtd-supported-widget-keys.ts:20`, `widgetTypeSupportsJtd(fusionType)` — `:47`. Run time: `canJumpToDashboard(widgetProps, navigateType)` — `can-jump-to-dashboard.ts:38`; `JTD_TRIGGER_INTERACTIONS` — `:11`                                                         |
| DTO read gate       | `jumpToDashboardConfigFromJtdDtoSlice` — `dashboard-model/translate-dashboard-utils.ts:412`                                                                                                                                                                                                                  |

## Contract

```ts
export type TriggerMethod = 'click' | 'rightclick'; // jtd-types.ts:348
export type JtdTarget =
  | { caption: string; id: string }
  | { caption: string; dashboard: DashboardProps }; // :247
```

`JumpToDashboardConfig` fields (`jtd-types.ts:104-199`): `enabled?`, `targets`, `interaction?: { triggerMethod?, captionPrefix?, showIcon? }`, `targetDashboardConfig?`, `filtering?: { extraFilters?, includeDashboardFilters?, includeWidgetFilters?, mergeWithTargetFilters? }`, `modal?: { width?, height?, measurementUnit? }`. `JumpToDashboardConfigForPivot` replaces `targets` with a `Map<Attribute | { dimension, location: 'row' | 'column' | 'value' } | Measure, JtdTarget[]>` (`:223-227`).

Normalization (`transformJumpToDashboardConfigToJtdConfigCommon`, `jtd-config-transformers.ts:78-101`) applies the documented defaults: `enabled ?? true`, `navigateType ?? 'rightclick'`, `showJtdIcon ?? true`, `mergeTargetDashboardFilters ?? false`, modal `85`/`85` when `measurementUnit === '%'` else `1200`/`800`, `modalWindowMeasurement ?? 'px'`. Internal field names (`JtdConfig`): `includeDashFilterDims` ← `filtering.includeDashboardFilters`, `includeWidgetFilterDims` ← `filtering.includeWidgetFilters`, `jumpTargets` ← `targets`. `normalizeToJtdConfig` (`:187-216`) returns an input that already is a `JtdConfig` unchanged, maps a pivot `Map` to `jumpTargets[].pivotDimensions` (`PivotDimId` such as `rows.0`, built at `:258` and `:273`) via `mapTargetsToArrayTargets` (`:398`), and returns `{ enabled: false, jumpTargets: [] }` with a `console.warn` when a pivot config meets a non-pivot widget or vice versa (`:194-213`).

Legacy `version` gate: the Fusion DTO (`JtdConfigDto`, `jtd-types.ts:303`) carries `version?: string` (`:336`). `jumpToDashboardConfigFromJtdDtoSlice` restores a JTD config only when `drillToDashboardConfig.version` is set (`translate-dashboard-utils.ts:415-418`), and the write path stamps `version: '1'` (`:515`) so a config saved from Compose SDK survives the next load. Nothing in `jtd-config-transformers.ts` reads `version`.

Filter rules. Include lists (`filterByAllowedDimensions`, `jtd-filters.ts:480-521`): `undefined` → all, `[]` → none, otherwise match `filter.attribute.expression`; a cascading filter keeps only matching levels and collapses to a plain filter when one level remains. Point filters (`getFiltersFromDataPoint`, `:461`): `category` and `breakBy` entries, plus scatter `breakByColor`/`breakByPoint`; KPI points are lifted from single entries to arrays first (`convertKpiToDataPoint`, `:436`); pivot points become `category = [...rows, ...columns]` (`convertPivotToDataPoint`, `jtd-handlers.tsx:260`). Date-level values are normalized to the start of their granularity in `yyyy-MM-dd'T'HH:mm:ss` (`normalizeDateForGranularity`, `:213`). Formula-context filters come from `dataOptions.value[*].column.context` of the clicked widget only (`:76-117`), de-duplicated per dimension by `sendFormulaFiltersDuplicate` (`'none'` | 1-based index | other → first, `:127-179`). Merge order in `getJtdClickHandler` (`jtd-handlers.tsx:68-77`), later wins: dashboard filters → widget filters → formula-context filters → point filters → `extraFilters`. Multi-point selection unions members per dimension before merging (`:123-150`).

Widget type gates, two on purpose.

- Loading (external compatibility): `JTD_SUPPORTED_WIDGET_KEYS` (`jtd-supported-widget-keys.ts:20`: `pie`, `indicator`, `text`, `column`, `bar`, `line`, `area`, `pivot`, `scatter`, `polar`) mirrors the Fusion Jump to Dashboard add-on; on load, `widgetTypeSupportsJtd` drops the saved JTD config of any other Fusion type (`translate-dashboard-utils.ts:279`).
- Run time: `canJumpToDashboard(widgetProps, navigateType)` (`can-jump-to-dashboard.ts:38`). Policy: no custom widgets (`widgetType !== 'custom'`), a temporary limit of the feature, so no plugins and no tabber yet. Ability: the widget's `interactions` (`abilitiesOf`) include a trigger of the mode (`JTD_TRIGGER_INTERACTIONS`, `:11`):

| Mode           | Required interaction (any)      | Built-in widgets left out                                                    |
| -------------- | ------------------------------- | ---------------------------------------------------------------------------- |
| `'click'`      | `dataPointClick`, `widgetClick` | `table`, `filter`, `narrative`                                               |
| `'rightclick'` | `dataPointContextMenu`          | `table`, `filter`, `narrative`, `indicator`, `scattermap`, `areamap`, `text` |

- Props without a known widget or chart type get no interactions, and an unknown trigger method fails too; neither throws.
- Config gating stays with the caller: `applyJtdToWidget` (`use-jtd.ts:67-75`) checks `enabled`, non-empty `jumpTargets` and `navigateType` before the gate. `addPointerCursorToChart` (`jtd-widget-transforms.tsx:72`, click mode) and `addJtdIconToHeader` (`:513`, the config's mode) check only the gate, so no widget shows the icon without a working handler.
- A config given in code (`widgetsOptions`, `useJtdWidget`) works on chart types the loader would drop.

Per-family dispatch (`applyJtdToWidget`, `use-jtd.ts:67-115`): `'click'` + chart → `applyClickNavigationForChart` (adds pointer cursor, `onDataPointClick` → `handleDataPointClick`: one target jumps directly, several open the menu); `'click'` + text → `applyClickNavigationForText` (always first target, no point filters); `'click'` + pivot → `applyClickNavigationForPivot` + `applyPivotLinkStyling` (hyperlink formatters on actionable cells); `'rightclick'` + chart → `applyRightClickNavigation` (`onDataPointContextMenu` and `onDataPointsSelected`); `'rightclick'` + pivot → `applyRightClickNavigationForPivot`; `'rightclick'` + text never gets here (text emits no context menu). The pointer cursor is per-type behaviour: set only in `'click'` mode, on chart widgets that pass the gate, by chaining `onBeforeRender` to set `plotOptions.series.cursor` on the Highcharts options (the widget's own `onBeforeRender` runs after it). Charts that do not render through Highcharts options (scatter map, area map, indicator, KPI) get no JTD cursor. The JTD header icon (`WidgetHeaderTargets.JtdIcon`, tooltip `jumpToDashboard.jumpableTooltip`) is added to every widget `canJumpToDashboard` accepts in the config's mode (text in click mode only), when `showJtdIcon` (`:110-112`). Zero targets throws `TranslatableError('jumpToDashboard.noJumpTargets')` (`jtd-handlers.tsx:29`).

Pivot actionability (`jtd-formatters.ts`): a cell is actionable when some target's `pivotDimensions` includes the cell's dimension id; when no target has `pivotDimensions` at all, every cell falls back to the first target (`getJtdActionabilityResult`, `:28-55`).

Modal (`JtdDashboard`): `openModal({ title: target.caption, width, height, measurement: 'px' | '%' })` (`jtd-handlers.tsx:86-90`). A target by `id` loads via `useDashboardModel({ persist: false })` (`jtd-dashboard.tsx:85-91`) and gets `JTD_READ_ONLY_CONFIG` pinned _over_ its permission-derived config (`:156`, `:165`); a target given as `dashboard` props gets the pin only under its own config (`:161-162`). `targetDashboardConfig` deep-merges on top, arrays replaced (`:176-180`). `mergeTargetDashboardFilters` chooses `mergeFilters(targetFilters, runtimeFilters)` vs replace (`:135-145`).

## How it connects

- `useComposedDashboardInternal` calls `useJtdInternal({ widgetOptions, dashboardFilters, widgetFilters, openMenu })` (`use-composed-dashboard.tsx:331-336`) and maps every widget after common filters (`:451-453`); per-widget config comes from `widgetsOptions[id].jtdConfig` (`dashboard-model/types.ts:123`, see [dashboard-model](./dashboard-model.md)). `dashboardFilters` are the connected [common filters](./common-filters.md).
- Both hooks are gated by `app.settings.jumpToDashboardConfig.enabled` (`use-jtd.ts:150`, `use-jtd-widget.ts:143`; setting at `infra/app/settings/settings.ts:246`).
- Menu coexistence: `useJtdWidget` uses `useCombinedMenu` with `combineWidgetMenus` (`use-jtd-widget.ts:28-52`) to append JTD sections to the drilldown menu; the composed dashboard does the same for crossfiltering + drilldown + JTD (`use-composed-dashboard.tsx:84-124`).
- Vue and Angular consume `useJtdWidget` through sdk-ui-preact (`packages/sdk-ui-vue/src/composables/use-jtd-widget.ts`, `packages/sdk-ui-angular/src/lib/services/widget.service.ts:8`); dashboards get JTD via `useComposedDashboardInternal` ([composed-dashboard](./composed-dashboard.md)).
- The modal renders the full `Dashboard` ([dashboard-components](./dashboard-components.md)), so cross-filtering and nested JTD work inside it.

## Invariants and traps

1. Point filters outrank dashboard and widget filters, `extraFilters` outrank everything (`jtd-handlers.tsx:68-77`); changing the nesting order changes which same-dimension filter survives `mergeFilters`.
2. `useJtdWidget` passes `dashboardFilters: []` and `originalWidgetFilters: []` (`use-jtd-widget.ts:153-154`): `filtering.includeDashboardFilters` has no effect outside a dashboard, as its TSDoc says.
3. A JTD config without `version` on the DTO is dropped on load (`translate-dashboard-utils.ts:415`); any new serializer must stamp `version: '1'`.
4. `hooks/index.ts:13-23` says `applyJtdToWidget` / `normalizeToJtdConfig` are "used by framework adapters" — `grep` over `sdk-ui-vue`, `sdk-ui-angular`, `sdk-ui-preact` finds no such use; adapters only import `useJtdWidget`. Treat the comment as stale.
5. Mutation inside `applyRightClickNavigation`: `registerDataPoint*Handler` mutates the spread copy (`jtd-widget-transforms.tsx:294-296`), and `useJtdWidget` reassigns `enhancedWidgetProps.onBeforeMenuOpen` (`use-jtd-widget.ts:161-170`) — a deviation from the repo's immutability rule; do not rely on referential equality of the returned props.
6. Pivot handlers forward to the widget's own `onDataPointClick` only when the cell is _not_ actionable (`jtd-widget-transforms.tsx:152-154`); actionable clicks swallow the original handler.
7. `JTD_READ_ONLY_CONFIG` must list every structural flag in the permission mapping (`jtd-dashboard.tsx:36-39`); download actions are deliberately left out.

## Related

- [Composed dashboard](./composed-dashboard.md) - wires `useJtdInternal` into the widget pipeline
- [Common filters](./common-filters.md) - source of `dashboardFilters` and of the combined context menu
- [Dashboard model](./dashboard-model.md) - `widgetsOptions[id].jtdConfig` and the DTO translation that gates on `version`
- [Dashboard components](./dashboard-components.md) - the `Dashboard` rendered inside the modal
- [Filters & filterFactory](../sdk-data/filters.md) - `filterFactory.members` / `cascading` used to build carried filters
