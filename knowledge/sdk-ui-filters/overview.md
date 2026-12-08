---
type: Module
title: sdk-ui filters overview
description: Map of the filters domain of @sisense/sdk-ui — the filter tiles and their shared shell, the FiltersPanel, the filter editor popover, and the member-query and filter-sync hooks.
resource: packages/sdk-ui/src/domains/filters
tags: [sdk-ui, filters, overview]
---

## Purpose

`packages/sdk-ui/src/domains/filters` is the filter UI of `@sisense/sdk-ui`. A **tile** shows and
edits one `Filter` from `@sisense/sdk-data`; `FilterTile` picks the tile for a filter's type.
`FiltersPanel` lists tiles for a filters-or-relations value and adds, edits, reorders and deletes
filters, opening the **filter editor popover** for add and edit. Two hooks carry the shared
behaviour: `useGetFilterMembers` queries an attribute's members and `useSynchronizedFilter` keeps
a tile's local filter in step with its prop.

Paths below are relative to `packages/sdk-ui/src/domains/filters/` unless they start with
`packages/`.

## Entry point

The root barrel (`index.ts#index`) re-exports `components/index.ts`, `hooks/index.ts` and the
`FilterVariant` type.

| What         | Where                                                                                                                                                                                                                                                                                                                                      |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Dispatch     | `FilterTile` — `components/filter-tile/filter-tile.tsx#FilterTile`                                                                                                                                                                                                                                                                         |
| Tiles        | `MemberFilterTile` — `components/member-filter-tile/member-filter-tile.tsx#MemberFilterTile`; `CriteriaFilterTile` — `components/criteria-filter-tile/criteria-filter-tile.tsx#CriteriaFilterTile`                                                                                                                                         |
| Date tiles   | `DateRangeFilterTile` — `components/date-filter/date-range-filter-tile/date-range-filter-tile.tsx#DateRangeFilterTile`; `RelativeDateFilterTile` — `components/date-filter/relative-date-filter-tile/relative-date-filter-tile.tsx#RelativeDateFilterTile`; `DateFilter` — `components/date-filter/date-filter/date-filter.tsx#DateFilter` |
| Cascading    | `CascadingFilterTile` — `components/cascading-filter-tile/cascading-filter-tile.tsx#CascadingFilterTile`                                                                                                                                                                                                                                   |
| Shell        | `FilterTileContainer` — `components/filter-tile-container.tsx#FilterTileContainer`; `CustomFilterTile` — `components/custom-filter-tile.tsx#CustomFilterTile`; `UnsupportedFilterTile` — `components/unsupported-filter-tile.tsx#UnsupportedFilterTile`                                                                                    |
| Panel        | `FiltersPanel` — `components/filters-panel/filters-panel.tsx#FiltersPanel`                                                                                                                                                                                                                                                                 |
| Editor       | `FilterEditorPopover` — `components/filter-editor-popover/filter-editor-popover.tsx#FilterEditorPopover`; `FilterEditor` — `components/filter-editor-popover/filter-editor.tsx#FilterEditor`                                                                                                                                               |
| Hooks        | `useGetFilterMembers` — `hooks/use-get-filter-members.ts#useGetFilterMembers`; `useSynchronizedFilter` — `hooks/use-synchronized-filter.ts#useSynchronizedFilter`                                                                                                                                                                          |
| Conditions   | `CRITERIA_FILTER_MAP` — `components/criteria-filter-tile/criteria-filter-operations.ts#CRITERIA_FILTER_MAP`                                                                                                                                                                                                                                |
| Menu targets | `FilterTileMenuTargets` — `components/filter-tile/filter-tile-menu-targets.ts#FilterTileMenuTargets`                                                                                                                                                                                                                                       |

Public-API level is decided per symbol by which barrel re-exports it
(`packages/sdk-ui/src/public-api/public.ts`, `alpha.ts`, or the `internal` module barrel). In
this domain: `FilterTile` with its config and menu types, `MemberFilterTile`,
`CriteriaFilterTile`, `DateRangeFilterTile`, `RelativeDateFilterTile`, `FiltersPanel`,
`FilterVariant` and `useGetFilterMembers` with its types are **public**; `CascadingFilterTile`
and `CustomFilterTile` are **@alpha**; `DateFilter` is **@internal**. The filter editor,
`FilterTileContainer`, `UnsupportedFilterTile`, `useSynchronizedFilter` and everything under
`shared/` are exported from no package entry. Several members of the public config and props
types carry a lower tag (`@alpha`, `@internal`); each concept doc lists them.

## Module map

| Concept doc                                                                | Source                                                                                                    | What it covers                                                              |
| -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| [FilterTile dispatcher and tile config](./filter-tile.md)                  | `components/filter-tile`                                                                                  | Dispatch by filter type, `FilterTileConfig`, menu targets                   |
| [Tile shell, custom and unsupported tiles](./filter-tile-container.md)     | `components/filter-tile-container.tsx`, `custom-filter-tile.tsx`, `unsupported-filter-tile.tsx`, `shared` | Shared chrome, collapse, lock and menu items, `CustomFilterTile`            |
| [MemberFilterTile](./member-filter-tile.md)                                | `components/member-filter-tile`, `shared/members-filter-selection.ts`                                     | Props, member list, pills, selection rules                                  |
| [CriteriaFilterTile](./criteria-filter-tile.md)                            | `components/criteria-filter-tile`                                                                         | Props, the condition table, menu and display                                |
| [Date range and relative date tiles](./date-filter-tiles.md)               | `components/date-filter`                                                                                  | `DateRangeFilterTile`, `RelativeDateFilterTile`, `DateFilter`, date limits  |
| [CascadingFilterTile](./cascading-filter-tile.md)                          | `components/cascading-filter-tile`, `shared/cascading-levels.ts`                                          | Level tiles, level dependency, group-level lock and menu                    |
| [FiltersPanel and filter relations tile](./filters-panel.md)               | `components/filters-panel`                                                                                | Props and config, add, edit, reorder and delete, relations tile             |
| [Filter editor popover](./filter-editor-popover.md)                        | `components/filter-editor-popover`                                                                        | Textual, numerical and datetime editors, condition sections, editor context |
| [useGetFilterMembers and useSynchronizedFilter](./filter-members-hooks.md) | `hooks`, `helpers.ts`                                                                                     | Member query, parent and background filters, paging, the sync contract      |

Not documented separately: `components/common` (inputs, buttons, dropdown, radio, checkbox,
switch, reorderable list) and `components/icons` are presentational building blocks used by the
tiles, the panel and the editor.

## Cross-cutting invariants

1. **Every tile state change is a cloned filter sent through the change callback.** That
   includes lock (`shared/clone-filter-and-toggle-locked.ts#cloneFilterAndToggleLocked`), expand and collapse
   (`shared/filter-tile-collapsed.ts#getFilterTileCollapseProps`) and enable and disable
   (`packages/sdk-ui/src/shared/utils/filters.ts#cloneFilterAndToggleDisabled`), not only value changes. Clone with
   `cloneFilter`, which restores the prototype after `cloneDeep`
   (`packages/sdk-ui/src/shared/utils/filters.ts#cloneFilter`). See
   [filter-tile-container](./filter-tile-container.md).
2. **Expand state lives on the filter.** `config.collapsed` defaults to collapsed
   (`shared/filter-tile-collapsed.ts#isFilterTileCollapsed`), so an expand fires the change callback. Code that
   compares filters to detect a value change uses `areFiltersEqual`, which ignores `name`, `guid`
   and `config.collapsed`, and compares a cascading filter by its levels with the root
   `disabled`/`locked` applied (`packages/sdk-ui/src/shared/utils/filters-comparator.ts#areFiltersEqual`).
   `useFilterTileExpandedOnce` defers a tile's queries until its first expansion
   (`shared/filter-tile-collapsed.ts#useFilterTileExpandedOnce`).
3. **Tiles are controlled through one hook.** `useSynchronizedFilter` re-syncs local state from
   the prop when `filter.name` differs or `config.collapsed` differs (`hooks/use-synchronized-filter.ts#prevFilterFromPropsRef`,
   `#isFiltersEqual`) and carries `config.collapsed` over when an editor rebuilds the filter without it
   (`#filterToSet`). See
   [filter-members-hooks](./filter-members-hooks.md).
4. **Filter identity is `config.guid`.** The panel replaces, deletes and reorders by guid
   (`components/filters-panel/filters-panel.tsx#handleFilterChange`); a rebuilt filter that comes back with a
   new guid matches nothing. Editors therefore pass the edited filter's config back to
   `filterFactory`. See [filters-panel](./filters-panel.md).
5. **Hidden filters survive write-back.** Panel handlers operate on all filters, not the visible
   list (`components/filters-panel/filters-panel.tsx#handleFilterChange`). See
   [filters-panel](./filters-panel.md).
6. **Parent filters are the single restriction channel for member queries.** Cascading levels
   above the edited one and a members filter's `backgroundFilter` become `parentFilters`
   (`components/filters-panel/hooks/use-existing-filter-editing.tsx#getParentFilters`); search is a
   `contains` filter appended to the same list. See
   [filter-members-hooks](./filter-members-hooks.md) and
   [cascading-filter-tile](./cascading-filter-tile.md).
7. **One menu seam, one reserved id.** Every tile except cascading builds its menu with
   `useFilterTileMenuItems` (`shared/use-filter-tile-menu-items/use-filter-tile-menu-items.ts#useFilterTileMenuItems`);
   the lock item's id is `filter-tile-menu-lock`
   (`components/filter-tile/filter-tile-menu-targets.ts#Lock`). A tile with a menu item needs a menu
   provider above it: `useMenu` throws `errors.missingMenuRoot`
   (`packages/sdk-ui/src/infra/contexts/menu-provider/hooks/use-menu.ts#useMenu`), and the lock item
   is on by default. See [filter-tile](./filter-tile.md).
8. **Header, footer, menu, lock and collapse exist only in vertical arrangement.**
   `FilterTileContainer` renders them behind `isVertical(arrangement)`
   (`components/filter-tile-container.tsx#FilterTileContainer`, `#FilterTileContainer`). See
   [filter-tile-container](./filter-tile-container.md).
9. **`CRITERIA_FILTER_MAP` and `getFilterAttributeValueType` are shared registries.** The
   condition table (`components/criteria-filter-tile/criteria-filter-operations.ts#CRITERIA_FILTER_MAP`) also
   feeds the editor's condition sections and the filter widget. The value-type classifier
   (`shared/filter-attribute-value-type.ts#getFilterAttributeValueType`) decides both whether the panel offers Edit and
   which editor renders; a datetime calculated dimension returns `null` and is not editable
   (`#getFilterAttributeValueType`). See [criteria-filter-tile](./criteria-filter-tile.md) and
   [filter-editor-popover](./filter-editor-popover.md).
10. **Members selection semantics are shared with the filter widget.**
    `shared/members-filter-selection.ts` defines select-all and include-all for both the member
    tile and the widget's dropdown. See [member-filter-tile](./member-filter-tile.md) and
    [FilterWidget](../sdk-ui-widgets/filter-widget.md).

## Known deviations from repo patterns

Recorded so nobody copies them; each concept doc carries the detail.

- The change callback is `onChange` on the member, date range and cascading tiles and `onUpdate`
  on the criteria, relative date and custom tiles; `FilterTile` passes both
  (`components/filter-tile/filter-tile.tsx#FilterTile`).
- Rebuilding a filter keeps different parts of its config per tile: criteria passes only `guid`
  and `disabled` (`components/criteria-filter-tile/criteria-filter-tile.tsx#createFilter`),
  `withMembersFilterSelection` drops `locked` and `disabled`
  (`shared/members-filter-selection.ts#withMembersFilterSelection`), and the `NOT_BETWEEN` condition passes no
  config (`components/criteria-filter-tile/criteria-filter-operations.ts#CRITERIA_FILTER_MAP`).
- The cascading level dispatcher tests `isMembersFilter` twice and never `isNumericFilter`, so a
  numeric level renders the unsupported tile
  (`components/cascading-filter-tile/cascading-level-filter.tsx#CascadingLevelFilterTile`).
- `FilterTile` routes a measure filter to `CriteriaFilterTile`
  (`components/filter-tile/filter-tile.tsx#FilterTile`), but `filterToOption` has no measure case
  and throws (`components/criteria-filter-tile/criteria-filter-operations.ts#filterToOption`).
- `MemberFilterTile` sets `header.hasBackgroundFilter`
  (`components/member-filter-tile/member-filter-tile.tsx#design`) while the shell reads
  `header.hasBackgroundFilterIcon` (`components/filter-tile-container.tsx#FilterTileContainer`), so the
  background-filter icon never shows. The same lodash `merge` mutates its first argument.
- `CustomFilterTile` re-implements the disabled toggle inline instead of calling
  `cloneFilterAndToggleDisabled` (`components/custom-filter-tile.tsx#getFilterWithToggledDisabled`).
- The cascading tile has its own copy of the menu hooks, in a directory spelled
  `use-cascadding-filter-tile-menu-items`.
- Layering: `filters-panel/filters-panel.tsx#getDividerStyle` imports from the dashboarding domain;
  `filter-tile-container.tsx#FILTER_TILE_MIN_WIDTH` imports constants from `filters-panel/constants`;
  `member-filter-tile/member-list.tsx#ScrollWrapper` imports from the editor's `common/`;
  `shared/members-filter-selection.ts#SelectedMember` imports types from `components/member-filter-tile`.
- `helpers.ts#splitFiltersAndRelations` re-exports the filter-relations functions of `@sisense/sdk-data`, which the
  panel imports through `@/shared/utils/filter-relations` instead: two paths to one set of
  functions.
- `errors.unsupportedFilter` and `errors.filter.unsupportedDatetimeLevel` are thrown but have no
  entry in `packages/sdk-ui/src/infra/translation/resources/en.ts` (only a top-level
  `unsupportedFilter` at `#unsupportedFilter`).

## Related

- [sdk-data filters](../sdk-data/filters.md) - the `Filter` classes and `filterFactory` these
  components render and rebuild.
- [sdk-data filter relations](../sdk-data/filter-relations.md) - the filters-or-relations value
  `FiltersPanel` reads and writes.
- [Common filters](../sdk-ui-dashboarding/common-filters.md) - how a dashboard feeds its filters
  to the panel and applies them to widgets.
- [FilterWidget](../sdk-ui-widgets/filter-widget.md) - the widget that shares this domain's
  selection rules, condition table and hooks.
- [Monorepo architecture invariants](../architecture/overview.md) - the layer model this domain
  sits in.
