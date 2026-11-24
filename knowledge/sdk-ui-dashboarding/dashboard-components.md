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

| What      | Where                                                                                                                                                                                                                                                                                                                                       |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Component | `Dashboard` (public) — `packages/sdk-ui/src/domains/dashboarding/dashboard.tsx:77`                                                                                                                                                                                                                                                          |
| Component | `DashboardById` (public) — `packages/sdk-ui/src/domains/dashboarding/dashboard-by-id.tsx:48`                                                                                                                                                                                                                                                |
| Component | `DashboardContainer` (not exported) — `packages/sdk-ui/src/domains/dashboarding/components/dashboard-container.tsx:63`                                                                                                                                                                                                                      |
| Component | `ContentPanel` (not exported) — `packages/sdk-ui/src/domains/dashboarding/components/content-panel.tsx:127`                                                                                                                                                                                                                                 |
| Component | `HorizontalCollapse` (not exported) — `packages/sdk-ui/src/domains/dashboarding/components/horizontal-collapse.tsx:66`                                                                                                                                                                                                                      |
| Component | `EditToggle` / `FilterToggle` (not exported) — `components/toolbar/edit-toggle.tsx:44`, `components/toolbar/filter-toggle.tsx:37`                                                                                                                                                                                                           |
| Types     | `DashboardProps` `:582`, `DashboardByIdProps` `:212`, `DashboardConfig` `:503`, `DashboardByIdConfig` `:542`, `WidgetsPanelConfig` `:307`, `EditModeConfig` `:399`, `DashboardFiltersPanelConfig` `:273`, `DashboardLayoutOptions` `:567`, `DashboardChangeEvent` `:197` (all public) — `packages/sdk-ui/src/domains/dashboarding/types.ts` |
| Types     | `TabbersConfig` `:59`, `TabberConfig` `:46`, `TabberTabConfig` `:34` (public) — `packages/sdk-ui/src/domains/dashboarding/hooks/use-tabber.ts`                                                                                                                                                                                              |
| Defaults  | `DEFAULT_DASHBOARD_CONFIG` `:10`, `DEFAULT_DASHBOARD_BY_ID_CONFIG` `:81` (not exported) — `packages/sdk-ui/src/domains/dashboarding/constants.ts`                                                                                                                                                                                           |
| Helpers   | `isDashboardHeaderVisible` `:37`, `getDefaultWidgetsPanelLayout` `:59` — `packages/sdk-ui/src/domains/dashboarding/utils.ts`                                                                                                                                                                                                                |

## Contract

### Component tree

```text
Dashboard (asSisenseComponent, shouldHaveOwnModalRoot)          dashboard.tsx:77
│  useDashboardRuntime → { store, controller }                   dashboard.tsx:112
└─ ThemeProvider(themeSettings from useDashboardThemeInternal)   dashboard.tsx:295,354
   └─ DashboardContainer                                         dashboard-container.tsx:63
      ├─ DashboardHeader  (only if isDashboardHeaderVisible)     :117  → see dashboard-header.md
      ├─ ContentPanelWrapper  data-testid="csdk-widgets-panel"   :118
      │  ├─ EditableLayout   (editMode === true)                 :123  → see editable-layout.md
      │  └─ ContentPanel     (editMode === false) → Widget       :134, content-panel.tsx:187
      └─ HorizontalCollapse (only if filtersPanel.visible !== false)  :139
         └─ FiltersPanel (240px, panel borderWidth 0)            :157
```

`DashboardById` wraps `Dashboard` in `LoadingOverlay` (`dashboard-by-id.tsx:105`) and adds: fetch + persistence via `useDashboardModelInternal` (`:52`), `onChange` → `dashboardChangeEventToUseDashboardModelAction` → `dispatchChanges` (`:60-69`), a `DashboardPersistenceManager` from `createDashboardPersistenceManager(dispatchChanges)` passed only when `config.persist` (`:71-74`, `:109`), `withNarrativeRequestOptions({ sharedMode })` on widgets (`:84`), `onControllerReady` forwarded and `userAuth={dashboard?.userAuth}` passed explicitly because `toDashboardProps` drops it (`:112`, `:115`), and a three-layer config merge `propConfig (withoutUndefinedDerivedFlags) > toDashboardProps(dashboard).config > DEFAULT_DASHBOARD_BY_ID_CONFIG` (`:92-102`). A load error throws `TranslatableError('errors.dashboardLoadFailed')` (`:77`).

### Config shape (field → type → default)

| Type / field                                                          | Type                                                                           | Default                                                                                                 |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| `DashboardConfig.filtersPanel`                                        | `DashboardFiltersPanelConfig`                                                  | see below                                                                                               |
| `DashboardConfig.header`                                              | `DashboardHeaderConfig`                                                        | no defaults merged (excluded in `constants.ts:11`)                                                      |
| `DashboardConfig.toolbar.visible`                                     | `boolean` (**deprecated**, use `header.visible`)                               | `true`                                                                                                  |
| `DashboardConfig.widgetsPanel`                                        | `WidgetsPanelConfig`                                                           | see below                                                                                               |
| `DashboardConfig.tabbers`                                             | `TabbersConfig = Record<WidgetId, { tabs: { displayWidgetIds: string[] }[] }>` | none                                                                                                    |
| `DashboardByIdConfig.persist`                                         | `boolean`                                                                      | `false`                                                                                                 |
| `DashboardByIdConfig.sharedMode`                                      | `boolean` (@internal)                                                          | `false`                                                                                                 |
| `DashboardFiltersPanelConfig.visible`                                 | `boolean`                                                                      | `true`                                                                                                  |
| `…collapsedInitially`                                                 | `boolean`                                                                      | `false`                                                                                                 |
| `…persistCollapsedStateToLocalStorage`                                | `boolean`                                                                      | `false` (key `csdk_dashboard_filters_panel_collapsed`, `hooks/use-filters-panel-collapsed-state.tsx:3`) |
| `…showFilterIconInToolbar`                                            | `boolean`                                                                      | `false`                                                                                                 |
| `…actions.{addFilter,editFilter,deleteFilter,reorderFilters}.enabled` | `boolean` (inherited from `FiltersPanelConfig`)                                | `false`                                                                                                 |
| `…actions.lockFilter.enabled`                                         | `boolean`                                                                      | `true` in `Dashboard`, `false` in `DashboardById` (`constants.ts:93`)                                   |
| `…actions.convertToWidget.enabled`                                    | `boolean` (@internal)                                                          | `false` in both; set by the host, not derived from permissions; offered only while editing              |
| `…actions.{toggleFilter,expandFilter}.visible`                        | `boolean`                                                                      | `true`                                                                                                  |
| `WidgetsPanelConfig.responsive`                                       | `boolean`                                                                      | `false`                                                                                                 |
| `WidgetsPanelConfig.editMode`                                         | `EditModeConfig`                                                               | see below                                                                                               |
| `WidgetsPanelConfig.actions.{downloadCsv,downloadExcel}.enabled`      | `boolean`                                                                      | `false`                                                                                                 |
| `EditModeConfig.enabled`                                              | `boolean`                                                                      | `false`                                                                                                 |
| `EditModeConfig.isEditing`                                            | `boolean`                                                                      | absent → uncontrolled (internal `mode` state, `dashboard.tsx:121-127`)                                  |
| `EditModeConfig.applyChangesAsBatch.enabled`                          | `boolean`                                                                      | `true`                                                                                                  |
| `EditModeConfig.applyChangesAsBatch.historyLimit`                     | `number`                                                                       | `20`                                                                                                    |
| `EditModeConfig.showDragHandleIcon`                                   | `boolean`                                                                      | `true`                                                                                                  |
| `EditModeConfig.deleteWidget.enabled`                                 | `boolean` (@internal)                                                          | `true`                                                                                                  |
| `EditModeConfig.{duplicateWidget,renameWidget}.enabled`               | `boolean`                                                                      | `false`                                                                                                 |

For `DashboardById`, permission-derived defaults come from `toDashboardProps` and sit between explicit props and the constants — see [Dashboard model](./dashboard-model.md).

### `onChange` event union (`types.ts:197`)

```ts
type DashboardChangeEvent =
  | { type: 'filters/updated'; payload: Filter[] | FilterRelations } // :41
  | { type: 'filtersPanel/collapse/changed'; payload: boolean } // :53
  | { type: 'widgetsPanel/layout/updated'; payload: WidgetsPanelLayout } // :71
  | { type: 'widgetsPanel/editMode/isEditing/changed'; payload: boolean } // :83
  | { type: 'widgets/deleted'; payload: string[] } // :101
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
    } // :118, @beta
  | {
      type: 'widgets/added';
      payload: {
        widget: WidgetProps;
        widgetsPanelLayout: WidgetsPanelLayout;
        widgetOptions?: SpecificWidgetOptions;
      };
    } // :148, @beta
  | { type: 'widget/updated'; payload: { widgetId: string; delta: Partial<WidgetProps> } }; // :167, @beta
```

`DashboardProps.onChange` TSDoc: "A host that owns `widgets` must apply `widgets/added`, or pass server-backed props (`DashboardById`)." The three `@beta` members are exported from `public-api/beta.ts:10-12`.

Emit sites: `dashboard.tsx` emits mode (`:142`), collapse (`:200`) and date level (`:276-286`) itself; filters, layout, deletions, `widgets/added` and `widget/updated` are announced by the store's dispatcher (`state/events.ts:57`, mapped from the committed action), whether the change came from the user or a controller call; `widgetOptions/set` (FilterWidget options) announces nothing (`:106`). `DashboardById` maps only `'filters/updated'` and `'widgetsPanel/layout/updated'` to reducer actions (`dashboard-model/use-dashboard-model/use-dashboard-model-utils.ts:13-29`); the standalone `'widgets/deleted'` event is dropped. Deletions still reach the server: when a layout update removes ids of widgets the model still has, `transformAction` rewrites it to `UPDATE_WIDGETS_PANEL_LAYOUT_AND_WIDGETS_DELETE` (`dashboard-model/use-dashboard-model/use-dashboard-persistence.ts:89-137`) and the middleware deletes each removed widget (`persist-dashboard-model-middleware.ts:469-488`). The collapse, edit-mode and date-level events are UI-only, and `DashboardById` ignores `widgets/added` / `widget/updated` (the persistence manager already saved them).

## How it connects

- `Dashboard` calls `useDashboardRuntime(dashboardProps, { persistence, onChange, onControllerReady, userAuth })` first (`dashboard.tsx:112`), then `useComposedDashboardInternal` (`:267`) with the same props (`config: propConfig`, raw), its `controller`, and `layoutOverride`; it reads back `filters`, `widgets`, `layoutOptions`, `config`, `title`, `styleOptions`, `filterWidgetLinkedIds` and `convertFilterToWidget` (its `filterTilePropsMap` goes to the container, its `dialogProps` to the `ConvertToWidgetDialog` rendered next to it, `dashboard.tsx:372-374`) — see [useComposedDashboard](./composed-dashboard.md), [Dashboard store and DashboardController](./dashboard-controller.md) and [Convert a filter into a widget](./convert-filter-to-widget.md).
- Layout changes from the editable layout are an internal `layout/set` dispatch (`dashboard.tsx:168-175`); the edit mode the view decides is mirrored into the store with `editMode/set` (`:130-136`) so `controller.getState().isEditing` is true to the view.
- Built-in header items `[editModeToolbar, editToggle, filterToggle, menu]` (`dashboard.tsx:350-353`) are passed to the container, which prepends title + spacer (`dashboard-container.tsx:105-112`) — see [Dashboard header](./dashboard-header.md).
- Edit mode with undo history: `useEditModeWithHistory` (`hooks/use-edit-mode-with-history.tsx:120`) seeded with the store's layout (`dashboard.tsx:150-162`), active when `editMode.enabled && applyChangesAsBatch.enabled` (`:128`); its buffer reaches the composition hook as the view-only `layoutOverride` (`:270`) — see [Editable layout](./editable-layout.md).
- `DashboardById` → `useDashboardModelInternal` (`dashboard-model/use-dashboard-model/use-dashboard-model.ts:48`) and `createDashboardPersistenceManager` (`persistence/persistence-manager.ts:22`) — see [Dashboard model reducer](./dashboard-model-reducer.md) and [Persistence manager](./persistence-manager.md).
- Narrative widgets get the container's `widgetLinks` (title lookup and reveal-on-click for the widgets their figures link to) right before rendering, and every layout cell carries `data-widget-id` (`dashboard-container.tsx:94-99`) — see [Linked narrative figures and widget reveal](./widget-reveal.md).
- `FiltersPanel` receives `dataSources` deduplicated by data-source _title_, not id (`dashboard-container.tsx:174-192`).
- `FiltersPanel` also receives the container's @internal `filterTilePropsMap` (`dashboard-container.tsx:164`): per-tile extras keyed by filter guid, of which the panel takes only `config.header` (e.g. custom tile menu items); tile `actions` keep following `config.filtersPanel.actions` (`filters-panel.tsx`, `filterTileConfigsByGuid`). `Dashboard` does not build it: it passes the map that `useConvertFilterToWidget` returns (`convertFilterToWidget.filterTilePropsMap`, `dashboard.tsx:372`).

## Invariants and traps

1. Defaults are applied twice in `Dashboard`: `useDefaults(propConfig, …)` (`dashboard.tsx:96`) drives local toggles, and `useDefaults(composedConfig, …)` (`:296`) drives the rendered container — module customizations to `config` reach only the second. `header` and `tabbers` are excluded from `DEFAULT_DASHBOARD_CONFIG` (`constants.ts:11`), so `header.visible` undefined falls through to the deprecated `toolbar.visible` with a one-time warning (`utils.ts:44-56`).
2. `isEditing` present in `editMode` makes edit mode fully controlled: `handleModeChange` skips `setMode` and only emits the event (`dashboard.tsx:124`, `:141`).
3. In batch mode the moves live only in the history buffer (`layoutOverride`), so the store, `controller.getState()` and the host see nothing until Apply commits `layout/set`; `'widgetsPanel/layout/updated'` and `'widgets/deleted'` then fire once (`dashboard.tsx:157-160`, documented at `types.ts:64-67`). With `applyChangesAsBatch.enabled: false` every change commits and announces (`:183-192`). A store layout change (host prop, controller write) resets the history.
4. `showFilterIconInToolbar` is honored only when the header is visible and the filters panel is visible (`dashboard.tsx:178-181`); it replaces the collapse arrow (`dashboard-container.tsx:85-88`, `horizontal-collapse.tsx:83`) and collapses the panel to `0px` instead of `8px` (`:60-61`).
5. `ContentPanel` drops `hidden` cells and equalizes widths of the remaining cells in that row (`content-panel.tsx:141-149`); a row renders `height: auto` only when every widget in it has auto-height enabled (offered by its abilities' `layout.autoHeight`, plugins resolved through the widget definition registry), otherwise auto-height is forced off per widget (`:170`, `:188`, `withOptionallyDisabledAutoHeight`, `utils.ts:214`, over `isAutoHeightEnabled`, `utils.ts:199`). A filter widget never counts as auto height on a dashboard: the widget-model translator drops `isAutoHeight` for it, and it is fitted once after the host's editor applied it instead (`fitHeight`, kept by the translator for every filter type and for a row of several dimensions, not chips alone; see [Editable layout](./editable-layout.md)). Fixed heights get `+32px` for the widget header (`:86-87`).
6. `DashboardProps.persistence` and `onControllerReady` are `@sisenseInternal`, `DashboardProps.id` and `userAuth` are `@internal` (`types.ts:642`, `:630`, `:590`, `:637`) — public consumers get persistence only through `DashboardById`.
7. `useFiltersPanelCollapsedState` reads `localStorage` once on mount, only when persistence is on (`hooks/use-filters-panel-collapsed-state.tsx:60-62`); the stored state is shared across all dashboards.
8. `dashboard.tsx:15` imports `MenuItemSection` from `'../..'` (the package root barrel) — an upward import inside the package; use `@/props` as `use-dashboard-header-menu-item.tsx:7` does.

## Related

- [Dashboarding overview](./overview.md) - module map and public-API levels
- [useComposedDashboard](./composed-dashboard.md) - where widget props are actually composed
- [Dashboard store and DashboardController](./dashboard-controller.md) - the runtime `Dashboard` owns and `onControllerReady` hands out
- [Dashboard header](./dashboard-header.md) - header items, targets and `onBeforeRender`
- [Editable layout](./editable-layout.md) - `EditableLayout`, drag/resize and the undo history
- [Dashboard model](./dashboard-model.md) - `toDashboardProps` and permission-derived config
- [Filters](../sdk-data/filters.md) - the `Filter` / `FilterRelations` carried in `filters/updated`
