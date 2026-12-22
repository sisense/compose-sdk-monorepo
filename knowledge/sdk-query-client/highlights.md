---
type: Module
title: Highlights
description: How highlight filters are embedded into query dimensions as JAQL `in.selected` and how the server's `selected` flags come back as per-row `blur` on result cells.
resource: packages/sdk-query-client/src
tags: [sdk-query-client, module, highlights, jaql]
---

# Purpose

A highlight is a filter that does not remove rows: the query returns every member and marks the matching ones, so a chart can dim the rest. sdk-query-client owns both halves — embedding highlights into the payload and turning the response's `selected` flags into `blur` on result cells. Reach for it when a highlight does not dim, dims everything, or narrows the data instead.

# Entry point

| What                      | Where                                                                                                                     |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Split highlights          | `matchHighlightsWithAttributes` — packages/sdk-query-client/src/jaql/metadata/highlights.ts#matchHighlightsWithAttributes |
| Embed into a dimension    | `applyHighlightFilters` — packages/sdk-query-client/src/jaql/metadata/highlights.ts#applyHighlightFilters                 |
| Dimension identity        | `getMetadataItemId` — packages/sdk-query-client/src/jaql/metadata/highlights.ts#getMetadataItemId                         |
| Match predicate (private) | `isHighlightOfMetadataItem` — packages/sdk-query-client/src/jaql/metadata/highlights.ts#isHighlightOfMetadataItem         |
| Payload call site         | `prepareFilterMetadata` — packages/sdk-query-client/src/jaql/get-jaql-query-payload.ts#prepareFilterMetadata              |
| Result side               | `setCellsBlur` — packages/sdk-query-client/src/query-result/get-data-from-query-result.ts#setCellsBlur                    |
| Skip flag                 | `shouldSkipHighlightsWithoutAttributes` — packages/sdk-query-client/src/types.ts#QueryExecutionConfigInternal             |

# Contract

A matched highlight becomes the dimension's `jaql.in` (packages/sdk-query-client/src/jaql/metadata/highlights.ts#applyHighlightFilters):

```ts
metadataItem.jaql.in = {
  selected: filter.jaql(),
};
```

`selected` holds the whole filter metadata item (`{ jaql: { ..., filter: {...} } }`), not just its `filter`.

Identity (`getMetadataItemId`): `` `${dim ?? formula}` `` then `_<level || dateTimeLevel>` and `_<bucket>` when present, compared with `filter.attribute.id`. Two calculated dimensions also match when `getJaqlElementCompareId(item.jaql) === getAttributeCompareId(filter.attribute)` — formula with resolved context keys, plus level ([filter relations](../sdk-data/filter-relations.md), invariant 8).

Unmatched highlights (no query dimension for their attribute):

| `shouldSkipHighlightsWithoutAttributes` | Result                                         |
| --------------------------------------- | ---------------------------------------------- |
| `false` (default)                       | sent as regular filters — they narrow the data |
| `true`                                  | dropped, with a `console.warn`                 |

```ts
`The following highlight filters were not applied due to missing attributes: [${...}].`
```

Result side (`setCellsBlur`): a column is "highlight-enabled" when any of its cells has a `selected` key. Each row gets one `blur` value, copied to every cell:

- no highlight-enabled column → `blur` key absent (neutral);
- otherwise `blur = true` when any highlight-enabled column's cell is not `selected`, else `false`.

# How it connects

End to end:

1. sdk-ui sets `isScope = true` on every filter and highlight (packages/sdk-ui/src/domains/query-execution/core/execute-query.ts#prepareQueryParams, `#startPivotQuery`) and passes them as `QueryDescription.highlights`.
2. `DimensionalQueryClient` (packages/sdk-query-client/src/query-client.ts#DimensionalQueryClient) validates each highlight with `MetadataTypes.isFilter` (`errors.invalidHighlight`) and stamps its constructor flag into the execution config. sdk-ui and sdk-cli construct it without the flag, so production runs with `false`. See [query client](./query-client.md).
3. `prepareFilterMetadata` splits highlights, embeds matched ones into the attribute items (regular and pivot rows/columns alike), and appends or drops the unmatched ones. See [JAQL payload](./jaql-payload.md).
4. The server returns all members; cells of a highlighted dimension carry `selected: true` on matching rows.
5. `getDataFromQueryResult` (packages/sdk-query-client/src/query-result/get-data-from-query-result.ts#getDataFromQueryResult) → `#prepareResultAsColsAndRows` → `setCellsBlur` emits `Cell.blur`. See [query result](./query-result.md).
6. sdk-ui chart processing keeps a group blurred if any of its rows is (`packages/sdk-ui/src/domains/visualizations/core/chart-data-processor/table-processor.ts#_getAggregatedValues`).

Pivot queries take steps 1–3 only: their response goes to the pivot client and never passes through `setCellsBlur`.

# Invariants and traps

1. `applyHighlightFilters` mutates both inputs: it writes `metadataItem.jaql.in` and sets the caller's `filter.isScope = false`. Clearing scope keeps `panel: 'scope'` out of the embedded `selected` item; the same Filter instance stays mutated after the query.
2. An unmatched highlight sent as a filter (skip = `false`) keeps `isScope = true`, so it goes out as a `panel: 'scope'` filter and narrows the result — it does not highlight.
3. Include-all highlights (`isIncludeAllMembersFilter`, i.e. empty members in include or exclude mode) are dropped from both buckets — never embedded, never sent as filters, never warned about. A disabled highlight still counts as matched but `applyHighlightFilters` does not embed it.
4. Matching is level-sensitive: a highlight on `Years` does not match the same date dimension at `Months` (different `getMetadataItemId`), so it falls into the unmatched bucket.
5. A calculated dimension has no `dim`; its id is its `formula`. Fusion gives each copy random context keys, so the compare-id fallback is what matches a dashboard highlight to a widget's own copy. Keep the plain id check next to it: a context entry that is a calculated measure keeps its key in raw JAQL, so compare ids of one copy can differ.
6. Only the first highlight that matches a dimension is embedded (`find`); a second highlight on the same dimension is silently ignored.
7. Blur is per row, not per cell: with two highlighted columns, a row is unblurred only when both cells are `selected`. A highlight matching no member yields no `selected` keys anywhere, so every row is neutral rather than blurred.
8. `setCellsBlur` reads `rows[0]` to size the column scan; an empty result returns `[]`.

# Related

- [jaql-payload.md](./jaql-payload.md) - the payload builders that call these helpers
- [query-result.md](./query-result.md) - the rest of response conversion
- [query-client.md](./query-client.md) - where the skip flag is configured
- [calculated-dimension-datatypes.md](./calculated-dimension-datatypes.md) - datatype enrichment also reaches `jaql.in.selected`
- [overview.md](./overview.md) - package map
- [../sdk-data/filter-relations.md](../sdk-data/filter-relations.md) - `getJaqlElementCompareId` / `getAttributeCompareId`
- [../sdk-data/filters.md](../sdk-data/filters.md) - `isIncludeAllMembersFilter`, `isScope`
