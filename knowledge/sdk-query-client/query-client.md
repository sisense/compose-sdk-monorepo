---
type: Module
title: DimensionalQueryClient
description: The QueryClient contract and its default implementation, which validates query descriptions and runs regular, count-rows, CSV and pivot queries as cancellable tasks.
resource: packages/sdk-query-client/src
tags: [sdk-query-client, module, query, public-api]
---

# Purpose

`DimensionalQueryClient` is the single object every UI package uses to talk to a Sisense instance for data: it turns a dimensional `QueryDescription` (attributes, measures, filters, highlights built with `@sisense/sdk-data`) into a running query, and reads data source metadata. Reach for the `QueryClient` interface when typing a dependency, and for the class when wiring an application.

# Entry point

| What                                      | Where                                                                                                                                                                                                      |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Interface                                 | `QueryClient` — packages/sdk-query-client/src/interfaces.ts#QueryClient                                                                                                                                    |
| Class                                     | `DimensionalQueryClient` — packages/sdk-query-client/src/query-client.ts#DimensionalQueryClient                                                                                                            |
| Validators (exported)                     | `validateQueryDescription`, `validatePivotQueryDescription` — packages/sdk-query-client/src/query-client.ts#validateQueryDescription, `#validatePivotQueryDescription`                                     |
| Constant (`@internal`, not in the barrel) | `QUERY_DEFAULT_LIMIT` — packages/sdk-query-client/src/query-client.ts#QUERY_DEFAULT_LIMIT                                                                                                                  |
| Public types                              | packages/sdk-query-client/src/types.ts#QueryDescription, `#PivotQueryDescription`, `#QueryExecutionConfig`, `#QueryExecutionConfigInternal`, `#JaqlQueryPayload`, `#QueryOptions`, `#ExecutingQueryResult` |
| Barrel                                    | packages/sdk-query-client/src/index.ts#DimensionalQueryClient (re-exports `interfaces.ts`, `types.ts` wholesale)                                                                                           |

# Contract

Constructor — `new DimensionalQueryClient(httpClient, pivotQueryClient?, shouldSkipHighlightsWithoutAttributes?)`:

- `httpClient: HttpClient` from `@sisense/sdk-rest-client`; validated synchronously (throws `errors.missingHttpClient` / `errors.missingPostMethod`). Exception: with no `httpClient` and no `pivotQueryClient`, the default argument reads `httpClient.url` before validation runs, so the constructor throws a `TypeError` instead.
- `pivotQueryClient` defaults to `new PivotQueryClient(httpClient.url, httpClient.auth)`.
- `shouldSkipHighlightsWithoutAttributes` defaults to `false`; copied into every task's `QueryExecutionConfigInternal`.

Query methods — each returns `{ resultPromise, cancel(reason?) }` and never throws:

| Method                  | Passport type                        | Task-manager flow           | `resultPromise` resolves to |
| ----------------------- | ------------------------------------ | --------------------------- | --------------------------- |
| `executeQuery`          | `'SEND_JAQL_QUERY'`                  | `executeQuerySending`       | `QueryResultData`           |
| `executeCountRowsQuery` | `'SEND_COUNT_ROWS_QUERY'`            | `executeCountRowsSending`   | `number`                    |
| `executeCsvQuery`       | `'SEND_DOWNLOAD_CSV_QUERY'`          | `executeDownloadCsvSending` | `Blob`                      |
| `executePivotQuery`     | `'SEND_JAQL_QUERY'` (pivot passport) | `executePivotQuerySending`  | `PivotQueryResultData`      |

Metadata methods: `getDataSourceFields(dataSource, count = 9999, offset = 0)` and `getDataSourceList()` resolve `[]` when the server returns no body; `getDataSourceSchema(name)` resolves `undefined`. All three delegate straight to the dispatcher ([query-api-dispatcher.md](./query-api-dispatcher.md)), bypassing the task manager — they are not cancellable.

Validation translation keys (namespace `sdkQueryClient`, see [translation-and-errors.md](./translation-and-errors.md)):

```text
errors.invalidCountNegative   validateQueryDescription, validatePivotQueryDescription
errors.invalidOffset          validateQueryDescription, validatePivotQueryDescription
errors.noDimensionsOrMeasures validateQueryDescription, validatePivotQueryDescription
errors.invalidAttribute       validateQueryDescription only
errors.invalidMeasure         validateQueryDescription only
errors.invalidFilter          validateQueryDescription, validatePivotQueryDescription
errors.invalidHighlight       validateQueryDescription, validatePivotQueryDescription
errors.missingHttpClient      constructor
errors.missingPostMethod      constructor
```

Plain-`Error` rejections when a flow succeeds with `undefined`, verbatim:

```text
Query succeeded without a result
Count rows query succeeded without a result
CSV query succeeded without a result
Pivot query succeeded without a result
```

`QueryExecutionConfig.onBeforeQuery` — sync or async `(jaql: JaqlQueryPayload) => JaqlQueryPayload | Promise<JaqlQueryPayload>`; its return value is what gets sent. `QueryExecutionConfigInternal` adds `shouldSkipHighlightsWithoutAttributes: boolean`, which callers never set per query. `JaqlQueryPayload = QueryOptions & { filterRelations?, metadata }`; `QueryOptions` carries `datasource` (lower-case, as the JAQL API expects), `by`, `queryGuid`, paging, `ungroup`, and pivot-only `dashboard`/`widget`/`format`/`grandTotals`.

# How it connects

- Owns one `QueryApiDispatcher` (HTTP) and one `QueryTaskManager` per instance; every query method builds a passport and hands it to a flow ([query-task-manager.md](./query-task-manager.md)).
- sdk-ui builds the client in packages/sdk-ui/src/infra/app/client-application.ts#createClientApplication and packages/sdk-ui/src/infra/client/client-bootstrap.ts#createClientApplicationFromBootstrap, passing the app's `PivotQueryClient` (packages/sdk-ui/src/infra/app/pivot-query-client.ts#createPivotQueryClient). `createClientApplication` (the standalone provider) makes a new pivot client for every application it builds, over either transport. The shared-client provider and `withRequestHeaders` keep one: over a WebSocket the bootstrap's client; over HTTP (`pivotQueryTransport: 'http'`) one client per provider (packages/sdk-ui/src/infra/app/use-http-pivot-query-client.ts#useHttpPivotQueryClient) that outlives the applications the provider rebuilds and sends each query through the `HttpClient` of the application rendered last, because a pivot table does not reload for a new pivot client; packages/sdk-ui/src/infra/contexts/sisense-context/request-headers-provider.tsx#withRequestHeaders builds a second one over a header-wrapping `HttpClient`, with the provider's own pivot client over HTTP.
- All sdk-ui query execution funnels through packages/sdk-ui/src/domains/query-execution/core/execute-query.ts#executeQuery, `#executeRowCountQuery`, `#executeCsvQuery`, `#startPivotQuery` (Angular and Vue reach it through `sdk-ui-preact`).
- sdk-cli constructs it without a pivot client in packages/sdk-cli/src/commands/helpers.ts#createDataModel and uses only the metadata methods (`#retrieveDataSource`, `#retrieveDataFields`).

# Invariants and traps

1. Validation runs inside the `new Promise` executor, so an invalid description rejects `resultPromise` instead of throwing; callers must handle the rejection. No task is started for an invalid description.
2. `count && count < 0` — `count: 0` and `offset: 0` pass validation; there is no upper bound, so a `count` above `QUERY_DEFAULT_LIMIT` is accepted (tested for CSV).
3. `validatePivotQueryDescription` does not type-check rows, columns or measures (they may be `PivotAttribute` / `PivotMeasure` wrappers); only filters and highlights are checked.
4. Any element with `skipValidation: true` bypasses its `MetadataTypes.is*` check — the escape hatch for hand-built JAQL elements.
5. `QUERY_DEFAULT_LIMIT` (20000) is not exported from the package barrel; sdk-ui keeps its own copy in packages/sdk-ui/src/shared/const.ts#QUERY_DEFAULT_LIMIT. Change both together. Inside this package it is only the pivot page size.
6. `cancel` falls back to the reason `'Unspecified reason'`; the rejection message embeds the reason (`Task was canceled due to: "<reason>"`, from `@sisense/task-manager`).
7. No caller in the repo passes `shouldSkipHighlightsWithoutAttributes`; it is client-wide, not per query. See [highlights.md](./highlights.md).
8. Each `DimensionalQueryClient` owns its task manager and therefore its own calculated-dimension parse cache; constructing a client per render defeats the cache ([calculated-dimension-datatypes.md](./calculated-dimension-datatypes.md)).

# Related

- [overview.md](./overview.md) - package map
- [query-task-manager.md](./query-task-manager.md) - flows, steps and cancellation behind every query method
- [jaql-payload.md](./jaql-payload.md) - how a `QueryDescription` becomes a `JaqlQueryPayload`
- [query-result.md](./query-result.md) - how the JAQL response becomes `QueryResultData`
- [query-api-dispatcher.md](./query-api-dispatcher.md) - HTTP endpoints behind the metadata methods
- [translation-and-errors.md](./translation-and-errors.md) - the `errors.*` dictionary
- [../sdk-data/core-elements.md](../sdk-data/core-elements.md) - `skipValidation` and `MetadataTypes`
- [../sdk-data/filters.md](../sdk-data/filters.md) - filters and highlights passed in the description
