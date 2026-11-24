---
title: ExecuteQueryProps
---

# Interface ExecuteQueryProps

Props for [ExecuteQuery](../queries/function.ExecuteQuery.md) component.

## Properties

### children

> **children**?: (`queryResult`) => `ReactNode`

Function as child component that is called to render the query results.

#### Parameters

| Parameter | Type |
| :------ | :------ |
| `queryResult` | [`ExecuteQueryResult`](../type-aliases/type-alias.ExecuteQueryResult.md) |

#### Returns

`ReactNode`

***

### count

> **count**?: `number`

Number of rows to return in the query result.

If not specified, the default value is `20000`.

***

### dataSource

> **dataSource**?: [`DataSource`](../../sdk-data/type-aliases/type-alias.DataSource.md)

Data source the query is run against - e.g. `Sample ECommerce`.

If not specified, the query will use the `defaultDataSource` specified in the parent Sisense Context.

***

### dimensions

> **dimensions**?: [`Attribute`](../../sdk-data/interfaces/interface.Attribute.md)[]

Dimensions of the query.

***

### filters

> **filters**?: [`FilterRelations`](../../sdk-data/interfaces/interface.FilterRelations.md) \| [`Filter`](../../sdk-data/interfaces/interface.Filter.md)[]

Filters that will slice query results.

***

### highlights

> **highlights**?: [`Filter`](../../sdk-data/interfaces/interface.Filter.md)[]

Highlight filters that will highlight results that pass filter criteria.

NOTE that highlight filters in the "Include all" state are silently omitted from the
query. To clear a highlight, remove it from the array.

***

### includeRowCount <Badge type="beta" text="Beta" />

> **includeRowCount**?: `boolean`

Boolean flag whether to include the total row count of the query result,
ignoring the `count` and `offset` paging.

When enabled, an additional row count query is sent to the server alongside
the data query, and the total is returned in ExecuteQueryResult.rowCount.
The retrieved total is reused for subsequent pages of the same query.

Row count feature requires a Sisense instance version of 2026.3.0 or greater.
On older versions, the query still succeeds and `rowCount` stays `undefined`.

If not specified, the default value is `false`.

***

### measures

> **measures**?: [`Measure`](../../sdk-data/interfaces/interface.Measure.md)[]

Measures of the query.

***

### offset

> **offset**?: `number`

Offset of the first row to return.

If not specified, the default value is `0`.

***

### onBeforeQuery

> **onBeforeQuery**?: (`jaql`) => `any`

Sync or async callback that allows to modify the JAQL payload before it is sent to the server.

**Note:** In React, wrap this function in `useCallback` hook to avoid triggering query execution on each render.
```ts
const onBeforeQuery = useCallback((jaql) => {
  // modify jaql here
  return jaql;
}, []);
```

#### Parameters

| Parameter | Type |
| :------ | :------ |
| `jaql` | `any` |

#### Returns

`any`

***

### onDataChanged

> **onDataChanged**?: (`data`) => `void`

Callback function that is evaluated when query results are ready.

#### Parameters

| Parameter | Type |
| :------ | :------ |
| `data` | [`QueryResultData`](../../sdk-data/interfaces/interface.QueryResultData.md) |

#### Returns

`void`

***

### ungroup

> **ungroup**?: `boolean`

Boolean flag whether to include `ungroup: true` in non-aggregated JAQL queries.

This improves computation and performance of querying tables when no aggregation is needed.

If not specified, the default value is `false`.
