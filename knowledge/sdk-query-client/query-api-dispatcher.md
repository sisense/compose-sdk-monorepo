---
type: Module
title: Query API dispatcher
description: The HttpClient-backed class that owns every datasource and JAQL REST endpoint sdk-query-client calls, plus the thin `./dispatcher` package entry that exposes it without the query client.
resource: packages/sdk-query-client/src
tags: [sdk-query-client, module, rest, datasources, jaql]
---

# Purpose

`QueryApiDispatcher` is the only place in sdk-query-client that builds REST URLs and calls the server: JAQL data/count/CSV queries, query cancellation, datasource list/fields/schema lookups and calculated-dimension formula parsing. Reach for it to add or change an endpoint, or (through `@sisense/sdk-query-client/dispatcher`) to read datasource metadata without loading the query client and the pivot client.

# Entry point

| What                       | Where                                                                                                                                      |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Class (`@sisenseInternal`) | `QueryApiDispatcher` — packages/sdk-query-client/src/query-api-dispatcher/query-api-dispatcher.ts#QueryApiDispatcher                       |
| Helper (`@internal`)       | `shouldUseSearchByDisplayName` — packages/sdk-query-client/src/query-api-dispatcher/query-api-dispatcher.ts#shouldUseSearchByDisplayName   |
| Types                      | `DisplayNameConfig`, `GetDataSourceFieldsOptions` — packages/sdk-query-client/src/query-api-dispatcher/types.ts#GetDataSourceFieldsOptions |
| Thin entry                 | packages/sdk-query-client/src/dispatcher.ts#QueryApiDispatcher → package.json export `"./dispatcher"` (`dist/dispatcher.js`)               |
| Query-string helper        | `withQueryParams` — packages/sdk-query-client/src/helpers/with-query-params.ts#withQueryParams                                             |
| Constructed by             | `DimensionalQueryClient` — packages/sdk-query-client/src/query-client.ts#DimensionalQueryClient (passes it to `QueryTaskManager`)          |

# Contract

All paths are relative to the `HttpClient` base URL. Datasource names go through `encodeURIComponent(getDataSourceName(ds))`, except field search, which uses `encodeDataSourcePath` (keeps `/`).

```text
POST api/datasources/{name}/jaql                     body: JAQL payload; AbortSignal attached
POST api/datasources/{name}/jaql/countrows           body: JAQL payload; AbortSignal attached
POST api/datasources/{name}/jaql/csv                 body: URLSearchParams data=encodeURIComponent(JSON.stringify(jaqlPayload))
                                                     headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
                                                     config:  { nonJSONBody: true, returnBlob: true }
POST api/datasources/localhost/{name}/cancel_queries body: { queries: guids.join(';') }
POST api/datasources/live/{name}/cancel_queries      (retry, only when the localhost call fails with status '404')
POST api/datasources/{name}/calculated-dimension/parse
                                                     body: { formula, context, isMaskedResponse: false }
GET  api/datasources/?sharedWith=r,w[&availableFor=genai]
POST api/datasources/{path}/fields/search[?availableFor=genai]
POST api/datasources/{title}/fields/searchByDisplayName?isLive={bool}[&availableFor=genai]
                                                     field-search body: { offset, count[, term] }  (defaults offset 0, count 9999)
GET  api/v2/datamodels/schema?title={dataSourceName}
```

| Method                                                                | Behaviour                                                                                                                                                                                        |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `sendJaqlRequest` / `sendCountRowsRequest` / `sendDownloadCsvRequest` | Return `{ responsePromise, abortHttpRequest }`; `abortHttpRequest(reason?)` aborts the request's own `AbortController`. A JAQL response that is an array becomes `{ values: [], metadata: [] }`. |
| `sendCancelJaqlQueryRequest(guid, ds)`                                | Delegates to `sendCancelMultipleJaqlQueriesRequest([guid], ds)`; non-404 errors reject.                                                                                                          |
| `getDataSourceList({ availableFor? })`                                | Drops a `null`/empty/whitespace `displayName` (packages/sdk-query-client/src/query-api-dispatcher/query-api-dispatcher.ts#withoutBlankDisplayName).                                              |
| `getDataSourceByTitle(title, { availableFor? })`                      | Lists, then filters by `title` locally; returns `null` when absent.                                                                                                                              |
| `getDataSourceFields(ds, options)`                                    | See selection below; any POST failure rejects with `TranslatableError('errors.dataSourceNotFound', { dataSource })`.                                                                             |
| `getDataSourceSchema(name)`                                           | Plain GET, no error mapping.                                                                                                                                                                     |
| `parseCalculatedDimension(ds, formula, context)`                      | Resolves `{ dataType }` or `{ error, message }`; a `'404'` status rejects with `TranslatableError('errors.calculatedDimensionParseNotSupported')`, other errors rethrow unchanged.               |

Field-search selection (`getDataSourceFields`):

- `shouldUseSearchByDisplayName(cfg)` is `Boolean(cfg?.enabled && cfg?.useNewSearchByDisplayNameApi)` — both flags required.
- Display-name path: path id is the datasource **title**; `isLive` comes from `options.live`, else list metadata `live`, else `DataSourceInfo.type === 'live'`. The list lookup runs only when `options.live` is undefined.
- Legacy path: path id is the **fullname** from `DataSourceInfo`, else list metadata `fullname`, else the title. The list lookup runs only when no fullname was provided.
- `availableFor` is forwarded to both the list lookup and the field search.

`withQueryParams(path, params)` skips `undefined` values, URL-encodes the rest and appends nothing when all are skipped.

# How it connects

- Depends on `HttpClient` from `@sisense/sdk-rest-client` (type import only; the instance is injected). Auth, base URL and error-to-`TranslatableError` mapping (which sets `interpolationOptions.status` as a string) live there.
- `DimensionalQueryClient` builds one dispatcher per client; `QueryTaskManager` calls the send/cancel methods and wraps `parseCalculatedDimension` in a cache — see [query-task-manager.md](./query-task-manager.md) and [calculated-dimension-datatypes.md](./calculated-dimension-datatypes.md).
- `./dispatcher` consumers in this repo: sdk-ui `RestApi` (packages/sdk-ui/src/infra/api/rest-api.ts#RestApi) constructs its own `QueryApiDispatcher` for `getDataSourceFields`/`getDataSourceList`; packages/sdk-ui/src/infra/app/types.ts and packages/sdk-ui/src/infra/app/helpers.ts import `DisplayNameConfig`; the infra-utilities demo page (packages/sdk-ui/src/**demo**/pages/misc/infra-utilities-demo/query-api-dispatcher-demo.tsx). Node consumers outside the repo use the same entry to avoid pulling `@sisense/sdk-pivot-query-client`.
- Datasource helpers (`getDataSourceName`, `getDataSourceFullName`, `encodeDataSourcePath`, `isDataSourceInfo`) come from `@sisense/sdk-data`.

# Invariants and traps

1. Never resolve a datasource with `GET api/datasources/{title}`: it needs schema-management rights and fails for viewers. Use `getDataSourceByTitle` (list with `sharedWith=r,w` + local filter), which also yields the `live` flag.
2. Display-name search must use the title, legacy search the fullname; swapping them breaks EC perspectives and live models. Tests in packages/sdk-query-client/src/query-api-dispatcher/query-api-dispatcher.test.ts pin both.
3. `displayNameConfig.enabled` alone does not switch endpoints; `useNewSearchByDisplayNameApi` must also be true.
4. Field-search failures are always reported as `errors.dataSourceNotFound`, because the server answers a bare 400; the original error is discarded.
5. The `./dispatcher` entry must not import `query-client.ts` (directly or transitively): its whole point is skipping the query client and pivot client. Keep new dispatcher code free of those imports.
6. Cancel relies on `TranslatableError.status === '404'` (a string) from sdk-rest-client to fall back to the live URL; a numeric comparison never matches.

# Related

- [overview.md](./overview.md) - package map
- [query-client.md](./query-client.md) - constructs the dispatcher
- [query-task-manager.md](./query-task-manager.md) - drives send/abort/cancel
- [calculated-dimension-datatypes.md](./calculated-dimension-datatypes.md) - consumer of `parseCalculatedDimension`
- [translation-and-errors.md](./translation-and-errors.md) - error keys thrown here
- [../architecture/overview.md](../architecture/overview.md) - package layering (`sdk-rest-client` → `sdk-query-client`)
