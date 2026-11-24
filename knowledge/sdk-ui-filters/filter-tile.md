---
type: Component
title: FilterTile dispatcher and tile config
description: The facade component that picks a filter tile by filter type, and the FilterTileConfig contract (header menu, lock, toggle and expand actions) shared by every tile.
resource: packages/sdk-ui/src/domains/filters/components/filter-tile
tags: [sdk-ui, filters, component, filter-tile, config]
---

## Purpose

`FilterTile` takes any `Filter` and renders the tile that matches its type, so a caller that holds a mixed filter list (a filters panel, a custom dashboard) needs one component. `FilterTileConfig` is the one configuration object every tile accepts: custom header menu items and the lock, toggle and expand switches.

## Entry point

Paths are relative to `packages/sdk-ui/src/domains/filters/components/filter-tile/`; `public.ts` is `packages/sdk-ui/src/public-api/public.ts`.

| What              | Where                                                                                                                                  | API level                                            |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| Component         | `FilterTile` — `filter-tile.tsx:67`                                                                                                    | `@public` (`public.ts:256`)                          |
| Props             | `FilterTileProps` — `filter-tile.tsx:28`                                                                                               | `@public` (`public.ts:257`)                          |
| Config root       | `FilterTileConfig` — `filter-tile-config.ts:182`                                                                                       | `@public` (`public.ts:258`)                          |
| Header config     | `FilterTileHeaderConfig` `:113`, `FilterTileMenuConfig` `:66` — `filter-tile-config.ts`                                                | `@public` (`public.ts:259`, `:261`)                  |
| Menu items        | `FilterTileMenuItem` `:59`, `FilterTileMenuActionItem` `:22`, `FilterTileMenuSubmenuItem` `:38`                                        | `@public` (`public.ts:262-264`)                      |
| Actions config    | `FilterTileActionsConfig` — `filter-tile-config.ts:125`                                                                                | `@public` (`public.ts:260`); two members `@internal` |
| Reserved menu ids | `FilterTileMenuTargets` `:10`, `FilterTileMenuTarget` `:25` — `filter-tile-menu-targets.ts`                                            | `@public` (`public.ts:265-266`)                      |
| Type barrel       | `types.ts:1` re-exports the seven config types; sibling tiles import `FilterTileConfig` from here                                      | not a package entry                                  |
| Angular wrapper   | `FilterTileComponent`, selector `csdk-filter-tile` — `packages/sdk-ui-angular/src/lib/components/filters/filter-tile.component.ts:106` | public in its package                                |
| Vue wrapper       | `FilterTile` — `packages/sdk-ui-vue/src/components/filters/filter-tile.ts:69`                                                          | public in its package                                |

## Contract

### Dispatch order (`filter-tile.tsx:92-139`)

First match wins; the guards come from `@sisense/sdk-data`.

| #   | Guard                                                                         | Tile                     | Extra props                                     |
| --- | ----------------------------------------------------------------------------- | ------------------------ | ----------------------------------------------- |
| 1   | `isCustomFilter`                                                              | `CustomFilterTile`       | —                                               |
| 2   | `isMembersFilter`                                                             | `MemberFilterTile`       | —                                               |
| 3   | `isDateRangeFilter`                                                           | `DateRangeFilterTile`    | `attribute as LevelAttribute`, `tiled`          |
| 4   | `isRelativeDateFilter`                                                        | `RelativeDateFilterTile` | `arrangement="vertical"`                        |
| 5   | `isMeasureFilter` \| `isNumericFilter` \| `isTextFilter` \| `isRankingFilter` | `CriteriaFilterTile`     | —                                               |
| 6   | `isCascadingFilter`                                                           | `CascadingFilterTile`    | —                                               |
| 7   | none                                                                          | `UnsupportedFilterTile`  | `design={{ header: { isCollapsible: false } }}` |

Props handed to tiles 1-6 (`filter-tile.tsx:79-90`): `attribute` and `title` from `filter.attribute`, `onChange` **and** `onUpdate` (both the caller's `onChange`), `onDelete`, `onEdit`, `config`, `renderHeaderTitle`, `linked`, and `dataSource` only when `defaultDataSource` is set.

### `FilterTileProps`

| Prop                | Type                               | Level       |
| ------------------- | ---------------------------------- | ----------- |
| `filter`            | `Filter`                           | public      |
| `onChange`          | `(filter: Filter \| null) => void` | public      |
| `onDelete`          | `() => void`                       | public      |
| `onEdit`            | `(levelIndex?: number) => void`    | public      |
| `defaultDataSource` | `DataSource`                       | public      |
| `config`            | `FilterTileConfig`                 | public      |
| `renderHeaderTitle` | `(title: ReactNode) => ReactNode`  | `@internal` |
| `linked`            | `boolean`                          | `@internal` |

### `FilterTileConfig`

```text
header.menu.enabled            boolean, default true    filter-tile-config.ts:76
header.menu.items              FilterTileMenuItem[]     filter-tile-config.ts:105
actions.lockFilter.enabled     boolean, default true    filter-tile-config.ts:146
actions.toggleFilter.visible   boolean, default true    filter-tile-config.ts:159   @internal
actions.expandFilter.visible   boolean, default true    filter-tile-config.ts:173   @internal
```

Menu item union, discriminated by `type` (`filter-tile-config.ts:4-59`):

```text
{ type: 'action';  id: string; caption: string; onClick: () => void }
{ type: 'submenu'; id: string; caption: string; items: FilterTileMenuItem[] }
```

Reserved menu id (`filter-tile-menu-targets.ts:17`):

```text
filter-tile-menu-lock
```

## How it connects

- **Consumers.** `FiltersPanel` renders one `FilterTile` per visible filter (`../filters-panel/filters-panel.tsx:323`) and builds its `config` from the panel's own `actions` (`:176-196`), merged per filter guid with the `header` from `filterTilePropsMap` (`:198-207`). See [Filters panel](./filters-panel.md).
- **Dashboard.** `linked` is `true` for guids in `filterWidgetLinkedIds`, derived in `packages/sdk-ui/src/domains/dashboarding/use-composed-dashboard.tsx:489`; `filterTilePropsMap` (extra header menu items) comes from `packages/sdk-ui/src/domains/dashboarding/convert-filter-to-widget/use-convert-filter-to-widget.ts:210`. See [Convert a filter into a widget](../sdk-ui-dashboarding/convert-filter-to-widget.md) and [FilterWidget](../sdk-ui-widgets/filter-widget.md).
- **Menu.** No tile reads `config.header.menu` directly. Every tile except the cascading one calls `useFilterTileMenuItems(filter, config, onChange)`, which prepends the lock item and resolves the list; `CascadingFilterTile` calls its own copy, `useCascadingFilterTileMenuItems` (`../cascading-filter-tile/cascading-filter-tile.tsx:78`), so a change to the menu or lock behaviour needs both hooks. See [Tile shell](./filter-tile-container.md) and [CascadingFilterTile](./cascading-filter-tile.md).
- **Wrappers.** The Angular and Vue wrappers adapt the Preact build of `FilterTile` and re-export `FilterTileMenuTargets` (`filter-tile.component.ts:38`, `filter-tile.ts:20`).
- **Filter classes and guards** are defined in sdk-data: [Filters](../sdk-data/filters.md).

## Invariants and traps

1. `isCustomFilter` is tested first on purpose (`filter-tile.tsx:91`): a custom filter must not reach a typed tile that would try to convert it.
2. Order matters between 2 and 5: a members filter never reaches `CriteriaFilterTile`. Add a new guard in the position that keeps the more specific type first.
3. `FilterTile` is not wrapped in `asSisenseComponent`; tracking and the error boundary belong to the tile it dispatches to. `UnsupportedFilterTile` has neither.
4. Tiles disagree on the change-callback name: `CustomFilterTile` takes `onUpdate`, the rest take `onChange`. `FilterTile` passes both (`filter-tile.tsx:82-83`); keep doing so.
5. The lock state is reported through `onChange` as a cloned filter with `config.locked` flipped. A caller that rebuilds the filter from its value drops the lock (`filter-tile-config.ts:137-139`).
6. Inside `FiltersPanel` a tile's `actions` always come from the panel; only `header` is taken from `filterTilePropsMap` (`../filters-panel/filters-panel.tsx:203`). A tile-level `actions.lockFilter` set there is ignored.
7. Custom item ids must be unique and must not equal `filter-tile-menu-lock`. Nothing checks this (enforced by intent only): the resolver only prunes empty submenus (`packages/sdk-ui/src/domains/shared/header/resolve-header-menu-items.ts:42`).
8. On a cascading tile `config.header.menu.items` appear in every level's menu, and the cascading "Lock Group" item reuses the id `filter-tile-menu-lock` (`filter-tile-menu-targets.ts:14-15`). See [CascadingFilterTile](./cascading-filter-tile.md).
9. `linked` is forwarded to every tile, but `CustomFilterTile` does not read it (`../custom-filter-tile.tsx:79-80`), so a linked custom filter is not rendered read-only.

## Related

- [Filters domain overview](./overview.md) - where the tiles sit in the domain
- [Tile shell, custom and unsupported tiles](./filter-tile-container.md) - the chrome, menu and lock every tile shares
- [MemberFilterTile](./member-filter-tile.md), [CriteriaFilterTile](./criteria-filter-tile.md), [Date filter tiles](./date-filter-tiles.md), [CascadingFilterTile](./cascading-filter-tile.md) - the dispatch targets
- [Filters panel](./filters-panel.md) - the main consumer and the source of `config`
- [Filters](../sdk-data/filters.md) - filter classes and type guards
