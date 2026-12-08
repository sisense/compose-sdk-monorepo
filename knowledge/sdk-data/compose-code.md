---
type: Module
title: Compose code round-trip
description: Generates executable factory-call code strings ("compose code") on dimensional elements and parses them back into a structured FunctionCall AST.
resource: packages/sdk-data/src/dimensional-model
tags: [sdk-data, module, compose-code]
---

# Purpose

Every factory-created element carries `composeCode` — the exact factory-call source string that recreates it (e.g. `filterFactory.members(DM.Country.Country, ['USA'])`). This module stamps that string at creation time (compose-code-utils.ts) and parses it back into a `FunctionCall` AST (parse-compose-code.ts) so code generators and NLQ translators can round-trip elements as code.

# Entry point

| What     | Where                                                                                                                                                                                                                                                   |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Function | `parseComposeCodeToFunctionCall` — packages/sdk-data/src/dimensional-model/parse-compose-code.ts#parseComposeCodeToFunctionCall (barrel: packages/sdk-data/src/index.ts)                                                                                |
| Type     | `FunctionCall` — packages/sdk-data/src/dimensional-model/parse-compose-code.ts#FunctionCall                                                                                                                                                             |
| Type     | `ArgValue` / `Arg` — packages/sdk-data/src/dimensional-model/parse-compose-code.ts#ArgValue / `#Arg`                                                                                                                                                    |
| Helpers  | `splitAtDepthZero` / `findMatchingCloseParen` — packages/sdk-data/src/dimensional-model/parse-compose-code.ts#splitAtDepthZero / `#findMatchingCloseParen`                                                                                              |
| Function | `stringifyHelper` (arg → code string) — packages/sdk-data/src/dimensional-model/compose-code-utils.ts#stringifyHelper                                                                                                                                   |
| HOFs     | `withComposeCodeForFilter` / `withComposeCodeForFilterRelations` — packages/sdk-data/src/dimensional-model/compose-code-utils.ts#withComposeCodeForFilter / `#withComposeCodeForFilterRelations`                                                        |
| HOFs     | `withComposeCodeForMeasure` / `withComposeCodeForAttribute` / `withComposeCodeForAnalytics` — packages/sdk-data/src/dimensional-model/compose-code-utils.ts#withComposeCodeForMeasure / `#withComposeCodeForAttribute` / `#withComposeCodeForAnalytics` |
| Field    | `composeCode` lives on `DimensionalElement` (set at packages/sdk-data/src/dimensional-model/compose-code-utils.ts#withComposeCode)                                                                                                                      |

# Contract

```ts
export interface FunctionCall {
  function: string; // e.g. 'filterFactory.members'
  args: ReadonlyArray<Arg>; // string | number | boolean | null | undefined
} // | FunctionCall | ArgArray | ArgObject
```

Factory-name prefixes baked into the generated code (packages/sdk-data/src/dimensional-model/compose-code-utils.ts#withComposeCodeForFilter) — parsers dispatch on these verbatim strings:

```text
filterFactory.<fn>(...)        filterFactory.logic.<fn>(...)
measureFactory.<fn>(...)       attributeFactory.<fn>(...)      analyticsFactory.<fn>(...)
```

Generation rules (`withComposeCode`, packages/sdk-data/src/dimensional-model/compose-code-utils.ts#withComposeCode): trailing `undefined` args are trimmed; a trailing `''`/`{}`/`undefined`/`null` arg is dropped; `guid` keys are excluded from stringified objects (`#argValues`), and filter factories also exclude the internal tile expand state `collapsed` (`#withComposeCodeForFilter`); nested elements contribute their own `composeCode` verbatim (`#stringifyHelper`); `Date` becomes `new Date('<iso>')` (`#stringifyHelper`); string values and quoted object keys escape `\` before `'` (`escapeStringLiteral`, `#escapeStringLiteral`), so a value ending in a backslash cannot close its quote and inject calls; the explicit `funcName` argument exists because minification breaks `func.name`.

Parsing rules: `DM.*` references stay strings even when they contain parentheses (packages/sdk-data/src/dimensional-model/parse-compose-code.ts#parseArgumentValue); other `(`-containing values parse as nested `FunctionCall`s (`#FunctionCall`); string literals accept `\'`, `''` and `\\` escapes, unescaped in one pass (`#unescapeQuotes`); splitting respects `()[]{}` nesting and quoted strings (`#splitAtDepthZero`).

# How it connects

- Both factory HOF wrappers are applied in packages/sdk-data/src/dimensional-model/filters/factory.ts, measures/factory.ts, attributes/factory.ts, and analytics/factory.ts — every public factory function returns an element with `composeCode` set.
- Consumed by the sdk-ui analytics-composer NLQ translator, which parses elements' `composeCode` back to JSON — e.g. packages/sdk-ui/src/modules/analytics-composer/nlq-v3-translator/constructs/filters/translate-filters-to-json.ts#functionCall (same pattern for measures, dimensions, and query).
- `AbstractFilter.serialize()` persists `composeCode` ([filters](./filters.md)); `FilterRelations.composeCode` is stamped by `logic.and`/`or` ([filter-relations](./filter-relations.md)).

# Invariants and traps

1. `composeCode` must remain an executable factory call — parsers resolve `FunctionCall.function` against the factory namespaces above, so renaming or re-nesting a public factory function breaks round-tripping of previously persisted code.
2. Always pass the explicit `funcName` when wrapping a factory function; relying on `func.name` breaks under minified builds (packages/sdk-data/src/dimensional-model/compose-code-utils.ts#withComposeCode).
3. `composeCode` describes the element AT CREATION. Any transformation must clear or regenerate it — formula-filter transformers drop it deliberately (see [filters](./filters.md)); stale code silently regenerates the old element. A calculated dimension at a date level rebuilds its code, level included, when its level changes (see [attributes & dimensions](./attributes-and-dimensions.md)).
4. `parseComposeCodeToFunctionCall` throws on non-string, empty, or non-call input (parse-compose-code.ts#parseComposeCodeToFunctionCall) — callers must guard elements that never had `composeCode` (e.g. deserialized from JAQL).
5. `parseObject` drops entries whose value parses to `null` (`#parseObject`); `guid` (and, for filters, `collapsed`) never appears in generated object args, so parsed configs are guid-less by design.
6. `null`/`undefined`/`true`/`false` and bare numbers are parsed as values, not strings; everything unrecognized falls back to a plain string (both in #parseArgumentValue).

# Related

- [Filters & filterFactory](./filters.md) - largest producer of compose code
- [Measures](./measures.md) - measureFactory compose code
- [Filter relations](./filter-relations.md) - `filterFactory.logic.*` compose code on relation trees
