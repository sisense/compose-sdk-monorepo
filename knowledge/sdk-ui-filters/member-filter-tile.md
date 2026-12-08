---
type: Component
title: MemberFilterTile
description: The tile for a members filter, with its searchable paged member list, its collapsed pill view, and the pure selection rules that turn checkbox clicks into include, exclude, select-all and include-all filters.
resource: packages/sdk-ui/src/domains/filters/components/member-filter-tile
tags: [sdk-ui, filters, component, members-filter, selection]
---

## Purpose

`MemberFilterTile` lets a reader pick the members of one attribute to include or exclude and reports a new `MembersFilter` through `onChange`. Collapsed it shows the selection as pills; expanded it queries the attribute's members and shows a searchable list. The selection arithmetic lives in `shared/members-filter-selection.ts` and is shared with the filter widget.

## Entry point

Paths are relative to `packages/sdk-ui/src/domains/filters/`; `M` is `components/member-filter-tile`.

| What            | Where                                                                                                                                                                            | API level                                                                    |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Component       | `MemberFilterTile` — `M/member-filter-tile.tsx#MemberFilterTile` (`componentName: 'MemberFilterTile'`)                                                                           | `@public` (`packages/sdk-ui/src/public-api/public.ts#MemberFilterTile`)      |
| Props           | `MemberFilterTileProps` — `M/member-filter-tile.tsx#MemberFilterTileProps`                                                                                                       | `@public` (`packages/sdk-ui/src/public-api/public.ts#MemberFilterTileProps`) |
| Member types    | `Member` `M/members-reducer.ts#Member`, `#SelectedMember`                                                                                                                        | `@public` (`packages/sdk-ui/src/public-api/public.ts#Member`)                |
| Expanded view   | `MemberList` `M/member-list.tsx#MemberList`, `#MemberListProps`                                                                                                                  | not exported                                                                 |
| Collapsed view  | `PillSection` `M/pill-section.tsx#PillSection`, `#PillSectionProps`                                                                                                              | not exported                                                                 |
| Selection rules | `shared/members-filter-selection.ts` (table below)                                                                                                                               | not exported                                                                 |
| Angular wrapper | `MemberFilterTileComponent`, selector `csdk-member-filter-tile` — `packages/sdk-ui-angular/src/lib/components/filters/member-filter-tile.component.ts#MemberFilterTileComponent` | public in its package                                                        |
| Vue wrapper     | `MemberFilterTile` — `packages/sdk-ui-vue/src/components/filters/member-filter-tile.ts#MemberFilterTile`                                                                         | public in its package                                                        |

## Contract

### Props (`M/member-filter-tile.tsx#MemberFilterTileProps`)

| Prop                 | Type                               | Notes                                                                                     |
| -------------------- | ---------------------------------- | ----------------------------------------------------------------------------------------- |
| `title`              | `string`                           | required                                                                                  |
| `attribute`          | `Attribute`                        | required; its members are queried                                                         |
| `filter`             | `Filter \| null`                   | required; `null` starts from `filterFactory.members(attribute, [])` (`#MemberFilterTile`) |
| `onChange`           | `(filter: Filter \| null) => void` | required                                                                                  |
| `dataSource`         | `DataSource`                       | falls back to the context default                                                         |
| `parentFilters`      | `Filter[]`                         | narrows the member query; non-empty marks the tile dependent                              |
| `onDelete`, `onEdit` | `() => void`                       | show the delete and edit buttons                                                          |
| `config`             | `FilterTileConfig`                 | see [FilterTile](./filter-tile.md)                                                        |
| `tileDesignOptions`  | `FilterTileDesignOptions`          | `@internal`                                                                               |
| `renderHeaderTitle`  | `(title: ReactNode) => ReactNode`  | `@internal`                                                                               |
| `linked`             | `boolean`                          | `@internal`; read-only tile, pills keep their applied / turned-off colours                |

```ts
interface Member {
  key: string;
  title: string;
}
interface SelectedMember extends Member {
  inactive?: boolean;
}
```

### Query constants (`M/member-filter-tile.tsx#LIST_SCROLL_LOAD_MORE_THRESHOLD`)

```text
LIST_SCROLL_LOAD_MORE_THRESHOLD = 0.75   next page when scrolled past 75 %, direction 'down'
QUERY_MEMBERS_COUNT = 50                 page size
SEARCH_VALUE_UPDATE_DELAY = 300          ms debounce before the search filter changes
```

### Selection model (`shared/members-filter-selection.ts#MembersFilterSelection`)

```ts
type MembersFilterSelection = {
  readonly selectedMembers: readonly SelectedMember[];
  readonly excludeMembers: boolean;
};
```

| State                 | `selectedMembers` | `excludeMembers` | Builder                 |
| --------------------- | ----------------- | ---------------- | ----------------------- |
| Explicit include      | inclusions        | `false`          | —                       |
| Explicit exclude      | exclusions        | `true`           | —                       |
| Select-all            | `[]`              | `true`           | `#asSelectAllSelection` |
| Include-all / cleared | `[]`              | `false`          | `#asClearAllSelection`  |

| Function                                    | Line                                     | Role                                                                              |
| ------------------------------------------- | ---------------------------------------- | --------------------------------------------------------------------------------- |
| `applyMemberToggle`                         | `#applyMemberToggle`                     | Next selection after one check or uncheck; applies the collapse rule              |
| `withMembersFilterSelection`                | `#withMembersFilterSelection`            | Selection → new `MembersFilter` via `filterFactory.members`                       |
| `toggleSelectedMemberActivation`            | `#toggleSelectedMemberActivation`        | Flips `inactive` on one selected member (pill click)                              |
| `splitToActiveAndInactiveFilterMembers`     | `#splitToActiveAndInactiveFilterMembers` | Active keys → `members`, inactive keys → `config.deactivatedMembers`              |
| `addSelectedMember`, `removeSelectedMember` | `#removeSelectedMember`                  | Immutable list edits by `key`                                                     |
| `isMemberVisuallySelected`                  | `#isMemberVisuallySelected`              | Checkbox state of a row under include or exclude semantics                        |
| `asSelectionListMembership`                 | `#asSelectionListMembership`             | Checkbox state → "is in `selectedMembers`"                                        |
| `getSelectionListMembershipAfterToggle`     | `#getSelectionListMembershipAfterToggle` | Both steps for one click                                                          |
| `MemberToggleContext`                       | `#MemberToggleContext`                   | `enableMultiSelection`, `loadedMembersCount`, `allItemsLoaded`, `hasSearchFilter` |

Collapse rule (`#shouldCollapseToEmptySelection`): in multi-select, when the list length equals `loadedMembersCount`, every page is loaded, no search is active and no selected member is inactive, the result becomes `{ selectedMembers: [], excludeMembers: !previous }`. Single-select always returns `{ selectedMembers: [member], excludeMembers: false }` (`#applyMemberToggle`).

### Strings read by tests and translators

```text
i18n: includeAll                      (pill shown when nothing is selected)
placeholder: Start typing to search...   (not translated, M/member-list.tsx#SearchBox)
aria-label: change-all                (select-all checkbox, M/member-list.tsx#MemberList)
radio name: member-radio              (single-select rows, M/member-list.tsx#MemberRow)
```

## How it connects

- **Rendered by** `FilterTile` for `isMembersFilter` (`components/filter-tile/filter-tile.tsx#FilterTile`) and by each members level of a cascading tile, which supplies `parentFilters` and a borderless design (`components/cascading-filter-tile/cascading-level-filter.tsx#CascadingLevelFilterTile`).
- **State.** `useSynchronizedFilter` (`hooks/use-synchronized-filter.ts#useSynchronizedFilter`) keeps a local copy so the tile works controlled or uncontrolled, and resyncs when the incoming filter's `name` differs.
- **Data.** `useGetFilterMembersInternal` (`hooks/use-get-filter-members.ts#useGetFilterMembersInternal`) with `allowMissingMembers: true`, `count: 50`, `parentFilters` plus the search filter `filterFactory.contains(attribute, search)`, and `enabled: useFilterTileExpandedOnce(filter)` (`M/member-filter-tile.tsx#MemberFilterTile`). It returns `selectedMembers`, `allMembers`, `excludeMembers`, `enableMultiSelection`. See [Filter members hooks](./filter-members-hooks.md).
- **Shell.** Renders into `FilterTileContainer` with the menu from `useFilterTileMenuItems`, the expand state from `getFilterTileCollapseProps`, and `cloneFilterAndToggleDisabled` for the switch: [Tile shell](./filter-tile-container.md).
- **Selection rules are shared** with the filter widget (`packages/sdk-ui/src/domains/widgets/components/filter-widget/filter-widget-dropdown.tsx#FilterWidgetDropdown`, `packages/sdk-ui/src/domains/widgets/components/filter-widget/components/filter-select.tsx#FilterSelect`, `packages/sdk-ui/src/domains/widgets/components/filter-widget/components/period-filter.tsx#PeriodFilter`): [FilterWidget](../sdk-ui-widgets/filter-widget.md).
- **Theme.** Pills use `general.brandColor` and `general.primaryButtonTextColor`; excluded (`#fc7570`) and inactive (`#cbced7`) colours are fixed (`M/pill-section.tsx#Pill`).
- **Scroll and loader** come from the editor's `ScrollWrapper` and `SmallLoader` (`components/filter-editor-popover/common/`).

## Invariants and traps

1. The background-filter icon never shows. The tile merges `{ header: { hasBackgroundFilter } }` into the design (`M/member-filter-tile.tsx#MemberFilterTile`), but the shell reads `header.hasBackgroundFilterIcon` (`components/filter-tile-container.tsx#FilterTileContainer`). The hook's flag is also always `false` here: it requires `parentFilters.length === 0` (`hooks/use-get-filter-members.ts#hasBackgroundFilter`) and the tile always appends the search filter (`M/member-filter-tile.tsx#MemberFilterTile`).
2. The same `merge` is lodash's and mutates `tileDesignOptions` in place. The cascading tile passes a module-level constant (`components/cascading-filter-tile/cascading-level-filter.tsx#cascadingLevelTileDesign`, `#CascadingLevelFilterTile`), which gains a stray `header.hasBackgroundFilter` key at runtime. Do not copy this pattern.
3. `selectedMembers` means inclusions or exclusions depending on `excludeMembers`. `MemberList` translates checkbox state with `asSelectionListMembership` before calling `onSelectMember` (`M/member-list.tsx#MemberList`); `applyMemberToggle` expects list membership, never the visual state.
4. Select-all is `[]` + `excludeMembers: true`, never an explicit list of every member. The header checkbox is checked only in that state (`M/member-list.tsx#MemberList`); include-all (`[]` + `false`) shows the "Include all" pill but an unchecked header and unchecked rows.
5. `withMembersFilterSelection` copies only `guid`, `backgroundFilter` and `enableMultiSelection` from the old config (`shared/members-filter-selection.ts#withMembersFilterSelection`). `collapsed` survives because `useSynchronizedFilter` re-applies it; `locked` and `disabled` are reset to their defaults.
6. Pills stay clickable when the tile is disabled: `disabled` only changes their colour (`M/pill-section.tsx#Pill`), and `onToggleSelectedMember` is withheld only when `linked` (`M/member-filter-tile.tsx#MemberFilterTile`). unverified: combined with trap 5, a pill click on a disabled tile emits an enabled filter. A linked tile passes the pills the filter's own `config.disabled`, not the shell's `disabled || linked` (`M/member-filter-tile.tsx#MemberFilterTile`): a linked filter is applied, so its pills must not take the inactive grey.
7. The collapse rule compares against the members loaded so far, so it is skipped while paging or searching. Keep `hasSearchFilter` and `allItemsLoaded` accurate when calling `applyMemberToggle` from new code.
8. Search runs twice: a debounced server-side `contains` filter and an immediate client-side title match on the loaded page (`M/member-list.tsx#filteredMembers`). The header checkbox and `indeterminate` are computed from the unfiltered `members` (`#MemberList`).
9. Member keys are strings (`toString()` of the queried value, `hooks/use-get-filter-members.ts#useGetFilterMembersInternal`), and the rebuilt filter's `members` are those strings.
10. The members query is deferred until the tile is first expanded; collapsed pills come from the filter alone through `allowMissingMembers` (`M/member-filter-tile.tsx#MemberFilterTile`). A selected member missing from the data still shows as a pill (`hooks/use-get-filter-members.ts#useGetFilterMembersInternal`).
11. On a query error the tile keeps its chrome and renders `ErrorBoundaryBox` in the content slot (`M/member-filter-tile.tsx#MemberFilterTile`); `data` is `undefined` then, and the neutral fallback at `#MemberFilterTile` exists to keep hook order stable. A non-members `filter` makes the hook throw `errors.notAMembersFilter` (`hooks/use-get-filter-members.ts#useGetFilterMembersInternal`).
12. `members-reducer.ts` holds only the two public types; there is no reducer. `shared/members-filter-selection.ts` imports them from the component folder (`shared/members-filter-selection.ts#SelectedMember`), so `shared/` depends on `components/` here.

## Related

- [FilterTile dispatcher and tile config](./filter-tile.md) - how the tile is chosen and configured
- [Tile shell, custom and unsupported tiles](./filter-tile-container.md) - chrome, lock, menu and expand state
- [Filter members hooks](./filter-members-hooks.md) - `useGetFilterMembers` and `useSynchronizedFilter`
- [CascadingFilterTile](./cascading-filter-tile.md) - reuses this tile per level
- [FilterWidget](../sdk-ui-widgets/filter-widget.md) - the other consumer of the selection rules
- [Filters](../sdk-data/filters.md) - `MembersFilter` and `filterFactory.members`
