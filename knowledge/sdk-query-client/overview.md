---
type: Package
title: sdk-query-client overview
description: Map of @sisense/sdk-query-client — the layer that turns a dimensional query description into a JAQL request, runs it against a Sisense instance and shapes the response.
resource: packages/sdk-query-client
tags: [sdk-query-client, overview, query-execution, jaql]
---

# Purpose

`@sisense/sdk-query-client` executes dimensional queries: it takes a `QueryDescription` built
from sdk-data elements, builds the JAQL payload, sends it over the REST client (or, for pivot
queries, over `@sisense/sdk-pivot-query-client`), and returns cancellable result promises. It
also reads data source metadata (list, fields, schema). sdk-ui and sdk-cli are its consumers.

# Entry point

| What        | Where                                                                                                                                                   |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Main barrel | `packages/sdk-query-client/src/index.ts` — `DimensionalQueryClient`, validators, payload builders, `src/types.ts`, `src/interfaces.ts`, i18n namespace  |
| Thin entry  | `@sisense/sdk-query-client/dispatcher` — `packages/sdk-query-client/src/dispatcher.ts#QueryApiDispatcher`, without the query client or the pivot client |
| Side effect | `import './translation/initialize-i18n.js'` — first line of `packages/sdk-query-client/src/index.ts`                                                    |
| Client      | `packages/sdk-query-client/src/query-client.ts#DimensionalQueryClient`                                                                                  |
| Build       | `tsc --build tsconfig.build.json` (not Vite) — `packages/sdk-query-client/package.json`                                                                 |

Workspace dependencies: `sdk-common`, `sdk-data`, `sdk-rest-client`, `sdk-pivot-query-client`
(see [architecture](../architecture/overview.md)); task orchestration comes from the external
`@sisense/task-manager`.

# Module map

| Concept doc                                                                     | Source                                                     | What it covers                                                      |
| ------------------------------------------------------------------------------- | ---------------------------------------------------------- | ------------------------------------------------------------------- |
| [DimensionalQueryClient](./query-client.md)                                     | `src/query-client.ts`, `src/interfaces.ts`, `src/types.ts` | `QueryClient` interface, descriptions, validation, `onBeforeQuery`  |
| [Query task manager](./query-task-manager.md)                                   | `src/query-task-manager`                                   | Four task flows, passports, cancellation, response validation       |
| [Query API dispatcher](./query-api-dispatcher.md)                               | `src/query-api-dispatcher`, `src/dispatcher.ts`            | Every REST endpoint, field search, the `./dispatcher` entry         |
| [JAQL payload building](./jaql-payload.md)                                      | `src/jaql/get-jaql-query-payload.ts`, `src/jaql/pivot`     | Description to `metadata` and options, pivot sort and `measurePath` |
| [Highlights](./highlights.md)                                                   | `src/jaql/metadata`, `src/query-result`                    | Highlight filter to `jaql.in.selected` to per-row `blur`            |
| [Calculated-dimension datatype enrichment](./calculated-dimension-datatypes.md) | `src/jaql/enrich-*`, `src/jaql/calculated-dimension-*`     | Server-parsed datatypes for calculated-dimension filters, cache     |
| [Query result shaping](./query-result.md)                                       | `src/query-result`                                         | Response to `QueryResultData`, column typing                        |
| [i18n & translatable errors](./translation-and-errors.md)                       | `src/translation`                                          | `'sdkQueryClient'` namespace, keys, `TranslatableError`             |

# Request lifecycle

```text
DimensionalQueryClient.executeQuery(description, config)
  → validateQueryDescription                        (inside the promise; rejects, never throws)
  → QueryTaskManager.executeQuerySending flow
      PREPARE_JAQL_PAYLOAD: getJaqlQueryPayload → enrichCalculatedDimensionDatatypes → onBeforeQuery
      SEND_JAQL_QUERY:      QueryApiDispatcher.sendJaqlRequest → validateJaqlResponse
                            → getDataFromQueryResult (columns, rows, blur)
  → { resultPromise, cancel }
```

Count-rows, CSV and pivot follow the same shape with their own send step; pivot sends through
`PivotQueryClient` instead of REST ([task manager](./query-task-manager.md)).

# Cross-cutting invariants

1. **The query methods never throw.** Validation and every failure, a cancel included, arrive as
   a `resultPromise` rejection. See [query client](./query-client.md).
2. **One prepare order on all four paths:** build payload, enrich calculated-dimension datatypes
   in place, then `onBeforeQuery`, which sees the enriched payload and returns what is sent. See
   [task manager](./query-task-manager.md) and [CD datatypes](./calculated-dimension-datatypes.md).
3. **Every payload gets a fresh `queryGuid`** (`uuid()`), so anything that keys on a payload must
   blank it first (sdk-ui's query cache does). The REST cancel posts the `queryGuid` of the
   payload actually sent (after `onBeforeQuery`), recorded per task at send time; pivot cancel
   only aborts the socket request. See [JAQL payload](./jaql-payload.md) and [task manager](./query-task-manager.md).
4. **Payload builders mutate their inputs:** `applyHighlightFilters` clears `filter.isScope` on the
   caller's filter and `normalizeLastRowSorting` moves a sort onto the target measure in place.
   Do not reuse the passed objects as if untouched. See [highlights](./highlights.md).
5. **Highlights without a matching dimension become scope filters** unless the client was built
   with `shouldSkipHighlightsWithoutAttributes`; sdk-ui and sdk-cli do not pass it. See
   [highlights](./highlights.md).
6. **`QueryApiDispatcher` is the only place that builds REST URLs,** and it must not import
   `query-client.ts` or `@sisense/sdk-pivot-query-client`, or the `./dispatcher` entry stops
   being thin. See [dispatcher](./query-api-dispatcher.md).
7. **Viewer-safe calls only:** data sources are looked up in the `sharedWith=r,w` list rather than
   by title, and the formula parse endpoint is called only for a calculated dimension used as a
   filter or highlight. See [dispatcher](./query-api-dispatcher.md) and
   [CD datatypes](./calculated-dimension-datatypes.md).
8. **One client, one cache:** each `DimensionalQueryClient` owns one `QueryTaskManager` and one
   calculated-dimension parse cache; sdk-ui's request-headers provider builds a second client and
   so a second cache.
9. **Result column types come from the queried element** (sdk-data `isDateMeasure` and friends),
   never from the response `datatype`. See [query result](./query-result.md) and
   [measures](../sdk-data/measures.md).
10. **`QUERY_DEFAULT_LIMIT` is duplicated** in `packages/sdk-ui/src/shared/const.ts#QUERY_DEFAULT_LIMIT`;
    change both together.

# Related

- [Architecture overview](../architecture/overview.md) - layer position of this package.
- [sdk-data overview](../sdk-data/overview.md) - the elements a query description is made of.
- [Filters & filterFactory](../sdk-data/filters.md) - filter `jaql()` that the payload embeds.
