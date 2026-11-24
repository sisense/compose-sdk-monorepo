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

Paths are relative to `packages/sdk-ui/src/domains/widgets/components/widget-by-id/`.

| What             | Where                                                                                                                                                                                                                    |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Component        | `WidgetById` (`@public`, `public-api/public.ts:88`) — `widget-by-id.tsx:97`                                                                                                                                              |
| Props            | `WidgetByIdProps` (`@public`, `public-api/public.ts:415`) — `packages/sdk-ui/src/props.tsx:1507`                                                                                                                         |
| DTO types        | `WidgetDto` `:154`, `FusionWidgetType` `:85`, `FusionPluginWidgetType` `:73`, `NarrativeWidgetType` `:65` (`@sisenseInternal`, `sisense-internal.ts:13-16`) — `types.ts`                                                 |
| Public DTO types | `CartesianWidgetType` `:31`, `CategoricalWidgetType` `:43`, `TabularWidgetType` `:50`, `TextWidgetType` `:57`, `AutoZoomNavigatorScrollerLocation` `:236` (`@public`, `public-api/public.ts:90-93`, `:432`) — `types.ts` |
| DTO fetch        | `fetchWidgetDtoModel` `:20`, `useFetchWidgetDtoModel` `:51` — `use-fetch-widget-dto-model.ts` (not exported)                                                                                                             |
| Model fetch      | `useGetDashboardModelAndWidgetModel` — `use-get-dashboard-model-and-widget-model.ts:11` (not exported, no production caller; `WidgetById` loads through `useGetDashboardModelInternal`, `widget-by-id.tsx:119`)          |
| Scroller save    | `useScrollerLocationSave` — `use-scroller-location-save.ts:14` (not exported)                                                                                                                                            |
| KPI subtypes     | `kpiComparisonTypeOfSubtype` `:30`, `kpiSubtypeOfComparisonType` `:39` — `kpi-subtypes.ts` (not exported)                                                                                                                |
| Type mappings    | `getWidgetType` `:129`, `getFusionWidgetType` `:94`, `getChartType` `:67` (`@sisenseInternal`, `sisense-internal.ts:158`), `getChartSubtype` `:151` — `utils.ts`                                                         |

## Contract

### Fetch and render path (`widget-by-id.tsx`)

```text
useGetDashboardModelInternal({ dashboardOid, includeWidgets: true,
                               includeFilters: includeDashboardFilters })          :119
→ withOnlySingleWidget(widgetOid) → withDisabledCrossfiltering                    :139
→ dashboardModelTranslator.toDashboardProps                                        :144
→ useComposedDashboardInternal  (connects dashboard filters to the widget)        :148
→ widgets.find(id === widgetOid)                                                   :158
→ withFiltersFromProps → withHighlightsFromProps → withDrilldownOptionsFromProps
  → withStyleOptionsFromProps → withRestExternalProps → withNavigatorScrollSave   :168-175
→ <ThemeProvider theme={dashboard theme}><Widget {...props} /></ThemeProvider>     :188-201
```

Errors thrown as `TranslatableError` (keys under `errors.` in `packages/sdk-ui/src/infra/translation/resources/en.ts`):

```text
errors.widgetLoadFailed              'Failed to load Widget. {{error}}'                     :126
errors.widgetByIdInvalidIdentifier   widget OID absent from the loaded dashboard             :129
errors.widgetByIdNoSisenseContext    no Sisense context (decorator option)                   :101
errors.widgetEmptyResponse           'Empty response for widget with oid {{widgetOid}}'     use-fetch-widget-dto-model.ts:75
```

### Translators: widget DTO → props

| Function                                                                     | File:line                                                                                                              | Maps                                                                        | Called from                                                                        |
| ---------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `extractDataOptions`                                                         | `translate-widget-data-options.ts:983`                                                                                 | Fusion type, panels, style and subtype → data options for the widget's type | `widget-model-translator.ts:1090`                                                  |
| `createDataOptionsFromPanels` (`@sisenseInternal`, `sisense-internal.ts:73`) | `translate-widget-data-options.ts:366`                                                                                 | panels → generic `{ [panelName]: columns }`                                 | `widget-model-translator.ts:1024`, `process-tabber-widget.ts:38`                   |
| `createPanelColorFormat`                                                     | `translate-panel-color-format.ts:212`                                                                                  | reverse direction: column colour options → panel item colour format         | `translate-widget-data-options.ts:297`, `:296`                                     |
| `createValueColorOptions`                                                    | `translate-panel-color-format.ts:140`                                                                                  | DTO value colour format → `DataColorOptions`                                | data options; also `areamap-chart/data/areamap-data.ts:17`                         |
| `applyStatisticalModels` / `createStatisticalModels`                         | `translate-statistical-models.ts:104` / `:156`                                                                         | trend and forecast on a measure ↔ panel item statistical models             | `translate-widget-data-options.ts:256`, `:308`                                     |
| `extractStyleOptions`                                                        | `translate-widget-style-options/translate-widget-style-options.ts:1110`                                                | `WidgetDto` style → style options for the Fusion type                       | `widget-model-translator.ts:1098`, `process-tabber-widget.ts:40`                   |
| `getStyleWithWidgetDesign`                                                   | `translate-widget-style-options/translate-widget-style-options.ts:1212`                                                | `style.widgetDesign` → container style options                              | `widget-model-translator.ts:1125`                                                  |
| `extractUnsupportedStyleOptions`                                             | `translate-widget-style-options/extract-unsupported-style-options.ts:319`                                              | DTO style keys the SDK has no option for, kept for the round trip           | `dashboard-model/translate-dashboard-utils.ts:455`                                 |
| `applyPartialDtoStyle`                                                       | `translate-widget-style-options/apply-partial-dto-style.ts:24`                                                         | re-applies the kept partial DTO style on save                               | `translate-dashboard-utils.ts:693`, `persist-dashboard-model-middleware.ts:154`    |
| `to*WidgetStyle`, `withWidgetDesign`                                         | `translate-widget-style-options/to-widget-dto-style.ts` (`:441`)                                                       | style options → DTO style (reverse direction)                               | `widget-model-translator.ts:1567-1721`                                             |
| `extractDrilldownOptions`                                                    | `translate-widget-drilldown-options.ts:198`                                                                            | panels, drill history and the drill-to-anywhere flag → `drilldownOptions`   | `widget-model-translator.ts:1227`                                                  |
| `extractWidgetFilters`                                                       | `translate-widget-filters.ts:90`                                                                                       | the `filters` panel → `Filter[]`                                            | `widget-model-translator.ts:1228`, `translate-dashboard-filters.ts:29`             |
| `extractDashboardFiltersForWidget`                                           | `translate-dashboard-filters.ts:44`                                                                                    | dashboard filter DTOs, minus `metadata.ignore` → `{ filters, highlights }`  | `use-execute-query-by-widget-id.ts:220`                                            |
| `extractCombinedFilters` (`@sisenseInternal`, `sisense-internal.ts:74`)      | `translate-dashboard-filters.ts:24`                                                                                    | dashboard filters merged with widget filters                                | hosts only                                                                         |
| `extractWidgetSettings`                                                      | `translate-widget-settings.ts:74`                                                                                      | type, subtype, style → declared settings (kpi, boxplot, pivot)              | no caller in `sdk-ui/src` outside tests                                            |
| tabber, narrative                                                            | `translate-widget-style-options/tabber.ts:107`, `:147`, `narrative-widget-style.ts:17`, `widget-narrative-style.ts:33` | tabber and narrative DTO style ↔ style and custom options                   | `widget-model-translator.ts:1235`, `:1567`, `:1575`; `process-tabber-widget.ts:33` |

`widget-model-translator.ts` is `packages/sdk-ui/src/domains/widgets/widget-model/widget-model-translator/widget-model-translator.ts`; it owns the orchestration, see [WidgetModel](./widget-model.md).

### Date mask keys (`translate-widget-data-options.ts`)

A date item's format lives in `format.mask`, keyed by level. The reader (`extractDatetimeFormat:190`)
takes `mask[<level key>]` and falls back to `mask.dateAndTime`; the level key is
`datetimeLevelKey:163` — `jaql.dateTimeLevel || jaql.level`, or, for a formula, the level of its
single datetime operand. The writer (`createPanelItem`, mask block at `:333-352`) writes that level
key **and**, when the item's own jaql carries `dateTimeLevel` (`hasOwnDatetimeLevel:187`, every
sub-day granularity), `dateAndTime` as well: Fusion keys such an item's mask under `dateAndTime`
and draws it from there, while the SDK and `DimensionalLevelAttribute.jaql()` use the granularity
key — so the key is duplicated rather than moved, and every widget already written stays readable.
The drilldown reader (`getDrilldownSelections`, `translate-widget-drilldown-options.ts:49-54`)
resolves a drilled selection's label format the same way, through the same `datetimeLevelKey` and
then `dateAndTime`, because a sub-day item's saved mask may carry no entry under the granularity at
all. The date-mask merge on save
([with-saved-panels.ts](../../packages/sdk-ui/src/domains/dashboarding/dashboard-model/with-saved-panels.ts))
overlays both keys for such an item **only when the format changed**: it measures that against the
format the reader exposes (`savedMask[levelKey] || savedMask.dateAndTime`), and an unchanged item
keeps the saved mask exactly, flag included and no granularity key added.

### KPI subtype ↔ comparison type (`kpi-subtypes.ts:10`)

```text
'kpi/goal'            ↔ 'target'
'kpi/trend'           ↔ 'delta'
'kpi/value'           ↔ 'value'
'kpi/previous-period' ↔ 'previous-period'
'kpi/standard'        ↔ no comparison
```

Readers: `translate-widget-data-options.ts:586`, `translate-widget-settings.ts:30`; writer: `widget-model-translator.ts:1668`.

### Fusion widget type strings (`types.ts:31-101`)

```text
chart/line chart/area chart/bar chart/column chart/polar chart/pie chart/funnel chart/scatter
chart/boxplot treemap sunburst indicator kpi sankey map/scatter map/area heatmap
tablewidget tablewidgetagg pivot pivot2 richtexteditor dashboardnarrative WidgetsTabber filter
```

`FusionWidgetType` ends in `| string`, so it admits any plugin type name; `widgetModelTranslator` classifies a DTO type with `isSupportedPluginFusionWidget` and `isSupportedWidgetType` (`widget-model-translator.ts:976-980`). The CSDK name of `'WidgetsTabber'` is `'tabber-buttons'` (`CsdkPluginWidgetType`, `:79`).

### Scroller location save (`use-scroller-location-save.ts`)

`WidgetById` injects `styleOptions.navigator.onScrollerChange` only when the widget has a `navigator` (`widget-by-id.tsx:41`). The handler debounces 500 ms (`DEBOUNCE_MS`, `:8`) and sends:

```text
PATCH api/v1/dashboards/${dashboardOid}/widgets/${widgetOid}
{ options: { ...currentOptions, previousScrollerLocation: { min, max } } }
```

through `RestApi.patchWidgetInDashboard` (`packages/sdk-ui/src/infra/api/rest-api.ts:304`). `currentOptions` is `widgetsOptions[widgetOid].partialDtoOptions.options` (`widget-by-id.tsx:160`).

### Type guards (`utils.ts`)

| Guard                     | Line   | API level                                                                        | Main consumers                                                             |
| ------------------------- | ------ | -------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| `isChartWidgetProps`      | `:505` | `@sisenseInternal` (`sisense-internal.ts:154`)                                   | narrative, JTD, analytics composer, AI module, dashboard state, translator |
| `isPivotTableWidgetProps` | `:466` | `@sisenseInternal` (`sisense-internal.ts:155`)                                   | narrative, JTD, analytics composer, dashboard state, translator            |
| `isCustomWidgetProps`     | `:480` | `@internal` and `@sisenseInternal` (`internal.ts:92`, `sisense-internal.ts:156`) | dashboard state, analytics composer, translator                            |
| `isTextWidgetProps`       | `:441` | `@internal` (`internal.ts:91`)                                                   | dashboard state, JTD, text widget, translator                              |
| `isFilterWidgetProps`     | `:492` | not exported                                                                     | common filters, composed dashboard, chips height fit, `event-to-delta.ts`  |
| `isNarrativeWidgetProps`  | `:452` | not exported                                                                     | `domains/narrative/core`, dashboard state, translator                      |

Each guard compares `widgetProps.widgetType` only. `CommonWidget` is not a consumer: it dispatches
through its own `FAMILY_HOSTS` table keyed by `widgetType` (see
[widget-component](./widget-component.md)). The Fusion-side predicates (`isPivotTableFusionWidget` `:283`, `isTextFusionWidget` `:303`, `isChartFusionWidget` `:381`, …) and `getWidgetType` read `manifestByFusionType`; see [Widget identity](./widget-identity.md).

## How it connects

- `WidgetById` depends on the dashboarding domain (`useGetDashboardModelInternal`, `dashboardModelTranslator`, `useComposedDashboardInternal`, `useDashboardThemeInternal`), so a single widget gets the dashboard's theme and filters exactly as `DashboardById` computes them; see [Dashboard model](../sdk-ui-dashboarding/dashboard-model.md) and [useComposedDashboard](../sdk-ui-dashboarding/composed-dashboard.md).
- `fetchWidgetDtoModel` (`GET api/v1/dashboards/{dashboardOid}/widgets/{widgetOid}`, plus the dashboard when asked) serves `getWidgetModel` (`widget-model/get-widget-model.ts:31`) and `executeQueryByWidgetId` (`query-execution/hooks/use-execute-query-by-widget-id/use-execute-query-by-widget-id.ts:194`).
- `infra/api/rest-api.ts` imports its DTO types from this folder's `types.ts`.
- `registerDataPointClickHandler` `:517`, `registerDataPointContextMenuHandler` `:540`, `registerDataPointsSelectedHandler` `:566` are how common filters and JTD add handlers to a widget; see [Common filters](../sdk-ui-dashboarding/common-filters.md).

## Invariants and traps

1. `WidgetById` fetches the whole dashboard with all widgets to render one; `fetchWidgetDtoModel` is not on its path. Its TSDoc still calls it a wrapper on `ChartWidget`; it renders `Widget` (`widget-by-id.tsx:201`).
2. `useFetchWidgetDtoModel` and `useGetDashboardModelAndWidgetModel` have no caller in `packages/sdk-ui/src` outside their own files and tests. Do not build on them; use `useGetWidgetModel` (`widget-model/use-get-widget-model.ts:224`) or `useGetDashboardModel`.
3. Cross-filtering is switched off for the isolated widget (`shouldAffectFilters: false`, `:239-258`): a selection has no dashboard to write to.
4. `includeDashboardFilters` defaults to `false` (`:106`); dashboard filters are then not fetched at all, and the widget shows only its own filters plus `filters` from props.
5. The `with*FromProps` transformers apply only when the widget props have the key (`'filters' in widgetProps`, …), so `filters` passed to a text widget are dropped silently. Style and drilldown merge shallowly; `withRestExternalProps` omits `undefined` values (`:360-365`).
6. The scroller PATCH is fire-and-forget: failure logs `Failed to save navigator scroller position` and nothing else. It sends the whole `options` object, read from a ref at flush time, with the new location merged in. `DashboardById` persists the same field through the dashboard store instead; see [Widget actions](../sdk-ui-dashboarding/widget-actions.md).
7. `registerDataPoint*Handler` mutate the `widgetProps` they receive (`:530`); common filters deep-clone the widget first.
8. `getWidgetType` falls back to `'chart'` for any Fusion type no manifest declares, except `'filter'`, pivot, text and narrative types (`isChartFusionWidget`, `:381-388`); it reaches its `throw` only for those. The thrown key `errors.widgetModel.unsupportedFusionWidgetType` interpolates `{{widgetType}}` but the call passes `fusionWidgetType` (`:140-142`), so the message prints the placeholder unfilled.
9. The KPI table is the single source for both directions; add a subtype there, never as an inline comparison in a translator.
10. Deviation: the type guards live in a component folder and are imported by most of the package, so this folder is a dependency of `dashboarding`, `narrative`, `infra/api` and the modules. Moving a guard is a cross-package change (`internal.ts`, `sisense-internal.ts` re-export by path).

## Related

- [WidgetModel](./widget-model.md) - `widgetModelTranslator`, the orchestrator of these translators
- [Widget identity](./widget-identity.md) - manifests behind the Fusion type mappings
- [Widget](./widget-component.md) - the component `WidgetById` renders
- [CustomWidget](./custom-widget.md) - custom and official plugin widget types
- [Dashboard model](../sdk-ui-dashboarding/dashboard-model.md) - `toDashboardProps` and partial DTO options
- [Filters](../sdk-data/filters.md) - filter classes produced by the filter translators
