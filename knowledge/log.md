# Log

## 2026-11-09

- **Fix**: `CustomWidget` builds its body props through `toCustomBodyProps` (`custom-body-props.ts`); re-anchored the `visualizationState/changed` adapter (`custom-widget.tsx:64`) in [widget actions](./sdk-ui-dashboarding/widget-actions.md) and [persistence manager](./sdk-ui-dashboarding/persistence-manager.md).

## 2026-11-06

- **Fix**: the registry root is described as stable, changing only when new definitions or plugins re-create the registry (the persistence manager is then re-created, as before). Re-anchored the shifted `use-dashboard-persistence.ts` lines. Recorded in [persistence manager](./sdk-ui-dashboarding/persistence-manager.md) and [overview](./sdk-ui-dashboarding/overview.md); anchors only in [dashboard model reducer](./sdk-ui-dashboarding/dashboard-model-reducer.md).
- **Fix**: the registry provider keys its view on a `{ registry, version }` snapshot, so a registry re-created on new definitions or plugins always gives readers a new view after its deferred update, even when its version equals the previous registry's. Recorded in [widget actions](./sdk-ui-dashboarding/widget-actions.md).
- **Update**: the registry provider defers the view update to a microtask after a change: several changes in one tick give one re-render, a registration during render (the `useCustomWidgets` guide's pattern since 2.4.0) no longer sets the provider's state while another component renders, and an update pending at unmount is dropped. Registering during render and in an effect both work. Recorded in [widget actions](./sdk-ui-dashboarding/widget-actions.md).
- **Fix**: the widget definition registry provider gives two contexts: the view (`useWidgetDefinitionRegistry`, changes with the registry's contents) and the stable root (`useWidgetDefinitionRegistryRoot`, `WidgetDefinitionRegistryRootContext`). `useDashboardPersistence` takes the root, so a registration no longer re-creates the persistence manager and drops a pending widget save; the writers (`useCustomWidgets`, `CustomWidgetsProviderAdapter`) take it too and are not re-rendered by a registration. The Angular `CustomWidgetsService` emits a new map per change, so a registration after mount reaches the registry. Re-anchored `use-dashboard-persistence.ts` lines. Recorded in [persistence manager](./sdk-ui-dashboarding/persistence-manager.md), [overview](./sdk-ui-dashboarding/overview.md) and [widget actions](./sdk-ui-dashboarding/widget-actions.md); anchors only in [dashboard model reducer](./sdk-ui-dashboarding/dashboard-model-reducer.md).
- **Fix**: re-anchored `isAutoHeightEnabled` (`utils.ts:199`) in [dashboard components](./sdk-ui-dashboarding/dashboard-components.md) and recorded the filter-widget auto-height rule (Time Frame chips only).
- **Fix**: `CustomWidgetsProviderAdapter` keeps the legacy tier equal to the current map: a map change touches only added, changed or removed keys, and everything is cleared only on unmount, so a new map (the Vue `useCustomWidgets`) or a StrictMode remount no longer drops widgets; legacy widgets keep their Duplicate, renaming and cross-filter abilities, see [widget actions](./sdk-ui-dashboarding/widget-actions.md).
- **Update**: the widget definition registry context value now changes on every change to the registry's contents (plugin, legacy or late registration, unregistration; a registration that changes nothing keeps it), so a legacy widget the Angular/Vue adapter or `useCustomWidgets` registers in an effect gets its Duplicate item, renaming and cross-filter handlers at once. Downloads staying for unregistered plugins is recorded as deliberate. Recorded in [widget actions](./sdk-ui-dashboarding/widget-actions.md).
- **Update**: an unregistered plugin, or a custom key resolved with no registry, now gets `UNKNOWN_WIDGET_ABILITIES` (the one default, `abilitiesOfMetadata`) instead of `PLUGIN_ABILITY_DEFAULTS`: no Duplicate item, no renaming, no cross-filter handlers (the selection reaches it as filters); it keeps `data: 'query'` and so the download flag. Registering it (`definitions`) brings the plugin defaults back. `CustomWidget` takes its default size from the plugin's declared abilities, so the tabber defaults to Fusion's 512×32. Recorded in [widget actions](./sdk-ui-dashboarding/widget-actions.md) and [common filters](./sdk-ui-dashboarding/common-filters.md); re-anchored `custom-widget.tsx` there and in [persistence manager](./sdk-ui-dashboarding/persistence-manager.md).

## 2026-11-05

- **Update**: loading skeletons resolve through `widgetMetadataOfKey` / `widgetMetadataOfAnyKey` and `loadingSkeletonOf`; `manifestByChartType`, `getChartSkeletonVariant` and `loadingSkeletonOfKey` are gone, and `asSisenseComponent` is generic over the props its skeleton function reads. Re-anchored `widgetKeyOfFusionType` in [dashboard model](./sdk-ui-dashboarding/dashboard-model.md).
- **Update**: widget-type facts resolve through one lookup, `widgetMetadataOfKey` (`widget-identity/widget-metadata-lookup.ts`): built-in keys and the tabber read their manifest, other `custom:` keys the registry. The tabber has a React-free manifest (`TABBER_WIDGET`, `custom:tabber-buttons`) beside `BUILT_IN_WIDGETS`, which stays at 24 keys; `OFFICIAL_PLUGIN_WIDGETS` and `TABBER_FUSION_TYPE` are projected from it. The descriptor table and `descriptorByChartType` are gone; `widgetKeyOfFusionType` reads the manifests. The registry type the dashboarding helpers take is now `WidgetMetadataLookup`. Re-anchored `widgetKeyOfFusionType` in [dashboard model](./sdk-ui-dashboarding/dashboard-model.md); wording only in [common filters](./sdk-ui-dashboarding/common-filters.md) and [persistence manager](./sdk-ui-dashboarding/persistence-manager.md).
- **Fix**: charts no longer re-run their queries when a filter tile expands: `useSyncedData` keeps the previous data source, data options, filters and highlights while they make the same query, because `DashboardById` rebuilds all widget props on every model change. Recorded in [dashboard model](./sdk-ui-dashboarding/dashboard-model.md).
- **Fix**: cross-filtering keeps the filter tile expand state: `createCommonFilter` carries the existing filter's `collapsed`. Recorded in [common filters](./sdk-ui-dashboarding/common-filters.md).
- **Fix**: filter tiles keep their expand state in the internal `BaseFilterConfig.collapsed`, which round-trips with Fusion's `jaql.collapsed`; the query comparator ignores it and `MembersFilter.name` leaves it out. Recorded why `MembersFilter.name` hashes its config. Re-anchored the shifted `interfaces.ts`, `translate-dashboard-utils.ts` and `translate-dashboard-dto-utils.ts` lines. Filter factories leave `collapsed` out of the compose code, like `guid`; re-anchored the stale `compose-code-utils.ts` lines. Recorded in [filters](./sdk-data/filters.md), [compose code](./sdk-data/compose-code.md), [dashboard model](./sdk-ui-dashboarding/dashboard-model.md) and [jump to dashboard](./sdk-ui-dashboarding/jump-to-dashboard.md).

## 2026-11-04

- **Creation**: a figure that a dashboard narrative links to its source widget becomes interactive inside `Dashboard`: `DashboardContainer` builds the answers with `useDashboardWidgetLinks` (title of a visible, non-narrative widget; reveal on click) and sets them on narrative widgets with `withNarrativeWidgetLinks`; both layouts mark each cell with `data-widget-id` (`ContentPanel`'s `Subcell` is now positioned); the new @sisenseInternal `revealWidget(element, { color })` scrolls a widget to the centre and highlights it with a ring and a tint on its own pseudo-elements. Re-anchored the shifted `dashboard-container.tsx`, `content-panel.tsx` and `editable-layout.tsx` lines in [dashboard components](./sdk-ui-dashboarding/dashboard-components.md), [dashboard header](./sdk-ui-dashboarding/dashboard-header.md) and [editable layout](./sdk-ui-dashboarding/editable-layout.md). Recorded in [linked narrative figures and widget reveal](./sdk-ui-dashboarding/widget-reveal.md).

## 2026-11-03

- **Fix**: re-anchored `sisense-context-provider.tsx` in [dashboard module](./sdk-ui-dashboarding/dashboard-module.md) (`modulesWithDefaults` `:155-158`, `<ModuleProvider>` `:180`); the provider now renders `PluginRegistryMount` (the widget definition registry around `PluginProvider`, plugins validated once) inside its error boundary, which shifted the lines.
- **Fix**: `CustomSuperJSON` now registers `DimensionalCalculatedAttribute` and `EmptyFilter`, the two concrete sdk-data classes it was missing, and rebuilds a calculated dimension inside a filter or a calculated-measure context. sdk-data exports a new `isEmptyFilter` guard. A test now fails when sdk-data gains a serializable class with no fixture. `DimensionalAttribute`, `DimensionalLevelAttribute` and `DimensionalCalculatedAttribute` now write `panel`, `indexed` and `merged` in `serialize()` when set, so a pivot-column attribute keeps its panel through a round trip. Recorded the registration steps for new element classes in [core elements](./sdk-data/core-elements.md) (invariant 3); re-anchored the guards range in [filters](./sdk-data/filters.md).

## 2026-11-02

- **Update**: shortened invariant 6 of [dashboard model](./sdk-ui-dashboarding/dashboard-model.md) to the cross-file contracts; the panel, item and member-colour merge rules now live only in the `withSavedPanels` TSDoc, linked from the doc. Re-anchored the shifted `with-saved-panels.ts` and `without-saved-panels.ts` symbols.
- **Fix**: `addWidget` is server-confirmed, not optimistic, and `updateWidget` issues its PATCH without awaiting it before the reducer applies the update; the only optimistic apply is the composition widget list's. Recorded in [persistence manager](./sdk-ui-dashboarding/persistence-manager.md) (trap 1) and [widget actions](./sdk-ui-dashboarding/widget-actions.md) (trap 5).
- **Fix**: re-anchored `jtd-config-transformers.ts` in [jump to dashboard](./sdk-ui-dashboarding/jump-to-dashboard.md) (`mapTargetsToArrayTargets :398`, `PivotDimId` built at `:258` / `:273`, common transform `:78-101`).
- **Update**: `withoutSavedPanels` and `withoutSavedPanelsInAll` moved from `with-saved-panels.ts` to `without-saved-panels.ts`, which has type-only imports, so code generation and the NLQ translator (`analytics-composer/node` entry) no longer pull in the widget registry, all built-in manifests and the colour utilities through the overlay. Recorded in [dashboard model](./sdk-ui-dashboarding/dashboard-model.md) (invariant 6).
- **Fix**: re-anchored after the rebase onto the per-family persistence strategies: the `persistence-manager.ts` / `persistence/types.ts` rows in [persistence manager](./sdk-ui-dashboarding/persistence-manager.md) and [widget actions](./sdk-ui-dashboarding/widget-actions.md), and the shifted `translate-dashboard-utils.ts`, `with-saved-panels.ts` and `translate-dashboard-dto-utils.ts` lines in [dashboard model](./sdk-ui-dashboarding/dashboard-model.md).
- **Update**: pivot JTD on write (`dimensionToPivotDimId`) resolves a target dimension to an enabled panel item first (in any panel when no location is given) and falls back to a disabled one, instead of enabled items only, so a JTD target saved on a disabled item, which loading reads, is no longer dropped from a rebuilt widget (Duplicate, `ADD_WIDGET`). Recorded in [dashboard model](./sdk-ui-dashboarding/dashboard-model.md) (invariant 6).

## 2026-10-31

- **Fix**: `Dashboard` renders when `localStorage` is blocked, such as in an iframe sandboxed without `allow-same-origin`. `useFiltersPanelCollapsedState` reads storage once on mount and only with `persistCollapsedStateToLocalStorage` on; a read that throws falls back to `initialState`; a write that throws keeps the new in-memory state without persisting it. The first storage failure logs one warning per session. Re-anchored the shifted hook lines and removed the "reads `localStorage` during render" note. Recorded in [widget actions](./sdk-ui-dashboarding/widget-actions.md), [dashboard components](./sdk-ui-dashboarding/dashboard-components.md) and [overview](./sdk-ui-dashboarding/overview.md).

## 2026-10-30

- **Update**: a saved disabled item keeps its place in the saved panels overlay instead of moving to the end of its panel: it goes right after the written item matched to the nearest saved item before it, or first when no saved item before it was matched, as a copy made by Fusion keeps it. Pivot JTD target resolution (`dimensionToPivotDimId`) skips disabled items, so a disabled item kept before the target never wins. Re-anchored the shifted `translate-dashboard-utils.ts` and `with-saved-panels.ts` lines. Recorded in [dashboard model](./sdk-ui-dashboarding/dashboard-model.md) (invariant 6).
- **Fix**: re-anchored the action table, header rows and traps of [dashboard model reducer](./sdk-ui-dashboarding/dashboard-model-reducer.md) (reducer `types.ts`, `use-dashboard-model-reducer.ts` and middleware lines had gone stale with the tag clean-up), the `withSharedFormulas` range and the `translate-dashboard-utils.ts` / `with-saved-panels.ts` symbols in [dashboard model](./sdk-ui-dashboarding/dashboard-model.md), and the middleware branches anchor in [persistence manager](./sdk-ui-dashboarding/persistence-manager.md) trap 3.
- **Update**: the saved panels overlay carries no item key the writer writes on any item of the widget (pivot `field` numbering stays the writer's, so a copy keeps its sort by measure), matches a written panel to the first saved panel with its exact name before the last one with its camelCase key, and keeps a drilled root's saved member colours. After `ADD_WIDGET` the new widget's `partialDtoOptions` holds the written DTO's `panels` and `type` (`panelsSnapshotOf`, `withPanelsSnapshotOf`), so a copy of a copy overlays its own panels. A writer-owned key is also dropped from every drill level of saved items written as saved (disabled items, unemitted panels), so a pivot keeps one `field` numbering. Generated code and the NLQ dashboard JSON drop widget entries that only held the snapshot (`withoutSavedPanelsInAll`). Re-anchored the shifted middleware and `translate-dashboard-utils.ts` lines in [persistence manager](./sdk-ui-dashboarding/persistence-manager.md), [dashboard components](./sdk-ui-dashboarding/dashboard-components.md) and [jump to dashboard](./sdk-ui-dashboarding/jump-to-dashboard.md). Recorded in [dashboard model](./sdk-ui-dashboarding/dashboard-model.md) (invariant 6) and [dashboard model reducer](./sdk-ui-dashboarding/dashboard-model-reducer.md).
- **Update**: the `ADD_WIDGET` result and `DashboardPersistenceManager.addWidget` also return `widgetDto` (@sisenseInternal), the DTO the persist middleware wrote, with the saved panels overlaid and the server's oid, so a host need not rebuild it. Re-anchored the shifted `persistence-manager.ts`, `persistence/types.ts`, reducer `types.ts` and middleware lines in [overview](./sdk-ui-dashboarding/overview.md), [dashboard components](./sdk-ui-dashboarding/dashboard-components.md), [widget actions](./sdk-ui-dashboarding/widget-actions.md) and [dashboard model reducer](./sdk-ui-dashboarding/dashboard-model-reducer.md). Recorded in [persistence manager](./sdk-ui-dashboarding/persistence-manager.md).
- **Update**: a rebuilt widget (Duplicate, `ADD_WIDGET`) keeps what the widget model does not hold. `translateWidgetsOptions` also snapshots `metadata.panels` without `filters` into `partialDtoOptions.panels`, for every widget, and `withSpecificWidgetOptions` overlays it through the new `withSavedPanels` before pivot JTD stamps `instanceid`s, with one rule for every widget type and only on a DTO of the snapshot's own widget type (aliases such as `pivot` / `pivot2` resolved by the new `widgetKeyOfFusionType`): disabled items, `instanceid` / `field` / `handlers`, the drill chain, member colour flags, the saved panel names (a plugin's `break by` is no longer renamed to `breakBy`) and saved panels the writer does not emit, written whole unless loading read their items into another slot. The writer still owns the panel list and order, the enabled items, their order and every key it writes. Generated dashboard code and the NLQ dashboard JSON leave the snapshot out. Re-anchored the shifted `translate-dashboard-utils.ts` and `types.ts` lines in [jump to dashboard](./sdk-ui-dashboarding/jump-to-dashboard.md). Recorded in [dashboard model](./sdk-ui-dashboarding/dashboard-model.md) (invariant 6).

## 2026-10-29

- **Update**: `useWidgetUpdatesPersistence` wires widgets through per-family persistence strategies instead of an early-return chain. `WIDGET_PERSISTENCE_STRATEGIES` (`hooks/widget-persistence-strategies/`) is a partial map keyed by `widgetType`: the chart strategy wires the navigator scroller when `styleOptions.navigator` exists and the column widths of a resizable table, the custom strategy wires `onChange` for `visualizationState/changed`; each strategy also owns its optimistic apply, and pivot, text, filter and narrative persist nothing. One behaviour change: a table chart with a navigator now persists its column widths too (before, the navigator branch returned first). Re-anchored the shifted `use-widget-updates-persistence.ts` lines. Recorded in [persistence manager](./sdk-ui-dashboarding/persistence-manager.md) and [widget actions](./sdk-ui-dashboarding/widget-actions.md); anchor only in [overview](./sdk-ui-dashboarding/overview.md).
- **Update**: re-anchored the `file:line` references the tag clean-up shifted in the sdk-ui dashboarding docs, and dropped the "tagged `@internal`" notes on symbols no entry exports (they no longer carry the tag). Recorded in [common filters](./sdk-ui-dashboarding/common-filters.md), [convert a filter into a widget](./sdk-ui-dashboarding/convert-filter-to-widget.md), [editable layout](./sdk-ui-dashboarding/editable-layout.md), [jump to dashboard](./sdk-ui-dashboarding/jump-to-dashboard.md), [widget actions](./sdk-ui-dashboarding/widget-actions.md) and [dashboard module](./sdk-ui-dashboarding/dashboard-module.md).
- **Update**: sdk-ui release tags now go only on what a package entry exports: every export carries the tags of its entries (stable exports get the new `@public`, `analytics-composer` exports `@sisenseInternal`), code no entry exports carries none, and `yarn public-api-check` checks every `package.json` entry. Recorded in [architecture overview](./architecture/overview.md).
- **Update**: cross-filtering reads the widget's declared abilities instead of widget types. `useCommonFilters` resolves them through `useWidgetDefinitionRegistry()` (it now throws outside a `WidgetDefinitionRegistryProvider`) and passes `{ key, abilities }` to `prepareCommonFiltersConnectionProps`: `data: 'none'` widgets are left untouched (text, narrative, now also the tabber and plugins declaring it), `highlights: false` forces filter mode (replaces the table special case), and each selection handler exists only for the interaction the widget declares (table, indicator, scatter map, area map and KPI lose handlers their renderers never call). A plugin declaring `data: 'members'` keeps the query path. The selection strategies are chosen by `WidgetKey`, generic for every `custom:` key. Re-anchored the shifted `use-common-filters.tsx`, `common-filters-connector.tsx` and `selection-utils.ts` lines. Recorded in [common filters](./sdk-ui-dashboarding/common-filters.md).
- **Fix**: a filter converted into a widget no longer gets the generic row size. Its row was stored with 500 px height, 60–1500 height limits and 128 minimum width, several times taller than a filter widget made any other way (64 high, 64–512, at least 200 wide); `withWidgetPrependedToPanelLayout` now takes an optional cell size and `useConvertFilterToWidget` passes `FILTER_WIDGET_CELL_SIZE`. Re-anchored the shifted `utils.ts` and `use-convert-filter-to-widget.ts` lines in [convert filter to widget](./sdk-ui-dashboarding/convert-filter-to-widget.md) and [dashboard header](./sdk-ui-dashboarding/dashboard-header.md).
- **Update**: Jump To Dashboard decides where it works at run time from widget abilities instead of a hand-kept list. `canJumpToDashboard(widgetProps, navigateType)`, in the new `can-jump-to-dashboard.ts`, replaces `JTD_APPLICABLE_WIDGET_KEYS`, `isJtdApplicableWidgetKey` and `isJtdApplicableWidget`: no custom widgets yet (a temporary limit of the feature), and `abilitiesOf` says the widget emits the trigger of the config's mode (`JTD_TRIGGER_INTERACTIONS`: data-point click or widget click for click, data-point context menu for right-click). It gates click and right-click handling, the pointer cursor and the header icon; `addJtdIconToHeader` now takes the trigger method. Table widgets no longer get the JTD icon or cursor, which never worked because tables emit no data-point events, and in right-click mode indicator, scatter map, area map and text no longer get the icon, as they had no working handler there; every other built-in type keeps JTD, and custom widgets (plugins, tabber) still get none. The loading list `JTD_SUPPORTED_WIDGET_KEYS` is unchanged and is now the only thing in `jtd-supported-widget-keys.ts`. Re-anchored the shifted `jtd-supported-widget-keys.ts`, `jtd-widget-transforms.tsx` and `use-jtd.ts` anchors, including the stale `useJtdInternal` anchor in [composed dashboard](./sdk-ui-dashboarding/composed-dashboard.md). Recorded in [jump to dashboard](./sdk-ui-dashboarding/jump-to-dashboard.md).
- **Update**: `DimensionalBaseMeasure.jaql()` aggregates a calculated dimension through a formula (`SUM([CD])`, `DUPCOUNT([CD])`, ...) with the dimension in its context, since the query engine ignores `agg` on one. Recorded in [measures](./sdk-data/measures.md).

## 2026-10-28

- **Update**: `sdk-ui` and `sdk-ui-preact` no longer bundle their own copy of `@sisense/sdk-data`; it is an external, exact-version dependency of both. `ConditionFilterJaql` is now an `@internal` root export of sdk-data, replacing sdk-ui's deep `dist` import. Recorded as invariant 10 in [architecture overview](./architecture/overview.md).
- **Update**: renamed the filter-to-widget action in code after what it does, converting a filter into a widget, and not after its menu caption "Add to dashboard": the folder `convert-filter-to-widget/`, `useConvertFilterToWidget`, `ConvertToWidgetDialog`, the `@internal` flag `filtersPanel.actions.convertToWidget.enabled`, the `ComposedDashboardResult.convertFilterToWidget` field, the menu item id, and the strings `filterTile.convertToWidget.*` (the English caption is unchanged; the dialog's DOM test ids are `convert-to-widget-dialog`, `-header`, `-body`, `-footer`, `-confirm`, `-cancel`). The entries below were written under the former names. Recorded in [convert a filter into a widget](./sdk-ui-dashboarding/convert-filter-to-widget.md).
- **Update**: the "Add to dashboard" action is now offered only while the dashboard is being edited (edit mode enabled, runtime `isEditing`, no `applyChangesAsBatch`), on top of the host flag; confirming the dialog plans again from the current state and asks again if the listed changes no longer apply, and applies nothing when the action was switched off or the filter was linked or removed meanwhile; the tile ⋮ button now takes focus back when its menu closes, so the dialog returns focus to a button that still exists; `toRawDashboardFilter` uses the DTO guard and `asRecord` instead of assertions. Re-anchored the shifted `use-composed-dashboard.tsx` lines and fixed the stale "does not set it yet" sentence. Recorded in [convert a filter into a widget](./sdk-ui-dashboarding/convert-filter-to-widget.md).
- **Update**: the SDK dashboard now offers "Add to dashboard" on the filter tiles (`useAddFilterToDashboard`, run by `useComposedDashboardInternal`, which returns it as the `@internal` `addToDashboard` result field; `Dashboard` passes its tile map to the container and renders its confirmation dialog). The conversion is optimistic: it prepares everything first (a failure there applies nothing and is logged), then rewrites the filter in place, then adds the widget at the top of the layout, with no await and no rollback. Added the adapter `toRawDashboardFilter` (a dashboard filter → the stored filter the planner reads; a primary include-all filter stays unknown), `plannedWidgetToProps` and the layout helper `withWidgetPrependedToPanelLayout`. Recorded in [convert a filter into a widget](./sdk-ui-dashboarding/convert-filter-to-widget.md).
- **Update**: re-anchored the shifted `use-composed-dashboard.tsx` and `dashboard.tsx` lines in [useComposedDashboard](./sdk-ui-dashboarding/composed-dashboard.md), [dashboard components](./sdk-ui-dashboarding/dashboard-components.md), [dashboard header](./sdk-ui-dashboarding/dashboard-header.md), [dashboard module](./sdk-ui-dashboarding/dashboard-module.md), [editable layout](./sdk-ui-dashboarding/editable-layout.md), [widget actions](./sdk-ui-dashboarding/widget-actions.md), [common filters](./sdk-ui-dashboarding/common-filters.md), [jump to dashboard](./sdk-ui-dashboarding/jump-to-dashboard.md), [overview](./sdk-ui-dashboarding/overview.md), [persistence manager](./sdk-ui-dashboarding/persistence-manager.md) and [dashboard model](./sdk-ui-dashboarding/dashboard-model.md).
- **Update**: the dashboard helpers that resolve plugin abilities (`withResolvedWidgetDataSource`, `checkForAutoHeight`, `withOptionallyDisabledAutoHeight`, `getRowHeight`, `isDownloadableWidget`) and the persist middleware take the widget definition registry as a required parameter; only the generic `abilitiesOf*` resolvers keep it optional. Re-anchored `getRowHeight` and `isDownloadableWidget` in [editable layout](./sdk-ui-dashboarding/editable-layout.md) and [widget actions](./sdk-ui-dashboarding/widget-actions.md).
- **Update**: the widget definition registry moved into the widgets domain and always exists. `WidgetDefinitionRegistryProvider` and `useWidgetDefinitionRegistry` (`domains/widgets/widget-definitions/widget-definition-registry-context.tsx`) replace `useOptionalWidgetDefinitionRegistry` and the registry field of `PluginContext`; `PluginProvider` renders the provider with its plugins' definitions, and the hook throws outside it. Download flags no longer have a no-registry case. Recorded in [widget actions](./sdk-ui-dashboarding/widget-actions.md).
- **Update**: a widget without a widget key (props with no widget type, or a chart type with no descriptor such as the composer's `'image'`) resolves through one resolver, `abilitiesOfAnyKey`, to `UNKNOWN_WIDGET_ABILITIES` instead of chart abilities: every yes/no false, `data: 'query'`, the default chart size. Such a widget renders only an error; it now gets no Duplicate item and no renaming, and keeps today's download, data source, drilldown, toggle, auto height and size. The tabber's Fusion type is the `TABBER_FUSION_TYPE` constant next to `OFFICIAL_PLUGIN_WIDGETS`. Re-anchored the shifted `use-tabber.ts` and `persist-dashboard-model-middleware.ts` lines. Recorded in [widget actions](./sdk-ui-dashboarding/widget-actions.md); anchors only in [dashboard components](./sdk-ui-dashboarding/dashboard-components.md), [dashboard model reducer](./sdk-ui-dashboarding/dashboard-model-reducer.md) and [persistence manager](./sdk-ui-dashboarding/persistence-manager.md).

## 2026-10-27

- **Update**: `DashboardContainer` and `FiltersPanel` take an @internal `filterTilePropsMap` (filter guid → tile `config.header`), so the dashboarding layer can add menu items to individual filters panel tiles. Re-anchored the shifted `dashboard-container.tsx` and `types.ts` lines in [dashboard components](./sdk-ui-dashboarding/dashboard-components.md), [dashboard header](./sdk-ui-dashboarding/dashboard-header.md) and [editable layout](./sdk-ui-dashboarding/editable-layout.md).
- **Update**: the filter-to-widget planner no longer handles cascading filters (they yield no plan, so no option is offered), returns one `widget` instead of `widgets[]` with no `replaces` / `references`, reports `unsupported` as its own reason next to `custom`, drops `disabled` from the linked filter, keeps turned-off members whole inside a background clause too, and titles the widget with the filter's own title (no host-supplied naming; `table` and `column` are optional on the planned dimension). Recorded in [convert a filter into a widget](./sdk-ui-dashboarding/convert-filter-to-widget.md).
- **Update**: added the confirmation dialog of the filter-to-widget conversion (`AddToDashboardDialog`, `buildConfirmationText`) and its strings under `filterTile.addToDashboard` in all 13 locale files. Recorded in [convert a filter into a widget](./sdk-ui-dashboarding/convert-filter-to-widget.md).
- **Update**: added the `@internal` `filtersPanel.actions.addToDashboard.enabled` flag, `false` by default and set by the host (it is not derived from permissions). Re-anchored the shifted `constants.ts` line. Recorded in [dashboard components](./sdk-ui-dashboarding/dashboard-components.md).
- **Update**: duplicate reads the new `duplicable` widget ability instead of a `WidgetKey` deny list: filter and narrative declare `false`, every other built-in, the tabber (for now) and plugins by default declare `true`, and a plugin can declare `customWidget.abilities.duplicable`. Re-anchored the shifted `use-duplicate-widget-menu-item.ts` lines. Recorded in [widget actions](./sdk-ui-dashboarding/widget-actions.md) and [persistence manager](./sdk-ui-dashboarding/persistence-manager.md).
- **Update**: renaming reads the new `editableTitle` ability (text declares `false`; every other built-in, the tabber and plugins by default `true`) instead of applying to every widget; the `onChange` wrapper keeps its props-shape guard. The chart-table toggle reads the new `tableView` ability for built-in chart types (`false` for table, indicator, KPI, pivot, text, filter, narrative, the tabber and plugins by default); a chart type without a widget key (such as the composer's `'image'` marker for an unsupported chart type) cannot render and now gets no toggle (before: every unknown type except `'image'` got one); the unused `isImage` guard is removed. Re-anchored the shifted `use-widget-renaming.ts` lines. Recorded in [widget actions](./sdk-ui-dashboarding/widget-actions.md) and [persistence manager](./sdk-ui-dashboarding/persistence-manager.md).

## 2026-10-26

- **Creation**: documented the filter-to-widget classifier and planner (`planFilterConversion`, exported `@sisenseInternal`) and the two-key multi-select write of `toFilterWidgetDtoStyle`. Recorded in [convert a filter into a widget](./sdk-ui-dashboarding/convert-filter-to-widget.md).

## 2026-10-23

- **Update**: the simple dashboard features read the widget's declared abilities instead of checking chart or pivot. Downloads apply to `data: 'query'` widgets (`isDownloadableWidget`); data source on add skips `data: 'none'`; the save fallback is `data === 'none' || (data === 'members' && !widget.dataSource)`; auto height reads `layout.autoHeight`; row height reads `layout.defaultSize`; duplicate is a `WidgetKey` policy list; tabber detection goes through `OFFICIAL_PLUGIN_WIDGETS`. Plugins resolve through the widget definition registry from `useOptionalWidgetDefinitionRegistry`, which returns `undefined` (built-ins only) outside a `PluginProvider`. The tabber now gets no download flag, no data source on add, the dashboard data source on save and a 32 px default row. Re-anchored the shifted `use-composed-dashboard.tsx`, `use-tabber.ts`, `use-duplicate-widget-menu-item.ts`, download hooks, `helpers.ts`, `editable-layout.tsx`, `content-panel.tsx`, `use-dashboard-persistence.ts` and `persist-dashboard-model-middleware.ts` anchors across the dashboarding docs. Recorded in [widget actions](./sdk-ui-dashboarding/widget-actions.md), [composed dashboard](./sdk-ui-dashboarding/composed-dashboard.md), [editable layout](./sdk-ui-dashboarding/editable-layout.md), [dashboard components](./sdk-ui-dashboarding/dashboard-components.md) and [dashboard model reducer](./sdk-ui-dashboarding/dashboard-model-reducer.md); anchors only in [common filters](./sdk-ui-dashboarding/common-filters.md), [jump to dashboard](./sdk-ui-dashboarding/jump-to-dashboard.md), [dashboard module](./sdk-ui-dashboarding/dashboard-module.md), [dashboard model](./sdk-ui-dashboarding/dashboard-model.md), [persistence manager](./sdk-ui-dashboarding/persistence-manager.md) and [overview](./sdk-ui-dashboarding/overview.md).
- **Removed**: the `sdk-ui` and `sdk-shared-ui` UMD bundles (`src/index.umd.ts` and the UMD build scripts). A host that loads Compose SDK as a script builds its own bundles from the package entries; invariant 9 says so for `sdk-ui`. Recorded in [architecture overview](./architecture/overview.md).

## 2026-10-22

- **Update**: `attributeFactory.customFormula`'s `dataType` is now the public `CalculatedAttributeDataType` (`text`, `numeric`, `datetime`); the values and an `isCalculatedAttributeDataType` guard live in `types.ts`. Re-anchored the shifted `types.ts` lines in [core elements](./sdk-data/core-elements.md).

## 2026-10-21

- **Fix**: rebuilding a widget's Fusion `style` (e.g. on duplicate) no longer resets Fusion-only values to defaults. `applyPartialDtoStyle` now layers the unsupported-style snapshot over the rebuilt style, and `extractUnsupportedStyleOptions` holds only fields the model does not capture: it stops snapshotting boxplot `whisker` / `outliers`, pivot grand totals and calendar `view/monthly`, and now snapshots the active indicator `components.*.inactive` and `icon` / `secondaryTitle`, the variant blocks' `subtype` / `skin`, and the pie `navigator`. Recorded in [dashboard model](./sdk-ui-dashboarding/dashboard-model.md).

## 2026-10-20

- **Update**: `attributeFactory.customFormula` takes an optional 4th `dataType`, and a calculated dimension's JAQL carries `datatype` only when known. `createCalculatedAttribute` now builds `attributeFactory.customFormula(...)` compose code and reads an untyped non-aggregating formula in its context as a nested calculated dimension. Re-anchored the shifted `attributes.ts` and `factory.ts` lines. Recorded in [attributes and dimensions](./sdk-data/attributes-and-dimensions.md).
- **Fix**: compose-code strings now escape backslashes before quotes, and the parser unescapes `\\`, so a value ending in a backslash can no longer close its quote and inject factory calls. Re-anchored the shifted `compose-code-utils.ts` lines. Recorded in [compose code](./sdk-data/compose-code.md).

## 2026-10-19

- **Fix**: the JTD pointer cursor is now set through the widget's `onBeforeRender` chain; it used to be a top-level `plotOptions` prop that no renderer reads, so no chart showed it. Non-Highcharts renderers (maps, indicator, KPI, table) still get no JTD cursor. Recorded in [jump to dashboard](./sdk-ui-dashboarding/jump-to-dashboard.md).
- **Fix**: Jump To Dashboard now has two named widget type lists in `jtd-supported-widget-keys.ts`. The loading list `JTD_SUPPORTED_WIDGET_KEYS` is unchanged and mirrors the Fusion Jump to Dashboard add-on. The new run-time list `JTD_APPLICABLE_WIDGET_KEYS` (every built-in chart type plus pivot and text) is read through `isJtdApplicableWidget` by click handling, the pointer cursor and the header icon, which used to keep lists of their own. No widget type loses JTD. Every chart that renders through Highcharts options now gets the pointer cursor in click mode (scatter map, area map, indicator, KPI and table do not), the text widget now gets the JTD icon, and the old cursor list (which named the non-existent chart type `bubble`) is gone. Re-anchored the shifted `use-jtd.ts` and `jtd-widget-transforms.tsx` anchors. Recorded in [jump to dashboard](./sdk-ui-dashboarding/jump-to-dashboard.md).
- **Fix**: `useWidgetUpdatesPersistence` applies the navigator scroller branch only to chart widgets (`isChartWidgetProps`), so a plugin whose own `styleOptions` include `navigator` keeps its `visualizationState/changed` persistence; the optimistic apply now also merges a plugin's `navigator` style key. Re-anchored the shifted `use-widget-updates-persistence.ts` references. Recorded in [persistence manager](./sdk-ui-dashboarding/persistence-manager.md) and [widget actions](./sdk-ui-dashboarding/widget-actions.md).
- **Update**: sdk-data gains `getMeasureCompareId` (`@internal`), the measure counterpart of `getAttributeCompareId`: a base measure is its attribute's compare id plus its aggregation, a calculated measure is its expression plus its sorted context entries, and titles, formats and sort are ignored, so a measure rebuilt from a stored ranking filter (titled with its ranking message) equals the original. Re-anchored the `filter-relations.ts` references, which shifted by the new imports and helper. Recorded in [filter relations](./sdk-data/filter-relations.md).

## 2026-10-16

- **Update**: FilterWidget gains a `'rank'` type (Top / Bottom N by a designer-fixed measure). `isReadableAdoption` now adopts only a `RankingFilter` (or include-all) for `'rank'`, and `'condition'` no longer adopts a `RankingFilter`, which it cannot show and whose next Apply would overwrite. Refreshed the shifted `filter-widget-connector.ts` anchors in the adoption paragraph. Recorded in [common filters](./sdk-ui-dashboarding/common-filters.md).

## 2026-10-14

- **Fix**: the date-measure members and relative-period filters now send a `min`/`max` aggregation in formula form (`formula` + `context`), so the measure keeps its own level and the filter level stays at the top. Before, both shared the aggregation's one `level`, and the server aggregated the filter over the filter-level column. Re-anchored the shifted `filters.ts` anchors. Recorded in [filters](./sdk-data/filters.md).

## 2026-10-12

- **Update**: the two non-public `sdk-ui` API levels are served only by entry points of their own. The barrels moved from `src/public-api/{internal,sisense-internal}.ts` to `src/modules/internal/public-api/internal.ts` (`@sisense/sdk-ui/internal`) and `src/modules/sisense-internal/public-api/sisense-internal.ts` (`@sisense/sdk-ui/sisense-internal`). The package root and the `./query` subpath no longer export either level; the in-company UMD entry re-exports both, so its global is unchanged. `./internal` also re-exports the `query` module's internal tier, for now; per-module internal sub-entries (e.g. `@sisense/sdk-ui/query/internal`) are the long-term plan. Added invariant 9 (each entry exports only its own level, checked by `yarn public-api-check`; the rules for these entries are in the structure guideline, §9), extended invariants 3 and 7, and re-anchored invariant 4, which pointed at a stale `eslint.config.mjs` line. `useDashboardModel` is now also `@sisenseInternal`. Re-anchored the barrel references in the dashboarding docs, plus the shifted `use-dashboard-model.ts` anchors. Recorded in [architecture overview](./architecture/overview.md) and [sdk-ui dashboarding overview](./sdk-ui-dashboarding/overview.md).

## 2026-10-08

- **Update**: `DashboardById` now marks narrative widgets with `withNarrativeRequestOptions({ sharedMode })`, which replaces `withNarrativeSharedMode` and also carries `adminAccess`. Recorded in [dashboard components](./sdk-ui-dashboarding/dashboard-components.md).
- **Update**: the dashboard narrative builder now connects widget filters through `connectWidgetFilters`, like `connectToWidgetProps`. Recorded in [common filters](./sdk-ui-dashboarding/common-filters.md).
- **Fix**: a widget filter that overrides a dashboard filter inside dashboard relations now takes its place in them, as for a plain widget, instead of dropping the dashboard filter's relation — `C OR D` with a widget `D' OR E` gives `(C OR D') AND E`, not `C AND (D' OR E)`. Recorded in [common filters](./sdk-ui-dashboarding/common-filters.md).

## 2026-10-07

- **Fix**: a widget's own filter relations now survive the dashboard filters. `connectToWidgetProps` used to flatten them, so a widget filtered by `A OR B` was queried as `A AND B`; it now gets `C AND (A OR B)` under a dashboard filter `C`. The relation logic of `useConvertFilterRelations` is now the pure `applyFilterRelationsToOtherFilters`, and the shifted `use-common-filters.tsx` and `use-convert-filter-relations.ts` anchors are refreshed. Recorded in [common filters](./sdk-ui-dashboarding/common-filters.md).
- **Update**: re-anchored the dashboarding docs after rebasing onto master. Two behaviour changes from master are now recorded. First, `useWidgetRenaming` wraps custom widgets too, because their `onChange` is now a `CustomWidgetChangeEvent` channel. Second, every `useWidgetUpdatesPersistence` handler chains to the widget's original callback instead of replacing it. Also noted that table widgets keep the merged common-filters options (so `forceApplyBackgroundFilters` applies), and refreshed the shifted `common-filters-connector.tsx`, `use-widget-renaming.ts`, `use-widget-updates-persistence.ts`, `rest-api.ts` and `query-api-dispatcher.ts` anchors. Recorded in [persistence manager](./sdk-ui-dashboarding/persistence-manager.md), [widget actions](./sdk-ui-dashboarding/widget-actions.md) and [common filters](./sdk-ui-dashboarding/common-filters.md).

## 2026-10-05

- **Creation**: extended the bundle to the `sdk-ui` dashboarding domain
  (`packages/sdk-ui/src/domains/dashboarding`) — 11 concept docs plus an overview under
  `sdk-ui-dashboarding/`, covering the `Dashboard` / `DashboardById` components and their config and
  event contracts, `useComposedDashboard`, the dashboard model with its DTO translation, reducer and
  persistence paths, and the per-dashboard features (common filters, editable layout, header,
  jump-to-dashboard, widget actions, the `dashboard` module). Registered in the root index and the
  two coverage sentences. Recorded in [sdk-ui dashboarding overview](./sdk-ui-dashboarding/overview.md).

## 2026-10-02

- **Removed**: the `@internal` `displayName` on `DataSourceInfo`. Data source labels now come only
  from the server data source list, with `title` as the fallback, so a stored copy can't go stale.
  `DataSourceMetadata.displayName` stays. Refreshed the shifted
  `packages/sdk-data/src/interfaces.ts` anchors. Recorded in
  [data model generation](./sdk-data/data-model-generation.md).

## 2026-09-30

- **Update**: `DataSourceInfo` gains an optional `@internal` `displayName`, a user-visible label
  only; `title` stays the identity name for queries, JAQL and matching. `DataSourceMetadata` gains
  a nullable `displayName` read from the data source list. Refreshed the shifted
  `packages/sdk-data/src/interfaces.ts` anchors. Recorded in
  [data model generation](./sdk-data/data-model-generation.md).
- **Fix**: `isDataSourceInfo` lives in `packages/sdk-data/src/utils.ts`, not `interfaces.ts`.
  Recorded in [data model generation](./sdk-data/data-model-generation.md).

## 2026-09-28

- **Update**: renamed the date-measure filters to the `dateMeasure` prefix after review, because they
  only ever apply to a date measure (every builder takes a date level). `filterFactory.measureMembers`,
  `measureDateRelativeFrom` and `measureDateRelativeTo` are now `dateMeasureMembers`,
  `dateMeasureRelativeFrom` and `dateMeasureRelativeTo`, and the `measureDateRelative` alias of `From`
  is removed. Internally `MeasureMembersFilter` / `MeasureRelativeDateFilter` are now
  `DateMeasureMembersFilter` / `DateMeasureRelativeFilter`, their guards follow, and the `filterType`
  values are `date-measure-members` / `date-measure-relative`. Refreshed the shifted anchors.
  Recorded in [filters](./sdk-data/filters.md).

## 2026-09-24

- **Update**: `isDateMeasure` no longer counts a date PART such as week-of-year, which answers an
  ordinal. The PAST shifts, `trend`, `forecast` and `measuredValue` stamp `datatype: 'datetime'` on
  their result when the operand is a date measure, so it renders as a date, and a pivot subtotal
  over such a wrapper reads the operand's aggregation. The factory does not validate what a date
  measure is combined with; that is left to the server, and each builder the server rejects or
  misanswers over a date says what it supports in a `Note:` in its description. Refreshed the shifted `factory.ts` and
  `measures.ts` anchors. A date formula over a date column with no level keeps
  `datatype: 'datetime'`, without a level-keyed mask. Recorded in [measures](./sdk-data/measures.md).

## 2026-09-22

- **Fix**: wording pass over the measure-filter docs and comments, no behaviour change. Invariant 10
  was split into items 10, 11 and 12 (the level argument and write order, the two guards and when
  they are skipped, the compare id and the bucket rule), the bucket sentence now says the measure's
  bucket is dropped and the filter's own is kept, and the `filters.ts` line references were
  refreshed after the comment rewrites moved them.
  Recorded in [filters](./sdk-data/filters.md).

- **Creation**: measure members and relative-period filters. `MeasureMembersFilter` and
  `MeasureRelativeDateFilter` extend the dimension classes so the `filter` block stays one rule and
  only `jaql()` differs, and `filterFactory.measureMembers`, `measureDateRelative`,
  `measureDateRelativeFrom` and `measureDateRelativeTo` build them. The level the filter matches at
  is an explicit argument, not the measure's own operand level, which is the whole design: the
  server answers 200 with zero rows when it is wrong. Extracted the measure-key loop that MeasureFilter
  and MeasureRankingFilter each held a copy of. Added item 10 to Invariants and traps and the two new
  classes to the Entry point table. Both constructors refuse a non-date measure and a level from
  another dimension, through `guardMeasureFilterLevel`, with two new `errors.filter.dateMeasure.*`
  keys in en and uk; the deserialization path passes `skipGuards` so saved filters keep rebuilding.
  The filter level also clears `bucket`, `getFilterCompareId` includes the measure so two measure
  filters on one level no longer merge to one, deserialization rebuilds a saved `backgroundFilter`
  and keeps the relative-period config, and `CustomSuperJSON` gained an entry for each new class.
  Recorded in [filters](./sdk-data/filters.md).

- **Fix**: the measure-filter attribute search decides what to recurse into by TYPE, not by shape.
  A calculated attribute carries a `context` just like a calculated measure, so the old check
  descended into one and answered with an operand inside it instead of the attribute the caller
  named. Guarded with `MetadataTypes.isCalculatedMeasure`, which leaves a calculated attribute to be
  taken as the attribute candidate it is. Extended item 9 and refreshed the shifted `factory.ts`
  anchors. Recorded in [filters](./sdk-data/filters.md).

- **Fix**: measure-filter attribute resolution no longer stops at a nested bare attribute. The
  traversal now reports whether it found a measure/filter operand or only the last-resort bare
  attribute, so a nested formula over a bare attribute is held as a candidate and a real measure
  operand later in the outer context still wins, at any depth. Added item 9 to Invariants and traps
  and refreshed the `factory.ts` anchors the new helper moved.
  Recorded in [filters](./sdk-data/filters.md).

- **Fix**: corrected stale `file:line` anchors this branch had already moved or mis-resolved:
  `logic.and`/`or` and the `relate` flattening helper in
  [filter relations](./sdk-data/filter-relations.md), and `DimensionalMeasureTemplate` and
  `createMeasure` and `DimensionalCalculatedMeasure.jaql()` in [measures](./sdk-data/measures.md).

- **Update**: measure filters accept a date bound. `MeasureFilter` widens to
  `number | string | Date` and converts a `Date` in its constructor through the new module-scope
  `toLocalIsoDateTime`, which emits `yyyy-MM-ddTHH:mm:ss` with no `Z` so the server does not read
  the bound as UTC and shift the day. `DateRangeFilter` keeps its own `toISOString` path
  deliberately. Added the new export to the Entry point table, added item 7 to Invariants and traps,
  and refreshed the stale `file:line` references for `filters.ts` and `factory.ts`.
  The serializer rejects an invalid `Date` with the new `errors.filter.invalidDateValue`
  message rather than serializing `NaN`.
  Recorded in [filters](./sdk-data/filters.md).

## 2026-09-17

- **Update**: measures doc records that `getDateMeasureAttribute` now covers the formula shape as
  well as the aggregation shape. `DimensionalCalculatedMeasure` carries the `datatype` the saved
  jaql stamped, and its `jaql()` sends a date formula as a datetime with a mask. Adds
  `getDateMeasureAggregation`, the single place that says whether a date measure is a `min` or a
  `max`. Refreshed the `file:line` references that moved.
  Recorded in [measures](./sdk-data/measures.md).

- **Update**: `createCalculatedAttribute` builds raw JAQL context entries through
  `createDimensionalElementFromJaql` so calculated-dimension filters keep each column's real data type
  (text/numeric/datetime) and can be rebuilt via `createFilter(instance)`. Recorded in
  [attributes-and-dimensions](./sdk-data/attributes-and-dimensions.md).
- **Update**: measures doc records that `DimensionalBaseMeasure.jaql()` now emits a date mask for a
  date measure, and adds `getDefaultDateMeasureFormat` and `hasDateMeasureLevel` to the entry points.
  `hasDateMeasureLevel` is the shared predicate the jaql, CSV and Excel paths ask, and
  `getDefaultDateMeasureFormat` now keeps a caller's own format on a sub-day level instead of
  clamping it. Refreshed the `file:line` references that moved.
  Recorded in [measures](./sdk-data/measures.md).

- **Fix**: refreshed `file:line` anchors in four docs that were not edited but reference files this
  change moved lines in.
  Recorded in [filters](./sdk-data/filters.md),
  [filter-relations](./sdk-data/filter-relations.md),
  [attributes-and-dimensions](./sdk-data/attributes-and-dimensions.md) and
  [core-elements](./sdk-data/core-elements.md).

- **Update**: measures doc records the datatype-preserving aggregation rule: only `min` and `max`
  keep the aggregated column's datatype. Added `isDateMeasure` and `getDateMeasureAttribute` to the
  entry points and updated the `file:line` references that moved.
  Recorded in [measures](./sdk-data/measures.md).

## 2026-09-11

- **Creation**: OKF knowledge bundle bootstrapped for the `sdk-data` package and monorepo
  architecture — 8 concept docs plus an overview under `sdk-data/`, prescriptive invariants
  under `architecture/`. Maintenance contract installed in `CLAUDE.md` and
  `.claude/rules/okf-knowledge.md`; structural checks in `scripts/check-knowledge.sh`.
  Recorded in [sdk-data overview](./sdk-data/overview.md).
