---
type: Module
title: Filter relations
description: AND/OR tree model over filters and the utilities that split, rebuild, diff, and convert it between CSDK, dashboard-model, and JAQL shapes.
resource: packages/sdk-data/src/dimensional-model/filters/filter-relations.ts
tags: [sdk-data, module, filter-relations]
---

# Purpose

Models logical AND/OR relationships between filters as a binary tree and provides all traversal, diffing, and format-conversion utilities. Reach for it whenever code accepts `Filter[] | FilterRelations` and must add/remove/replace filters without breaking the user's logical grouping.

# Entry point

| What     | Where                                                                                                                                |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Type     | `FilterRelations` — packages/sdk-data/src/dimensional-model/interfaces.ts:805                                                        |
| Type     | `FilterRelationsNode` — packages/sdk-data/src/dimensional-model/interfaces.ts:778                                                    |
| Types    | `FilterRelationsModel` / `FilterRelationsJaql` — packages/sdk-data/src/dimensional-model/interfaces.ts:822 / :834                    |
| Guard    | `isFilterRelations` — packages/sdk-data/src/dimensional-model/filters/filter-relations.ts:79                                         |
| Type     | `FilterRelationsRules` (guid-only internal tree) — packages/sdk-data/src/dimensional-model/filters/filter-relations.ts:96            |
| Function | `splitFiltersAndRelations` — packages/sdk-data/src/dimensional-model/filters/filter-relations.ts:152                                 |
| Function | `combineFiltersAndRelations` — packages/sdk-data/src/dimensional-model/filters/filter-relations.ts:206                               |
| Function | `getFiltersArray` — packages/sdk-data/src/dimensional-model/filters/filter-relations.ts:191                                          |
| Function | `calculateNewRelations` (diff-driven rebuild) — packages/sdk-data/src/dimensional-model/filters/filter-relations.ts:253              |
| Function | `mergeFiltersOrFilterRelations` — packages/sdk-data/src/dimensional-model/filters/filter-relations.ts:129                            |
| Function | `mergeFilters` (plain arrays, dedupe by compare id) — packages/sdk-data/src/dimensional-model/filters/filter-relations.ts:995        |
| Function | `getRelationsWithReplacedFilter` — packages/sdk-data/src/dimensional-model/filters/filter-relations.ts:301                           |
| Function | `getFilterCompareId` / `getAttributeCompareId` — packages/sdk-data/src/dimensional-model/filters/filter-relations.ts:966 / :912      |
| Function | `getMeasureCompareId` (measure identity) — packages/sdk-data/src/dimensional-model/filters/filter-relations.ts:931                   |
| Function | `getFilterRelationsFromJaql` — packages/sdk-data/src/dimensional-model/filters/filter-relations.ts:1025                              |
| Function | `convertFilterRelationsModelToRelationRules` — packages/sdk-data/src/dimensional-model/filters/filter-relations.ts:471               |
| Function | `filterRelationRulesToFilterRelationsModel` — packages/sdk-data/src/dimensional-model/filters/filter-relations.ts:617                |
| Function | `convertFilterRelationsModelToJaql` — packages/sdk-data/src/dimensional-model/filters/filter-relations.ts:1077                       |
| Function | `parenthesizeNestedLogicalSubgroupsInFilterRelationsModel` — packages/sdk-data/src/dimensional-model/filters/filter-relations.ts:581 |

# Contract

Four tree shapes exist for the same logic; each conversion function names its source and target:

```ts
// Public: nodes are actual Filter objects (interfaces.ts:805)
export interface FilterRelations {
  left: FilterRelationsNode; // Filter | Filter[] | FilterRelations
  right: FilterRelationsNode;
  operator: 'AND' | 'OR';
  composeCode?: string;
}

// Internal working form: nodes reference filters by guid (filter-relations.ts:96-109)
export type FilterRelationsRule = {
  left: FilterRelationsRuleNode;
  right: FilterRelationsRuleNode;
  operator: 'AND' | 'OR';
};
export type FilterRelationsRuleIdNode = { instanceid: string };

// Dashboard-model form (interfaces.ts:822): typed AST nodes
// 'LogicalExpression' | 'Identifier' | 'ParenthesizedLogicalExpression' | 'CascadingIdentifier'

// Query (JAQL) form (interfaces.ts:834-845): { operator, left, right } with { instanceid } leaves
```

`isFilterRelations` (filter-relations.ts:79) is the runtime discriminator between `Filter[]` and `FilterRelations`: checks `operator === 'AND' | 'OR'` plus `left`/`right`.

# How it connects

- Built by `filterFactory.logic.and`/`or` ([filters](./filters.md), factory.ts:1825/:1857); both flatten a `Filter[]` node into a right-leaning AND chain through `relate` (factory.ts:1794).
- `helpers.ts` transformers (`withAddedFilter`, `withoutFilter`, `withReplacedFilter`) are the intended mutation API: they `splitFiltersAndRelations` → edit the flat array → `calculateNewRelations` → `combineFiltersAndRelations`.
- `combineFiltersAndRelations` reconstructs the tree by calling `filterFactory.logic.and/or` (filter-relations.ts:223), so rebuilt relations regain `composeCode`.
- sdk-ui consumes this heavily: dashboard-model reducers, widget-by-id utils, drilldown hooks, and packages/sdk-ui/src/shared/utils/filter-relations.ts; the dashboard-model ↔ rules converters bridge to persisted dashboard DTOs, `getFilterRelationsFromJaql` bridges from fetched query metadata.

# Invariants and traps

1. Tree leaves are matched to filters exclusively by `config.guid` (`instanceid`). Replacing a filter with a re-created one (new guid) without updating relations orphans the node — `combineFiltersAndRelations` then does `filters.find(...)!` (filter-relations.ts:220) and silently inserts `undefined`. Always go through `withReplacedFilter` or `calculateNewRelations`.
2. `calculateNewRelations` diffs by guid: an added filter is attached at the ROOT with `AND` (filter-relations.ts:417-421); a removed filter collapses its parent node. Pass `shouldReplaceSameAttributeFilters: true` to treat a same-attribute/new-guid filter as an in-place replace and preserve tree shape (:258); disabled filters are never replace-eligible (:360).
3. `splitFiltersAndRelations` deduplicates filters via a `Set` — a filter referenced from two leaves comes back once; relations keep both leaves.
4. Single-filter relations are trivial: `combineFiltersAndRelations` returns a plain `Filter[]` when rules are `null` or a lone id node (:210). Callers must keep accepting `Filter[] | FilterRelations` on the way out.
5. `getFilterRelationsFromJaql` bails out to plain `filters` when `highlights` are present (:1036) because JAQL relations then reference highlight nodes too; it throws `errors.unknownFilterInFilterRelations` for an unknown guid (:1048).
6. Cascading filters are ONE node in CSDK rules but expand to a `CascadingIdentifier` with per-level guids in the dashboard model (:496, :629); the model→rules direction throws if no cascading filter covers the level ids (:508).
7. `filterRelationRulesToFilterRelationsModel` always parenthesizes nested logical subtrees for the dashboard model (:658); `parenthesizeNestedLogicalSubgroupsInFilterRelationsModel` is idempotent.
8. Merging by attribute uses `getFilterCompareId` (expression + granularity, formula fallback) — `mergeFilters` overwrites a same-attribute filter in place rather than appending (:1006). A calculated dimension's identity is its formula with each context key replaced, in one pass and never inside a quoted literal, by `{<identity of the entry>}` (`canonicalizeCalculatedAttributeFormula`, :849), so copies of one calculated dimension with different context keys (Fusion gives every copy random keys) compare equal and a widget filter overrides the dashboard filter on it. An attribute entry's identity is its column plus any `dateTimePart`, without `level`/`dateTimeLevel`/`bucket`, which the calculated dimension's JAQL drops; a raw JAQL operand is identified the same way by its `dim` (plus `_<agg>` for a raw measure), and an operand with a `filter`, or with no `dim`, keeps its key. A nested calculated dimension is resolved by its `expression`, or by its `formula` when it is raw JAQL. A generic (pass-through) filter whose raw JAQL is a calculated dimension (sub-day calculated-dimension filters fall back to one) is canonicalised the same way from its JAQL `formula` and `context` (`buildAttributeCompareId`, :873), so it has the same identity as the calculated attribute.
9. The granularity part of a compare id is the level attribute's `granularity`, else, for a `datatype: 'datetime'` JAQL, only a stored level (`readStoredGranularity(jaql) ?? ''`, :896): a datetime element with no level adds nothing (no warning, no `undefined` suffix). A calculated dimension at a date level (`DimensionalCalculatedLevelAttribute`, see [attributes & dimensions](./attributes-and-dimensions.md)) adds its level, so the same calculated dimension at two levels is two fields.

# Related

- [Filters & filterFactory](./filters.md) - the leaves of the tree and `logic.and`/`or` constructors
- [Compose code round-trip](./compose-code.md) - `composeCode` on rebuilt relations
- [Translation](./translation.md) - how relations reach outgoing JAQL
