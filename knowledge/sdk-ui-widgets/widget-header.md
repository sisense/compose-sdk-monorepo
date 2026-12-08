---
type: Component
title: Widget header, menu and header features
description: The widget header row and its container, the slot-based item resolution, the header menu and its built-in entries, and the shared widget hooks and helpers for downloads, renaming, selection, tracking and the chart-table toggle.
resource: packages/sdk-ui/src/domains/widgets
tags: [sdk-ui, widgets, component, header, hooks]
---

## Purpose

The widget header is pure layout over one channel, `config.header`: every widget family composes its header config through a chain of feature hooks, dashboard features add to the same config by transforming widget props, and `WidgetContainer` renders the result. This doc maps the four directories that make up that machinery. Paths are relative to `packages/sdk-ui/src/domains/widgets` (`W`) unless they start with `packages/`. In the tables below only the symbols with an API level leave the package; everything else is not exported.

## Entry point

### `shared/`

| What                                                                                                                                                                                                                                                                                                                                                                          | Where                                                                                                                                                                                             | API level                                                                            |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `WidgetContainer` (adds the errors provider), `RawWidgetContainer`                                                                                                                                                                                                                                                                                                            | `shared/widget-container/widget-container.tsx#WidgetContainer`, `#RawWidgetContainer`                                                                                                             | not exported                                                                         |
| `WidgetHeader`                                                                                                                                                                                                                                                                                                                                                                | `shared/widget-header/widget-header.tsx#WidgetHeader`                                                                                                                                             | not exported                                                                         |
| `WidgetHeaderTargets`, `WidgetHeaderTarget`                                                                                                                                                                                                                                                                                                                                   | `shared/widget-header/widget-header-targets.ts#WidgetHeaderTargets`, `#WidgetHeaderTarget`                                                                                                        | public (`public-api/public.ts#WidgetHeaderTargets`)                                  |
| `WidgetHeaderMenuTargets`, `WidgetHeaderMenuTarget`                                                                                                                                                                                                                                                                                                                           | `shared/widget-header/widget-header-menu-targets.ts#WidgetHeaderMenuTargets`, `#WidgetHeaderMenuTarget`                                                                                           | public (`public.ts#WidgetHeaderMenuTargets`)                                         |
| `widget-header-config.ts#WidgetHeaderConfig`, `#WidgetHeaderMenuConfig`, `#WidgetHeaderMenuItem` (+ `#WidgetHeaderMenuActionItem`, `#WidgetHeaderMenuSubmenuItem`), `#WidgetHeaderItem`, `#WidgetHeaderItemPosition`, `#WidgetHeaderItemSize`, `#WidgetHeaderItemComponent` (+ `#WidgetHeaderItemComponentProps`), `#WidgetResolvedHeaderItem`, `#WidgetHeaderItemsTransform` | `shared/widget-header/widget-header-config.ts`                                                                                                                                                    | public (`public.ts#WidgetHeaderConfig`, `src/public-api/public.ts#WidgetHeaderItem`) |
| `WidgetHeaderTitleConfig`                                                                                                                                                                                                                                                                                                                                                     | `widget-header-config.ts#WidgetHeaderTitleConfig`                                                                                                                                                 | @alpha (`public-api/alpha.ts#WidgetHeaderTitleConfig`)                               |
| Slots: `buildWidgetHeaderSkeleton`, `WIDGET_HEADER_SLOTS`                                                                                                                                                                                                                                                                                                                     | `shared/widget-header/widget-header-slots.ts#buildWidgetHeaderSkeleton`, `#WIDGET_HEADER_SLOTS`                                                                                                   | not exported                                                                         |
| Spacers: `createWidgetHeaderSpacerItems`                                                                                                                                                                                                                                                                                                                                      | `shared/widget-header/widget-header-spacers.ts#createWidgetHeaderSpacerItems`                                                                                                                     | not exported                                                                         |
| Resolver: `useResolvedWidgetHeaderItems`                                                                                                                                                                                                                                                                                                                                      | `shared/widget-header/use-resolved-widget-header-items.tsx#useResolvedWidgetHeaderItems`                                                                                                          | not exported                                                                         |
| Features: `useWidgetHeaderTitle`, `useWidgetHeaderInfoButton`, `useWidgetHeaderMenu`                                                                                                                                                                                                                                                                                          | `shared/widget-header/features/use-widget-header-title.tsx#useWidgetHeaderTitle`, `use-widget-header-info-button.tsx#useWidgetHeaderInfoButton`, `use-widget-header-menu.tsx#useWidgetHeaderMenu` | not exported                                                                         |
| Menu: `WidgetHeaderMenu`, `WidgetMenuButton`; info popover `WidgetHeaderInfoButton`                                                                                                                                                                                                                                                                                           | `shared/widget-header/widget-header-menu.tsx#WidgetHeaderMenu`, `widget-menu-button.tsx#WidgetMenuButton`, `widget-header-info-button.tsx#WidgetHeaderInfoButton`                                 | not exported                                                                         |
| Layout constants `WIDGET_HEADER_MIN_HEIGHT = 32`, `WIDGET_HEADER_ITEM_SIZE = 28`, `WIDGET_HEADER_ITEMS_GAP = 0`                                                                                                                                                                                                                                                               | `shared/widget-header/constants.ts#WIDGET_HEADER_MIN_HEIGHT`, `#WIDGET_HEADER_ITEM_SIZE`, `#WIDGET_HEADER_ITEMS_GAP`                                                                              | not exported                                                                         |
| `WidgetErrorsAndWarningsProvider`, `useWidgetErrorsAndWarnings`                                                                                                                                                                                                                                                                                                               | `shared/widget-errors-and-warnings-context.tsx#WidgetErrorsAndWarningsProvider`, `#useWidgetErrorsAndWarnings`                                                                                    | not exported                                                                         |
| Style utils `widget-style-utils.ts#WidgetCornerRadius`, `#WidgetSpaceAround`, `#getShadowValue`, `#getSpaceAroundPx`, `#getWidgetOverheadHeight`                                                                                                                                                                                                                              | `shared/widget-style-utils.ts`                                                                                                                                                                    | not exported                                                                         |

### `helpers/`

| What                                                                                                                                                       | Where                                                                                                                                                                                                    | API level                                                           |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| `widgetHelpers` = `header-menu-utils` + `download-blob-as-file`                                                                                            | `helpers/index.ts#widgetHelpers`                                                                                                                                                                         | @internal (`modules/internal/public-api/internal.ts#widgetHelpers`) |
| `withBuiltInMenuItem`, `withMenuItemInHeaderConfig`, `withHeaderMenuItem`                                                                                  | `helpers/header-menu-utils.ts#withBuiltInMenuItem`, `#withMenuItemInHeaderConfig`, `#withHeaderMenuItem`                                                                                                 | @internal via `widgetHelpers`                                       |
| `downloadBlobAsFile`, `normalizeFileName`                                                                                                                  | `helpers/download-blob-as-file.ts#downloadBlobAsFile`, `#normalizeFileName`                                                                                                                              | @internal via `widgetHelpers`                                       |
| `withHeaderItemsInConfig`, `withHeaderItems`, `withHeaderItemsTransformInConfig`, `withHeaderItemsTransform`                                               | `helpers/header-items-utils.ts#withHeaderItemsInConfig`, `#withHeaderItems`, `#withHeaderItemsTransformInConfig`, `#withHeaderItemsTransform`                                                            | not exported                                                        |
| `mapAttributesForExcelExport`, `mapMeasuresForExcelExport`, `mapMeasuresForCsvExport`, `mapMeasureColumnForExcelExport`, `mapMeasureColumnsForExcelExport` | `helpers/export-map-dimensions-measures.ts#mapAttributesForExcelExport`, `#mapMeasuresForExcelExport`, `#mapMeasuresForCsvExport`, `#mapMeasureColumnForExcelExport`, `#mapMeasureColumnsForExcelExport` | not exported                                                        |
| `numberFormatConfigToNumericMask` (Fusion numeric mask for XLSX export metadata)                                                                           | `helpers/number-format-config-to-numeric-mask.ts#numberFormatConfigToNumericMask`                                                                                                                        | not exported                                                        |

### `hooks/` (none exported from the package)

| What                                                                                                    | Where                                                                                                                                               |
| ------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `useCsvQueryFileLoader`, `useExcelQueryFileLoader` — `{ execute(params) }`, run the query then download | `hooks/use-csv-query-file-loader.ts#useCsvQueryFileLoader`, `hooks/use-excel-query-file-loader.ts#useExcelQueryFileLoader`                          |
| `useWithCsvDownloadMenuItem`, `useWithExcelDownloadMenuItem` — header config → header config            | `hooks/use-with-csv-download-menu-item.ts#useWithCsvDownloadMenuItem`, `hooks/use-with-excel-download-menu-item.ts#useWithExcelDownloadMenuItem`    |
| `useTitleRenaming` — rename menu item + inline editor config, emits `title/changed`                     | `hooks/use-title-renaming.ts#useTitleRenaming`                                                                                                      |
| `useHighlightSelection` — local point selection for cartesian (one category) and scatter charts         | `hooks/use-highlight-selection.ts#useHighlightSelection`                                                                                            |
| `useWidgetContextGate` — `{ isContextReady }`, throws `errors.noSisenseContext`                         | `hooks/use-widget-context-gate.ts#useWidgetContextGate`                                                                                             |
| `useFireOnReady(isReady, callback)` — fires on each rising edge                                         | `hooks/use-fire-on-ready.ts#useFireOnReady`                                                                                                         |
| `useTrackWidgetInit` (action `'sdkWidgetInit'`), `getWidgetEntityId`, name adapters                     | `hooks/use-track-widget-init.ts#useTrackWidgetInit` (`#action`), `hooks/widget-entity-id.ts#getWidgetEntityId`, `hooks/widget-tracking-adapters.ts` |

### `chart-table-toggle/`

| What                                                                          | Where                                                                                                                       | API level                                                                                        |
| ----------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `useChartTableToggle(chartType, options)` (one chart)                         | `chart-table-toggle/use-chart-table-toggle.tsx#useChartTableToggle`                                                         | @sisenseInternal (`modules/sisense-internal/public-api/sisense-internal.ts#useChartTableToggle`) |
| `useWidgetsChartTableToggle(widgets, options)` (a widget list)                | `chart-table-toggle/use-widgets-chart-table-toggle.tsx#useWidgetsChartTableToggle`                                          | @sisenseInternal (`sisense-internal.ts#useWidgetsChartTableToggle`)                              |
| `ChartTableToggleLabels`, `ChartTableToggleButton`                            | `chart-table-toggle/chart-table-toggle-button.tsx#ChartTableToggleLabels`, `#ChartTableToggleButton`                        | type @sisenseInternal (`sisense-internal.ts#ChartTableToggleLabels`); button not exported        |
| `createChartTableToggleItem`, `CHART_TABLE_TOGGLE_ITEM_ID`                    | `chart-table-toggle/chart-table-toggle-header-item.tsx#createChartTableToggleItem`, `#CHART_TABLE_TOGGLE_ITEM_ID`           | not exported                                                                                     |
| `shouldShowChartTableToggle`, `applyChartTableOverride`, `toTableDataOptions` | `chart-table-toggle/chart-to-table-toggle.ts#shouldShowChartTableToggle`, `#applyChartTableOverride`, `#toTableDataOptions` | not exported                                                                                     |

## Contract

Header targets, which are also the slot ids, in slot order (`widget-header-targets.ts#WidgetHeaderTargets`, `widget-header-slots.ts#WIDGET_HEADER_SLOTS`):

```text
widget-header-drag-icon                 fill: content
widget-header-jtd-icon                  fill: content
widget-header-title-alignment-spacer    fill: from title alignment (header-owned)
widget-header-title                     fill: truncate
widget-header-spacer                    fill: from title alignment (header-owned)
widget-header-clear-selection-button    fill: content
widget-header-info-button               fill: content
widget-header-narrative-toggle          fill: content
widget-header-menu                      fill: content
```

Spacer fills per alignment (`widget-header-spacers.ts#Center`), matched case-insensitively with `Left` as fallback: `Left` = content / grow, `Center` = grow / grow, `Right` = grow / content.

Menu ids (`widget-header-menu-targets.ts#WidgetHeaderMenuTargets`) and the unmarked toggle item id (`chart-table-toggle-header-item.tsx#CHART_TABLE_TOGGLE_ITEM_ID`):

```text
widget-header-menu-rename-widget
widget-header-menu-duplicate-widget
widget-header-menu-delete-widget
widget-header-menu-layout-equal-width
widget-header-menu-download
widget-header-menu-download-csv
widget-header-menu-download-excel
widget-header-menu-download-excel-repeat-rows
widget-header-menu-download-excel-merge-rows
chart-table-toggle
```

i18n keys and DOM hooks:

```text
widgetHeader.addTitle  widgetHeader.info.tooltip  widgetHeader.info.details
widgetHeader.chartTableToggle.switchToTable  widgetHeader.chartTableToggle.switchToChart
widgetHeader.menu.renameWidget  widgetHeader.menu.download  widgetHeader.menu.csvFile
widgetHeader.menu.excelFile  widgetHeader.menu.repeatRowsRecommended  widgetHeader.menu.mergeRows
data-testid: widget-header-info-icon-button, widget-header-refresh-icon-button, chart-table-toggle
aria-label:  widget header menu
download defaults: data.csv, data.xlsx
```

Item resolution order (`use-resolved-widget-header-items.tsx#useResolvedWidgetHeaderItems`):

1. `partitionBuiltInHeaderItems(config.items)` splits items marked with `asBuiltInHeaderItem` from the consumer's (`#useResolvedWidgetHeaderItems`; `packages/sdk-ui/src/domains/shared/header/built-in-header-item.ts#asBuiltInHeaderItem`, `#partitionBuiltInHeaderItems`).
2. Title alignment = `styleOptions.titleAlignment || theme.widget.header.titleAlignment` builds the two spacers (`use-resolved-widget-header-items.tsx#spacerItems`).
3. `buildWidgetHeaderSkeleton` fills each slot (the whole header is skipped when `styleOptions.header.hidden`, `shared/widget-container/widget-container.tsx#RawWidgetContainer`) with the header's own spacer, else the marked item claiming that id (given the slot's `fill`), else a hidden anchor (`widget-header-slots.ts#buildWidgetHeaderSkeleton`).
4. `useResolvedHeaderItems(skeleton, { ...config, items: userItems }, { autoAnchorId: Spacer })` positions consumer items, drops hidden anchors and runs `onBeforeRender` (`packages/sdk-ui/src/domains/shared/header/resolve-header-items.ts#resolveHeaderItems`) — the shared algorithm documented in [Dashboard header](../sdk-ui-dashboarding/dashboard-header.md).

Menu resolution: `resolveHeaderMenuItems` returns `[]` when `menu.enabled === false` and prunes empty submenus (`packages/sdk-ui/src/domains/shared/header/resolve-header-menu-items.ts#resolveHeaderMenuItems`); `useWidgetHeaderMenu` contributes the menu button only when that list is non-empty (`use-widget-header-menu.tsx#hasItems`).

## How it connects

- Feature chain per family, e.g. `ChartWidget`: title → CSV → Excel → narrative toggle → info button → menu (`components/chart-widget/chart-widget.tsx#headerConfigWithTitle`), then `<WidgetContainer headerConfig={fullHeaderConfig}>` (`#ChartWidget`). Text calls only `useWidgetHeaderMenu` (`components/text-widget/text-widget.tsx#fullHeaderConfig`); filter calls title + menu (`components/filter-widget/filter-widget.tsx#headerConfigWithTitle`). See [ChartWidget](./chart-widget.md), [PivotTableWidget](./pivot-table-widget.md), [CustomWidget](./custom-widget.md).
- Slots filled from outside `W`: drag icon (`packages/sdk-ui/src/domains/dashboarding/components/editable-layout/components/drag-icon-header-item.tsx#createDragIconItem`), JTD icon (`dashboarding/hooks/jtd/jtd-header-item.tsx#createJtdIconItem`), clear-selection button (`dashboarding/common-filters/clear-selection-button.tsx#createClearSelectionButtonItem`), narrative toggle (`packages/sdk-ui/src/domains/narrative/components/narrative-toggle-header-item.tsx#createNarrativeToggleItem`). Dashboard menu entries (duplicate, delete, equal width) arrive through `withHeaderMenuItem` — see [Widget actions](../sdk-ui-dashboarding/widget-actions.md) and [Editable layout](../sdk-ui-dashboarding/editable-layout.md).
- Downloads: the per-family `use-*-widget-csv-download.ts` / `-excel-download.ts` hooks pair a file loader with a `useWith*DownloadMenuItem` hook; loaders call `useExecuteCsvQueryInternal` (`asDataStream: true`) and `useExecuteExcelQueryInternal`, then `downloadBlobAsFile`.
- Errors: `AdvancedChart` writes `setErrors` — the reset when the data could change, then each of its two boundaries' `onError` (`packages/sdk-ui/src/domains/visualizations/components/chart/components/advanced-chart/advanced-chart.tsx#AdvancedChart`, `#onError`); the info button reads them from context (`use-widget-header-info-button.tsx#InfoButtonContent`). A failure the retry cannot fix is listed here before it is handed to the chart's own boundary: the inner fallback renders `UnretryableFailureReporter`, which commits and reports it. The fallback's other branch, the final `RegularChart` (`advanced-chart.tsx#fallbackErrorHandler`), is caught by the inner boundary again only when it throws on a later render — a query that fails after the fallback mounted. A throw on the fallback's first render skips the boundary that has just captured: it goes to the enclosing boundary, and the inner `onError` records neither it nor the failure that led to the fallback. See [Widget keys, abilities and descriptors](./widget-identity.md).
- `shouldShowChartTableToggle` asks `abilitiesOfAnyKey(chartType).tableView` (`chart-to-table-toggle.ts#supportsChartToTableToggle`) — see [Widget keys, abilities and descriptors](./widget-identity.md).

## Invariants and traps

1. Call `useWidgetHeaderMenu` last: whether the button exists depends on the finished menu (`use-widget-header-menu.tsx#useWidgetHeaderMenu`).
2. A marked item must claim an id in `WIDGET_HEADER_SLOTS`; an unregistered id, a spacer id or a duplicate throws (`widget-header-slots.ts#buildWidgetHeaderSkeleton`). A new built-in needs a `WidgetHeaderTargets` entry and a slot row.
3. Built-in menu entries are recognized by reserved id alone (`header-menu-utils.ts#BUILT_IN_MENU_ITEM_IDS`); `withBuiltInMenuItem` inserts after them and before custom items. The CSV hook appends to an existing `Download` group and the Excel hook replaces a prior Excel entry in it (`use-with-csv-download-menu-item.ts#updatedItems`, `use-with-excel-download-menu-item.ts#updatedItems`), so CSV must run before Excel to keep that order.
4. `withHeaderItemsTransformInConfig` runs its transform after the consumer's `onBeforeRender` (`header-items-utils.ts#withHeaderItemsTransformInConfig`), so internal decorations survive it.
5. The info popover never shows warnings: `warningMessages` is declared but not read (`widget-header-info-button.tsx#warningMessages`, `#WidgetHeaderInfoButton`) and nothing calls `setWarnings`.
6. `useWidgetErrorsAndWarnings` outside a provider returns empty lists and setters that only `console.warn` (`widget-errors-and-warnings-context.tsx#useWidgetErrorsAndWarnings`); `RawWidgetContainer` has no provider of its own.
7. Two 32 px constants exist: `DEFAULT_WIDGET_HEADER_HEIGHT` (`constants.ts#DEFAULT_WIDGET_HEADER_HEIGHT`), used by `getWidgetOverheadHeight` (`widget-style-utils.ts#headerHeight`), and `WIDGET_HEADER_MIN_HEIGHT`, the CSS minimum. The header grows with a taller item; the overhead calculation does not.
8. The chart-table toggle item is an ordinary consumer-style item (`position: { type: 'auto' }`, `chart-table-toggle-header-item.tsx#id`), so a consumer item with id `chart-table-toggle` collides with it. Table-view state is keyed by `id`, else `__title:<title>`, else `__query:<hash>` (`use-widgets-chart-table-toggle.tsx#widgetToggleId`) and dropped when the widget's chart type changes (`#dropStaleTableViews`).
9. `toTableDataOptions` caches by `dataOptions` identity in a `WeakMap` (`chart-to-table-toggle.ts#tableDataOptionsCache`) so the table gets a stable reference; do not replace it with a fresh object per render.
10. File loaders hold one pending request and clear it silently on error (`use-csv-query-file-loader.ts#useCsvQueryFileLoader`, `use-excel-query-file-loader.ts#useExcelQueryFileLoader`). The Excel loader keeps `params` referentially stable and stamps an `exportRunId` so the same export can be re-run (`#excelQueryParams`, `#execute`).
11. `normalizeFileName` strips every non `[a-zA-Z0-9]` character from the base name and falls back to `file` (`download-blob-as-file.ts#normalizedName`), so a title in a non-Latin script loses its name.
12. `numberFormatConfigToNumericMask` in `helpers/` is not the function of the same name in `components/widget-by-id/translate-widget-data-options.ts#numberFormatConfigToNumericMask`; the helper serves XLSX export and narrative queries, the local one serves DTO panel items.
13. `useHighlightSelection` marks the points that are _not_ selected with `selected: true` (`use-highlight-selection.ts#data`, `#data`) and reads `enabled` through a ref so toggling it does not re-render the chart (`#isSelectionAllowedRef`).

## Related

- [Dashboard header](../sdk-ui-dashboarding/dashboard-header.md) - the shared resolver, positions and `onBeforeRender` rules
- [Widget actions](../sdk-ui-dashboarding/widget-actions.md) - dashboard hooks that add menu entries and enable renaming and downloads
- [Widget, CommonWidget and change events](./widget-component.md) - `title/changed` and the `WidgetConfig` that carries `header`
- [ChartWidget](./chart-widget.md), [PivotTableWidget](./pivot-table-widget.md), [CustomWidget](./custom-widget.md), [FilterWidget](./filter-widget.md) - the feature chains
