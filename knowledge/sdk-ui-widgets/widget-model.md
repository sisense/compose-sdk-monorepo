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

| What                                                                                 | Where                                                 | API level                                                |
| ------------------------------------------------------------------------------------ | ----------------------------------------------------- | -------------------------------------------------------- |
| Type `WidgetModel`, type `WidgetDataOptions`                                         | `widget-model.ts:43`, `:31`                           | public (`public-api/public.ts:211-212`)                  |
| Guard `isWidgetModel` (truthy `oid` and `widgetType`)                                | `widget-model.ts:185`                                 | not exported from the package                            |
| `getWidgetModel(httpClient, dashboardOid, widgetOid, themeSettings?, appSettings?)`  | `get-widget-model.ts:23`                              | @internal (`modules/internal/public-api/internal.ts:26`) |
| Hook `useGetWidgetModel` (tracked)                                                   | `use-get-widget-model.ts:224`                         | public (`public.ts:210`)                                 |
| Hook `useGetWidgetModelInternal` (untracked)                                         | `use-get-widget-model.ts:231`                         | not exported                                             |
| Types `GetWidgetModelParams`, `WidgetModelState` (+ `Loading` / `Error` / `Success`) | `use-get-widget-model.ts:21`, `:37`                   | public (`public.ts:213-217`)                             |
| Namespace `widgetModelTranslator`                                                    | `index.ts:4`; re-exported `public.ts:322`             | public namespace; members tagged individually (below)    |
| Tabber processing `processTabberWidget`                                              | `widget-model-translator/process-tabber-widget.ts:19` | not exported                                             |
| Model → DTO panels (`to*Panels`)                                                     | `widget-model-translator/to-widget-dto-panels.ts`     | not exported                                             |
| `isWidgetDesignEnabled(appSettings?)`                                                | `widget-model-translator/utils.ts:10`                 | not exported                                             |

### `widgetModelTranslator` members

All in `widget-model-translator/widget-model-translator.ts`. Untagged members are public through the namespace.

| Function                                                                                                                                                 | Line                                                 | Direction                                                   | Level                   | Throws when                                               |
| -------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- | ----------------------------------------------------------- | ----------------------- | --------------------------------------------------------- |
| `toExecuteQueryParams`                                                                                                                                   | `:207`                                               | model → `ExecuteQueryParams`                                | public                  | pivot                                                     |
| `toExecutePivotQueryParams`                                                                                                                              | `:261`                                               | model → `ExecutePivotQueryParams`                           | public                  | not pivot                                                 |
| `toChartProps`                                                                                                                                           | `:295`                                               | model → `ChartProps`                                        | public                  | pivot, text, narrative                                    |
| `toTableProps`                                                                                                                                           | `:336`                                               | model → `TableProps`                                        | public                  | not a table                                               |
| `toPivotTableProps`                                                                                                                                      | `:362`                                               | model → `PivotTableProps`                                   | public                  | not pivot                                                 |
| `toChartWidgetProps`                                                                                                                                     | `:387`                                               | model → `ChartWidgetProps`                                  | public                  | pivot, text, narrative                                    |
| `toPivotTableWidgetProps`                                                                                                                                | `:425`                                               | model → `PivotTableWidgetProps`                             | public                  | not pivot                                                 |
| `toTextWidgetProps`                                                                                                                                      | `:456`                                               | model → `TextWidgetProps`                                   | public                  | not text                                                  |
| `toNarrativeWidgetProps`                                                                                                                                 | `:473`                                               | model → `NarrativeWidgetProps`                              | @internal               | not narrative                                             |
| `toCustomWidgetProps`                                                                                                                                    | `:490`                                               | model → `CustomWidgetProps`                                 | @internal               | not custom                                                |
| `toCommonWidgetProps`                                                                                                                                    | `:515`                                               | model → `CommonWidgetProps` (dispatch by `widgetType`)      | @internal               | as the delegate                                           |
| `toWidgetProps`                                                                                                                                          | `:908`                                               | model → `WidgetProps` (`toCommonWidgetProps` + `id: oid`)   | public                  | as the delegate                                           |
| `toJtdConfig`                                                                                                                                            | `:933`                                               | model → `jtdConfig ?? null`                                 | @sisenseInternal @alpha | never                                                     |
| `fromWidgetDto(dto, themeSettings?, appSettings?)`                                                                                                       | `:1297`                                              | DTO → model                                                 | @internal               | unknown official plugin type                              |
| `fromChartWidgetProps`, `fromPivotTableWidgetProps`, `fromTextWidgetProps`, `fromNarrativeWidgetProps`, `fromFilterWidgetProps`, `fromCustomWidgetProps` | `:1330`, `:1348`, `:1368`, `:1385`, `:1407`, `:1465` | props → model                                               | @internal               | never                                                     |
| `fromWidgetProps`                                                                                                                                        | `:1483`                                              | `WidgetProps` → model, `oid` = `props.id` (`withOid :1366`) | @internal               | no props guard matches                                    |
| `toWidgetDto(model, dataSource?, themeSettings?, appSettings?)`                                                                                          | `:1524`                                              | model → DTO                                                 | @sisenseInternal        | incomplete data source, missing or unsupported chart type |

## Contract

REST call behind `getWidgetModel` (`packages/sdk-ui/src/infra/api/rest-api.ts:164-170`), reached through `fetchWidgetDtoModel` (`packages/sdk-ui/src/domains/widgets/components/widget-by-id/use-fetch-widget-dto-model.ts:20`):

```text
GET api/v1/dashboards/${dashboardOid}/widgets/${widgetOid}?${queryParams}
```

Any HTTP failure, and an empty response (`get-widget-model.ts:36-38`), surface as `errors.widgetByIdInvalidIdentifier`. The hook returns a union discriminated on `status` with the model under `widget` (`use-get-widget-model.ts:37-60`, `:278-284`).

Error i18n keys thrown by the translator (`widget-model-translator.ts:1763-1793` and inline):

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

`fromWidgetDto` pipeline (`:1297-1321`): `attachDataSourceToPanels` → `categorizeWidget` (`:974`) → `processWidgetByCategory` (`:1135`) → `buildWidgetModel` (`:1208`).

| Category             | Rule                                                                                   | Result                                                                                                                |
| -------------------- | -------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `official-custom`    | `isSupportedPluginFusionWidget(dto.type)`; only `'WidgetsTabber'` is handled (`:1056`) | `processTabberWidget`: `widgetType 'custom'`, `customWidgetType 'tabber-buttons'`, `customOptions` from the DTO style |
| `standard`           | `isSupportedWidgetType(dto.type)`                                                      | `extractDataOptions` + `extractStyleOptions` (see [WidgetById](./widget-by-id.md)), `customWidgetType ''`             |
| `unsupported-custom` | everything else                                                                        | `widgetType 'custom'`, `customWidgetType` = the DTO `type` as written, panels through `createDataOptionsFromPanels`   |

DTO `subtype` written by `toWidgetDto` when the model's `styleOptions.subtype` is empty (`:1407-1563`); the ones marked `always` ignore the model:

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

Panels (`to-widget-dto-panels.ts`): one exported `to<Type>Panels` per chart type plus `toPivotTablePanels :427`, `toCustomWidgetPanels :1052`, `toFilterWidgetPanels :1074`. Cartesian panels are `x-axis` (line, area) or `categories` (bar, column, polar), then `values`, `break by` (`:92-115`); pivot is `rows`, `columns`, `values` (`:441-443`); filter is one `dimension` panel (`:1079`). A pivot's `field` is numbered across those three panels, Fusion's order, by the exported `withPivotFieldNumbering :544`, which also re-points `jaql.sortDetails.field` and the `measurePath` keys of every item it numbered before — an item arriving without a `field`, as the saved-panels overlay restores a disabled one, counts in Fusion's own numbering and keeps its saved reference — the old-to-new map is keyed from those same items, so two items never claim one key; the write path runs it again over the merged panels (see [dashboard model](../sdk-ui-dashboarding/dashboard-model.md), invariant 6). A row sorted by a value writes `sortDetails` on the target value item when it is the last row and on the row itself otherwise, as Fusion and `normalizeLastRowSorting` (sdk-query-client) do; a row sorted by itself writes `sortDetails` pointing at its own `field`. `toWidgetDto` always appends a `filters` panel built from `model.filters` (`widget-model-translator.ts:1715-1719`).

## How it connects

- Dashboard model: `dashboardModelTranslator.fromDashboardDto` maps every widget through `fromWidgetDto` and `toDashboardProps` through `toWidgetProps` (`packages/sdk-ui/src/domains/dashboarding/dashboard-model/dashboard-model-translator.ts:104`, `:49`) — see [Dashboard model](../sdk-ui-dashboarding/dashboard-model.md).
- Persistence: `createDashboardPersistenceManager.addWidget` calls `fromWidgetProps` then `toWidgetProps` on the saved model (`packages/sdk-ui/src/domains/dashboarding/persistence/persistence-manager.ts:32`, `:44`); the persist middleware calls `toWidgetDto` and re-reads the server answer with `fromWidgetDto` (`dashboard-model/use-dashboard-model/dashboard-model-reducer/persist-dashboard-model-middleware.ts:354`, `:381`) — see [Persistence manager](../sdk-ui-dashboarding/persistence-manager.md).
- [WidgetById](./widget-by-id.md) does not fetch a single widget model: it loads the whole dashboard with `useGetDashboardModelInternal` (`components/widget-by-id/widget-by-id.tsx:119`) and takes the widget from that dashboard model. `useGetDashboardModelAndWidgetModel`, which calls `useGetWidgetModelInternal` (`components/widget-by-id/use-get-dashboard-model-and-widget-model.ts:30`), has no production caller.
- `executeQueryByWidgetId` uses `fromWidgetDto` + `toExecuteQueryParams` / `toExecutePivotQueryParams` (`packages/sdk-ui/src/domains/query-execution/hooks/use-execute-query-by-widget-id/use-execute-query-by-widget-id.ts:205`, `:270`, `:286`).
- The translator calls into `components/widget-by-id/translate-*` for every DTO ↔ options step and `jumpToDashboardConfigFromWidgetDto` for `jtdConfig` (`widget-model-translator.ts:1233`).

## Invariants and traps

1. `fromWidgetDto` never fills `highlights` (default `[]`, `:942-957`) and sets `config` only when the DTO has narration or a non-empty `aiContext` (`:1235-1250`). Header config, drilldown callbacks and dashboard-level options are not part of the model.
2. On read, `fromWidgetDto` uses `themeSettings` only for `palette.variantColors` (`:994`, `:1305`) and `appSettings` only for `serverFeatures.widgetDesignStyle.active`, default `true` (`utils.ts:10`). Callers that omit them (`persist-dashboard-model-middleware.ts:381`, `use-execute-query-by-widget-id.ts:205`) get palette-dependent data options computed with an empty palette. On write, `toWidgetDto` hands both to `withWidgetDesign` (`:1721-1726`), which builds the widget design from `themeSettings.widget` (`getDefaultThemeSettings()` when omitted) — but only when `appSettings` is passed and enables it: an omitted `appSettings` writes no design, the opposite of the read default (`components/widget-by-id/translate-widget-style-options/to-widget-dto-style.ts:447`).
3. `toWidgetProps` drops `jtdConfig`; read it with `toJtdConfig` (`:933`). For a filter widget it also drops `styleOptions.isAutoHeight`, so a filter never puts a dashboard row in auto-height mode (`:849-855`).
4. `fromChartWidgetProps`, `fromPivotTableWidgetProps` and `fromCustomWidgetProps` spread the whole props object over `DEFAULT_WIDGET_MODEL` (`:1331-1336`), so callbacks and `id` ride along on the model object; text, narrative and filter pick fields. Do not serialize a model built from props without going through `toWidgetDto`.
5. `toWidgetDto` throws `incompleteWidget` unless the data source has an `id` and, when not live, an `address` (`:1530-1534`); the persist middleware passes the dashboard's data source for a widget without its own (`persist-dashboard-model-middleware.ts:321-324`).
6. An unknown Fusion type round-trips as an opaque custom widget: read flattens `widgetDesign` into `styleOptions` and drops `narration` (`:1018-1028`); write passes `styleOptions` through as the DTO style (`:1581`). `customOptions` round-trip through the DTO `customOptions` bag, with category-specific options winning on read (`:1254-1257`, `:1756-1758`).
7. The tabber is the one official plugin: write re-encodes style and `customOptions` with `toTabberWidgetStyle` (`:1570-1578`); any other type that passes `isSupportedPluginFusionWidget` throws `errors.unsupportedWidgetType` (`:1060`). Adding an official plugin means adding a branch in both directions.
8. KPI `'target'` comparison: the `target` panel and the `kpi/goal` subtype both ask `isSerializableKpiTarget` (`to-widget-dto-panels.ts:895`, `widget-model-translator.ts:1663-1668`); a fixed number is written as a constant formula and reads back as a measure column, not a number (`to-widget-dto-panels.ts:917`).
9. `toWidgetDto` writes no style for `areamap` (`:1699-1702`) and hard-codes `content.textAlign: 'center'` for text widgets (`:1560`).
10. `toExecuteQueryParams` for a table adds `count = DEFAULT_TABLE_ROWS_PER_PAGE * PAGES_BATCH_SIZE + 1` and `ungroup`, which is `false` when a trend or forecast measure is present (`:221-225`).
11. `useGetWidgetModelInternal` reloads only when `dashboardOid` or `widgetOid` change, or when `enabled` turns on (`use-get-widget-model.ts:232-233`).
12. Filter widget `style.filterType` is normalized on read: legacy `'list'` and a `filter/` prefix map to the canonical type, unknown values to `'members'` (`:538-556`); write emits both `multiSelection` and the legacy `allowMultiselect` (`:791-793`).
13. A filter widget's dimensions: every `dimension` panel item is read under the per-dimension rule — a field the item carries under `filterWidget` (`PanelItem.filterWidget`, `FilterWidgetDtoItemSettings`, `components/widget-by-id/types.ts:390`, `:1057`) wins, any other is the widget style's (`readFilterWidgetItemStyle`, `:594`; whichever multi-select key an item carries sets both). The model's top-level filter fields are the first dimension's (`extractFilterWidgetData`, `:717`), and `filterWidgetData.dimensions` (`widget-model.ts:164`) is set — and so `FilterWidgetProps.dimensions` — for a widget with several items, or one item and `style.showTitle`; a widget with no item has none, so it keeps its empty state. An item's `rankBy: null` is "no measure" and does not read the style's, which is the first dimension's. On write every item carries its own settings (`toFilterWidgetDtoItemSettings`, `:809`, `rankBy` always written, `null` without a measure) and the style mirrors the first dimension (`toFilterWidgetDtoStyle`, `:786`), so a reader that knows only the style still sees a whole widget. `fromFilterWidgetProps` (`:1407`) derives the top-level fields from `dimensions[0]`, never the ignored top-level props, and saves a row given without `showTitleInViewMode` with `showTitle: true` — the header it reads as — so it is still a row once reloaded. A legacy widget (one item, no `showTitle`) writes no item settings.

## Related

- [WidgetById and Fusion widget translation](./widget-by-id.md) - the `translate-*` functions this translator delegates to
- [Widget, CommonWidget and change events](./widget-component.md) - the `WidgetProps` union that `toWidgetProps` produces
- [FilterWidget](./filter-widget.md) - consumer of `filterWidgetData`
- [Widget keys, abilities and descriptors](./widget-identity.md) - Fusion-type mapping and official plugin descriptors
- [Dashboard model](../sdk-ui-dashboarding/dashboard-model.md) - the dashboard-level counterpart and `widgetsOptions`, which hold what the widget model does not
- [Dashboard model reducer](../sdk-ui-dashboarding/dashboard-model-reducer.md) - `ADD_WIDGET` write path that calls `toWidgetDto`
- [Jump to dashboard](../sdk-ui-dashboarding/jump-to-dashboard.md) - consumer of `jtdConfig`
