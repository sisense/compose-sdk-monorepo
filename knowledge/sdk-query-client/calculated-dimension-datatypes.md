---
type: Module
title: Calculated-dimension datatype enrichment
description: Resolves and stamps the result `datatype` of calculated-dimension filters and highlights in a JAQL payload, via a cached call to the server's formula parse endpoint.
resource: packages/sdk-query-client/src
tags: [sdk-query-client, module, jaql, calculated-dimension, cache]
---

# Purpose

A calculated-dimension (CD) formula element has no `dim`, so the engine reads a filter's value type from the element's own `datatype`; without it the query fails. This module resolves that type from the server just before a payload is sent and caches the answer per client. Reach for it when touching CD filtering, highlights, or the pre-send payload step.

# Entry point

| What          | Where                                                                                                                                                                                                     |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Enricher      | `enrichCalculatedDimensionDatatypes` — packages/sdk-query-client/src/jaql/enrich-calculated-dimension-datatypes.ts#enrichCalculatedDimensionDatatypes                                                     |
| Selection     | `collectUnresolvedCalculatedDimensionJaqls`, `needsCalculatedDimensionDatatype` — same file, packages/sdk-query-client/src/jaql/enrich-calculated-dimension-datatypes.ts#needsCalculatedDimensionDatatype |
| Parser type   | `ParseCalculatedDimensionFn` — packages/sdk-query-client/src/jaql/enrich-calculated-dimension-datatypes.ts#ParseCalculatedDimensionFn                                                                     |
| Cache wrapper | `withCalculatedDimensionParseCache` — packages/sdk-query-client/src/jaql/calculated-dimension-datatype-cache.ts#withCalculatedDimensionParseCache                                                         |
| Cache size    | `DEFAULT_CALCULATED_DIMENSION_CACHE_SIZE` — packages/sdk-query-client/src/jaql/calculated-dimension-datatype-cache.ts#DEFAULT_CALCULATED_DIMENSION_CACHE_SIZE                                             |
| Wired in      | `QueryTaskManager` constructor + `enrichJaqlPayload` — packages/sdk-query-client/src/query-task-manager/query-task-manager.ts#enrichJaqlPayload                                                           |
| Server call   | `QueryApiDispatcher.parseCalculatedDimension` — packages/sdk-query-client/src/query-api-dispatcher/query-api-dispatcher.ts#parseCalculatedDimension                                                       |

# Contract

What gets a `datatype`. Each node qualifies on its own (when `jaql.type === CALCULATED_DIMENSION_JAQL_TYPE`, `jaql.formula !== undefined`, and `!jaql.datatype`):

| Metadata item shape                                                                            | Stamped nodes                                                          |
| ---------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| CD with top-level `jaql.filter` (a FILTER)                                                     | the item's `jaql`                                                      |
| CD dimension with embedded highlight `jaql.in.selected.jaql` carrying a `filter` (a HIGHLIGHT) | the dimension `jaql` **and** the embedded `jaql.in.selected.jaql`      |
| CD used purely as a dimension (no filter, no highlight)                                        | nothing — sent untyped, no parse call                                  |
| CD already carrying `datatype`                                                                 | not that node; an embedded highlight node without one is still stamped |
| Non-CD filter                                                                                  | nothing                                                                |

Resolution per distinct `{ formula, context }`:

```text
parseResponse.error            → throw TranslatableError('errors.calculatedDimensionFormulaInvalid', { message: parseResponse.message ?? '' })
parseResponse.dataType truthy  → that dataType
otherwise (valid, no type / no body) → 'text'
```

Cache (`withCalculatedDimensionParseCache(parse, maxSize = 500)`):

```text
key = [getDataSourceName(dataSource), formula, JSON.stringify(context)].join(' ')
```

- Stores the in-flight promise, so concurrent identical requests share one backend call.
- A resolved response is kept for the cache's lifetime — including a resolved `{ error, message }` response, so a broken dashboard filter parses once.
- A rejected request (network failure, 404 capability error) is deleted from the cache so the next query retries.
- At `maxSize`, the oldest inserted key is evicted (insertion order, not LRU; a hit does not refresh it).

# How it connects

- `QueryTaskManager` builds `this.parseCalculatedDimension = withCalculatedDimensionParseCache(queryApi.parseCalculatedDimension.bind(queryApi))` once per instance, i.e. one cache per `DimensionalQueryClient`, shared across widgets and re-renders.
- `enrichJaqlPayload` runs in every `PREPARE_JAQL_PAYLOAD` step — data, count-rows, CSV and pivot flows — after `getJaqlQueryPayload`/`getPivotJaqlQueryPayload` and before the `onBeforeQuery` hook. See [query-task-manager.md](./query-task-manager.md).
- Highlights are embedded as `jaql.in.selected` by the payload builder — see [jaql-payload.md](./jaql-payload.md) and [highlights.md](./highlights.md).
- A thrown error fails the task before the JAQL is sent (packages/sdk-query-client/src/query-client.calculated-dimension.test.ts pins "never sends the JAQL").
- `CALCULATED_DIMENSION_JAQL_TYPE` comes from `@sisense/sdk-data`.

# Invariants and traps

1. Never resolve a CD used only as a dimension: the parse endpoint needs data-designer permission and would fail the query for viewers.
2. Test formula presence with `!== undefined`, not truthiness: an empty formula must reach the parser so the server's invalid-formula error surfaces.
3. A highlight needs the datatype on the dimension element too — the engine reads it there, not only on the embedded selection.
4. The payload is mutated in place. This is safe only because `getJaqlQueryPayload`/`filter.jaql()` build fresh metadata per query; do not pass a shared or cached payload in.
5. Within one run, identical `{ formula, context }` pairs are deduplicated by a local map (keyed without the datasource); across runs, the cache key includes the datasource name. Keep the cache key covering every input that affects the result.
6. Keep caching resolved error responses and not caching rejections — the tests in packages/sdk-query-client/src/jaql/calculated-dimension-datatype-cache.test.ts encode both.
7. The `'text'` fallback mirrors the Sisense web app's behaviour for a valid formula with no reported type; do not change it to a throw.

# Related

- [query-task-manager.md](./query-task-manager.md) - the flows that call the enricher
- [query-api-dispatcher.md](./query-api-dispatcher.md) - the parse endpoint and its 404 mapping
- [jaql-payload.md](./jaql-payload.md) - builds the metadata this module stamps
- [highlights.md](./highlights.md) - `jaql.in.selected` embedding
- [translation-and-errors.md](./translation-and-errors.md) - `errors.calculatedDimension*` keys
