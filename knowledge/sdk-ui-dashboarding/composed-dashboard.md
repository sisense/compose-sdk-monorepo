---
type: Module
title: useComposedDashboard
description: The hook that turns raw DashboardProps into coordinated widget props — common filters, drilldown/JTD menus, widget actions, tabber layout, persistence and module customizations — reading the dashboard store and writing every change through its dispatcher.
resource: packages/sdk-ui/src/domains/dashboarding/use-composed-dashboard.tsx
tags: [sdk-ui, dashboarding, hook]
---

## Purpose

`useComposedDashboard` is the composition layer under `Dashboard`: it reads the raw dashboard document from the per-dashboard store ([Dashboard store and DashboardController](./dashboard-controller.md)), runs every widget through a fixed pipeline of prop transformers, and returns the composed `dashboard` plus `setFilters` / `setWidgetsLayout` and the dashboard's `controller`. Every write (change detection, duplicate, FilterWidget links, scroll/plugin state, filters) is a dispatched action. Headless consumers call it directly to render widgets with their own markup while keeping cross-filtering, drilldown and JTD.

## Entry point

| What             | Where                                                                                                                                                                                                                                                                                 |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hook (public)    | `useComposedDashboard` — `packages/sdk-ui/src/domains/dashboarding/use-composed-dashboard.tsx#useComposedDashboard` (wraps internal with `withTracking('useComposedDashboard')`, `#withTracking`)                                                                                     |
| Hook (@internal) | `useComposedDashboardInternal` — `dashboarding/use-composed-dashboard.tsx#useComposedDashboardInternal`; re-exported from `packages/sdk-ui/src/modules/internal/public-api/internal.ts#useComposedDashboardInternal`; used by `Dashboard` (`dashboarding/dashboard.tsx#Dashboard`)    |
| Type (public)    | `ComposableDashboardProps` — `dashboarding/use-composed-dashboard.tsx#ComposableDashboardProps`                                                                                                                                                                                       |
| Type (public)    | `UseComposedDashboardOptions` — `dashboarding/use-composed-dashboard.tsx#UseComposedDashboardOptions`                                                                                                                                                                                 |
| Type (public)    | `ComposedDashboardResult<D>` — `dashboarding/use-composed-dashboard.tsx#ComposedDashboardResult`                                                                                                                                                                                      |
| Menu merge       | `combineWidgetMenus` (module-private) — `dashboarding/use-composed-dashboard.tsx#combineWidgetMenus`, fed to `useCombinedMenu` (`infra/contexts/menu-provider/hooks/use-combined-menu.ts#useCombinedMenu`)                                                                            |
| State            | `useDashboardRuntime` (`dashboarding/state/use-dashboard-runtime.ts#useDashboardRuntime`) and `useDashboardStoreSelector` (`dashboarding/state/use-dashboard-store-selector.ts#useDashboardStoreSelector`) — see [Dashboard store and DashboardController](./dashboard-controller.md) |

## Contract

```ts
type ComposableDashboardProps = Pick<
  DashboardProps,
  'filters' | 'widgets' | 'widgetsOptions' | 'layoutOptions' | 'config'
>;

type UseComposedDashboardOptions = {
  onFiltersChange?: (filters: Filter[] | FilterRelations) => void; // @internal
  onWidgetChangeEvent?: (widgetId: string, event: WidgetChangeEvent) => void; // @internal
  persistence?: DashboardPersistenceManager; // @sisenseInternal
  isEditing?: boolean; // @internal @deprecated runtime edit flag
  onChange?: (event: DashboardChangeEvent) => void; // @internal
  onControllerReady?: (controller: DashboardController | null) => void; // @sisenseInternal
  userAuth?: DashboardUserAuth; // @internal
  controller?: DashboardController; // @internal — reuse the owner's runtime
  layoutOverride?: WidgetsPanelLayout; // @internal — Dashboard's batch buffer (Phase 1)
  onPendingFiltersChange?: (hasPendingChanges: boolean) => void; // @internal
  deferFilterChanges?: boolean; // @internal — only `Dashboard` asks for it
  onUpdateOnEveryChangeChange?: (updateOnEveryChange: boolean) => void; // @internal
};

type ComposedDashboardResult<D extends ComposableDashboardProps | DashboardProps> = {
  dashboard: D;
  setFilters: (filters: Filter[] | FilterRelations) => void;
  setWidgetsLayout: (newLayout: WidgetsPanelLayout) => void;
  filterWidgetLinkedIds: readonly string[]; // @internal
  controller: DashboardController; // @sisenseInternal
  convertFilterToWidget: UseConvertFilterToWidgetResult; // @internal
  deferredFilters: UseDeferredFiltersResult; // @internal
};

// `hooks/use-deferred-filters.ts#UseDeferredFiltersResult`
type UseDeferredFiltersResult = {
  updateOnEveryChange: boolean;
  setUpdateOnEveryChange: (updateOnEveryChange: boolean) => void; // turning it on applies pending changes
  viewFilters: Filters; // the unapplied changes on top of the applied filters
  hasPendingChanges: boolean;
  setFilters: (filters: Filters) => void; // applies, or holds back while the setting is off
  setFiltersFromSelection: (filters: Filters) => void; // a selection in a widget, Fusion's rule
  apply: () => void; // applies the held-back changes
};
```

The two events `Dashboard` reports through `onChange` for it (`dashboarding/types.ts#DashboardFiltersPanelUpdateOnEveryChangeChangedEvent`, `#DashboardFiltersPanelPendingChangesChangedEvent`; both `@beta`, payload `boolean`):

```text
filtersPanel/updateOnEveryChange/changed   the value the user switched "Update on Every Change" to
filtersPanel/pendingChanges/changed        whether filter changes wait for the user to apply them
```

`useComposedDashboard(initialDashboard, options?)` and `useComposedDashboardInternal` share the signature; the only difference is tracking. `Dashboard` uses the internal one so a dashboard render is tracked once, as `Dashboard`, not twice.

### State

No local state cells: the hook creates (or, with `options.controller`, reuses) the dashboard runtime and reads `document` from the store (`use-composed-dashboard.tsx#options`). Props are synced into the store by the runtime ("props win", deep-equal props are ignored). What the pipeline reads:

| Value            | Source                                                                                                            | Source anchor       |
| ---------------- | ----------------------------------------------------------------------------------------------------------------- | ------------------- |
| `widgets`        | `document.widgets` (authored, undecorated)                                                                        | `#widgets`          |
| `widgetsLayout`  | `layoutOverride ?? document.layout` (pre-tabber)                                                                  | `#widgetsLayout`    |
| `widgetsOptions` | `document.widgetsOptions`                                                                                         | `#widgetsOptions`   |
| `config`         | `{ ...props.config, tabbers: document.tabbers }` when the props or the document have tabbers; else `props.config` | `#config`           |
| filters          | `document.filters`, through the controlled `useCommonFilters`                                                     | `#useCommonFilters` |

The hook's own writes go through `dispatch(action)`, an internal dispatch (trusted, not validated; `#dispatch`). `setFilters` / `setWidgetsLayout` in the result call `controller.setFilters` / `controller.setWidgetsLayout` (validated, `#setFilters`); `setWidgetsLayout` sets the pre-tabber layout, so tab switching keeps working and `widgetsPanel/layout/updated` is announced.

### Widget pipeline (order is load-bearing)

| #   | Step                                                                                                                                                                                                                                                                                                                                                                  | Hook / transformer                                                   | Source anchor                                           |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- | ------------------------------------------------------- |
| 1   | Change detection: widget `onChange` events → `widgetChangeEventToDelta` → `widget/update`; forwards event to `onWidgetChangeEvent`                                                                                                                                                                                                                                    | `useWithChangeDetection`                                             | `use-composed-dashboard.tsx#widgetsWithChangeDetection` |
| 2   | "Duplicate widget" menu item (gated, see trap 2; `duplicable` ability); adds through `widgets/add` (an internal dispatch)                                                                                                                                                                                                                                             | `useDuplicateWidgetMenuItem`                                         | `#widgetsWithDuplicate`                                 |
| 3   | Title editing (gated; `editableTitle` ability); the title persists through change detection and the store                                                                                                                                                                                                                                                             | `useWidgetRenaming`                                                  | `#shouldEnableWidgetRenaming`                           |
| 4   | "Download CSV" menu item                                                                                                                                                                                                                                                                                                                                              | `useWidgetCsvDownload`                                               | `#widgetsWithDownloadCsv`                               |
| 5   | "Download Excel" menu item                                                                                                                                                                                                                                                                                                                                            | `useWidgetExcelDownload`                                             | `#widgetsWithDownloadExcel`                             |
| 6   | Filter widget header hidden outside edit mode when `showTitleInViewMode` is `false` (`withFilterWidgetTitleBar`; unset — a widget saved before the setting — or `true` leaves the widget as it is); then common filters: pass 1 `connectToWidgetProps` (filters, highlights, FilterWidget links per dimension → `widgetOptions/set`), pass 2 `withExcludedDateLevels` | `useCommonFilters` (`#useCommonFilters`)                             | `#widgetsWithTitleBar`                                  |
| 7   | Jump-to-dashboard handlers / header icon                                                                                                                                                                                                                                                                                                                              | `useJtdInternal` (`#useJtdInternal`) → `connectToWidgetPropsJtd`     | `#widgetsWithFilterAndJtd`                              |
| 8   | Scroll / column widths / plugin state, wired by each widget's persistence strategy (`persistenceStrategyOf(widget)?.wire`) → `widget/viewState/merge`, persisted debounced by the store                                                                                                                                                                               | `useWidgetUpdatesWiring`                                             | `#emitWidgetUpdate`                                     |
| 9   | Tabber: hide widgets of inactive tabs, contribute a layout manager                                                                                                                                                                                                                                                                                                    | `useTabber`                                                          | `#finalWidgets`                                         |
| 10  | Rendered layout = pre-tabber layout run through the tabber's layout manager                                                                                                                                                                                                                                                                                           | `tabberLayoutManager.manageLayout`                                   | `#manageTabberLayout`                                   |
| 11  | Narrative widgets get their sibling widgets (layout-restricted)                                                                                                                                                                                                                                                                                                       | `withNarrativeSiblings(finalWidgetsLayout)`                          | `#widgetsWithNarrativeSiblings`                         |
| 12  | Module customizations over the whole `DashboardProps`, in registration order, with the `controller`                                                                                                                                                                                                                                                                   | `useModuleApiRegistry(DashboardModule, 'customizations')` → `reduce` | `#reduce`                                               |

Widget context menus from steps 6 and 7 plus drilldown are merged by `combineWidgetMenus` (`#combineWidgetMenus`): one points-selection section (cross-filtering wins over drilldown, `#pointsSelectionSection`), then cross-filtering items, drilldown items, JTD items.

### Held-back filter changes

Only a caller that shows the way to apply — `Dashboard`, through the @internal option `deferFilterChanges` — gets the deferral; for the public hook, the Angular and Vue facades and `WidgetById` a change applies at once whatever `updateOnEveryChange` says, since they have no apply control. `useDeferredFilters` (`hooks/use-deferred-filters.ts`) sits between the filters panel / FilterWidgets and the store. While `config.filtersPanel.updateOnEveryChange` is `true` (default) it applies every change at once — nothing changes. While it is `false`, a change goes to a draft kept per the applied filters it was made on (dropped when the applied filters change by another route), widgets with data keep the applied filters, and the panel and FilterWidgets read and write the draft (`useCommonFilters`' second side, `filterWidgets`; each dimension of a multi-dimension FilterWidget is connected through it). The hook's result is returned as the @internal `deferredFilters` (`viewFilters`, `hasPendingChanges`, `setFilters`, `apply`, `updateOnEveryChange`, `setUpdateOnEveryChange`); `Dashboard` hands it to `DashboardContainer` (update ball and, while pending, a cover on every widget but a FilterWidget — see [Dashboard and DashboardById](./dashboard-components.md); Update on Every Change block in the panel) and reports `filtersPanel/pendingChanges/changed` and `filtersPanel/updateOnEveryChange/changed` through `onChange`. A change that gives back the applied filters holds nothing, a tile that is only expanded or collapsed (`config.collapsed`) applies at once, as it changes no query, a draft does not outlive the setting being turned on, and a selection that reaches the hook while changes are held back is ignored (the covers block the data widgets, and the selection was built on the applied filters). Turning the switch on applies the draft. A user's switch stands until the host's `updateOnEveryChange` changes. A selection in a widget with data (click, selection, context menu, clear selection — any widget type) follows Fusion's rule through `setFiltersFromSelection`: while the dashboard does not update on every change, a selection that adds or removes a filter is held back like a panel change (`changesFilterSet`, by guid), and one that only changes what a filter selects applies at once. FilterWidget selections are always held back. `convertFilterToWidget` is off while changes are pending, since it writes the applied filters.

### Side APIs

- `convertFilterToWidget` (`use-composed-dashboard.tsx#convertFilterToWidget`, `#convertFilterToWidget`): `useConvertFilterToWidget` over the common filters, `filterWidgetLinkedIds` and the pre-tabber layout; its writes are the hook's own internal dispatches — `filters/set`, then `widgets/add` with the data source resolved by `withResolvedWidgetDataSource({ fallbackDataSources: [dashboard, app], registry })` (`dashboarding/utils.ts#withResolvedWidgetDataSource`). It is enabled only when the host turned on `config.filtersPanel.actions.convertToWidget.enabled` and the dashboard is being edited (`editMode.enabled`, runtime `isEditing`, no `applyChangesAsBatch`), the gate duplicate widget uses. Returns the tile entries and the dialog props that `Dashboard` renders — see [Convert a filter into a widget](./convert-filter-to-widget.md).
- Selections add filter widgets only while the Sisense instance allows it: `app.settings.filterWidgetCreateOnSelectionEnabled` (`infra/app/settings/settings.ts#filterWidgetCreateOnSelectionEnabled`), mapped at `#filterWidgetCreateOnSelectionEnabled` from `api/globals` `props.filterWidget` — both `enabled` (filter widgets) and `createOnSelection.enabled` must be `true`, anything else denies, and a hook with no application adds none. The dashboard config has no option for it. A component above can turn adding off, never on, through `SelectionAddsFilterWidgetsProvider` (`dashboarding/selection-adds-filter-widgets.ts#SelectionAddsFilterWidgetsProvider`, default `true`, read by `useSelectionAddsFilterWidgets` at `dashboarding/use-composed-dashboard.tsx#selectionAddsFilterWidgets`); the jump-to-dashboard popup does ([Jump to dashboard](./jump-to-dashboard.md)). `setFiltersFromSelectionTracked` (`#setFiltersFromSelectionTracked`) wraps `deferredFilters.setFiltersFromSelection` and, unless changes wait (`hasPendingChanges`, where the selection is ignored), records in `writtenBySelectionRef` every guid whose `jaql()` the selection added or changed against the view filters, with the `jaql()` it wrote. On apply only the guids whose applied filter still has that `jaql()` count, so a held selection the dashboard dropped adds nothing. When filters are applied — at once, or at Apply when held back — `setDocumentFilters` dispatches them and then calls `onSelectionAppliedRef` (`#onSelectionAppliedRef`), which takes the recorded guids and, while `addsFilterWidgets` holds (`dashboarding/use-composed-dashboard.tsx#addsFilterWidgets`: the instance switch, the provider, and not editing with `applyChangesAsBatch.enabled`, where an add would save the unapplied layout and clear its history), chains `addFilterWidgets` onto `selectionQueueRef`, one selection at a time so two quick ones cannot create two widgets (`#selectionQueueRef`). It plans from `store.getState()` with `planSelectionFilterWidgets` ([Common filters](./common-filters.md)) and awaits each change: an update is an internal `widget/update` (`WIDGET_UPDATE`, `#WIDGET_UPDATE`); a create resolves the data source like convert-filter-to-widget and goes through `addDuplicatedWidget` with `withWidgetPrependedToPanelLayout(id, FILTER_WIDGET_CELL_SIZE)` over the current store layout — a full-width row first in the first column. Any user role gets it, in view mode as in edit mode; failures are logged by `logDispatchError`.
- Adding a widget from outside is `controller.addWidget`, which resolves the data source the same way (registry from `getWidgetRegistry`) — see [Dashboard store and DashboardController](./dashboard-controller.md).

## How it connects

- Caller: `Dashboard` (`dashboarding/dashboard.tsx#Dashboard`) creates the runtime itself and passes `controller` and `layoutOverride`; it consumes `dashboard.{filters,widgets,layoutOptions,config,title,defaultDataSource,styleOptions}` and `convertFilterToWidget` — see [Dashboard and DashboardById](./dashboard-components.md).
- State, dispatch, events and persistence: [Dashboard store and DashboardController](./dashboard-controller.md). FilterWidget deletion (its linked filter goes with it) is a reducer transformer, not an effect here.
- Filters: `useCommonFilters` is controlled by `document.filters` and writes `filters/set` — see [Common filters](./common-filters.md).
- JTD: `useJtdInternal` (`hooks/use-jtd.ts#useJtdInternal`) — see [Jump to dashboard](./jump-to-dashboard.md).
- Steps 2–5, 8, 9: [Widget actions](./widget-actions.md). Persistence contract: [Persistence manager](./persistence-manager.md).
- Step 12 reads the `dashboard` module registry — see [Dashboard module](./dashboard-module.md).

## Invariants and traps

1. Feature gating reads `initialDashboard.config` (raw props), not the document and not the defaults-merged config (`use-composed-dashboard.tsx#widgetsPanel`, `#shouldEnableWidgetRenaming`, `#shouldEnableWidgetDownloadCsv`, `#shouldEnableWidgetDownloadExcel`, `#addsFilterWidgets`, `#convertFilterToWidget`); a module customization that flips `config.widgetsPanel.actions` changes the rendered container config only (`dashboarding/dashboard.tsx#composedConfigWithDefaults`), never the pipeline.
2. Duplicate, rename and convert-filter-to-widget are disabled whenever `applyChangesAsBatch.enabled` is true (`use-composed-dashboard.tsx#shouldEnableWidgetDuplication`, `#shouldEnableWidgetRenaming`, `#convertFilterToWidget`) because the undo history cannot replay them; `isEditing` from options wins over `config.widgetsPanel.editMode.isEditing` (`#isEditing`).
3. Customizations run on every render, un-memoized, inside `try/catch` (`#customizedDashboard`): a throwing customization is logged and skipped. Each render starts again from the composed dashboard, so an append-only customization adds its item once per render and does not accumulate across renders; it duplicates only when its input already holds the item (see [Dashboard module](./dashboard-module.md), trap 4). The `controller` they receive is stable for the dashboard's lifetime.
4. Props sync compares each slice with the previous prop by deep equality: an update that passes a structurally identical widgets array is ignored, and a changed prop replaces local changes to that slice ("props win").
5. The pipeline must keep reading the **pre-tabber** layout; tab switching only reshapes the rendered layout, and the document layout is what deletion detection and persistence see.
6. With `options.controller`, the hook's own `onChange`, `onFiltersChange`, `onControllerReady`, `userAuth` and props sync are ignored — they belong to the runtime's owner (`Dashboard`).
7. `isJumpToDashboardMenu` compares against the literal `'jump-to-dashboard-menu'` (`#isJumpToDashboardMenu`) while its siblings use `MenuIds` constants (`#isCommonFiltersMenu`, `#isDrilldownMenu`) — the JTD menu id is defined in [jump-to-dashboard](./jump-to-dashboard.md) and the two must stay in sync.
8. Filter widgets added for a selection skip the edit-mode gate on purpose — unlike duplicate and convert-filter-to-widget they are offered to every user, in view mode — but never run while edit mode applies changes as a batch. The guids a selection wrote are cleared at every apply, also while the feature is off, so turning it on later does not replay old selections.
9. The result is `customizedDashboard as D` (`#customizedDashboard`) and widget filters are read via `widget as { filters?: Filter[] }` (`#widgetFiltersMap`) — the generic is a convenience for callers, not a guarantee that `ComposableDashboardProps` input yields no extra fields.

## Related

- [Dashboard store and DashboardController](./dashboard-controller.md) - the store this hook reads and writes
- [Dashboard and DashboardById](./dashboard-components.md) - the component that drives this hook
- [Common filters](./common-filters.md) - `useCommonFilters` and `connectToWidgetProps`
- [Widget actions](./widget-actions.md) - tabber, duplicate, rename, downloads, widget-updates wiring
- [Jump to dashboard](./jump-to-dashboard.md) - `useJtdInternal`
- [Dashboard module](./dashboard-module.md) - `DashboardCustomization` and the controller argument
- [Filter relations](../sdk-data/filter-relations.md) - why `commonFilters` may be a relations tree, not an array (`getFiltersArray` `use-composed-dashboard.tsx#getFiltersArray`)
