---
type: Component
title: Dashboard and DashboardById
description: The two dashboard React components, the container/content/header tree they render, the DashboardConfig family that drives them, and the onChange event union they emit.
resource: packages/sdk-ui/src/domains/dashboarding
tags: [sdk-ui, dashboarding, component]
---

## Purpose

`Dashboard` renders a fully composed dashboard from `DashboardProps` (widgets, filters, layout, config), owns the dashboard runtime (store + `DashboardController`, announced through `onControllerReady`) and the view/edit-mode and filters-panel UI state; `DashboardById` fetches a Fusion dashboard by OID, translates it to `DashboardProps`, and wires `onChange` and a persistence manager back into the dashboard model. Everything about widget-prop composition is delegated to [useComposedDashboard](./composed-dashboard.md); state, dispatch and events to [Dashboard store and DashboardController](./dashboard-controller.md).

## Entry point

| What      | Where                                                                                                                                                                                                                                                                                                                       |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Component | `Dashboard` (public) — `packages/sdk-ui/src/domains/dashboarding/dashboard.tsx#Dashboard`                                                                                                                                                                                                                                   |
| Component | `DashboardById` (public) — `packages/sdk-ui/src/domains/dashboarding/dashboard-by-id.tsx#DashboardById`                                                                                                                                                                                                                     |
| Component | `DashboardContainer` (not exported) — `packages/sdk-ui/src/domains/dashboarding/components/dashboard-container.tsx#DashboardContainer`                                                                                                                                                                                      |
| Component | `ContentPanel` (not exported) — `packages/sdk-ui/src/domains/dashboarding/components/content-panel.tsx#ContentPanel`                                                                                                                                                                                                        |
| Component | `HorizontalCollapse` (not exported) — `packages/sdk-ui/src/domains/dashboarding/components/horizontal-collapse.tsx#HorizontalCollapse`                                                                                                                                                                                      |
| Component | `EditToggle` / `FilterToggle` (not exported) — `components/toolbar/edit-toggle.tsx#EditToggle`, `components/toolbar/filter-toggle.tsx#FilterToggle`                                                                                                                                                                         |
| Types     | `DashboardProps` `dashboarding/types.ts#DashboardProps`, `#DashboardByIdProps`, `#DashboardConfig`, `#DashboardByIdConfig`, `#WidgetsPanelConfig`, `#EditModeConfig`, `#DashboardFiltersPanelConfig`, `#DashboardLayoutOptions`, `#DashboardChangeEvent` (all public) — `packages/sdk-ui/src/domains/dashboarding/types.ts` |
| Types     | `TabbersConfig` `use-tabber.ts#TabbersConfig`, `#TabberConfig`, `#TabberTabConfig` (public) — `packages/sdk-ui/src/domains/dashboarding/hooks/use-tabber.ts`                                                                                                                                                                |
| Defaults  | `DEFAULT_DASHBOARD_CONFIG` `dashboarding/constants.ts#DEFAULT_DASHBOARD_CONFIG`, `#DEFAULT_DASHBOARD_BY_ID_CONFIG` (not exported) — `packages/sdk-ui/src/domains/dashboarding/constants.ts`                                                                                                                                 |
| Helpers   | `isDashboardHeaderVisible` `dashboarding/utils.ts#isDashboardHeaderVisible`, `#getDefaultWidgetsPanelLayout` — `packages/sdk-ui/src/domains/dashboarding/utils.ts`                                                                                                                                                          |

## Contract

### Component tree

```text
Dashboard (asSisenseComponent, shouldHaveOwnModalRoot)          dashboard.tsx#Dashboard
│  useDashboardRuntime → { store, controller }                   dashboard.tsx#Dashboard
└─ ThemeProvider(themeSettings from useDashboardThemeInternal)   dashboard.tsx#Dashboard
   └─ DashboardContainer                                         components/dashboard-container.tsx#DashboardContainer
      ├─ DashboardHeader  (only if isDashboardHeaderVisible)     #DashboardContainer  → see dashboard-header.md
      ├─ ContentPanelWrapper  data-testid="csdk-widgets-panel"   #DashboardContainer
      │  ├─ EditableLayout   (editMode === true)                 #DashboardContainer  → see editable-layout.md
      │  └─ ContentPanel     (editMode === false) → Widget       #DashboardContainer, content-panel.tsx#ContentPanel
      ├─ UpdateBall  (only while filter changes are pending)     components/dashboard-container.tsx#DashboardContainer
      └─ HorizontalCollapse (only if filtersPanel.visible !== false)  #DashboardContainer
         └─ FiltersPanel (240px, panel borderWidth 0)            #DashboardContainer
```

`DashboardById` wraps `Dashboard` in `LoadingOverlay` (`dashboard-by-id.tsx#DashboardById`) and adds: fetch + persistence via `useDashboardModelInternal` (`dashboard-model/use-dashboard-model/use-dashboard-model.ts#useDashboardModelInternal`), `onChange` → `dashboardChangeEventToUseDashboardModelAction` → `dispatchChanges` (`dashboard-by-id.tsx#dispatchChanges`), a `DashboardPersistenceManager` from `createDashboardPersistenceManager(dispatchChanges)` passed only when `config.persist` (`#persist`, `#DashboardById`), `withNarrativeRequestOptions({ sharedMode })` on widgets (`#dashboardProps`), `onControllerReady` forwarded and `userAuth={dashboard?.userAuth}` passed explicitly because `toDashboardProps` drops it (`#onControllerReady`, `#userAuth`), and a three-layer config merge `propConfig (withoutUndefinedDerivedFlags) > toDashboardProps(dashboard).config > DEFAULT_DASHBOARD_BY_ID_CONFIG` (`#propsConfigInternal`). A load error throws `TranslatableError('errors.dashboardLoadFailed')` (`#DashboardById`).

### Config shape (field → type → default)

| Type / field                                                          | Type                                                                           | Default                                                                                                                              |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| `DashboardConfig.filtersPanel`                                        | `DashboardFiltersPanelConfig`                                                  | see below                                                                                                                            |
| `DashboardConfig.header`                                              | `DashboardHeaderConfig`                                                        | no defaults merged (excluded in `dashboarding/constants.ts#DEFAULT_DASHBOARD_CONFIG`)                                                |
| `DashboardConfig.toolbar.visible`                                     | `boolean` (**deprecated**, use `header.visible`)                               | `true`                                                                                                                               |
| `DashboardConfig.widgetsPanel`                                        | `WidgetsPanelConfig`                                                           | see below                                                                                                                            |
| `DashboardConfig.tabbers`                                             | `TabbersConfig = Record<WidgetId, { tabs: { displayWidgetIds: string[] }[] }>` | none                                                                                                                                 |
| `DashboardByIdConfig.persist`                                         | `boolean`                                                                      | `false`                                                                                                                              |
| `DashboardByIdConfig.sharedMode`                                      | `boolean` (@internal)                                                          | `false`                                                                                                                              |
| `DashboardFiltersPanelConfig.visible`                                 | `boolean`                                                                      | `true`                                                                                                                               |
| `…collapsedInitially`                                                 | `boolean`                                                                      | `false`                                                                                                                              |
| `…persistCollapsedStateToLocalStorage`                                | `boolean`                                                                      | `false` (key `csdk_dashboard_filters_panel_collapsed`, `hooks/use-filters-panel-collapsed-state.tsx#LS_KEY_FILTERS_PANEL_COLLAPSED`) |
| `…showFilterIconInToolbar`                                            | `boolean`                                                                      | `false`                                                                                                                              |
| `…updateOnEveryChange`                                                | `boolean` (@beta)                                                              | `true`; `false` holds filter changes until applied; `toDashboardProps` takes it from the dashboard setting                           |
| `…actions.{addFilter,editFilter,deleteFilter,reorderFilters}.enabled` | `boolean` (inherited from `FiltersPanelConfig`)                                | `false`                                                                                                                              |
| `…actions.lockFilter.enabled`                                         | `boolean`                                                                      | `true` in `Dashboard`, `false` in `DashboardById` (`dashboarding/constants.ts#lockFilter`)                                           |
| `…actions.convertToWidget.enabled`                                    | `boolean` (@internal)                                                          | `false` in both; set by the host, not derived from permissions; offered only while editing                                           |
| `…actions.{toggleFilter,expandFilter}.visible`                        | `boolean`                                                                      | `true`                                                                                                                               |
| `…actions.toggleUpdateOnEveryChange.enabled`                          | `boolean` (@beta)                                                              | `false`; set by the host (permission-derived by `toDashboardProps`); shows the Update on Every Change block                          |
| `WidgetsPanelConfig.responsive`                                       | `boolean`                                                                      | `false`                                                                                                                              |
| `WidgetsPanelConfig.editMode`                                         | `EditModeConfig`                                                               | see below                                                                                                                            |
| `WidgetsPanelConfig.actions.{downloadCsv,downloadExcel}.enabled`      | `boolean`                                                                      | `false`                                                                                                                              |
| `EditModeConfig.enabled`                                              | `boolean`                                                                      | `false`                                                                                                                              |
| `EditModeConfig.isEditing`                                            | `boolean`                                                                      | absent → uncontrolled (internal `mode` state, `dashboarding/dashboard.tsx#Dashboard`)                                                |
| `EditModeConfig.applyChangesAsBatch.enabled`                          | `boolean`                                                                      | `true`                                                                                                                               |
| `EditModeConfig.applyChangesAsBatch.historyLimit`                     | `number`                                                                       | `20`                                                                                                                                 |
| `EditModeConfig.showDragHandleIcon`                                   | `boolean`                                                                      | `true`                                                                                                                               |
| `EditModeConfig.deleteWidget.enabled`                                 | `boolean` (@sisenseInternal)                                                   | `true`                                                                                                                               |
| `EditModeConfig.lockFilterWidget.enabled`                             | `boolean` (@sisenseInternal)                                                   | `true`                                                                                                                               |
| `EditModeConfig.lockFilterWidget.hiddenHeaderItemIds`                 | `readonly string[]` (@sisenseInternal)                                         | `[]`                                                                                                                                 |
| `EditModeConfig.{duplicateWidget,renameWidget}.enabled`               | `boolean`                                                                      | `false`                                                                                                                              |

For `DashboardById`, permission-derived defaults come from `toDashboardProps` and sit between explicit props and the constants — see [Dashboard model](./dashboard-model.md).

No `DashboardConfig` option controls whether a selection adds filter widgets: the Sisense instance decides (`app.settings.filterWidgetCreateOnSelectionEnabled`), and a jump-to-dashboard popup never adds them. Where it applies, any user who can select data points gets it, in view mode as in edit mode, except while edit mode applies changes as a batch; it is saved with the dashboard when persistence is on, for every user role. Rules: [Common filters](./common-filters.md); wiring: [useComposedDashboard](./composed-dashboard.md).

### `onChange` event union (`types.ts#DashboardChangeEvent`)

```ts
type DashboardChangeEvent =
  | { type: 'filters/updated'; payload: Filter[] | FilterRelations }
  | { type: 'filtersPanel/collapse/changed'; payload: boolean }
  | { type: 'filtersPanel/updateOnEveryChange/changed'; payload: boolean } // @beta: the user flipped the Update on Every Change switch
  | { type: 'filtersPanel/pendingChanges/changed'; payload: boolean } // @beta: filter changes started/stopped waiting to be applied
  | { type: 'widgetsPanel/layout/updated'; payload: WidgetsPanelLayout }
  | { type: 'widgetsPanel/editMode/isEditing/changed'; payload: boolean }
  | { type: 'widgets/deleted'; payload: string[] }
  | {
      type: 'widget/dateLevelChanged';
      payload: {
        widgetId: string;
        levelJaql: {
          dim?: string;
          level?: string;
          dateTimeLevel?: string;
          bucket?: string;
        } & Record<string, unknown>;
        index?: number; // the dimension's place, set only by a widget with `dimensions`
      };
    } // @beta
  | {
      type: 'widgets/added';
      payload: {
        widget: WidgetProps;
        widgetsPanelLayout: WidgetsPanelLayout;
        widgetOptions?: SpecificWidgetOptions;
      };
    } // @beta
  | { type: 'widget/updated'; payload: { widgetId: string; delta: Partial<WidgetProps> } }; // @beta
```

`DashboardProps.onChange` TSDoc: "A host that owns `widgets` must apply `widgets/added`, or pass server-backed props (`DashboardById`)." The three `@beta` members are exported from `public-api/beta.ts` (`public-api/beta.ts#DashboardWidgetDateLevelChangedEvent`, `#DashboardWidgetsAddedEvent`, `#DashboardWidgetUpdatedEvent`).

Emit sites: `dashboard.tsx` emits mode (`#handleModeChange`), collapse (`#handleFilterToggleClick`) and date level (`#onUpdateOnEveryChangeChange`) itself; filters, layout, deletions, `widgets/added` and `widget/updated` are announced by the store's dispatcher (`state/events.ts#toChangeEvents`, mapped from the committed action), whether the change came from the user or a controller call; `widgetOptions/set` (FilterWidget options) announces nothing (`#toChangeEvents`). `DashboardById` maps only `'filters/updated'`, `'widgetsPanel/layout/updated'` and `'filtersPanel/updateOnEveryChange/changed'` (saved as the dashboard's `autoUpdateOnFiltersChange` setting) to reducer actions (`dashboard-model/use-dashboard-model/use-dashboard-model-utils.ts#dashboardChangeEventToUseDashboardModelAction`); the standalone `'widgets/deleted'` event is dropped. Deletions still reach the server: when a layout update removes ids of widgets the model still has, `transformAction` rewrites it to `UPDATE_WIDGETS_PANEL_LAYOUT_AND_WIDGETS_DELETE` (`dashboard-model/use-dashboard-model/use-dashboard-persistence.ts#transformLayoutUpdateAction`) and the middleware deletes each removed widget (`persist-dashboard-model-middleware.ts#persistDashboardModelMiddleware`). The collapse, edit-mode and date-level events are UI-only, and `DashboardById` ignores `widgets/added` / `widget/updated` (the persistence manager already saved them).

## How it connects

- `Dashboard` calls `useDashboardRuntime(dashboardProps, { persistence, onChange, onControllerReady, userAuth })` first (`dashboarding/dashboard.tsx#Dashboard`), then `useComposedDashboardInternal` (`dashboarding/use-composed-dashboard.tsx#useComposedDashboardInternal`) with the same props (`config: propConfig`, raw), its `controller`, and `layoutOverride`; it reads back `filters`, `widgets`, `layoutOptions`, `config`, `title`, `styleOptions`, `filterWidgetLinkedIds` and `convertFilterToWidget` (its `filterTilePropsMap` goes to the container, its `dialogProps` to the `ConvertToWidgetDialog` rendered next to it, `dashboarding/dashboard.tsx#filterTilePropsMap`) — see [useComposedDashboard](./composed-dashboard.md), [Dashboard store and DashboardController](./dashboard-controller.md) and [Convert a filter into a widget](./convert-filter-to-widget.md).
- Layout changes from the editable layout are an internal `layout/set` dispatch (`dashboard.tsx#handleLayoutChange`); the edit mode the view decides is mirrored into the store with `editMode/set` (`#Dashboard`) so `controller.getState().isEditing` is true to the view.
- Built-in header items `[editModeToolbar, editToggle, filterToggle, menu]` (`dashboarding/dashboard.tsx#headerItems`) are passed to the container, which prepends title + spacer (`components/dashboard-container.tsx#items`) — see [Dashboard header](./dashboard-header.md).
- Edit mode with undo history: `useEditModeWithHistory` (`hooks/use-edit-mode-with-history.tsx#useEditModeWithHistory`) seeded with the store's layout (`dashboarding/dashboard.tsx#Dashboard`), active when `editMode.enabled && applyChangesAsBatch.enabled` (`#isHistoryEnabled`); its buffer reaches the composition hook as the view-only `layoutOverride` (`#layoutOverride`) — see [Editable layout](./editable-layout.md).
- `DashboardById` → `useDashboardModelInternal` (`dashboard-model/use-dashboard-model/use-dashboard-model.ts#useDashboardModelInternal`) and `createDashboardPersistenceManager` (`persistence/persistence-manager.ts#createDashboardPersistenceManager`) — see [Dashboard model reducer](./dashboard-model-reducer.md) and [Persistence manager](./persistence-manager.md).
- Narrative widgets get the container's `widgetLinks` (title lookup and reveal-on-click for the widgets their figures link to) right before rendering, and every layout cell carries `data-widget-id` (`components/dashboard-container.tsx#panelRef`) — see [Linked narrative figures and widget reveal](./widget-reveal.md).
- `FiltersPanel` receives `dataSources` deduplicated by data-source _title_, not id (`components/dashboard-container.tsx#getUniqueDataSources`).
- `FiltersPanel` also receives the container's @internal `filterTilePropsMap` (`components/dashboard-container.tsx#filterTilePropsMap`): per-tile extras keyed by filter guid, of which the panel takes only `config.header` (e.g. custom tile menu items); tile `actions` keep following `config.filtersPanel.actions` (`filters-panel.tsx`, `filterTileConfigsByGuid`). `Dashboard` does not build it: it passes the map that `useConvertFilterToWidget` returns (`convertFilterToWidget.filterTilePropsMap`, `dashboarding/dashboard.tsx#filterTilePropsMap`).

## Invariants and traps

1. Defaults are applied twice in `Dashboard`: `useDefaults(propConfig, …)` (`dashboarding/dashboard.tsx#config`) drives local toggles, and `useDefaults(composedConfig, …)` (`#composedConfigWithDefaults`) drives the rendered container — module customizations to `config` reach only the second. `header` and `tabbers` are excluded from `DEFAULT_DASHBOARD_CONFIG` (`dashboarding/constants.ts#DEFAULT_DASHBOARD_CONFIG`), so `header.visible` undefined falls through to the deprecated `toolbar.visible` with a one-time warning (`dashboarding/utils.ts#isDashboardHeaderVisible`).
2. `isEditing` present in `editMode` makes edit mode fully controlled: `handleModeChange` skips `setMode` and only emits the event (`dashboard.tsx#isModeStateForced`, `#handleModeChange`).
3. In batch mode the moves live only in the history buffer (`layoutOverride`), so the store, `controller.getState()` and the host see nothing until Apply commits `layout/set`; `'widgetsPanel/layout/updated'` and `'widgets/deleted'` then fire once (`dashboard.tsx#onApply`, documented at `dashboarding/types.ts#DashboardWidgetsPanelLayoutUpdatedEvent`, `#DashboardWidgetsDeletedEvent`). With `applyChangesAsBatch.enabled: false` every change commits and announces (`dashboard.tsx#layoutChangeHandler`). A store layout change (host prop, controller write) resets the history.
4. `showFilterIconInToolbar` is honored only when the header is visible and the filters panel is visible (`dashboarding/dashboard.tsx#showFilterIconInToolbar`); it replaces the collapse arrow (`components/dashboard-container.tsx#hideFiltersPanelCollapseArrow`, `components/horizontal-collapse.tsx#HorizontalCollapse`) and collapses the panel to `0px` instead of `8px` (`#ContentWrapper`).
5. `ContentPanel` drops `hidden` cells and equalizes widths of the remaining cells in that row (`content-panel.tsx#visibleCells`); a row renders `height: auto` only when every widget in it has auto-height enabled (offered by its abilities' `layout.autoHeight`, plugins resolved through the widget definition registry), otherwise auto-height is forced off on every widget in the row that has it switched on, whether or not it counted towards the row (`#rowWidgets`, `#ContentPanel`, `withOptionallyDisabledAutoHeight`, `utils.ts#withOptionallyDisabledAutoHeight`, over `isAutoHeightSwitchedOn`, `utils.ts#isAutoHeightSwitchedOn`) — a filter widget sizes itself from the flag alone, so a flag left on would let it outgrow its fixed-height row. A filter widget never counts as auto height on a dashboard: the widget-model translator drops `isAutoHeight` for it, and it is fitted once after the host's editor applied it instead (`fitHeight`, kept by the translator for every filter type and for a row of several dimensions, not chips alone; see [Editable layout](./editable-layout.md)). Fixed heights get `+32px` for the widget header (`content-panel.tsx#Subcell`).
6. `DashboardProps.persistence` and `onControllerReady` are `@sisenseInternal`, `DashboardProps.id` and `userAuth` are `@internal` (`dashboarding/types.ts#DashboardProps`) — public consumers get persistence only through `DashboardById`.
7. `useFiltersPanelCollapsedState` reads `localStorage` once on mount, only when persistence is on (`hooks/use-filters-panel-collapsed-state.tsx#useFiltersPanelCollapsedState`); the stored state is shared across all dashboards.
8. `dashboard.tsx#MenuItemSection` imports `MenuItemSection` from `'../..'` (the package root barrel) — an upward import inside the package; use `@/props` as `use-dashboard-header-menu-item.tsx#MenuItemSection` does.
9. While filter changes are pending, each widget cell holds a `PendingChangesCover` (`components/pending-changes-cover.tsx`), and the cell of a FilterWidget does not (`isFilterWidgetProps`): data widgets cannot be used meanwhile, FilterWidgets stay editable and the update ball applies all their edits at once. `DashboardContainer` tells the covers through `WidgetsBlockedProvider` (no prop on the exported `ContentPanel` or `EditableLayout`); both layouts render the cover inside their positioned cell (`content-panel.tsx`, `editable-layout/editable-layout.tsx`). A tabber is a widget like any other and is covered too, so a tab switch waits for the apply.

## Related

- [Dashboarding overview](./overview.md) - module map and public-API levels
- [useComposedDashboard](./composed-dashboard.md) - where widget props are actually composed
- [Dashboard store and DashboardController](./dashboard-controller.md) - the runtime `Dashboard` owns and `onControllerReady` hands out
- [Dashboard header](./dashboard-header.md) - header items, targets and `onBeforeRender`
- [Editable layout](./editable-layout.md) - `EditableLayout`, drag/resize and the undo history
- [Dashboard model](./dashboard-model.md) - `toDashboardProps` and permission-derived config
- [Filters](../sdk-data/filters.md) - the `Filter` / `FilterRelations` carried in `filters/updated`
