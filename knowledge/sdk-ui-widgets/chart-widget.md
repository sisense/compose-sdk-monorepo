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

| What       | Where                                                                                                                                                                                                                                                                                                                                           |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Component  | `ChartWidget` (@public, `public-api/public.ts#ChartWidget`) — `chart-widget.tsx#ChartWidget`                                                                                                                                                                                                                                                    |
| Props      | `ChartWidgetProps` (@public) — `types.ts#ChartWidgetProps`; `#topSlot`, `#bottomSlot`, `#onChange` are @internal members                                                                                                                                                                                                                        |
| Body props | `toChartBodyProps` `chart-body-props.ts#toChartBodyProps`, `#ChartBodyHostState`, `#ChartBodyProps`, `#withoutChartContainerSize`, `#neutralChartBodyHostState` (no-op host state for a body rendered outside a host; called only by `__demo__/pages/widgets/widget-metadata-inspector-demo/body-props.ts#bodyPropsOf`) — `chart-body-props.ts` |
| Drilldown  | `useWithChartWidgetDrilldown` — `use-with-chart-widget-drilldown.tsx#useWithChartWidgetDrilldown`                                                                                                                                                                                                                                               |
| Narrative  | `useChartWidgetNarrative` — `use-chart-widget-narrative.tsx#useChartWidgetNarrative`                                                                                                                                                                                                                                                            |
| CSV        | `useChartWidgetCsvDownload` — `use-chart-widget-csv-download.ts#useChartWidgetCsvDownload`                                                                                                                                                                                                                                                      |
| Excel      | `useChartWidgetExcelDownload` — `use-chart-widget-excel-download.ts#useChartWidgetExcelDownload`                                                                                                                                                                                                                                                |
| Config     | `ChartWidgetConfig` (@public) — `../widget/widget-config.ts#ChartWidgetConfig`                                                                                                                                                                                                                                                                  |

## Contract

### Render pipeline (`chart-widget.tsx`)

```text
ChartWidget (asSisenseComponent, componentName 'ChartWidget')            #ChartWidget
│  useBuiltInWidgetDefinition(chartType) → ChartBody (widgetBodyAs)      #ChartBody
│  header config chain:
│    useWidgetHeaderTitle #headerConfigWithTitle
│    → useChartWidgetCsvDownload #headerConfigWithCsvDownload
│    → useChartWidgetExcelDownload #headerConfigWithExcelDownload
│    → narrative toggle item #headerConfigWithNarrative
│    → useWidgetHeaderInfoButton #headerConfigWithInfoButton
│    → useWidgetHeaderMenu #fullHeaderConfig
│  useWithChartWidgetDrilldown → propsWithDrilldown, breadcrumbs          #propsWithDrilldown
│  useChartWidgetNarrative({ propsWithDrilldown, styleOptions })          #narrativeToggleItem
│  useHighlightSelection                                                  #highlightSelection
└─ DynamicSizeContainer                                                  #ChartWidget (JSX)
   └─ WidgetContainer (headerConfig, contentAreaRef, top/bottom slots)   #ChartWidget (JSX)
      ├─ topSlot: props.topSlot, narrative (above), breadcrumbs          #narrativeTopSlot
      ├─ body: narrative (alone) ?? <ChartBody {...chartProps} />        #narrativeAloneContent, #chartProps
      │        ?? <UnsupportedWidgetBox widgetType={chartType} />        #UnsupportedWidgetBox
      └─ bottomSlot: narrative (below), props.bottomSlot                 #narrativeBottomSlot
returns null when chartType or dataOptions is missing                    #ChartWidget
```

### Body props (`chart-body-props.ts`)

`toChartBodyProps(widgetProps, hostState)` spreads every widget prop, then overrides from
`ChartBodyHostState` (`#ChartBodyHostState`):

| Body prop                | Source in `ChartWidget`                                                                                                          |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| `dataSet`                | `props.dataSource ?? app.defaultDataSource` (`chart-widget.tsx#ChartWidget`)                                                     |
| `styleOptions`           | `withoutChartContainerSize(styleOptions)` — `width` / `height` size the container only                                           |
| `refreshCounter`         | local counter the info button's refresh increments (`#refresh`)                                                                  |
| `onHeightChange`         | set only when the chart type's abilities offer `layout.autoHeight` and `isAutoHeight` is on (`#isAutoHeight`, `#refreshCounter`) |
| `onDataPointClick`       | highlight selection + `props.onDataPointClick` (`#onDataPointClick`)                                                             |
| `onDataPointsSelected`   | highlight selection + drilldown + caller (`#onDataPointsSelected`)                                                               |
| `onDataPointContextMenu` | drilldown + caller (`propsWithDrilldown`, `#propsWithDrilldown`)                                                                 |
| `onBeforeRender`         | chained (`combineHandlers(…, true)`): accessibility description → highlight selection → caller (`#onBeforeRender`)               |

### Drilldown (`use-with-chart-widget-drilldown.tsx`)

- Applicable when the chart type's abilities declare `drilldown` and the data options hold at least
  one selectable attribute (`isDrilldownApplicableToChart`, `domains/drilldown/drilldown-utils.ts#isDrilldownApplicableToChart`).
  The first selectable attribute is the drilldown dimension.
- Enabled when applicable and `drilldownOptions.drilldownSelections` or the synced paths are
  non-empty (`use-with-chart-widget-drilldown.tsx#isDrilldownEnabled`). `useSyncedDrilldownPaths` (`#useSyncedDrilldownPaths`) loads hierarchy ids and the instance's
  always-included hierarchies.
- Returns `propsWithDrilldown`: `dataOptions` with the drilled dimension (`use-with-chart-widget-drilldown.tsx#dataOptionsWithDrilldown`), `filters` merged
  with the drilldown filters (`#filtersWithDrilldown`), and `onDataPointsSelected` / `onDataPointContextMenu` that
  open the drilldown menu before calling the caller's handler (`#onDataPointsSelectedWithDrilldown`).
- Menu id and emitted event:

```text
widget-points-drilldown          (MenuIds.WIDGET_POINTS_DRILLDOWN, infra/contexts/menu-provider/menu-ids.ts#WIDGET_POINTS_DRILLDOWN)
drilldownSelections/changed      (payload: DrilldownSelection[], chart-widget.tsx#onDrilldownSelectionsChange)
```

### Narrative (`use-chart-widget-narrative.tsx`)

Reads `config.narrative` through `getCompleteWidgetNarrativeConfig` (`#getCompleteWidgetNarrativeConfig`). Gates:

| Result             | Condition                                                                                                              |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------- |
| Available          | `isWidgetNarrativeAvailable(app.settings)` (`#isWidgetNarrativeAvailable`), see below                                  |
| Toggle header item | available `&& config.enabled && !autoShow` (`#showNarrativeTrigger`)                                                   |
| Narrative shown    | available `&& config.enabled && (autoShow \|\| narrativeVisible)` (`#narrativeShouldShow`)                             |
| Slot               | `displayLocation`: `'above'` → top slot, `'below'` → bottom slot, `'alone'` → replaces the chart (`#narrativeTopSlot`) |

`isWidgetNarrativeAvailable` (`packages/sdk-ui/src/domains/narrative/core/is-widget-narrative-available.ts#isWidgetNarrativeAvailable`)
holds when all four are true: the host's `narrativeConfig.enabled`; `narrative.isEnabled` (server AI
settings `narration.enabled`, which the server answers per user from feature access);
`narrative.hasUserAccess !== false` (`api/globals` `props.aiNarrativeAccess`; absent counts as
allowed, older servers do not send it); `narrative.canGenerateNarrativeViaAI`. The pivot host uses
the same function. With it false the widget sends no narrative request.

The toggle item id is `'widget-header-narrative-toggle'`
(`shared/widget-header/widget-header-targets.ts#NarrativeToggle`). `WidgetNarrative` receives `propsWithDrilldown`
(the drilled data) with fallback id `'__chartWidgetNarrative__'` when the widget has none (`use-chart-widget-narrative.tsx#narrativeWidgetProps`).

### Downloads

Both hooks take `baseHeaderConfig`, return `{ headerConfig }`, and add items under the shared
`Download` submenu only when `config.actions.download*.enabled` is true and the query has at least
one dimension or measure. Menu-item construction and captions: [Widget header](./widget-header.md).

| Aspect     | CSV (`use-chart-widget-csv-download.ts`)                                                                                                              | Excel (`use-chart-widget-excel-download.ts`)                                                                   |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Menu ids   | `widget-header-menu-download-csv`                                                                                                                     | `widget-header-menu-download-excel` with `…-repeat-rows` (`mergeRows: false`) and `…-merge-rows` (`true`)      |
| Query      | `useCsvQueryFileLoader` (`hooks/use-csv-query-file-loader.ts#useCsvQueryFileLoader`)                                                                  | `useExcelQueryFileLoader` (`hooks/use-excel-query-file-loader.ts#useExcelQueryFileLoader`)                     |
| Filename   | `${title}.csv`, fallback `data.csv`                                                                                                                   | `${title}.xlsx`, fallback `data.xlsx`                                                                          |
| Attributes | level attributes reformatted to `'YYYY-MM-DD HH:mm:ss.S'` (`use-chart-widget-csv-download.ts#DEFAULT_DATE_FORMAT`, `#attributesWithUnformattedDates`) | mapped by `mapAttributesForExcelExport`                                                                        |
| `ungroup`  | `true` for a table without advanced-analytics measures (`use-chart-widget-csv-download.ts#hasAdvancedAnalyticsMeasure`)                               | always `false`                                                                                                 |
| Highlights | sent                                                                                                                                                  | not sent (not in the hook's params, `use-chart-widget-excel-download.ts#UseChartWidgetExcelDownloadParams`)    |
| Extra      | —                                                                                                                                                     | `widgetType: chartType`, `widgetId: id`, `widgetTitle` (`use-chart-widget-excel-download.ts#excelQueryParams`) |

## How it connects

- `WidgetContainer` (`shared/widget-container/widget-container.tsx#WidgetContainer`) renders the chrome; the
  body is the `visualization.Component` of the widget definition registered under the widget's
  chart type — see [Widget definitions](./widget-definitions.md). The host imports no body: a lint
  guard and `internal-definitions-import-guard.test.ts` keep its directory free of body,
  `definition.tsx` and package-entry imports.
- `CommonWidget` renders it for `widgetType: 'chart'` through `ChartFamilyHost`, the `chart` entry
  of `FAMILY_HOSTS` (`../common-widget/common-widget.tsx#ChartFamilyHost`, `#FAMILY_HOSTS`).
  Inside a dashboard, `config.actions.download*.enabled` comes from the dashboard flags and
  `onChange` is wrapped by change detection — see
  [Widget actions](../sdk-ui-dashboarding/widget-actions.md).
- Abilities (`drilldown`, `layout.autoHeight`) and the loading skeleton come from the chart type's
  widget metadata — see [Widget identity](./widget-identity.md).

## Invariants and traps

1. The drilldown hook calls `useMenu()`, which throws `errors.missingMenuRoot` without a menu root
   (`infra/contexts/menu-provider/hooks/use-menu.ts#useMenu`); `SisenseContextProvider` supplies it.
2. Highlight selection runs only when `!highlightSelectionDisabled && !isDrilldownEnabled &&
!highlights?.length` (`chart-widget.tsx#enabled`), and only for a cartesian chart with exactly one
   category or a scatter chart (`hooks/use-highlight-selection.ts#isSelectionAllowedForChart`). `Widget` always disables it.
3. When drilldown is not applicable the original `dataOptions` pass through
   (`use-with-chart-widget-drilldown.tsx#dataOptionsWithDrilldown`): the dimension falls back to a dummy attribute
   named `'dummy drilldown initial attribute'` (`#useWithChartWidgetDrilldown`) that must never reach a query.
4. `drilldownOptions.drilldownSelections` is synced state (`useSyncedState`,
   `domains/drilldown/hooks/use-drilldown-core.ts#useDrilldownCore`): a new prop value replaces the local
   selections. In a dashboard the round trip is event → delta → props.
5. `toChartBodyProps` passes every widget prop to the body, including widget-only ones (`title`,
   `config`, `drilldownOptions`); its TSDoc marks narrowing as a separate change (`chart-body-props.ts#toChartBodyProps`).
6. The lookup key is the widget's `chartType`, and only a built-in key of the `chart` family
   resolves — `isBuiltInChartKey` (`../../widget-identity/widget-key.ts#isBuiltInChartKey`), used at
   `chart-widget.tsx#isChartKey`: a `pivot` chart type would otherwise render the pivot body with chart
   props. A chart type that names no chart, and a chart type the registry holds no definition for,
   both render `UnsupportedWidgetBox` (`shared/unsupported-widget-box.tsx#UnsupportedWidgetBox`) inside the host's
   own chrome. The box is **rendered, not thrown**: no error boundary runs, so neither the host's
   `onError` nor the `sdkError` event fires for it. The public `Chart` resolves its body the same
   way but is the named exception to that rule: a widget host's contract is "render what you can",
   so it shows the box for a key it cannot resolve; a typed public component's contract is "a wrong
   `chartType` is a caller error", so `Chart` throws `errors.unexpectedChartType` for a chart type
   the registry holds no chart definition for, which reaches `onError` and `sdkError` under the
   name `Chart` with the same key and message as before it resolved its body in the registry
   (`domains/visualizations/components/chart/chart.tsx#ChartFromRegistry`). Nothing throws
   `errors.chartInvalidProps` any more, so it is gone from the package and from every locale.
7. Everything the host runs before the body must survive a chart type that names no chart, or the
   error boundary replaces the whole widget and the box of invariant 6 is never seen. The download
   hooks translate the data options during render, and the translator throws
   `errors.unexpectedChartType` for such a type, so both skip the translation and export no columns
   (`chartExportColumns`, `use-chart-widget-csv-download.ts#chartExportColumns`,
   `use-chart-widget-excel-download.ts#chartExportColumns`). They translate through `getTranslatedDataOptions`,
   which resolves the chart type's data-options translators only — never its builder, and so never
   its renderer. Their download menu item then switches itself off,
   which is intended: a widget with no body has nothing to export.
8. Every chart type's body is the shared chart body its definition builds from that type's
   manifest and builder with `asChartBody(manifest, builder)`
   (`domains/visualizations/components/chart/chart-body.tsx#asChartBody`), which carries
   `componentName: 'Chart'` — the same name the public `Chart` carries, so a chart failure reaches
   `onError` and the `sdkError` tracking event as `Chart` whichever path drew the chart. Init
   tracking is the host's, not the chart's: `withTracking` suppresses `sdkComponentInit` below a
   tracked component
   (`infra/decorators/component-decorators/with-tracking/with-tracking.tsx#skipNested`,
   `use-track-component-init.tsx#useTrackComponentInit`), so a widget-drawn chart fires none and a
   public `Chart` fires one named `Chart`. The body of a `table` chart type is `Table`, not a chart
   body, so a table widget's errors reach `onError` and tracking under the component name `Table`
   (`domains/visualizations/components/table/table.tsx#componentName`) — and so do a public
   `<Chart chartType="table">`'s, which draws that same body
   (`domains/visualizations/components/chart/chart.tsx#ChartFromRegistry`).
9. The chart-table toggle changes the widget's chart type, so the host resolves a different body:
   the body and its decorators remount, the host does not.
10. Excel export needs the widget `id` (sent as `widgetId` without validation); a standalone
    `ChartWidget` without `id` fails the export (`../widget/widget-config.ts#downloadExcel`).

## Related

- [Widget, CommonWidget and change events](./widget-component.md) - dispatch and the event union
- [PivotTableWidget](./pivot-table-widget.md) - the sibling host with the same header chain
- [Widget header](./widget-header.md) - title, info button, menu and download menu items
