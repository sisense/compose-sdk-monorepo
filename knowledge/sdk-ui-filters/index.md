# sdk-ui filters

Descriptive map of `packages/sdk-ui/src/domains/filters` — the filter UI of `@sisense/sdk-ui`:
the filter tiles and their shared shell, the `FiltersPanel`, the filter editor popover, and the
member-query and filter-sync hooks. One concept doc per subsystem; start with the overview.

## Orientation

- [Filters overview](overview.md) - Domain purpose, module map, public-API levels, cross-cutting invariants.

## Tiles

- [FilterTile dispatcher and tile config](filter-tile.md) - Dispatch by filter type, `FilterTileConfig`, menu targets.
- [Tile shell, custom and unsupported tiles](filter-tile-container.md) - `FilterTileContainer` chrome, collapse, lock and menu items, `CustomFilterTile`, `UnsupportedFilterTile`.
- [MemberFilterTile](member-filter-tile.md) - Props, member list, pills, members selection rules.
- [CriteriaFilterTile](criteria-filter-tile.md) - Props, the condition table, menu and display.
- [Date range and relative date tiles](date-filter-tiles.md) - `DateRangeFilterTile`, `RelativeDateFilterTile`, the internal `DateFilter`, date limits.
- [CascadingFilterTile](cascading-filter-tile.md) - Level tiles, level dependency, group-level lock and menu.

## Panel and editor

- [FiltersPanel and filter relations tile](filters-panel.md) - Props and config, add, edit, reorder and delete, the relations tile.
- [Filter editor popover](filter-editor-popover.md) - Textual, numerical and datetime editors, condition sections, editor context, footer description.

## Hooks

- [useGetFilterMembers and useSynchronizedFilter](filter-members-hooks.md) - Member query, parent and background filters, paging, the prop-to-state sync contract.
