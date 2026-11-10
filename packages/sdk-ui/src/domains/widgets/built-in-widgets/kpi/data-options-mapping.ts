import type { KpiComparison, KpiValueMode } from '@/types';

import type { WidgetDataOptionsMapping, WidgetSlotItems } from '../../widget-metadata/types';

const PREVIOUS_PERIOD = 'previous-period';

/**
 * The values of the KPI `comparison.type` setting, in the order of the settings schema.
 */
export const KPI_COMPARISON_TYPES = [
  PREVIOUS_PERIOD,
  'delta',
  'target',
  'value',
] as const satisfies readonly KpiComparison['type'][];

/**
 * The values of the KPI `valueMode` setting.
 */
export const KPI_VALUE_MODES = ['last', 'total'] as const satisfies readonly KpiValueMode[];

/**
 * The comparison types whose baseline is the `comparisonValue` slot: every type but
 * `'previous-period'`, which compares against the previous category bucket.
 */
export const KPI_COMPARISON_TYPES_WITH_VALUE = ['delta', 'value', 'target'] as const;

type KpiComparisonType = (typeof KPI_COMPARISON_TYPES)[number];

/**
 * Reads one key of an untyped object.
 *
 * @param source - The object to read.
 * @param key - The key to read.
 * @returns The value under the key, `undefined` when absent or when `source` is not an object.
 */
const readKey = (source: unknown, key: string): unknown =>
  typeof source === 'object' && source !== null ? Reflect.get(source, key) : undefined;

const isComparisonType = (value: unknown): value is KpiComparisonType =>
  KPI_COMPARISON_TYPES.some((type) => type === value);

const isValueMode = (value: unknown): value is KpiValueMode =>
  KPI_VALUE_MODES.some((mode) => mode === value);

/**
 * Builds the `comparison` data option from the selected type and the `comparisonValue` item.
 *
 * @param type - The `comparison.type` setting.
 * @param item - The item of the `comparisonValue` slot, if any.
 * @returns A complete comparison, or `undefined` when the type is unset, unknown, or needs a
 *   baseline the slot does not hold (a measure for `'delta'` and `'value'`; a measure or a number
 *   for `'target'`).
 */
const toComparison = (type: unknown, item: unknown): object | undefined => {
  if (type === PREVIOUS_PERIOD) return { type };
  if (item === undefined || item === null) return undefined;
  if (type === 'target') return { type, target: item };
  if ((type === 'delta' || type === 'value') && typeof item !== 'number')
    return { type, value: item };
  return undefined;
};

/**
 * Reads the type and the `comparisonValue` item back from a `comparison` data option.
 *
 * @param comparison - The `comparison` data option.
 * @returns The comparison type (when known) and its baseline item (when it has one).
 */
const fromComparison = (
  comparison: unknown,
): { readonly type?: KpiComparisonType; readonly item?: unknown } => {
  const type = readKey(comparison, 'type');
  if (!isComparisonType(type)) return {};
  if (type === PREVIOUS_PERIOD) return { type };
  return { type, item: readKey(comparison, type === 'target' ? 'target' : 'value') };
};

const firstItem = (slots: WidgetSlotItems, name: string): unknown => slots[name]?.[0];

const asItems = (value: unknown): readonly unknown[] => (value === undefined ? [] : [value]);

/**
 * Data options mapping of the built-in KPI chart.
 *
 * The `comparisonValue` slot holds the baseline of every comparison type that has one: it becomes
 * `comparison.value` for `'delta'` and `'value'` and `comparison.target` for `'target'` (a measure
 * or a fixed number). The type comes from the `comparison.type` setting, so switching the type
 * keeps the measure. `'previous-period'` reads no slot. It follows the subtype ↔ comparison type
 * table of the widget translator (`kpi/trend` → `'delta'`, `kpi/value` → `'value'`, `kpi/goal` →
 * `'target'`) but shares no code with it: the translator reads Fusion panels, this mapping SDK
 * columns.
 *
 * The legacy `target` slot is mapped to nothing. A selected type without a baseline yet gives no
 * `comparison`: `KpiChartDataOptions` cannot hold it, so that state lives only in the editor's
 * draft.
 *
 * Owns the keys `value`, `category`, `valueMode` and `comparison`.
 */
export const kpiDataOptionsMapping: WidgetDataOptionsMapping = {
  toDataOptions: ({ slots, settings }) => {
    const valueMode = readKey(settings, 'valueMode');
    return {
      value: firstItem(slots, 'value'),
      category: firstItem(slots, 'category'),
      valueMode: isValueMode(valueMode) ? valueMode : undefined,
      comparison: toComparison(
        readKey(readKey(settings, 'comparison'), 'type'),
        firstItem(slots, 'comparisonValue'),
      ),
    };
  },
  fromDataOptions: (dataOptions) => {
    const valueMode = readKey(dataOptions, 'valueMode');
    const { type, item } = fromComparison(readKey(dataOptions, 'comparison'));
    return {
      slots: {
        value: asItems(readKey(dataOptions, 'value')),
        category: asItems(readKey(dataOptions, 'category')),
        target: [],
        comparisonValue: asItems(item),
      },
      settings: {
        ...(isValueMode(valueMode) && { valueMode }),
        ...(type && { comparison: { type } }),
      },
    };
  },
};
