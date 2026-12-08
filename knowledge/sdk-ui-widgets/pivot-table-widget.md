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
| Props      | `PivotTableWidgetProps` (@public) — `types.ts#PivotTableWidgetProps`; @internal members: `#topSlot`, `#bottomSlot`, `#onDataCellFormat`, `#onHeaderCellFormat`, `#onChange`                                                                                                                                                                                |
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

| Body prop                                    | Source                                                                                  |
| -------------------------------------------- | --------------------------------------------------------------------------------------- |
| `dataOptions`, `filters`, `highlights`       | `propsWithDrilldown` (`PivotBodyWidgetProps`)                                           |
| `onDataCellFormat`, `onHeaderCellFormat`     | widget props, passed through unchanged                                                  |
| `dataSet`                                    | `props.dataSource ?? app.defaultDataSource` (`pivot-table-widget.tsx#PivotTableWidget`) |
| `styleOptions`                               | `withoutPivotContainerSize(styleOptions)` — `width` / `height` size the container       |
| `refreshCounter`                             | local counter the info button's refresh increments (`#refresh`)                         |
| `onHeightChange`                             | set only when `styleOptions.isAutoHeight` (`#isAutoHeight`, `#onHeightChange`)          |
| `onDataPointClick`, `onDataPointContextMenu` | `propsWithDrilldown`; the context-menu handler is drilldown + caller                    |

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
2. The location lives in both state and a ref (`#initialDimensionLocationRef`): the ref gives `onDrilldownSelectionsChange`
   the value in the same render cycle. Update both together.
3. The effect that re-reads the location from props runs only when both `drilldownTarget` and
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
