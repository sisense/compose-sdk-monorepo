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

| What            | Where                                                                                                                                                     | API level                                                  |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| Component       | `MemberFilterTile` — `M/member-filter-tile.tsx:112` (`componentName: 'MemberFilterTile'`)                                                                 | `@public` (`packages/sdk-ui/src/public-api/public.ts:233`) |
| Props           | `MemberFilterTileProps` — `M/member-filter-tile.tsx:44`                                                                                                   | `@public` (`public.ts:234`)                                |
| Member types    | `Member` `:2`, `SelectedMember` `:10` — `M/members-reducer.ts`                                                                                            | `@public` (`public.ts:235-236`)                            |
| Expanded view   | `MemberList` `:111`, `MemberListProps` `:96` — `M/member-list.tsx`                                                                                        | not exported                                               |
| Collapsed view  | `PillSection` `:88`, `PillSectionProps` `:80` — `M/pill-section.tsx`                                                                                      | not exported                                               |
| Selection rules | `shared/members-filter-selection.ts` (table below)                                                                                                        | not exported                                               |
| Angular wrapper | `MemberFilterTileComponent`, selector `csdk-member-filter-tile` — `packages/sdk-ui-angular/src/lib/components/filters/member-filter-tile.component.ts:74` | public in its package                                      |
| Vue wrapper     | `MemberFilterTile` — `packages/sdk-ui-vue/src/components/filters/member-filter-tile.ts:58`                                                                | public in its package                                      |

## Contract

### Props (`M/member-filter-tile.tsx:44-84`)

| Prop                 | Type                               | Notes                                                                        |
| -------------------- | ---------------------------------- | ---------------------------------------------------------------------------- |
| `title`              | `string`                           | required                                                                     |
| `attribute`          | `Attribute`                        | required; its members are queried                                            |
| `filter`             | `Filter \| null`                   | required; `null` starts from `filterFactory.members(attribute, [])` (`:151`) |
| `onChange`           | `(filter: Filter \| null) => void` | required                                                                     |
| `dataSource`         | `DataSource`                       | falls back to the context default                                            |
| `parentFilters`      | `Filter[]`                         | narrows the member query; non-empty marks the tile dependent                 |
| `onDelete`, `onEdit` | `() => void`                       | show the delete and edit buttons                                             |
| `config`             | `FilterTileConfig`                 | see [FilterTile](./filter-tile.md)                                           |
| `tileDesignOptions`  | `FilterTileDesignOptions`          | `@internal`                                                                  |
| `renderHeaderTitle`  | `(title: ReactNode) => ReactNode`  | `@internal`                                                                  |
| `linked`             | `boolean`                          | `@internal`; read-only tile                                                  |

```ts
interface Member {
  key: string;
  title: string;
}
interface SelectedMember extends Member {
  inactive?: boolean;
}
```

### Query constants (`M/member-filter-tile.tsx:35-37`)

```text
LIST_SCROLL_LOAD_MORE_THRESHOLD = 0.75   next page when scrolled past 75 %, direction 'down'
QUERY_MEMBERS_COUNT = 50                 page size
SEARCH_VALUE_UPDATE_DELAY = 300          ms debounce before the search filter changes
```

### Selection model (`shared/members-filter-selection.ts:17-20`)

```ts
type MembersFilterSelection = {
  readonly selectedMembers: readonly SelectedMember[];
  readonly excludeMembers: boolean;
};
```

| State                 | `selectedMembers` | `excludeMembers` | Builder                      |
| --------------------- | ----------------- | ---------------- | ---------------------------- |
| Explicit include      | inclusions        | `false`          | —                            |
| Explicit exclude      | exclusions        | `true`           | —                            |
| Select-all            | `[]`              | `true`           | `asSelectAllSelection` `:40` |
| Include-all / cleared | `[]`              | `false`          | `asClearAllSelection` `:48`  |

| Function                                    | Line           | Role                                                                              |
| ------------------------------------------- | -------------- | --------------------------------------------------------------------------------- |
| `applyMemberToggle`                         | `:66`          | Next selection after one check or uncheck; applies the collapse rule              |
| `withMembersFilterSelection`                | `:145`         | Selection → new `MembersFilter` via `filterFactory.members`                       |
| `toggleSelectedMemberActivation`            | `:98`          | Flips `inactive` on one selected member (pill click)                              |
| `splitToActiveAndInactiveFilterMembers`     | `:114`         | Active keys → `members`, inactive keys → `config.deactivatedMembers`              |
| `addSelectedMember`, `removeSelectedMember` | `:170`, `:186` | Immutable list edits by `key`                                                     |
| `isMemberVisuallySelected`                  | `:200`         | Checkbox state of a row under include or exclude semantics                        |
| `asSelectionListMembership`                 | `:216`         | Checkbox state → "is in `selectedMembers`"                                        |
| `getSelectionListMembershipAfterToggle`     | `:231`         | Both steps for one click                                                          |
| `MemberToggleContext`                       | `:26`          | `enableMultiSelection`, `loadedMembersCount`, `allItemsLoaded`, `hasSearchFilter` |

Collapse rule (`:242-251`): in multi-select, when the list length equals `loadedMembersCount`, every page is loaded, no search is active and no selected member is inactive, the result becomes `{ selectedMembers: [], excludeMembers: !previous }`. Single-select always returns `{ selectedMembers: [member], excludeMembers: false }` (`:72-80`).

### Strings read by tests and translators

```text
i18n: includeAll                      (pill shown when nothing is selected)
placeholder: Start typing to search...   (not translated, member-list.tsx:52)
aria-label: change-all                (select-all checkbox, member-list.tsx:154)
radio name: member-radio              (single-select rows, member-list.tsx:78)
```

## How it connects

- **Rendered by** `FilterTile` for `isMembersFilter` (`components/filter-tile/filter-tile.tsx:96-97`) and by each members level of a cascading tile, which supplies `parentFilters` and a borderless design (`components/cascading-filter-tile/cascading-level-filter.tsx:133`).
- **State.** `useSynchronizedFilter` (`hooks/use-synchronized-filter.ts:20`) keeps a local copy so the tile works controlled or uncontrolled, and resyncs when the incoming filter's `name` differs.
- **Data.** `useGetFilterMembersInternal` (`hooks/use-get-filter-members.ts:221`) with `allowMissingMembers: true`, `count: 50`, `parentFilters` plus the search filter `filterFactory.contains(attribute, search)`, and `enabled: useFilterTileExpandedOnce(filter)` (`M/member-filter-tile.tsx:164-172`). It returns `selectedMembers`, `allMembers`, `excludeMembers`, `enableMultiSelection`. See [Filter members hooks](./filter-members-hooks.md).
- **Shell.** Renders into `FilterTileContainer` with the menu from `useFilterTileMenuItems`, the expand state from `getFilterTileCollapseProps`, and `cloneFilterAndToggleDisabled` for the switch: [Tile shell](./filter-tile-container.md).
- **Selection rules are shared** with the filter widget (`packages/sdk-ui/src/domains/widgets/components/filter-widget/filter-widget-dropdown.tsx:40`, `components/filter-select.tsx:14`, `components/period-filter.tsx:12`): [FilterWidget](../sdk-ui-widgets/filter-widget.md).
- **Theme.** Pills use `general.brandColor` and `general.primaryButtonTextColor`; excluded (`#fc7570`) and inactive (`#cbced7`) colours are fixed (`M/pill-section.tsx:51-60`).
- **Scroll and loader** come from the editor's `ScrollWrapper` and `SmallLoader` (`components/filter-editor-popover/common/`).

## Invariants and traps

1. The background-filter icon never shows. The tile merges `{ header: { hasBackgroundFilter } }` into the design (`M/member-filter-tile.tsx:286-288`), but the shell reads `header.hasBackgroundFilterIcon` (`components/filter-tile-container.tsx:336`). The hook's flag is also always `false` here: it requires `parentFilters.length === 0` (`hooks/use-get-filter-members.ts:351`) and the tile always appends the search filter (`:160`).
2. The same `merge` is lodash's and mutates `tileDesignOptions` in place. The cascading tile passes a module-level constant (`components/cascading-filter-tile/cascading-level-filter.tsx:61`, `:127`), which gains a stray `header.hasBackgroundFilter` key at runtime. Do not copy this pattern.
3. `selectedMembers` means inclusions or exclusions depending on `excludeMembers`. `MemberList` translates checkbox state with `asSelectionListMembership` before calling `onSelectMember` (`M/member-list.tsx:192`); `applyMemberToggle` expects list membership, never the visual state.
4. Select-all is `[]` + `excludeMembers: true`, never an explicit list of every member. The header checkbox is checked only in that state (`M/member-list.tsx:155`); include-all (`[]` + `false`) shows the "Include all" pill but an unchecked header and unchecked rows.
5. `withMembersFilterSelection` copies only `guid`, `backgroundFilter` and `enableMultiSelection` from the old config (`shared/members-filter-selection.ts:155-161`). `collapsed` survives because `useSynchronizedFilter` re-applies it; `locked` and `disabled` are reset to their defaults.
6. Pills stay clickable when the tile is disabled: `disabled` only changes their colour (`M/pill-section.tsx:50`, `:63-68`), and `onToggleSelectedMember` is withheld only when `linked` (`M/member-filter-tile.tsx:239-241`). unverified: combined with trap 5, a pill click on a disabled tile emits an enabled filter.
7. The collapse rule compares against the members loaded so far, so it is skipped while paging or searching. Keep `hasSearchFilter` and `allItemsLoaded` accurate when calling `applyMemberToggle` from new code.
8. Search runs twice: a debounced server-side `contains` filter and an immediate client-side title match on the loaded page (`M/member-list.tsx:125-131`). The header checkbox and `indeterminate` are computed from the unfiltered `members` (`:133-135`, `:164-168`).
9. Member keys are strings (`toString()` of the queried value, `hooks/use-get-filter-members.ts:336`), and the rebuilt filter's `members` are those strings.
10. The members query is deferred until the tile is first expanded; collapsed pills come from the filter alone through `allowMissingMembers` (`M/member-filter-tile.tsx:170-171`). A selected member missing from the data still shows as a pill.
11. On a query error the tile keeps its chrome and renders `ErrorBoundaryBox` in the content slot (`M/member-filter-tile.tsx:231-233`); `data` is `undefined` then, and the neutral fallback at `:178-185` exists to keep hook order stable. A non-members `filter` makes the hook throw `errors.notAMembersFilter` (`hooks/use-get-filter-members.ts:230-232`).
12. `members-reducer.ts` holds only the two public types; there is no reducer. `shared/members-filter-selection.ts` imports them from the component folder (`:3-6`), so `shared/` depends on `components/` here.

## Related

- [FilterTile dispatcher and tile config](./filter-tile.md) - how the tile is chosen and configured
- [Tile shell, custom and unsupported tiles](./filter-tile-container.md) - chrome, lock, menu and expand state
- [Filter members hooks](./filter-members-hooks.md) - `useGetFilterMembers` and `useSynchronizedFilter`
- [CascadingFilterTile](./cascading-filter-tile.md) - reuses this tile per level
- [FilterWidget](../sdk-ui-widgets/filter-widget.md) - the other consumer of the selection rules
- [Filters](../sdk-data/filters.md) - `MembersFilter` and `filterFactory.members`
