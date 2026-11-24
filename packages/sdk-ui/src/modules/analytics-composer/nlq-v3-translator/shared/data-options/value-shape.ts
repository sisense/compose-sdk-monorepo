/**
 * What a data options value is, read from the value itself: whether a key fills the slot it comes
 * from, and whether a value holds dimensions or measures when the widget type's slot leaves the
 * answer to its content (a slot that `acceptsBoth`).
 *
 * One rule each, for every widget family: the chart translator and the custom widget translator
 * read the same functions, so a plugin's cross-slot rules and its either-type slots are answered
 * exactly as a chart's are.
 */
import type { DimensionItemJSON, MeasureItemJSON } from '../../types.js';
import {
  isCalculatedDimensionFunctionCall,
  isFunctionCall,
  isRecordStringUnknown,
} from '../../types.js';

/**
 * Any axis value the content detection accepts: one item, or a list of items.
 *
 * It is the second parameter of `isDimensionAxisType`, so every entry that exports that guard
 * exports this type too: a caller cannot name the value it passes otherwise.
 *
 * @sisenseInternal
 */
export type AxisValueJSON =
  | DimensionItemJSON
  | DimensionItemJSON[]
  | MeasureItemJSON
  | MeasureItemJSON[];

/**
 * Whether a data options key fills the slot it comes from: it is present, is not null, and, when
 * its value is a list, holds at least one item. A key that holds one item rather than a list fills
 * its slot by being there.
 *
 * It is read by the cross-slot rules alone — each `anyOf` of the widget type, which asks for a slot
 * that is FILLED, so a key sent as an empty list answers none of them. The missing-required check
 * does NOT read it: a required key sent as an empty list is present, and the translators accept it
 * as they always have, and callers' builds rely on that.
 *
 * Whether a value has a SHAPE its key can hold is a different question, and the two rules are kept
 * apart on purpose and must not be folded into one. The chart translator answers it with
 * `shapeErrorOf` (`chart/helpers/translate-data-options.ts`), which leaves an empty list alone for
 * a key that holds a list, required or not, while an empty list for a key that holds ONE ITEM
 * clears it — an error only when the key is required. The custom widget translator answers it with
 * a `shapeErrorOf` of its own (`widget/helpers/translate-custom-data-options.ts`), by the same
 * rules, read from the slot rather than from a chart type.
 *
 * @param dataOptionsRecord - The `dataOptions` of the widget JSON.
 * @param axisKey - The data options key to check.
 * @returns Whether the key fills the slot it comes from.
 */
export const fillsItsSlot = (
  dataOptionsRecord: Record<string, unknown>,
  axisKey: string,
): boolean => {
  if (!(axisKey in dataOptionsRecord)) return false;
  const value = dataOptionsRecord[axisKey];
  if (value == null) return false;
  return Array.isArray(value) ? value.length > 0 : true;
};

/**
 * Whether one value of a widget JSON is a measure factory call: a `{ function, args }` whose
 * function is NOT an `attributeFactory` one.
 *
 * A calculated dimension and a calculated measure are both factory calls of the same shape, so the
 * factory prefix is the only discriminator between them (`isCalculatedDimensionFunctionCall`,
 * `../../types.ts`). Without it a calculated dimension — which `translateDimensionsToJSON` writes
 * as a bare `attributeFactory` call — would read back as measure content and reach the measure
 * translator, which cannot build it.
 *
 * @param value - The value to test, an item or the column of one.
 * @returns Whether it is a measure factory call.
 */
const isMeasureFunctionCall = (value: unknown): boolean =>
  isFunctionCall(value) && !isCalculatedDimensionFunctionCall(value);

/**
 * Decides from the value itself whether ONE ITEM of a widget JSON is dimension content. A measure
 * is a measure factory call, or an item whose column is one.
 *
 * @param item - The item, any value the JSON holds.
 * @returns True when the item is not a measure. A missing item counts as a dimension.
 */
const isDimensionItemContent = (item: unknown): boolean => {
  if (!item) return true;
  const column = isRecordStringUnknown(item) && 'column' in item ? item.column : undefined;
  return !(isMeasureFunctionCall(item) || isMeasureFunctionCall(column));
};

/**
 * Decides from the value itself whether an axis of a widget JSON holds dimensions, by the shape of
 * its FIRST item only. A measure is a measure factory call, or an item whose column is one.
 *
 * One item is classified by itself, so a caller that must classify EACH item of a mixed list — a
 * slot that accepts items of either type — passes one item at a time rather than the list.
 *
 * @param axisValue - The axis value, one item or a list, as the JSON holds it.
 * @returns True when the first item is not a measure. An empty list counts as dimensions.
 */
export const holdsDimensionContent = (axisValue: unknown): boolean =>
  isDimensionItemContent(Array.isArray(axisValue) ? axisValue[0] : axisValue);

/**
 * Determines if axis content of widget PROPS contains dimensions (vs measures).
 * Inspects the actual objects to detect Attribute vs Measure.
 * Handles StyledColumn/StyledMeasureColumn by inspecting the wrapped column.
 *
 * One item is classified by itself, so a caller that must classify EACH item of a mixed list — a
 * slot that accepts items of either type — passes one item at a time rather than the list.
 *
 * @param axisValue - The axis value of the props, one item or a list.
 * @returns True when the first item is not a measure. An empty list counts as dimensions.
 */
export function isDimensionAxisContent(axisValue: unknown): boolean {
  const firstItem = Array.isArray(axisValue) ? axisValue[0] : axisValue;
  if (!firstItem || !isRecordStringUnknown(firstItem)) {
    return true; // Default to dimensions
  }

  // When item is StyledColumn or StyledMeasureColumn, inspect the column
  const itemToCheck =
    'column' in firstItem && firstItem.column != null && isRecordStringUnknown(firstItem.column)
      ? firstItem.column
      : firstItem;

  // Check for Attribute markers (composeCode starting with "DM.")
  if ('composeCode' in itemToCheck) {
    const composeCode = itemToCheck.composeCode;
    if (typeof composeCode === 'string' && composeCode.startsWith('DM.')) {
      // Attributes have "DM." prefix
      return true;
    }
    // Measure composeCode contains "measureFactory" or "Formula"
    if (
      typeof composeCode === 'string' &&
      (composeCode.includes('measureFactory') || composeCode.includes('Formula'))
    ) {
      return false;
    }
  }

  // Check for Measure markers (aggregation, attribute, or type === 'basemeasure'/'calculatedmeasure')
  if ('type' in itemToCheck) {
    const type = itemToCheck.type;
    if (type === 'basemeasure' || type === 'calculatedmeasure') {
      return false; // It's a measure
    }
  }

  // Default to dimensions (return false if it's a measure)
  return !(
    'aggregation' in itemToCheck ||
    ('attribute' in itemToCheck && 'aggregation' in itemToCheck)
  );
}
