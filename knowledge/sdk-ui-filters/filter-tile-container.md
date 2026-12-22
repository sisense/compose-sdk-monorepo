---
type: Component
title: Tile shell, custom and unsupported tiles
description: The shared filter tile chrome (header, collapse, lock, linked and disabled states, footer), the helpers that build its menu and persist its expand state, and the two tiles that are little more than the shell.
resource: packages/sdk-ui/src/domains/filters
tags: [sdk-ui, filters, component, filter-tile, menu, lock]
---

## Purpose

`FilterTileContainer` is the frame every filter tile renders into: header with title, collapse arrow, edit and menu buttons, the content slot, and a footer with delete and the enable/disable switch. The `shared/` helpers next to it build the tile menu (lock item included), keep the expand state on the filter, and classify an attribute's value type. `CustomFilterTile` and `UnsupportedFilterTile` are the shell plus one line of content.

## Entry point

Paths are relative to `packages/sdk-ui/src/domains/filters/`. Only `CustomFilterTile`, its props and the `FilterVariant` type leave the package.

| What             | Where                                                                                                                                                                                                          | API level                                                                 |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Shell            | `FilterTileContainer` — `components/filter-tile-container.tsx#FilterTileContainer`                                                                                                                             | not exported                                                              |
| Design options   | `#FilterTileDesignOptions`, `#CompleteFilterTileDesignOptions`, defaults `#defaultDesign` — `components/filter-tile-container.tsx`                                                                             | not exported                                                              |
| Custom tile      | `CustomFilterTile` `custom-filter-tile.tsx#CustomFilterTile`, `#CustomFilterTileProps` — `components/custom-filter-tile.tsx`                                                                                   | `@alpha` (`packages/sdk-ui/src/public-api/alpha.ts#CustomFilterTile`)     |
| Unsupported tile | `UnsupportedFilterTile` `unsupported-filter-tile.tsx#UnsupportedFilterTile`, `#UnsupportedFilterTileProps` — `components/unsupported-filter-tile.tsx`                                                          | not exported                                                              |
| Menu items       | `useFilterTileMenuItems` — `shared/use-filter-tile-menu-items/use-filter-tile-menu-items.ts#useFilterTileMenuItems`                                                                                            | not exported                                                              |
| Lock item        | `useFilterTileLockMenuItem` — `shared/use-filter-tile-menu-items/use-filter-tile-lock-menu-item.ts#useFilterTileLockMenuItem`                                                                                  | not exported                                                              |
| Lock toggle      | `cloneFilterAndToggleLocked` — `shared/clone-filter-and-toggle-locked.ts#cloneFilterAndToggleLocked`                                                                                                           | not exported                                                              |
| Menu button      | `FilterTileMenuButton` — `shared/filter-tile-menu-button.tsx#FilterTileMenuButton`                                                                                                                             | not exported                                                              |
| Expand state     | `cloneFilterAndSetCollapsed` `filter-tile-collapsed.ts#cloneFilterAndSetCollapsed`, `#getFilterTileCollapseProps`, `#useFilterTileExpandedOnce` — `shared/filter-tile-collapsed.ts`                            | not exported                                                              |
| Value type       | `FilterAttributeValueType` `filter-attribute-value-type.ts#FilterAttributeValueType`, `#getFilterAttributeValueType`, `#getFilterEditorValueType` (deprecated alias) — `shared/filter-attribute-value-type.ts` | not exported                                                              |
| Content padding  | `FilterContentDisplay` — `components/common/filter-content-display.tsx#FilterContentDisplay`                                                                                                                   | not exported                                                              |
| Arrangement      | `FilterVariant` `filter-utils.ts#FilterVariant`, `#isVertical` — `components/common/filter-utils.ts`                                                                                                           | type `@public` (`packages/sdk-ui/src/public-api/public.ts#FilterVariant`) |

## Contract

### Design options and defaults (`filter-tile-container.tsx#defaultDesign`)

```text
header.shouldBeShown            true
header.hasBorder                true
header.isCollapsible            true
header.hasBackgroundFilterIcon  false
header.disableGroupHover        false
border.shouldBeShown            true
footer.shouldBeShown            true
```

### What each state renders (vertical arrangement)

| Control               | Shown when                                                                       | Line                                            |
| --------------------- | -------------------------------------------------------------------------------- | ----------------------------------------------- |
| Collapse arrow        | `!locked && design.header.isCollapsible && expandVisible`                        | `filter-tile-container.tsx#FilterTileContainer` |
| Lock icon             | `locked && !isDependent`                                                         | `#FilterTileContainer`                          |
| Edit button           | `onEdit && !disabled && !locked && !linked`; opacity 0 until tile hover or focus | `#FilterTileContainer`                          |
| Menu button           | `menuItems.length > 0 && !disabled`; rendered disabled and dimmed when `linked`  | `#FilterTileContainer`                          |
| Locked overlay        | `locked && design.header.shouldBeShown`; covers the content at 50 % opacity      | `#FilterTileContainer`                          |
| Linked indicator      | `linked`                                                                         | `#FilterTileContainer`                          |
| Footer                | `design.footer.shouldBeShown && (locked \|\| !!onDelete \|\| toggleVisible)`     | `#shouldShowFooter`                             |
| Delete button         | `onDelete && !locked`; disabled when `linked`                                    | `#FilterTileContainer`                          |
| Enable/disable switch | `!locked && toggleVisible`; disabled when `linked`                               | `#FilterTileContainer`                          |

`renderContent(collapsed, tileDisabled)` receives `tileDisabled = disabled || linked` (`#FilterTileContainer`). In `horizontal` arrangement the header and footer are not rendered at all (`#FilterTileContainer`).

### Strings read by tests, hosts and translators

```text
data-testid: csdk-filter-tile-container, expand-collapse-button, filter-edit-button,
  filter-delete-button, filter-tile-locked-overlay, filter-tile-linked-indicator,
  filter-tile-linked-info
class: csdk-filter-edit-button, csdk-accessible
aria-label: arrow-down, edit, trash-bin, Filter tile menu   (not translated)
switch input: role="switch", name="tile-switch"
i18n: filterTile.menu.lock, filterTile.menu.unlock, filterTile.toggleSwitch,
  filterTile.linkedToWidget.label, filterTile.linkedToWidget.tooltip,
  filterTile.linkedToWidget.infoAriaLabel, customFilterTileMessage, unsupportedFilterMessage
menu item id: filter-tile-menu-lock
layout: FILTER_TILE_MIN_WIDTH = 214, BORDER_COLOR = '#dadada', BORDER_THICKNESS = '1px'
  (components/filters-panel/constants.ts#BORDER_COLOR)
```

### Menu resolution (`use-filter-tile-menu-items.ts#lockEnabled`)

1. Lock item first, unless `config.actions.lockFilter.enabled === false`. Caption is `filterTile.menu.unlock` when `filter.config.locked`, else `filterTile.menu.lock`.
2. Then `config.header.menu.items`.
3. `resolveHeaderMenuItems` returns `[]` when `config.header.menu.enabled === false` and prunes empty submenus.

### Value type (`filter-attribute-value-type.ts#getFilterAttributeValueType`)

```text
'text' | 'numeric' | 'datetime' | null
```

A calculated dimension resolves by `dataType`; with no `dataType` it defaults to `'datetime'` when it is at a date level (a leveled calculated dimension) and to `'text'` otherwise. A datetime calculated dimension resolves to `null`, so it is not editable.

## How it connects

- **Tiles on the shell.** `MemberFilterTile`, `CriteriaFilterTile` (`components/criteria-filter-tile/criteria-filter-tile.tsx#CriteriaFilterTile`), `DateRangeFilterTile` (`components/date-filter/date-range-filter-tile/date-range-filter-tile.tsx#DateRangeFilterTile`), `RelativeDateFilterTile` (`components/date-filter/relative-date-filter-tile/relative-date-filter-tile.tsx#RelativeDateFilterTile`), `CascadingFilterTile` (`components/cascading-filter-tile/cascading-filter-tile.tsx#CascadingFilterTile`), plus the two tiles in this doc. All except cascading call `useFilterTileMenuItems`.
- **Theme.** The shell reads `general.backgroundColor`, `typography.primaryTextColor`, `secondaryTextColor` and `fontFamily` from `useThemeContext` (`filter-tile-container.tsx#FilterTileContainer`); disabled and linked tiles use `getSlightlyDifferentColor(bgColor, 0.1)`.
- **Menu.** `FilterTileMenuButton` opens the menu through `useMenu().openMenu` (`shared/filter-tile-menu-button.tsx#openMenu`) and converts items with `convertMenuItemToLegacySectionItem`. `resolveHeaderMenuItems` (`packages/sdk-ui/src/domains/shared/header/resolve-header-menu-items.ts#resolveHeaderMenuItems`) is the seam shared with the widget header menu: [Widget header](../sdk-ui-widgets/widget-header.md).
- **Expand state.** `getFilterTileCollapseProps` feeds `collapsed`/`onCollapsedChange` from `filter.config.collapsed`; `useSynchronizedFilter` re-applies the current value to a rebuilt filter (`hooks/use-synchronized-filter.ts#filterToSet`). `useFilterTileExpandedOnce` gates the member and date-limit queries.
- **Lock consumers.** Cross-filtering leaves locked filters untouched (`packages/sdk-ui/src/domains/dashboarding/common-filters/selection-utils.ts#removeLockedFilters`, `common-filters-connector.tsx#selectedFilters`): [Common filters](../sdk-ui-dashboarding/common-filters.md).
- **Value type consumers.** Filter editor (`components/filter-editor-popover/filter-editor.tsx#FilterEditor`, `utils.ts#getFilterAttributeValueType`), the panel's edit gate (`components/filters-panel/hooks/use-existing-filter-editing.tsx#isFilterSupportEditing`) and the filter widget (`packages/sdk-ui/src/domains/widgets/components/filter-widget/filter-widget-dropdown.tsx#FilterWidgetDropdown`, `chips-control.ts#isChipsControl`, `components/rank-filter.tsx#RankFilter`).
- **Linked.** Set by `FiltersPanel` for filters driven by a filter widget: [Filters panel](./filters-panel.md), [FilterWidget](../sdk-ui-widgets/filter-widget.md).

## Invariants and traps

1. `locked` hides controls; `linked` keeps them rendered but inert (`pointer-events: none` plus `disabled`, `rank-filter.tsx#disabled`). Do not treat them as the same state.
2. A tile with `disabled` shows no menu button (`filter-tile-container.tsx#menuItems`), so a disabled filter cannot be locked or unlocked from the tile.
3. `FilterTileMenuButton` throws `errors.missingMenuRoot` without a menu provider above it (`packages/sdk-ui/src/infra/contexts/menu-provider/hooks/use-menu.ts`). A tile with any menu item, the default lock item included, needs that provider.
4. The expand state lives on the filter (`config.collapsed`, default collapsed, `shared/filter-tile-collapsed.ts#isFilterTileCollapsed`), so expanding a tile fires the tile's `onChange` with a cloned filter. Callers must not treat every `onChange` as a value change.
5. Without the `collapsed` prop the shell keeps local state and starts collapsed (`filter-tile-container.tsx#localCollapsed`). `CustomFilterTile` and `UnsupportedFilterTile` do not pass it; both default to a non-collapsible header.
6. The footer rule (`#shouldShowFooter`): a locked tile keeps an empty footer; an unlocked tile with no delete callback and a hidden switch drops it.
7. Clone a filter with `cloneFilter` (`packages/sdk-ui/src/shared/utils/filters.ts#cloneFilter`), which restores the prototype after `cloneDeep`. `CustomFilterTile` re-implements the disabled toggle inline (`components/custom-filter-tile.tsx#getFilterWithToggledDisabled`); non-conforming, do not copy — use `cloneFilterAndToggleDisabled`.
8. `UnsupportedFilterTile` passes neither `disabled` nor `onToggleDisabled` (`components/unsupported-filter-tile.tsx#UnsupportedFilterTile`): its switch renders checked and does nothing.
9. `CustomFilterTile` shows a copy of the filter JAQL minus `custom`, `isAdvanced` and `filterType` (`components/custom-filter-tile.tsx#storedJaql`); the filter's own JAQL keeps all three, so a stored custom filter is still reported as custom. Its TSDoc example passes `onChange`, but the prop is `onUpdate` (`#onUpdate`, `#CustomFilterTile`).
10. `header.hasBackgroundFilterIcon` is set to `true` only by `MemberFilterTile` (for a filter with a background filter and no parent filters); the cascading tile pins it to `false`. See trap 1 in [MemberFilterTile](./member-filter-tile.md).
11. The cascading tile has its own copy of the menu hooks (`components/cascading-filter-tile/use-cascading-filter-tile-menu-items/`) and disables the default lock item on each level (`components/cascading-filter-tile/cascading-level-filter.tsx#lockFilter`). A change to lock behaviour must be made in both.

## Related

- [FilterTile dispatcher and tile config](./filter-tile.md) - `FilterTileConfig` and the reserved menu id
- [MemberFilterTile](./member-filter-tile.md), [CriteriaFilterTile](./criteria-filter-tile.md), [Date filter tiles](./date-filter-tiles.md), [CascadingFilterTile](./cascading-filter-tile.md) - the tiles built on the shell
- [Filter editor popover](./filter-editor-popover.md) - opened by the edit button; uses the value type
- [Filter members hooks](./filter-members-hooks.md) - `useSynchronizedFilter`
- [Widget header](../sdk-ui-widgets/widget-header.md) - the other user of `resolveHeaderMenuItems`
- [Filters](../sdk-data/filters.md) - `config.locked`, `config.disabled`, `config.collapsed`
