# sdk-query-client

Descriptive map of `packages/sdk-query-client` — the layer that turns a dimensional query
description into a JAQL request, runs it against a Sisense instance and shapes the response for
the UI packages. One concept doc per subsystem; start with the overview.

## Orientation

- [sdk-query-client overview](overview.md) - Package purpose, the two entries, module map, cross-cutting invariants.

## Execution

- [DimensionalQueryClient](query-client.md) - The `QueryClient` interface, query descriptions, validation, cancellable results.
- [Query task manager](query-task-manager.md) - Task flows for regular, count-rows, CSV and pivot queries; cancellation; response validation.
- [Query API dispatcher](query-api-dispatcher.md) - Every REST endpoint the package calls, and the thin `./dispatcher` entry.

## Payload and result

- [JAQL payload building](jaql-payload.md) - Query description to JAQL `metadata` and options, pivot sorting.
- [Highlights](highlights.md) - Highlight filters from description to payload to blurred result cells.
- [Calculated-dimension datatype enrichment](calculated-dimension-datatypes.md) - Server-parsed datatypes for calculated-dimension filters, with a shared cache.
- [Query result shaping](query-result.md) - JAQL response to `QueryResultData` columns and rows, column typing.

## Infrastructure

- [i18n & translatable errors](translation-and-errors.md) - `'sdkQueryClient'` namespace, dictionaries, `TranslatableError`.
