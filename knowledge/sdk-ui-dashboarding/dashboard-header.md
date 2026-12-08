---
type: Component
title: Dashboard header
description: The dashboard header bar — its config type, built-in item targets, the ordering/transform algorithm shared with widget headers, and the `dashboardHelpers` namespace including `withHeaderItem`.
resource: packages/sdk-ui/src/domains/dashboarding/components/dashboard-header
tags: [sdk-ui, dashboarding, component]
---

## Purpose

The header is a pure renderer over an ordered list of `HeaderItem`s: `Dashboard` supplies the built-ins, `DashboardContainer` prepends title and spacer, the shared resolver merges the user's `config.header.items` and applies `onBeforeRender`. This doc also covers `dashboard-helpers.ts` (`withHeaderItem` and the public `dashboardHelpers` namespace) and `hooks/use-dashboard-header-menu-item.tsx`, which build header items outside this folder.

## Entry point

| What                           | Where                                                                                                                                                                                                                                                                                                                                                                                    |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Component (not exported)       | `DashboardHeader` — `packages/sdk-ui/src/domains/dashboarding/components/dashboard-header/dashboard-header.tsx#DashboardHeader`                                                                                                                                                                                                                                                          |
| Config types (public)          | `DashboardHeaderConfig` `dashboard-header-config.ts#DashboardHeaderConfig`, `DashboardHeaderItem` `#DashboardHeaderItem`, `#DashboardHeaderItemPosition`, `#DashboardHeaderItemSize`, `#DashboardHeaderItemComponent`, `#DashboardHeaderItemComponentProps`, `#DashboardResolvedHeaderItem`, `#DashboardHeaderItemsTransform` — `components/dashboard-header/dashboard-header-config.ts` |
| Targets (public)               | `DashboardHeaderTargets` `dashboard-header-targets.ts#DashboardHeaderTargets`, `DashboardHeaderTarget` `#DashboardHeaderTarget` — `components/dashboard-header/dashboard-header-targets.ts`                                                                                                                                                                                              |
| Title item                     | `createDashboardTitleItem` `dashboard-header-title.tsx#createDashboardTitleItem`, `#DashboardHeaderTitle` (not exported) — `components/dashboard-header/dashboard-header-title.tsx`                                                                                                                                                                                                      |
| Layout constants               | `DASHBOARD_HEADER_HEIGHT = 48`, `DASHBOARD_HEADER_ITEM_SIZE = 28`, `DASHBOARD_HEADER_ITEMS_GAP = 10` — `components/dashboard-header/constants.ts#DASHBOARD_HEADER_HEIGHT`, `#DASHBOARD_HEADER_ITEM_SIZE`, `#DASHBOARD_HEADER_ITEMS_GAP`                                                                                                                                                  |
| Menu item hook (not exported)  | `useDashboardHeaderMenuItem` — `packages/sdk-ui/src/domains/dashboarding/hooks/use-dashboard-header-menu-item.tsx#useDashboardHeaderMenuItem`                                                                                                                                                                                                                                            |
| Transformer (@sisenseInternal) | `withHeaderItem` — `packages/sdk-ui/src/domains/dashboarding/dashboard-helpers.ts#withHeaderItem`; `modules/sisense-internal/public-api/sisense-internal.ts#withHeaderItem`                                                                                                                                                                                                              |
| Namespace (public)             | `dashboardHelpers` — `export * as` at `packages/sdk-ui/src/public-api/public.ts#dashboardHelpers`                                                                                                                                                                                                                                                                                        |
| Shared resolver                | `resolveHeaderItems` — `packages/sdk-ui/src/domains/shared/header/resolve-header-items.ts#resolveHeaderItems`; `HeaderItem` — `shared/header/types.ts#HeaderItem`                                                                                                                                                                                                                        |

## Contract

### Targets (`dashboard-header-targets.ts#DashboardHeaderTargets`, verbatim)

```ts
export const DashboardHeaderTargets = {
  Title: 'dashboard-header-title',
  Spacer: 'dashboard-header-spacer',
  EditModeToolbar: 'dashboard-header-edit-mode-toolbar',
  EditToggle: 'dashboard-header-edit-toggle',
  FilterToggle: 'dashboard-header-filter-toggle',
  Menu: 'dashboard-header-menu',
} as const;
```

### Config (`dashboard-header-config.ts`)

```ts
interface DashboardHeaderConfig {
  visible?: boolean; // default true (resolved by isDashboardHeaderVisible)
  items?: DashboardHeaderItem[]; // ids must not collide with DashboardHeaderTargets
  onBeforeRender?: (
    items: ReadonlyArray<DashboardResolvedHeaderItem>,
  ) => DashboardResolvedHeaderItem[];
}
interface DashboardHeaderItem {
  id: string;
  component: DashboardHeaderItemComponent; // (props: DashboardHeaderItemComponentProps) => ReactNode
  position?: DashboardHeaderItemPosition;
  size?: DashboardHeaderItemSize;
}
type DashboardHeaderItemPosition =
  | { type: 'auto' }
  | { type: 'first' }
  | { type: 'last' }
  | { type: 'before'; target: DashboardHeaderTarget | string }
  | { type: 'after'; target: DashboardHeaderTarget | string };
```

### Rendering order

1. Skeleton, in declared order: `[Title, Spacer, EditModeToolbar, EditToggle, FilterToggle, Menu]` — title + spacer from `components/dashboard-container.tsx#items`, the rest from `dashboarding/dashboard.tsx#headerItems`. Built-ins carry `fill` (`'truncate'` title, `'grow'` spacer, `'content'` buttons) and may be `hidden: true` anchors (`shared/header/types.ts#HeaderItemFill`, `#hidden`).
2. User items (`resolve-header-items.ts#computeOrder`): `first` prepended, `last` appended, `auto` inserted right after the spacer (`autoAnchorId: DashboardHeaderTargets.Spacer`, `dashboard-header.tsx#autoAnchorId`), then `before`/`after` groups placed relative to their target, retried until no progress; groups with an unknown target are `console.error`-ed and dropped (`resolve-header-items.ts#computeOrder`).
3. Hidden built-ins are removed (`#resolveHeaderItems`), `onBeforeRender` runs on the remaining public shape (`#transformed`), duplicate ids after the transform throw (`#seenAfterTransform`).
4. `HeaderItemsRenderer` lays the result out as one flex row (`data-testid="header-items-row"`, `shared/header/header-items-renderer.tsx#HeaderItemsRenderer`); each cell is `data-testid="csdk-<item id>"` (`shared/header/header-item-cell.tsx#HEADER_ITEM_TESTID_PREFIX`, `#getHeaderItemTestId`).

User item ids that match a built-in are `console.error`-ed and skipped (`resolve-header-items.ts#filterUserItems`); duplicate ids within `items` throw (`#filterUserItems`).

### `dashboardHelpers` namespace (`dashboard-helpers.ts`)

| Export                                                                                        | Line                                                                                                | Level            |
| --------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | ---------------- |
| `replaceFilters`, `addFilter`, `addFilters`, `replaceFilter`, `removeFilter`, `removeFilters` | `#replaceFilters`, `#addFilter`, `#addFilters`, `#replaceFilter`, `#removeFilter`, `#removeFilters` | public           |
| `applyJtdConfig(dashboard, widgetOid, config)`, `applyJtdConfigs(dashboard, record)`          | `#applyJtdConfig`, `#applyJtdConfigs`                                                               | public           |
| `withHeaderItem(item)(dashboard)` — appends to `config.header.items`                          | `#withHeaderItem`                                                                                   | @sisenseInternal |

All return a new `DashboardProps`; the filter helpers delegate to `@/domains/filters/helpers` transformers (`domains/filters/helpers.ts#withAddedFilter`, `#withAddedFilters`, `#withReplacedFilter`, `#withoutFilter`, `#withoutFilters`).

## How it connects

- `Dashboard` builds `editModeToolbarItem` (`dashboarding/dashboard.tsx#editModeToolbarItem`), `editToggleItem` (`#editToggleItem`), `filterToggleItem` (`#filterToggleItem`) and `menuItem` via `useDashboardHeaderMenuItem(headerToolbarMenuItemSections)` (`hooks/use-dashboard-header-menu-item.tsx#useDashboardHeaderMenuItem`); the menu item is `hidden` when there are no sections (`#hidden`) — currently only the edit-mode "columns" section (`dashboarding/dashboard.tsx#headerToolbarMenuItemSections`).
- `DashboardContainer` renders the header only when `isDashboardHeaderVisible(config)` (`components/dashboard-container.tsx#isHeaderVisible`) and passes `headerConfig = composedConfig?.header` (`dashboarding/dashboard.tsx#headerConfig`) — i.e. after module customizations, which is what makes `withHeaderItem` work from a [Dashboard module](./dashboard-module.md) customization.
- Theme: background/text/divider from `theme.dashboard.toolbar.*` (`dashboard-header/dashboard-header.tsx#DashboardHeaderContainer`); toggle buttons take `themeSettings.dashboard.toolbar.primaryTextColor` (`dashboarding/dashboard.tsx#primaryTextColor`).
- Same resolver powers widget headers (`WidgetHeaderTargets`, `public.ts#WidgetHeaderTargets`) — keep behaviour changes in `shared/header`, not here.

## Invariants and traps

1. Built-in items must always be present — hidden, never omitted — so `before`/`after` targets stay valid as config changes (`dashboarding/dashboard.tsx#editModeToolbarItem`; edit toggle `#editToggleItem`, filter toggle `#filterToggleItem`). A hidden built-in never reaches `onBeforeRender`, so `onBeforeRender` cannot un-hide the filter toggle; enable it via config instead.
2. `DashboardConfig.header` gets no defaults (`dashboarding/constants.ts#DEFAULT_DASHBOARD_CONFIG`); `header.visible` undefined falls back to deprecated `toolbar.visible`, warning once per session (`dashboarding/utils.ts#hasWarnedToolbarVisibleDeprecated`, `#isDashboardHeaderVisible`).
3. The title is the only item allowed to shrink (`fill: 'truncate'`, `dashboard-header-title.tsx#createDashboardTitleItem`); the container uses `width: 0; min-width: 100%` so a long title ellipsizes instead of widening the dashboard (`dashboard-header.tsx#DashboardHeaderContainer`).
4. `withHeaderItem` appends — a customization applied on every render must therefore guard against adding the same id twice (see [useComposedDashboard](./composed-dashboard.md) trap 3).
5. `DashboardHeaderItemPosition.target` accepts any `string`, so a typo is a runtime `console.error` + dropped item, not a type error (`dashboard-header-config.ts#DashboardHeaderItemPosition`).
6. `applyJtdConfig(s)` silently drop unknown widget ids with a `console.warn` (`dashboard-helpers.ts#applyJtdConfig`, `#applyJtdConfigs`) rather than throwing.

## Related

- [Dashboard and DashboardById](./dashboard-components.md) - where the built-in items are created
- [Dashboard module](./dashboard-module.md) - customizations that inject header items with `withHeaderItem`
- [Jump to dashboard](./jump-to-dashboard.md) - `JumpToDashboardConfig` consumed by `applyJtdConfig(s)`
- [Editable layout](./editable-layout.md) - the edit-mode toolbar rendered in the `EditModeToolbar` slot
- [Filters](../sdk-data/filters.md) - `Filter` operands of the filter helpers
