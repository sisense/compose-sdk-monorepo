// NLQ translation functionality
export * from './query/translate-query-from-json.js';
export * from './query/translate-query-to-json.js';
export * from './chart/translate-chart-from-json.js';
export * from './chart/translate-chart-to-json.js';
export * from './pivot-table/translate-pivot-table-from-json.js';
export * from './pivot-table/translate-pivot-table-to-json.js';
export * from './widget/translate-widget-from-json.js';
export * from './widget/translate-widget-to-json.js';
export * from './dashboard/translate-dashboard-from-json.js';
export * from './dashboard/translate-dashboard-to-json.js';
export { translateFiltersToJSON } from './constructs/filters/translate-filters-to-json.js';
export { translateFiltersFromJSON } from './constructs/filters/translate-filters-from-json.js';
export { getFactoryFunctionSchemas } from './shared/expression/factory-function-schemas.js';

// JAQL translation functionality
export * from './query/translate-query-to-jaql.js';

// Chart dataOptions axis classification (dimension vs measure)
export { isDimensionAxisType } from './chart/helpers/axis-type-detection.js';
// The axis value type that guard takes: an entry that exports the guard exports its parameter
// type too, or a caller cannot name the value it passes.
export type { AxisValueJSON } from './shared/data-options/value-shape.js';

// Query element display names (NLQ query JSON)
export { getQueryElementSummary } from './constructs/get-query-element-summary.js';
export type { GetQueryElementSummaryOptions } from './constructs/get-query-element-summary.js';

// The attribute a plain aggregation measure aggregates (NLQ query JSON)
export { getMeasureSourceAttribute } from './constructs/get-measure-source-attribute.js';

// Export types
export type {
  ChartJSON,
  DataOptionsJSON,
  ChartInput,
  DataSourceJSON,
  PivotTableJSON,
  PivotTableDataOptionsJSON,
  PivotTableInput,
  ChartWidgetJSON,
  PivotTableWidgetJSON,
  TextWidgetJSON,
  CustomWidgetJSON,
  WidgetJSON,
  WidgetInput,
  WidgetConfigJSON,
  QueryJSON,
  QueryInput,
  FiltersTranslationInput,
  ArgSchema,
  ArgType,
  DimensionItemJSON,
  MeasureItemJSON,
  FunctionCall,
  QueryElementKind,
  QueryElementItemJSON,
  ElementSummary,
  SpecificWidgetOptionsJSON,
  WidgetsOptionsJSON,
  DashboardJSON,
  DashboardInput,
  DashboardFilterJSON,
  DashboardFilterWithDataSourceJSON,
} from './types.js';
