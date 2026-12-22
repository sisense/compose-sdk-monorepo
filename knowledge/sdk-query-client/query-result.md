---
type: Module
title: Query result shaping
description: Converts a raw JAQL response into `QueryResultData` — typed columns built from the queried elements, rows with number formatting applied and highlight `blur` flags set.
resource: packages/sdk-query-client/src
tags: [sdk-query-client, module, query-result, columns]
---

# Purpose

Turns the server's JAQL response (`values` + `metadata` + `headers`) into the `QueryResultData` (`{ columns, rows }`) that `executeQuery` resolves with. Reach for it when a result column has the wrong type or title, when number formatting looks wrong, or when adding columns that the server appends.

# Entry point

| What                      | Where                                                                                                                                         |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Response → result         | `getDataFromQueryResult` — packages/sdk-query-client/src/query-result/get-data-from-query-result.ts#getDataFromQueryResult                    |
| Cells + metadata → result | `prepareResultAsColsAndRows` — packages/sdk-query-client/src/query-result/get-data-from-query-result.ts#prepareResultAsColsAndRows            |
| Read + format rows        | `getQueryResultValues` — packages/sdk-query-client/src/query-result/get-data-from-query-result.ts#getQueryResultValues                        |
| Column type               | `resolveResultColumnType` (module-private) — packages/sdk-query-client/src/query-result/get-data-from-query-result.ts#resolveResultColumnType |
| Column metadata type      | `ResultColumnMetadata` — packages/sdk-query-client/src/query-result/get-data-from-query-result.ts#ResultColumnMetadata                        |
| Blur flags                | `setCellsBlur` — see [highlights.md](./highlights.md)                                                                                         |
| Column list builder       | `buildResultColumnsMetadata` — packages/sdk-query-client/src/query-task-manager/query-task-manager.ts#buildResultColumnsMetadata              |
| Caller                    | `QueryTaskManager.sendJaqlQuery` — packages/sdk-query-client/src/query-task-manager/query-task-manager.ts#sendJaqlQuery                       |

The `query-result` folder is not re-exported from the package barrel (packages/sdk-query-client/src/index.ts); it is package-internal.

# Contract

```ts
export type ResultColumnMetadata = Pick<Element, 'name' | 'title' | 'type'> &
  Partial<Pick<BaseMeasure, 'attribute' | 'aggregation'>>;
```

Output column per metadata entry: `{ name: d.name, title: d.title, type: resolveResultColumnType(d) }`.

| Column source                                                                              | `type`                                                               |
| ------------------------------------------------------------------------------------------ | -------------------------------------------------------------------- |
| `isDateMeasure(column)` true (min/max over a datetime attribute, or a date-shaped formula) | `'datetime'`                                                         |
| any other measure (sum, count — even count over a datetime attribute, formula)             | `simpleColumnType(column.type)` → `'number'`                         |
| attribute                                                                                  | `simpleColumnType(column.type)` (`'text'`, `'number'`, `'datetime'`) |
| extra column appended by the response (advanced analytics)                                 | `'number'`, `name` and `title` both the response header              |

`buildResultColumnsMetadata(queryDescription, headers)` returns `[...attributes, ...measures, ...extraColumns]`, where `extraColumns` are `headers.slice(attributes.length + measures.length)`.

`getQueryResultValues(response)`:

- `values` / `metadata` default to `[]`.
- A flat `values` array (single-row, e.g. measures-only query) is wrapped into one row.
- When `metadata[c].format.number` is set, `cell.text` is overwritten with `numeral(cell.data).format(pattern)` — in place on the response.

# How it connects

- `QueryTaskManager.sendJaqlQuery` validates the response (`validateJaqlResponse`), then calls `getDataFromQueryResult(jaqlResponse, buildResultColumnsMetadata(queryDescription, jaqlResponse.headers))` — see [query-task-manager.md](./query-task-manager.md).
- Column typing reads `isDateMeasure` and `simpleColumnType` from `@sisense/sdk-data`; the date-measure rule is owned there — see [../sdk-data/measures.md](../sdk-data/measures.md).
- Rows go through `setCellsBlur`, which maps the response `selected` flag to `blur` — see [highlights.md](./highlights.md).
- Pivot and count-rows flows do not use this module; pivot results come from `@sisense/sdk-pivot-query-client`.

# Invariants and traps

1. Type a column from the queried element's shape, never from the response `datatype`: the response only echoes back what was sent (a count over a datetime attribute comes back as `datetime` but its values are numbers).
2. `name` is the element identity (physical column); `title` is the display label (a column renamed in the data model keeps `name`, carries the new `title`). Consumers rendering headers must read `title`.
3. Metadata order must match response column order: queried attributes first, then measures, then server-appended columns. `getJaqlQueryPayload` emits the same order.
4. `getQueryResultValues` mutates the response cells; do not reuse a response object after shaping it.
5. Every queried column must have a matching `metadata` entry in the response, or formatting indexes `metadata[c]` out of range.

# Related

- [highlights.md](./highlights.md) - `setCellsBlur` and the `selected` → `blur` rule
- [query-task-manager.md](./query-task-manager.md) - the caller and response validation
- [jaql-payload.md](./jaql-payload.md) - builds the payload whose column order this mirrors
- [query-client.md](./query-client.md) - `executeQuery` surface returning this data
- [../sdk-data/measures.md](../sdk-data/measures.md) - `isDateMeasure`
