---
type: Component
title: PivotTableWidget
description: The pivot table widget host that renders the body of the `pivot` widget definition in widget chrome and adds context-menu drilldown, auto height, an optional narrative, and CSV and Excel download menu items.
resource: packages/sdk-ui/src/domains/widgets/components/pivot-table-widget
tags: [sdk-ui, widgets, component, pivot]
---

## Purpose

`PivotTableWidget` is the host for pivot tables: it builds the header, resolves drilldown on a
single row or column dimension, sizes the container, and renders the body of the `pivot` widget
definition. It does not import `PivotTable`: it looks the definition up in the registry with
`useBuiltInWidgetDefinition('pivot')` and reads its body as a `PivotTableProps` component with
`widgetBodyAs`, and renders
`UnsupportedWidgetBox` inside its own chrome when the registry holds no definition under the key.
Use it standalone, or reach it through `Widget` with `widgetType: 'pivot'`.

## Entry point

Paths are relative to `packages/sdk-ui/src/domains/widgets/components/pivot-table-widget/`;
`hooks/`, `shared/` and `widget-definitions/` are under
`packages/sdk-ui/src/domains/widgets/`. Only `PivotTableWidget`,
`PivotTableWidgetProps` and `PivotTableWidgetConfig` are exported from the package; everything
else below is not.

| What       | Where                                                                                                                                                                                                                                                                                                                                                      |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Component  | `PivotTableWidget` (@public, `public-api/public.ts#PivotTableWidget`) — `pivot-table-widget.tsx#PivotTableWidget`                                                                                                                                                                                                                                          |
| Props      | `PivotTableWidgetProps` (@public) — `types.ts#PivotTableWidgetProps`; @internal members: `#topSlot`, `#bottomSlot`, `#onDataCellFormat`, `#onHeaderCellFormat`, `#onChange`, `#htmlSanitizer`; @sisenseInternal members: `#onReady`, `#pivotScripts`, `#onPivotCellClick`, `#onPivotCellEnter`, `#onPivotCellLeave`                                        |
| Body props | `toPivotBodyProps` `pivot-body-props.ts#toPivotBodyProps`, `#PivotBodyWidgetProps`, `#PivotBodyHostState`, `#withoutPivotContainerSize`, `#neutralPivotBodyHostState` (no-op host state for a body rendered outside a host; called only by `__demo__/pages/widgets/widget-metadata-inspector-demo/body-props.ts#toPivotBodyProps`) — `pivot-body-props.ts` |
| Drilldown  | `useWithPivotTableWidgetDrilldown` — `use-with-pivot-table-widget-drilldown.ts#useWithPivotTableWidgetDrilldown`                                                                                                                                                                                                                                           |
| Utils      | `utils.ts#getInitialDimensionLocation`, `#applyDrilldownDimensionToPivot` — `utils.ts`                                                                                                                                                                                                                                                                     |
| CSV        | `usePivotWidgetCsvDownload` — `use-pivot-widget-csv-download.ts#usePivotWidgetCsvDownload`                                                                                                                                                                                                                                                                 |
| Excel      | `usePivotWidgetExcelDownload` — `use-pivot-widget-excel-download.ts#usePivotWidgetExcelDownload`                                                                                                                                                                                                                                                           |
| Body       | `useBuiltInWidgetDefinition` — `widget-definitions/use-built-in-widget-definition.ts#useBuiltInWidgetDefinition`; `widgetBodyAs` — `widget-definitions/erase-widget-definition.ts#widgetBodyAs`; `UnsupportedWidgetBox` — `shared/unsupported-widget-box.tsx#UnsupportedWidgetBox`                                                                         |
| Height     | `calcPivotTableWidgetHeight` `pivot-table-widget.tsx#calcPivotTableWidgetHeight`, `MIN_PIVOT_HEIGHT = 100` `#MIN_PIVOT_HEIGHT` — `pivot-table-widget.tsx`                                                                                                                                                                                                  |
| Config     | `PivotTableWidgetConfig` (@public) — `../widget/widget-config.ts#PivotTableWidgetConfig`                                                                                                                                                                                                                                                                   |

## Contract

### Render pipeline (`pivot-table-widget.tsx`)

```text
PivotTableWidget (asSisenseComponent, componentName 'PivotTableWidget')   #PivotTableWidget
│  useBuiltInWidgetDefinition('pivot') → definition                       #definition, #PivotBody
│  header config chain:
│    useWidgetHeaderTitle #headerConfigWithTitle
│    → usePivotWidgetCsvDownload #headerConfigWithCsvDownload
│    → usePivotWidgetExcelDownload #headerConfigWithExcelDownload
│    → narrative toggle item #headerConfigWithNarrative
│    → useWidgetHeaderInfoButton #headerConfigWithInfoButton
│    → useWidgetHeaderMenu #fullHeaderConfig
│  useWithPivotTableWidgetDrilldown → propsWithDrilldown, breadcrumbs      #propsWithDrilldown
│  toPivotBodyProps(…)                                                     #pivotTableProps
└─ DynamicSizeContainer                                                   #PivotTableWidget (JSX)
   └─ WidgetContainer (headerConfig, top/bottom slots)                    #PivotTableWidget (JSX)
      ├─ topSlot: props.topSlot, narrative (above), breadcrumbs           #hasTopSlotContent
      ├─ body: narrative (alone), else the definition's body through       #narrativeShouldShow, #PivotBody
      │        <PivotBody {...pivotTableProps} />, else
      │        <UnsupportedWidgetBox widgetType="pivot" />
      └─ bottomSlot: narrative (below), props.bottomSlot                  #narrativeWidgetProps
returns null when dataOptions is missing                                  #PivotTableWidget
```

The lookup is a plain `useContext` read of the **root** registry on every render
(`widget-definitions/use-built-in-widget-definition.ts#registry`), not of the view: the internal tier
is fixed for a root, so no plugin or legacy registration re-renders this host. The props handed to
the body are the same `PivotTableProps` as before, and the host declares that type when it reads
the body (`widgetBodyAs<PivotTableProps>`, `pivot-table-widget.tsx#PivotBody`), so they are checked where they are passed.
The cast gives back the same component, so the body changes only when the definition does.

### Body props (`pivot-body-props.ts`)

Unlike the chart host, `toPivotBodyProps` builds `PivotTableProps` field by field (`pivot-body-props.ts#toPivotBodyProps`); a
widget prop reaches the body only if it is listed here.

| Body prop                                                  | Source                                                                                                |
| ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `dataOptions`, `filters`, `highlights`                     | `propsWithDrilldown` (`PivotBodyWidgetProps`)                                                         |
| `onDataCellFormat`, `onHeaderCellFormat`                   | widget props, passed through unchanged                                                                |
| `htmlSanitizer`                                            | widget prop, passed through unchanged; sanitizes HTML cells in place of DOMPurify                     |
| `pivotScripts`                                             | widget prop, passed through unchanged; cell transforms and global styles of the host's scripts        |
| `onPivotCellClick`, `onPivotCellEnter`, `onPivotCellLeave` | widget props, passed through unchanged; report any cell, without drilldown applied                    |
| `dataSet`                                                  | `props.dataSource ?? app.defaultDataSource` (`pivot-table-widget.tsx#PivotTableWidget`)               |
| `styleOptions`                                             | `withoutPivotContainerSize(styleOptions)` — `width` / `height` size the container                     |
| `refreshCounter`                                           | local counter the info button's refresh increments (`#refresh`)                                       |
| `onHeightChange`                                           | set only when `styleOptions.isAutoHeight` (`#isAutoHeight`, `#onHeightChange`)                        |
| `onDataPointClick`, `onDataPointContextMenu`               | `propsWithDrilldown`; the context-menu handler is drilldown + caller                                  |
| `onReady`                                                  | widget prop, passed through unchanged; `undefined` in `pivot-body-props.ts#neutralPivotBodyHostState` |

The body calls `onReady` once per query, when the result is on screen: after the first page is
drawn (the pivot builder's `firstPageRendered` event) or, for an empty result, when the no-results
overlay is shown (`packages/sdk-ui/src/domains/visualizations/components/pivot-table/hooks/use-pivot-on-ready.ts#usePivotOnReady`).
A new query (`queryStart`) starts a new cycle. A page change of a paginated table also emits
`queryStart`, but the builder draws the new page without a `firstPageRendered` event, so a page change
fires no `onReady`; the next load fires it again. A failed query, the initial load or a page request
(`packages/sdk-pivot-ui/src/builders/pivot-builder.ts#loadPageData`), emits `queryError`, which the body throws
(`packages/sdk-ui/src/domains/visualizations/components/pivot-table/pivot-table.tsx#queryError`) into the error boundary, so
no `onReady` follows it.

The header-filter props `widgetFilters`, `allowHeaderFilters`, `onFiltersChange` and `lockedFilters` (`@sisenseInternal`, on
`pivot-table-widget/types.ts#PivotTableWidgetProps` and on `PivotTableProps`) pass through unchanged
(`pivot-body-props.ts#toPivotBodyProps`); a host that sets none gets no header filter icons. Inside
a `Dashboard`, `widgetFilters` defaults to the widget's own `filters`
([common filters](../sdk-ui-dashboarding/common-filters.md)), and a host saves the list from
`onFiltersChange` with `persistence.updateWidget(oid, { filters })`
([persistence manager](../sdk-ui-dashboarding/persistence-manager.md)). Outside edit mode, the
`Dashboard` sets `lockedFilters` to its locked filters, so a field one of them filters, at any
date level of its date column, opens its header filter read-only
([common filters](../sdk-ui-dashboarding/common-filters.md)), and no apply is passed on that would
replace a locked filter (`header-filters-utils.ts#overridesLockedFilter`).
A field's filter is the widget's enabled filter on it, else one on another date level of its date
column, as the Fusion widget editor matches a filter to a field by column whatever its level
(`header-filters-utils.ts#isFilterOnFieldColumn`, `#findFieldFilter`): the header shows such a
field as filtered, its editor opens on that filter, and an apply or a clear replaces it.
A widget filter saved with a background filter loads as two filters with one id; its field opens
in the members tab only, listing the background filter's members, and an apply keeps the
background filter after the edited one (`header-filters-utils.ts#withFieldFilterOnBackground`),
so the save writes it nested, as the Fusion widget editor does
([dashboard model](../sdk-ui-dashboarding/dashboard-model.md)).
An apply replaces the field's filter in its place, keeping its id (a disabled filter on the field
when it has no enabled one, or one on another date level of the field's column), and drops every
other filter on the field; a datetime filter the editor moved to another date level drops the
filters on both levels, and the field's header shows the moved filter as its filter
(`packages/sdk-ui/src/domains/visualizations/components/pivot-table/header-filters/header-filters-utils.ts#withFieldFilter`).
The open editor follows its field by compare id when the fields are reordered, and closes for good
when the field leaves the pivot or header filtering is turned off
(`packages/sdk-ui/src/domains/visualizations/components/pivot-table/header-filters/use-pivot-header-filters.tsx#usePivotHeaderFilters`).

The pivot draws the filter icon of a Rows field on its title in the corner, and the
icon of a Columns field on each of that field's member headers, after the label; the corner keeps
the shape the data service built
(`packages/sdk-pivot-ui/src/components/Pivot/HeaderFilterButton.tsx#HeaderFilterButton`). The
header keeps the icon's room in its right padding in every copy of the cell, including the hidden
one the column widths are measured on, so the label is never under the icon and a column the user
made narrower ends the label with an ellipsis; on a sortable header the icons read label, sort
menu, funnel (`packages/sdk-pivot-ui/src/components/Pivot/PivotCell.tsx#getHeaderFilter`). Either
icon, a Rows title's as a member's, is hidden until it shows on hover of its header row, on
keyboard focus (`:focus-visible`) on one of the row's icons, and while the field is filtered or
its editor is open; its room stays reserved while hidden. Every member's icon of a level opens the same editor, below that
icon. Each member's icon is a Tab stop. With fixed headers, only the fixed table of a cell's
own section draws its icon (`packages/sdk-pivot-ui/src/components/PivotTable/PivotTable.tsx#isShownHeaderCopy`),
and the header cells of those tables clip their content (`overflow: clip`): a column's 50px resize
handle would otherwise make the header taller than its pane, and focusing an icon would scroll it.
The fixed tables take their size from the measured cells; until those are measured, as in a pivot
drawn inside a hidden container, the scrolling table's copy draws the icons instead. In a narrow
pivot, where the Rows columns take more than three quarters of the width, the corner and rows
fixed tables are hidden (`multi-grid--no-fixed-left`, `#isFixedLeftHidden`) and the columns fixed
table's copy of the corner draws the Rows title's icon. The pivot
measures its cells again when it is shown after being hidden
(`packages/sdk-pivot-ui/src/components/PivotTable/PivotTable.tsx#observeVisibility`).
The icon is a thin funnel outline in the theme's secondary text color, and filled with the brand
color when its field is filtered; each outline color falls back until it has a 3:1 contrast with
the header background
(`packages/sdk-ui/src/domains/visualizations/components/pivot-table/header-filters/header-filter-colors.ts#getHeaderFilterColors`).

### Host scripts

`pivotScripts` carries the cell transforms and global styles a host app collects from its widget
scripts (`packages/sdk-ui/src/domains/visualizations/components/pivot-table/pivot-scripts.ts#PivotScripts`).
The pivot data service runs them for every page it builds, after the cell formatters
(`packages/sdk-pivot-query-client/src/data-handling/utils/plugins/PluginService.ts#PluginService`). It reads
them when a load starts, so a change of the scripts loads the data again
(`packages/sdk-ui/src/domains/visualizations/components/pivot-table/pivot-table.tsx#haveScriptsChanged`).

A target field restricts nothing when it is empty (`''`, `0`, `null`) in the target or in the cell
(`packages/sdk-pivot-query-client/src/data-handling/utils/plugins/validator.ts#fieldsComparator`), so an `index`
target also matches the field with index 0. Existing scripts rely on this rule.

The border width of the global styles reaches the pivot as a number of pixels, which it measures its
cells with; a CSS length in pixels (`'2px'`) is read as a number, and anything else falls back to 1
(`packages/sdk-ui/src/domains/visualizations/components/pivot-table/helpers/to-pixel-border-width.ts#toPixelBorderWidth`).
A transform handler gets the cell's `value` as a number in a value cell, zero included, and as text
in a header cell (`packages/sdk-pivot-query-client/src/data-handling/utils/plugins/types.ts#CellItem`,
`packages/sdk-pivot-query-client/src/data-handling/utils/plugins/PluginService.ts#applyToValues`).

`onPivotCellClick` is called for a click and a right-click, before the data point handlers. Its
`domEvent`, as that of `onPivotCellEnter` and `onPivotCellLeave`, is React's mouse event, as
Pivot 2.0 gave its scripts; the DOM event is its `nativeEvent`
(`packages/sdk-ui/src/domains/visualizations/components/pivot-table/pivot-scripts.ts#PivotScriptCellEvent`). The
stories in `packages/sdk-ui/src/__stories__/pivot-table-scripts.stories.tsx` show all of it on in-memory data.

### Whole-widget style

`PivotTableStyleOptions` (@public, `packages/sdk-ui/src/types.ts#PivotTableStyleOptions`) carries the
whole-widget style: `fontFamily`, `fontSize`, `textColor`, `tableBackgroundColor`,
`alternatingRowsFillColor`, `alternatingColumnsFillColor`.

- `tableBackgroundColor` is the background of the table's cells. It is separate from the widget
  container's `backgroundColor` (`WidgetContainerStyleOptions`, which `PivotTableWidgetStyleOptions`
  also carries), so the table and the container can differ, and the container background never
  reaches the table.
- Resolution: a field set on the widget wins over the theme; unset, the theme value is used. An
  empty `tableBackgroundColor` counts as unset, so the theme background and its fills stay
  (`packages/sdk-ui/src/domains/visualizations/components/pivot-table/helpers/prepare-pivot-styling-props.ts#preparePivotStylingProps`).
  The derived fill colors come from the resolved background, so a widget background changes them too.
- An alternating fill is on when its switch (`alternatingRowsColor` / `alternatingColumnsColor`) is
  `true`, or when the switch is unset and its fill color is set (`#isAlternatingFillOn`); `false`
  keeps it off whatever the color.
- The renderer applies the font size to `.table-grid__content` with a line height of at least
  16px; rows do not grow to fit, `rowHeight` sizes them
  (`packages/sdk-pivot-ui/src/components/Pivot/PivotStylingWrapper.tsx#PivotStylingWrapper`).
  Its selector doubles the wrapper class so it wins over the pivot's own stylesheet
  (`body .sisense-pivot__multi-grid .table-grid__content`, 13px), which loads in every host.
- A resolved text color or table background doubles the wrapper class too, so it wins over a
  host theme that colors `.table-grid` and its cells with the same specificity and loads later.
  Resolved means the widget's own color, else the theme's `chart.textColor` or
  `chart.backgroundColor` (`packages/sdk-ui/src/domains/visualizations/components/pivot-table/helpers/prepare-pivot-styling-props.ts#preparePivotStylingProps`),
  so the default theme takes the doubled class as well. Only a color that resolves to nothing keeps
  the single class, and then a host theme still decides.
- The alternating fill colors are derived from the background unless set. A background the color
  parser cannot read, such as `var(--x)`, still reaches the CSS, and the fills then take the
  renderer's defaults (`packages/sdk-ui/src/domains/visualizations/components/pivot-table/helpers/prepare-pivot-styling-props.ts#preparePivotStylingProps`).
- Fusion DTO: `style.pivotStyle.widget` (`packages/sdk-ui/src/domains/widgets/components/widget-by-id/types.ts#PivotWidgetWholeStyle`),
  read by `translate-widget-style-options.ts#extractPivotTableStyleOptions` and written by
  `to-widget-dto-style.ts#toPivotTableWidgetStyle`. Both add only the fields that are set, so a
  widget without the style translates as before, and its container background (`widgetDesign`)
  is not saved into `pivotStyle`. `tableBackgroundColor` maps to `pivotStyle.widget.backgroundColor`.

### Drilldown (`use-with-pivot-table-widget-drilldown.ts`)

- Options are `PivotTableDrilldownOptions` (@public, `packages/sdk-ui/src/types.ts#PivotTableDrilldownOptions`):
  `drilldownSelections` and `drilldownTarget` are set together or both absent.
- The drilled dimension is addressed by a `DataOptionLocation`. `getInitialDimensionLocation`
  returns it from `drilldownTarget` — as is when it has `dataOptionName`, otherwise looked up from
  the `Attribute` — and returns `undefined` when there are no selections (`utils.ts#getInitialDimensionLocation`).
- Trigger is the context menu only (`use-with-pivot-table-widget-drilldown.ts#drilldownOnDataPointContextMenu`). The target is the last `rows` entry of the clicked
  point, else the last `columns` entry (`#targetEntry`). The handler ignores non-data cells, points
  with `values` entries, and entries without `dataOptionLocation` (`#isDataCell`).
- Hierarchies load on each right-click through `useHierarchiesLoader().getHierarchies` with the
  string ids from `drilldownPaths` (`#idsToLoad`, `#getHierarchies`); the chart host preloads them instead.
- `applyDrilldownDimensionToPivot` replaces the data option at the location with the drilled
  dimension, or returns the data options unchanged when it is already there (`utils.ts#applyDrilldownDimensionToPivot`).
- Menu id and emitted event:

```text
widget-points-drilldown          (MenuIds.WIDGET_POINTS_DRILLDOWN, infra/contexts/menu-provider/menu-ids.ts#WIDGET_POINTS_DRILLDOWN)
drilldownSelections/changed      (payload: { target, selections }, pivot-table-widget.tsx#onDrilldownSelectionsChange)
```

### Narrative

Inlined in the component (`pivot-table-widget.tsx#completeNarrativeConfig`), with the same gates as
[ChartWidget](./chart-widget.md): `isWidgetNarrativeAvailable(app.settings)` (`#isWidgetNarrativeAvailable`) `&&
config.enabled`, then the toggle item when `!autoShow` (`#showNarrativeTrigger`), narrative shown when
`autoShow || narrativeVisible` (`#narrativeShouldShow`). The auto-show top slot (`showNarrativeAbove`) uses the
same availability (`#isAutoShowNarrativeEnabled`). Fallback id is `'__pivotWidgetNarrative__'` (`#id`).

### Downloads

Same shape and menu ids as the chart hooks (see [ChartWidget](./chart-widget.md) and
[Widget header](./widget-header.md)); differences:

| Aspect     | CSV (`use-pivot-widget-csv-download.ts`)                                                | Excel (`use-pivot-widget-excel-download.ts`)                                                                                       |
| ---------- | --------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Dimensions | rows then columns (`use-pivot-widget-csv-download.ts#dimensions`); no date reformatting | rows then columns, each tagged `panel: 'rows' \| 'columns'` (`use-pivot-widget-excel-download.ts#dimensions`)                      |
| Measures   | `mapMeasuresForCsvExport` (`use-pivot-widget-csv-download.ts#mapMeasuresForCsvExport`)  | `mapMeasureColumnsForExcelExport(internal.values)` (`use-pivot-widget-excel-download.ts#mapMeasureColumnsForExcelExport`)          |
| `ungroup`  | not set                                                                                 | `false`                                                                                                                            |
| Highlights | sent                                                                                    | not sent                                                                                                                           |
| Extra      | —                                                                                       | `widgetType: 'pivot'` (`PIVOT_WIDGET_TYPE`, `use-pivot-widget-excel-download.ts#PIVOT_WIDGET_TYPE`), `widgetId: id`, `widgetTitle` |

## How it connects

- `CommonWidget` renders it for `widgetType: 'pivot'`, as the `pivot` family host
  (`../common-widget/common-widget.tsx#pivot`).
- `WidgetContainer` (`shared/widget-container/widget-container.tsx#WidgetContainer`) renders the chrome; the
  body comes from the `pivot` entry of the registry's internal tier
  (`built-in-widgets/pivot/definition.tsx#pivotDefinition`, registered in
  `widget-definitions/built-in-definitions.ts#VISUALIZATION_DEFINITIONS`), whose component is `PivotTable`
  (`domains/visualizations/components/pivot-table/pivot-table.tsx#PivotTable`). See
  [Widget definition registry](./widget-definitions.md).
- `widgetChangeEventToDelta` writes the event's `target` and `selections` back as
  `drilldownOptions.drilldownTarget` / `drilldownSelections` — see
  [Widget, CommonWidget and change events](./widget-component.md).

## Invariants and traps

1. One drilled dimension at a time: once a location is set, a right-click on any other dimension is
   ignored (`use-with-pivot-table-widget-drilldown.ts#drilldownOnDataPointContextMenu`). The location is set in the menu's `onSelect`, before the selection is
   applied (`#setInitialDimensionLocation`), so the emitted event always carries a target; without a location no event
   is emitted (`#onDrilldownSelectionsChange`).
2. The location lives in state, mirrored into a ref (`#initialDimensionLocationRef`) after each commit; the menu's
   `onSelect` also writes the ref before the selection is applied, so `onDrilldownSelectionsChange` gets the new
   location in the same event. Set the state and write the ref together there.
3. The location is re-read from props during render, when `dataOptions`, `drilldownTarget` or
   `drilldownSelections` change (`#locationSource`), and only when both `drilldownTarget` and
   `drilldownSelections` are present (`#getInitialDimensionLocation`); removing both from the props does not clear a
   location chosen in the UI.
4. Without a location, `initialDimension` is a dummy attribute (`#DUMMY_DRILLDOWN_INITIAL_ATTRIBUTE`, `#initialDimension`) and `dataOptions`
   pass through untouched (`#dataOptionsWithDrilldown`), which keeps the dummy out of the query.
5. Auto height reads `styleOptions.isAutoHeight` directly (`pivot-table-widget.tsx#isAutoHeight`), not the
   widget abilities the chart host checks. Container height is
   `max(100, pivotTableHeight + overheadHeight + topSlotHeight)` (`#calcPivotTableWidgetHeight`); the measured top slot is
   in the budget so pagination stays reachable (`#topSlotHeight`).
6. `showNarrativeAbove` (`#showNarrativeAbove`) only feeds `hasTopSlotContent`. A `'below'` narrative still
   renders in the bottom slot (`#bottomSlot`), although the comment at `#showNarrativeAbove` says it is forced
   above.
7. The host must not import a widget body, the built-in definitions table or any
   `built-in-widgets/*/definition`: an ESLint `no-restricted-imports` block over this folder
   (`eslint.config.mjs#WIDGET_HOST_PATTERNS`, `WIDGET_HOST_PATTERNS` at `#WIDGET_HOST_PATTERNS`) fails the build if it
   does. Tests are exempt. Add a body here only by registering it as a definition.
8. A missing definition is not an error: the host still renders its chrome, header and slots, and
   puts `UnsupportedWidgetBox` where the body would be (`pivot-table-widget.tsx#PivotTableWidget`), so the
   widget stays visible. In production the `pivot` key is always in the internal tier; the branch
   is reachable in tests and in a tree that mounts the registry provider without the built-in
   definitions.
9. Legacy deviation: the narrative logic duplicates `useChartWidgetNarrative` inline and omits its
   height constraints (`constrainedHeightPx`); do not copy, extract a shared hook instead.
10. Legacy deviation: the Excel hook tags attributes with `Object.assign(attribute, { panel })`
    (`use-pivot-widget-excel-download.ts#dimensions`, `#dimensions`), a mutation. unverified: the mutated object is
    the caller's own attribute instance. It also translates data options even when Excel download
    is off; the chart hook short-circuits
    (`../chart-widget/use-chart-widget-excel-download.ts#excelQueryParams`). Excel export needs the widget
    `id` (sent as `widgetId` without validation).

## Related

- [Widget, CommonWidget and change events](./widget-component.md) - dispatch and the event union
- [ChartWidget](./chart-widget.md) - the sibling host; narrative gates and download hook shape
- [Widget header](./widget-header.md) - title, info button, menu and download menu items
