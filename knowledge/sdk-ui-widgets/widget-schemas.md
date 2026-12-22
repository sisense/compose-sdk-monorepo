---
type: Module
title: Widget JSON Schemas
description: The `@sisense/sdk-ui/widget-schemas` entry — the generated JSON Schema of each built-in widget type's style options, the data options schema composed from a widget type's metadata, and the build-time generator and drift check behind them.
resource: packages/sdk-ui/src/modules/widget-schemas
tags: [sdk-ui, widgets, json-schema, generated, entry]
---

## Purpose

`widget-schemas` answers, in machine-readable form, what a widget type accepts: the JSON Schema
(draft 7) of a built-in type's style options, and the JSON Schema of the data options a widget type
takes in the SDK's chart JSON. In-company hosts and assistants read it to validate or generate
widget configuration without knowing the SDK's TypeScript types.

The two halves have different sources, and that is the whole shape of the module. Style options are
TypeScript types, so their schemas are **generated at build time**, one committed file per built-in
type, and loaded on demand. Data options are declared by [widget metadata](./widget-metadata.md), so
their schema is **composed at call time** from the type's slots, constraints and settings — which is
why a plugin gets one too.

## Entry point

Paths are relative to `packages/sdk-ui/src/modules/widget-schemas` unless they start with
`packages/` or `scripts/` (the latter relative to `packages/sdk-ui`).

| What                             | Where                                                                                                                                                           |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Entry barrel                     | `index.ts` → `public-api/widget-schemas.ts#getDataOptionsJsonSchema`, `#loadStyleOptionsJsonSchema`, `#getDataOptionsItemJsonSchema`                            |
| Style schema loader              | `loadStyleOptionsJsonSchema` — `style-schema-loader.ts#loadStyleOptionsJsonSchema`; `#STYLE_SCHEMA_LOADERS`; `#hasStyleSchema`                                  |
| Data options schema              | `getDataOptionsJsonSchema` — `data-options-schema.ts#anyOf`; `#SETTING_SCHEMA_OVERRIDES`                                                                        |
| Item schema accessor             | `getDataOptionsItemJsonSchema` — `item-schemas.ts#getDataOptionsItemJsonSchema`; `#DataOptionsItemKind`; `#ITEM_SCHEMAS`                                        |
| Freezing                         | `deepFreeze` — `deep-freeze.ts#deepFreeze`                                                                                                                      |
| Generator input maps (type-only) | `StyleOptionsOf` — `style-options-types.ts#StyleOptionsOf`; `WidgetSchemaItems` — `item-schema-types.ts#WidgetSchemaItems`                                      |
| Data options types (type-only)   | `DataOptionsOf` `data-options-types.ts#DataOptionsOf`, `#AlsoAcceptedDataOptionsOf`, `#KeyWithDataOptions`, `#KEYS_WITH_DATA_OPTIONS` — `data-options-types.ts` |
| Generated files                  | `item-schemas.generated.ts`, `data-options-reference.generated.ts`; one `style-schema.generated.ts` per built-in type                                           |
| Generator                        | `scripts/generate-widget-schemas/index.mjs#main` (`main`), `#writeOrCheck` (`writeOrCheck`)                                                                     |
| Entry registration               | `PACKAGE_ENTRIES['./widget-schemas']` — `scripts/public-api-check/index.cjs#PACKAGE_ENTRIES`                                                                    |

The entry is `@sisenseInternal` and **not** re-exported from `@sisense/sdk-ui/sisense-internal`: it
is the fourth entry serving that tier, beside
`./sisense-internal`, `./analytics-composer` and `./analytics-composer/node` (see [architecture overview](../architecture/overview.md),
invariant 9). Every SDK type the entry's functions reach is re-exported from
`public-api/widget-schemas.ts#BuiltInWidgetKey`, except the public ones (`DataPanelInput`, `ChartType`,
`WidgetType`), which stay released from `@sisense/sdk-ui` alone, and `JSONSchema7Definition`, which
belongs to `@types/json-schema` — now a runtime dependency of `sdk-ui`. The entry re-exports
neither `getWidgetMetadata` nor the condition helpers, and its module TSDoc says so
(`index.ts`): the metadata a caller passes in comes from the analytics-composer entries or,
for every registered type, from `useWidgetMetadata` on the in-company entry, and the helpers that
read a `visibleWhen` (`isValidCondition`, `evaluateCondition`, `isDataPanelInputVisible`) live on
those same analytics-composer entries. Carrying either here would load every widget manifest, or
the condition evaluator with its lodash imports, for a host that wanted one schema — the entry's
budget is 25 000 B against 23 986 B measured, and the helpers were measured at +1 986 B.

## Contract

### `loadStyleOptionsJsonSchema(key): Promise<JsonSchema | undefined>`

- One `import()` per built-in type (`style-schema-loader.ts#STYLE_SCHEMA_LOADERS`), so a code-splitting bundler
  ships one chunk per widget type. The map is keyed by `BuiltInWidgetKey`: a new built-in type does
  not compile until its schema is generated and listed.
- Any string is accepted (hosts pass runtime data). An unknown key and a `custom:` key both give
  `undefined`: a plugin's style options are the plugin's own.
- The schema describes the renderer of that SDK version: every property, its values, and each
  property's TSDoc as `description`. `@internal` and `@deprecated` properties and function-valued
  ones are left out; `@sisenseInternal` ones are kept. No generated `default` — the defaults a new
  widget starts with are `styleOptions.defaults` of its [metadata](./widget-metadata.md).

### `getDataOptionsJsonSchema(metadata): JsonSchema`

- Composed from `dataOptionsKeysOf(metadata)` (see [widget-metadata](./widget-metadata.md)) over the
  generated item schemas: slot keys get the dimension or measure item schema, bounded by the slot's
  `minItems` / `maxItems` and shaped by its cardinality; `required` holds the keys whose slot
  declares `minItems >= 1` and the settings the type's own `settings.required` names; each
  `constraints` rule becomes an `allOf` entry of `anyOf: [{ required: [key], … }, …]`, where a list
  key's branch also asks for `minItems: 1`, since a key that is there but empty fills no slot
  (`data-options-schema.ts#schemaOf`).
- `SETTING_SCHEMA_OVERRIDES` (`#SETTING_SCHEMA_OVERRIDES`) is the closed list of schemas that replace what a widget
  type's own `settings` declares, keyed by **the widget type that owns the setting** and then by
  the setting: `kpi.comparison` and `pivot.grandTotals`. `overrideOf` (`#overrideOf`) guards both lookups
  and takes settings alone, so a plugin reaches neither — whatever it names itself and whatever it
  names its slots or settings.
- A setting key that no override claims carries **what the type's own `settings` declare for it**,
  copied (`#asDeclaredSchema`): a boolean sub-schema as declared, since draft 7 reads `false`
  as "reject everything" and `true` as "accept everything"; the empty schema for anything that is
  not a schema, which a plugin's runtime metadata may hold; and the declared schema otherwise. The
  definitions such a schema refers to are carried into the root under the fixed namespace
  `Declared_` (`#declaredDefinitionsOf`), with every `#/definitions/` reference inside the
  copies rewritten to match (`#withNamespacedRefs`), so a declared name can never take a
  generated definition's place and a declared reference always resolves. No built-in type declares
  definitions of its own, so their schemas are unaffected.
- It describes the **chart JSON**, the format `translateChartFromJSON` reads, not the type's
  `*DataOptions` props: the props hold sdk-data objects, the JSON their serialized form.
- A type without a data panel gives a schema with no properties. `additionalProperties` is left
  open, matching how permissive the SDK is.
- A `custom:` metadata with slots composes like a built-in's, proven at runtime by the plugin
  fixture of `data-options-schema.test.ts`, which is the same fixture the NLQ widget translators
  round-trip (`packages/sdk-ui/src/modules/analytics-composer/__mocks__/mock-custom-widget-metadata.ts`):
  no path here is built-in-only, since the keys come from `dataPanel.config.inputs` and both
  `KEY_EXCEPTIONS` and `SETTING_SCHEMA_OVERRIDES` are looked up by key with a fallback.

### `getDataOptionsItemJsonSchema(kind): JsonSchema`

- Serves one generated item schema whole (`item-schemas.generated.ts#dimensionItemSchema`,
  `#measureItemSchema`) — the same constant `getDataOptionsJsonSchema` embeds in every slot of that
  kind, so the two paths cannot drift (`packages/sdk-ui/src/modules/widget-schemas/item-schemas.test.ts`).
  Standalone: it keeps its own `$schema` and `definitions`, which the composer strips
  (`data-options-schema.ts#bodyOf`) when it embeds the same schema.
- Takes the kind as an own key only (`item-schemas.ts#hasItemSchema`, the same `hasOwnProperty`
  shape as `style-schema-loader.ts#hasStyleSchema`) and throws a `TypeError` naming anything else,
  so a JavaScript host passing `__proto__` or `constructor` cannot reach `Object.prototype`
  through the map and have it frozen on the way out.
- It is one item of one kind, not a whole slot: a slot with `acceptsBoth` or `acceptsConstant`
  composes an `anyOf` of this schema plus the other kind's, plus a number
  (`data-options-schema.ts#itemSchemaOf`), so it accepts more than this schema does. Validate a
  slot against the composed data options schema.
- It describes the **chart JSON** item, not the `StyledColumn` / `StyledMeasureColumn` props:
  `column` is the item's identity and every other property is how it is styled or treated.
- Only the two item schemas are served. `kpiComparison` and `pivotGrandTotals`, the other two
  constants the generator emits, stay internal: both are settings of one built-in type and a host
  reads them from that type's composed schema (`#SETTING_SCHEMA_OVERRIDES`).
- A narrower dialect — the styled properties alone, say — is the caller's to derive, the same rule
  as the style schemas.

### Sharing and freezing

All three functions return deeply frozen values (`deep-freeze.ts#deepFreeze`), and the sub-schemas they embed are
shared between callers. **A caller that needs a different schema — a strict dialect, say — clones it
before changing it**; mutating in place would change it for every later caller.

### Generation and drift

`yarn widget-schemas:generate` (in `packages/sdk-ui`; `yarn workspace @sisense/sdk-ui widget-schemas:generate` from the repo root) runs
`scripts/generate-widget-schemas/index.mjs`, which reads three type-only maps and writes three kinds
of file:

| Map                 | Output                                                           |
| ------------------- | ---------------------------------------------------------------- |
| `StyleOptionsOf`    | `built-in-widgets/<key>/style-schema.generated.ts`, one per type |
| `WidgetSchemaItems` | `item-schemas.generated.ts`                                      |
| `DataOptionsOf`     | `data-options-reference.generated.ts`                            |

`yarn widget-schemas:check` re-generates into memory and fails on any difference, so a stale
generated file cannot be committed. CI runs it in the existing `public-api-check` job
(`.gitlab-ci.yml`), after the production build.

## How it connects

- **Metadata**: the key projection both this module and the NLQ translator read is
  `dataOptionsKeysOf` (`packages/sdk-ui/src/domains/widgets/widget-metadata/data-options-keys.ts#dataOptionsKeysOf`).
  See [widget-metadata](./widget-metadata.md).
- **Built-in manifests**: each type's generated style schema lives beside its manifest; see
  [built-in-widgets](./built-in-widgets.md).
- **Node-safety**: `scripts/node-entry-check/index.mjs#checkWidgetSchemas` loads the built entry (ESM and CJS) in
  plain Node with React forbidden and checks that every built-in type has a style schema and a data
  options schema.
- **Tests**: `data-options-agreement.test.ts` compares the generated reference with the manifests
  in both directions; `translator-fixture.test.ts` puts a fixture of every type through the
  translator and validates the output against its composed schema;
  `style-options-types.test.ts` asserts that `StyleOptionsOf` covers exactly the built-in widget
  keys and that each entry is the type the widget's own props accept; `item-schemas.test.ts`
  checks the served item schemas against the composed ones.

## Invariants and traps

1. **Generated files are never hand-edited.** They carry a `GENERATED FILE` banner and
   `/* eslint-disable */`; the fix for a wrong schema is in the source type or in the generator.
2. **The returned schemas are shared and frozen.** Clone before changing (see above).
3. **The entry stays React-free and Node-safe.** It reaches widget metadata and generated data only;
   `node-entry-check` enforces it on the built output.
4. **It is not re-exported from `sisense-internal`.** A host that wants schemas imports
   `@sisense/sdk-ui/widget-schemas`, and a script-bundle host builds that entry in.
5. **Two sources, two shapes.** Style schemas exist only for built-in types; data options schemas
   exist for any widget type with metadata, plugins included.

## Related

- [Widget metadata schema](./widget-metadata.md) - the declarations a data options schema is composed from
- [Built-in widget manifests](./built-in-widgets.md) - where each generated style schema lives
- [Monorepo architecture invariants](../architecture/overview.md) - invariant 9, the entries serving each release tag
