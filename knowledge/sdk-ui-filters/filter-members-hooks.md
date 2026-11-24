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

| What             | Where                                                                                                                                                             | API level                                                  |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| Public hook      | `useGetFilterMembers` = `withTracking('useGetFilterMembers')(useGetFilterMembersInternal)` — `hooks/use-get-filter-members.ts:404`                                | `@public` (`packages/sdk-ui/src/public-api/public.ts:270`) |
| Untracked hook   | `useGetFilterMembersInternal` — `hooks/use-get-filter-members.ts:221`                                                                                             | not exported; not in `hooks/index.ts` either               |
| Params           | `GetFilterMembersParams` — `hooks/use-get-filter-members.ts:60`                                                                                                   | `@public` (`public.ts:271`)                                |
| Result           | `GetFilterMembersResult` `:192`, `GetFilterMembersData` `:104`, `FilterMembersState` `:182`, `…SuccessState` `:122`, `…LoadingState` `:142`, `…ErrorState` `:162` | `@public` (`public.ts:272-277`)                            |
| Member shapes    | `Member` `:2`, `SelectedMember` `:10` — `components/member-filter-tile/members-reducer.ts`                                                                        | `@public` (`public.ts:235-236`)                            |
| Sync hook        | `useSynchronizedFilter` — `hooks/use-synchronized-filter.ts:20`                                                                                                   | not exported; not in `hooks/index.ts`                      |
| Relation helpers | 11 re-exports from `@sisense/sdk-data` — `helpers.ts:1-13`                                                                                                        | no release tag here; the sdk-data symbols keep their own   |

## Contract

### `useGetFilterMembers` params (`hooks/use-get-filter-members.ts:60-97`)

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
// hooks/use-get-filter-members.ts:104
export interface GetFilterMembersData {
  selectedMembers: SelectedMember[]; // { key, title, inactive? }
  allMembers: Member[]; // { key, title }
  excludeMembers: boolean;
  enableMultiSelection: boolean;
  hasBackgroundFilter: boolean;
}

// :192 — FilterMembersState is the usual isLoading / isError / isSuccess / status / error / data union
export type GetFilterMembersResult = FilterMembersState & {
  loadMore: (count: number) => void; // @internal
  isAllItemsLoaded: boolean; // @internal
  totalMembersCount?: number; // @internal
};
```

`data` is defined in the loading state too (`:142-155`, `:370-376`); only the error state has `data: undefined` (`:360-368`).

### How the member query is built (`:234-257`)

| Query field       | Value                                                                                                 |
| ----------------- | ----------------------------------------------------------------------------------------------------- |
| `dataSource`      | `convertDataSource(filter.attribute.dataSource)` when the attribute has one, else `defaultDataSource` |
| `dimensions`      | `[filter.attribute]`, memoized on the attribute                                                       |
| `filters`         | `[...parentFilters, filter.config.backgroundFilter]` (background filter only when set)                |
| `count`           | `count`                                                                                               |
| `includeRowCount` | `includeTotalCount`                                                                                   |

The filter's own `members` are never sent: the query lists the attribute, and the selection is applied client-side by matching `filter.members` and `config.deactivatedMembers` against the returned rows (`:327-340`). Deactivated members come back in `selectedMembers` with `inactive: true`.

Row → member (`:292-300`): `key` is `data.toString()`; `title` is the date formatted with `getDefaultDateMask(granularity)` and `app.settings.locale` for datetime attributes, else the same string.

### Paging and search

- Paging is the query hook's: `loadMore(n)` fetches the next `n` rows and is a no-op while loading, after an error, when disabled, or once `isAllItemsLoaded` (`packages/sdk-ui/src/domains/query-execution/hooks/use-execute-query/use-execute-query.ts:218-229`).
- There is no search parameter. A caller searches by appending a text filter on the same attribute to `parentFilters`, e.g. `filterFactory.contains(attribute, searchValue)` (`components/filter-editor-popover/common/select/members-list-select.tsx:58-61`).
- `totalMembersCount` is the query's `rowCount`, so it reflects `parentFilters`, the background filter and any search filter, and is `undefined` unless `includeTotalCount` is on (`:366`, `:375`).

### `useSynchronizedFilter` (`hooks/use-synchronized-filter.ts:20-64`)

```ts
function useSynchronizedFilter<TFilter extends Filter = Filter>(
  filterFromProps: TFilter | null,
  updateFilterFromProps: (filter: TFilter) => void,
  createEmptyFilter?: () => TFilter,
): { filter: TFilter; updateFilter: (newFilter: TFilter) => void };
```

| Step           | Rule                                                                                                                                                                                                                                                        |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Initial state  | `filterFromProps`, else `createEmptyFilter()`; neither given throws `errors.synchronizedFilterInvalidProps` (`:25-28`)                                                                                                                                      |
| Props → state  | local state is replaced when a non-null `filterFromProps` is not equal to the last observed prop (`null` included) or its `collapsed` differs; the mount prop counts as observed, so an `updateFilter` made before the mount effect runs is kept (`:31-45`) |
| Equality       | same reference, or same `filter.name` (`:76-78`); `collapsed` is compared apart                                                                                                                                                                             |
| State → props  | `updateFilter(f)` sets local state, then calls `updateFilterFromProps(f)` (`:47-58`)                                                                                                                                                                        |
| Collapse carry | if `f.config.collapsed` is `undefined` and the current filter has a value, `f` is cloned with it (`cloneFilterAndSetCollapsed`, `shared/filter-tile-collapsed.ts:16`)                                                                                       |

### `helpers.ts` (`:1-13`, the full export list)

```text
splitFiltersAndRelations  calculateNewRelations  combineFiltersAndRelations  getRelationsWithReplacedFilter
getFiltersArray  withAddedFilter  withAddedFilters  withoutFilter  withoutFilters  withReplacedFilter  findFilter
```

All are re-exported from `@sisense/sdk-data`: `packages/sdk-data/src/dimensional-model/filters/helpers.ts` and `filter-relations.ts`; see [Filters](../sdk-data/filters.md) and [Filter relations](../sdk-data/filter-relations.md).

## How it connects

Callers of `useGetFilterMembersInternal`:

| Caller                                                                                                                         | `count`                                           | Notes                                                                  |
| ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------- | ---------------------------------------------------------------------- |
| `components/member-filter-tile/member-filter-tile.tsx:164`                                                                     | see [Member filter tile](./member-filter-tile.md) | the tile's list                                                        |
| `components/filter-editor-popover/sections/datetime-members-section.tsx:90`                                                    | `50`                                              | descending-sorted attribute, editor context `parentFilters`            |
| `components/filter-editor-popover/sections/datetime-condition-section/condition-forms/datetime-exclude-condition-form.tsx:123` | `50`                                              | same                                                                   |
| `packages/sdk-ui/src/domains/widgets/components/filter-widget/filter-widget-dropdown.tsx:701`, `:789`                          | `50`                                              | see [FilterWidget](../sdk-ui-widgets/filter-widget.md)                 |
| `packages/sdk-ui/src/domains/widgets/components/filter-widget/components/condition-filter-text.tsx:364`                        | `CONDITION_TEXT_HINT_LIMIT`                       | member hints for the text condition, search as a `parentFilters` entry |

Callers of the tracked `useGetFilterMembers`: application code; the Vue composable (`packages/sdk-ui-vue/src/composables/use-get-filter-members.ts:72`); the Angular `FilterService.getFilterMembers`, which resolves on the first success and rejects on error (`packages/sdk-ui-angular/src/lib/services/filter.service.ts:64`); and, as a deviation, `MembersListSelect` (`components/filter-editor-popover/common/select/members-list-select.tsx:57`).

Callers of `useSynchronizedFilter`: member tile (`components/member-filter-tile/member-filter-tile.tsx:148`), criteria tile (`components/criteria-filter-tile/criteria-filter-tile.tsx:115`), date range tile (`components/date-filter/date-range-filter-tile/date-range-filter-tile.tsx:152`), relative date tile (`components/date-filter/relative-date-filter-tile/relative-date-filter-tile.tsx:106`), cascading tile (`components/cascading-filter-tile/cascading-filter-tile.tsx:73`), and `FilterWidgetDropdown` (`packages/sdk-ui/src/domains/widgets/components/filter-widget/filter-widget-dropdown.tsx:561`).

Callers of `helpers.ts`: the public `dashboardHelpers` (`packages/sdk-ui/src/domains/dashboarding/dashboard-helpers.ts:4-10`, exported at `public.ts:341`). `FiltersPanel` does not use it; it imports the same sdk-data functions through `@/shared/utils/filter-relations` ([FiltersPanel](./filters-panel.md)).

What the hooks call: `useExecuteQueryInternal` (`packages/sdk-ui/src/domains/query-execution/hooks/use-execute-query/use-execute-query.ts`), `useSisenseContext` for the locale, `formatDateValue` / `getDefaultDateMask` (`packages/sdk-ui/src/domains/query-execution/core/date-formats/apply-date-format.ts`), `usePrevious`.

## Invariants and traps

1. The hook throws `errors.notAMembersFilter` during render for any other filter kind (`use-get-filter-members.ts:230-232`). A component that may hold a non-members filter must build a `filterFactory.members(attribute, [])` to query with, as the editor sections do.
2. `selectedMembers` contains only members present in the rows loaded so far (`:329-334`). With a small `count`, a selected member on a later page is missing until it is loaded; pass `allowMissingMembers` to prepend the filter's members and deactivated members that the query did not return (`:309-324`).
3. `hasBackgroundFilter` is `false` whenever `parentFilters` is non-empty, even if the filter has a background filter (`:351`). The background filter is still applied to the query.
4. A `null` or `undefined` member value becomes the member `N\A` (`NOT_AVAILABLE_MEMBER`, `:38`, `:51-53`), so live sources that return NULL rows list a selectable member instead of crashing on `toString()`.
5. On a numeric attribute the filter's members are cast with `Number()` before matching, and a non-numeric member such as `N\A` is kept as is (`:22-32`). Member `key`s are always strings, so a consumer comparing keys to `filter.members` must stringify.
6. `data` survives a dimension change until the next query resolves, so rows of the previous attribute are rendered once against the new one. Date formatting therefore falls back to the raw string for an unparseable value (`:261-279`); keep that guard.
7. The attribute's own data source wins over `defaultDataSource` (`:248-251`), which is what makes multi-source dashboards work. Do not reverse the precedence.
8. Inside sdk-ui call `useGetFilterMembersInternal`; the public hook is the same function wrapped in `withTracking` (`:404`), which reports the call as application usage.
9. `useSynchronizedFilter` compares by `filter.name`, which the source comment describes as a hash of the filter's relevant properties (`use-synchronized-filter.ts:66-75`). A prop filter that differs only in guid, or only in something outside that hash, does not replace local state; the one exception is `config.collapsed`, which the hook compares on its own (`:41`), so a parent that collapses or expands a tile reaches it.
10. A `filterFromProps` that turns `null` never resets local state (`:37-44`), and `createEmptyFilter` is used for the initial value only. A tile cleared by its parent keeps showing its last filter unless it is remounted.
11. `updateFilter` writes local state before the parent sees the change (`:54-55`). A parent that rejects or alters the change must pass back a filter with a different `name`, or the tile keeps the rejected value.

## Related

- [Filters domain overview](./overview.md) - the domain map
- [Member filter tile](./member-filter-tile.md) - the main consumer of both hooks
- [Filter editor popover](./filter-editor-popover.md) - member lists with search and paging
- [FilterWidget](../sdk-ui-widgets/filter-widget.md) - the widget-side consumer and its background-filter rules
- [Filters](../sdk-data/filters.md), [Filter relations](../sdk-data/filter-relations.md) - `MembersFilter` config and the functions `helpers.ts` re-exports
