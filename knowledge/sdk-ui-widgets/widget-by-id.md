---
type: Component
title: WidgetById and Fusion widget translation
description: The component that renders one Fusion widget by OID, and the folder of pure translators, type mappings and type guards that turn a Fusion widget DTO into Compose SDK widget props and back.
resource: packages/sdk-ui/src/domains/widgets/components/widget-by-id
tags: [sdk-ui, widgets, component, fusion, translation]
---

## Purpose

`WidgetById` loads a Fusion dashboard, isolates one widget, and renders it through `Widget` with the caller's filters, highlights, drilldown and style merged on top. The rest of the folder is the DTO translation layer: `types.ts` declares the Fusion widget DTO, the `translate-*` modules map its parts to props, and `utils.ts` holds the Fusion type ↔ widget type mappings and the `WidgetProps` type guards used across the package.

## Entry point

Paths are relative to `packages/sdk-ui/src/domains/widgets/components/widget-by-id/`, unless they
start with `widget-by-id/` or name a file outside that folder (`widget-model-translator.ts`,
`dashboard-model/…`, `modules/…`): those are the tail of the file's repo path, kept just long enough
for the anchor check to resolve it to one file.

| What             | Where                                                                                                                                                                                                                                                                      |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Component        | `WidgetById` (`@public`, `public-api/public.ts#WidgetById`) — `widget-by-id.tsx#WidgetById`                                                                                                                                                                                |
| Props            | `WidgetByIdProps` (`@public`, `public-api/public.ts#WidgetByIdProps`) — `packages/sdk-ui/src/props.tsx#WidgetByIdProps`                                                                                                                                                    |
| DTO types        | `WidgetDto` `types.ts#WidgetDto`, `FusionWidgetType` `types.ts#FusionWidgetType`, `#FusionPluginWidgetType`, `#NarrativeWidgetType` (`@sisenseInternal`, `sisense-internal.ts#WidgetDto`) — `types.ts`                                                                     |
| Public DTO types | `types.ts#CartesianWidgetType`, `#CategoricalWidgetType`, `#TabularWidgetType`, `#TextWidgetType`, `#AutoZoomNavigatorScrollerLocation` (`@public`, `public-api/public.ts#CartesianWidgetType`, `src/public-api/public.ts#AutoZoomNavigatorScrollerLocation`) — `types.ts` |
| DTO fetch        | `fetchWidgetDtoModel` `use-fetch-widget-dto-model.ts#fetchWidgetDtoModel`, `#useFetchWidgetDtoModel` — `use-fetch-widget-dto-model.ts` (not exported)                                                                                                                      |
| Model fetch      | `useGetDashboardModelAndWidgetModel` — `use-get-dashboard-model-and-widget-model.ts#useGetDashboardModelAndWidgetModel` (not exported, no production caller; `WidgetById` loads through `useGetDashboardModelInternal`, `widget-by-id.tsx#WidgetById`)                     |
| Scroller save    | `useScrollerLocationSave` — `use-scroller-location-save.ts#useScrollerLocationSave` (not exported)                                                                                                                                                                         |
| KPI subtypes     | `kpiComparisonTypeOfSubtype` `kpi-subtypes.ts#kpiComparisonTypeOfSubtype`, `#kpiSubtypeOfComparisonType` — `kpi-subtypes.ts` (not exported)                                                                                                                                |
| Type mappings    | `getWidgetType` `utils.ts#getWidgetType`, `#getFusionWidgetType`, `#getChartType` (`@sisenseInternal`, `sisense-internal.ts#getChartType`), `getChartSubtype` `utils.ts#getChartSubtype` — `utils.ts`                                                                      |

## Contract

### Fetch and render path (`widget-by-id.tsx`)

```text
useGetDashboardModelInternal({ dashboardOid, includeWidgets: true,
                               includeFilters: includeDashboardFilters })          #dashboardModel
→ withOnlySingleWidget(widgetOid) → withDisabledCrossfiltering                    #customizedDashboardModel
→ dashboardModelTranslator.toDashboardProps                                        #fetchedDashboardProps
→ useComposedDashboardInternal  (connects dashboard filters to the widget)        #composedDashboardProps
→ widgets.find(id === widgetOid)                                                   #widgetProps
→ withFiltersFromProps → withHighlightsFromProps → withDrilldownOptionsFromProps
  → withStyleOptionsFromProps → withRestExternalProps → withNavigatorScrollSave   #customizedWidgetProps
→ <ThemeProvider theme={dashboard theme}>
    <Widget {...customizedWidgetProps} /></ThemeProvider>                         #WidgetById (JSX)
```

Errors thrown as `TranslatableError` (keys under `errors.` in `packages/sdk-ui/src/infra/translation/resources/en.ts`):

```text
errors.widgetLoadFailed              'Failed to load Widget. {{error}}'                     widget-by-id.tsx#WidgetById
errors.widgetByIdInvalidIdentifier   widget OID absent from the loaded dashboard             widget-by-id.tsx#WidgetById
errors.widgetByIdNoSisenseContext    no Sisense context (decorator option)                   widget-by-id.tsx#customContextErrorMessageKey
errors.widgetEmptyResponse           'Empty response for widget with oid {{widgetOid}}'     use-fetch-widget-dto-model.ts#fetchWidgetDtoModel
```

### Translators: widget DTO → props

| Function                                                                                              | Where                                                                                                                                                                                                                                                          | Maps                                                                                                                                                                                                                                                        | Called from                                                                                            |
| ----------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `extractDataOptions`                                                                                  | `widget-by-id/translate-widget-data-options.ts#extractDataOptions`                                                                                                                                                                                             | Fusion type, panels, style and subtype → data options for the widget's type                                                                                                                                                                                 | `widget-model-translator.ts#processStandardWidget`                                                     |
| `createDataOptionsFromPanels` (`@sisenseInternal`, `sisense-internal.ts#createDataOptionsFromPanels`) | `widget-by-id/translate-widget-data-options.ts#createDataOptionsFromPanels`                                                                                                                                                                                    | panels → generic `{ [panelName]: columns }`                                                                                                                                                                                                                 | `widget-model-translator.ts#processUnsupportedCustomWidget`, `process-tabber-widget.ts#dataOptions`    |
| `createPanelColorFormat`                                                                              | `translate-panel-color-format.ts#createPanelColorFormat`                                                                                                                                                                                                       | reverse direction: column colour options → panel item colour format                                                                                                                                                                                         | `widget-by-id/translate-widget-data-options.ts#colorFormat`, `#dataBarsColorFormat`                    |
| `createValueColorOptions`                                                                             | `translate-panel-color-format.ts#createValueColorOptions`                                                                                                                                                                                                      | DTO value colour format → `DataColorOptions`                                                                                                                                                                                                                | data options; also `areamap-chart/data/areamap-data.ts#defaultAreamapColorOptions`                     |
| `applyStatisticalModels` / `createStatisticalModels`                                                  | `translate-statistical-models.ts#applyStatisticalModels` / `#createStatisticalModels`                                                                                                                                                                          | trend and forecast on a measure ↔ panel item statistical models                                                                                                                                                                                             | `widget-by-id/translate-widget-data-options.ts#createDataColumn`, `#statisticalModels`                 |
| `extractStyleOptions`                                                                                 | `translate-widget-style-options/translate-widget-style-options.ts#extractStyleOptions`                                                                                                                                                                         | `WidgetDto` style → style options for the Fusion type                                                                                                                                                                                                       | `widget-model-translator.ts#processStandardWidget`, `process-tabber-widget.ts#styleOptions`            |
| `getStyleWithWidgetDesign`                                                                            | `translate-widget-style-options/translate-widget-style-options.ts#getStyleWithWidgetDesign`                                                                                                                                                                    | `style.widgetDesign` → container style options                                                                                                                                                                                                              | `widget-model-translator.ts#applyWidgetDesign`                                                         |
| `extractUnsupportedStyleOptions`                                                                      | `translate-widget-style-options/extract-unsupported-style-options.ts#extractUnsupportedStyleOptions`                                                                                                                                                           | DTO style keys the SDK has no option for, kept for the round trip; per DTO type in `EXTRACTORS` (`#EXTRACTORS`), `filter` keeping only `createdByCrossFiltering: true`, the mark of a filter widget a selection created (`#extractFilterWidgetUnsupported`) | `dashboard-model/translate-dashboard-utils.ts#partialDtoOptions`                                       |
| `applyPartialDtoStyle`                                                                                | `translate-widget-style-options/apply-partial-dto-style.ts#applyPartialDtoStyle`                                                                                                                                                                               | re-applies the kept partial DTO style on save                                                                                                                                                                                                               | `translate-dashboard-utils.ts#style`, `persist-dashboard-model-middleware.ts#rebuiltStyle`             |
| `to*WidgetStyle`, `withWidgetDesign`                                                                  | `translate-widget-style-options/to-widget-dto-style.ts` (`#withWidgetDesign`)                                                                                                                                                                                  | style options → DTO style (reverse direction)                                                                                                                                                                                                               | `widget-model-translator.ts#toWidgetDto`                                                               |
| `extractDrilldownOptions`                                                                             | `widget-by-id/translate-widget-drilldown-options.ts#extractDrilldownOptions`                                                                                                                                                                                   | panels, drill history and the drill-to-anywhere flag → `drilldownOptions`                                                                                                                                                                                   | `widget-model-translator.ts#drilldownOptions`                                                          |
| `extractWidgetFilters`                                                                                | `translate-widget-filters.ts#extractWidgetFilters`                                                                                                                                                                                                             | the `filters` panel → `Filter[]`                                                                                                                                                                                                                            | `widget-model-translator.ts#filters`, `translate-dashboard-filters.ts#widgetFilters`                   |
| `extractDashboardFiltersForWidget`                                                                    | `translate-dashboard-filters.ts#extractDashboardFiltersForWidget`                                                                                                                                                                                              | dashboard filter DTOs, minus `metadata.ignore` → `{ filters, highlights }`                                                                                                                                                                                  | `use-execute-query-by-widget-id.ts#extractDashboardFiltersForWidget`                                   |
| `extractCombinedFilters` (`@sisenseInternal`, `sisense-internal.ts#extractCombinedFilters`)           | `translate-dashboard-filters.ts#extractCombinedFilters`                                                                                                                                                                                                        | dashboard filters merged with widget filters                                                                                                                                                                                                                | hosts only                                                                                             |
| `extractWidgetSettings`                                                                               | `translate-widget-settings.ts#extractWidgetSettings`                                                                                                                                                                                                           | type, subtype, style → declared settings (kpi, boxplot, pivot)                                                                                                                                                                                              | no caller in `sdk-ui/src` outside tests                                                                |
| tabber, narrative                                                                                     | `translate-widget-style-options/tabber.ts#extractTabberButtonsWidgetStyleOptions`, `#extractTabberButtonsWidgetCustomOptions`, `narrative-widget-style.ts#extractNarrativeWidgetStyleOptions`, `widget-narrative-style.ts#extractWidgetNarrativeConfigFromDto` | tabber and narrative DTO style ↔ style and custom options                                                                                                                                                                                                   | `widget-model-translator.ts#narrativeConfig`, `#toWidgetDto`; `process-tabber-widget.ts#customOptions` |

`widget-model-translator.ts` is `packages/sdk-ui/src/domains/widgets/widget-model/widget-model-translator/widget-model-translator.ts`; it owns the orchestration, see [WidgetModel](./widget-model.md).

### DTO values outside the public types

Some Fusion DTO values are looser than the CSDK types they become. The translators map each one to
the value the renderer already draws it as, with four exceptions: numeric-simple skins `'1'` / `'2'`
become `horizontal`, which fits the title slightly differently, a pivot with misplaced elements
throws instead of rendering (a dashboard leaves out only that widget), a cartesian, polar or
scatter axis title without `enabled` is now hidden, and an unknown `lineWidth.width` is now drawn
at 1px:

- Axis titles: a title the DTO leaves without `enabled`, including after the two-x-axis swap and
  the panel-title fallback, gets `enabled: false` (`translate-widget-style-options/translate-widget-style-options.ts#extractCartesianChartAxisOptions`). The cartesian, polar and
  scatter renderers drew such a title before (Highcharts hides it only on `enabled: false`), so it is now hidden.
- `lineWidth.width` that is not `thin` / `bold` / `thick` becomes `thin` (`translate-widget-style-options/translate-widget-style-options.ts#extractLineWidthOptions`). This is a render change: the line chart's `convertLineWidthToNumber` returned `undefined` for an unknown preset, so the series fell back to the Highcharts default width, and it is now 1px. A defined
  `markers.size` other than `small` / `large` becomes `large`, and a defined `markers.fill` other than
  `filled` / `hollow` becomes `hollow` (`translate-widget-style-options/translate-widget-style-options.ts#extractMarkersOptions`). An undefined size or fill stays undefined, so the save
  path still writes `small` / `filled`.
- Indicators (`translate-widget-style-options/translate-widget-style-options.ts#getIndicatorTypeSpecificOptions`): a gauge gets skin `2` when the DTO skin is `2` or `'2'`, else `1`. Every other
  indicator is `indicator/numeric`; a numeric-simple skin is `vertical` when the DTO skin is
  `vertical` or missing, else `horizontal`: Fusion also stores `'1'` / `'2'`, which the renderer drew with the
  value and the title on one row; `horizontal` keeps that row but reduces the title width by the
  value width and skips the title when the value is truncated.
- A data bars colour (`format.colorSecond`) that is a range is dropped (`widget-by-id/translate-widget-data-options.ts#toDataBarsColor`); pivot data bars draw only uniform and conditional colours.
- A pivot with a measure in `rows` or `columns`, or a non-measure in `values`, throws
  `errors.unsupportedDimensionalElement` (`widget-by-id/translate-widget-data-options.ts#toPivotDimensionColumn`,
  `widget-by-id/translate-widget-data-options.ts#toPivotMeasureColumn`), as `createPanelItem` does for an element that is neither.
  A dashboard catches that one error per widget: it leaves the pivot out with a console warning
  naming the widget, so its cell stays empty and the other widgets load
  (`dashboard-model/dashboard-model-translator.ts#fromWidgetDtoOrSkip`). `WidgetById` still throws.
- A datetime background filter's `level` is kept only when it is a JAQL `level` (years, quarters,
  months, weeks, days, minutes; finer granularities live in `dateTimeLevel`), else it is left out as
  if absent (`translate-dashboard-filters.ts#toJaqlLevel`).

### Date mask keys (`translate-widget-data-options.ts`)

A date item's format lives in `format.mask`, keyed by level. Every sdk-ui widget reader goes
through `readDatetimeMaskFormat` (`widget-by-id/translate-widget-data-options.ts#readDatetimeMaskFormat`). An item whose own jaql carries `dateTimeLevel: 'minutes'` (Hours,
30 minutes, 15 minutes, Minutes; a column or a calculated dimension) reads `mask.dateAndTime` first
and falls back to `mask.minutes`: Fusion draws such an item with `dateAndTime`, and the `minutes`
entry of the same mask is the hour-of-day format (`HH:mm`). Every other item (Seconds, hour of day,
the calendar levels, a date measure through its operand) reads `mask[<level key>]` first and falls
back to `mask.dateAndTime`. The level key is `datetimeLevelKey` (`widget-by-id/translate-widget-data-options.ts#datetimeLevelKey`): `jaql.dateTimeLevel ||
jaql.level`, or, for a formula, the level of its single datetime operand. The callers are
`extractDatetimeFormat` (`widget-by-id/translate-widget-data-options.ts#extractDatetimeFormat`, data options), `getDrilldownSelectionPoints`
(`widget-by-id/translate-widget-drilldown-options.ts#dateFormat`, a drilled selection's label), the date-mask merge
below, and the analytics composer (`modules/analytics-composer/widget/chart-options/get-widget-options.tsx#dateFormat`).

The writer (`createPanelItem`, mask block at `widget-by-id/translate-widget-data-options.ts#levelKey`) writes the level key **and**, when the
item's own jaql carries `dateTimeLevel` (`hasOwnDatetimeLevel`, `widget-by-id/translate-widget-data-options.ts#hasOwnDatetimeLevel`, every sub-day granularity),
`dateAndTime` as well: Fusion keys such an item's mask under `dateAndTime` and draws it from there,
while `DimensionalLevelAttribute.jaql()` and widgets the SDK wrote before use the granularity key,
so the key is duplicated rather than moved, and every widget already written stays readable.
The date-mask merge on save
([with-saved-panels.ts](../../packages/sdk-ui/src/domains/dashboarding/dashboard-model/with-saved-panels.ts))
overlays both keys for such an item **only when the format changed**: it measures that against
`readDatetimeMaskFormat` on the saved mask (`dashboard-model/with-saved-panels.ts#savedFormat`), the same format the reader
exposes, and an unchanged item keeps the saved mask exactly, flag included and no granularity key
added.

### KPI subtype ↔ comparison type (`kpi-subtypes.ts#KPI_SUBTYPE_COMPARISON_TYPES`)

```text
'kpi/goal'            ↔ 'target'
'kpi/trend'           ↔ 'delta'
'kpi/value'           ↔ 'value'
'kpi/previous-period' ↔ 'previous-period'
'kpi/standard'        ↔ no comparison
```

Readers: `widget-by-id/translate-widget-data-options.ts#extractKpiComparison`, `translate-widget-settings.ts#comparisonType`; writer: `widget-model-translator.ts#toWidgetDto`.

### Fusion widget type strings (`types.ts#CartesianWidgetType`)

```text
chart/line chart/area chart/bar chart/column chart/polar chart/pie chart/funnel chart/scatter
chart/boxplot treemap sunburst indicator kpi sankey map/scatter map/area heatmap
tablewidget tablewidgetagg pivot pivot2 richtexteditor dashboardnarrative WidgetsTabber filter
```

`FusionWidgetType` ends in `| string`, so it admits any plugin type name; `widgetModelTranslator` classifies a DTO type with `isSupportedPluginFusionWidget` and `isSupportedWidgetType` (`widget-model-translator.ts#categorizeWidget`). The CSDK name of `'WidgetsTabber'` is `'tabber-buttons'` (`CsdkPluginWidgetType`, `types.ts#CsdkPluginWidgetType`).

### Scroller location save (`use-scroller-location-save.ts`)

`WidgetById` injects `styleOptions.navigator.onScrollerChange` only when the widget has a `navigator` (`widget-by-id.tsx#withNavigatorScrollSave`). The handler debounces 500 ms (`DEBOUNCE_MS`, `use-scroller-location-save.ts#DEBOUNCE_MS`) and sends:

```text
PATCH api/v1/dashboards/${dashboardOid}/widgets/${widgetOid}
{ options: { ...currentOptions, previousScrollerLocation: { min, max } } }
```

through `RestApi.patchWidgetInDashboard` (`packages/sdk-ui/src/infra/api/rest-api.ts#patchWidgetInDashboard`). `currentOptions` is `widgetsOptions[widgetOid].partialDtoOptions.options` (`widget-by-id.tsx#widgetDtoOptions`).

### Type guards (`utils.ts`)

| Guard                     | Source                             | API level                                                                                                         | Main consumers                                                             |
| ------------------------- | ---------------------------------- | ----------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| `isChartWidgetProps`      | `utils.ts#isChartWidgetProps`      | `@sisenseInternal` (`sisense-internal.ts#isChartWidgetProps`)                                                     | narrative, JTD, analytics composer, AI module, dashboard state, translator |
| `isPivotTableWidgetProps` | `utils.ts#isPivotTableWidgetProps` | `@sisenseInternal` (`sisense-internal.ts#isPivotTableWidgetProps`)                                                | narrative, JTD, analytics composer, dashboard state, translator            |
| `isCustomWidgetProps`     | `utils.ts#isCustomWidgetProps`     | `@internal` and `@sisenseInternal` (`internal.ts#isCustomWidgetProps`, `sisense-internal.ts#isCustomWidgetProps`) | dashboard state, analytics composer, translator                            |
| `isTextWidgetProps`       | `utils.ts#isTextWidgetProps`       | `@internal` (`internal.ts#isTextWidgetProps`)                                                                     | dashboard state, JTD, text widget, translator                              |
| `isFilterWidgetProps`     | `utils.ts#isFilterWidgetProps`     | not exported                                                                                                      | common filters, composed dashboard, chips height fit, `event-to-delta.ts`  |
| `isNarrativeWidgetProps`  | `utils.ts#isNarrativeWidgetProps`  | not exported                                                                                                      | `domains/narrative/core`, dashboard state, translator                      |

Each guard compares `widgetProps.widgetType` only. `CommonWidget` is not a consumer: it dispatches
through its own `FAMILY_HOSTS` table keyed by `widgetType` (see
[widget-component](./widget-component.md)). The Fusion-side predicates (`isPivotTableFusionWidget` `utils.ts#isPivotTableFusionWidget`, `isTextFusionWidget` `#isTextFusionWidget`, `isChartFusionWidget` `#isChartFusionWidget`, …) and `getWidgetType` read `manifestByFusionType`; see [Widget identity](./widget-identity.md).

## How it connects

- `WidgetById` depends on the dashboarding domain (`useGetDashboardModelInternal`, `dashboardModelTranslator`, `useComposedDashboardInternal`, `useDashboardThemeInternal`), so a single widget gets the dashboard's theme and filters exactly as `DashboardById` computes them; see [Dashboard model](../sdk-ui-dashboarding/dashboard-model.md) and [useComposedDashboard](../sdk-ui-dashboarding/composed-dashboard.md).
- `fetchWidgetDtoModel` (`GET api/v1/dashboards/{dashboardOid}/widgets/{widgetOid}`, plus the dashboard when asked, then `GET api/v1/formulas/{oid}?flat=true` for each shared formula the widget references, best effort; see [Widget model](./widget-model.md)) serves `getWidgetModel` (`widget-model/get-widget-model.ts#getWidgetModel`) and `executeQueryByWidgetId` (`query-execution/hooks/use-execute-query-by-widget-id/use-execute-query-by-widget-id.ts#executeQueryByWidgetId`).
- `infra/api/rest-api.ts` imports its DTO types from this folder's `types.ts`.
- `registerDataPointClickHandler` `utils.ts#registerDataPointClickHandler`, `registerDataPointContextMenuHandler` `#registerDataPointContextMenuHandler`, `registerDataPointsSelectedHandler` `#registerDataPointsSelectedHandler` are how common filters and JTD add handlers to a widget; see [Common filters](../sdk-ui-dashboarding/common-filters.md).

## Invariants and traps

1. `WidgetById` fetches the whole dashboard with all widgets to render one; `fetchWidgetDtoModel` is not on its path. Its TSDoc still calls it a wrapper on `ChartWidget`; it renders `Widget` (`widget-by-id.tsx#WidgetById`).
2. `useFetchWidgetDtoModel` and `useGetDashboardModelAndWidgetModel` have no caller in `packages/sdk-ui/src` outside their own files and tests. Do not build on them; use `useGetWidgetModel` (`widget-model/use-get-widget-model.ts#useGetWidgetModel`) or `useGetDashboardModel`.
3. Cross-filtering is switched off for the isolated widget (`shouldAffectFilters: false`, `widget-by-id.tsx#withDisabledCrossfiltering`): a selection has no dashboard to write to.
4. `includeDashboardFilters` defaults to `false` (`#includeDashboardFilters`); dashboard filters are then not fetched at all, and the widget shows only its own filters plus `filters` from props.
5. The `with*FromProps` transformers apply only when the widget props have the key (`'filters' in widgetProps`, …), so `filters` passed to a text widget are dropped silently. Style and drilldown merge shallowly; `withRestExternalProps` omits `undefined` values (`widget-by-id.tsx#withRestExternalProps`).
6. The scroller PATCH is fire-and-forget: failure logs `Failed to save navigator scroller position` and nothing else. It sends the whole `options` object, read from a ref at flush time, with the new location merged in. `DashboardById` persists the same field through the dashboard store instead; see [Widget actions](../sdk-ui-dashboarding/widget-actions.md).
7. `registerDataPoint*Handler` mutate the `widgetProps` they receive (`utils.ts#registerDataPointClickHandler`); common filters deep-clone the widget first.
8. `getWidgetType` falls back to `'chart'` for any Fusion type no manifest declares, except `'filter'`, pivot, text and narrative types (`#isChartFusionWidget`); it reaches its `throw` only for those. The thrown key `errors.widgetModel.unsupportedFusionWidgetType` interpolates `{{widgetType}}` but the call passes `fusionWidgetType` (`#getWidgetType`), so the message prints the placeholder unfilled.
9. The KPI table is the single source for both directions; add a subtype there, never as an inline comparison in a translator.
10. Deviation: the type guards live in a component folder and are imported by most of the package, so this folder is a dependency of `dashboarding`, `narrative`, `infra/api` and the modules. Moving a guard is a cross-package change (`internal.ts`, `sisense-internal.ts` re-export by path).
11. In highlight mode (`dashboardFiltersMode: 'select'`) `extractDashboardFiltersForWidget` makes a dashboard filter a highlight only when a panel that allows highlights holds its element: matched by `dim`, or for a calculated dimension, which has no `dim`, by `getJaqlElementCompareId` (`isHighlightFilterApplicableToWidget`, `widget-by-id/translate-dashboard-filters.ts#isHighlightFilterApplicableToWidget`). Any other filter slices. The panels that allow highlights are listed per Fusion widget type (`getHighlightsAllowedPanelNames`, `widget-by-id/translate-dashboard-filters.ts#getHighlightsAllowedPanelNames`); a KPI is highlighted by its `category` panel, as the KPI widget's own manifest selects on its category, while funnel, table and indicator take none. A KPI keeps only member selections as highlights: its other dashboard filters on the category (range, relative-date, condition) stay filters, with their instance id and place (`translate-dashboard-filters.ts#isHighlightKindAcceptedByWidget`), the rule the KPI chart's loader applies too, so `useExecuteQueryByWidgetId` returns the rows the card shows.

## Related

- [WidgetModel](./widget-model.md) - `widgetModelTranslator`, the orchestrator of these translators
- [Widget identity](./widget-identity.md) - manifests behind the Fusion type mappings
- [Widget](./widget-component.md) - the component `WidgetById` renders
- [CustomWidget](./custom-widget.md) - custom and official plugin widget types
- [Dashboard model](../sdk-ui-dashboarding/dashboard-model.md) - `toDashboardProps` and partial DTO options
- [Filters](../sdk-data/filters.md) - filter classes produced by the filter translators
