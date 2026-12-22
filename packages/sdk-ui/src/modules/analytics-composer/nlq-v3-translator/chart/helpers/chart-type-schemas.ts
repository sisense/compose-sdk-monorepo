/**
 * Schema metadata for chart JSON translation.
 *
 * The per-chart-type tables are projections of the widget metadata the caller validates against,
 * not hand-written lists: the data options keys of a chart type are its data slots plus the keys
 * its `settings` schema declares, a key is required when its slot declares `minItems >= 1`, and a
 * key holds one value when its slot declares `cardinality: 'single'`. A chart type also accepts
 * `seriesToColorMap` when one of its slots declares `canColorMembers`, since that key holds the
 * member colors of such a slot. A key holds dimensions or measures by the type of its slot, and is
 * left to its content when the slot accepts both. A new chart type therefore works here without
 * editing this file.
 *
 * The translator never resolves metadata itself: every projection takes the metadata as a required
 * parameter, so it validates exactly the view its caller was given.
 */
import { ALL_CHART_TYPES } from '@/domains/visualizations/core/chart-options-processor/translations/types.js';
import type { DataOptionsKey } from '@/domains/widgets/widget-metadata/data-options-keys.js';
import { dataOptionsKeysOf } from '@/domains/widgets/widget-metadata/data-options-keys.js';
import type { WidgetMetadata } from '@/domains/widgets/widget-metadata/types.js';
import type { ChartType } from '@/types.js';

/** Module-private set of chart types valid for NLQ translation (excludes 'image'). */
const validChartTypesSet = new Set(
  (ALL_CHART_TYPES as readonly string[]).filter((t) => t !== 'image'),
);

/**
 * Returns a defensive copy of the set of valid chart types.
 *
 * @returns A new set of the chart types valid for NLQ translation.
 */
export function getValidChartTypes(): Set<string> {
  return new Set(validChartTypesSet);
}

/** Frozen array of chart types valid for NLQ translation (excludes 'image'). */
export const VALID_CHART_TYPES_ARRAY = Object.freeze([...validChartTypesSet]);

/** Top-level ChartJSON keys. */
export const CHART_JSON_TOP_LEVEL_KEYS = [
  'chartType',
  'dataOptions',
  'styleOptions',
  'filters',
  'highlights',
] as const;

/** The data options keys, required keys and single-value keys of one chart type. */
export interface ChartTypeAxes {
  /** Every data options key the chart type accepts. */
  readonly validAxes: ReadonlySet<string>;
  /** The keys whose slot declares `minItems >= 1`, in slot order. */
  readonly requiredAxes: readonly string[];
  /** The keys whose slot declares `cardinality: 'single'`: they hold one item, not a list. */
  readonly singleValueAxes: ReadonlySet<string>;
  /**
   * The keys whose slot declares `cardinality: 'optional-tuple'`: they hold a one-item tuple while
   * the slot holds an item, and `undefined` once it is cleared — never an empty list.
   */
  readonly optionalTupleAxes: ReadonlySet<string>;
  /**
   * The keys whose slot declares `cardinality: 'array'`: they hold a list, of any length and the
   * empty list included. Settings, feature state and the keys no slot declares are not among them:
   * they fill no slot, so the metadata fixes no shape for what they hold.
   */
  readonly arrayAxes: ReadonlySet<string>;
  /**
   * The keys the `settings` schema declares. They are plain data (a mode, a flag), not data
   * items, so the translator passes them through instead of translating columns.
   */
  readonly settingAxes: ReadonlySet<string>;
  /**
   * The optional list keys. A chart JSON that leaves one out means an empty list, so the
   * translator fills it with `[]`. Required keys and the keys of `'single'` or `'optional-tuple'`
   * slots are not among them: those are absent rather than empty when the slot is cleared.
   */
  readonly emptyListAxes: ReadonlySet<string>;
  /**
   * The item type of each key whose slot fixes it: `'dimension'` or `'measure'`. A key whose slot
   * accepts items of either type is absent, and so are the settings and the feature state no slot
   * describes: what those hold is decided by their content, not by the metadata.
   */
  readonly axisTypes: Readonly<Record<string, AxisItemType>>;
  /**
   * The cross-slot rules of the chart type, in its own data options keys: for each rule, at least
   * one of its keys must hold a value. A rule that names no key the chart type holds states
   * nothing and is left out.
   */
  readonly anyOfAxes: readonly (readonly string[])[];
}

/** What the items of a data options key are: dimensions or measures. */
export type AxisItemType = 'dimension' | 'measure';

/**
 * The item type one data options key fixes.
 *
 * @param key - The data options key.
 * @returns Its item type, or `undefined` when the metadata fixes none: the slot accepts items of
 *   either type, or the key is a setting or feature state rather than a slot.
 */
const axisTypeOf = (key: DataOptionsKey): AxisItemType | undefined =>
  (key.kind === 'dimension' || key.kind === 'measure') && !key.acceptsBoth ? key.kind : undefined;

/**
 * The item types of the keys of one widget type, keyed by data options key.
 *
 * @param keys - The data options keys of the widget type.
 * @returns The item type of each key whose slot fixes one.
 */
const toAxisTypes = (keys: readonly DataOptionsKey[]): Readonly<Record<string, AxisItemType>> =>
  Object.fromEntries(
    keys.flatMap((key) => {
      const axisType = axisTypeOf(key);
      return axisType === undefined ? [] : [[key.key, axisType] as const];
    }),
  );

/**
 * The cross-slot rules of one widget type, in its data options keys: each rule asks for at least
 * one of the keys it names. A rule that names no key the type holds would ask for nothing, so it
 * is left out rather than kept as an empty rule, which nothing could satisfy.
 *
 * @param widget - The metadata of the widget type.
 * @param keys - Its data options keys.
 * @returns One list of keys per rule the type states over its own keys.
 */
const toAnyOfAxes = (
  widget: WidgetMetadata,
  keys: readonly DataOptionsKey[],
): readonly (readonly string[])[] =>
  (widget.dataPanel?.config?.constraints ?? []).flatMap((constraint) => {
    const anyOf = constraint.anyOf.flatMap((slotName) => {
      const key = keys.find(({ slotName: name }) => name === slotName);
      return key === undefined ? [] : [key.key];
    });
    return anyOf.length === 0 ? [] : [Object.freeze(anyOf)];
  });

/** The axes metadata of every chart type of one metadata view, keyed by chart type. */
export type ChartTypeAxesMetadata = Readonly<Record<string, ChartTypeAxes>>;

/**
 * Projects the axes metadata of one chart widget type, in the translator's vocabulary, from the
 * widget type's data options keys.
 *
 * @param widget - The metadata of a chart widget type.
 * @returns Its data options keys, required keys, and the shape of each key its slot fixes.
 */
const toChartTypeAxes = (widget: WidgetMetadata): ChartTypeAxes => {
  const keys = dataOptionsKeysOf(widget);
  const slotKeys = keys.filter((key) => key.slotName !== undefined);
  return {
    validAxes: new Set(keys.map((key) => key.key)),
    requiredAxes: slotKeys.filter((key) => key.required).map((key) => key.key),
    singleValueAxes: new Set(
      slotKeys.filter((key) => key.cardinality === 'single').map((key) => key.key),
    ),
    optionalTupleAxes: new Set(
      slotKeys.filter((key) => key.cardinality === 'optional-tuple').map((key) => key.key),
    ),
    arrayAxes: new Set(slotKeys.filter((key) => key.cardinality === 'array').map((key) => key.key)),
    settingAxes: new Set(keys.filter((key) => key.kind === 'setting').map((key) => key.key)),
    emptyListAxes: new Set(
      slotKeys.filter((key) => key.cardinality === 'array' && !key.required).map((key) => key.key),
    ),
    axisTypes: toAxisTypes(keys),
    anyOfAxes: toAnyOfAxes(widget, keys),
  };
};

/** Caches the projection of each metadata view; `getWidgetMetadata()` returns the same array. */
const axesMetadataCache = new WeakMap<object, ChartTypeAxesMetadata>();

/**
 * Projects the per-chart-type axes metadata of a metadata view: one entry per widget type that is
 * a chart, keyed by its chart type. The returned tables are read-only and shared between calls.
 *
 * @param widgetMetadata - The widget metadata to validate against.
 * @returns The axes metadata of every chart type the view declares.
 */
export function chartTypeAxesMetadata(
  widgetMetadata: readonly WidgetMetadata[],
): ChartTypeAxesMetadata {
  const cached = axesMetadataCache.get(widgetMetadata);
  if (cached) return cached;
  const projected: ChartTypeAxesMetadata = Object.freeze(
    Object.fromEntries(
      widgetMetadata
        .filter((widget) => widget.widgetType === 'chart' && widget.chartType !== undefined)
        // `filter` does not narrow `chartType`, which is checked above.
        .map((widget) => [widget.chartType as string, toChartTypeAxes(widget)]),
    ),
  );
  axesMetadataCache.set(widgetMetadata, projected);
  return projected;
}

/** Caches the valid data options keys of each metadata view. */
const validKeysCache = new WeakMap<object, ReadonlySet<string>>();

/**
 * Projects the valid dataOptions keys of a metadata view: the union of the data options keys of
 * every chart type it declares.
 *
 * @param widgetMetadata - The widget metadata to validate against.
 * @returns Every dataOptions key that is valid for at least one chart type.
 */
export function validDataOptionsKeys(
  widgetMetadata: readonly WidgetMetadata[],
): ReadonlySet<string> {
  const cached = validKeysCache.get(widgetMetadata);
  if (cached) return cached;
  const keys = new Set<string>();
  Object.values(chartTypeAxesMetadata(widgetMetadata)).forEach((axes) =>
    axes.validAxes.forEach((key) => keys.add(key)),
  );
  validKeysCache.set(widgetMetadata, keys);
  return keys;
}

/** Caches the item types shared by every widget type of each metadata view. */
const sharedAxisTypesCache = new WeakMap<object, Readonly<Record<string, AxisItemType>>>();

/**
 * Projects the item type of each data options key that every widget type of a metadata view
 * agrees on: the answer for a key when no chart type is known.
 *
 * A key that two widget types fill with different item types (`value`, a measure everywhere but
 * the box plot, where it is a numeric attribute) is left out, as is a key any type leaves to its
 * content. Without a chart type such a key has no metadata answer, so it is decided by its
 * content.
 *
 * Every widget type counts, not only the chart types: the pivot's keys are answered here too.
 *
 * @param widgetMetadata - The widget metadata to read.
 * @returns The item type of each key the view answers the same way everywhere.
 */
export function sharedAxisTypes(
  widgetMetadata: readonly WidgetMetadata[],
): Readonly<Record<string, AxisItemType>> {
  const cached = sharedAxisTypesCache.get(widgetMetadata);
  if (cached) return cached;
  const shared = new Map<string, AxisItemType | undefined>();
  widgetMetadata.forEach((widget) =>
    dataOptionsKeysOf(widget).forEach((key) => {
      const axisType = axisTypeOf(key);
      const disagrees = shared.has(key.key) && shared.get(key.key) !== axisType;
      shared.set(key.key, disagrees ? undefined : axisType);
    }),
  );
  const projected = Object.freeze(
    Object.fromEntries(
      [...shared.entries()].flatMap(([key, axisType]) =>
        axisType === undefined ? [] : [[key, axisType] as const],
      ),
    ),
  );
  sharedAxisTypesCache.set(widgetMetadata, projected);
  return projected;
}

/**
 * Returns the axes metadata of one chart type.
 *
 * @param chartType - The chart type to look up.
 * @param widgetMetadata - The widget metadata to validate against.
 * @returns Its axes metadata, or undefined when the view declares no such chart type.
 */
export function getChartTypeMetadata(
  chartType: string,
  widgetMetadata: readonly WidgetMetadata[],
): ChartTypeAxes | undefined {
  return chartTypeAxesMetadata(widgetMetadata)[chartType];
}

/**
 * Type guard: value is a valid ChartType for NLQ translation.
 *
 * @param value - The value to check.
 * @returns True when the value is a chart type valid for NLQ translation (not `'image'`).
 */
export function isValidChartType(value: unknown): value is ChartType {
  return typeof value === 'string' && validChartTypesSet.has(value);
}

/**
 * Checks whether a key is a valid dataOptions key for at least one chart type of the metadata.
 *
 * @param key - The dataOptions key to check.
 * @param widgetMetadata - The widget metadata to validate against.
 * @returns Whether the key is valid.
 */
export function isValidDataOptionsKey(
  key: string,
  widgetMetadata: readonly WidgetMetadata[],
): boolean {
  return validDataOptionsKeys(widgetMetadata).has(key);
}
