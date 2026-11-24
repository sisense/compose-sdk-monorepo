---
type: Module
title: Widget metadata schema
description: The plain-data schema that describes one widget type — `WidgetMetadata`, the `BuiltInWidget` manifest shape, the data-panel config with its slots, settings schema and `Condition` language, the slot-to-data-options mapping, and the loading skeleton variants.
resource: packages/sdk-ui/src/domains/widgets/widget-metadata
tags: [sdk-ui, widgets, metadata, data-panel]
---

## Purpose

`widget-metadata` defines what a widget type declares about itself, for built-in types and plugins alike: identity, name, abilities, data slots, settings, style defaults. The metadata is plain data without functions, so a host editor or an assistant reads it to build a data panel or validate chart JSON without loading React. This directory holds the schema and its pure readers; the values live in [built-in-widgets](./built-in-widgets.md) and in plugin manifests.

## Entry point

Paths are relative to `packages/sdk-ui/src/domains/widgets/widget-metadata`. "sisense-internal" = `packages/sdk-ui/src/modules/sisense-internal/public-api/sisense-internal.ts`.

| What                                | Where                                                                                                                                                                                                      |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Metadata (@sisenseInternal)         | `WidgetMetadata<K>` — `types.ts:389`; sisense-internal `:63-70`                                                                                                                                            |
| Behaviour (not exported)            | `WidgetBehavior` `:447`, `WidgetDataOptionsMapping` `:357`, `WidgetSlotItems` `:343` — `types.ts`                                                                                                          |
| Slot (@beta)                        | `DataPanelInput` — `types.ts:101`; re-exported by `packages/sdk-ui/src/infra/plugins/widget-plugins/types.ts:14` → `packages/sdk-ui/src/public-api/beta.ts:34`                                             |
| Data panel (@sisenseInternal)       | `DataPanelConfig` `:296`, `DataPanelColoringMode` `:32`, `DataPanelItemCapability` `:60`, `JsonSchema` `:289`, `VisualizationSkeletonVariant` `:481` — `types.ts`                                          |
| Field lists (not exported)          | `METADATA_FIELDS` `:458`, `BEHAVIOR_FIELDS` `:474` — `types.ts`                                                                                                                                            |
| Manifest (not exported)             | `BuiltInWidget` `:15`, `defineBuiltInWidget` `:36` — `built-in-widget.ts`                                                                                                                                  |
| Conditions (@sisenseInternal)       | `Condition` `:47`, `ConditionContext` `:60`, `isValidCondition` `:191`, `evaluateCondition` `:246`, `WithVisibleWhen` `:257`, `isDataPanelInputVisible` `:274` — `condition.ts`; sisense-internal `:54-63` |
| Data options mapping (not exported) | `settingKeysOf` `:30`, `slotDataOptionsKey` `:40`, `slotDataOptionsMapping` `:83`, `getDataOptionsMapping` `:124` — `data-options-mapping.ts`                                                              |
| Data options keys (not exported)    | `dataOptionsKeysOf` `:130`, `DataOptionsKey` `:27`, `KEY_EXCEPTIONS` `:64`, `MEMBER_COLORS_KEY` `:86` — `data-options-keys.ts`                                                                             |
| Settings (not exported)             | `WidgetSetting` `:32`, `settingsOf` `:66`, `settingDefaultsOf` `:90`, `propertiesObjectOf` `:19` — `settings.ts`                                                                                           |
| Slot presets (not exported)         | `defineSlots` `:15`, `NEVER_VISIBLE` `:21`, `CARTESIAN_SLOTS` `:27`, `PIE_SLOTS` `:77`, `FUNNEL_SLOTS` `:91` — `slot-presets.ts`                                                                           |
| Skeleton (not exported)             | `loadingSkeletonOf` — `loading-skeleton.ts:11`                                                                                                                                                             |

The @sisenseInternal types, `Condition` among them, and the three condition functions are also re-exported from both `analytics-composer` entries — the React-dependent one (`packages/sdk-ui/src/modules/analytics-composer/index.ts:43-60`) and the React-free `analytics-composer/node` (`packages/sdk-ui/src/modules/analytics-composer/index-node.ts:28-45`), so a Node-side consumer evaluates `visibleWhen` without the React-dependent in-company entry. The `widget-schemas` entry re-exports the types its two schema functions reach, `Condition` among them, but none of the three functions and neither `ConditionContext` nor `WithVisibleWhen` (`packages/sdk-ui/src/modules/widget-schemas/public-api/widget-schemas.ts:17-36`): the evaluator would bring its lodash imports into an entry sized for schemas alone, so its module TSDoc points a host at the analytics-composer entries instead.

## Contract

### `WidgetMetadata<K extends WidgetKey>` (`types.ts:389-441`)

| Field                   | Type                           | Required | Notes                                                                            |
| ----------------------- | ------------------------------ | -------- | -------------------------------------------------------------------------------- |
| `key`                   | `K`                            | yes      | see [widget-identity](./widget-identity.md)                                      |
| `displayName`           | `string`                       | yes      |                                                                                  |
| `description`           | `string`                       | no       | required on `BuiltInWidget` (`built-in-widget.ts:23`)                            |
| `widgetType`            | `WidgetType`                   | no       | set on every entry; required on `BuiltInWidget` (`built-in-widget.ts:17`)        |
| `chartType`             | `ChartType`                    | no       | chart types only                                                                 |
| `customWidgetType`      | `string`                       | no       | bare type name, no `custom:` prefix; set exactly when `widgetType` is `'custom'` |
| `fusionType`            | `FusionWidgetType`             | no       | canonical Fusion DTO `type`                                                      |
| `fusionTypeAliases`     | `readonly FusionWidgetType[]`  | no       | other DTO types read as this type                                                |
| `dataPanel.config`      | `DataPanelConfig`              | no       | slots, constraints, settings, selection, selection mode                          |
| `styleOptions.defaults` | `object`                       | no       | the type's own style defaults                                                    |
| `abilities`             | `WidgetAbilities`              | yes      | always complete                                                                  |
| `loadingSkeleton`       | `VisualizationSkeletonVariant` | no       | reader default `'generic'` (`loading-skeleton.ts:13`)                            |

`WidgetBehavior` adds `dataOptionsMapping?: WidgetDataOptionsMapping` (`:448-454`): functions, kept out of the metadata. `BuiltInWidget = WidgetMetadata<BuiltInWidgetKey> & WidgetBehavior` with `widgetType` and `description` required.

### `DataPanelConfig` (`types.ts:295-335`)

| Field           | Type                                               | Meaning                                                                                                                                                                                                        |
| --------------- | -------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `inputs`        | `readonly DataPanelInput[]`                        | data slots, in display order                                                                                                                                                                                   |
| `constraints`   | `readonly { anyOf: readonly string[] }[]`          | per rule, at least one named input has items                                                                                                                                                                   |
| `settings`      | `JsonSchema`                                       | JSON Schema of the data options that are not slots                                                                                                                                                             |
| `selection`     | `readonly string[]`                                | inputs driving cross-filter selection, in order; names an input that can hold a dimension (`type: 'dimension'`, or any input with `acceptsBoth`); default: every data options key holding a non-measure column |
| `selectionMode` | `'items' \| 'hierarchyLevel' \| 'identifyingPath'` | how a clicked point's entries in those inputs become selections; default `'items'`; a host ignores a value it does not know                                                                                    |

`JsonSchema` is an alias of `JSONSchema7` from `@types/json-schema` (`types.ts:288`), a runtime
dependency of `sdk-ui`. Readers therefore get typed `properties`, `required` and `default`
instead of sniffing a plain object, and a schema the SDK returns is accepted anywhere
`JSONSchema7` is expected.

`DataPanelInput` fields (`types.ts:101-278`): `name`, `displayName`, `type: 'dimension' | 'measure'`, `acceptsBoth`, `minItems`, `maxItems`, `cardinality: 'array' | 'single' | 'optional-tuple'`, `allowRange`, `acceptsConstant`, `dataTypes`, `canSort`, `maxSortedItems`, `canFormat`, `canColor`, `coloringModes`, `allowDimensionColor`, `canColorMembers`, `itemCapabilities`, `visibleWhen`, `autoPopulated`, `description`.

Enumerations (`types.ts:32`, `:60-65`, verbatim):

```ts
export type DataPanelColoringMode = 'single' | 'range' | 'condition';

export type DataPanelItemCapability =
  | 'y2Axis'
  | 'seriesType'
  | 'dataBars'
  | 'continuous'
  | 'nullAsZero';
```

### Condition language (`condition.ts:47-53`, verbatim)

```ts
export type Condition =
  | { readonly path: string; readonly equals: unknown }
  | { readonly path: string; readonly in: readonly unknown[] }
  | { readonly slot: string; readonly minItems: number }
  | { readonly all: readonly Condition[] }
  | { readonly any: readonly Condition[] }
  | { readonly not: Condition };
```

- `path` is a dot path into `{ chartType, dataOptions, styleOptions, settings }` of `ConditionContext` (`:170-179`); a missing path reads `undefined`. `equals` / `in` use deep equality. `{ slot, minItems }` reads `context.slotItemCounts` (`:226-227`).
- `all: []` is true, `any: []` is false. `NEVER_VISIBLE` is `{ any: [] }` (`slot-presets.ts:21`).
- A node must hold exactly the keys of one variant (`VARIANT_KEYS`, `:112-119`); anything else makes the whole condition invalid.

| Function                                  | Returns                                                                  |
| ----------------------------------------- | ------------------------------------------------------------------------ |
| `isValidCondition(value)`                 | `true` when every node is a recognized variant                           |
| `evaluateCondition(condition, context)`   | `boolean`, or `undefined` for an invalid condition                       |
| `isDataPanelInputVisible(input, context)` | `true` without `visibleWhen`; `evaluateCondition(...) ?? true` otherwise |

### Data options mapping

`getDataOptionsMapping(widget)` returns `widget.dataOptionsMapping` or the default `slotDataOptionsMapping(widget.dataPanel?.config)` (`data-options-mapping.ts:124-127`).

| Default rule (`:83-114`)          | Result                                                       |
| --------------------------------- | ------------------------------------------------------------ |
| slot `name`                       | `dataOptions[camelCase(name)]` (`slotDataOptionsKey`, `:40`) |
| `cardinality: 'single'`           | first item, not a list                                       |
| `cardinality: 'optional-tuple'`   | list, or `undefined` when cleared                            |
| otherwise                         | copy of the item list; `[]` when cleared                     |
| each key of `settings.properties` | data options key of the same name                            |

### Data options keys

`dataOptionsKeysOf(widget)` (`data-options-keys.ts:130-152`) projects, in one place, which keys a
widget type's `dataOptions` holds and what each holds: its slots in slot order (key, `slotName`,
`kind`, `cardinality`, `required`, the item limits), then the keys its `settings` declares — each
`required` exactly when `settings.required` names it — then `seriesToColorMap` when any slot has
`canColorMembers` (`:86-91`), then the named exceptions.

`KEY_EXCEPTIONS` (`:64-82`) is the closed list where a type's keys differ from its declarations:
`kpi` drops the `target` and `comparisonValue` slots (its own mapping maps them elsewhere), and
`boxplot` adds `outliers` for its precomputed shape. Both are recorded exceptions of the metadata
contract, not drift.

The NLQ translator's `toChartTypeAxes` and the composed data options schema both read it, so chart
JSON validation and the published schema cannot disagree about a type's keys. The `kind` of a key
is also what tells the translator whether the key holds dimensions or measures; a key whose slot
sets `acceptsBoth` fixes neither, and the translator reads such a key from the content of its
value.

### Settings

`settingsOf(schema)` flattens `properties` to `{ path, schema, required }` at any depth, parent before children (`settings.ts:66-79`). `settingDefaultsOf(schema)` collects each declared `default` (`:90-99`). Both read `properties` through `propertiesObjectOf` (`:19-20`), which gives `{}` for anything that is not an object of sub-schemas, and skip boolean sub-schemas (`true` / `false`): a plugin's schema is runtime data, so a malformed one declares no settings rather than a list of characters or indexes.

### Loading skeleton (`types.ts:481-502`, verbatim)

```text
kpi kpicard columns bars line area scatter boxplot pie polar sunburst funnel sankey treemap
calendar table pivot areamap scattermap narrative generic
```

## How it connects

- **Manifests** declare the values: every `manifest.ts` under [built-in-widgets](./built-in-widgets.md) calls `defineBuiltInWidget`, except the tabber manifest, which exports a plain object literal; the cartesian, pie and funnel manifests share the presets of `slot-presets.ts`.
- **Plugins**: a plugin's `customWidget.dataPanel.config.inputs` is `DataPanelInput[]` (`packages/sdk-ui/src/infra/plugins/widget-plugins/types.ts:142`). Registration checks each slot's `visibleWhen` with `isValidCondition` and warns (`packages/sdk-ui/src/infra/plugins/data-slot-checks.ts:138-141`).
- **Chart JSON translation**: `toChartTypeAxes` (`packages/sdk-ui/src/modules/analytics-composer/nlq-v3-translator/chart/helpers/chart-type-schemas.ts:146`) restates `dataOptionsKeysOf` in the translator's vocabulary (valid, required, single-value, optional-tuple, array, setting and empty-list axes, the item type of each key, and the type's cross-slot rules in its own keys) over the output of `getWidgetMetadata()`. The translator holds no list of key names and names no chart type: `isDimensionAxisType` (`../axis-type-detection.ts:72`) answers from the slot, over the metadata view it is given (`isDimensionAxisIn` `:35`), falling back to the item type every widget type agrees on (`sharedAxisTypes`, `chart-type-schemas.ts:235`) and, where they do not agree — `value`, a measure everywhere but the box plot, where it is a numeric attribute — to the content of the value, and the "at least one of" errors come from `constraints` (`toAnyOfAxes` `:124`). Three separate rules read a data options key, and they must not be folded into one:

  1. The cross-slot rules ask whether a key FILLS its slot (`fillsItsSlot`, `../shared/data-options/value-shape.ts:53` — shared with the custom widget translator): present, not null, and, when the value is a list, holding at least one item — so a key sent as an empty list answers no `anyOf`.
  2. The missing-required check reads presence alone (`translate-data-options.ts:254-273`): a key sent as an empty list is present, so it reports nothing about it. For a key that holds a list rule 3 accepts it too, as the translator always has, but that is not the final answer: rule 1 reads the same key and `fillsItsSlot` answers no for an empty list, so a cross-slot rule naming it can still reject the chart JSON. The live case is an OPTIONAL list key — an indicator sent `{ value: [] }` and nothing else passes rules 2 and 3 and fails rule 1 with `Chart type 'indicator' requires at least one of: value, secondary, min, max.` — because no key is both required and named in an `anyOf`: the only two `anyOf` constraints are the scatter's `['x', 'y']`, both `cardinality: 'single'` (`../built-in-widgets/scatter/manifest.ts:88`, `:25`, `:33`), and the indicator's four slots, which declare neither a cardinality nor `minItems`, so they are optional list keys (`../built-in-widgets/indicator/manifest.ts:61`). For a key that holds ONE ITEM an empty list clears the key, which rule 3 reports when the key is required.
  3. The SHAPE check asks whether the value has a shape the key can hold (`shapeErrorOf`, `translate-data-options.ts:161`), reported with the other per-key errors and before any value is translated (`:279-287`). It reads the slot's cardinality, and `'single'` and `'optional-tuple'` answer alike because both hold one item: a bare item or a one-item list fills such a key; an EMPTY LIST CLEARS it, which is no error for an optional key — the key is then ABSENT from the result rather than present with the value `undefined` (`:379`) — and exactly one error for a required key, since rule 2 will not report it; a list of several items is an error. A key that holds a list takes any list, the empty list included, and rejects a value that is not a list, so the bare-item passthrough (`:383`) is now reachable only for a key no slot fixes a shape for. A key that fills no slot — a setting, a flag, the member colors — has no shape of its own and is left alone, as is a value that is absent or null, which rule 2 answers, so no key is reported twice. Cardinality is all it reads: a slot's `maxItems` is not enforced here (an areamap `geo` sent two items still translates to a two-item list).
     Where the check and the composed schema part, exhaustively — each of these is a value the translator accepts and `schemaOf` (`packages/sdk-ui/src/modules/widget-schemas/data-options-schema.ts:218-246`) rejects, each softer on purpose because callers send that shape today, and all of them closed together by the one move that has callers take their key shapes from these schemas, never one without the other:

     - a `'single'` key sent a one-item list (`fillsAKeyThatHoldsOneItem`, `translate-data-options.ts:95`), or an empty list that clears an optional one: the schema gives such a key the item schema itself (`data-options-schema.ts:234`), so it takes a bare item and no list at all;
     - an `'optional-tuple'` key sent a bare item, or an empty list that clears it: the schema gives such a key `{ type: 'array', items, minItems: 1, maxItems: 1 }` (`:235-245`), so it takes the one-item list alone — the one shape of the three on which the two agree for such a key;
     - a REQUIRED key that holds a list sent the empty list (`fillsAKeyThatHoldsAList`, `translate-data-options.ts:111`): the schema states the slot's `minItems` (`:242`), which is at least one for exactly the keys the translator reads as required (`isRequired`, `data-options-keys.ts:99`, `:112-113`).

     A cross-slot branch is a separate statement and asks a list key for `minItems: 1` while a `'single'` key need only be present (`filledKeyOf`, `data-options-schema.ts:281-284`). Beyond shape, a slot's `minItems` and `maxItems` go unread by the check, so a value outside those bounds translates here and fails there.

- **Custom widget JSON translation**: the NLQ widget translators read and write a plugin's data options by the same keys, when the caller supplies the metadata view.

  - _Lookup and options._ `customWidgetSlotMetadata` (`packages/sdk-ui/src/modules/analytics-composer/nlq-v3-translator/widget/helpers/translate-custom-data-options.ts:50`) finds the entry by `customWidgetKey(customWidgetType)` and keeps it only when it declares slots. The view travels in ONE carrier for both directions, `NlqTranslationOptions.widgetMetadata` (`packages/sdk-ui/src/modules/analytics-composer/types.ts:459`), an optional SECOND ARGUMENT of every translator that can read or write a widget: `translateChartFromJSON` (`chart/translate-chart-from-json.ts:82`, which uses it in place of its own `getWidgetMetadata()` call, `:109`), `translatePivotTableFromJSON` (`pivot-table/translate-pivot-table-from-json.ts:30`, which accepts it for one shared signature and reads it nowhere: its data options keys are fixed), `translateWidgetFromJSON` (`widget/translate-widget-from-json.ts:54`, `:133`), `translateDashboardFromJSON` (`dashboard/translate-dashboard-from-json.ts:82`), `translateWidgetToJSON` (`widget/translate-widget-to-json.ts:111`) and `translateDashboardToJSON` (`dashboard/translate-dashboard-to-json.ts:77`). Both dashboard functions pass it to every widget whatever its data source (`translate-dashboard-from-json.ts:116`), and the widget translator passes it to the chart or pivot sub-translator through the envelope (`widget/helpers/translate-envelope-widget-from-json.ts:62`). It is NOT on the `DataSchemaContext` (`types.ts:417`): a context describes one data source while the widget types are one set per application, so a view there would have to be repeated on every entry of `MultiDataSchemaContext` (`:468`), and an entry that left it out would pass its custom widgets through with no error. A supplied view REPLACES the built-in one rather than extending it, for every widget family.

  - _From JSON._ `translateCustomDataOptionsFromJSON` (`translate-custom-data-options.ts:263`) rejects a `dataOptions` that is not a record with one error at `dataOptions`, "The dataOptions of custom widget type '<type>' must be an object.", as the chart reader rejects its own; otherwise it projects the entry's keys with `dataOptionsKeysOf` and builds a `GenericDataOptions` in declared order. A declared SLOT is always present, `[]` when the JSON leaves it out; a declared SETTING is present only when the JSON carries it (`if (hasOwnKey(json, key.key))`, an OWN-property check so a slot or setting named `constructor` reads as absent), so an omitted setting yields no key at all rather than an empty one — the same distinction the chart reader makes.
  - _To JSON._ `translateCustomDataOptionsToJSON` (`:443`) writes item JSON per declared key through the shared `translateSingleAxisToJSON`, and writes only the keys the props hold — it is a projection of the props, not a validator. It classifies EVERY item by its content alone, whatever type the item's slot declares (`isDimensionAxisContent(item)`, `chart/translate-chart-to-json.ts:187` verbatim), so an Attribute stored under a measure slot is written as dimension JSON and rejected on read, as the chart reader rejects dimension JSON under `value`. The reader, by contrast, keeps the declared type and reads the content only for a slot that `acceptsBoth`. The two sides of each path divide the work the same way: the writer validates nothing, the reader enforces the shape.
  - _The three chart rules hold here too_, read from the slots rather than from a chart type: the missing-required check (a slot with `minItems >= 1`), the shape check (`shapeErrorOf` `:159`, the same two cardinalities and the same softness as the chart's) and the cross-slot rules (`unsatisfiedConstraints` `:108`, over the shared `fillsItsSlot`), with the chart's message `… requires at least one of: …`. A declared SETTING passes through unchecked, as it does for a chart, whose `requiredAxes` are its slot keys alone; the composed schema states the required settings for both.
  - _Three shapes are each direction's own._ A slot that declares `cardinality: 'single'` is ONE ITEM in the JSON, the shape the composed schema gives it, and `[item]` in the props, because `GenericDataOptions` holds lists. Props that hold anything else under such a slot are written as the LIST they hold, never truncated to the first item and never an error on write, and the reader rejects the list with its shape message — as a chart writer writes two items under a `cardinality: 'single'` key and the reader rejects them. A slot's `maxItems` is not checked on read in either direction (`shapeErrorOf` reads cardinality alone, `translate-data-options.ts:140-142`), so 60 items under a `maxItems: 50` key translate here and are rejected only by the composed schema. A slot that declares `acceptsConstant` may hold a FIXED NUMBER instead of an item, which both directions keep as it stands at its place in the slot, `0` included. A slot that declares `acceptsBoth` is decided by the content of its value on READ, EACH ITEM by its own and in its original position (`holdsDimensionContent`, `../shared/data-options/value-shape.ts:102`, which the chart reader reads too; a calculated dimension is an `attributeFactory` call and reads as a dimension, not as a measure — the one behaviour this function changed when it moved). On WRITE the content decides for every slot, `acceptsBoth` or not (`isDimensionAxisContent`, `:116`).
  - _Undeclared keys are data, not an error._ `GenericDataOptions` is an open record, a plugin may read keys its data panel never declares, and the dashboard's persistence path keeps such keys after the declared ones, so both directions copy them through after the declared keys. Such a key round-trips as JSON, not as props: the writer serializes what the props hold and the reader copies that blob back, so a CSDK element saved under an undeclared key returns as its serialized JSON rather than as the element (`translate-widget-to-json.test.ts`, "round-trips the fixture, undeclared key included"). Both build their record with `Object.fromEntries`, so a key named `__proto__` stays an own property. A value `JSON.stringify` cannot serialize is reported on its key rather than thrown (`plainJsonOrError` `:370`), as the whole-object path already did.
  - _Deliberate differences._ The whole-object pass-through applies when no view is given, or when no entry of the view declares slots for the widget's key — with a matching entry, declared slots are translated and only the UNDECLARED keys are copied unchanged. The two shapes are not interchangeable where they differ: data options written without a view hold the serialized props, whose item shape a view-aware read rejects, so such an export has to be re-exported before it can be read with a view. That is a property of the VALUES, not of opting in — a widget whose written data options carry no item the two shapes disagree on (every declared slot optional and left empty, no constraints) reads back with a view unchanged, because the reader supplies `[]` for each omitted slot. A reader that passes no view still reads any of them exactly as before. And a `custom:` key never enters `chartTypeAxesMetadata` (`chart-type-schemas.ts:183-190`, filtered by `widgetType === 'chart'`) — a difference in the table, not in the code.

- **Widget schemas**: `getDataOptionsJsonSchema` composes a type's data options JSON Schema from the same keys, and the generated style schemas sit beside the manifests; see [widget-schemas](./widget-schemas.md).
- **Skeletons**: `loadingSkeletonOf(widgetMetadataOf*Key(...))` in `packages/sdk-ui/src/domains/visualizations/components/chart/chart.tsx:52`, `../components/chart-widget/chart-widget.tsx:84`, `../components/pivot-table-widget/pivot-table-widget.tsx:105` and `../components/widget-by-id/widget-by-id.tsx:193-196`.
- **Host editors** outside this repo consume `evaluateCondition`, `isDataPanelInputVisible` and the types through the `sisense-internal` entry; Node-side consumers take the same three functions from `analytics-composer/node`, which carries serialization, the chart JSON translation and the widget metadata besides; the three functions themselves import only `lodash-es/get` and `lodash-es/isEqual` (`condition.ts:1-2`), so they bring nothing React-bound into that entry. In-repo, `evaluateCondition`, `isDataPanelInputVisible`, `getDataOptionsMapping`, `settingsOf` and `settingDefaultsOf` are called only by tests and the demo page `packages/sdk-ui/src/__demo__/pages/widgets/widget-metadata-inspector-demo`.
- **Definitions** intersect the metadata with React parts; see [widget-definitions](./widget-definitions.md).

## Invariants and traps

1. Metadata stays plain data: it must survive `JSON.stringify`, `structuredClone` and `postMessage` (`types.ts:371-375`), for a plugin's entry as for a built-in one — a narrowed promise would be a branch on "is this a plugin". A plugin's declaration is made plain at the boundary, when it registers (`asPlainData` over `customWidget.dataPanel` in `packages/sdk-ui/src/infra/plugins/validate-plugins.ts`), not in this projection. Functions go on `WidgetBehavior`; add a new behaviour field to `BEHAVIOR_FIELDS` so `getWidgetMetadata` strips it. `allFieldsOf` makes a missing entry in either field list a compile error (`:458-474`).
2. A slot list is a persistence format: append only; never rename, remove or reorder a slot or change its `type` (`slot-presets.ts:9-10`). Retire a slot with `visibleWhen: NEVER_VISIBLE`.
3. Slot names are camelCase. A saved widget reloads items under `camelCase(name)`, so any other name changes after a round trip. Plugin hosts reserve `filters` and `color` (`types.ts:102-119`).
4. A `visibleWhen` on a mode reads `settings.*`, never the data option the mode produces; that data option exists only once the slot is filled, so the slot would stay hidden (`condition.ts:22-26`).
5. An unreadable `visibleWhen` shows the slot (`condition.ts:274-278`): a host never hides a slot that may hold saved data because of a rule it cannot read.
6. A mapping owns only its slot keys and setting keys. `toDataOptions` returns every owned key; editors overlay its output on the previous data options to keep keys such as `seriesToColorMap` (`data-options-mapping.ts:75-78`).
7. Every setting named in a `required` array declares a `default` (`types.ts:311-312`); a test over the built-in manifests enforces it (`../built-in-widgets/settings-defaults.test.ts:81`).
8. `defineBuiltInWidget` rejects fields `BuiltInWidget` does not declare at compile time (`built-in-widget.ts:36-38`); add the field to the interface with its first reader.
9. The `key` is an opaque identity: a reader never parses it. The family is `widgetType`, set on every entry, and a custom type's bare name is `customWidgetType`, set exactly when `widgetType` is `'custom'` — the tabber manifest, both plugin builders (see [widget-definitions](./widget-definitions.md)). The field stays optional on `WidgetMetadata`: `BuiltInWidget` requires it, the builders set it.
10. `DataPanelInput` is @beta while the rest of the schema is @sisenseInternal: one declaration cannot carry both levels, so the public slot type is released from the main entry only.

## Related

- [Built-in widget manifests](./built-in-widgets.md) - the values of this schema for SDK-shipped types
- [Widget JSON Schemas](./widget-schemas.md) - the entry that publishes these declarations as JSON Schema
- [Widget keys, abilities and descriptors](./widget-identity.md) - `WidgetKey`, `WidgetAbilities`, the metadata lookup
- [Widget definition registry](./widget-definitions.md) - metadata plus React parts
- [CustomWidget](./custom-widget.md) - renders plugin widgets declared with this schema
- [WidgetById and Fusion widget translation](./widget-by-id.md) - reads `fusionType` and skeletons
