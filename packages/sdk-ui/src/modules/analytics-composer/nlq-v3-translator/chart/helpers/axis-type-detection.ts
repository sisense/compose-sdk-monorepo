/**
 * Determines whether a dataOptions axis contains dimensions or measures.
 *
 * The answer comes from the slot the key fills in the widget metadata, and from the content of
 * the value for the keys whose slot accepts items of either type. There is no list of key names
 * here: a new chart type is answered by its own slots.
 */
import { getWidgetMetadata } from '@/domains/widgets/built-in-widgets/get-widget-metadata.js';
import type { WidgetMetadata } from '@/domains/widgets/widget-metadata/types.js';

import {
  type AxisValueJSON,
  holdsDimensionContent,
} from '../../shared/data-options/value-shape.js';
import type { DimensionItemJSON, MeasureItemJSON } from '../../types.js';
import { getChartTypeMetadata, sharedAxisTypes } from './chart-type-schemas.js';

/**
 * Determines if a chart `dataOptions` axis holds dimensions rather than measures, against one
 * view of the widget metadata.
 *
 * The answer is the item type of the slot the key fills in the chart type given. A chart type
 * that does not hold the key falls back to the item type every widget type of the view agrees on
 * (`sharedAxisTypes`), and a key neither of them fixes — its slot accepts items of either type,
 * it is a setting, or the view's types disagree about it — is decided by its content.
 *
 * This function resolves no metadata of its own: it answers for exactly the view it is given.
 *
 * @param axisKey - The dataOptions axis key (e.g., 'category', 'value', 'x').
 * @param axisValue - The axis value (dimension or measure item(s)).
 * @param chartType - The chart type, when it is known.
 * @param widgetMetadata - The widget metadata to answer against.
 * @returns True if the axis contains dimensions, false if measures.
 */
export function isDimensionAxisIn(
  axisKey: string,
  axisValue: AxisValueJSON,
  chartType: string | undefined,
  widgetMetadata: readonly WidgetMetadata[],
): boolean {
  const declared =
    (chartType === undefined
      ? undefined
      : getChartTypeMetadata(chartType, widgetMetadata)?.axisTypes[axisKey]) ??
    sharedAxisTypes(widgetMetadata)[axisKey];
  return declared === undefined ? holdsDimensionContent(axisValue) : declared === 'dimension';
}

/**
 * Determines if a chart `dataOptions` axis holds dimensions rather than measures, and narrows a
 * LIST of axis items accordingly: the `if` branch is `DimensionItemJSON[]` and the `else` branch
 * is `MeasureItemJSON[]`, so one guard serves both sides.
 *
 * The answer comes from the widget metadata of the built-in widget types: the item type of the
 * slot the key fills in the chart type given. For a key whose slot accepts items of either type
 * (`x`, `y`, `breakByColor`, `columns`) it comes from the shape of the FIRST item only. It is NOT
 * an inspection of every item, so a list that mixes dimensions and measures is reported by its
 * first item; an empty list counts as dimensions.
 *
 * Pass `chartType` whenever it is known: a key that two widget types fill with different item
 * types (the `value` of a box plot, a numeric attribute, against the `value` of every other chart
 * type) is decided by its content without one.
 *
 * A single axis item answers a plain `boolean` and narrows nothing — see the other signature.
 *
 * @param axisKey - The dataOptions axis key (e.g., 'category', 'value', 'x').
 * @param axisValue - The axis value, a list of dimension items or of measure items.
 * @param chartType - Optional chart type, which decides the keys its own slots fix.
 * @returns True if the axis contains dimensions, false if measures.
 * @sisenseInternal
 */
export function isDimensionAxisType(
  axisKey: string,
  axisValue: DimensionItemJSON[] | MeasureItemJSON[],
  chartType?: string,
): axisValue is DimensionItemJSON[];
/**
 * Determines if a chart `dataOptions` axis holds dimensions rather than measures, for an axis
 * value that may be a single item. The answer is a plain `boolean`: it narrows nothing.
 *
 * A single item cannot be narrowed. `FunctionCall` is a member of BOTH `DimensionItemJSON` and
 * `MeasureItemJSON`, and the factory prefix is the only thing that separates the two at runtime
 * (see `isCalculatedDimensionFunctionCall`), so neither side can be subtracted from the other
 * without claiming something the runtime does not back. A list narrows because `MeasureItemJSON[]`
 * is not assignable to `DimensionItemJSON[]`: check `Array.isArray` first and the list signature
 * applies.
 *
 * The answer comes from the widget metadata of the built-in widget types: the item type of the
 * slot the key fills in the chart type given. For a key whose slot accepts items of either type
 * (`x`, `y`, `breakByColor`, `columns`) it comes from the shape of the FIRST item only. It is NOT
 * an inspection of every item, so a list that mixes dimensions and measures is reported by its
 * first item; an empty list counts as dimensions.
 *
 * Pass `chartType` whenever it is known: a key that two widget types fill with different item
 * types (the `value` of a box plot, a numeric attribute, against the `value` of every other chart
 * type) is decided by its content without one.
 *
 * @param axisKey - The dataOptions axis key (e.g., 'category', 'value', 'x').
 * @param axisValue - The axis value (dimension or measure item(s)).
 * @param chartType - Optional chart type, which decides the keys its own slots fix.
 * @returns True if the axis contains dimensions, false if measures.
 * @sisenseInternal
 */
export function isDimensionAxisType(
  axisKey: string,
  axisValue: AxisValueJSON,
  chartType?: string,
): boolean;
/**
 * Shared implementation behind the two signatures above. It is the widest of them, so neither
 * narrows anything the body does not decide.
 *
 * The stable wrapper of `isDimensionAxisIn` for callers outside the translation itself: it
 * answers against the built-in widget metadata, the view `translateChartFromJSON` passes in.
 *
 * @param axisKey - The dataOptions axis key (e.g., 'category', 'value', 'x').
 * @param axisValue - The axis value (dimension or measure item(s)).
 * @param chartType - Optional chart type, which decides the keys its own slots fix.
 * @returns True if the axis contains dimensions, false if measures.
 */
export function isDimensionAxisType(
  axisKey: string,
  axisValue: AxisValueJSON,
  chartType?: string,
): boolean {
  return isDimensionAxisIn(axisKey, axisValue, chartType, getWidgetMetadata());
}
