---
type: Module
title: Query task manager
description: The AbstractTaskManager subclass that runs every query as a two-step prepare-then-send flow, validates responses and cancels in-flight requests.
resource: packages/sdk-query-client/src
tags: [sdk-query-client, module, query, cancellation]
---

# Purpose

`QueryTaskManager` is the execution engine behind `DimensionalQueryClient`: it builds the final JAQL payload, sends it (over REST, or over the pivot socket for pivot queries), validates the response, and owns cancellation. Edit it when adding a query kind, changing payload preparation order, or changing how a running query is stopped.

# Entry point

| What                                          | Where                                                                                                                    |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Class                                         | `QueryTaskManager` — query-task-manager.ts#QueryTaskManager (extends `AbstractTaskManager` from `@sisense/task-manager`) |
| Flows                                         | `#executeQuerySending`, `#executeCountRowsSending`, `#executeDownloadCsvSending`, `#executePivotQuerySending`            |
| Response helpers (exported, package-internal) | query-task-manager.ts#validateJaqlResponse, `#validateCountRowsResponse`, `#buildResultColumnsMetadata`                  |
| Passports                                     | query-task-passport.ts#QueryTaskPassport, `#PivotQueryTaskPassport`                                                      |
| Built by                                      | packages/sdk-query-client/src/query-client.ts#DimensionalQueryClient                                                     |

# Contract

Passports extend `TaskPassport`, whose constructor assigns `taskId = uuid v4`. Both carry `executionConfig: QueryExecutionConfigInternal` and a `type`:

```ts
type TaskType = 'SEND_JAQL_QUERY' | 'SEND_DOWNLOAD_CSV_QUERY' | 'SEND_COUNT_ROWS_QUERY';
```

`QueryTaskPassport` holds `queryDescription`; `PivotQueryTaskPassport` holds `pivotQueryDescription`. The `type` is informational — flow selection is by which `execute*Sending` the client calls.

Flows — each is `createFlow([prepareStep, sendStep])`; step names are verbatim:

| Flow                        | Step 1 (no-op cancel)                                  | Step 2                                         | Step 2 cancel              |
| --------------------------- | ------------------------------------------------------ | ---------------------------------------------- | -------------------------- |
| `executeQuerySending`       | `PREPARE_JAQL_PAYLOAD` → `prepareJaqlPayload`          | `SEND_JAQL_QUERY` → `sendJaqlQuery`            | `cancelDataRetrievalQuery` |
| `executeCountRowsSending`   | `PREPARE_JAQL_PAYLOAD` → `prepareCountRowsJaqlPayload` | `SEND_COUNT_ROWS_QUERY` → `sendCountRowsQuery` | `cancelDataRetrievalQuery` |
| `executeDownloadCsvSending` | `PREPARE_JAQL_PAYLOAD` → `prepareJaqlPayload`          | `SEND_DOWNLOAD_CSV_QUERY` → `sendCsvQuery`     | `cancelDataRetrievalQuery` |
| `executePivotQuerySending`  | `PREPARE_JAQL_PAYLOAD` → `preparePivotJaqlPayload`     | `SEND_JAQL_QUERY` → `sendPivotJaqlQuery`       | `cancelPivotJaqlQuery`     |

Payload preparation order (all three `prepare*` methods):

1. `getJaqlQueryPayload` / `getPivotJaqlQueryPayload` (with `shouldSkipHighlightsWithoutAttributes`) — [jaql-payload.md](./jaql-payload.md). Count-rows first sets `count` and `offset` to `undefined`.
2. `enrichJaqlPayload` → `enrichCalculatedDimensionDatatypes`, mutating the payload in place — [calculated-dimension-datatypes.md](./calculated-dimension-datatypes.md).
3. `executionConfig.onBeforeQuery(payload)`, if set; its return value replaces the payload.

Response handling:

- `sendJaqlQuery`: `validateJaqlResponse`, then `getDataFromQueryResult(response, buildResultColumnsMetadata(queryDescription, response.headers))` — [query-result.md](./query-result.md).
- `sendCountRowsQuery`: `validateCountRowsResponse`, resolves `countRows`.
- `sendCsvQuery`: resolves the raw response body, unvalidated.
- `sendPivotJaqlQuery`: `pivotQueryClient.queryData(payload, true, count ?? QUERY_DEFAULT_LIMIT, false, abortController.signal)` — paginated, no cache.

Errors thrown, verbatim:

```text
errors.noJaqlResponse            -> "No jaql response received from the server"
errors.invalidCountRowsResponse  -> "Invalid row count response received from the server."
```

A response with `error: true` throws a plain `Error` whose message is `[details, database].filter(Boolean).join(' ')`.

# How it connects

- `AbstractTaskManager.createFlow` wraps each run in a `Task`; a step that throws or rejects ends the task with `status: ERROR` instead of rejecting, so `DimensionalQueryClient` inspects `ExecutionResultStatus`, never `catch`.
- `AbstractTaskManager.cancel(taskId, reason)` cancels only the task's current step: it resolves that step with `TaskCanceledError(reason)` and then awaits the step's cancel function.
- REST sends and cancels go through `QueryApiDispatcher` (`sendJaqlRequest`, `sendCountRowsRequest`, `sendDownloadCsvRequest`, `sendCancelJaqlQueryRequest`) — [query-api-dispatcher.md](./query-api-dispatcher.md).
- Pivot sends go to `PivotQueryClient.queryData` in packages/sdk-pivot-query-client/src/pivot-query-client.ts#queryData, which aborting the signal cancels on the server.
- The parse function is wrapped once per manager with packages/sdk-query-client/src/jaql/calculated-dimension-datatype-cache.ts#withCalculatedDimensionParseCache.

# Invariants and traps

1. `sentRequestsMap` is keyed by `taskId`, holds each sent request's `abort` and, for data, count-rows and CSV queries, the `queryGuid` of the payload it sent (read defensively: `onBeforeQuery` is caller code and may return no payload, as sdk-ui's pivot table does to capture its JAQL; such a pivot query is not sent and resolves with `EMPTY_PIVOT_QUERY_RESULT_DATA`, since the pivot client would wait forever on it), and is cleaned in `finally` after every send; register the entry before awaiting, or cancel cannot reach the request.
2. `cancelDataRetrievalQuery` aborts the HTTP request, then posts to `cancel_queries` with the recorded `queryGuid` — the sent payload's, so a guid that `onBeforeQuery` set is the one cancelled. The passport `taskId` is a different uuid the server never sees; never cancel by it. With no request in flight (already settled), or when the sent payload carried no `queryGuid`, it sends nothing.
3. Pivot cancel never calls the REST cancel endpoint; it only aborts the signal (tested: no `cancel_queries` call). Do not route pivot cancel through `cancelDataRetrievalQuery`.
4. Cancelling during `PREPARE_JAQL_PAYLOAD` runs a no-op cancel; any in-flight calculated-dimension parse request or async `onBeforeQuery` keeps running, but its result is discarded.
5. `onBeforeQuery` runs after calculated-dimension enrichment, so it sees the stamped `datatype`s and can override them; enrichment never sees the hook's changes.
6. Count-rows strips paging before payload building, so the built payloads of every page of one query are equal once the per-payload `queryGuid` is blanked — sdk-ui's cache key does that, and caches row counts on it. An `onBeforeQuery` hook that adds a page-specific value breaks that equality: the hook runs after paging is stripped and its output is what gets sent.
7. `validateJaqlResponse` never serializes `extraDetails` (raw JSON) into the message; keep user-facing errors to `details` and `database`.
8. `buildResultColumnsMetadata` types every response column past the queried attributes and measures as `type: 'number'` with `name` and `title` equal to the header — the assumption is that they come from advanced-analytics functions.
9. The pivot payload is cast to `JaqlRequest` (`as unknown as JaqlRequest`); the two types are not structurally checked against each other.

# Related

- [query-client.md](./query-client.md) - the public facade that builds passports and reads `ExecutionResult`
- [jaql-payload.md](./jaql-payload.md) - step 1 of every flow
- [calculated-dimension-datatypes.md](./calculated-dimension-datatypes.md) - enrichment and its cache
- [query-api-dispatcher.md](./query-api-dispatcher.md) - REST send and cancel endpoints
- [query-result.md](./query-result.md) - `getDataFromQueryResult`
- [translation-and-errors.md](./translation-and-errors.md) - error keys
- [overview.md](./overview.md) - package map
- [../architecture/overview.md](../architecture/overview.md) - package-layer direction
