---
type: Component
title: ChartWidget
description: The chart widget host that renders the body of its chart type's widget definition in widget chrome and adds drilldown, highlight selection, an optional narrative, and CSV and Excel download menu items.
resource: packages/sdk-ui/src/domains/widgets/components/chart-widget
tags: [sdk-ui, widgets, component, chart]
---

## Purpose

`ChartWidget` is the host for every chart type: it builds the header, resolves drilldown,
highlight selection and narrative, sizes the container, and renders as its body the body of the
widget definition the registry holds under the widget's chart type. Use it standalone for a chart
with a header, or reach it through `Widget` with `widgetType: 'chart'`.

## Entry point

Paths are relative to `packages/sdk-ui/src/domains/widgets/components/chart-widget/`; `hooks/`,
`helpers/` and `shared/` are under `packages/sdk-ui/src/domains/widgets/`. Only `ChartWidget`,
`ChartWidgetProps` and `ChartWidgetConfig` are exported from the package; the body-props helpers
and the hooks are not.

| What       | Where                                                                                                                                                                                                                                                                                                                     |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Component  | `ChartWidget` (@public, `public-api/public.ts:117`) — `chart-widget.tsx:80`                                                                                                                                                                                                                                               |
| Props      | `ChartWidgetProps` (@public) — `types.ts:26`; `topSlot` `:91`, `bottomSlot` `:99`, `onChange` `:144` are @internal members                                                                                                                                                                                                |
| Body props | `toChartBodyProps` `:59`, `ChartBodyHostState` `:17`, `ChartBodyProps` `:47`, `withoutChartContainerSize` `:38`, `neutralChartBodyHostState` `:87` (no-op host state for a body rendered outside a host; called only by `__demo__/pages/widgets/widget-metadata-inspector-demo/body-props.ts:81`) — `chart-body-props.ts` |
| Drilldown  | `useWithChartWidgetDrilldown` — `use-with-chart-widget-drilldown.tsx:33`                                                                                                                                                                                                                                                  |
| Narrative  | `useChartWidgetNarrative` — `use-chart-widget-narrative.tsx:37`                                                                                                                                                                                                                                                           |
| CSV        | `useChartWidgetCsvDownload` — `use-chart-widget-csv-download.ts:40`                                                                                                                                                                                                                                                       |
| Excel      | `useChartWidgetExcelDownload` — `use-chart-widget-excel-download.ts:44`                                                                                                                                                                                                                                                   |
| Config     | `ChartWidgetConfig` (@public) — `../widget/widget-config.ts:10`                                                                                                                                                                                                                                                           |

## Contract

### Render pipeline (`chart-widget.tsx`)

```text
ChartWidget (asSisenseComponent, componentName 'ChartWidget')            :80
│  useBuiltInWidgetDefinition(chartType) → ChartBody (widgetBodyAs)      :108-116
│  header config chain:
│    useWidgetHeaderTitle :171 → useChartWidgetCsvDownload :177
│    → useChartWidgetExcelDownload :188 → narrative toggle item :212
│    → useWidgetHeaderInfoButton :221 → useWidgetHeaderMenu :227
│  useWithChartWidgetDrilldown → propsWithDrilldown, breadcrumbs          :199
│  useChartWidgetNarrative({ propsWithDrilldown, styleOptions })          :210
│  useHighlightSelection                                                  :229
└─ DynamicSizeContainer                                                  :301
   └─ WidgetContainer (headerConfig, contentAreaRef, top/bottom slots)   :302
      ├─ topSlot: props.topSlot, narrative (above), breadcrumbs          :307
      ├─ body: narrative (alone) ?? <ChartBody {...chartProps} />        :321
      │        ?? <UnsupportedWidgetBox widgetType={chartType} />        :325
      └─ bottomSlot: narrative (below), props.bottomSlot                 :314
returns null when chartType or dataOptions is missing                    :286
```

### Body props (`chart-body-props.ts`)

`toChartBodyProps(widgetProps, hostState)` spreads every widget prop, then overrides from
`ChartBodyHostState` (`:62-72`):

| Body prop                | Source in `ChartWidget`                                                                                          |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| `dataSet`                | `props.dataSource ?? app.defaultDataSource` (`chart-widget.tsx:95`)                                              |
| `styleOptions`           | `withoutChartContainerSize(styleOptions)` — `width` / `height` size the container only                           |
| `refreshCounter`         | local counter the info button's refresh increments (`:220`)                                                      |
| `onHeightChange`         | set only when the chart type's abilities offer `layout.autoHeight` and `isAutoHeight` is on (`:133-135`, `:293`) |
| `onDataPointClick`       | highlight selection + `props.onDataPointClick` (`:254`)                                                          |
| `onDataPointsSelected`   | highlight selection + drilldown + caller (`:259`)                                                                |
| `onDataPointContextMenu` | drilldown + caller (`propsWithDrilldown`, `:295`)                                                                |
| `onBeforeRender`         | chained (`combineHandlers(…, true)`): accessibility description → highlight selection → caller (`:268`)          |

### Drilldown (`use-with-chart-widget-drilldown.tsx`)

- Applicable when the chart type's abilities declare `drilldown` and the data options hold at least
  one selectable attribute (`isDrilldownApplicableToChart`, `domains/drilldown/drilldown-utils.ts:63`).
  The first selectable attribute is the drilldown dimension.
- Enabled when applicable and `drilldownOptions.drilldownSelections` or the synced paths are
  non-empty (`:69-74`). `useSyncedDrilldownPaths` (`:56`) loads hierarchy ids and the instance's
  always-included hierarchies.
- Returns `propsWithDrilldown`: `dataOptions` with the drilled dimension (`:134`), `filters` merged
  with the drilldown filters (`:144`), and `onDataPointsSelected` / `onDataPointContextMenu` that
  open the drilldown menu before calling the caller's handler (`:150-158`).
- Menu id and emitted event:

```text
widget-points-drilldown          (MenuIds.WIDGET_POINTS_DRILLDOWN, infra/contexts/menu-provider/menu-ids.ts:5)
drilldownSelections/changed      (payload: DrilldownSelection[], chart-widget.tsx:166)
```

### Narrative (`use-chart-widget-narrative.tsx`)

Reads `config.narrative` through `getCompleteWidgetNarrativeConfig` (`:43-46`). Gates:

| Result             | Condition                                                                                                                            |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| Toggle header item | `app.settings.narrativeConfig.enabled && app.settings.narrative.canGenerateNarrativeViaAI && config.enabled && !autoShow` (`:53-57`) |
| Narrative shown    | same first three, and `autoShow \|\| narrativeVisible` (`:72-76`)                                                                    |
| Slot               | `displayLocation`: `'above'` → top slot, `'below'` → bottom slot, `'alone'` → replaces the chart (`:137-139`)                        |

The toggle item id is `'widget-header-narrative-toggle'`
(`shared/widget-header/widget-header-targets.ts:44`). `WidgetNarrative` receives `propsWithDrilldown`
(the drilled data) with fallback id `'__chartWidgetNarrative__'` when the widget has none (`:79-87`).

### Downloads

Both hooks take `baseHeaderConfig`, return `{ headerConfig }`, and add items under the shared
`Download` submenu only when `config.actions.download*.enabled` is true and the query has at least
one dimension or measure. Menu-item construction and captions: [Widget header](./widget-header.md).

| Aspect     | CSV (`use-chart-widget-csv-download.ts`)                                    | Excel (`use-chart-widget-excel-download.ts`)                                                              |
| ---------- | --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Menu ids   | `widget-header-menu-download-csv`                                           | `widget-header-menu-download-excel` with `…-repeat-rows` (`mergeRows: false`) and `…-merge-rows` (`true`) |
| Query      | `useCsvQueryFileLoader` (`hooks/use-csv-query-file-loader.ts:28`)           | `useExcelQueryFileLoader` (`hooks/use-excel-query-file-loader.ts:32`)                                     |
| Filename   | `${title}.csv`, fallback `data.csv`                                         | `${title}.xlsx`, fallback `data.xlsx`                                                                     |
| Attributes | level attributes reformatted to `'YYYY-MM-DD HH:mm:ss.S'` (`:18`, `:61-66`) | mapped by `mapAttributesForExcelExport`                                                                   |
| `ungroup`  | `true` for a table without advanced-analytics measures (`:74`)              | always `false`                                                                                            |
| Highlights | sent                                                                        | not sent (not in the hook's params, `:25-28`)                                                             |
| Extra      | —                                                                           | `widgetType: chartType`, `widgetId: id`, `widgetTitle` (`:95-97`)                                         |

## How it connects

- `WidgetContainer` (`shared/widget-container/widget-container.tsx:41`) renders the chrome; the
  body is the `visualization.Component` of the widget definition registered under the widget's
  chart type — see [Widget definitions](./widget-definitions.md). The host imports no body: a lint
  guard and `internal-definitions-import-guard.test.ts` keep its directory free of body,
  `definition.tsx` and package-entry imports.
- `CommonWidget` renders it for `widgetType: 'chart'` through `ChartFamilyHost`, the `chart` entry
  of `FAMILY_HOSTS` (`../common-widget/common-widget.tsx:25-27`, `:34`).
  Inside a dashboard, `config.actions.download*.enabled` comes from the dashboard flags and
  `onChange` is wrapped by change detection — see
  [Widget actions](../sdk-ui-dashboarding/widget-actions.md).
- Abilities (`drilldown`, `layout.autoHeight`) and the loading skeleton come from the chart type's
  widget metadata — see [Widget identity](./widget-identity.md).

## Invariants and traps

1. The drilldown hook calls `useMenu()`, which throws `errors.missingMenuRoot` without a menu root
   (`infra/contexts/menu-provider/hooks/use-menu.ts:13-15`); `SisenseContextProvider` supplies it.
2. Highlight selection runs only when `!highlightSelectionDisabled && !isDrilldownEnabled &&
!highlights?.length` (`chart-widget.tsx:232`), and only for a cartesian chart with exactly one
   category or a scatter chart (`hooks/use-highlight-selection.ts:28-36`). `Widget` always disables it.
3. When drilldown is not applicable the original `dataOptions` pass through
   (`use-with-chart-widget-drilldown.tsx:137-139`): the dimension falls back to a dummy attribute
   named `'dummy drilldown initial attribute'` (`:50`) that must never reach a query.
4. `drilldownOptions.drilldownSelections` is synced state (`useSyncedState`,
   `domains/drilldown/hooks/use-drilldown-core.ts:40`): a new prop value replaces the local
   selections. In a dashboard the round trip is event → delta → props.
5. `toChartBodyProps` passes every widget prop to the body, including widget-only ones (`title`,
   `config`, `drilldownOptions`); its TSDoc marks narrowing as a separate change (`:52-53`).
6. The lookup key is the widget's `chartType`, and only a built-in key of the `chart` family
   resolves — `isBuiltInChartKey` (`../../widget-identity/widget-key.ts:96`), used at
   `chart-widget.tsx:109`: a `pivot` chart type would otherwise render the pivot body with chart
   props. A chart type that names no chart, and a chart type the registry holds no definition for,
   both render `UnsupportedWidgetBox` (`shared/unsupported-widget-box.tsx:27`) inside the host's
   own chrome — neither reaches `Chart`'s `errors.chartInvalidProps`.
7. Everything the host runs before the body must survive a chart type that names no chart, or the
   error boundary replaces the whole widget and the box of invariant 6 is never seen. The download
   hooks translate the data options during render, and the translator throws
   `errors.unexpectedChartType` for such a type, so both skip the translation and export no columns
   (`chartExportColumns`, `use-chart-widget-csv-download.ts:42`,
   `use-chart-widget-excel-download.ts:46`). Their download menu item then switches itself off,
   which is intended: a widget with no body has nothing to export.
8. The body of a `table` chart type is `Table`, not `Chart`, so a table widget's errors reach
   `onError` and tracking under the component name `Table`
   (`domains/visualizations/components/table/table.tsx:60`).
9. The chart-table toggle changes the widget's chart type, so the host resolves a different body:
   the body and its decorators remount, the host does not.
10. Excel export needs the widget `id` (sent as `widgetId` without validation); a standalone
    `ChartWidget` without `id` fails the export (`../widget/widget-config.ts:63-64`).

## Related

- [Widget, CommonWidget and change events](./widget-component.md) - dispatch and the event union
- [PivotTableWidget](./pivot-table-widget.md) - the sibling host with the same header chain
- [Widget header](./widget-header.md) - title, info button, menu and download menu items
