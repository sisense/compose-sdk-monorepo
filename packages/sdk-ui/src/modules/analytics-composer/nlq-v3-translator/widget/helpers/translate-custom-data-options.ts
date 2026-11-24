/**
 * The data options of a custom widget, read and written by the data slots its widget type
 * declares.
 *
 * A custom widget whose key the given metadata view holds with declared slots is translated by
 * those slots exactly as a chart is by its, through the same key projection (`dataOptionsKeysOf`),
 * the same item translators (`translateSingleAxisFromJSON` / `translateSingleAxisToJSON`, which
 * the pivot table also writes its slots with) and the same value rules (`fillsItsSlot` for the
 * cross-slot constraints, the content of the value for a slot that accepts items of either type).
 * A widget type the view does not hold, or one that declares no slot, has no key to translate by,
 * so its `dataOptions` is passed through as opaque JSON, as it always has been.
 *
 * Each direction divides the work as the chart path divides it: the WRITER is a projection of the
 * props and validates nothing, classifying every item by its content alone, while the READER
 * enforces the shape — the declared type of the slot, its cardinality and the cross-slot rules.
 *
 * `GenericDataOptions` is an open record and a plugin may read keys its data panel never declares,
 * so a key the type does not declare is data, not an error: both directions copy it through, after
 * the declared keys, as the dashboard's own persistence path keeps it.
 */
import { customWidgetKey } from '@/domains/widgets/widget-identity/widget-key.js';
import type { DataOptionsKey } from '@/domains/widgets/widget-metadata/data-options-keys.js';
import { dataOptionsKeysOf } from '@/domains/widgets/widget-metadata/data-options-keys.js';
import type { WidgetMetadata } from '@/domains/widgets/widget-metadata/types.js';
import type { GenericDataOptions } from '@/types.js';

import type { NlqTranslationError, NlqTranslationResult } from '../../../types.js';
import type { AxisType } from '../../shared/data-options/translate-axis-from-json.js';
import { translateSingleAxisFromJSON } from '../../shared/data-options/translate-axis-from-json.js';
import { translateSingleAxisToJSON } from '../../shared/data-options/translate-axis-to-json.js';
import {
  fillsItsSlot,
  holdsDimensionContent,
  isDimensionAxisContent,
} from '../../shared/data-options/value-shape.js';
import { dataOptionsPath } from '../../shared/utils/error-path.js';
import { isRecordStringUnknown } from '../../types.js';
import type { InternalDataSchemaContext } from '../../types.js';

/**
 * The metadata of one custom widget type, when the given view describes its data panel: the view
 * holds its key and the type declares at least one data slot.
 *
 * @param widgetMetadata - The widget types the translation is validated against, when the caller
 *   gave one.
 * @param customWidgetType - The custom widget type of the widget being translated.
 * @returns Its metadata, or `undefined` when the view describes no slots for it — the
 *   pass-through case.
 */
export const customWidgetSlotMetadata = (
  widgetMetadata: readonly WidgetMetadata[] | undefined,
  customWidgetType: string,
): WidgetMetadata | undefined => {
  if (!widgetMetadata) return undefined;
  const key = customWidgetKey(customWidgetType);
  const metadata = widgetMetadata.find((widget) => widget.key === key);
  return metadata?.dataPanel?.config?.inputs?.length ? metadata : undefined;
};

/**
 * Whether a record holds a key as an OWN property: a slot or setting named `constructor` or
 * `toString` must read as absent when the record does not carry it, not as the inherited member.
 * `Object.hasOwn` is not in the package's `lib`, hence the call through the prototype.
 *
 * @param record - The record to read.
 * @param key - The key to look for.
 * @returns Whether the record itself holds the key.
 */
const hasOwnKey = (record: Record<string, unknown>, key: string): boolean =>
  Object.prototype.hasOwnProperty.call(record, key);

/** A data options key that holds the items of a data slot, of the slot's own type. */
type ItemsDataOptionsKey = DataOptionsKey & { readonly kind: 'dimension' | 'measure' };

/** One key of the translated record, in the order the keys are written. */
type DataOptionsEntry = readonly [string, unknown];

/**
 * Whether a data options key holds data items rather than plain data: a slot's items, which are
 * translated, against a declared setting or feature state, which passes through as it stands.
 *
 * @param key - The data options key.
 * @returns Whether its value is translated as items.
 */
const holdsItems = (key: DataOptionsKey): key is ItemsDataOptionsKey =>
  key.kind === 'dimension' || key.kind === 'measure';

/**
 * Whether a slot holds ONE ITEM rather than a list, as the chart translator reads the same two
 * cardinalities: `'single'` and `'optional-tuple'` both hold one.
 *
 * @param key - The data options key of the slot.
 * @returns Whether the slot holds one item.
 */
const holdsOneItem = (key: DataOptionsKey): boolean =>
  key.cardinality === 'single' || key.cardinality === 'optional-tuple';

/**
 * The cross-slot rules of the widget type that none of its data options fills. Each rule asks for
 * at least one of the slots it names to be FILLED, and a rule that names no key the type holds
 * states nothing, so it is left out rather than kept as a rule nothing could satisfy.
 *
 * @param metadata - The metadata of the widget type.
 * @param keys - Its data options keys.
 * @param dataOptionsRecord - The data options to check, keyed as the JSON is.
 * @returns One list of keys per unsatisfied rule.
 */
const unsatisfiedConstraints = (
  metadata: WidgetMetadata,
  keys: readonly DataOptionsKey[],
  dataOptionsRecord: Record<string, unknown>,
): readonly (readonly string[])[] =>
  (metadata.dataPanel?.config?.constraints ?? []).flatMap((constraint) => {
    const anyOf = constraint.anyOf.flatMap((slotName) => {
      const key = keys.find(({ slotName: name }) => name === slotName);
      return key === undefined ? [] : [key.key];
    });
    if (anyOf.length === 0) return [];
    return anyOf.some((axisKey) => fillsItsSlot(dataOptionsRecord, axisKey)) ? [] : [anyOf];
  });

/**
 * Moves an error of one item translated on its own to the item's place in the slot: the item
 * translators are given a one-item list, so every error they report names index `0`.
 *
 * @param axisKey - The data options key of the slot.
 * @param index - The item's index in the slot.
 * @returns The error at the item's own index, with any path INSIDE the item kept.
 */
const atItemIndex =
  (axisKey: string, index: number) =>
  (error: NlqTranslationError): NlqTranslationError => {
    const keyPath = dataOptionsPath(axisKey);
    if (!error.path.startsWith(keyPath)) return error;
    const inner = error.path.slice(keyPath.length).replace(/^\[0\]/, '');
    return { ...error, path: dataOptionsPath(axisKey, index) + inner };
  };

/**
 * The shape error of one slot's value: the value sent for it has a shape the slot cannot hold.
 *
 * The same rules the chart translator reads (`shapeErrorOf`,
 * `chart/helpers/translate-data-options.ts`), over the same two cardinalities:
 *
 * - a slot that holds ONE ITEM takes a bare item or a one-item list; an EMPTY LIST clears it,
 *   which is this check's one error when the slot is required, since the missing check reads
 *   presence alone and an empty list is present; a list of several items is an error;
 * - a slot that holds a LIST takes any list, the empty list included, for a required slot as much
 *   as for an optional one — callers build such data options today — and rejects a bare item.
 *
 * A slot's `minItems` and `maxItems` go unread here, exactly as they do for a chart: the composed
 * data options JSON Schema states them, and the two are closed together or not at all.
 *
 * @param key - The data options key of the slot.
 * @param value - The value sent for it; `null` and absent are left to the missing check.
 * @param customWidgetType - The custom widget type, for the message.
 * @returns The error, or `undefined` when the slot can hold the value.
 */
const shapeErrorOf = (
  key: ItemsDataOptionsKey,
  value: unknown,
  customWidgetType: string,
): NlqTranslationError | undefined => {
  if (value == null) return undefined;
  const slot = `Slot '${key.key}' of custom widget type '${customWidgetType}'`;
  const errorWith = (message: string): NlqTranslationError => ({
    path: dataOptionsPath(key.key),
    input: value,
    message,
  });
  if (holdsOneItem(key)) {
    if (!Array.isArray(value) || value.length === 1) return undefined;
    if (value.length === 0) {
      return key.required
        ? errorWith(`${slot} is required, but an empty list clears it.`)
        : undefined;
    }
    return errorWith(`${slot} holds one item, but a list of ${value.length} items was sent.`);
  }
  return Array.isArray(value)
    ? undefined
    : errorWith(`${slot} holds a list of items, but a single item was sent.`);
};

/**
 * Whether one value of a slot is the FIXED NUMBER a slot that declares `acceptsConstant` takes
 * instead of an item — the composed data options JSON Schema offers it as an alternative to the
 * item schema.
 *
 * A fixed number is kept as it stands in both directions, at its place in the slot, so a slot
 * saved with `0` keeps it: it is a number in the JSON and the same number in the translated
 * `GenericDataOptions`, where the slot's value is a list like any other slot's.
 *
 * @param key - The data options key of the slot.
 * @param item - One value of the slot.
 * @returns Whether the item is a fixed number the slot accepts.
 */
const isFixedNumber = (key: ItemsDataOptionsKey, item: unknown): boolean =>
  key.acceptsConstant === true && typeof item === 'number';

/**
 * The items of one slot, translated one by one so each is read by its own content: a slot that
 * declares `acceptsBoth` may hold dimensions and measures in one list, and each item reaches the
 * translator of its own type, in its original position — the rule the chart writer reads for a
 * mixed axis (`chart/translate-chart-to-json.ts`).
 *
 * @param key - The data options key of the slot.
 * @param value - The value sent for it, one item or a list.
 * @param context - The data source and schema index of the translation.
 * @param errors - Collects the errors found.
 * @returns The slot's items, in their original order.
 */
const translateSlotItemsFromJSON = (
  key: ItemsDataOptionsKey,
  value: unknown,
  context: InternalDataSchemaContext,
  errors: NlqTranslationError[],
): unknown[] => {
  if (value == null) return [];
  const items: readonly unknown[] = Array.isArray(value) ? value : [value];
  return items.flatMap((item, index) => {
    if (isFixedNumber(key, item)) return [item];
    const axisType: AxisType = key.acceptsBoth
      ? holdsDimensionContent(item)
        ? 'dimension'
        : 'measure'
      : key.kind;
    const itemErrors: NlqTranslationError[] = [];
    const translated = translateSingleAxisFromJSON(key.key, [item], axisType, context, itemErrors);
    errors.push(...itemErrors.map(atItemIndex(key.key, index)));
    return translated ?? [];
  });
};

/**
 * Translates the `dataOptions` of a custom widget from JSON by the slots its type declares.
 *
 * Every declared key is present in the result, in declared order, with `[]` for a slot the JSON
 * leaves out. The two directions differ in shape on purpose, each following the format it writes:
 *
 * - the JSON side follows the composed data options JSON Schema (`getDataOptionsJsonSchema`),
 *   where a slot that declares `cardinality: 'single'` is ONE ITEM — read here from a bare item or
 *   from a one-item list, as the chart translator reads such a key;
 * - the PROPS side is always a list, because a custom widget's data options are a
 *   `GenericDataOptions`, whose values are lists: the one item of a `'single'` slot is stored as
 *   `[item]`, and {@link translateCustomDataOptionsToJSON} writes it back as one item.
 *
 * A slot that declares `minItems >= 1` is required, the shape of each slot's value is checked as
 * the chart translator checks a chart's ({@link shapeErrorOf}), and each cross-slot rule of the
 * type asks for at least one of the slots it names, as for a chart. A declared SETTING passes
 * through as it stands and is not checked here even when the type's `settings` schema requires it:
 * the chart path reads required of slot keys alone, and the composed data options JSON Schema
 * states the required settings for both.
 *
 * A key the type does not declare is copied through as it stands, after the declared keys.
 *
 * @param dataOptionsJSON - The `dataOptions` of the custom widget JSON.
 * @param metadata - The metadata of the widget type.
 * @param customWidgetType - The custom widget type, for the error messages.
 * @param context - The data source and schema index of the translation.
 * @returns The translated data options, or the errors found.
 */
export const translateCustomDataOptionsFromJSON = (
  dataOptionsJSON: Record<string, unknown> | undefined,
  metadata: WidgetMetadata,
  customWidgetType: string,
  context: InternalDataSchemaContext,
): NlqTranslationResult<GenericDataOptions> => {
  if (dataOptionsJSON !== undefined && !isRecordStringUnknown(dataOptionsJSON)) {
    // The model may send anything under the key. Reported as an error, as the chart reader
    // reports its own non-record `dataOptions`, rather than thrown out of the translation.
    return {
      success: false,
      errors: [
        {
          path: dataOptionsPath(-1),
          input: dataOptionsJSON,
          message: `The dataOptions of custom widget type '${customWidgetType}' must be an object.`,
        },
      ],
    };
  }
  const json = dataOptionsJSON ?? {};
  const keys = dataOptionsKeysOf(metadata);
  const declared = new Set(keys.map((key) => key.key));
  const errors: NlqTranslationError[] = [];
  const entries: DataOptionsEntry[] = [];

  for (const key of keys) {
    const value = hasOwnKey(json, key.key) ? json[key.key] : undefined;
    if (!holdsItems(key)) {
      // A declared setting and the feature state no slot describes are plain data (a mode, a
      // flag), not items, so they pass through as they stand, as they do for a chart.
      if (hasOwnKey(json, key.key)) {
        entries.push([key.key, value]);
      }
      continue;
    }
    if (key.required && value == null) {
      errors.push({
        path: dataOptionsPath(key.key),
        input: null,
        message: `Custom widget type '${customWidgetType}' requires '${key.key}'.`,
      });
      continue;
    }
    const shapeError = shapeErrorOf(key, value, customWidgetType);
    if (shapeError) {
      errors.push(shapeError);
      continue;
    }
    entries.push([key.key, translateSlotItemsFromJSON(key, value, context, errors)]);
  }

  for (const anyOf of unsatisfiedConstraints(metadata, keys, json)) {
    errors.push({
      path: dataOptionsPath(-1),
      input: json,
      message: `Custom widget type '${customWidgetType}' requires at least one of: ${anyOf.join(
        ', ',
      )}.`,
    });
  }

  // A key the type does not declare is data the plugin may read, kept after the declared keys, as
  // the dashboard's persistence path keeps it.
  for (const [jsonKey, value] of Object.entries(json)) {
    if (!declared.has(jsonKey)) {
      entries.push([jsonKey, value]);
    }
  }

  if (errors.length > 0) {
    return { success: false, errors };
  }
  // Built with `Object.fromEntries`, so every key is an OWN property: a parsed JSON record may
  // carry an own `__proto__` key, which plain assignment would send to the inherited setter and
  // lose. Each declared value is built by the shared axis translators, so the result is a
  // GenericDataOptions; an undeclared key carries whatever the plugin saved under it.
  return { success: true, data: Object.fromEntries(entries) as GenericDataOptions };
};

/**
 * Plain JSON of a value the slots do not describe: a key of the widget type's own, or one it
 * declares no more. Serializes CSDK elements through their `toJSON()`, as the whole pass-through
 * does, so the result is plain JSON like the rest of the widget JSON.
 *
 * Serialized as a PROPERTY of an object rather than on its own, so a value JSON omits — `undefined`
 * itself, or anything whose `toJSON()` returns it — gives `undefined` here, the way the whole-record
 * pass-through omits such a property, instead of `JSON.parse(undefined)` and the `SyntaxError` it
 * throws. The caller leaves such a key out.
 *
 * @param value - The saved value.
 * @returns Its plain JSON form, `undefined` when JSON omits it.
 */
const asPlainJson = (value: unknown): unknown =>
  (JSON.parse(JSON.stringify({ value })) as { value?: unknown }).value;

/**
 * {@link asPlainJson} as a result rather than a throw: a value `JSON.stringify` cannot serialize —
 * a cycle, a `BigInt`, a `toJSON()` that throws — is reported on the key instead of escaping the
 * translation and taking the errors collected so far with it. The opaque path reports the same
 * failure the same way.
 *
 * @param key - The data options key the value sits under.
 * @param value - The saved value.
 * @param errors - Collects the errors found.
 * @returns Its plain JSON form, or `undefined` when JSON omits it or it cannot be serialized.
 */
const plainJsonOrError = (key: string, value: unknown, errors: NlqTranslationError[]): unknown => {
  try {
    return asPlainJson(value);
  } catch (error) {
    errors.push({
      path: dataOptionsPath(key),
      input: value,
      message: `Failed to serialize the '${key}' data option of the custom widget: ${
        error instanceof Error ? error.message : 'Unknown error'
      }`,
    });
    return undefined;
  }
};

/**
 * The items of one slot as JSON, written one by one so each is written by its own CONTENT —
 * whatever type the slot declares, exactly as the chart writer writes every item of every axis.
 * The reverse direction keeps the declared type and reads the content only where the slot leaves
 * the answer to it (`acceptsBoth`), as the chart reader does.
 *
 * @param key - The data options key of the slot.
 * @param value - The value the props hold for it.
 * @param errors - Collects the errors found.
 * @returns The slot's items as JSON, in their original order.
 */
const translateSlotItemsToJSON = (
  key: ItemsDataOptionsKey,
  value: unknown,
  errors: NlqTranslationError[],
): unknown[] => {
  if (value == null) return [];
  const items: readonly unknown[] = Array.isArray(value) ? value : [value];
  return items.flatMap((item, index) => {
    if (isFixedNumber(key, item)) return [item];
    // Every item is written by its CONTENT, whatever its slot declares, exactly as the chart
    // writer writes one (`isDimensionAxisContent(item)`, `chart/translate-chart-to-json.ts:187`):
    // the writer is a projection of the props and validates nothing, so an Attribute saved under
    // a measure slot is written as the dimension JSON it is — and rejected on read, as the chart
    // reader rejects dimension JSON under `value`.
    const axisType: AxisType = isDimensionAxisContent(item) ? 'dimension' : 'measure';
    const translated = translateSingleAxisToJSON(key.key, [item], axisType);
    if (translated.success) return translated.data;
    errors.push(...translated.errors.map(atItemIndex(key.key, index)));
    return [];
  });
};

/**
 * Translates the `dataOptions` of a custom widget to JSON by the slots its type declares: the
 * reverse of {@link translateCustomDataOptionsFromJSON}.
 *
 * This writer is a PROJECTION of the props and validates nothing; the reader enforces the shape.
 * So a slot that declares `cardinality: 'single'` is written as ONE ITEM — the shape the composed
 * data options JSON Schema describes for it — only when the props hold exactly one; holding none
 * or several, it is written as the LIST the props hold, neither truncated nor reported here, and
 * the reader rejects it with its shape message. Each item is written by its own CONTENT, whatever
 * type its slot declares, as the chart writer writes one, so an Attribute saved under a measure
 * slot is written as dimension JSON and rejected on read. A key the props leave out is left out.
 * Required slots and cross-slot constraints are likewise checked on read, on both paths, so props
 * with an empty required slot are written here and rejected when they are read back, exactly as a
 * chart with an empty required key is today.
 *
 * A key the props hold that the type does not declare is copied through as plain JSON, after the
 * declared keys, so a plugin's own keys and the saved items of a slot it declares no more both
 * survive. Such a key round-trips as JSON rather than as props: the writer serializes what it
 * holds and the reader copies that blob back, so a CSDK element saved under an undeclared key
 * returns as its serialized JSON, not as the element.
 *
 * @param dataOptions - The `dataOptions` of the custom widget props.
 * @param metadata - The metadata of the widget type.
 * @returns The data options as JSON, or the errors found.
 */
export const translateCustomDataOptionsToJSON = (
  dataOptions: Record<string, unknown>,
  metadata: WidgetMetadata,
): NlqTranslationResult<Record<string, unknown>> => {
  const keys = dataOptionsKeysOf(metadata);
  const declared = new Set(keys.map((key) => key.key));
  const errors: NlqTranslationError[] = [];
  const entries: DataOptionsEntry[] = [];

  for (const key of keys) {
    if (!hasOwnKey(dataOptions, key.key)) continue;
    const value = dataOptions[key.key];
    if (!holdsItems(key)) {
      const plain = plainJsonOrError(key.key, value, errors);
      if (plain !== undefined) {
        entries.push([key.key, plain]);
      }
      continue;
    }
    const written = translateSlotItemsToJSON(key, value, errors);
    if (key.cardinality === 'single' && written.length === 1) {
      // ONE item is written as that item: the shape the composed schema describes for such a slot.
      // Anything else the props hold — no item, or several — is written as the LIST it is, never
      // truncated to the first item and never an error here: the writer is a projection of the
      // props, and the reader rejects a list of several with its shape message, as it rejects a
      // chart's two items under a `cardinality: 'single'` key.
      entries.push([key.key, written[0]]);
      continue;
    }
    entries.push([key.key, written]);
  }

  for (const [savedKey, value] of Object.entries(dataOptions)) {
    if (!declared.has(savedKey)) {
      const plain = plainJsonOrError(savedKey, value, errors);
      if (plain !== undefined) {
        entries.push([savedKey, plain]);
      }
    }
  }

  if (errors.length > 0) {
    return { success: false, errors };
  }
  // Own properties throughout, as the other direction builds them: see `Object.fromEntries` there.
  return { success: true, data: Object.fromEntries(entries) };
};
