---
type: Module
title: Menu and modal providers
description: The context-menu and modal trees of sdk-ui — one root provider renders the single context menu or the modal stack, node providers proxy to it and can intercept menus with onBeforeMenuOpen, and useMenu / useModal hand the API to components.
resource: packages/sdk-ui/src/infra/contexts
tags: [sdk-ui, infra, context, menu, modal]
---

## Purpose

Components never render their own context menu or modal. They call `openMenu` or `openModal`, and the nearest root provider renders it. This gives a page one context menu at a time and one modal stack, and it lets an ancestor (a dashboard, a widget) intercept and rewrite any menu opened below it. Both trees follow the same pattern: the first provider in the tree becomes the root, and a provider nested inside it proxies to the root: a nested `ModalProvider` always becomes a node, a nested `MenuProvider` becomes a node only when it carries `onBeforeMenuOpen` and is a pass-through otherwise.

## Entry point

| What                                                                                                 | Level        | Where                                                                                                                                   |
| ---------------------------------------------------------------------------------------------------- | ------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| `MenuProvider` (`onBeforeMenuOpen?`, `children`)                                                     | not exported | `packages/sdk-ui/src/infra/contexts/menu-provider/menu-provider.tsx#MenuProvider`, `#MenuTreeRootProvider`, `#MenuTreeNodeProvider`     |
| `MenuContext` / `useMenuContext()` (returns `null` outside a tree)                                   | not exported | `menu-provider/menu-context.tsx#MenuContext`, `#useMenuContext`                                                                         |
| `useMenu()` returns `{ openMenu, closeMenu }`                                                        | not exported | `menu-provider/hooks/use-menu.ts#useMenu`                                                                                               |
| `useCombinedMenu({ combineMenus })` returns `{ openMenu }`                                           | not exported | `menu-provider/hooks/use-combined-menu.ts#useCombinedMenu`                                                                              |
| `MenuOptions`, `OpenMenuFn`                                                                          | not exported | `menu-provider/types.ts#MenuOptions`, `#OpenMenuFn`                                                                                     |
| `BeforeMenuOpenHandler`                                                                              | @internal    | `menu-provider/types.ts#BeforeMenuOpenHandler`; `packages/sdk-ui/src/modules/internal/public-api/internal.ts#BeforeMenuOpenHandler`     |
| `MenuIds`, `MenuSectionIds`                                                                          | not exported | `menu-provider/menu-ids.ts#MenuIds`, `#MenuSectionIds`                                                                                  |
| `ModalProvider`, `ModalTreeRootProvider`, `ModalTreeNodeProvider`                                    | not exported | `modal-provider/modal-provider.tsx#ModalProvider`, `#ModalTreeRootProvider`, `#ModalTreeNodeProvider`                                   |
| `ModalContext` / `useModalContext()`, `ModalOptions`, `ModalInstance`, `OpenModalFn`, `CloseModalFn` | not exported | `modal-provider/modal-context.tsx#ModalContext`, `#useModalContext`, `#ModalOptions`, `#ModalInstance`, `#OpenModalFn`, `#CloseModalFn` |
| `useModal()`                                                                                         | not exported | `modal-provider/use-modal.ts#useModal`                                                                                                  |
| Rendered menu: `ContextMenu`                                                                         | @public      | `packages/sdk-ui/src/shared/components/menu/context-menu/context-menu.tsx#ContextMenu`                                                  |

`MenuOptions.position` and `itemSections` use the public `MenuPosition` and `MenuItemSection` types.

## Contract

### Menu

```ts
type MenuOptions = {
  readonly id?: string;
  position: MenuPosition;
  itemSections: MenuItemSection[];
  onClose?: () => void;
  alignment?: MenuAlignment;
};
type BeforeMenuOpenHandler = (options: MenuOptions) => MenuOptions | null; // null cancels the open
```

- `MenuProvider` picks one of three shapes (`menu-provider/menu-provider.tsx#MenuProvider`). With no ancestor it becomes the root: it holds `menuOptions` state and renders one `ContextMenu`. Under a root, with `onBeforeMenuOpen` set, it becomes a node that runs the handler and forwards to the parent. Under a root without a handler, it is a pass-through fragment.
- Handlers chain from the inside out. Each node rewrites or cancels, then calls its parent's `openMenu`. The root applies its own handler last. On close, the root calls `menuOptions.onClose` and clears its state (`#MenuTreeRootProvider`).
- `useCombinedMenu` buffers every `MenuOptions` it receives and reopens one menu after each open. When more than one is buffered, it passes them all to `combineMenus`. The buffer is cleared in the `onClose` it sets on the combined menu (`menu-provider/hooks/use-combined-menu.ts#useCombinedMenu`).

`MenuIds` and `MenuSectionIds` (verbatim, `menu-provider/menu-ids.ts#MenuIds`, `#MenuSectionIds`). The ids are how interceptors recognize a menu:

```ts
enum MenuIds {
  WIDGET_POINTS_DRILLDOWN = 'widget-points-drilldown',
  WIDGET_POINTS_CROSSFILTERING = 'widget-points-crossfiltering',
}
enum MenuSectionIds {
  DRILLDOWN_CHART_POINTS_SELECTION = 'drilldown-chart-points-selection',
  DRILLDOWN_DRILL_DIRECTIONS = 'drilldown-drill-directions',
  CROSSFILTERING_CHART_POINTS_SELECTION = 'crossfiltering-chart-points-selection',
}
```

### Modal

```ts
interface ModalOptions {
  title?: string;
  content: React.ReactNode;
  width?: number;
  height?: number;
  measurement?: '%' | 'px';
}
type OpenModalFn = (options: ModalOptions) => Promise<string>; // resolves with the modal id
type CloseModalFn = (modalId?: string) => void; // no id: closes the top modal
// API: { openModal, closeModal, closeAllModals, getModalStack, isModalOpen }
```

- `ModalProvider` becomes a root when it has no ancestor, and a node otherwise. It never acts as a pass-through (`modal-provider/modal-provider.tsx#ModalProvider`).
- The root keeps a stack. For each modal it appends a hidden, fixed-position anchor `<div data-modal-anchor="modal-N">` to `document.body`, then renders a full-screen backdrop and a centered `Popover` with only `options.content`. The default size is 80% by 80% with `'%'`, or 1200 px by 800 px otherwise, capped at 95vw by 95vh, at z-index `1200 + index`. A click outside the paper closes that modal (`#ModalTreeRootProvider`).
- `openModal` resolves right after the push. It does not wait for the modal to close (`#ModalTreeRootProvider`).

### Errors (`TranslatableError`, sdk-ui namespace)

```text
errors.missingMenuRoot   'Missing initialized menu root'     thrown by useMenu outside a menu tree
errors.missingModalRoot  'Missing initialized modal root'    thrown by useModal outside a modal tree
```

The English strings come from `infra/translation/resources/en.ts#missingMenuRoot` and `#missingModalRoot`.

## How it connects

- Roots: `SisenseContextTree` and `CustomSisenseContextProvider` render `<MenuProvider><ModalProvider>{children}` inside the theme and module providers (`infra/contexts/sisense-context/sisense-context-tree.tsx#SisenseContextTree`, `sisense-context/custom-sisense-context-provider.tsx#CustomSisenseContextProvider`). A component marked `shouldHaveOwnMenuRoot` / `shouldHaveOwnModalRoot` gets its own root only when no ancestor provides one; see [Component and hook decorators](./component-decorators.md). `DrilldownWidget` sets the menu flag (`domains/drilldown/components/drilldown-widget/drilldown-widget.tsx#DrilldownWidget`) and `Dashboard` sets the modal flag (`domains/dashboarding/dashboard.tsx#Dashboard`).
- Interceptor nodes: `CommonWidget` wraps every widget in `<MenuProvider onBeforeMenuOpen={widgetProps.onBeforeMenuOpen}>` (`domains/widgets/components/common-widget/common-widget.tsx#CommonWidget`). Angular's `WidgetComponent.beforeMenuOpen` and Vue's widget `onBeforeMenuOpen` prop pass a `BeforeMenuOpenHandler` down to it. See [Widget component](../sdk-ui-widgets/widget-component.md).
- Menu combining: drilldown opens `MenuIds.WIDGET_POINTS_DRILLDOWN` (`domains/drilldown/hooks/use-drilldown.tsx#useDrilldown`) and cross-filtering opens `WIDGET_POINTS_CROSSFILTERING` (`domains/dashboarding/common-filters/common-filters-connector.tsx#prepareCommonFiltersConnectionProps`). The dashboard and jump-to-dashboard intercept the drilldown menu, feed it to `useCombinedMenu`, and merge the sections by section id (`domains/dashboarding/use-composed-dashboard.tsx#combineWidgetMenus`, `domains/dashboarding/hooks/use-jtd-widget.ts#useJtdWidget`). See [Cross-filtering](../sdk-ui-dashboarding/common-filters.md) and [Jump to dashboard](../sdk-ui-dashboarding/jump-to-dashboard.md).
- `useMenu` callers: widget header and filter-tile menu buttons (`widgets/shared/widget-header/widget-menu-button.tsx#WidgetMenuButton`, `domains/filters/shared/filter-tile-menu-button.tsx#FilterTileMenuButton`), the dashboard header menu item, chart and pivot drilldown, and the data browser. `useModal` callers: jump-to-dashboard only (`domains/dashboarding/hooks/use-jtd.ts#useJtdInternal`, `dashboarding/hooks/use-jtd-widget.ts#useJtdWidget`).

### Other folders under `infra/contexts`

- `custom-widgets-provider/`: the custom-widget registry, `useCustomWidgets` and `useExecuteCustomWidgetQuery`. See [Custom widget](../sdk-ui-widgets/custom-widget.md).
- `emotion-cache-provider/`: `EmotionCacheProvider` (not exported) gives Emotion a cache with the CSP nonce from `<meta property="csp-nonce">`, plus an optional CSS selector prefix that a `ThemeProvider` `config` sets. Caches are shared per prefix and nonce (`emotion-cache-provider/emotion-cache-provider.tsx#EmotionCacheProvider`). See [Theming](./theming.md).
- `narrative-readiness-context.ts`: `NarrativeReadinessContext` / `useNarrativeReadinessContext` (`infra/contexts/narrative-readiness-context.ts#NarrativeReadinessContext`). Nothing in the monorepo imports it.
- `sisense-context/`: see [Sisense context providers](./sisense-context.md). `theme-provider/`: see [Theming](./theming.md).

## Invariants and traps

1. `useMenu` and `useModal` throw outside their trees. A filter tile or widget menu rendered without `SisenseContextProvider` needs a root above it (`menu-provider/hooks/use-menu.ts#useMenu`).
2. Only a root renders anything. A node `MenuProvider` without `onBeforeMenuOpen` adds nothing, so an interceptor must pass a handler to take effect (`menu-provider/menu-provider.tsx#MenuProvider`).
3. `useCombinedMenu` replaces the combined options' `onClose` with its own buffer reset (`menu-provider/hooks/use-combined-menu.ts#useCombinedMenu`). An `onClose` from a captured menu, or the one `combineWidgetMenus` builds with `combineHandlers`, never runs.
4. Section merging depends on the ids. `combineWidgetMenus` keeps one points-selection section and drops the duplicate by `MenuSectionIds` (`domains/dashboarding/use-composed-dashboard.tsx#combineWidgetMenus`). A new menu that should merge needs an id here.
5. Do not await `openModal` to detect a close: the promise is already resolved, and `ModalInstance.resolve` calling it again on close has no effect. Poll `isModalOpen` / `getModalStack` instead. `getModalStack` reads a ref and is synchronous; `isModalOpen` reads state as of the last render (`modal-provider/modal-provider.tsx#ModalTreeRootProvider`).
6. The modal id counter and the anchor-cleanup set are module singletons (`#modalIdCounter`, `#anchorElementsToCleanup`). Ids are unique per page, not per root. Unmounting any modal root removes the anchors of every root, including roots that are still mounted.
7. Node providers build a new API object on every render, which re-renders their context consumers. Only the roots memoize (`#ModalTreeNodeProvider`, `menu-provider/menu-provider.tsx#MenuTreeNodeProvider`).

## Related

- [Component and hook decorators](./component-decorators.md) - `withMenu` / `withModal`, the own-root flags
- [Sisense context providers](./sisense-context.md) - mounts the root menu and modal providers
- [Theming](./theming.md) - the sibling theme context and `EmotionCacheProvider`
- [Translation](./translation.md) - `TranslatableError` behind `errors.missingMenuRoot` / `errors.missingModalRoot`
- [Widget component](../sdk-ui-widgets/widget-component.md) - `CommonWidget`'s interceptor `MenuProvider`
- [Filter tile container](../sdk-ui-filters/filter-tile-container.md) - `FilterTileMenuButton` and `errors.missingMenuRoot`
- [Jump to dashboard](../sdk-ui-dashboarding/jump-to-dashboard.md) - the only `useModal` caller
