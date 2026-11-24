---
type: Component
title: CascadingFilterTile
description: The tile for a cascading (dependent) filter, which renders one tile per level, scopes each level by the levels above it and clears the levels below a changed one.
resource: packages/sdk-ui/src/domains/filters/components/cascading-filter-tile
tags: [sdk-ui, filters, component, cascading, tile]
---

## Purpose

`CascadingFilterTile` renders a `CascadingFilter` as a stack of level tiles inside one header-less container that owns the group's enable switch and delete button. Each level is an ordinary filter tile. A members level queries its members scoped by the levels above it, and still lists a member that is already selected even when those levels exclude it (`allowMissingMembers`, `components/member-filter-tile/member-filter-tile.tsx:168`); other level types are not scoped, and a value change at one level empties the selections of the members levels below it (date and criteria levels keep their value). Paths are relative to `packages/sdk-ui/src/domains/filters` (`F`) unless they start with `packages/`.

## Entry point

| What                                                                                 | Where                                                                                                                    | API level                                             |
| ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------- |
| `CascadingFilterTile` (`asSisenseComponent`, `componentName: 'CascadingFilterTile'`) | `components/cascading-filter-tile/cascading-filter-tile.tsx:58`                                                          | @alpha (`packages/sdk-ui/src/public-api/alpha.ts:22`) |
| `CascadingFilterTileProps`                                                           | `cascading-filter-tile.tsx:21`                                                                                           | @alpha (`alpha.ts:23`)                                |
| `CascadingLevelFilterTile`, `CascadingLevelFilterTileProps`                          | `components/cascading-filter-tile/cascading-level-filter.tsx:80`, `:29`                                                  | not exported                                          |
| `useCascadingFilterTileMenuItems`                                                    | `components/cascading-filter-tile/use-cascadding-filter-tile-menu-items/use-cascadding-filter-tile-menu-items.ts:21`     | not exported                                          |
| `useCascadingFilterTileLockMenuItem`                                                 | `components/cascading-filter-tile/use-cascadding-filter-tile-menu-items/use-cascadding-filter-tile-lock-menu-item.ts:15` | not exported                                          |
| `withLevelsBelowCleared`                                                             | `shared/cascading-levels.ts:15`                                                                                          | not exported                                          |

The directory `use-cascadding-filter-tile-menu-items` is spelled with a double `d` in source; the hooks inside it are spelled `Cascading`. No Angular or Vue wrapper exists for this tile.

## Contract

Props (`cascading-filter-tile.tsx:21-48`): `filter` (typed `Filter`, must be a `CascadingFilter`) and `onChange` are required; `dataSource`, `arrangement`, `onDelete`, `onEdit(levelIndex)` and `config` are optional; `renderHeaderTitle` is `@internal` and applies to the first level only (`:128`).

Level-clearing transformer, verbatim (`shared/cascading-levels.ts:15-22`):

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

Design options the two layers pass to `FilterTileContainer` (`cascading-filter-tile.tsx:138-143`, `cascading-level-filter.tsx:61-75`):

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

Menu item id and captions (`F/components/filter-tile/filter-tile-menu-targets.ts:17`, `use-cascadding-filter-tile-lock-menu-item.ts:25`):

```text
id:    filter-tile-menu-lock
i18n:  filterTile.menu.lockGroup   filterTile.menu.unlockGroup
```

Level dispatch order (`cascading-level-filter.tsx:132-151`):

| Guard                                                                         | Tile                                                   |
| ----------------------------------------------------------------------------- | ------------------------------------------------------ |
| `isMembersFilter`                                                             | `MemberFilterTile` with `parentFilters`                |
| `isDateRangeFilter`                                                           | `DateRangeFilterTile` with `tiled`                     |
| `isRelativeDateFilter`                                                        | `RelativeDateFilterTile` with `arrangement="vertical"` |
| `isMeasureFilter \|\| isMembersFilter \|\| isTextFilter \|\| isRankingFilter` | `CriteriaFilterTile`                                   |
| `isCustomFilter`                                                              | `CustomFilterTile`                                     |
| otherwise                                                                     | `UnsupportedFilterTile`                                |

## How each level depends on the previous ones

1. `renderContent` walks `filter.filters` in order and gives level `i` the array of levels `0..i-1` as `parentFilters` (`cascading-filter-tile.tsx:113-116`, `:122`).
2. `MemberFilterTile` adds its search filter to `parentFilters` and passes them to the members query (`F/components/member-filter-tile/member-filter-tile.tsx:167`), so a level lists only members that exist under the selections above. It shows the dependency triangle when `parentFilters` is non-empty (`:285`). See [MemberFilterTile](./member-filter-tile.md) and [Filter members hooks](./filter-members-hooks.md).
3. A level change runs `handleLevelFilterChange` (`cascading-filter-tile.tsx:82-103`): replace the level, and if `areFiltersEqual` reports a value change (`packages/sdk-ui/src/shared/utils/filters-comparator.ts:61`), apply `withLevelsBelowCleared(index)`. The result is rebuilt with `filterFactory.cascading(newLevelFilters, filter.config)` and sent through `updateFilter`.
4. Root config flows down: the `CascadingFilter.filters` getter stamps the root `disabled` and `locked` onto every level each time it is read (`packages/sdk-data/src/dimensional-model/filters/filters.ts:422-429`).

## How it connects

- Rendered by `FilterTile` for `isCascadingFilter`, the last branch before the unsupported tile (`F/components/filter-tile/filter-tile.tsx:124-126`). See [FilterTile](./filter-tile.md).
- Calls `useSynchronizedFilter<CascadingFilter>` (`F/hooks/use-synchronized-filter.ts:20`), `cloneFilterAndToggleDisabled`, and renders [FilterTileContainer](./filter-tile-container.md) (`cascading-filter-tile.tsx:111`).
- Menu: `useCascadingFilterTileMenuItems` builds `[lock-group item, ...config.header.menu.items]` through `resolveHeaderMenuItems` (`use-cascadding-filter-tile-menu-items.ts:40-46`); the lock item calls `cloneFilterAndToggleLocked` on the whole cascading filter (`:29`, `F/shared/clone-filter-and-toggle-locked.ts:10`). The list is injected into every level through a level config with `lockFilter.enabled: false` (`cascading-level-filter.tsx:98-116`).
- Editing a level: `onEdit(levelIndex)` (`cascading-filter-tile.tsx:127`) reaches the filters panel, whose `useExistingFilterEditing` applies the same `withLevelsBelowCleared` when the popover returns a changed level (`F/components/filters-panel/hooks/use-existing-filter-editing.tsx:51-57`). See [FiltersPanel](./filters-panel.md), [Filter editor popover](./filter-editor-popover.md).
- Theme: the separator between levels is `getSlightlyDifferentColor(themeSettings.general.backgroundColor, TRIANGLE_COLOR_ADJUSTMENT)` (`cascading-level-filter.tsx:92-93`, `:155`).
- Dashboards split a cascading filter into its levels for cross-filtering and reassemble it afterwards: [Common filters](../sdk-ui-dashboarding/common-filters.md). Factory and class: [sdk-data filters](../sdk-data/filters.md).

## Invariants and traps

1. Lock, enable/disable and delete are group operations. The per-level lock item is switched off and replaced by the group item, which reuses the id `filter-tile-menu-lock`; the group container's header is hidden, so its switch and delete button sit in the one footer under all levels (`cascading-filter-tile.tsx:136-148`).
2. Expanding or collapsing a level must not clear the levels below. The guard is `areFiltersEqual`, which ignores `name`, `guid` and `config.collapsed` (`filters-comparator.ts:61-64`); a new config field that changes on a UI-only action must be excluded there too.
3. `withLevelsBelowCleared` empties members levels only; a date or criteria level below a changed level keeps its value (`shared/cascading-levels.ts:19`).
4. Only `MemberFilterTile` receives `parentFilters`. A `DateRangeFilterTile` level gets none (`cascading-level-filter.tsx:135`), so its date limits are not scoped by the levels above.
5. The fourth dispatch guard repeats `isMembersFilter` where `FilterTile` has `isNumericFilter` (`cascading-level-filter.tsx:138-141` against `filter-tile.tsx:115-120`). A numeric level therefore renders `UnsupportedFilterTile`. Non-conforming; do not copy.
6. `linked` and `defaultDataSource` are not part of this tile: `FilterTile` spreads `linked` into it, and the props destructuring ignores it (`filter-tile.tsx:88`, `cascading-filter-tile.tsx:60-69`). A cascading tile is never rendered read-only as linked.
7. The `filters` getter mutates the level objects it returns (`filters.ts:425-428`). Reading `filter.filters` is not side-effect free; compare or clone through the helpers, not by hand.
8. `handleLevelFilterChange` updates only when `filterFactory.cascading` returns a `CascadingFilter` (`cascading-filter-tile.tsx:98-102`); a `null` from a level tile is dropped (`:123-125`).
9. `config.actions.expandFilter.visible` is carried to each level, not to the group container, because the expand control lives in the level headers (`cascading-filter-tile.tsx:145-147`, `cascading-level-filter.tsx:94-106`).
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
