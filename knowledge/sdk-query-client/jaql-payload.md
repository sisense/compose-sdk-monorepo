---
type: Module
title: JAQL payload building
description: Builders that turn a QueryDescription or PivotQueryDescription into the JAQL payload (metadata items plus query options) sent to the server; highlight application and last-row sort normalization mutate their inputs.
resource: packages/sdk-query-client/src
tags: [sdk-query-client, module, jaql, pivot]
---

# Purpose

Converts the dimensional elements of a query (attributes, measures, filters, highlights, filter relations) into one flat JAQL `metadata` array plus the request options (`datasource`, `by`, `queryGuid`, paging, pivot options). Reach for it to see exactly what goes on the wire, or to build a JAQL payload outside query execution (cache keys, narrative, NLQ translation).

# Entry point

| What                         | Where                                                                                                                                                             |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Regular query payload        | `getJaqlQueryPayload` — packages/sdk-query-client/src/jaql/get-jaql-query-payload.ts#getJaqlQueryPayload                                                          |
| Pivot query payload          | `getPivotJaqlQueryPayload` — packages/sdk-query-client/src/jaql/get-jaql-query-payload.ts#getPivotJaqlQueryPayload                                                |
| Query options only           | `prepareQueryOptions` — packages/sdk-query-client/src/jaql/get-jaql-query-payload.ts#prepareQueryOptions                                                          |
| Pivot date-measure predicate | `isMeasureSentAsDatetime` — packages/sdk-query-client/src/jaql/get-jaql-query-payload.ts#isMeasureSentAsDatetime                                                  |
| Pivot field-index stats      | `getPivotMetadataStats` — packages/sdk-query-client/src/jaql/pivot/pivot-query-utils.ts#getPivotMetadataStats                                                     |
| Row sort options             | `preparePivotRowJaqlSortOptions`, `convertSortDirectionToJaqlSort` — packages/sdk-query-client/src/jaql/pivot/pivot-query-utils.ts#preparePivotRowJaqlSortOptions |
| Last-row sort relocation     | `normalizeLastRowSorting` — packages/sdk-query-client/src/jaql/pivot/pivot-query-utils.ts#normalizeLastRowSorting                                                 |
| Payload types                | `QueryOptions`, `JaqlQueryPayload` — packages/sdk-query-client/src/types.ts#JaqlQueryPayload                                                                      |
| Package barrel               | `getJaqlQueryPayload`, `getPivotJaqlQueryPayload`, `isMeasureSentAsDatetime` — packages/sdk-query-client/src/index.ts#getJaqlQueryPayload                         |

# Contract

Both builders take `(description, shouldSkipHighlightsWithoutAttributes: boolean)` and return `JaqlQueryPayload = QueryOptions & { filterRelations?; metadata }`. `metadata` order is fixed: attributes, then measures, then filters (pivot: rows, columns, measures, filters). `filterRelations` is copied to the top level only when set.

Regular options (packages/sdk-query-client/src/jaql/get-jaql-query-payload.ts#prepareQueryOptions):

```ts
    datasource: convertJaqlDataSource(dataSource),
    by: JAQL_BY_CSDK,
    queryGuid: uuid(),
    ...(includeUngroup ? { ungroup: true } : {}),
    ...(count ? { count } : {}),
    ...(offset ? { offset } : {}),
```

```ts
const JAQL_BY_CSDK = 'ComposeSDK';
```

Pivot options add (`#preparePivotQueryOptions`) — pivot never sends `ungroup`:

```ts
    dashboard: JAQL_BY_CSDK,
    widget: JAQL_BY_CSDK,
    format: 'pivot',
    ...{ grandTotals: { ...DEFAULT_PIVOT_GRAND_TOTALS, ...grandTotals } },
```

Pivot metadata items (`#jaqlPivotAttribute`, `#jaqlPivotMeasure`): each carries `panel` (`'rows'`, `'columns'`, `'measures'`) and `` field: { index, id: `${panel}-${index}` } ``, with `index` numbered globally across rows → columns → measures. A `PivotAttribute` adds `jaql.title` from `name` and `format: { subtotal: true }` from `includeSubTotals`. A `PivotMeasure` adds `jaql.subtotalAgg`, `format.databars`, and `format.color: { type: 'range' }` when `shouldRequestMinMax`.

Row sort (`preparePivotRowJaqlSortOptions`): `sort` is `'asc' | 'desc' | 'none'`; `sortDetails` is `{ dir, initialized: true, field }` plus `sortingLastDimension: true` on the last row. `field` is the row's own index for a by-dimension sort, and `rowsCount + columnsCount + valuesIndex` for a by-measure sort. `measurePath` is keyed `rowsCount + columnIndex` from `columnsMembersPath`.

# How it connects

- Execution: `QueryTaskManager` builds payloads in packages/sdk-query-client/src/query-task-manager/query-task-manager.ts#prepareJaqlPayload, `#prepareCountRowsJaqlPayload` (strips `count`/`offset` first) and `#preparePivotJaqlPayload`, then passes them through `#enrichJaqlPayload` ([calculated-dimension datatypes](./calculated-dimension-datatypes.md)) and the optional `onBeforeQuery` hook. See [query task manager](./query-task-manager.md).
- `shouldSkipHighlightsWithoutAttributes` comes from the `DimensionalQueryClient` constructor (packages/sdk-query-client/src/query-client.ts#DimensionalQueryClient), default `false`; see [highlights](./highlights.md).
- sdk-ui cache key: packages/sdk-ui/src/domains/query-execution/core/execute-query.ts#stringifyQueryPayload serializes the payload with `queryGuid: ''`.
- sdk-ui narrative: packages/sdk-ui/src/domains/narrative/core/build-narrative-request.ts#prepareNarrativeRequest (regular, skip = `true`, no highlights) and packages/sdk-ui/src/domains/narrative/core/widget-props-to-narrative-params.ts#convertPivotWidgetPropsToNarrativeRequest (pivot).
- sdk-ui NLQ: packages/sdk-ui/src/modules/analytics-composer/nlq-v3-translator/query/translate-query-to-jaql.ts#translateQueryToJaql.
- sdk-ui pivot table: packages/sdk-ui/src/domains/visualizations/components/pivot-table/hooks/use-get-pivot-table-query.ts#getPivotMeasure calls `isMeasureSentAsDatetime` to turn off data bars and totals for date measures.
- sdk-ui widget model writes the same sort layout back to Fusion: packages/sdk-ui/src/domains/widgets/widget-model/widget-model-translator/to-widget-dto-panels.ts#toPivotTablePanels ([widget model](../sdk-ui-widgets/widget-model.md)).
- Element JAQL comes from sdk-data `jaql()` methods ([core elements](../sdk-data/core-elements.md), [filters](../sdk-data/filters.md), [measures](../sdk-data/measures.md)).

# Invariants and traps

1. Every call generates a fresh `queryGuid` (uuid v4), so two payloads for the same query never compare equal. Anything that keys on a payload must blank `queryGuid` first, as `stringifyQueryPayload` does.
2. `count` and `offset` are omitted when `0` or unset — a truthiness check, not `!== undefined`. `ungroup` is sent only as `true`.
3. A filter whose JAQL has an empty or missing `filter` object is dropped from `metadata` (`#prepareFilterMetadata`). Include-all filters therefore never reach the server.
4. `instanceid: filter.config.guid` is stamped on filter items only when `filterRelations` is set; the relations tree references filters by that id ([filter relations](../sdk-data/filter-relations.md)). A filter whose `jaql()` returns an array gets it on every element.
5. Regular attributes use `jaql()`; pivot attributes and measures use the nested form `jaql(true)` and then wrap it with `panel`/`field`.
6. A pivot measure is sent with `datatype: 'datetime'` only when `isDateMeasure` holds, it is not a date part (`dateTimePart` set), and its own jaql already says `'datetime'`; everything else is sent as `'numeric'` (`#pivotMeasureDatatype`). For a datetime item, `subtotalAgg` is replaced with the measure's own min/max (`getDateMeasureAggregation`) and data bars and range colour are forced off. `isMeasureSentAsDatetime` is the single shared predicate — sdk-ui must not re-derive it ([measures](../sdk-data/measures.md)).
7. Only `rows` attributes carry sort; a `columns` attribute's sort and a `'sortNone'` direction are ignored.
8. `measurePath` appears only when `columnsMembersPath` is non-empty, or as `{}` for a by-measure sort on a non-last row with more than one row. A by-dimension sort or a by-measure sort on the last row must never carry it: the server then sorts by the wrong measure or drops the measure column (comments in `#preparePivotRowJaqlSortOptions`).
9. `normalizeLastRowSorting` mutates `metadata` in place: when the last row's `sortDetails.field` points at another item, `sort` and `sortDetails` move onto that item (the target measure) and are deleted from the row. It runs after filters are appended, so field indexes must stay rows → columns → measures.
10. `valuesIndex: undefined` yields `field: NaN` — callers must pass a real index.
11. Workaround: a measure whose `formula` contains `trend` or `forecast` has every `text` context entry with `agg: 'count'` re-typed to `numeric` (`#ensureNumericCountInContext`, on a `structuredClone`).
12. Highlights mutate inputs: see [highlights](./highlights.md), invariant 1.

# Related

- [highlights.md](./highlights.md) - how highlights land in `metadata` and come back as `blur`
- [calculated-dimension-datatypes.md](./calculated-dimension-datatypes.md) - post-build datatype enrichment
- [query-task-manager.md](./query-task-manager.md) - who builds, enriches and sends payloads
- [query-api-dispatcher.md](./query-api-dispatcher.md) - the HTTP endpoints payloads go to
- [overview.md](./overview.md) - package map
- [../sdk-data/filter-relations.md](../sdk-data/filter-relations.md) - `filterRelations` and `instanceid`
