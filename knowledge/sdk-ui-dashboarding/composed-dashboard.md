---
type: Module
title: useComposedDashboard
description: The hook that turns raw DashboardProps into coordinated widget props — common filters, drilldown/JTD menus, widget actions, tabber layout, persistence and module customizations — and exposes setters for filters and layout.
resource: packages/sdk-ui/src/domains/dashboarding/use-composed-dashboard.tsx
tags: [sdk-ui, dashboarding, hook]
---

## Purpose

`useComposedDashboard` is the composition layer under `Dashboard`: it keeps the inner widget/layout/options/config state, runs every widget through a fixed pipeline of prop transformers, and returns the composed `dashboard` plus `setFilters` / `setWidgetsLayout`. Headless consumers call it directly to render widgets with their own markup while keeping cross-filtering, drilldown and JTD.

## Entry point

| What             | Where                                                                                                                                                                                            |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Hook (public)    | `useComposedDashboard` — `packages/sdk-ui/src/domains/dashboarding/use-composed-dashboard.tsx:628` (wraps internal with `withTracking('useComposedDashboard')`, `:632`)                          |
| Hook (@internal) | `useComposedDashboardInternal` — `use-composed-dashboard.tsx:187`; re-exported from `packages/sdk-ui/src/modules/internal/public-api/internal.ts:106`; used by `Dashboard` (`dashboard.tsx:250`) |
| Type (public)    | `ComposableDashboardProps` — `use-composed-dashboard.tsx:61`                                                                                                                                     |
| Type (public)    | `UseComposedDashboardOptions` — `use-composed-dashboard.tsx:121`                                                                                                                                 |
| Type (public)    | `ComposedDashboardResult<D>` — `use-composed-dashboard.tsx:155`                                                                                                                                  |
| Menu merge       | `combineWidgetMenus` (module-private) — `use-composed-dashboard.tsx:74`, fed to `useCombinedMenu` (`:229`)                                                                                       |

## Contract

```ts
type ComposableDashboardProps = Pick<
  DashboardProps,
  'filters' | 'widgets' | 'widgetsOptions' | 'layoutOptions' | 'config'
>; // :60

type UseComposedDashboardOptions = {
  onFiltersChange?: (filters: Filter[] | FilterRelations) => void; // @internal        :123
  onWidgetChangeEvent?: (widgetId: string, event: WidgetChangeEvent) => void; // @internal    :131
  persistence?: DashboardPersistenceManager; // @sisenseInternal :137
  isEditing?: boolean; // @internal @deprecated runtime edit flag       :145
};

type ComposedDashboardResult<D extends ComposableDashboardProps | DashboardProps> = {
  dashboard: D; // :153
  setFilters: (filters: Filter[] | FilterRelations) => void; // :156
  setWidgetsLayout: (newLayout: WidgetsPanelLayout) => void; // :159
  filterWidgetLinkedIds: readonly string[]; // @internal :167
  convertFilterToWidget: UseConvertFilterToWidgetResult; // @internal :175
};
```

`useComposedDashboard(initialDashboard, options?)` and `useComposedDashboardInternal` share the signature; the only difference is tracking. `Dashboard` uses the internal one so a dashboard render is tracked once, as `Dashboard`, not twice.

### Inner state (all `useSyncedState`, re-synced when the prop changes)

| State                               | Seeded from                                                              | Line           |
| ----------------------------------- | ------------------------------------------------------------------------ | -------------- |
| `widgetsFromProps` → `innerWidgets` | `widgets`                                                                | `:195`, `:197` |
| `innerWidgetsLayout`                | `layoutOptions.widgetsPanel` or `getDefaultWidgetsPanelLayout(widgets)`  | `:199`         |
| `innerWidgetsOptions`               | `widgetsOptions ?? {}`                                                   | `:203`         |
| `innerConfig`                       | `config` (only `tabbers` is ever written, via `setTabbersConfig` `:215`) | `:207`         |

### Widget pipeline (order is load-bearing)

| #   | Step                                                                                                                                        | Hook / transformer                                                   | Line       |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- | ---------- |
| 1   | Change detection: widget `onChange` events → `widgetChangeEventToDelta` merged into `innerWidgets`; forwards event to `onWidgetChangeEvent` | `useWithChangeDetection`                                             | `:265-290` |
| 2   | "Duplicate widget" menu item (gated, see trap 2)                                                                                            | `useDuplicateWidgetMenuItem`                                         | `:301`     |
| 3   | "Rename widget" menu item (gated)                                                                                                           | `useWidgetRenaming`                                                  | `:321`     |
| 4   | "Download CSV" menu item                                                                                                                    | `useWidgetCsvDownload`                                               | `:329`     |
| 5   | "Download Excel" menu item                                                                                                                  | `useWidgetExcelDownload`                                             | `:336`     |
| 6   | Common filters: pass 1 `connectToWidgetProps` (filters, highlights, FilterWidget link), pass 2 `withExcludedDateLevels`                     | `useCommonFilters` (`:239`)                                          | `:342-364` |
| 7   | Jump-to-dashboard handlers / header icon                                                                                                    | `useJtdInternal` (`:257`) → `connectToWidgetPropsJtd`                | `:367-369` |
| 8   | Scroll/customOptions write-back to persistence                                                                                              | `useWidgetUpdatesPersistence`                                        | `:371`     |
| 9   | Tabber: hide widgets of inactive tabs, contribute a layout manager                                                                          | `useTabber`                                                          | `:377`     |
| 10  | Final layout = inner layout run through layout managers                                                                                     | `useWidgetsLayoutManagement`                                         | `:382`     |
| 11  | Narrative widgets get their sibling widgets (layout-restricted)                                                                             | `withNarrativeSiblings(finalWidgetsLayout)`                          | `:390`     |
| 12  | Module customizations over the whole `DashboardProps`, in registration order                                                                | `useModuleApiRegistry(DashboardModule, 'customizations')` → `reduce` | `:551-567` |

Widget context menus from steps 6 and 7 plus drilldown are merged by `combineWidgetMenus` (`:73-113`): one points-selection section (cross-filtering wins over drilldown, `:85`), then cross-filtering items, drilldown items, JTD items.

### Side APIs

- `addWidget` (`:474-525`): resolves `dataSource` from `[dashboard.defaultDataSource, app.defaultDataSource]` for every widget whose abilities do not declare `data: 'none'`, plugins resolved through the widget definition registry (`withResolvedWidgetDataSource`, `utils.ts:141`), appends a full-width row (`withWidgetAppendedToPanelLayout`, `utils.ts:79`); with `persistence` it awaits `persistence.addWidget` and stores the server-returned widget/layout/options (`:493-510`).
- `convertFilterToWidget` (`:530-543`): `useConvertFilterToWidget` over the common filters, `filterWidgetLinkedIds`, the pre-tabber layout, `setFilters` and `addWidget`; it is enabled only when the host turned on `config.filtersPanel.actions.convertToWidget.enabled` and the dashboard is being edited (`editMode.enabled`, runtime `isEditing`, no `applyChangesAsBatch`), the gate duplicate widget uses. Returns the tile entries and the dialog props that `Dashboard` renders — see [Convert a filter into a widget](./convert-filter-to-widget.md).
- `stateApi: DashboardStateApi = { addWidget, setFilters, setWidgetsLayout }` (`:545`) is the second argument to every customization — see [Dashboard module](./dashboard-module.md).
- FilterWidget deletion effect (`:437-467`): when a FilterWidget id disappears from the pre-tabber `innerWidgetsLayout`, its linked dashboard filter (resolved by `resolveFilterWidgetFilter`) is removed via `setFilters`.

## How it connects

- Caller: `Dashboard` (`dashboard.tsx:250`) passes `config: propConfig` (raw) and `isEditing` and consumes `dashboard.{filters,widgets,layoutOptions,config,title,defaultDataSource,styleOptions}` — see [Dashboard and DashboardById](./dashboard-components.md).
- Filters state lives inside `useCommonFilters` (`common-filters/use-common-filters.tsx:36`) — see [Common filters](./common-filters.md).
- JTD: `useJtdInternal` (`hooks/use-jtd.ts:130`) — see [Jump to dashboard](./jump-to-dashboard.md).
- Steps 2–5, 8, 9: [Widget actions](./widget-actions.md). Persistence contract: [Persistence manager](./persistence-manager.md).
- Step 12 reads the `dashboard` module registry — see [Dashboard module](./dashboard-module.md).

## Invariants and traps

1. Feature gating reads `initialDashboard.config` (raw props), not `innerConfig` and not the defaults-merged config (`:294-299`, `:315-320`, `:327`, `:334`); a module customization that flips `config.widgetsPanel.actions` changes the rendered container config only (`dashboard.tsx:294`), never the pipeline.
2. Duplicate and rename are disabled whenever `applyChangesAsBatch.enabled` is true (`:293-294`, `:316-321`) because the undo history cannot replay them; `isEditing` from options wins over `config.widgetsPanel.editMode.isEditing` (`:295`).
3. Customizations run on every render, un-memoized, inside `try/catch` (`:561-568`): a throwing customization is logged and skipped; a non-idempotent one accumulates (e.g. appends a header item each render).
4. `widgetsFromProps` is a `useSyncedState` of `widgets` (`:196`): an update that passes a structurally identical widgets array is ignored (`:194-195`).
5. Deletion detection must stay on the pre-tabber `innerWidgetsLayout`, not `finalWidgetsLayout` — tab switching only reshapes the latter and would otherwise look like a deletion (`:420-425`).
6. `addWidget` with persistence is fire-and-forget: the promise is `void`-ed and failures are only `console.error`-ed (`:494-514`); local state is updated only after the server round-trip.
7. `isJumpToDashboardMenu` compares against the literal `'jump-to-dashboard-menu'` (`:117`) while its siblings use `MenuIds` constants (`:66`, `:70`) — the JTD menu id is defined in [jump-to-dashboard](./jump-to-dashboard.md) and the two must stay in sync.
8. The result is `customizedDashboard as D` (`:571`) and widget filters are read via `widget as { filters?: Filter[] }` (`:253`) — the generic is a convenience for callers, not a guarantee that `ComposableDashboardProps` input yields no extra fields.

## Related

- [Dashboard and DashboardById](./dashboard-components.md) - the component that drives this hook
- [Common filters](./common-filters.md) - `useCommonFilters` and `connectToWidgetProps`
- [Widget actions](./widget-actions.md) - tabber, duplicate, rename, downloads, widget-updates persistence
- [Jump to dashboard](./jump-to-dashboard.md) - `useJtdInternal`
- [Dashboard module](./dashboard-module.md) - `DashboardCustomization` and `DashboardStateApi`
- [Filter relations](../sdk-data/filter-relations.md) - why `commonFilters` may be a relations tree, not an array (`:259`, `getFiltersArray` `:358`)
