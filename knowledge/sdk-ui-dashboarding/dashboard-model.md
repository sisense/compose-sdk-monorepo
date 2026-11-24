---
type: Module
title: Dashboard model and DTO translation
description: The DashboardModel type, the REST loaders and hooks that produce it, the dashboardModelTranslator namespace, and the lossy DTO ↔ model translation layer including permission-derived config.
resource: packages/sdk-ui/src/domains/dashboarding/dashboard-model
tags: [sdk-ui, dashboarding, module]
---

## Purpose

Defines `DashboardModel` — a Fusion dashboard expressed in Compose SDK abstractions — and the only code that converts between it and the server `DashboardDto`. Reach for `useGetDashboardModel` / `getDashboardModel` to load, and for `dashboardModelTranslator.toDashboardProps` to render; the stateful counterpart lives in [dashboard-model-reducer](./dashboard-model-reducer.md).

## Entry point

| What                                                                                                                             | Where                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | API level                                                                    |
| -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Type `DashboardModel`                                                                                                            | `packages/sdk-ui/src/domains/dashboarding/dashboard-model/dashboard-model.ts:32`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | public                                                                       |
| Type `DashboardModelConfig` (`tabbers`)                                                                                          | `dashboard-model.ts:15`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | not exported                                                                 |
| Types `WidgetsPanelCell` / `Row` / `Column` / `ColumnLayout`, `WidgetsOptions`, `SpecificWidgetOptions`, `DashboardStyleOptions` | `packages/sdk-ui/src/domains/dashboarding/dashboard-model/types.ts:21` / `:60` / `:69` / `:79` / `:108` / `:115` / `:168`                                                                                                                                                                                                                                                                                                                                                                                                                                                       | public                                                                       |
| Function `getDashboardModel(http, oid, options?, themeSettings?, appSettings?)`                                                  | `packages/sdk-ui/src/domains/dashboarding/dashboard-model/get-dashboard-model.ts:104`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | @internal (`internal.ts:20`) and @sisenseInternal (`sisense-internal.ts:18`) |
| Type `GetDashboardModelOptions`                                                                                                  | `get-dashboard-model.ts:18`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | public                                                                       |
| Function `getDashboardModels(http, options?, …)` / `GetDashboardModelsOptions`                                                   | `packages/sdk-ui/src/domains/dashboarding/dashboard-model/get-dashboard-models.ts:26` / `:12`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | @internal / public                                                           |
| Hook `useGetDashboardModel` (tracked) / `useGetDashboardModelInternal`                                                           | `packages/sdk-ui/src/domains/dashboarding/dashboard-model/use-get-dashboard-model.ts:134` / `:143`                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | public / not exported                                                        |
| Types `GetDashboardModelParams`, `DashboardModelState` (+ `Loading`/`Error`/`Success`)                                           | `use-get-dashboard-model.ts:22` / `:34`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | public                                                                       |
| Hook `useGetDashboardModels` / `DashboardModelsState`                                                                            | `packages/sdk-ui/src/domains/dashboarding/dashboard-model/use-get-dashboard-models.ts:118` / `:29`                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | public                                                                       |
| Namespace `dashboardModelTranslator` (`toDashboardProps`, `fromDashboardDto`)                                                    | `packages/sdk-ui/src/domains/dashboarding/dashboard-model/dashboard-model-translator.ts:32` / `:72`; re-exported `public-api/public.ts:332`                                                                                                                                                                                                                                                                                                                                                                                                                                     | public namespace; `fromDashboardDto` is tagged `@internal`                   |
| DTO → model utils                                                                                                                | `packages/sdk-ui/src/domains/dashboarding/dashboard-model/translate-dashboard-utils.ts` — `translateLayout:79`, `extractDashboardFilters:159`, `translateWidgetsOptions:433`, `translateTabbersOptions:764`, `withSharedFormulas:788`                                                                                                                                                                                                                                                                                                                                           | not exported                                                                 |
| Model → DTO utils                                                                                                                | `translate-dashboard-utils.ts` — `withSpecificWidgetOptions:623`, `withTabberWidgetConfig:731`, `withDashboardWidgetContext:758`; `with-saved-panels.ts` — `withSavedPanels:354`, `panelsSnapshotOf:417`, `withPanelsSnapshotOf:433`, `panelItemIdentity:42`; `with-declared-slots.ts` — `withDeclaredSlots:95`, `withDeclaredSlotPanels:127`; `without-saved-panels.ts` — `withoutSavedPanels:21`, `withoutSavedPanelsInAll:40`; `packages/sdk-ui/src/domains/dashboarding/dashboard-model/translate-dashboard-dto-utils.ts` — `filterToFilterDto:38`, `layoutToLayoutDto:218` | not exported                                                                 |
| Permission → config                                                                                                              | `packages/sdk-ui/src/domains/dashboarding/dashboard-model/as-permission-derived-config.ts` — `PERMISSION_MAPPINGS:80`, `asPermissionDerivedConfig:245`, `withoutUndefinedDerivedFlags:272`                                                                                                                                                                                                                                                                                                                                                                                      | not exported                                                                 |

## Contract

`DashboardModel` fields (`dashboard-model.ts:32-101`); only `oid`, `title`, `dataSource`, `widgets` are untagged, every other field is `@internal`:

| Field                  | Type                                       | Source in `fromDashboardDto`                                              |
| ---------------------- | ------------------------------------------ | ------------------------------------------------------------------------- |
| `oid`, `title`         | `string`                                   | DTO as-is                                                                 |
| `dataSource`           | `DataSource`                               | `convertDataSource(dto.datasource)`                                       |
| `widgets`              | `WidgetModel[]`                            | `widgetModelTranslator.fromWidgetDto` per `dto.widgets`, `[]` when absent |
| `layoutOptions`        | `{ widgetsPanel: WidgetsPanelLayout }`     | `translateLayout(dto.layout)`, `{ columns: [] }` when absent              |
| `styleOptions`         | `DashboardStyleOptions`                    | only `palette.variantColors` from `dto.style.palette.colors`              |
| `filters`              | `Filter[] \| FilterRelations`              | `extractDashboardFilters(dto.filters, dto.filterRelations)`               |
| `widgetsOptions`       | `WidgetsOptions`                           | `translateWidgetsOptions(dto.widgets)`                                    |
| `config`               | `DashboardModelConfig`                     | `{ tabbers: translateTabbersOptions(dto.widgets) }`                       |
| `settings`, `userAuth` | `DashboardSettings?`, `DashboardUserAuth?` | DTO as-is                                                                 |

Loader options (`get-dashboard-model.ts:18-63`, `get-dashboard-models.ts:12-23`) and the REST calls they drive (`packages/sdk-ui/src/infra/api/rest-api.ts`):

```ts
// GetDashboardModelOptions
includeWidgets?: boolean;      // default false — adds 'layout' to fields, then loads widgets
includeFilters?: boolean;      // default false — adds 'filters', 'filterRelations' to fields
sharedMode?: boolean;          // @internal — co-authoring; forwarded as ?sharedMode=true
useLegacyApiVersion?: boolean; // @internal @deprecated — whole load via GET api/dashboards/:oid
adminAccess?: boolean;         // @sisenseInternal
// GetDashboardModelsOptions
searchByTitle?: string; includeWidgets?: boolean;
```

| Step                | Request                                                                                                                                                           | Where                                                     |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| Dashboard (V1)      | `GET api/v1/dashboards/:oid?fields=…&expand=userAuth` with `fields = ['oid','title','datasource','style','settings','userId','shares']`                           | `get-dashboard-model.ts:117-135`, `rest-api.ts:120`       |
| `userAuth` fallback | `GET api/dashboards/:oid` when V1 omits `userAuth`; failure swallowed                                                                                             | `get-dashboard-model.ts:144-149`, `:75-89`                |
| Widgets             | `GET api/v1/dashboards/:oid/widgets`; under `http.auth.type === 'wat'` instead one `GET …/widgets/:widgetOid` per id in `layout`                                  | `:119`, `:151-169`, `rest-api.ts:153` / `:170`            |
| Palette             | `GET api/palettes` when `style.paletteId` is set without `style.palette`; failure → `console.warn`                                                                | `:174-190`, `rest-api.ts:199`                             |
| Shared formulas     | `GET api/v1/formulas/:id?flat=true` per unique `formulaRef` in widget panels, inlined into `jaql.context`                                                         | `translate-dashboard-utils.ts:788-873`, `rest-api.ts:346` |
| List                | `GET api/v1/dashboards?fields=oid,title,datasource,style`; with `includeWidgets` the `fields` list is emptied and `expand=widgets` used; results deduped by `oid` | `get-dashboard-models.ts:35-55`, `rest-api.ts:87`         |

Hook return shape (`use-get-dashboard-model.ts:44-97`) is a discriminated union on `status`:

```ts
{
  isLoading: true;
  isError: false;
  isSuccess: false;
  error: undefined;
  dashboard: DashboardModel | undefined;
  status: 'loading';
}
{
  isLoading: false;
  isError: true;
  isSuccess: false;
  error: Error;
  dashboard: undefined;
  status: 'error';
}
{
  isLoading: false;
  isError: false;
  isSuccess: true;
  error: undefined;
  dashboard: DashboardModel;
  status: 'success';
}
// useGetDashboardModels: identical with `dashboards: DashboardModel[]` (use-get-dashboard-models.ts:39-92)
```

`toDashboardProps` (`dashboard-model-translator.ts:32-61`) maps `oid → id`, `dataSource → defaultDataSource`, widgets through `widgetModelTranslator.toWidgetProps` wrapped by `withNarrativeDashboardId(oid)`, and builds `config = { ...asPermissionDerivedConfig(userAuth), tabbers }`.

Permission rows (`as-permission-derived-config.ts:76-220`) — `DashboardConfig` dot-path ← `DashboardUserAuth` reader; a reader returning `undefined` leaves the flag out:

```text
widgetsPanel.editMode.enabled                     ← dashboards.toggle_edit_mode
widgetsPanel.editMode.renameWidget.enabled        ← widgets.rename
widgetsPanel.editMode.deleteWidget.enabled        ← widgets.delete
widgetsPanel.editMode.duplicateWidget.enabled     ← allGranted(widgets.duplicate, widgets.create)
widgetsPanel.actions.downloadCsv.enabled          ← widgets.export_csv
widgetsPanel.actions.downloadExcel.enabled        ← widgets.export_csv
filtersPanel.actions.addFilter.enabled            ← dashboards.filters.create
filtersPanel.actions.editFilter.enabled           ← () => true
filtersPanel.actions.editFilter.ranking.visible   ← dashboards.filters.modify_type
filtersPanel.actions.addFilter.ranking.visible    ← dashboards.filters.modify_type
filtersPanel.actions.deleteFilter.enabled         ← inverted(widgets.widgetViewOnly)
filtersPanel.actions.reorderFilters.enabled       ← inverted(widgets.widgetViewOnly)
filtersPanel.actions.lockFilter.enabled           ← allGranted(dashboards.filters.advanced, dashboards.toggle_edit_mode)
filtersPanel.actions.addFilter.multiSelect.visible  ← dashboards.filters.modify_type
filtersPanel.actions.editFilter.multiSelect.visible ← dashboards.filters.modify_type
filtersPanel.actions.toggleFilter.visible         ← dashboards.filters.on_off
filtersPanel.actions.expandFilter.visible         ← dashboards.filters.toggle_expansion
```

## How it connects

- `getDashboardModel` is the single loader behind `useGetDashboardModel`, `useDashboardModel` ([dashboard-model-reducer](./dashboard-model-reducer.md)) and `DashboardById` ([dashboard-components](./dashboard-components.md)); `Dashboard` renders a model through `toDashboardProps` (`packages/sdk-ui/src/domains/dashboarding/dashboard.tsx:63`, `dashboard-by-id.tsx:82`, `components/jtd-dashboard.tsx:96`).
- Filters are rebuilt from JAQL by `createFilterFromJaql` and relations by `convertFilterRelationsModelToRelationRules` + `combineFiltersAndRelations` ([filter relations](../sdk-data/filter-relations.md)); the reverse path `filterToFilterDto` feeds `translateFiltersAndRelationsToDto` ([dashboard-model-reducer](./dashboard-model-reducer.md)).
- `widgetsOptions[id]` is the dashboard-level home for common-filter mode, JTD config and a raw-DTO snapshot (`partialDtoOptions`) — consumed by [common-filters](./common-filters.md), [jump-to-dashboard](./jump-to-dashboard.md) and the persist middleware. `filterWidgetOptions` (`{ filterId: string; filterIds?: Array<string | null> }`, `dashboard-model/types.ts:152-160` — `filterIds[i]` links the dimension at `i` of a filter widget with `dimensions`, `filterId` stays the first's) is never produced here; the composed dashboard writes it at runtime through a `widgetOptions/set` dispatch (`packages/sdk-ui/src/domains/dashboarding/use-composed-dashboard.tsx:438-443`).
- `withDashboardWidgetContext` is the model → DTO write path used by `ADD_WIDGET` persistence (see [persistence-manager](./persistence-manager.md)) to re-attach `widgetsOptions[id]` and `config.tabbers[id]` to a freshly translated `WidgetDto`.
- `withoutUndefinedDerivedFlags` is applied to developer props in `dashboard-by-id.tsx:95`, so the merge order is `code defaults → permission-derived → props`.

## Invariants and traps

1. `styleOptions` is lossy both ways: `fromDashboardDto` reads only the palette (`dashboard-model-translator.ts:92-94`); `backgroundColor` / divider fields of `DashboardStyleOptions` never come from the DTO.
2. `translateLayout` reads `subcell.elements[0]` only and rescales subcell widths to fill 100 % when their sum is below 100 (`translate-dashboard-utils.ts:82-95`); `layoutToLayoutDto` re-adds defaults `height '500px'`, `maxWidth 2048`, `MIN_COLUMN_WIDTH`, `MIN_ROW_HEIGHT`, `MAX_ROW_HEIGHT` and drops `WidgetsPanelCell.hidden` (`translate-dashboard-dto-utils.ts:218-240`). A round-trip is not byte-identical.
3. A members filter stored as `{ all: true }` becomes a select-all _exclude_ (`excludeMembers: true`, empty list) via `asFilterWidgetSelectAll` (`translate-dashboard-utils.ts:121`, `:129`), and only that shape is written back as `{ all: true, multiSelection }` (`translate-dashboard-dto-utils.ts:127-131`). Deactivated members are re-appended after active members — original order is lost (`:155-168`). For an exclude filter with a background filter the translation is the query form, an `and` that opens with the selection, so the members are written into that first part (`findExcludeSelection`, `:113`) and not into the clause.
4. `getFilterBaseDto` serialises with `disabled: false` forced into the JAQL and moves `disabled` to the DTO top level (`translate-dashboard-dto-utils.ts:86-106`); it writes `table`/`column` only for a non-calculated attribute with a string `expression` (`getColumnReference`, `:76`): a calculated-dimension filter, leveled or not, and a pass-through filter with no expression are saved with no `table`/`column`, as Fusion stores them; do not read `jaql.filter` to learn whether a dashboard filter is off. The tile expand state round-trips as `jaql.collapsed` ↔ the internal `config.collapsed` (read by `createFilterFromJaql`, written only when set). Filter tiles read and update `config.collapsed` (`packages/sdk-ui/src/domains/filters/shared/filter-tile-collapsed.ts`), `useSynchronizedFilter` carries it over filters that editors rebuild, `areFiltersEqual` ignores it and `MembersFilter.name` leaves it out, so expanding a tile saves the dashboard without re-running queries or changing the filter name. `DashboardById` still rebuilds every widget's props on each model change (`packages/sdk-ui/src/domains/dashboarding/dashboard-by-id.tsx:80`); chart data loading only holds because `useSyncedData` keeps a query-equivalent data source, data options, filters and highlights (`packages/sdk-ui/src/domains/visualizations/components/chart/helpers/use-synced-data.ts`), so a widget that loads data on prop identity re-queries on every tile expand.
5. Fusion stores one relations group per `filterRelations[]` entry; `extractDashboardFilters` ANDs all entries and collapses trivial single-node groups to a flat `Filter[]` (`translate-dashboard-utils.ts:169-187`). Callers must keep accepting `Filter[] | FilterRelations`.
6. `translateWidgetsOptions` always sets `forceApplyBackgroundFilters: true` and snapshots `options`, unsupported `style` fields, and `metadata.panels` without `filters` together with the DTO `type` they belong to (every widget, no type list), into `partialDtoOptions` through `panelsSnapshotOf` (`:453-457`, `types.ts:124-145`). `withSpecificWidgetOptions` spreads the `options` snapshot _under_ the rebuilt DTO because the server replaces whole objects on PATCH (`:634-636`), but layers the `style` snapshot _over_ the rebuilt style through `applyPartialDtoStyle` (`:693`). That snapshot holds only fields the widget model does not capture (axis `inactive` / `ticks` / `labels.rotation`, indicator `inactive` flags, pie `navigator`, …), so a field added to `extractUnsupportedStyleOptions` must never be one the model derives, or a stale snapshot will override it. The `panels` snapshot is overlaid by `withSavedPanels` (`:655-660`) only on a DTO of the same widget type, aliases resolved through `widgetKeyOfFusionType` (`widget-identity/descriptors.ts:45`: `pivot` and `pivot2` are one type; plugin and add-on types compare as written), otherwise the DTO is written as rebuilt; and it runs before pivot JTD stamps `instanceid`s (`:669`), so JTD targets keep the saved ids (pivot JTD prefers an enabled item and falls back to a disabled one, `dimensionToPivotDimId`, `jtd-config-transformers.ts:231`). The panel, item, member-colour and date-mask merge rules — one rule for every widget type, **the snapshot never owns what the model owns** — live in the `withSavedPanels` TSDoc ([with-saved-panels.ts](../../packages/sdk-ui/src/domains/dashboarding/dashboard-model/with-saved-panels.ts)). A pivot DTO then has its `field` numbered again over the merged panels through `withPivotFieldNumbering` (`:661-666`, [to-widget-dto-panels.ts](../../packages/sdk-ui/src/domains/widgets/widget-model/widget-model-translator/to-widget-dto-panels.ts)): Fusion numbers `field` across rows, then columns, then values, disabled items counted, and drops a sort whose `jaql.sortDetails.field` no longer names an item, so a restored disabled item would otherwise cost the pivot its sort. The pass is idempotent and re-points the sort reference of every item it numbered before (a restored disabled item arrives without `field`, so its reference is left as Fusion saved it), so a pivot written without a snapshot passes through unchanged. After `ADD_WIDGET` the new widget's `partialDtoOptions` holds the written DTO's `panels` and `type` (see [dashboard model reducer](./dashboard-model-reducer.md)). A custom widget added without such a snapshot gets one built from the slots its registered type declares — one empty panel per declared name, in declared order — and its data options completed through the type's mapping, every declared slot's key written as a list (`with-declared-slots.ts`), so a plugin widget created in the SDK is written with every declared panel, under the declared name, like one loaded from a dashboard. Loading a custom widget does not go through the mapping: `createDataOptionsFromPanels` (`translate-widget-data-options.ts:366`) reads each saved panel as a list under `camelCase(panel.name)`, which is why the write completes slots through the mapping (so a type with its own mapping keeps owning its keys) but writes each slot's key as the list loading would read back. A duplicate (which carries the source's snapshot), an unregistered plugin, a type without a data panel or with one that declares no slot, and every built-in widget are written as before. Disabled widget filters (the `filters` panel) are still lost. `toDashboardCode` and `translateWidgetsOptionsToJSON` drop `panels` and `type`, and the widget entries left empty (`withoutSavedPanelsInAll`, `without-saved-panels.ts:40`, type-only imports so the `analytics-composer/node` entry does not pull in the overlay); the model keeps the snapshot.
7. `useLegacyApiVersion` is deprecated and skips widgets/palette/WAT handling entirely (`get-dashboard-model.ts:191-197`); `userAuth` already arrives through `expand=userAuth` with a legacy fallback.
8. `asPermissionDerivedConfig` emits a value for every row whose permission is present and never emits `widgetsPanel.editMode.isEditing` (`as-permission-derived-config.ts:233-235`) — its presence hands edit state to the host. Absent `userAuth` derives nothing (`:241-243`), so permissive code defaults survive.
9. `getDashboardModels` mutates `dashboard.style` in place while resolving palettes (`get-dashboard-models.ts:75`) — the DTO array returned by `RestApi.getDashboards` is not reusable afterwards.
10. `useGetDashboardModelInternal` reloads only when `dashboardOid`, `sharedMode` or `adminAccess` change (`use-get-dashboard-model.ts:144`); flipping `includeWidgets` alone does not refetch.

## Related

- [Dashboard model reducer](./dashboard-model-reducer.md) - stateful hook over this model and the DTO write path
- [Dashboard persistence manager](./persistence-manager.md) - composition-layer façade over the reducer
- [Dashboard components](./dashboard-components.md) - `Dashboard` / `DashboardById` consumers of `toDashboardProps`
- [Common filters](./common-filters.md) - consumer of `widgetsOptions[id].filtersOptions`
- [Jump to dashboard](./jump-to-dashboard.md) - consumer of `widgetsOptions[id].jtdConfig`
- [Filters](../sdk-data/filters.md) - `createFilterFromJaql`, `filterFactory` used to rebuild filters
- [Filter relations](../sdk-data/filter-relations.md) - model ↔ rules converters used by `extractDashboardFilters`
