/**
 * The data options keys of a widget type, projected from its slots and declared settings.
 *
 * The one place that answers "which keys does this widget type's `dataOptions` hold, and what does
 * each hold": the NLQ translator validates chart JSON with it and the widget schemas compose the
 * data options JSON Schema from it. A new widget type therefore needs no entry here.
 *
 * React-free: it reads the widget metadata and nothing else.
 */
import { settingKeysOf, slotDataOptionsKey } from './data-options-mapping';
import type { DataPanelInput, WidgetMetadata } from './types';

/**
 * What one data options key holds:
 *
 * - `'dimension'` / `'measure'` — the items of a data slot of that type.
 * - `'setting'` — a value the type's `settings` schema declares (a mode, a flag).
 * - `'other'` — feature state the type's slots and settings do not declare, such as the member
 *   colors of a slot that offers them.
 */
export type DataOptionsKeyKind = 'dimension' | 'measure' | 'setting' | 'other';

/** The shape of one data options key: one item, a list, or an optional one-item tuple. */
export type DataOptionsKeyCardinality = 'array' | 'single' | 'optional-tuple';

/** One data options key of a widget type. */
export interface DataOptionsKey {
  /** The `dataOptions` key itself. */
  readonly key: string;
  /** The name of the slot the key comes from; absent for settings and feature state. */
  readonly slotName?: string;
  /** What the key holds. */
  readonly kind: DataOptionsKeyKind;
  /** The shape of the key's value. Always `'array'` for a setting or feature state. */
  readonly cardinality: DataOptionsKeyCardinality;
  /**
   * Whether the key must hold a value: its slot declares `minItems >= 1`, or the type's `settings`
   * schema lists the setting in its own `required`.
   */
  readonly required: boolean;
  /** The slot's `minItems`, when it declares one. */
  readonly minItems?: number;
  /** The slot's `maxItems`, when it declares one. */
  readonly maxItems?: number;
  /** Whether the slot also accepts a fixed number instead of an item. */
  readonly acceptsConstant?: boolean;
  /** Whether the slot accepts items of the other type than its own too. */
  readonly acceptsBoth?: boolean;
}

/**
 * The named exceptions where the data options keys of a widget type differ from its declared slots
 * and settings. A widget type that is not listed needs no entry: its keys are its slots and its
 * settings.
 *
 * Both entries are recorded exceptions of the widget metadata contract, not drift:
 *
 * - `kpi` maps the `target` slot (legacy, mapped to nothing) and the `comparisonValue` slot (the
 *   baseline of the `comparison` data option) through its own data options mapping, so neither is
 *   a data options key of its own. That mapping is a function, so the metadata cannot carry it.
 * - `boxplot` also accepts precomputed box values, whose data options hold an `outliers` key that
 *   has no slot. Its `outliersEnabled` setting is a declared key and is projected as usual.
 */
const KEY_EXCEPTIONS: Readonly<
  Record<
    string,
    {
      /** Slot names the type's own mapping maps elsewhere, so they are no data options keys. */
      readonly withoutSlots?: readonly string[];
      /** Keys the type accepts that neither a slot nor a setting declares. */
      readonly extraKeys?: readonly DataOptionsKey[];
    }
  >
> = {
  kpi: { withoutSlots: ['target', 'comparisonValue'] },
  boxplot: {
    extraKeys: [{ key: 'outliers', kind: 'measure', cardinality: 'array', required: false }],
  },
};

/**
 * The member colors key. A widget type accepts it exactly when a slot of its own offers member
 * colors: it holds the member colors of such a slot. It belongs to its own feature, not to the
 * type's data options mapping (see `WidgetDataOptionsMapping`), so no widget type declares it.
 */
const MEMBER_COLORS_KEY: DataOptionsKey = {
  key: 'seriesToColorMap',
  kind: 'other',
  cardinality: 'array',
  required: false,
};

/**
 * Whether a slot with this `minItems` must hold an item.
 *
 * @param minItems - The slot's `minItems`, when it declares one.
 * @returns `true` when the slot must hold at least one item.
 */
const isRequired = (minItems: number | undefined): boolean => (minItems ?? 0) >= 1;

/**
 * The data options key of one slot.
 *
 * @param slot - The data slot.
 * @returns The key it fills, with its kind and shape.
 */
const toSlotKey = (slot: DataPanelInput): DataOptionsKey => ({
  key: slotDataOptionsKey(slot.name),
  slotName: slot.name,
  kind: slot.type,
  cardinality: slot.cardinality ?? 'array',
  required: isRequired(slot.minItems),
  ...(slot.minItems === undefined ? {} : { minItems: slot.minItems }),
  ...(slot.maxItems === undefined ? {} : { maxItems: slot.maxItems }),
  ...(slot.acceptsConstant === undefined ? {} : { acceptsConstant: slot.acceptsConstant }),
  ...(slot.acceptsBoth === undefined ? {} : { acceptsBoth: true }),
});

/**
 * Projects the data options keys of one widget type: the keys its slots fill, the keys its
 * `settings` schema declares, the member colors key when one of its slots offers member colors,
 * and the named exceptions above.
 *
 * The keys come in that order: slots in slot order first, then settings in declaration order, then
 * the keys that neither declares.
 *
 * @param widget - The metadata of the widget type.
 * @returns Its data options keys, in order. Empty when the type has no data panel.
 */
export const dataOptionsKeysOf = (widget: WidgetMetadata): readonly DataOptionsKey[] => {
  const config = widget.dataPanel?.config;
  const exception = KEY_EXCEPTIONS[widget.key] ?? {};
  const mappedElsewhere = new Set(exception.withoutSlots ?? []);
  const slots = (config?.inputs ?? []).filter((slot) => !mappedElsewhere.has(slot.name));
  const slotKeys = slots.map(toSlotKey);
  // A setting the type's own `settings` schema requires is required of its data options too; a
  // declared `default` does not make it optional.
  const requiredSettings = new Set(config?.settings?.required ?? []);
  const settingKeys: readonly DataOptionsKey[] = settingKeysOf(config?.settings).map((key) => ({
    key,
    kind: 'setting',
    cardinality: 'array',
    required: requiredSettings.has(key),
  }));
  const offersMemberColors = slots.some((slot) => slot.canColorMembers);
  return [
    ...slotKeys,
    ...settingKeys,
    ...(offersMemberColors ? [MEMBER_COLORS_KEY] : []),
    ...(exception.extraKeys ?? []),
  ];
};
