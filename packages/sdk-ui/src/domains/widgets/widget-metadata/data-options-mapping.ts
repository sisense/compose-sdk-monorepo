import camelCase from 'lodash-es/camelCase';

import { propertiesObjectOf } from './settings';
import type {
  DataPanelConfig,
  DataPanelInput,
  JsonSchema,
  WidgetBehavior,
  WidgetDataOptionsMapping,
  WidgetMetadata,
  WidgetSlotItems,
} from './types';

/**
 * Reads one key of an untyped object.
 *
 * @param source - The object to read.
 * @param key - The key to read.
 * @returns The value under the key, `undefined` when absent.
 */
const readKey = (source: object, key: string): unknown => Reflect.get(source, key);

/**
 * The top-level data options keys a `settings` schema declares: the keys of its `properties`.
 *
 * @param settings - The `settings` JSON Schema of a data panel config. A plugin's schema is
 *   runtime data, so one without readable `properties` declares no keys.
 * @returns The declared keys, in declaration order; empty when there is no schema.
 */
export const settingKeysOf = (settings: JsonSchema | undefined): readonly string[] =>
  Object.keys(propertiesObjectOf(settings));

/**
 * The data options key of a slot: the items of slot `name` are `dataOptions[camelCase(name)]`
 * (see `DataPanelInput.name`). The one place that applies the rule.
 *
 * @param name - The name of the slot.
 * @returns The data options key of the slot.
 */
export const slotDataOptionsKey = (name: string): string => camelCase(name);

/**
 * The data options value of one slot.
 *
 * @param input - The slot.
 * @param items - The slot's items.
 * @returns The first item for a `'single'` slot; `undefined` for a cleared `'optional-tuple'`
 *   slot, whose key is an optional one-item tuple; a copy of the items otherwise.
 */
const toSlotValue = (input: DataPanelInput, items: readonly unknown[]): unknown => {
  if (input.cardinality === 'single') return items[0];
  if (input.cardinality === 'optional-tuple') return items.length === 0 ? undefined : [...items];
  return [...items];
};

/**
 * The items of one slot, read back from its data options value.
 *
 * @param input - The slot.
 * @param value - The data options value of the slot.
 * @returns The slot's items; empty when the value is absent or not a list.
 */
const toSlotItems = (input: DataPanelInput, value: unknown): readonly unknown[] => {
  if (input.cardinality === 'single') return value === undefined ? [] : [value];
  // An `'optional-tuple'` key is a list when it holds one, and absent when the slot is cleared.
  return Array.isArray(value) ? value : [];
};

/**
 * The default data options mapping of a data panel: the items of slot `name` go to
 * `dataOptions[camelCase(name)]` (the first item for a `cardinality: 'single'` slot, the list
 * otherwise), and each setting the `settings` schema declares goes to the data options key of the
 * same name.
 *
 * The mapping owns only those keys. `toDataOptions` returns every owned key: a cleared slot gives
 * `[]` or `undefined`, never a missing key. `fromDataOptions` reads only owned keys; every other
 * data options key (for example `seriesToColorMap`) belongs to its own feature, and the editor
 * keeps it by overlaying the mapping's output on the previous data options.
 *
 * @param config - The data panel config of the widget type.
 * @returns The mapping. Pure.
 */
export const slotDataOptionsMapping = (
  config: DataPanelConfig | undefined,
): WidgetDataOptionsMapping => {
  const inputs = config?.inputs ?? [];
  const settingKeys = settingKeysOf(config?.settings);
  return {
    toDataOptions: ({ slots, settings }) => ({
      ...Object.fromEntries(settingKeys.map((key) => [key, readKey(settings, key)])),
      ...Object.fromEntries(
        inputs.map((input) => [
          slotDataOptionsKey(input.name),
          toSlotValue(input, slots[input.name] ?? []),
        ]),
      ),
    }),
    fromDataOptions: (dataOptions) => {
      const slots: WidgetSlotItems = Object.fromEntries(
        inputs.map((input) => [
          input.name,
          toSlotItems(input, readKey(dataOptions, slotDataOptionsKey(input.name))),
        ]),
      );
      const settings = Object.fromEntries(
        settingKeys.flatMap((key) => {
          const value = readKey(dataOptions, key);
          return value === undefined ? [] : [[key, value]];
        }),
      );
      return { slots, settings };
    },
  };
};

/**
 * The data options mapping of a widget type: its own `dataOptionsMapping`, or the default one over
 * its data panel ({@link slotDataOptionsMapping}).
 *
 * @param widget - The widget type's definition or built-in manifest: its data panel and its
 *   behaviour.
 * @returns The mapping the type's slots and settings go through.
 */
export const getDataOptionsMapping = (
  widget: Pick<WidgetMetadata, 'dataPanel'> & WidgetBehavior,
): WidgetDataOptionsMapping =>
  widget.dataOptionsMapping ?? slotDataOptionsMapping(widget.dataPanel?.config);
