---
type: Module
title: Attributes & dimensions
description: Concrete attribute classes (plain, date-level, calculated, calculated at a date level) and the Dimension/DateDimension containers that generated data models expose.
resource: packages/sdk-data/src/dimensional-model
tags: [sdk-data, module, attributes]
---

# Purpose

Implements the attribute side of the dimensional model: columns (`DimensionalAttribute`), date columns at a granularity (`DimensionalLevelAttribute`), formula-based grouping attributes (`DimensionalCalculatedAttribute`, and `DimensionalCalculatedLevelAttribute` for a datetime one stored at a date level), and the `Dimension`/`DateDimension` containers that group them in generated data-model code. Reach for it when working with `DM.Table.Column` objects, date granularities, or `attributeFactory.customFormula`.

# Entry point

| What             | Where                                                                                                                                                                                                                                                                                      |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Class            | `DimensionalAttribute` — packages/sdk-data/src/dimensional-model/attributes/attributes.ts:37                                                                                                                                                                                               |
| Class            | `DimensionalLevelAttribute` — packages/sdk-data/src/dimensional-model/attributes/attributes.ts:193                                                                                                                                                                                         |
| Class            | `DimensionalCalculatedAttribute` — packages/sdk-data/src/dimensional-model/attributes/attributes.ts:467                                                                                                                                                                                    |
| Class            | `DimensionalCalculatedLevelAttribute` (@internal): attributes.ts:725; guard `isDimensionalCalculatedLevelAttribute`: attributes.ts:906; transformer `asCalculatedLevelAttribute`: attributes.ts:921                                                                                        |
| Util (internal)  | packages/sdk-data/src/dimensional-model/attributes/date-level-jaql.ts: `translateGranularityToJaql`:14, `translateJaqlToGranularity`:63, `getLevelMaskKey`:131, `getLevelIdSuffix`:140, `readStoredGranularity`:162, `readCalculatedDimensionGranularity`:186, `readStoredLevelFormat`:206 |
| Type             | `DateLevelJaql` (@internal): packages/sdk-data/src/dimensional-model/interfaces.ts:394                                                                                                                                                                                                     |
| Factory (public) | `createAttribute` — attributes/attributes.ts:966; `createLevel` — attributes.ts:997; `createCalculatedAttribute` — attributes.ts:1027                                                                                                                                                      |
| Factory (public) | `attributeFactory.customFormula` — packages/sdk-data/src/dimensional-model/attributes/factory.ts:66 (exported as `attributeFactory` in packages/sdk-data/src/index.ts:110)                                                                                                                 |
| Class            | `DimensionalDimension` — packages/sdk-data/src/dimensional-model/dimensions/dimensions.ts:46                                                                                                                                                                                               |
| Class            | `DimensionalDateDimension` — dimensions/dimensions.ts:288                                                                                                                                                                                                                                  |
| Factory (public) | `createDimension` — dimensions/dimensions.ts:618; `createDateDimension` — dimensions/dimensions.ts:746                                                                                                                                                                                     |
| Util             | `getDimensionsFromDataSourceFields` — packages/sdk-data/src/dimensional-model/dimensions/utils.ts:17                                                                                                                                                                                       |
| Util             | `simpleColumnType` — packages/sdk-data/src/dimensional-model/simple-column-types.ts:136; `jaqlSimpleColumnType` — attributes/attributes.ts:31                                                                                                                                              |
| Constants        | `DateLevels` — packages/sdk-data/src/dimensional-model/types.ts:416                                                                                                                                                                                                                        |

# Contract

`DimensionalAttribute.jaql(nested)` emits (attributes.ts:136):

```ts
{ jaql: { title: this.title, dim: this.expression, datatype: jaqlSimpleColumnType(this.type),
          sort?: 'asc' | 'desc' }, panel?: 'columns' }
```

`simpleColumnType` maps raw DB column types to `'number' | 'text' | 'datetime' | 'boolean'` (default `'text'`); `jaqlSimpleColumnType` renames `number` → `numeric` for JAQL.

Date granularities (`DateLevels`, types.ts:416) verbatim: `Years, Quarters, Months, Weeks, Days, Hours, MinutesRoundTo30, MinutesRoundTo15, Minutes, Seconds, AggHours, AggMinutesRoundTo30, AggMinutesRoundTo15, AggMinutesRoundTo1, WeekOfYear`. `translateGranularityToJaql(granularity)` (attributes/date-level-jaql.ts:14), which `DimensionalLevelAttribute.translateGranularityToJaql()` (attributes.ts:394) delegates to, maps them to three distinct JAQL encodings (typed `DateLevelJaql`, interfaces.ts:394):

| Granularity                             | JAQL fields                                                                               |
| --------------------------------------- | ----------------------------------------------------------------------------------------- |
| Years/Quarters/Months/Weeks/Days        | `{ level: '<lowercased>' }`                                                               |
| Hours / MinutesRoundTo30 / 15 / Minutes | `{ dateTimeLevel: 'minutes', bucket: '60' \| '30' \| '15' \| '1' }`                       |
| Seconds                                 | `{ dateTimeLevel: 'seconds', bucket: '0' }`                                               |
| AggHours / AggMinutesRoundTo30 / 15 / 1 | `{ level: 'minutes', bucket: '60' \| '30' \| '15' \| '1' }`                               |
| WeekOfYear (@beta)                      | `{ dateTimePart: 'weeks' }` — date-_part_ extraction, needs engine `dateTimePart` support |

Reverse mapping: `translateJaqlToGranularity` (date-level-jaql.ts:63; the static `DimensionalLevelAttribute.translateJaqlToGranularity`, attributes.ts:398, delegates to it); an unsupported or absent level warns and is returned as is (`undefined` when none). `readStoredGranularity` (date-level-jaql.ts:162) reads a serialized `granularity` or the JAQL level fields and has **no default**: `undefined` when no level is stored. Default display formats per granularity: `getDefaultFormatForGranularity` (attributes.ts:402). A level's `format` is emitted as `format.mask[<level key>]` (attributes.ts:381), the key being `dateTimeLevel || level || dateTimePart` (`getLevelMaskKey`, date-level-jaql.ts:131). The `date-level-jaql.ts` helpers are module-internal (not exported from the package entry).

`attributeFactory.customFormula(title, formula, context, dataType?: CalculatedAttributeDataType)` builds a `DimensionalCalculatedAttribute`; context keys are auto-wrapped in `[...]` (factory.ts:73). Its JAQL carries `type: 'calculated_dimension'` with `formula` + `context` (attributes.ts:674) and, only when known, the formula's result `datatype` (attributes.ts:684) — the optional `dataType` argument or the JAQL `datatype` it was read from. An unknown type is left off so the query client can resolve it from the server at query time, for a filter or highlight on the attribute only: a plain dimension is sent untyped, because the parse endpoint needs a data-designer permission and would fail a viewer's query. The filter editor and value formatting do not resolve it: a calculated attribute with no `dataType` is treated as text there (see [filter editor popover](../sdk-ui-filters/filter-editor-popover.md)), so the `customFormula` TSDoc tells callers to pass `dataType` for a formula that returns numbers.

`createCalculatedAttribute` (attributes.ts:1027), which reads a calculated dimension from filter or serialized JSON, gives it the compose code `attributeFactory.customFormula(title, formula, context[, datatype])` (attributes.ts:1049), so a filter on it can be translated by code. A stored `composeCode` is reused only on a serialized element (`__serializable`), never on raw dashboard JAQL. An untyped, non-aggregating `formula` entry in its context (a Fusion shared formula) becomes a nested calculated dimension, not a measure (`asCalculatedDimensionContextEntry`, utils.ts).

A datetime calculated dimension stored at a date level is a `DimensionalCalculatedLevelAttribute` (extends `DimensionalCalculatedAttribute`, implements `LevelAttribute`). Its `__serializable` is `'DimensionalCalculatedLevelAttribute'` and its element `type` is `MetadataTypes.DateLevel` (`'datelevel'`, attributes.ts:737), so code that dispatches on `type` handles it as a date column (sdk-ui `normalizeColumn` keeps its mask, so a widget save keeps level and mask). Its `jaql()` (attributes.ts:884) is the calculated-dimension JAQL plus the level fields and, when a format is set, `format.mask[<level key>]`; its `id` is the formula plus the level suffix; `serialize()` adds `granularity` and `format`. It is created only where a level is stored, read by `readCalculatedDimensionGranularity` (date-level-jaql.ts:186): the serialized `granularity`, or the JAQL level fields of a calculated dimension whose `datatype` is `'datetime'` (a level on one of another type is ignored, as filter compare ids ignore it):

- `createCalculatedAttribute` (attributes.ts:1072): serialized `granularity`/`format`, or JAQL level fields plus the `format.mask` entry of that level (`readStoredLevelFormat`).
- `createCalculatedAttributeHelper` (utils.ts:748, level read at :770): the mask is the widget's `datetimeFormat`, which the calculated-dimension branch of `createDimensionalElementFromJaql` passes on (utils.ts:806).

There is **no default level on read**: a calculated dimension with no stored level stays a plain `DimensionalCalculatedAttribute`. sdk-ui changes the level of one in place (`asCalculatedLevelAttribute` in `createLevelAttribute`, packages/sdk-ui/src/shared/utils/create-level-attribute.ts, which accepts any `LevelAttribute` and is the one re-level path of the filter editor and of the FilterWidget Time Frame, date Condition and Rank controls; `asCalculatedLevelAttribute` in the relative date filter tile), never by rebuilding a `DimensionalLevelAttribute` from a column it does not have.

Known limitation: a leveled calculated dimension keeps the plain compose code `attributeFactory.customFormula(...)`, so generated code (and NLQ JSON built from compose code) carries no level; no public factory expresses a leveled calculated dimension yet.

# How it connects

- All classes extend `DimensionalElement` and implement `Attribute`/`LevelAttribute` from [core-elements](./core-elements.md).
- `DimensionalDateDimension` constructs one `DimensionalLevelAttribute` per `DateLevels` entry as instance properties (`.Years`, `.Months`, …) and delegates `jaql()` to `defaultLevel` (`Years`) — dimensions.ts:574.
- `DimensionalDimension` attaches child attributes/dimensions as dynamic instance properties via `normalizeName` (dimensions.ts:157); its `jaql()` delegates to `defaultAttribute`, first nested dimension, or itself (dimensions.ts:257).
- `createAttribute`/`createDimension`/`createDateDimension` are what CLI-generated data-model files call — see [data-model-generation](./data-model-generation.md).
- `getDimensionsFromDataSourceFields` (utils.ts:17) turns Fusion `DataSourceField[]` responses into `Dimension[]` at runtime (used by sdk-ui filter/model hooks).
- Calculated attributes are the attribute counterpart of `measureFactory.customFormula` — see [measures](./measures.md).

# Invariants and traps

1. `sort()`, `format()`, `setGranularity()` must return new instances; constructor parameter order is long and positional — keep `title` last, matching the existing classes.
2. An attribute's `id` is its `expression`; a level attribute's `id` appends the lowercased level/bucket (attributes.ts:255, `getLevelIdSuffix`, date-level-jaql.ts:140) — two levels of the same column differ only by that suffix.
3. `composeCode` is derived from `expression` when not supplied, wrapping names needing normalization in `[[...]]` (attributes.ts:77) — do not bypass this when adding constructors.
4. `DimensionalCalculatedAttribute.jaql()` strips date granularity (`level`/`dateTimeLevel`/`bucket`) from context entries and adds raw `table`/`column` for calendar dims (attributes.ts:630-671) — a date in a calculated-dimension formula must operate on the raw column value, matching the Fusion UI. Preserve `datatype` on the JAQL when present, and never default it: a guessed `datatype` stops the query client from resolving the real one (attributes.ts:684).
5. Dimension child names that collide with reserved members (`id`, `name`, prototype getters) fall back to the attribute's expression as property name (dimensions.ts:121, utils.ts:100 `RESERVED_DIMENSION_CONFIG_KEYS`) — never assume `dim[columnName]` exists for every column.
6. `WeekOfYear` groups by week ordinal 1–53 across years and is rejected by engines without date-part support; it is not interchangeable with `Weeks` (types.ts:433-448).
7. `createCalculatedAttribute` (attributes.ts:1027) routes a raw JAQL context entry (no `type`/`__serializable`, e.g. a Fusion filter's `context` value) through `createDimensionalElementFromJaql` (utils.ts:792); only CSDK elements/serialized forms go through the generic `create()`. Feeding raw JAQL to `create()` yields a text `DimensionalDimension` that emits `datatype: 'text'` for every column and crashes when rebuilt (`setDimensions`).
8. Recognise a calculated dimension with `MetadataTypes.isCalculatedAttribute` (types.ts:257), which accepts both `__serializable` names; a leveled one also passes `isLevelAttribute` (interfaces.ts:457) and `isDimensionalCalculatedLevelAttribute`. `isDimensionalCalculatedAttribute` (attributes.ts:703) stays exact on purpose and does not match the leveled class. Code that needs "a date at a level" (CSV and Excel export, formula filter text) uses `isLevelAttribute`, not `isDimensionalLevelAttribute`, so a leveled calculated dimension is included.

# Related

- [Element model & JAQL serialization](./core-elements.md) - base class, MetadataTypes, jaql() contract
- [Measures & measureFactory](./measures.md) - aggregations built on top of attributes
- [Data model generation](./data-model-generation.md) - how generated DM code calls createAttribute/createDimension
- [Filters](./filters.md) - filters target attributes and level attributes
