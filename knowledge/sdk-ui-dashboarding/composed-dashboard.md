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

| What             | Where                                                                                                                                                                                            |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Hook (public)    | `useComposedDashboard` — `packages/sdk-ui/src/domains/dashboarding/use-composed-dashboard.tsx:634` (wraps internal with `withTracking('useComposedDashboard')`, `:638`)                          |
| Hook (@internal) | `useComposedDashboardInternal` — `use-composed-dashboard.tsx:247`; re-exported from `packages/sdk-ui/src/modules/internal/public-api/internal.ts:107`; used by `Dashboard` (`dashboard.tsx:267`) |
| Type (public)    | `ComposableDashboardProps` — `use-composed-dashboard.tsx:71`                                                                                                                                     |
| Type (public)    | `UseComposedDashboardOptions` — `use-composed-dashboard.tsx:131`                                                                                                                                 |
| Type (public)    | `ComposedDashboardResult<D>` — `use-composed-dashboard.tsx:199`                                                                                                                                  |
| Menu merge       | `combineWidgetMenus` (module-private) — `use-composed-dashboard.tsx:84`, fed to `useCombinedMenu` (`:298`)                                                                                       |
| State            | `useDashboardRuntime` (`:255`) and `useDashboardStoreSelector` (`:263`) — see [Dashboard store and DashboardController](./dashboard-controller.md)                                               |

## Contract

```ts
type ComposableDashboardProps = Pick<
  DashboardProps,
  'filters' | 'widgets' | 'widgetsOptions' | 'layoutOptions' | 'config'
>; // :66

type UseComposedDashboardOptions = {
  onFiltersChange?: (filters: Filter[] | FilterRelations) => void; // @internal         :127
  onWidgetChangeEvent?: (widgetId: string, event: WidgetChangeEvent) => void; // @internal :135
  persistence?: DashboardPersistenceManager; // @sisenseInternal                         :141
  isEditing?: boolean; // @internal @deprecated runtime edit flag                        :149
  onChange?: (event: DashboardChangeEvent) => void; // @internal                         :156
  onControllerReady?: (controller: DashboardController | null) => void; // @sisenseInternal :163
  userAuth?: DashboardUserAuth; // @internal                                             :169
  controller?: DashboardController; // @internal — reuse the owner's runtime             :176
  layoutOverride?: WidgetsPanelLayout; // @internal — Dashboard's batch buffer (Phase 1)  :183
};

type ComposedDashboardResult<D extends ComposableDashboardProps | DashboardProps> = {
  dashboard: D; // :193
  setFilters: (filters: Filter[] | FilterRelations) => void; // :196
  setWidgetsLayout: (newLayout: WidgetsPanelLayout) => void; // :199
  filterWidgetLinkedIds: readonly string[]; // @internal :207
  controller: DashboardController; // @sisenseInternal :214
  convertFilterToWidget: UseConvertFilterToWidgetResult; // @internal :222
};
```

`useComposedDashboard(initialDashboard, options?)` and `useComposedDashboardInternal` share the signature; the only difference is tracking. `Dashboard` uses the internal one so a dashboard render is tracked once, as `Dashboard`, not twice.

### State

No local state cells: the hook creates (or, with `options.controller`, reuses) the dashboard runtime and reads `document` from the store (`:255-263`). Props are synced into the store by the runtime ("props win", deep-equal props are ignored). What the pipeline reads:

| Value            | Source                                                                                                            | Line       |
| ---------------- | ----------------------------------------------------------------------------------------------------------------- | ---------- |
| `widgets`        | `document.widgets` (authored, undecorated)                                                                        | `:278`     |
| `widgetsLayout`  | `layoutOverride ?? document.layout` (pre-tabber)                                                                  | `:284`     |
| `widgetsOptions` | `document.widgetsOptions`                                                                                         | `:285`     |
| `config`         | `{ ...props.config, tabbers: document.tabbers }` when the props or the document have tabbers; else `props.config` | `:284-290` |
| filters          | `document.filters`, through the controlled `useCommonFilters`                                                     | `:317`     |

The hook's own writes go through `dispatch(action)`, an internal dispatch (trusted, not validated; `:267-274`). `setFilters` / `setWidgetsLayout` in the result call `controller.setFilters` / `controller.setWidgetsLayout` (validated, `:497-508`); `setWidgetsLayout` sets the pre-tabber layout, so tab switching keeps working and `widgetsPanel/layout/updated` is announced.

### Widget pipeline (order is load-bearing)

| #   | Step                                                                                                                                                                                                                                                                                                                                                                  | Hook / transformer                                                   | Line       |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- | ---------- |
| 1   | Change detection: widget `onChange` events → `widgetChangeEventToDelta` → `widget/update`; forwards event to `onWidgetChangeEvent`                                                                                                                                                                                                                                    | `useWithChangeDetection`                                             | `:338-363` |
| 2   | "Duplicate widget" menu item (gated, see trap 2; `duplicable` ability); adds through `widgets/add` (an internal dispatch)                                                                                                                                                                                                                                             | `useDuplicateWidgetMenuItem`                                         | `:365-405` |
| 3   | Title editing (gated; `editableTitle` ability); the title persists through change detection and the store                                                                                                                                                                                                                                                             | `useWidgetRenaming`                                                  | `:406-409` |
| 4   | "Download CSV" menu item                                                                                                                                                                                                                                                                                                                                              | `useWidgetCsvDownload`                                               | `:413`     |
| 5   | "Download Excel" menu item                                                                                                                                                                                                                                                                                                                                            | `useWidgetExcelDownload`                                             | `:420`     |
| 6   | Filter widget header hidden outside edit mode when `showTitleInViewMode` is `false` (`withFilterWidgetTitleBar`; unset — a widget saved before the setting — or `true` leaves the widget as it is); then common filters: pass 1 `connectToWidgetProps` (filters, highlights, FilterWidget links per dimension → `widgetOptions/set`), pass 2 `withExcludedDateLevels` | `useCommonFilters` (`:317`)                                          | `:425-449` |
| 7   | Jump-to-dashboard handlers / header icon                                                                                                                                                                                                                                                                                                                              | `useJtdInternal` (`:331`) → `connectToWidgetPropsJtd`                | `:451-453` |
| 8   | Scroll / column widths / plugin state, wired by each widget's persistence strategy (`persistenceStrategyOf(widget)?.wire`) → `widget/viewState/merge`, persisted debounced by the store                                                                                                                                                                               | `useWidgetUpdatesWiring`                                             | `:455-463` |
| 9   | Tabber: hide widgets of inactive tabs, contribute a layout manager                                                                                                                                                                                                                                                                                                    | `useTabber`                                                          | `:465-468` |
| 10  | Rendered layout = pre-tabber layout run through the tabber's layout manager                                                                                                                                                                                                                                                                                           | `tabberLayoutManager.manageLayout`                                   | `:470-475` |
| 11  | Narrative widgets get their sibling widgets (layout-restricted)                                                                                                                                                                                                                                                                                                       | `withNarrativeSiblings(finalWidgetsLayout)`                          | `:477-482` |
| 12  | Module customizations over the whole `DashboardProps`, in registration order, with the `controller`                                                                                                                                                                                                                                                                   | `useModuleApiRegistry(DashboardModule, 'customizations')` → `reduce` | `:575-590` |

Widget context menus from steps 6 and 7 plus drilldown are merged by `combineWidgetMenus` (`:84-124`): one points-selection section (cross-filtering wins over drilldown, `:91`), then cross-filtering items, drilldown items, JTD items.

### Side APIs

- `convertFilterToWidget` (`:513-550`): `useConvertFilterToWidget` over the common filters, `filterWidgetLinkedIds` and the pre-tabber layout; its writes are the hook's own internal dispatches — `filters/set`, then `widgets/add` with the data source resolved by `withResolvedWidgetDataSource({ fallbackDataSources: [dashboard, app], registry })` (`utils.ts:156`). It is enabled only when the host turned on `config.filtersPanel.actions.convertToWidget.enabled` and the dashboard is being edited (`editMode.enabled`, runtime `isEditing`, no `applyChangesAsBatch`), the gate duplicate widget uses. Returns the tile entries and the dialog props that `Dashboard` renders — see [Convert a filter into a widget](./convert-filter-to-widget.md).
- Adding a widget from outside is `controller.addWidget`, which resolves the data source the same way (registry from `getWidgetRegistry`) — see [Dashboard store and DashboardController](./dashboard-controller.md).

## How it connects

- Caller: `Dashboard` (`dashboard.tsx:267`) creates the runtime itself and passes `controller` and `layoutOverride`; it consumes `dashboard.{filters,widgets,layoutOptions,config,title,defaultDataSource,styleOptions}` and `convertFilterToWidget` — see [Dashboard and DashboardById](./dashboard-components.md).
- State, dispatch, events and persistence: [Dashboard store and DashboardController](./dashboard-controller.md). FilterWidget deletion (its linked filter goes with it) is a reducer transformer, not an effect here.
- Filters: `useCommonFilters` is controlled by `document.filters` and writes `filters/set` — see [Common filters](./common-filters.md).
- JTD: `useJtdInternal` (`hooks/use-jtd.ts:130`) — see [Jump to dashboard](./jump-to-dashboard.md).
- Steps 2–5, 8, 9: [Widget actions](./widget-actions.md). Persistence contract: [Persistence manager](./persistence-manager.md).
- Step 12 reads the `dashboard` module registry — see [Dashboard module](./dashboard-module.md).

## Invariants and traps

1. Feature gating reads `initialDashboard.config` (raw props), not the document and not the defaults-merged config (`:367-373`, `:395-400`, `:412`, `:419`, `:538-543`); a module customization that flips `config.widgetsPanel.actions` changes the rendered container config only (`dashboard.tsx:296`), never the pipeline.
2. Duplicate, rename and convert-filter-to-widget are disabled whenever `applyChangesAsBatch.enabled` is true (`:371`, `:403`, `:542`) because the undo history cannot replay them; `isEditing` from options wins over `config.widgetsPanel.editMode.isEditing` (`:367`).
3. Customizations run on every render, un-memoized, inside `try/catch` (`:562-569`): a throwing customization is logged and skipped; a non-idempotent one accumulates (e.g. appends a header item each render). The `controller` they receive is stable for the dashboard's lifetime.
4. Props sync compares each slice with the previous prop by deep equality: an update that passes a structurally identical widgets array is ignored, and a changed prop replaces local changes to that slice ("props win").
5. The pipeline must keep reading the **pre-tabber** layout; tab switching only reshapes the rendered layout, and the document layout is what deletion detection and persistence see.
6. With `options.controller`, the hook's own `onChange`, `onFiltersChange`, `onControllerReady`, `userAuth` and props sync are ignored — they belong to the runtime's owner (`Dashboard`).
7. `isJumpToDashboardMenu` compares against the literal `'jump-to-dashboard-menu'` (`:119`) while its siblings use `MenuIds` constants (`:69`, `:73`) — the JTD menu id is defined in [jump-to-dashboard](./jump-to-dashboard.md) and the two must stay in sync.
8. The result is `customizedDashboard as D` (`:573`) and widget filters are read via `widget as { filters?: Filter[] }` (`:318`) — the generic is a convenience for callers, not a guarantee that `ComposableDashboardProps` input yields no extra fields.

## Related

- [Dashboard store and DashboardController](./dashboard-controller.md) - the store this hook reads and writes
- [Dashboard and DashboardById](./dashboard-components.md) - the component that drives this hook
- [Common filters](./common-filters.md) - `useCommonFilters` and `connectToWidgetProps`
- [Widget actions](./widget-actions.md) - tabber, duplicate, rename, downloads, widget-updates wiring
- [Jump to dashboard](./jump-to-dashboard.md) - `useJtdInternal`
- [Dashboard module](./dashboard-module.md) - `DashboardCustomization` and the controller argument
- [Filter relations](../sdk-data/filter-relations.md) - why `commonFilters` may be a relations tree, not an array (`getFiltersArray` `:438`)
