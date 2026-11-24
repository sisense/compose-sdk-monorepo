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

| What                             | Where                                                                                                                                          |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Entry barrel                     | `index.ts:30` → `public-api/widget-schemas.ts:8-9`                                                                                             |
| Style schema loader              | `loadStyleOptionsJsonSchema` — `style-schema-loader.ts:89`; `STYLE_SCHEMA_LOADERS` `:15`; `hasStyleSchema` `:52`                               |
| Data options schema              | `getDataOptionsJsonSchema` — `data-options-schema.ts:303`; `SETTING_SCHEMA_OVERRIDES` `:126`                                                   |
| Freezing                         | `deepFreeze` — `deep-freeze.ts:16`                                                                                                             |
| Generator input maps (type-only) | `StyleOptionsOf` — `style-options-types.ts:44`; `WidgetSchemaItems` — `item-schema-types.ts:17`                                                |
| Data options types (type-only)   | `DataOptionsOf` `:27`, `AlsoAcceptedDataOptionsOf` `:56`, `KeyWithDataOptions` `:61`, `KEYS_WITH_DATA_OPTIONS` `:67` — `data-options-types.ts` |
| Generated files                  | `item-schemas.generated.ts`, `data-options-reference.generated.ts`; one `style-schema.generated.ts` per built-in type                          |
| Generator                        | `scripts/generate-widget-schemas/index.mjs:104` (`main`), `:92` (`writeOrCheck`)                                                               |
| Entry registration               | `PACKAGE_ENTRIES['./widget-schemas']` — `scripts/public-api-check/index.cjs:77`                                                                |

The entry is `@sisenseInternal` and **not** re-exported from `@sisense/sdk-ui/sisense-internal`: it
is the fourth entry serving that tier, beside
`./sisense-internal`, `./analytics-composer` and `./analytics-composer/node` (see [architecture overview](../architecture/overview.md),
invariant 9). Every SDK type the two functions reach is re-exported from
`public-api/widget-schemas.ts:17-36`, except the public ones (`DataPanelInput`, `ChartType`,
`WidgetType`), which stay released from `@sisense/sdk-ui` alone, and `JSONSchema7Definition`, which
belongs to `@types/json-schema` — now a runtime dependency of `sdk-ui`. The entry re-exports
neither `getWidgetMetadata` nor the condition helpers, and its module TSDoc says so
(`index.ts:16-26`): the metadata a caller passes in comes from the analytics-composer entries or,
for every registered type, from `useWidgetMetadata` on the in-company entry, and the helpers that
read a `visibleWhen` (`isValidCondition`, `evaluateCondition`, `isDataPanelInputVisible`) live on
those same analytics-composer entries. Carrying either here would load every widget manifest, or
the condition evaluator with its lodash imports, for a host that wanted one schema — the entry's
budget is 25 000 B against 23 986 B measured, and the helpers were measured at +1 986 B.

## Contract

### `loadStyleOptionsJsonSchema(key): Promise<JsonSchema | undefined>`

- One `import()` per built-in type (`style-schema-loader.ts:15-42`), so a code-splitting bundler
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
  (`data-options-schema.ts:237-271`).
- `SETTING_SCHEMA_OVERRIDES` (`:126-129`) is the closed list of schemas that replace what a widget
  type's own `settings` declares, keyed by **the widget type that owns the setting** and then by
  the setting: `kpi.comparison` and `pivot.grandTotals`. `overrideOf` (`:140`) guards both lookups
  and takes settings alone, so a plugin reaches neither — whatever it names itself and whatever it
  names its slots or settings.
- A setting key that no override claims carries **what the type's own `settings` declare for it**,
  copied (`asDeclaredSchema` `:91`): a boolean sub-schema as declared, since draft 7 reads `false`
  as "reject everything" and `true` as "accept everything"; the empty schema for anything that is
  not a schema, which a plugin's runtime metadata may hold; and the declared schema otherwise. The
  definitions such a schema refers to are carried into the root under the fixed namespace
  `Declared_` (`declaredDefinitionsOf` `:105`), with every `#/definitions/` reference inside the
  copies rewritten to match (`withNamespacedRefs` `:66`), so a declared name can never take a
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

### Sharing and freezing

Both functions return deeply frozen values (`deep-freeze.ts:16`), and the sub-schemas they embed are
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
  `dataOptionsKeysOf` (`packages/sdk-ui/src/domains/widgets/widget-metadata/data-options-keys.ts:127`).
  See [widget-metadata](./widget-metadata.md).
- **Built-in manifests**: each type's generated style schema lives beside its manifest; see
  [built-in-widgets](./built-in-widgets.md).
- **Node-safety**: `scripts/node-entry-check/index.mjs:131` loads the built entry (ESM and CJS) in
  plain Node with React forbidden and checks that every built-in type has a style schema and a data
  options schema.
- **Tests**: `data-options-agreement.test.ts:72` compares the generated reference with the manifests
  in both directions; `translator-fixture.test.ts:93` puts a fixture of every type through the
  translator and validates the output against its composed schema;
  `style-options-types.test.ts:73` asserts that `StyleOptionsOf` covers exactly the built-in widget
  keys and that each entry is the type the widget's own props accept.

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
