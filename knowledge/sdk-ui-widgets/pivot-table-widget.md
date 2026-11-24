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

| What       | Where                                                                                                                                                                                                                                                                                                                           |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Component  | `PivotTableWidget` (@public, `public-api/public.ts:119`) — `pivot-table-widget.tsx:103`                                                                                                                                                                                                                                         |
| Props      | `PivotTableWidgetProps` (@public) — `types.ts:26`; @internal members: `topSlot` `:77`, `bottomSlot` `:85`, `onDataCellFormat` `:151`, `onHeaderCellFormat` `:173`, `onChange` `:183`                                                                                                                                            |
| Body props | `toPivotBodyProps` `:53`, `PivotBodyWidgetProps` `:12`, `PivotBodyHostState` `:22`, `withoutPivotContainerSize` `:41`, `neutralPivotBodyHostState` `:81` (no-op host state for a body rendered outside a host; called only by `__demo__/pages/widgets/widget-metadata-inspector-demo/body-props.ts:89`) — `pivot-body-props.ts` |
| Drilldown  | `useWithPivotTableWidgetDrilldown` — `use-with-pivot-table-widget-drilldown.ts:43`                                                                                                                                                                                                                                              |
| Utils      | `getInitialDimensionLocation` `:20`, `applyDrilldownDimensionToPivot` `:42` — `utils.ts`                                                                                                                                                                                                                                        |
| CSV        | `usePivotWidgetCsvDownload` — `use-pivot-widget-csv-download.ts:35`                                                                                                                                                                                                                                                             |
| Excel      | `usePivotWidgetExcelDownload` — `use-pivot-widget-excel-download.ts:36`                                                                                                                                                                                                                                                         |
| Body       | `useBuiltInWidgetDefinition` — `widget-definitions/use-built-in-widget-definition.ts:24`; `widgetBodyAs` — `widget-definitions/erase-widget-definition.ts:39`; `UnsupportedWidgetBox` — `shared/unsupported-widget-box.tsx:27`                                                                                                  |
| Height     | `calcPivotTableWidgetHeight` `:56`, `MIN_PIVOT_HEIGHT = 100` `:41` — `pivot-table-widget.tsx`                                                                                                                                                                                                                                   |
| Config     | `PivotTableWidgetConfig` (@public) — `../widget/widget-config.ts:82`                                                                                                                                                                                                                                                            |

## Contract

### Render pipeline (`pivot-table-widget.tsx`)

```text
PivotTableWidget (asSisenseComponent, componentName 'PivotTableWidget')   :103
│  useBuiltInWidgetDefinition('pivot') → definition                       :123
│  header config chain:
│    useWidgetHeaderTitle :133 → usePivotWidgetCsvDownload :139
│    → usePivotWidgetExcelDownload :149 → narrative toggle item :213
│    → useWidgetHeaderInfoButton :227 → useWidgetHeaderMenu :233
│  useWithPivotTableWidgetDrilldown → propsWithDrilldown, breadcrumbs      :178
│  toPivotBodyProps(…)                                                     :263
└─ DynamicSizeContainer                                                   :301
   └─ WidgetContainer (headerConfig, top/bottom slots)                    :310
      ├─ topSlot: props.topSlot, narrative (above), breadcrumbs           :314
      ├─ body: narrative (alone), else the definition's body through       :334
      │        <PivotBody {...pivotTableProps} />, else
      │        <UnsupportedWidgetBox widgetType="pivot" />
      └─ bottomSlot: narrative (below), props.bottomSlot                  :325
returns null when dataOptions is missing                                  :296
```

The lookup is a plain `useContext` read of the **root** registry on every render
(`widget-definitions/use-built-in-widget-definition.ts:27-31`), not of the view: the internal tier
is fixed for a root, so no plugin or legacy registration re-renders this host. The props handed to
the body are the same `PivotTableProps` as before, and the host declares that type when it reads
the body (`widgetBodyAs<PivotTableProps>`, `:127-129`), so they are checked where they are passed.
The cast gives back the same component, so the body changes only when the definition does.

### Body props (`pivot-body-props.ts`)

Unlike the chart host, `toPivotBodyProps` builds `PivotTableProps` field by field (`:56-68`); a
widget prop reaches the body only if it is listed here.

| Body prop                                    | Source                                                                            |
| -------------------------------------------- | --------------------------------------------------------------------------------- |
| `dataOptions`, `filters`, `highlights`       | `propsWithDrilldown` (`PivotBodyWidgetProps`)                                     |
| `onDataCellFormat`, `onHeaderCellFormat`     | widget props, passed through unchanged                                            |
| `dataSet`                                    | `props.dataSource ?? app.defaultDataSource` (`pivot-table-widget.tsx:131`)        |
| `styleOptions`                               | `withoutPivotContainerSize(styleOptions)` — `width` / `height` size the container |
| `refreshCounter`                             | local counter the info button's refresh increments (`:226`)                       |
| `onHeightChange`                             | set only when `styleOptions.isAutoHeight` (`:162`, `:275`)                        |
| `onDataPointClick`, `onDataPointContextMenu` | `propsWithDrilldown`; the context-menu handler is drilldown + caller              |

### Drilldown (`use-with-pivot-table-widget-drilldown.ts`)

- Options are `PivotTableDrilldownOptions` (@public, `packages/sdk-ui/src/types.ts:3707`):
  `drilldownSelections` and `drilldownTarget` are set together or both absent.
- The drilled dimension is addressed by a `DataOptionLocation`. `getInitialDimensionLocation`
  returns it from `drilldownTarget` — as is when it has `dataOptionName`, otherwise looked up from
  the `Attribute` — and returns `undefined` when there are no selections (`utils.ts:26-35`).
- Trigger is the context menu only (`:137`). The target is the last `rows` entry of the clicked
  point, else the last `columns` entry (`:139-141`). The handler ignores non-data cells, points
  with `values` entries, and entries without `dataOptionLocation` (`:144-151`).
- Hierarchies load on each right-click through `useHierarchiesLoader().getHierarchies` with the
  string ids from `drilldownPaths` (`:97-100`, `:169-173`); the chart host preloads them instead.
- `applyDrilldownDimensionToPivot` replaces the data option at the location with the drilled
  dimension, or returns the data options unchanged when it is already there (`utils.ts:52-56`).
- Menu id and emitted event:

```text
widget-points-drilldown          (MenuIds.WIDGET_POINTS_DRILLDOWN, infra/contexts/menu-provider/menu-ids.ts:5)
drilldownSelections/changed      (payload: { target, selections }, pivot-table-widget.tsx:171)
```

### Narrative

Inlined in the component (`:183-253`), with the same gates as
[ChartWidget](./chart-widget.md): toggle item when `narrativeConfig.enabled &&
canGenerateNarrativeViaAI && config.enabled && !autoShow` (`:205-209`), narrative shown when
`autoShow || narrativeVisible` (`:235-239`). Fallback id is `'__pivotWidgetNarrative__'` (`:246`).

### Downloads

Same shape and menu ids as the chart hooks (see [ChartWidget](./chart-widget.md) and
[Widget header](./widget-header.md)); differences:

| Aspect     | CSV (`use-pivot-widget-csv-download.ts`)           | Excel (`use-pivot-widget-excel-download.ts`)                                      |
| ---------- | -------------------------------------------------- | --------------------------------------------------------------------------------- |
| Dimensions | rows then columns (`:43-46`); no date reformatting | rows then columns, each tagged `panel: 'rows' \| 'columns'` (`:44-51`)            |
| Measures   | `mapMeasuresForCsvExport` (`:47`)                  | `mapMeasureColumnsForExcelExport(internal.values)` (`:52`)                        |
| `ungroup`  | not set                                            | `false`                                                                           |
| Highlights | sent                                               | not sent                                                                          |
| Extra      | —                                                  | `widgetType: 'pivot'` (`PIVOT_WIDGET_TYPE`, `:15`), `widgetId: id`, `widgetTitle` |

## How it connects

- `CommonWidget` renders it for `widgetType: 'pivot'`, as the `pivot` family host
  (`../common-widget/common-widget.tsx:35`).
- `WidgetContainer` (`shared/widget-container/widget-container.tsx:41`) renders the chrome; the
  body comes from the `pivot` entry of the registry's internal tier
  (`built-in-widgets/pivot/definition.tsx:14`, registered in
  `widget-definitions/built-in-definitions.ts:92`), whose component is `PivotTable`
  (`domains/visualizations/components/pivot-table/pivot-table.tsx:301`). See
  [Widget definition registry](./widget-definitions.md).
- `widgetChangeEventToDelta` writes the event's `target` and `selections` back as
  `drilldownOptions.drilldownTarget` / `drilldownSelections` — see
  [Widget, CommonWidget and change events](./widget-component.md).

## Invariants and traps

1. One drilled dimension at a time: once a location is set, a right-click on any other dimension is
   ignored (`:155-160`). The location is set in the menu's `onSelect`, before the selection is
   applied (`:201-204`), so the emitted event always carries a target; without a location no event
   is emitted (`:115-117`).
2. The location lives in both state and a ref (`:52-66`): the ref gives `onDrilldownSelectionsChange`
   the value in the same render cycle. Update both together.
3. The effect that re-reads the location from props runs only when both `drilldownTarget` and
   `drilldownSelections` are present (`:68-78`); removing both from the props does not clear a
   location chosen in the UI.
4. Without a location, `initialDimension` is a dummy attribute (`:38-40`, `:87`) and `dataOptions`
   pass through untouched (`:127-133`), which keeps the dummy out of the query.
5. Auto height reads `styleOptions.isAutoHeight` directly (`pivot-table-widget.tsx:162`), not the
   widget abilities the chart host checks. Container height is
   `max(100, pivotTableHeight + overheadHeight + topSlotHeight)` (`:306`); the measured top slot is
   in the budget so pagination stays reachable (`:116-119`).
6. `showNarrativeAbove` (`:196-199`) only feeds `hasTopSlotContent`. A `'below'` narrative still
   renders in the bottom slot (`:327-329`), although the comment at `:194-195` says it is forced
   above.
7. The host must not import a widget body, the built-in definitions table or any
   `built-in-widgets/*/definition`: an ESLint `no-restricted-imports` block over this folder
   (`eslint.config.mjs:760-773`, `WIDGET_HOST_PATTERNS` at `:469-479`) fails the build if it
   does. Tests are exempt. Add a body here only by registering it as a definition.
8. A missing definition is not an error: the host still renders its chrome, header and slots, and
   puts `UnsupportedWidgetBox` where the body would be (`pivot-table-widget.tsx:339`), so the
   widget stays visible. In production the `pivot` key is always in the internal tier; the branch
   is reachable in tests and in a tree that mounts the registry provider without the built-in
   definitions.
9. Legacy deviation: the narrative logic duplicates `useChartWidgetNarrative` inline and omits its
   height constraints (`constrainedHeightPx`); do not copy, extract a shared hook instead.
10. Legacy deviation: the Excel hook tags attributes with `Object.assign(attribute, { panel })`
    (`use-pivot-widget-excel-download.ts:47`, `:50`), a mutation. unverified: the mutated object is
    the caller's own attribute instance. It also translates data options even when Excel download
    is off; the chart hook short-circuits
    (`../chart-widget/use-chart-widget-excel-download.ts:53-64`). Excel export needs the widget
    `id` (sent as `widgetId` without validation).

## Related

- [Widget, CommonWidget and change events](./widget-component.md) - dispatch and the event union
- [ChartWidget](./chart-widget.md) - the sibling host; narrative gates and download hook shape
- [Widget header](./widget-header.md) - title, info button, menu and download menu items
