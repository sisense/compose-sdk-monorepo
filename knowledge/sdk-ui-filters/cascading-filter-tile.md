---
type: Component
title: CascadingFilterTile
description: The tile for a cascading (dependent) filter, which renders one tile per level, scopes each level by the levels above it and clears the levels below a changed one.
resource: packages/sdk-ui/src/domains/filters/components/cascading-filter-tile
tags: [sdk-ui, filters, component, cascading, tile]
---

## Purpose

`CascadingFilterTile` renders a `CascadingFilter` as a stack of level tiles inside one header-less container that owns the group's enable switch and delete button. Each level is an ordinary filter tile. A members level queries its members scoped by the levels above it, and still lists a member that is already selected even when those levels exclude it (`allowMissingMembers`, applied in `hooks/use-get-filter-members.ts#useGetFilterMembersInternal`); other level types are not scoped, and a value change at one level empties the selections of the members levels below it (date and criteria levels keep their value). Paths are relative to `packages/sdk-ui/src/domains/filters` (`F`) unless they start with `packages/`.

## Entry point

| What                                                                                 | Where                                                                                                                                                    | API level                                                              |
| ------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| `CascadingFilterTile` (`asSisenseComponent`, `componentName: 'CascadingFilterTile'`) | `components/cascading-filter-tile/cascading-filter-tile.tsx#CascadingFilterTile`                                                                         | @alpha (`packages/sdk-ui/src/public-api/alpha.ts#CascadingFilterTile`) |
| `CascadingFilterTileProps`                                                           | `cascading-filter-tile.tsx#CascadingFilterTileProps`                                                                                                     | @alpha (`alpha.ts#CascadingFilterTileProps`)                           |
| `CascadingLevelFilterTile`, `CascadingLevelFilterTileProps`                          | `components/cascading-filter-tile/cascading-level-filter.tsx#CascadingLevelFilterTile`, `#CascadingLevelFilterTileProps`                                 | not exported                                                           |
| `useCascadingFilterTileMenuItems`                                                    | `components/cascading-filter-tile/use-cascadding-filter-tile-menu-items/use-cascadding-filter-tile-menu-items.ts#useCascadingFilterTileMenuItems`        | not exported                                                           |
| `useCascadingFilterTileLockMenuItem`                                                 | `components/cascading-filter-tile/use-cascadding-filter-tile-menu-items/use-cascadding-filter-tile-lock-menu-item.ts#useCascadingFilterTileLockMenuItem` | not exported                                                           |
| `withLevelsBelowCleared`                                                             | `shared/cascading-levels.ts#withLevelsBelowCleared`                                                                                                      | not exported                                                           |

The directory `use-cascadding-filter-tile-menu-items` is spelled with a double `d` in source; the hooks inside it are spelled `Cascading`. No Angular or Vue wrapper exists for this tile.

## Contract

Props (`cascading-filter-tile.tsx#CascadingFilterTileProps`): `filter` (typed `Filter`, must be a `CascadingFilter`) and `onChange` are required; `dataSource`, `arrangement`, `onDelete`, `onEdit(levelIndex)` and `config` are optional; `renderHeaderTitle` is `@internal` and applies to the first level only (`#renderContent`).

Level-clearing transformer, verbatim (`shared/cascading-levels.ts#withLevelsBelowCleared`):

```ts
export const withLevelsBelowCleared =
  (changedLevelIndex: number) =>
  (levels: readonly Filter[]): Filter[] =>
    levels.map((level, index) =>
      index > changedLevelIndex && isMembersFilter(level)
        ? filterFactory.members(level.attribute, [], level.config)
        : level,
    );
```

Design options the two layers pass to `FilterTileContainer` (`cascading-filter-tile.tsx#design`, `cascading-level-filter.tsx#cascadingLevelTileDesign`):

```ts
// group container
design={{ header: { shouldBeShown: false, disableGroupHover: true } }}

// every level tile
const cascadingLevelTileDesign: CompleteFilterTileDesignOptions = {
  header: {
    shouldBeShown: true,
    isCollapsible: true,
    hasBorder: false,
    hasBackgroundFilterIcon: false,
    disableGroupHover: false,
  },
  border: { shouldBeShown: false },
  footer: { shouldBeShown: false },
} as const;
```

Menu item id and captions (`F/components/filter-tile/filter-tile-menu-targets.ts#Lock`, `use-cascadding-filter-tile-lock-menu-item.ts#lockCaption`):

```text
id:    filter-tile-menu-lock
i18n:  filterTile.menu.lockGroup   filterTile.menu.unlockGroup
```

Level dispatch order (`cascading-level-filter.tsx#filterTile`):

| Guard                                                                         | Tile                                                   |
| ----------------------------------------------------------------------------- | ------------------------------------------------------ |
| `isMembersFilter`                                                             | `MemberFilterTile` with `parentFilters`                |
| `isDateRangeFilter`                                                           | `DateRangeFilterTile` with `tiled`                     |
| `isRelativeDateFilter`                                                        | `RelativeDateFilterTile` with `arrangement="vertical"` |
| `isMeasureFilter \|\| isMembersFilter \|\| isTextFilter \|\| isRankingFilter` | `CriteriaFilterTile`                                   |
| `isCustomFilter`                                                              | `CustomFilterTile`                                     |
| otherwise                                                                     | `UnsupportedFilterTile`                                |

## How each level depends on the previous ones

1. `renderContent` walks `filter.filters` in order and gives level `i` the array of levels `0..i-1` as `parentFilters` (`cascading-filter-tile.tsx#parentFilters`, `#renderContent`).
2. `MemberFilterTile` adds its search filter to `parentFilters` and passes them to the members query (`F/components/member-filter-tile/member-filter-tile.tsx#MemberFilterTile`), so a level lists only members that exist under the selections above. It shows the dependency triangle when `parentFilters` is non-empty (`#isDependent`). See [MemberFilterTile](./member-filter-tile.md) and [Filter members hooks](./filter-members-hooks.md).
3. A level change runs `handleLevelFilterChange` (`cascading-filter-tile.tsx#handleLevelFilterChange`): replace the level, and if `areFiltersEqual` reports a value change (`packages/sdk-ui/src/shared/utils/filters-comparator.ts#areFiltersEqual`), apply `withLevelsBelowCleared(index)`. The result is rebuilt with `filterFactory.cascading(newLevelFilters, filter.config)` and sent through `updateFilter`.
4. Root config flows down: the `CascadingFilter.filters` getter applies the root `disabled` and `locked` to every level each time it is read (`packages/sdk-data/src/dimensional-model/filters/filters.ts#CascadingFilter`).

## How it connects

- Rendered by `FilterTile` for `isCascadingFilter`, the last branch before the unsupported tile (`F/components/filter-tile/filter-tile.tsx#FilterTile`). See [FilterTile](./filter-tile.md).
- Calls `useSynchronizedFilter<CascadingFilter>` (`F/hooks/use-synchronized-filter.ts#useSynchronizedFilter`), `cloneFilterAndToggleDisabled`, and renders [FilterTileContainer](./filter-tile-container.md) (`cascading-filter-tile.tsx#CascadingFilterTile`).
- Menu: `useCascadingFilterTileMenuItems` builds `[lock-group item, ...config.header.menu.items]` through `resolveHeaderMenuItems` (`use-cascadding-filter-tile-menu-items.ts#useCascadingFilterTileMenuItems`); the lock item calls `cloneFilterAndToggleLocked` on the whole cascading filter (`#onLockToggle`, `F/shared/clone-filter-and-toggle-locked.ts#cloneFilterAndToggleLocked`). The list is injected into every level through a level config with `lockFilter.enabled: false` (`cascading-level-filter.tsx#filterTileConfig`).
- Editing a level: `onEdit(levelIndex)` (`cascading-filter-tile.tsx#renderContent`) reaches the filters panel, whose `useExistingFilterEditing` applies the same `withLevelsBelowCleared` when the popover returns a changed level (`F/components/filters-panel/hooks/use-existing-filter-editing.tsx#levels`). See [FiltersPanel](./filters-panel.md), [Filter editor popover](./filter-editor-popover.md).
- Theme: the separator between levels is `getSlightlyDifferentColor(themeSettings.general.backgroundColor, TRIANGLE_COLOR_ADJUSTMENT)` (`cascading-level-filter.tsx#CascadingLevelFilterTile`, `#style`).
- Dashboards split a cascading filter into its levels for cross-filtering and reassemble it afterwards: [Common filters](../sdk-ui-dashboarding/common-filters.md). Factory and class: [sdk-data filters](../sdk-data/filters.md).

## Invariants and traps

1. Lock, enable/disable and delete are group operations. The per-level lock item is switched off and replaced by the group item, which reuses the id `filter-tile-menu-lock`; the group container's header is hidden, so its switch and delete button sit in the one footer under all levels (`cascading-filter-tile.tsx#disabled`).
2. Expanding or collapsing a level must not clear the levels below. The guard is `areFiltersEqual`, which ignores `name`, `guid` and `config.collapsed` (`filters-comparator.ts#areFiltersEqual`); a new config field that changes on a UI-only action must be excluded there too.
3. `withLevelsBelowCleared` empties members levels only; a date or criteria level below a changed level keeps its value (`shared/cascading-levels.ts#withLevelsBelowCleared`).
4. Only `MemberFilterTile` receives `parentFilters`. A `DateRangeFilterTile` level gets none (`cascading-level-filter.tsx#filterTile`), so its date limits are not scoped by the levels above.
5. The fourth dispatch guard repeats `isMembersFilter` where `FilterTile` has `isNumericFilter` (`cascading-level-filter.tsx#CascadingLevelFilterTile` against `filter-tile.tsx#FilterTile`). A numeric level therefore renders `UnsupportedFilterTile`. Non-conforming; do not copy.
6. `linked` and `defaultDataSource` are not part of this tile: `FilterTile` spreads `linked` into it, and the props destructuring ignores it (`filter-tile.tsx#FilterTile`, `cascading-filter-tile.tsx#CascadingFilterTile`). A cascading tile is never rendered read-only as linked.
7. The `filters` getter, and `jaql()`, never change the level filters the cascading filter was built with (`packages/sdk-data/src/dimensional-model/filters/filters.ts#filters`, `#jaql`): a level whose `disabled`/`locked` differs from the root comes back as a copy, so it is a new object on every read, while a level that already matches comes back as the same object. Compare levels through the helpers, not by identity.
8. `handleLevelFilterChange` updates only when `filterFactory.cascading` returns a `CascadingFilter` (`cascading-filter-tile.tsx#newCascadingFilter`); a `null` from a level tile is dropped (`#onChange`).
9. `config.actions.expandFilter.visible` is carried to each level, not to the group container, because the expand control lives in the level headers (`cascading-filter-tile.tsx#toggleVisible`, `cascading-level-filter.tsx#toggleVisible`).
10. Two near-identical menu hook pairs exist: `F/shared/use-filter-tile-menu-items/` and `use-cascadding-filter-tile-menu-items/`. They differ only in the caption keys and the filter type; change both together.

## Related

- [FilterTile](./filter-tile.md) - dispatcher and `FilterTileConfig`
- [FilterTileContainer](./filter-tile-container.md) - design options, footer and lock rendering
- [MemberFilterTile](./member-filter-tile.md) - the level tile that consumes `parentFilters`
- [Filter members hooks](./filter-members-hooks.md) - the members query scoped by parent filters
- [CriteriaFilterTile](./criteria-filter-tile.md), [Date range and relative date tiles](./date-filter-tiles.md) - other level tiles
- [FiltersPanel](./filters-panel.md) - level editing through the popover
- [Overview](./overview.md) - domain map and shared invariants
- [Common filters](../sdk-ui-dashboarding/common-filters.md) - how dashboards split and reassemble cascading filters
- [sdk-data filters](../sdk-data/filters.md) - `CascadingFilter`, `filterFactory.cascading`
