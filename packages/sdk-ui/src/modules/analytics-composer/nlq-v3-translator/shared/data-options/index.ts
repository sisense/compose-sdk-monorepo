/**
 * Shared data options translation utilities.
 * Used by chart and pivot-table translators.
 */
export {
  adaptDimensionsToStyledColumn,
  adaptMeasuresToStyledMeasureColumn,
  toDataOptionItemsJSON,
  toDimensionItemsJSON,
  toMeasureItemsJSON,
  withAxisContext,
} from './adapters.js';
export {
  translateSingleAxisFromJSON,
  type AxisType,
  type TranslatedAxis,
} from './translate-axis-from-json.js';
export { translateSingleAxisToJSON } from './translate-axis-to-json.js';
export {
  type AxisValueJSON,
  fillsItsSlot,
  holdsDimensionContent,
  isDimensionAxisContent,
} from './value-shape.js';
