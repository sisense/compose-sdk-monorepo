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

| What     | Where                                                                                                                                                                                     |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Type     | `FilterRelations` — packages/sdk-data/src/dimensional-model/interfaces.ts#FilterRelations                                                                                                 |
| Type     | `FilterRelationsNode` — packages/sdk-data/src/dimensional-model/interfaces.ts#FilterRelationsNode                                                                                         |
| Types    | `FilterRelationsModel` / `FilterRelationsJaql` — packages/sdk-data/src/dimensional-model/interfaces.ts#FilterRelationsModel / `#FilterRelationsJaql`                                      |
| Guard    | `isFilterRelations` — packages/sdk-data/src/dimensional-model/filters/filter-relations.ts#isFilterRelations                                                                               |
| Type     | `FilterRelationsRules` (guid-only internal tree) — packages/sdk-data/src/dimensional-model/filters/filter-relations.ts#FilterRelationsRules                                               |
| Function | `splitFiltersAndRelations` — packages/sdk-data/src/dimensional-model/filters/filter-relations.ts#splitFiltersAndRelations                                                                 |
| Function | `combineFiltersAndRelations` — packages/sdk-data/src/dimensional-model/filters/filter-relations.ts#combineFiltersAndRelations                                                             |
| Function | `getFiltersArray` — packages/sdk-data/src/dimensional-model/filters/filter-relations.ts#getFiltersArray                                                                                   |
| Function | `calculateNewRelations` (diff-driven rebuild) — packages/sdk-data/src/dimensional-model/filters/filter-relations.ts#calculateNewRelations                                                 |
| Function | `mergeFiltersOrFilterRelations` — packages/sdk-data/src/dimensional-model/filters/filter-relations.ts#mergeFiltersOrFilterRelations                                                       |
| Function | `mergeFilters` (plain arrays, dedupe by compare id) — packages/sdk-data/src/dimensional-model/filters/filter-relations.ts#mergeFilters                                                    |
| Function | `getRelationsWithReplacedFilter` — packages/sdk-data/src/dimensional-model/filters/filter-relations.ts#getRelationsWithReplacedFilter                                                     |
| Function | `getFilterCompareId` / `getAttributeCompareId` — packages/sdk-data/src/dimensional-model/filters/filter-relations.ts#getFilterCompareId / `#getAttributeCompareId`                        |
| Function | `getJaqlElementCompareId` (identity from a query's JAQL element) — packages/sdk-data/src/dimensional-model/filters/filter-relations.ts#getJaqlElementCompareId                            |
| Function | `getMeasureCompareId` (measure identity) — packages/sdk-data/src/dimensional-model/filters/filter-relations.ts#getMeasureCompareId                                                        |
| Function | `getFilterRelationsFromJaql` — packages/sdk-data/src/dimensional-model/filters/filter-relations.ts#getFilterRelationsFromJaql                                                             |
| Function | `convertFilterRelationsModelToRelationRules` — packages/sdk-data/src/dimensional-model/filters/filter-relations.ts#convertFilterRelationsModelToRelationRules                             |
| Function | `filterRelationRulesToFilterRelationsModel` — packages/sdk-data/src/dimensional-model/filters/filter-relations.ts#filterRelationRulesToFilterRelationsModel                               |
| Function | `convertFilterRelationsModelToJaql` — packages/sdk-data/src/dimensional-model/filters/filter-relations.ts#convertFilterRelationsModelToJaql                                               |
| Function | `parenthesizeNestedLogicalSubgroupsInFilterRelationsModel` — packages/sdk-data/src/dimensional-model/filters/filter-relations.ts#parenthesizeNestedLogicalSubgroupsInFilterRelationsModel |

# Contract

Four tree shapes exist for the same logic; each conversion function names its source and target:

```ts
// Public: nodes are actual Filter objects (packages/sdk-data/src/dimensional-model/interfaces.ts#FilterRelations)
export interface FilterRelations {
  left: FilterRelationsNode; // Filter | Filter[] | FilterRelations
  right: FilterRelationsNode;
  operator: 'AND' | 'OR';
  composeCode?: string;
}

// Internal working form: nodes reference filters by guid (packages/sdk-data/src/dimensional-model/filters/filter-relations.ts#FilterRelationsRules)
export type FilterRelationsRule = {
  left: FilterRelationsRuleNode;
  right: FilterRelationsRuleNode;
  operator: 'AND' | 'OR';
};
export type FilterRelationsRuleIdNode = { instanceid: string };

// Dashboard-model form (packages/sdk-data/src/dimensional-model/interfaces.ts#FilterRelationsModel): typed AST nodes
// 'LogicalExpression' | 'Identifier' | 'ParenthesizedLogicalExpression' | 'CascadingIdentifier'

// Query (JAQL) form (packages/sdk-data/src/dimensional-model/interfaces.ts#FilterRelationsJaql): { operator, left, right } with { instanceid } leaves
```

`isFilterRelations` (packages/sdk-data/src/dimensional-model/filters/filter-relations.ts#isFilterRelations) is the runtime discriminator between `Filter[]` and `FilterRelations`: checks `operator === 'AND' | 'OR'` plus `left`/`right`.

# How it connects

- Built by `filterFactory.logic.and`/`or` ([filters](./filters.md), packages/sdk-data/src/dimensional-model/filters/factory.ts#and, `#or`); both flatten a `Filter[]` node into a right-leaning AND chain through `relate` (packages/sdk-data/src/dimensional-model/filters/factory.ts#relate).
- `helpers.ts` transformers (`withAddedFilter`, `withoutFilter`, `withReplacedFilter`) are the intended mutation API: they `splitFiltersAndRelations` → edit the flat array → `calculateNewRelations` → `combineFiltersAndRelations`.
- `combineFiltersAndRelations` reconstructs the tree by calling `filterFactory.logic.and/or` (packages/sdk-data/src/dimensional-model/filters/filter-relations.ts#func), so rebuilt relations regain `composeCode`.
- sdk-ui consumes this heavily: dashboard-model reducers, widget-by-id utils, drilldown hooks, and packages/sdk-ui/src/shared/utils/filter-relations.ts; the dashboard-model ↔ rules converters bridge to persisted dashboard DTOs, `getFilterRelationsFromJaql` bridges from fetched query metadata.

# Invariants and traps

1. Tree leaves are matched to filters exclusively by `config.guid` (`instanceid`). Replacing a filter with a re-created one (new guid) without updating relations orphans the node — `combineFiltersAndRelations` then throws `Broken filter relations. No filter with GUID "<id>" among the filters.` (packages/sdk-data/src/dimensional-model/filters/filter-relations.ts#traverse); it used to insert `undefined`, which `splitFiltersAndRelations` rejected later as an unknown node. Always go through `withReplacedFilter` or `calculateNewRelations`.
2. `calculateNewRelations` diffs by guid: an added filter is attached at the ROOT with `AND` (packages/sdk-data/src/dimensional-model/filters/filter-relations.ts#addFilterToRelations); a removed filter collapses its parent node. Pass `shouldReplaceSameAttributeFilters: true` to treat a same-attribute/new-guid filter as an in-place replace and preserve tree shape (`#options`); disabled filters are never replace-eligible (`#diffFilters`).
3. `splitFiltersAndRelations` deduplicates filters via a `Set` — a filter referenced from two leaves comes back once; relations keep both leaves.
4. Single-filter relations are trivial: `combineFiltersAndRelations` returns a plain `Filter[]` when rules are `null` or a lone id node (`#combineFiltersAndRelations`). Callers must keep accepting `Filter[] | FilterRelations` on the way out.
5. `getFilterRelationsFromJaql` bails out to plain `filters` when `highlights` are present (`#getFilterRelationsFromJaql`) because JAQL relations then reference highlight nodes too; it throws `errors.unknownFilterInFilterRelations` for an unknown guid (`#getFilterRelationsFromJaql`).
6. Cascading filters are ONE node in CSDK rules but expand to a `CascadingIdentifier` with per-level guids in the dashboard model (`#convertFilterRelationsModelToRelationRules`, `#filterRelationRulesToFilterRelationsModel`); the model→rules direction throws if no cascading filter covers the level ids (`#convertFilterRelationsModelToRelationRules`).
7. `filterRelationRulesToFilterRelationsModel` always parenthesizes nested logical subtrees for the dashboard model (`#filterRelationRulesToFilterRelationsModel`); `parenthesizeNestedLogicalSubgroupsInFilterRelationsModel` is idempotent.
8. Merging by attribute uses `getFilterCompareId` (expression + granularity, formula fallback) — `mergeFilters` overwrites a same-attribute filter in place rather than appending (`#mergeFilters`). A calculated dimension's identity is its formula with each context key replaced, in one pass and never inside a quoted literal, by `{<identity of the entry>}` (`canonicalizeCalculatedAttributeFormula`, `#canonicalizeCalculatedAttributeFormula`), so copies of one calculated dimension with different context keys (Fusion gives every copy random keys) compare equal and a widget filter overrides the dashboard filter on it. An attribute entry's identity is its column plus any `dateTimePart`, without `level`/`dateTimeLevel`/`bucket`, which the calculated dimension's JAQL drops; a raw JAQL operand is identified the same way by its `dim` (plus `_<agg>` for a raw measure), and an operand with a `filter`, or with no `dim`, keeps its key. A date dimension entry (an element or its JSON) is identified by its `expression` (without one, by its `dim`), so it matches its own levels and the `dim` Fusion stores (`#getCalculatedAttributeContextEntryCompareId`). The check reads `MetadataTypes.isDateDimension(entry.type)`: on an object, `isDateDimension` tests `(dim || expression) && level`, which matches a raw date level and not a date dimension. A nested calculated dimension is resolved by its `expression`, or by its `formula` when it is raw JAQL. A generic (pass-through) filter whose raw JAQL is a calculated dimension (sub-day calculated-dimension filters fall back to one) is canonicalised the same way from its JAQL `formula` and `context` (`buildAttributeCompareId`, `#buildAttributeCompareId`), so it has the same identity as the calculated attribute. `getJaqlElementCompareId` (`#getJaqlElementCompareId`) builds the identity from a query's JAQL element alone, with no attribute; highlight matching uses it to find a widget's own copy of a highlighted calculated dimension (sdk-query-client `jaql/metadata/highlights.ts`, the WidgetById dashboard filters and the pivot header highlight). It equals `getAttributeCompareId` of the attribute read from that JAQL for column and base-measure context entries, not for every entry: a calculated measure keeps its key in raw JAQL, and a raw entry keeps a `dateTimePart` the attribute may drop. So compare two raw JAQLs with it, or keep a plain id match next to it, as `highlights.ts` does.
9. The granularity part of a compare id is the level attribute's `granularity`, else, for a `datatype: 'datetime'` JAQL, only a stored level (`readStoredGranularity(jaql) ?? ''`, filter-relations.ts#granularity): a datetime element with no level adds nothing (no warning, no `undefined` suffix). A calculated dimension at a date level (`DimensionalCalculatedLevelAttribute`, see [attributes & dimensions](./attributes-and-dimensions.md)) adds its level, so the same calculated dimension at two levels is two fields.

# Related

- [Filters & filterFactory](./filters.md) - the leaves of the tree and `logic.and`/`or` constructors
- [Compose code round-trip](./compose-code.md) - `composeCode` on rebuilt relations
- [Translation](./translation.md) - how relations reach outgoing JAQL
