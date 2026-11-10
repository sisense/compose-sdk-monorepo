---
type: Module
title: Common filters and cross-filtering
description: The hook and pure connectors that push dashboard-level filters into every widget's props, turn widget clicks back into filters, and keep filter widgets, cascading filters and filter relations consistent while doing so.
resource: packages/sdk-ui/src/domains/dashboarding/common-filters
tags: [sdk-ui, dashboarding, module, filters]
---

## Purpose

`useCommonFilters` owns the dashboard's filter state and returns `connectToWidgetProps`, a mapper that gives each widget its share of the common filters (as `filters` or `highlights`), wires click/selection handlers that write selections back, and hands a FilterWidget the filter it edits. It decides each widget's part from the widget's declared abilities (`data`, `interactions`, `highlights`), resolved with `abilitiesOf(widget, registry)` from `useWidgetDefinitionRegistry()` (an unregistered plugin gets `UNKNOWN_WIDGET_ABILITIES`: no interactions, no highlights, so the selection reaches it as filters and it gets no handlers), so it throws outside a `WidgetDefinitionRegistryProvider`. The hook itself is stateful: it holds the filters through `useConvertFilterRelations` and returns `useCallback` mappers that update them. The connector, selection, cascading and filter-widget utilities it calls are pure functions over `Filter[]`, so those rules are testable without React.

## Entry point

| What                   | Where                                                                                                                                                                      |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hook                   | `useCommonFilters` — `packages/sdk-ui/src/domains/dashboarding/common-filters/use-common-filters.tsx:35` (not exported from sdk-ui)                                        |
| Returns                | `{ filters, setFilters, addFilter, connectToWidgetProps }` — `use-common-filters.tsx:190-195`                                                                              |
| Chart/pivot connector  | `prepareCommonFiltersConnectionProps` — `common-filters-connector.tsx:108`; widget input `CrossFilterWidget` — `:55`                                                       |
| FilterWidget connector | `connectFilterWidgetToProps` — `filter-widget-connector.ts:220`; `resolveFilterWidgetFilter` — `:88`                                                                       |
| Date-level exclusion   | `withExcludedDateLevels` — `filter-widget-date-levels.ts:52`                                                                                                               |
| Selection semantics    | `getWidgetSelections` — `selection-utils.ts:307`; `getSelectableWidgetAttributes` — `:363`; `createCommonFiltersOverSelections` — `:504`                                   |
| Cascading bridge       | `withCascadingFiltersConversion` — `cascading-utils.ts:159`; `flattenCascadingFilters` — `:14`; `reassembleCascadingFilters` — `:49`                                       |
| Relations bridge       | `useConvertFilterRelations` — `use-convert-filter-relations.ts:128`                                                                                                        |
| Options types          | `CommonFiltersOptions` — `types.ts:21`, `FiltersIgnoringRules` — `:50`, `CommonFiltersApplyMode` — `:11` (all three public, type-only, via `public-api/public.ts:205-207`) |
| Header item            | `createClearSelectionButtonItem` — `clear-selection-button.tsx:73` (`data-testid="csdk-clear-selection-button"`, `:52`)                                                    |

## Contract

Apply modes (`types.ts:11-14`) and defaults (`common-filters-connector.tsx:41-49`):

```ts
export enum CommonFiltersApplyMode {
  HIGHLIGHT = 'highlight',
  FILTER = 'filter',
}
// defaults: applyMode: HIGHLIGHT, shouldAffectFilters: true, ignoreFilters: { all: false, ids: [] }, forceApplyBackgroundFilters: true
```

Which widgets take part (`connectToWidgetProps`, `use-common-filters.tsx`), read from the widget's abilities:

- `data: 'none'` (text, narrative, the tabber, a plugin declaring it) → returned untouched, the same object (`:63`): the mapper injects no filters, highlights, `onBeforeMenuOpen` or handlers, and props the widget already has stay as they are.
- `data: 'members'` and FilterWidget props → the FilterWidget connector (`:76`). A plugin declaring `'members'` has no filter-widget protocol and takes the query path below.
- Props without `dataOptions` (untyped callers only) → returned untouched (`:124`).
- Every other widget → `prepareCommonFiltersConnectionProps` with `{ key: widgetKeyOf(widget), abilities }`.

In the connector (`common-filters-connector.tsx`), the abilities decide:

- `highlights: false` (table, indicator, KPI, a widget without a widget key, a plugin declaring it) → `normalizeCommonFiltersOptions` (`:80`) forces `applyMode: FILTER` over the caller's option; every other option, `shouldAffectFilters` and `forceApplyBackgroundFilters` included, merges over the defaults.
- A selection source declares any of `dataPointClick`, `dataPointsSelect`, `dataPointContextMenu` (`SELECTION_INTERACTIONS`), has selectable attributes and `shouldAffectFilters` on. Table declares none, so it is never a source.
- Each handler exists only for the event the widget declares: `onDataPointsSelected` for `dataPointsSelect` (`:202`); `onDataPointContextMenu` for `dataPointContextMenu` (`:257`), also when the widget is no source, since the KPI card's cursor, focus and native-menu suppression depend on the prop; `onDataPointClick` for `dataPointClick`, on a source only (`:263`).

The dashboard narrative builder passes built-in chart and pivot widgets with `abilitiesOf(widget)`; built-ins resolve without a registry.

Slice vs highlight (`splitToSliceAndHighlightFilters`, `:304`): in `'highlight'` mode a filter whose attribute is one of the widget's _selectable attributes_ becomes a `highlights` entry, every other filter becomes a `filters` (slice) entry; include-all members filters are dropped from highlights (`:313-318`). In `'filter'` mode everything is a slice filter. Background filters of members filters are always appended as slice filters when `forceApplyBackgroundFilters` is on, bypassing `disabled` and `ignoreFilters` (`:149-152`).

Selection strategies are chosen by `WidgetKey` in `selection-utils.ts`, in one place: a per-type table that is a named exception to the modularity principle (the direction is a selection method on the widget definition). Every `custom:` key (plugins, the tabber) uses the generic strategy; a built-in key without a strategy (table, indicator, KPI, text, narrative, filter, an unknown chart type) selects nothing. Selectable attributes per widget key (`getSelectableWidgetAttributes`, `:365-415`): `category` for cartesian/categorical/boxplot/range; `x`,`y`,`breakByPoint`,`breakByColor` (non-measure) for scatter; `geo` for maps; `date` for calendar heatmap; `rows`+`columns` for pivot; every non-measure column for `custom:` keys. Calculated dimensions are selectable only when the caller passes `includeCalculatedAttributes = true` and never for `treemap`/`sunburst` (`:406-407`).

How a click becomes a filter (`createCommonFiltersOverSelections`, `:506`):

1. Each selection becomes `filterFactory.members(attribute, values.map(String), { guid: existing?.guid, backgroundFilter: existing?.backgroundFilter, collapsed: existing?.collapsed })` (`utils.ts:41-59`) — the guid of a same-attribute filter is reused, so relations keep pointing at it, and its tile keeps its expand state.
2. Selections on an attribute with a `config.locked` filter are discarded (`removeLockedFilters`, `:528`).
3. Unselection (`applyUnselectionRulesToFilter`, `:438`): if the clicked members equal the existing filter's members → the filter is cleared to include-all (`clearMembersFilter`); if `allowPartialUnselection` and the clicked members are a strict subset of the existing members → a filter with the remaining members. Otherwise it is a selection. `isSelection` is true when _any_ selection did not resolve to an unselection (`:494`); then all selections are applied, else only the unselections.
4. Treemap/sunburst select only the clicked level and clear every other level (`getTreemapChartSelections`, `:169`). Pivot takes only data cells that are not totals; with no values it uses the last row/column entry only (`:227-247`).

Handlers registered on the widget (`common-filters-connector.tsx`), each only when declared (see above): `onDataPointClick` (`:264`) applies selections directly, partial unselection off; `onDataPointsSelected` (`:158`) and `onDataPointContextMenu` (`:207`) open menu `MenuIds.WIDGET_POINTS_CROSSFILTERING` (`'widget-points-crossfiltering'`, `infra/contexts/menu-provider/menu-ids.ts:6`) with a title section `MenuSectionIds.CROSSFILTERING_CHART_POINTS_SELECTION` and one action captioned `commonFilter.selectMenuItem` / `commonFilter.unselectMenuItem`. `clearSelection` is set only when an enabled, unlocked, non-include-all members filter exists on a selectable attribute of a source (`:270-288`); `useCommonFilters` turns it into the `WidgetHeaderTargets.ClearSelectionButton` header item (`use-common-filters.tsx:174-177`).

FilterWidget adoption rules (`filter-widget-connector.ts`): the attribute match (`isSameAttribute` = expression + granularity) is authoritative, the stored `widgetsOptions[id].filterWidgetOptions.filterId` guid is a re-validated hint (`:117-123`). Read path adopts a same-attribute filter only if `isReadableAdoption` allows it per `filterType` (`:65-77`: `'range'` → inclusive `DateRangeFilter`, `'period'` → `RelativeDateFilter`, `'rank'` → `RankingFilter`, `'condition'` → non-members that are not a `RankingFilter`, else members; include-all always). Write path: `null` resets the owned filter to include-all under the same guid (`resetLinkedFilterToIncludeAll`, `:177`); a new filter replaces under the linked guid, else claims an own-at-other-level or adoption candidate's guid when `canAdoptFilter` (`:27`) agrees on members-vs-non-members, else is appended with its own guid (`:263-310`). A Rank widget's candidate is always a `RankingFilter` or include-all, so it never claims a Condition filter's guid, and a Condition widget never claims a ranking's. `withExcludedDateLevels` hides granularities already claimed by _other_ filters on the same dimension (`filter-widget-date-levels.ts:23-41`).

Cascading filters are flattened to level filters before any of the above and reassembled on write with `shouldResetFiltersDeeperThanModified: true` (`cascading-utils.ts:170-175`), so changing a level clears every deeper level (`:197-229`); `ignoreFilters.ids` naming a cascading guid expands to its level guids (`:239-254`). A missing original throws `errors.cascadingFilterOriginalNotFound` (`:65`).

## How it connects

- `useComposedDashboardInternal` calls `useCommonFilters` (`use-composed-dashboard.tsx:247`), then maps every widget through `connectToWidgetProps(widget, { ...widgetsOptions[id].filtersOptions, filterWidgetOptions, setFilterWidgetOptions })` and `withExcludedDateLevels` (`:347-362`); the resulting `filters` feed [jump-to-dashboard](./jump-to-dashboard.md) as `dashboardFilters` (`:263`). See [composed-dashboard](./composed-dashboard.md).
- `filterWidgetLinkedIds` (`:387-403`) and FilterWidget deletion cleanup (`:425-453`) reuse `resolveFilterWidgetFilter`, so the panel's read-only tiles and the connector cannot disagree.
- `useConvertFilterRelations` keeps `{ filters, relations }` in one `useSyncedState` (`@beta`) and recomputes relations with `calculateNewRelations` from `@/shared/utils/filter-relations` on every `setFilters`/`addFilter`; `applyRelationsToOtherFilters` (`:223`) wraps the pure `applyFilterRelationsToOtherFilters` (`:56`), which re-applies the dashboard's relation tree to a widget's merged filter list with `shouldReplaceSameAttributeFilters: true`. `connectToWidgetProps` sets a widget's `filters` through `connectWidgetFilters` (`:99`): a widget whose own filters are a `FilterRelations` tree keeps it, ANDed with the dashboard filters it applies — `C` on the dashboard and `A OR B` on the widget give `C AND (A OR B)`; a plain `Filter[]` is merged as before. A widget filter on the attribute of a dashboard filter overrides it (FR1): with dashboard relations it takes that filter's place in them and leaves the widget's tree, as for a plain widget — `C OR D` and `D' OR E` give `(C OR D') AND E`; without them the dashboard filter is dropped and the widget's tree stays whole — `C AND (D' OR E)`. The dashboard narrative builder (`packages/sdk-ui/src/domains/narrative/core/get-narrative-from-dashboard.ts`) connects each built-in chart and pivot widget the same way (`:98`), so a narrative queries what the dashboard shows. The tree model itself is [filter relations](../sdk-data/filter-relations.md).
- Per-widget `filtersOptions` live in `SpecificWidgetOptions` ([dashboard-model](./dashboard-model.md), `dashboard-model/types.ts:119`); the filters panel UI is in [dashboard-components](./dashboard-components.md).
- Merging everywhere uses sdk-data `mergeFilters` (`filter-relations.ts:855`): target wins per compare id, source order kept.

## Invariants and traps

1. Filter identity is `config.guid`; `createCommonFilter` deliberately reuses the existing guid (`utils.ts:51`) and the FilterWidget write path replaces _under_ a guid (`filter-widget-connector.ts:180-190`) — generating a fresh guid orphans relation leaves (see [filters](../sdk-data/filters.md)).
2. `connectToWidgetProps` returns `data: 'none'` widgets untouched (`use-common-filters.tsx:63`) and `cloneDeep`s every query widget it connects (`:131`), while the FilterWidget path returns a shallow copy (`{ ...widgetProps, … }`, `:92`); handlers are _registered_ alongside the widget's own via `registerDataPoint*Handler`, not replaced.
3. A FilterWidget never receives `highlights`; dashboard filters join its `parentFilters` only when `ignoreFilters.all === false`, minus its own attribute (`:84-91`) — self-filtering would collapse the dropdown.
4. `onSetup` is never invented by the mapper (`:105`): a missing host callback leaves the "Set up filter" button disabled on purpose.
5. Order inside `isReadableAdoption`/`resolveFilterWidgetFilter` is load-bearing: own-filter-at-other-level before adoption candidate (`:125-137`); reversing it re-creates the "second linked tile after a level change" bug the comments describe.
6. `useConvertFilterRelations` suppresses duplicate `onFiltersChange` calls with a deep-equal ref (`:151-154`); do not add a second notifier, React batching will double-fire.
7. Table widgets cannot drive cross-filtering (they declare no interactions) regardless of `shouldAffectFilters`, and are filtered because they declare `highlights: false` (`normalizeCommonFiltersOptions`, `common-filters-connector.tsx:78-91`); they keep the default `forceApplyBackgroundFilters: true`, and an override that drops the merged options would stop background filters slicing tables.
8. Do not add a widget-type check here: a yes/no that depends on the widget type is an ability; only the selection strategies stay per type, in `selection-utils.ts`.

## Related

- [Composed dashboard](./composed-dashboard.md) - the only caller; where widget options and persistence meet this hook
- [Dashboard model](./dashboard-model.md) - `SpecificWidgetOptions.filtersOptions` / `filterWidgetOptions` schema
- [Jump to dashboard](./jump-to-dashboard.md) - consumes the connected dashboard filters
- [Filters & filterFactory](../sdk-data/filters.md) - `MembersFilter`, `CascadingFilter`, guid semantics
- [Filter relations](../sdk-data/filter-relations.md) - the AND/OR tree re-applied per widget
