---
title: UseGetNlgInsightsParams
---

# Interface UseGetNlgInsightsParams

Parameters of the [`useGetNlgInsights`](../generative-ai/function.useGetNlgInsights.md) composable.

## Properties

### aiContext

> **aiContext**?: `string`

Free-text guidance for the narrative summary — context the model can't infer from the data
alone, e.g. `"amounts are in USD"` or `"ignore the March spike, known data issue"`. Forwarded
to the narrative endpoint.

***

### dataSource

> **dataSource**: [`DataSource`](../../sdk-data/type-aliases/type-alias.DataSource.md)

The data source that the query targets - e.g. `Sample ECommerce`.

***

### dimensions

> **dimensions**?: [`Attribute`](../../sdk-data/interfaces/interface.Attribute.md)[]

Dimensions of the query.

***

### enabled

> **enabled**?: `boolean`

Boolean flag to enable/disable API call by default.

If not specified, the default value is `true`.

***

### filters

> **filters**?: [`FilterRelations`](../../sdk-data/interfaces/interface.FilterRelations.md) \| [`Filter`](../../sdk-data/interfaces/interface.Filter.md)[]

Filters of the query.

***

### measures

> **measures**?: [`Measure`](../../sdk-data/interfaces/interface.Measure.md)[]

Measures of the query.

***

### verbosity

> **verbosity**?: `"High"` \| `"Low"`

The verbosity of the NLG summarization.
