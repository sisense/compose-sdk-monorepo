---
type: Module
title: WidgetModel and translator
description: The WidgetModel type, the REST loader and hook that produce it, and the widgetModelTranslator namespace that converts between widget DTO, model, component props and query params.
resource: packages/sdk-ui/src/domains/widgets/widget-model
tags: [sdk-ui, widgets, module, fusion]
---

## Purpose

`WidgetModel` is one Fusion widget expressed in Compose SDK abstractions; `widgetModelTranslator` is the only code that converts it to and from the server `WidgetDto`, component props and query params. Reach for `useGetWidgetModel` to load one widget, and for `widgetModelTranslator.toWidgetProps` to render it. Paths below are relative to `packages/sdk-ui/src/domains/widgets/widget-model` unless they start with `packages/`.

## Entry point

| What                                                                                 | Where                                                                           | API level                                                            |
| ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Type `WidgetModel`, type `WidgetDataOptions`                                         | `widget-model.ts#WidgetModel`, `#WidgetDataOptions`                             | public (`public-api/public.ts#WidgetModel`)                          |
| Guard `isWidgetModel` (truthy `oid` and `widgetType`)                                | `widget-model.ts#isWidgetModel`                                                 | not exported from the package                                        |
| `getWidgetModel(httpClient, dashboardOid, widgetOid, themeSettings?, appSettings?)`  | `get-widget-model.ts#getWidgetModel`                                            | @internal (`modules/internal/public-api/internal.ts#getWidgetModel`) |
| Hook `useGetWidgetModel` (tracked)                                                   | `use-get-widget-model.ts#useGetWidgetModel`                                     | public (`public.ts#useGetWidgetModel`)                               |
| Hook `useGetWidgetModelInternal` (untracked)                                         | `use-get-widget-model.ts#useGetWidgetModelInternal`                             | not exported                                                         |
| Types `GetWidgetModelParams`, `WidgetModelState` (+ `Loading` / `Error` / `Success`) | `use-get-widget-model.ts#GetWidgetModelParams`, `#WidgetModelState`             | public (`public.ts#WidgetModelState`)                                |
| Namespace `widgetModelTranslator`                                                    | `index.ts#widgetModelTranslator`; re-exported `public.ts#widgetModelTranslator` | public namespace; members tagged individually (below)                |
| Tabber processing `processTabberWidget`                                              | `widget-model-translator/process-tabber-widget.ts#processTabberWidget`          | not exported                                                         |
| Model → DTO panels (`to*Panels`)                                                     | `widget-model-translator/to-widget-dto-panels.ts`                               | not exported                                                         |
| `isWidgetDesignEnabled(appSettings?)`                                                | `widget-model-translator/utils.ts#isWidgetDesignEnabled`                        | not exported                                                         |

### `widgetModelTranslator` members

All in `widget-model-translator/widget-model-translator.ts`. Untagged members are public through the namespace.

| Function                                                                                                                                                 | Where                                                                                                                                                          | Direction                                                 | Level                      | Throws when                                               |
| -------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- | -------------------------- | --------------------------------------------------------- |
| `toExecuteQueryParams`                                                                                                                                   | `widget-model-translator/widget-model-translator.ts#toExecuteQueryParams`                                                                                      | model → `ExecuteQueryParams`                              | public                     | pivot                                                     |
| `toExecutePivotQueryParams`                                                                                                                              | `#toExecutePivotQueryParams`                                                                                                                                   | model → `ExecutePivotQueryParams`                         | public                     | not pivot                                                 |
| `toChartProps`                                                                                                                                           | `#toChartProps`                                                                                                                                                | model → `ChartProps`                                      | public                     | pivot, text, narrative, no chart type (custom)            |
| `toTableProps`                                                                                                                                           | `#toTableProps`                                                                                                                                                | model → `TableProps`                                      | public                     | not a table                                               |
| `toPivotTableProps`                                                                                                                                      | `#toPivotTableProps`                                                                                                                                           | model → `PivotTableProps`                                 | public                     | not pivot                                                 |
| `toChartWidgetProps`                                                                                                                                     | `#toChartWidgetProps`                                                                                                                                          | model → `ChartWidgetProps`                                | public                     | pivot, text, narrative, no chart type (custom)            |
| `toPivotTableWidgetProps`                                                                                                                                | `#toPivotTableWidgetProps`                                                                                                                                     | model → `PivotTableWidgetProps`                           | public                     | not pivot                                                 |
| `toTextWidgetProps`                                                                                                                                      | `#toTextWidgetProps`                                                                                                                                           | model → `TextWidgetProps`                                 | public                     | not text                                                  |
| `toNarrativeWidgetProps`                                                                                                                                 | `#toNarrativeWidgetProps`                                                                                                                                      | model → `NarrativeWidgetProps`                            | @internal                  | not narrative                                             |
| `toCustomWidgetProps`                                                                                                                                    | `#toCustomWidgetProps`                                                                                                                                         | model → `CustomWidgetProps`                               | @internal                  | not custom                                                |
| `toCommonWidgetProps`                                                                                                                                    | `#toCommonWidgetProps`                                                                                                                                         | model → `CommonWidgetProps` (dispatch by `widgetType`)    | @internal                  | as the delegate                                           |
| `toWidgetProps`                                                                                                                                          | `#toWidgetProps`                                                                                                                                               | model → `WidgetProps` (`toCommonWidgetProps` + `id: oid`) | public                     | as the delegate                                           |
| `toJtdConfig`                                                                                                                                            | `#toJtdConfig`                                                                                                                                                 | model → `jtdConfig ?? null`                               | @sisenseInternal @alpha    | never                                                     |
| `fromWidgetDto(dto, themeSettings?, appSettings?)`                                                                                                       | `#fromWidgetDto`                                                                                                                                               | DTO → model                                               | @internal @sisenseInternal | unknown official plugin type                              |
| `fromChartWidgetProps`, `fromPivotTableWidgetProps`, `fromTextWidgetProps`, `fromNarrativeWidgetProps`, `fromFilterWidgetProps`, `fromCustomWidgetProps` | `#fromChartWidgetProps`, `#fromPivotTableWidgetProps`, `#fromTextWidgetProps`, `#fromNarrativeWidgetProps`, `#fromFilterWidgetProps`, `#fromCustomWidgetProps` | props → model                                             | @internal                  | never                                                     |
| `fromWidgetProps`                                                                                                                                        | `#fromWidgetProps`                                                                                                                                             | `WidgetProps` → model, `oid` = `props.id` (`#withOid`)    | @internal @sisenseInternal | no props guard matches                                    |
| `toWidgetDto(model, dataSource?, themeSettings?, appSettings?)`                                                                                          | `#toWidgetDto`                                                                                                                                                 | model → DTO                                               | @sisenseInternal           | incomplete data source, missing or unsupported chart type |

## Contract

REST call behind `getWidgetModel` (`packages/sdk-ui/src/infra/api/rest-api.ts#getWidget`), reached through `fetchWidgetDtoModel` (`packages/sdk-ui/src/domains/widgets/components/widget-by-id/use-fetch-widget-dto-model.ts#fetchWidgetDtoModel`):

```text
GET api/v1/dashboards/${dashboardOid}/widgets/${widgetOid}?${queryParams}
```

Before translation, `fetchWidgetDtoModel` resolves each shared formula the widget references (`{ formulaRef }` in a formula's `context`) with `GET api/v1/formulas/${oid}?flat=true` (`packages/sdk-ui/src/domains/dashboarding/dashboard-model/translate-dashboard-utils.ts#withWidgetSharedFormulas`, `packages/sdk-ui/src/infra/api/rest-api.ts#getSharedFormulas`). The lookup is best effort: a formula that fails to load sends no error notification and keeps its reference, so the widget loads as it did before. The dashboard loader still rejects on such a formula; see [Dashboard model](../sdk-ui-dashboarding/dashboard-model.md).

Any HTTP failure, and an empty response (`get-widget-model.ts#getWidgetModel`), surface as `errors.widgetByIdInvalidIdentifier`. The hook returns a union discriminated on `status` with the model under `widget` (`use-get-widget-model.ts#WidgetModelState`, `#translateToWidgetResponse`).

Error i18n keys thrown by the translator (`widget-model-translator.ts#IncompleteWidgetTypeError` and inline):

```text
errors.widgetModel.incompleteWidget            { prop }
errors.widgetModel.unsupportedWidgetTypeDto    { chartType }
errors.widgetModel.pivotWidgetNotSupported     { methodName }
errors.widgetModel.textWidgetNotSupported      { methodName }
errors.widgetModel.unsupportedWidgetType       { widgetType }
errors.widgetModel.onlyPivotWidgetSupported    { methodName }
errors.widgetModel.onlyTableWidgetSupported    { methodName }
errors.widgetModel.onlyTextWidgetSupported     { methodName }
errors.widgetModel.onlyCustomWidgetSupported   { methodName }
errors.unsupportedWidgetType                   { widgetType }
errors.otherWidgetTypesNotSupported
```

`fromWidgetDto` pipeline (`#fromWidgetDto`): `attachDataSourceToPanels` → `categorizeWidget` (`#categorizeWidget`) → `processWidgetByCategory` (`#processWidgetByCategory`) → `buildWidgetModel` (`#buildWidgetModel`).

| Category             | Rule                                                                                                          | Result                                                                                                                |
| -------------------- | ------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `official-custom`    | `isSupportedPluginFusionWidget(dto.type)`; only `'WidgetsTabber'` is handled (`#processOfficialCustomWidget`) | `processTabberWidget`: `widgetType 'custom'`, `customWidgetType 'tabber-buttons'`, `customOptions` from the DTO style |
| `standard`           | `isSupportedWidgetType(dto.type)`                                                                             | `extractDataOptions` + `extractStyleOptions` (see [WidgetById](./widget-by-id.md)), `customWidgetType ''`             |
| `unsupported-custom` | everything else                                                                                               | `widgetType 'custom'`, `customWidgetType` = the DTO `type` as written, panels through `createDataOptionsFromPanels`   |

DTO `subtype` written by `toWidgetDto` when the model's `styleOptions.subtype` is empty (`#toWidgetDto`); the ones marked `always` ignore the model:

```text
pivot        pivot2                 text        richtexteditor (always)
narrative    dashboardnarrative (always)        filter      filter (always)
line         line/basic             area        area/basic
bar          bar/classic            column      column/classic
polar        column/polar | area/polar | line/polar (always, from polar subtype)
table        tablewidget (always)   indicator   indicator/numeric
pie          pie/basic              funnel      chart/funnel
treemap      treemap                sunburst    sunburst
sankey       sankey                 scatter     bubble/scatter
boxplot      boxplot/full           scattermap  map/scatter (always)
calendar-heatmap  heatmap (always)  kpi         kpiSubtypeOfComparisonType(...)
areamap      toAreamapSubtype(mapType) (always)
official plugin (tabber)  the Fusion type itself (always)
```

Panels (`to-widget-dto-panels.ts#toPivotTablePanels`): one exported `to<Type>Panels` per chart type plus `#toPivotTablePanels`, `#toCustomWidgetPanels`, `#toFilterWidgetPanels`. Cartesian panels are `x-axis` (line, area) or `categories` (bar, column, polar), then `values`, `break by` (`#toCartesianPanels`); pivot is `rows`, `columns`, `values` (`#toPivotTablePanels`); filter is one `dimension` panel (`#toFilterWidgetPanels`). A pivot's `field` is numbered across those three panels, Fusion's order, by the exported `#withPivotFieldNumbering`, which also re-points `jaql.sortDetails.field` and the `measurePath` keys of every item it numbered before — an item arriving without a `field`, as the saved-panels overlay restores a disabled one, counts in Fusion's own numbering and keeps its saved reference — the old-to-new map is keyed from those same items, so two items never claim one key; the write path runs it again over the merged panels (see [dashboard model](../sdk-ui-dashboarding/dashboard-model.md), invariant 6). A row sorted by a value writes `sortDetails` on the target value item when it is the last row and on the row itself otherwise, as Fusion and `normalizeLastRowSorting` (sdk-query-client) do; a row sorted by itself writes `sortDetails` pointing at its own `field`. `toWidgetDto` always appends a `filters` panel built from `model.filters` (`widget-model-translator.ts#filterItems`).

## How it connects

- Dashboard model: `dashboardModelTranslator.fromDashboardDto` maps every widget through `fromWidgetDto` and `toDashboardProps` through `toWidgetProps` (`packages/sdk-ui/src/domains/dashboarding/dashboard-model/dashboard-model-translator.ts#widgets`, `#toDashboardProps`) — see [Dashboard model](../sdk-ui-dashboarding/dashboard-model.md).
- Persistence: `createDashboardPersistenceManager.addWidget` calls `fromWidgetProps` then `toWidgetProps` on the saved model (`packages/sdk-ui/src/domains/dashboarding/persistence/persistence-manager.ts#widgetModel`, `#widget`); the persist middleware calls `toWidgetDto` and re-reads the server answer with `fromWidgetDto` (`dashboard-model/use-dashboard-model/dashboard-model-reducer/persist-dashboard-model-middleware.ts#translatedWidgetDto`, `#widgetDto`) — see [Persistence manager](../sdk-ui-dashboarding/persistence-manager.md).
- [WidgetById](./widget-by-id.md) does not fetch a single widget model: it loads the whole dashboard with `useGetDashboardModelInternal` (`components/widget-by-id/widget-by-id.tsx#WidgetById`) and takes the widget from that dashboard model. `useGetDashboardModelAndWidgetModel`, which calls `useGetWidgetModelInternal` (`components/widget-by-id/use-get-dashboard-model-and-widget-model.ts#useGetDashboardModelAndWidgetModel`), has no production caller.
- `executeQueryByWidgetId` uses `fromWidgetDto` + `toExecuteQueryParams` / `toExecutePivotQueryParams` (`packages/sdk-ui/src/domains/query-execution/hooks/use-execute-query-by-widget-id/use-execute-query-by-widget-id.ts#widgetModel`, `#widgetQuery`).
- The translator calls into `components/widget-by-id/translate-*` for every DTO ↔ options step and `jumpToDashboardConfigFromWidgetDto` for `jtdConfig` (`widget-model-translator.ts#jtdConfig`).

## Invariants and traps

1. `fromWidgetDto` never fills `highlights` (default `[]`, `widget-model-translator.ts#DEFAULT_WIDGET_MODEL`) and sets `config` only when the DTO has narration or a non-empty `aiContext` (`#aiContext`). Header config, drilldown callbacks and dashboard-level options are not part of the model.
2. On read, `fromWidgetDto` uses `themeSettings` only for `palette.variantColors` (`#variantColors`) and `appSettings` only for `serverFeatures.widgetDesignStyle.active`, default `true` (`utils.ts#isWidgetDesignEnabled`). Callers that omit them (`persist-dashboard-model-middleware.ts#serverWidget`, `use-execute-query-by-widget-id.ts#widgetModel`) get palette-dependent data options computed with an empty palette. On write, `toWidgetDto` hands both to `withWidgetDesign` (`widget-model-translator.ts#styleWithWidgetDesign`), which builds the widget design from `themeSettings.widget` (`getDefaultThemeSettings()` when omitted) — but only when `appSettings` is passed and enables it: an omitted `appSettings` writes no design, the opposite of the read default (`components/widget-by-id/translate-widget-style-options/to-widget-dto-style.ts#withWidgetDesign`).
3. `toWidgetProps` drops `jtdConfig`; read it with `toJtdConfig` (`widget-model-translator.ts#toJtdConfig`). For a filter widget it also drops `styleOptions.isAutoHeight`, so a filter never puts a dashboard row in auto-height mode (`#toFilterWidgetProps`).
4. `fromChartWidgetProps`, `fromPivotTableWidgetProps` and `fromCustomWidgetProps` spread the whole props object over `DEFAULT_WIDGET_MODEL` (`widget-model-translator.ts#fromChartWidgetProps`), so callbacks and `id` ride along on the model object; text, narrative and filter pick fields. Do not serialize a model built from props without going through `toWidgetDto`.
5. `toWidgetDto` throws `incompleteWidget` unless the data source has an `id` and, when not live, an `address` (`#IncompleteWidgetTypeError`); the persist middleware passes the dashboard's data source for a widget without its own (`persist-dashboard-model-middleware.ts#dataSourceForDto`).
6. An unknown Fusion type round-trips as an opaque custom widget: read flattens `widgetDesign` into `styleOptions` and drops `narration` (`widget-model-translator.ts#processUnsupportedCustomWidget`); write passes `styleOptions` through as the DTO style (`#toWidgetDto`). `customOptions` round-trip through the DTO `customOptions` bag, with category-specific options winning on read (`#mergedCustomOptions`, `#toWidgetDto`).
7. The tabber is the one official plugin: write re-encodes style and `customOptions` with `toTabberWidgetStyle` (`#toWidgetDto`); any other type that passes `isSupportedPluginFusionWidget` throws `errors.unsupportedWidgetType` (`#processOfficialCustomWidget`). Adding an official plugin means adding a branch in both directions.
8. KPI `'target'` comparison: the `target` panel and the `kpi/goal` subtype both ask `isSerializableKpiTarget` (`to-widget-dto-panels.ts#isSerializableKpiTarget`, `widget-model-translator.ts#comparisonType`); a fixed number is written as a constant formula and reads back as a measure column, not a number (`to-widget-dto-panels.ts#toFixedTargetPanelItem`).
9. `toWidgetDto` writes no style for `areamap` (`widget-model-translator.ts#areamapStyleOptions`) and hard-codes `content.textAlign: 'center'` for text widgets (`widget-model-translator.ts#toWidgetDto`).
10. `toExecuteQueryParams` for a table adds `count = DEFAULT_TABLE_ROWS_PER_PAGE * PAGES_BATCH_SIZE + 1` and `ungroup`, which is `false` when a trend or forecast measure is present (`widget-model-translator.ts#toExecuteQueryParams`).
11. `useGetWidgetModelInternal` reloads only when `dashboardOid` or `widgetOid` change, or when `enabled` turns on (`use-get-widget-model.ts#isParamsChanged`).
12. Filter widget `style.filterType` is normalized on read: legacy `'list'` and a `filter/` prefix map to the canonical type, unknown values to `'members'` (`widget-model-translator.ts#normalizeFilterWidgetType`); write emits both `multiSelection` and the legacy `allowMultiselect` (`widget-model-translator.ts#multiSelection`).
13. A filter widget's dimensions: every `dimension` panel item is read under the per-dimension rule — a field the item carries under `filterWidget` (`PanelItem.filterWidget`, `FilterWidgetDtoItemSettings`, `components/widget-by-id/types.ts#filterWidget`, `#FilterWidgetDtoItemSettings`) wins, any other is the widget style's (`readFilterWidgetItemStyle`, `widget-model-translator.ts#readFilterWidgetItemStyle`; whichever multi-select key an item carries sets both). The model's top-level filter fields are the first dimension's (`extractFilterWidgetData`, `#extractFilterWidgetData`), and `filterWidgetData.dimensions` (`widget-model.ts#dimensions`) is set — and so `FilterWidgetProps.dimensions` — for every widget with an item, one saved before several dimensions too; a widget with no item has none, so it keeps its empty state. `showTitleInViewMode` is `style.showTitle`, an absent one read as `false` (`toFilterWidgetProps`); nothing stored is migrated on read. An item's `rankBy: null` is "no measure" and does not read the style's, which is the first dimension's. On write every item carries its own settings (`toFilterWidgetDtoItemSettings`, `widget-model-translator.ts#toFilterWidgetDtoItemSettings`, `rankBy` always written, `null` without a measure) and the style mirrors the first dimension (`toFilterWidgetDtoStyle`, `#toFilterWidgetDtoStyle`), so a reader that knows only the style still sees a whole widget. `fromFilterWidgetProps` (`#fromFilterWidgetProps`) reads the props through `getFilterWidgetDimensions` — a widget without `dimensions` as the list of its one — derives the top-level fields from the first, and always writes `showTitle` as the header reads: `showTitleInViewMode`, `false` when absent, so a host that still tells a legacy widget by an absent `showTitle` reads a saved widget as the row it is. A model still in the form saved before several dimensions (one dimension, no `showTitle` — read from such a DTO and not edited) is written back in that form, without item settings (`#isStoredBeforeSeveral`).

## Related

- [WidgetById and Fusion widget translation](./widget-by-id.md) - the `translate-*` functions this translator delegates to
- [Widget, CommonWidget and change events](./widget-component.md) - the `WidgetProps` union that `toWidgetProps` produces
- [FilterWidget](./filter-widget.md) - consumer of `filterWidgetData`
- [Widget keys, abilities and descriptors](./widget-identity.md) - Fusion-type mapping and official plugin descriptors
- [Dashboard model](../sdk-ui-dashboarding/dashboard-model.md) - the dashboard-level counterpart and `widgetsOptions`, which hold what the widget model does not
- [Dashboard model reducer](../sdk-ui-dashboarding/dashboard-model-reducer.md) - `ADD_WIDGET` write path that calls `toWidgetDto`
- [Jump to dashboard](../sdk-ui-dashboarding/jump-to-dashboard.md) - consumer of `jtdConfig`
