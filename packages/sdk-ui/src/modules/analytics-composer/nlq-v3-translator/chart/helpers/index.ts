/**
 * Chart JSON processing: schema metadata, validation, and translation.
 */
export type { AxisItemType, ChartTypeAxes, ChartTypeAxesMetadata } from './chart-type-schemas.js';
export {
  chartTypeAxesMetadata,
  getChartTypeMetadata,
  getValidChartTypes,
  isValidChartType,
  isValidDataOptionsKey,
  VALID_CHART_TYPES_ARRAY,
  validDataOptionsKeys,
} from './chart-type-schemas.js';
export { isDimensionAxisType } from './axis-type-detection.js';
export { validateChartJSONStructure } from './validate-chart-json.js';
export { translateDataOptionsFromJSON } from './translate-data-options.js';
