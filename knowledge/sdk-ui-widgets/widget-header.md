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

| What                                                                                                                                                                                                                                                                                                                                      | Where                                                                                                                                    | API level                                |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| `WidgetContainer` (adds the errors provider), `RawWidgetContainer`                                                                                                                                                                                                                                                                        | `shared/widget-container/widget-container.tsx:41`, `:50`                                                                                 | not exported                             |
| `WidgetHeader`                                                                                                                                                                                                                                                                                                                            | `shared/widget-header/widget-header.tsx:39`                                                                                              | not exported                             |
| `WidgetHeaderTargets`, `WidgetHeaderTarget`                                                                                                                                                                                                                                                                                               | `shared/widget-header/widget-header-targets.ts:12`, `:54`                                                                                | public (`public-api/public.ts:159-162`)  |
| `WidgetHeaderMenuTargets`, `WidgetHeaderMenuTarget`                                                                                                                                                                                                                                                                                       | `shared/widget-header/widget-header-menu-targets.ts:10`, `:36`                                                                           | public (`public.ts:145-148`)             |
| `WidgetHeaderConfig :252`, `WidgetHeaderMenuConfig :71`, `WidgetHeaderMenuItem :63` (+ `ActionItem :26`, `SubmenuItem :42`), `WidgetHeaderItem :204`, `WidgetHeaderItemPosition :192`, `WidgetHeaderItemSize :133`, `WidgetHeaderItemComponent :179` (+ `Props :158`), `WidgetResolvedHeaderItem :234`, `WidgetHeaderItemsTransform :243` | `shared/widget-header/widget-header-config.ts`                                                                                           | public (`public.ts:138-144`, `:150-158`) |
| `WidgetHeaderTitleConfig`                                                                                                                                                                                                                                                                                                                 | `widget-header-config.ts:114`                                                                                                            | @alpha (`public-api/alpha.ts:12`)        |
| Slots: `buildWidgetHeaderSkeleton`, `WIDGET_HEADER_SLOTS`                                                                                                                                                                                                                                                                                 | `shared/widget-header/widget-header-slots.ts:75`, `:30`                                                                                  | not exported                             |
| Spacers: `createWidgetHeaderSpacerItems`                                                                                                                                                                                                                                                                                                  | `shared/widget-header/widget-header-spacers.ts:49`                                                                                       | not exported                             |
| Resolver: `useResolvedWidgetHeaderItems`                                                                                                                                                                                                                                                                                                  | `shared/widget-header/use-resolved-widget-header-items.tsx:44`                                                                           | not exported                             |
| Features: `useWidgetHeaderTitle`, `useWidgetHeaderInfoButton`, `useWidgetHeaderMenu`                                                                                                                                                                                                                                                      | `shared/widget-header/features/use-widget-header-title.tsx:113`, `use-widget-header-info-button.tsx:67`, `use-widget-header-menu.tsx:20` | not exported                             |
| Menu: `WidgetHeaderMenu`, `WidgetMenuButton`; info popover `WidgetHeaderInfoButton`                                                                                                                                                                                                                                                       | `shared/widget-header/widget-header-menu.tsx:20`, `widget-menu-button.tsx:19`, `widget-header-info-button.tsx:33`                        | not exported                             |
| Layout constants `WIDGET_HEADER_MIN_HEIGHT = 32`, `WIDGET_HEADER_ITEM_SIZE = 28`, `WIDGET_HEADER_ITEMS_GAP = 0`                                                                                                                                                                                                                           | `shared/widget-header/constants.ts:9`, `:15`, `:21`                                                                                      | not exported                             |
| `WidgetErrorsAndWarningsProvider`, `useWidgetErrorsAndWarnings`                                                                                                                                                                                                                                                                           | `shared/widget-errors-and-warnings-context.tsx:16`, `:34`                                                                                | not exported                             |
| Style utils `WidgetCornerRadius :6`, `WidgetSpaceAround :27`, `getShadowValue :34`, `getSpaceAroundPx :64`, `getWidgetOverheadHeight :84`                                                                                                                                                                                                 | `shared/widget-style-utils.ts`                                                                                                           | not exported                             |

### `helpers/`

| What                                                                                                                                                       | Where                                                                        | API level                                                |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- | -------------------------------------------------------- |
| `widgetHelpers` = `header-menu-utils` + `download-blob-as-file`                                                                                            | `helpers/index.ts:8`                                                         | @internal (`modules/internal/public-api/internal.ts:47`) |
| `withBuiltInMenuItem`, `withMenuItemInHeaderConfig`, `withHeaderMenuItem`                                                                                  | `helpers/header-menu-utils.ts:22`, `:36`, `:54`                              | @internal via `widgetHelpers`                            |
| `downloadBlobAsFile`, `normalizeFileName`                                                                                                                  | `helpers/download-blob-as-file.ts:9`, `:29`                                  | @internal via `widgetHelpers`                            |
| `withHeaderItemsInConfig`, `withHeaderItems`, `withHeaderItemsTransformInConfig`, `withHeaderItemsTransform`                                               | `helpers/header-items-utils.ts:16`, `:31`, `:54`, `:73`                      | not exported                                             |
| `mapAttributesForExcelExport`, `mapMeasuresForExcelExport`, `mapMeasuresForCsvExport`, `mapMeasureColumnForExcelExport`, `mapMeasureColumnsForExcelExport` | `helpers/export-map-dimensions-measures.ts:37`, `:57`, `:86`, `:101`, `:118` | not exported                                             |
| `numberFormatConfigToNumericMask` (Fusion numeric mask for XLSX export metadata)                                                                           | `helpers/number-format-config-to-numeric-mask.ts:10`                         | not exported                                             |

### `hooks/` (none exported from the package)

| What                                                                                                    | Where                                                                                                            |
| ------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `useCsvQueryFileLoader`, `useExcelQueryFileLoader` — `{ execute(params) }`, run the query then download | `hooks/use-csv-query-file-loader.ts:28`, `hooks/use-excel-query-file-loader.ts:32`                               |
| `useWithCsvDownloadMenuItem`, `useWithExcelDownloadMenuItem` — header config → header config            | `hooks/use-with-csv-download-menu-item.ts:29`, `hooks/use-with-excel-download-menu-item.ts:29`                   |
| `useTitleRenaming` — rename menu item + inline editor config, emits `title/changed`                     | `hooks/use-title-renaming.ts:33`                                                                                 |
| `useHighlightSelection` — local point selection for cartesian (one category) and scatter charts         | `hooks/use-highlight-selection.ts:38`                                                                            |
| `useWidgetContextGate` — `{ isContextReady }`, throws `errors.noSisenseContext`                         | `hooks/use-widget-context-gate.ts:10`                                                                            |
| `useFireOnReady(isReady, callback)` — fires on each rising edge                                         | `hooks/use-fire-on-ready.ts:14`                                                                                  |
| `useTrackWidgetInit` (action `'sdkWidgetInit'`), `getWidgetEntityId`, name adapters                     | `hooks/use-track-widget-init.ts:63` (`:10`), `hooks/widget-entity-id.ts:61`, `hooks/widget-tracking-adapters.ts` |

### `chart-table-toggle/`

| What                                                                          | Where                                                             | API level                                                                            |
| ----------------------------------------------------------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `useChartTableToggle(chartType, options)` (one chart)                         | `chart-table-toggle/use-chart-table-toggle.tsx:43`                | @sisenseInternal (`modules/sisense-internal/public-api/sisense-internal.ts:201-204`) |
| `useWidgetsChartTableToggle(widgets, options)` (a widget list)                | `chart-table-toggle/use-widgets-chart-table-toggle.tsx:139`       | @sisenseInternal (`sisense-internal.ts:205-209`)                                     |
| `ChartTableToggleLabels`, `ChartTableToggleButton`                            | `chart-table-toggle/chart-table-toggle-button.tsx:21`, `:41`      | type @sisenseInternal (`sisense-internal.ts:200`); button not exported               |
| `createChartTableToggleItem`, `CHART_TABLE_TOGGLE_ITEM_ID`                    | `chart-table-toggle/chart-table-toggle-header-item.tsx:27`, `:11` | not exported                                                                         |
| `shouldShowChartTableToggle`, `applyChartTableOverride`, `toTableDataOptions` | `chart-table-toggle/chart-to-table-toggle.ts:115`, `:131`, `:87`  | not exported                                                                         |

## Contract

Header targets, which are also the slot ids, in slot order (`widget-header-targets.ts:12-47`, `widget-header-slots.ts:30-41`):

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

Spacer fills per alignment (`widget-header-spacers.ts:25-29`), matched case-insensitively with `Left` as fallback: `Left` = content / grow, `Center` = grow / grow, `Right` = grow / content.

Menu ids (`widget-header-menu-targets.ts:10-29`) and the unmarked toggle item id (`chart-table-toggle-header-item.tsx:11`):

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

Item resolution order (`use-resolved-widget-header-items.tsx:44-80`):

1. `partitionBuiltInHeaderItems(config.items)` splits items marked with `asBuiltInHeaderItem` from the consumer's (`:50-53`; `packages/sdk-ui/src/domains/shared/header/built-in-header-item.ts:23`, `:42`).
2. Title alignment = `styleOptions.titleAlignment || theme.widget.header.titleAlignment` builds the two spacers (`:55-59`).
3. `buildWidgetHeaderSkeleton` fills each slot (the whole header is skipped when `styleOptions.header.hidden`, `shared/widget-container/widget-container.tsx:81`) with the header's own spacer, else the marked item claiming that id (given the slot's `fill`), else a hidden anchor (`widget-header-slots.ts:101-106`).
4. `useResolvedHeaderItems(skeleton, { ...config, items: userItems }, { autoAnchorId: Spacer })` positions consumer items, drops hidden anchors and runs `onBeforeRender` (`:77-79`) — the shared algorithm documented in [Dashboard header](../sdk-ui-dashboarding/dashboard-header.md).

Menu resolution: `resolveHeaderMenuItems` returns `[]` when `menu.enabled === false` and prunes empty submenus (`packages/sdk-ui/src/domains/shared/header/resolve-header-menu-items.ts:42`); `useWidgetHeaderMenu` contributes the menu button only when that list is non-empty (`use-widget-header-menu.tsx:24-34`).

## How it connects

- Feature chain per family, e.g. `ChartWidget`: title → CSV → Excel → narrative toggle → info button → menu (`components/chart-widget/chart-widget.tsx:171-227`), then `<WidgetContainer headerConfig={fullHeaderConfig}>` (`:302-305`). Text calls only `useWidgetHeaderMenu` (`components/text-widget/text-widget.tsx:124`); filter calls title + menu (`components/filter-widget/filter-widget.tsx:155-161`). See [ChartWidget](./chart-widget.md), [PivotTableWidget](./pivot-table-widget.md), [CustomWidget](./custom-widget.md).
- Slots filled from outside `W`: drag icon (`packages/sdk-ui/src/domains/dashboarding/components/editable-layout/components/drag-icon-header-item.tsx:30`), JTD icon (`dashboarding/hooks/jtd/jtd-header-item.tsx:30`), clear-selection button (`dashboarding/common-filters/clear-selection-button.tsx:74`), narrative toggle (`packages/sdk-ui/src/domains/narrative/components/narrative-toggle-header-item.tsx:23`). Dashboard menu entries (duplicate, delete, equal width) arrive through `withHeaderMenuItem` — see [Widget actions](../sdk-ui-dashboarding/widget-actions.md) and [Editable layout](../sdk-ui-dashboarding/editable-layout.md).
- Downloads: the per-family `use-*-widget-csv-download.ts` / `-excel-download.ts` hooks pair a file loader with a `useWith*DownloadMenuItem` hook; loaders call `useExecuteCsvQueryInternal` (`asDataStream: true`) and `useExecuteExcelQueryInternal`, then `downloadBlobAsFile`.
- Errors: `AdvancedChart` writes `setErrors` — the reset when the data could change, then each of its two boundaries' `onError` (`packages/sdk-ui/src/domains/visualizations/components/chart/components/advanced-chart/advanced-chart.tsx:118`, `:169`, `:251`); the info button reads them from context (`use-widget-header-info-button.tsx:41`). A failure the retry cannot fix is listed here before it is handed to the chart's own boundary: the inner fallback renders `UnretryableFailureReporter`, which commits and reports it. The fallback's other branch, the final `RegularChart` (`advanced-chart.tsx:206`), is caught by the inner boundary again only when it throws on a later render — a query that fails after the fallback mounted. A throw on the fallback's first render skips the boundary that has just captured: it goes to the enclosing boundary, and the inner `onError` records neither it nor the failure that led to the fallback. See [Widget keys, abilities and descriptors](./widget-identity.md).
- `shouldShowChartTableToggle` asks `abilitiesOfAnyKey(chartType).tableView` (`chart-to-table-toggle.ts:16`) — see [Widget keys, abilities and descriptors](./widget-identity.md).

## Invariants and traps

1. Call `useWidgetHeaderMenu` last: whether the button exists depends on the finished menu (`use-widget-header-menu.tsx:13-15`).
2. A marked item must claim an id in `WIDGET_HEADER_SLOTS`; an unregistered id, a spacer id or a duplicate throws (`widget-header-slots.ts:83-97`). A new built-in needs a `WidgetHeaderTargets` entry and a slot row.
3. Built-in menu entries are recognized by reserved id alone (`header-menu-utils.ts:7-9`); `withBuiltInMenuItem` inserts after them and before custom items. The CSV hook appends to an existing `Download` group and the Excel hook replaces a prior Excel entry in it (`use-with-csv-download-menu-item.ts:51-57`, `use-with-excel-download-menu-item.ts:66-76`), so CSV must run before Excel to keep that order.
4. `withHeaderItemsTransformInConfig` runs its transform after the consumer's `onBeforeRender` (`header-items-utils.ts:61`), so internal decorations survive it.
5. The info popover never shows warnings: `warningMessages` is declared but not read (`widget-header-info-button.tsx:29`, `:33-39`) and nothing calls `setWarnings`.
6. `useWidgetErrorsAndWarnings` outside a provider returns empty lists and setters that only `console.warn` (`widget-errors-and-warnings-context.tsx:36-53`); `RawWidgetContainer` has no provider of its own.
7. Two 32 px constants exist: `DEFAULT_WIDGET_HEADER_HEIGHT` (`constants.ts:1`), used by `getWidgetOverheadHeight` (`widget-style-utils.ts:93`), and `WIDGET_HEADER_MIN_HEIGHT`, the CSS minimum. The header grows with a taller item; the overhead calculation does not.
8. The chart-table toggle item is an ordinary consumer-style item (`position: { type: 'auto' }`, `chart-table-toggle-header-item.tsx:40-41`), so a consumer item with id `chart-table-toggle` collides with it. Table-view state is keyed by `id`, else `__title:<title>`, else `__query:<hash>` (`use-widgets-chart-table-toggle.tsx:59-67`) and dropped when the widget's chart type changes (`:69-83`).
9. `toTableDataOptions` caches by `dataOptions` identity in a `WeakMap` (`chart-to-table-toggle.ts:79-102`) so the table gets a stable reference; do not replace it with a fresh object per render.
10. File loaders hold one pending request and clear it silently on error (`use-csv-query-file-loader.ts:46-48`, `use-excel-query-file-loader.ts:66-68`). The Excel loader keeps `params` referentially stable and stamps an `exportRunId` so the same export can be re-run (`:43-51`, `:72-73`).
11. `normalizeFileName` strips every non `[a-zA-Z0-9]` character from the base name and falls back to `file` (`download-blob-as-file.ts:33-34`), so a title in a non-Latin script loses its name.
12. `numberFormatConfigToNumericMask` in `helpers/` is not the function of the same name in `components/widget-by-id/translate-widget-data-options.ts:120`; the helper serves XLSX export and narrative queries, the local one serves DTO panel items.
13. `useHighlightSelection` marks the points that are _not_ selected with `selected: true` (`use-highlight-selection.ts:75`, `:105`) and reads `enabled` through a ref so toggling it does not re-render the chart (`:49-56`).

## Related

- [Dashboard header](../sdk-ui-dashboarding/dashboard-header.md) - the shared resolver, positions and `onBeforeRender` rules
- [Widget actions](../sdk-ui-dashboarding/widget-actions.md) - dashboard hooks that add menu entries and enable renaming and downloads
- [Widget, CommonWidget and change events](./widget-component.md) - `title/changed` and the `WidgetConfig` that carries `header`
- [ChartWidget](./chart-widget.md), [PivotTableWidget](./pivot-table-widget.md), [CustomWidget](./custom-widget.md), [FilterWidget](./filter-widget.md) - the feature chains
