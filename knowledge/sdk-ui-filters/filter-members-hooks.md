---
type: Module
title: useGetFilterMembers and useSynchronizedFilter
description: The hook that queries the members of a members filter with parent and background filters and paging, the hook that reconciles a tile's controlled filter prop with its local state, and the re-exported filter-relations transformers.
resource: packages/sdk-ui/src/domains/filters/hooks
tags: [sdk-ui, filters, module, hooks, members, query]
---

## Purpose

`useGetFilterMembers` turns a `MembersFilter` into the list a control needs: every available member of the attribute, plus which ones the filter selects. `useSynchronizedFilter` lets a filter tile work both controlled (it follows the `filter` prop) and uncontrolled (it keeps its own filter). `helpers.ts` gives sdk-ui code one import path for the sdk-data transformers that edit a `Filter[] | FilterRelations` value.

## Entry point

Paths are relative to `packages/sdk-ui/src/domains/filters/` (`F`).

| What             | Where                                                                                                                                                                                                                                                             | API level                                                                  |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Public hook      | `useGetFilterMembers` = `withTracking('useGetFilterMembers')(useGetFilterMembersInternal)` — `hooks/use-get-filter-members.ts#useGetFilterMembers`                                                                                                                | `@public` (`packages/sdk-ui/src/public-api/public.ts#useGetFilterMembers`) |
| Untracked hook   | `useGetFilterMembersInternal` — `hooks/use-get-filter-members.ts#useGetFilterMembersInternal`                                                                                                                                                                     | not exported; not in `hooks/index.ts` either                               |
| Params           | `GetFilterMembersParams` — `hooks/use-get-filter-members.ts#GetFilterMembersParams`                                                                                                                                                                               | `@public` (`public.ts#GetFilterMembersParams`)                             |
| Result           | `GetFilterMembersResult` `use-get-filter-members.ts#GetFilterMembersResult`, `#GetFilterMembersData`, `#FilterMembersState`, `…SuccessState` `#FilterMembersSuccessState`, `…LoadingState` `#FilterMembersLoadingState`, `…ErrorState` `#FilterMembersErrorState` | `@public` (`public.ts#FilterMembersState`)                                 |
| Member shapes    | `Member` `members-reducer.ts#Member`, `#SelectedMember` — `components/member-filter-tile/members-reducer.ts`                                                                                                                                                      | `@public` (`public.ts#Member`)                                             |
| Sync hook        | `useSynchronizedFilter` — `hooks/use-synchronized-filter.ts#useSynchronizedFilter`                                                                                                                                                                                | not exported; not in `hooks/index.ts`                                      |
| Relation helpers | 11 re-exports from `@sisense/sdk-data` — `helpers.ts#sdk-data`                                                                                                                                                                                                    | no release tag here; the sdk-data symbols keep their own                   |

## Contract

### `useGetFilterMembers` params (`hooks/use-get-filter-members.ts#GetFilterMembersParams`)

| Param                 | Type         | Level       | Default                    | Notes                                                    |
| --------------------- | ------------ | ----------- | -------------------------- | -------------------------------------------------------- |
| `filter`              | `Filter`     | `@public`   | required                   | must be a `MembersFilter`, else the hook throws          |
| `defaultDataSource`   | `DataSource` | `@public`   | —                          | used only when the attribute carries no data source      |
| `parentFilters`       | `Filter[]`   | `@public`   | `[]`                       | filters that restrict the member list                    |
| `enabled`             | `boolean`    | `@public`   | `true` (`HookEnableParam`) | forwarded to the query hook                              |
| `count`               | `number`     | `@internal` | TSDoc: `20000`             | page size of the first query                             |
| `allowMissingMembers` | `boolean`    | `@internal` | `false`                    | keep the filter's members that the query did not return  |
| `includeTotalCount`   | `boolean`    | `@internal` | `false`                    | forwards `includeRowCount` and fills `totalMembersCount` |

### Result

```ts
// hooks/use-get-filter-members.ts#GetFilterMembersData
export interface GetFilterMembersData {
  selectedMembers: SelectedMember[]; // { key, title, inactive? }
  allMembers: Member[]; // { key, title }
  excludeMembers: boolean;
  enableMultiSelection: boolean;
  hasBackgroundFilter: boolean;
}

// hooks/use-get-filter-members.ts#GetFilterMembersResult; FilterMembersState (#FilterMembersState) is the usual isLoading / isError / isSuccess / status / error / data union
export type GetFilterMembersResult = FilterMembersState & {
  loadMore: (count: number) => void; // @internal
  isAllItemsLoaded: boolean; // @internal
  totalMembersCount?: number; // @internal
};
```

`data` is defined in the loading state too (`#FilterMembersLoadingState`, `#useGetFilterMembersInternal`); only the error state has `data: undefined` (`#useGetFilterMembersInternal`).

### How the member query is built (`use-get-filter-members.ts#useGetFilterMembersInternal`)

| Query field       | Value                                                                                                 |
| ----------------- | ----------------------------------------------------------------------------------------------------- |
| `dataSource`      | `convertDataSource(filter.attribute.dataSource)` when the attribute has one, else `defaultDataSource` |
| `dimensions`      | `[filter.attribute]`, memoized on the attribute                                                       |
| `filters`         | `[...parentFilters, filter.config.backgroundFilter]` (background filter only when set)                |
| `count`           | `count`                                                                                               |
| `includeRowCount` | `includeTotalCount`                                                                                   |

The filter's own `members` are never sent: the query lists the attribute, and the selection is applied client-side by matching `filter.members` and `config.deactivatedMembers` against the returned rows (`#selectedMembers`). Deactivated members come back in `selectedMembers` with `inactive: true`.

Row → member (`#availableMembers`): `key` is `data.toString()`; `title` is the date formatted with `getDefaultDateMask(granularity)` and `app.settings.locale` for datetime attributes, else the same string.

### Paging and search

- Paging is the query hook's: `loadMore(n)` fetches the next `n` rows and is a no-op while loading, after an error, when disabled, or once `isAllItemsLoaded` (`packages/sdk-ui/src/domains/query-execution/hooks/use-execute-query/use-execute-query.ts#loadMore`).
- There is no search parameter. A caller searches by appending a text filter on the same attribute to `parentFilters`, e.g. `filterFactory.contains(attribute, searchValue)` (`components/filter-editor-popover/common/select/members-list-select.tsx#MembersListSelect`).
- `totalMembersCount` is the query's `rowCount`, so it reflects `parentFilters`, the background filter and any search filter, and is `undefined` unless `includeTotalCount` is on (`use-get-filter-members.ts#useGetFilterMembersInternal`).

### `useSynchronizedFilter` (`hooks/use-synchronized-filter.ts#useSynchronizedFilter`)

```ts
function useSynchronizedFilter<TFilter extends Filter = Filter>(
  filterFromProps: TFilter | null,
  updateFilterFromProps: (filter: TFilter) => void,
  createEmptyFilter?: () => TFilter,
): { filter: TFilter; updateFilter: (newFilter: TFilter) => void };
```

| Step           | Rule                                                                                                                                                                                                                                                                         |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Initial state  | `filterFromProps`, else `createEmptyFilter()`; neither given throws `errors.synchronizedFilterInvalidProps` (`#useSynchronizedFilter`)                                                                                                                                       |
| Props → state  | local state is replaced when a non-null `filterFromProps` is not equal to the last observed prop (`null` included) or its `collapsed` differs; the mount prop counts as observed, so an `updateFilter` made before the mount effect runs is kept (`#prevFilterFromPropsRef`) |
| Equality       | same reference, or same `filter.name` (`#name`); `collapsed` is compared apart                                                                                                                                                                                               |
| State → props  | `updateFilter(f)` sets local state, then calls `updateFilterFromProps(f)` (`#updateFilterFromProps`)                                                                                                                                                                         |
| Collapse carry | if `f.config.collapsed` is `undefined` and the current filter has a value, `f` is cloned with it (`cloneFilterAndSetCollapsed`, `shared/filter-tile-collapsed.ts#cloneFilterAndSetCollapsed`)                                                                                |

### `helpers.ts` (`packages/sdk-ui/src/domains/filters/helpers.ts`, the full export list)

```text
splitFiltersAndRelations  calculateNewRelations  combineFiltersAndRelations  getRelationsWithReplacedFilter
getFiltersArray  withAddedFilter  withAddedFilters  withoutFilter  withoutFilters  withReplacedFilter  findFilter
```

All are re-exported from `@sisense/sdk-data`: `packages/sdk-data/src/dimensional-model/filters/helpers.ts` and `filter-relations.ts`; see [Filters](../sdk-data/filters.md) and [Filter relations](../sdk-data/filter-relations.md).

## How it connects

Callers of `useGetFilterMembersInternal`:

| Caller                                                                                                                                                | `count`                                           | Notes                                                                  |
| ----------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- | ---------------------------------------------------------------------- |
| `components/member-filter-tile/member-filter-tile.tsx#MemberFilterTile`                                                                               | see [Member filter tile](./member-filter-tile.md) | the tile's list                                                        |
| `packages/sdk-ui/src/domains/widgets/components/filter-widget/filter-widget-dropdown.tsx#useGetFilterMembersInternal`, `#useGetFilterMembersInternal` | `50`                                              | see [FilterWidget](../sdk-ui-widgets/filter-widget.md)                 |
| `packages/sdk-ui/src/domains/widgets/components/filter-widget/components/condition-filter-text.tsx#ConditionFilterText`                               | `CONDITION_TEXT_HINT_LIMIT`                       | member hints for the text condition, search as a `parentFilters` entry |

Callers of the tracked `useGetFilterMembers`: application code; the Vue composable (`packages/sdk-ui-vue/src/composables/use-get-filter-members.ts#useGetFilterMembers`); the Angular `FilterService.getFilterMembers`, which resolves on the first success and rejects on error (`packages/sdk-ui-angular/src/lib/services/filter.service.ts#getFilterMembers`); and, as a deviation, `MembersListSelect` (`components/filter-editor-popover/common/select/members-list-select.tsx#MembersListSelect`), which also backs the filter editor's datetime members section and exclude form.

Callers of `useSynchronizedFilter`: member tile (`components/member-filter-tile/member-filter-tile.tsx#MemberFilterTile`), criteria tile (`components/criteria-filter-tile/criteria-filter-tile.tsx#CriteriaFilterTile`), date range tile (`components/date-filter/date-range-filter-tile/date-range-filter-tile.tsx#DateRangeFilterTile`), relative date tile (`components/date-filter/relative-date-filter-tile/relative-date-filter-tile.tsx#RelativeDateFilterTile`), cascading tile (`components/cascading-filter-tile/cascading-filter-tile.tsx#CascadingFilterTile`), and `FilterWidgetDropdown` (`packages/sdk-ui/src/domains/widgets/components/filter-widget/filter-widget-dropdown.tsx#FilterWidgetDropdown`).

Callers of `helpers.ts`: the public `dashboardHelpers` (`packages/sdk-ui/src/domains/dashboarding/dashboard-helpers.ts`, exported at `public.ts#dashboardHelpers`). `FiltersPanel` does not use it; it imports the same sdk-data functions through `@/shared/utils/filter-relations` ([FiltersPanel](./filters-panel.md)).

What the hooks call: `useExecuteQueryInternal` (`packages/sdk-ui/src/domains/query-execution/hooks/use-execute-query/use-execute-query.ts`), `useSisenseContext` for the locale, `formatDateValue` / `getDefaultDateMask` (`packages/sdk-ui/src/domains/query-execution/core/date-formats/apply-date-format.ts`), `usePrevious`.

## Invariants and traps

1. The hook throws `errors.notAMembersFilter` during render for any other filter kind (`use-get-filter-members.ts#useGetFilterMembersInternal`). A component that may hold a non-members filter must build a `filterFactory.members(attribute, [])` to query with, as the editor sections do.
2. `selectedMembers` contains only members present in the rows loaded so far (`#selectedMembers`). With a small `count`, a selected member on a later page is missing until it is loaded; pass `allowMissingMembers` to prepend the filter's members and deactivated members that the query did not return (`#missingMembers`).
3. `hasBackgroundFilter` is `false` whenever `parentFilters` is non-empty, even if the filter has a background filter (`#hasBackgroundFilter`). The background filter is still applied to the query.
4. A `null` or `undefined` member value becomes the member `N\A` (`NOT_AVAILABLE_MEMBER`, `#NOT_AVAILABLE_MEMBER`, `#toQueriedMember`), so live sources that return NULL rows list a selectable member instead of crashing on `toString()`.
5. On a numeric attribute the filter's members are cast with `Number()` before matching, and a non-numeric member such as `N\A` is kept as is (`#castMembersToType`). Member `key`s are always strings, so a consumer comparing keys to `filter.members` must stringify.
6. `data` survives a dimension change until the next query resolves, so rows of the previous attribute are rendered once against the new one. Date formatting therefore falls back to the raw string for an unparseable value (`#formatDate`); keep that guard.
7. The attribute's own data source wins over `defaultDataSource` (`#defaultDataSource`), which is what makes multi-source dashboards work. Do not reverse the precedence.
8. Inside sdk-ui call `useGetFilterMembersInternal`; the public hook is the same function wrapped in `withTracking` (`#withTracking`), which reports the call as application usage.
9. `useSynchronizedFilter` compares by `filter.name`, which the source comment describes as a hash of the filter's relevant properties (`use-synchronized-filter.ts#isFiltersEqual`). A prop filter that differs only in guid, or only in something outside that hash, does not replace local state; the one exception is `config.collapsed`, which the hook compares on its own (`#useSynchronizedFilter`), so a parent that collapses or expands a tile reaches it.
10. A `filterFromProps` that turns `null` never resets local state (`#useSynchronizedFilter`), and `createEmptyFilter` is used for the initial value only. A tile cleared by its parent keeps showing its last filter unless it is remounted.
11. `updateFilter` writes local state before the parent sees the change (`#setFilter`). A parent that rejects or alters the change must pass back a filter with a different `name`, or the tile keeps the rejected value.

## Related

- [Filters domain overview](./overview.md) - the domain map
- [Member filter tile](./member-filter-tile.md) - the main consumer of both hooks
- [Filter editor popover](./filter-editor-popover.md) - member lists with search and paging
- [FilterWidget](../sdk-ui-widgets/filter-widget.md) - the widget-side consumer and its background-filter rules
- [Filters](../sdk-data/filters.md), [Filter relations](../sdk-data/filter-relations.md) - `MembersFilter` config and the functions `helpers.ts` re-exports
