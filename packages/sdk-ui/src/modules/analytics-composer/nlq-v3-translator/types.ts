import type {
  Attribute,
  Filter,
  FilterRelations,
  JaqlDataSourceForDto,
  JSONArray,
  Measure,
  PivotGrandTotals,
} from '@sisense/sdk-data';
import { type Arg, type ArgValue, type FunctionCall, MetadataTypes } from '@sisense/sdk-data';

import type { CommonFiltersOptions } from '@/domains/dashboarding/common-filters/types.js';
import type { JumpToDashboardConfig } from '@/domains/dashboarding/hooks/jtd/jtd-types.js';
import type {
  DashboardConfig,
  DashboardLayoutOptions,
  DashboardStyleOptions,
} from '@/domains/dashboarding/types.js';
import type {
  CategoryStyle,
  SeriesStyle,
  ValueStyle,
} from '@/domains/visualizations/core/chart-data-options/types.js';
import {
  type BoxWhiskerType,
  type KpiValueMode,
} from '@/domains/visualizations/core/chart-data-options/types.js';
import type {
  ConditionalDataColorOptions,
  DataColorCondition,
  DataColorOptions,
} from '@/domains/visualizations/core/chart-data/data-coloring/types.js';
import type {
  FilterWidgetFilterType,
  FilterWidgetStyleOptions,
} from '@/domains/widgets/components/filter-widget/types.js';
import type { NarrativeWidgetStyleOptions } from '@/domains/widgets/components/narrative-widget/types.js';
import type { ChartWidgetConfig, WidgetType } from '@/domains/widgets/components/widget/types.js';
import type {
  WidgetHeaderMenuConfig,
  WidgetHeaderTitleConfig,
} from '@/domains/widgets/shared/widget-header/types.js';
import type {
  CustomWidgetStyleOptions,
  MultiColumnValueToColorMap,
  PivotTableStyleOptions,
  TextWidgetStyleOptions,
  ValueToColorMap,
} from '@/types.js';

import type { DataSchemaContext, MultiDataSchemaContext, NlqTranslationInput } from '../types.js';
import type { SchemaIndex } from './shared/utils/schema-index.js';

/**
 * Internal context type that uses schemaIndex for efficient lookups.
 */
export interface InternalDataSchemaContext {
  /** The data source being used for the query. */
  dataSource: JaqlDataSourceForDto;
  /** Schema index for efficient table/column lookups. */
  schemaIndex: SchemaIndex;
  /** Chart type for axis-specific translation (e.g., pivot columns, boxplot value). */
  chartType?: string;
}

export const DIMENSIONAL_NAME_PREFIX = 'DM.';

/** Re-exported from `@sisense/sdk-data` (compose-code parse tree). */
export type { Arg, ArgValue, FunctionCall };

/**
 * Argument type a factory function schema expects, for function validation.
 *
 * @sisenseInternal
 */
export type ArgType =
  // Basic types
  | 'string' // "Total Revenue", "DESC", etc.
  | 'string[]' // ["2012-01-01T00:00:00"], member arrays
  | 'number' // 5, 100, ranking values
  | 'number[]' // [10, 20] for numeric ranges
  | 'boolean' // true/false flags

  // SDK Object types (from function calls)
  | 'Attribute' // "DM.Commerce.Revenue" → Attribute
  | 'Attribute[]' // ["DM.Commerce.AgeRange"] → Attribute[]
  | 'Measure' // Function call → Measure (general)
  | 'BaseMeasure' // Function call → BaseMeasure (specific aggregation)
  | 'Measure[]' // Array of function calls → Measure[]
  | 'Filter' // Function call → Filter
  | 'Filter[]' // Array of function calls → Filter[]
  | 'FilterRelationsNode' // Filter | FilterRelations | Filter[]
  | 'DateDimension' // Date-specific attributes
  | 'LevelAttribute' // Date level attributes
  | 'LevelAttribute | CalculatedLevelAttribute' // A date level, or a calculated dimension at a date level

  // Union types
  | 'Measure | number' // Can be either measure function or number
  | 'Date | string' // Date objects or ISO date strings
  | 'string | number' // String or numeric values

  // Configuration objects
  | 'BaseFilterConfig' // Optional filter config
  | 'MembersFilterConfig' // Members-specific filter config
  | 'CustomFormulaContext' // Custom formula context object

  // Catch-all for complex objects
  | 'any'; // Skip validation for complex types

/**
 * Schema of one positional argument of a factory function, for function validation.
 *
 * @sisenseInternal
 */
export interface ArgSchema {
  type: ArgType;
  required: boolean;
  /** Marks this positional arg as the human-readable display name. */
  isName?: true;
}

/** A factory function argument after translation from JSON into its CSDK value. */
export type ProcessedArg = unknown;
/** A CSDK element a factory function call translates into. */
export type QueryElement = Filter | FilterRelations | Measure | Attribute;
/** A factory function (such as `measureFactory.sum`) that builds a {@link QueryElement}. */
export type FactoryFunction = (...args: unknown[]) => QueryElement;

/**
 * Context object passed to all custom processors containing runtime information
 * needed for processing.
 */
export interface FunctionContext extends InternalDataSchemaContext {
  /** Path prefix for error messages (e.g., 'args[0].function'). */
  pathPrefix: string;
}

/**
 * Context passed when processing a single positional argument of a function call.
 */
export interface ArgContext extends FunctionContext {
  /** Schema of the argument being processed. */
  argSchema: ArgSchema;
}

// Function call input types (internal - use schemaIndex)
/** Translation input for an array of measure function calls. */
export type MeasuresFunctionCallInput = NlqTranslationInput<
  FunctionCall[],
  InternalDataSchemaContext
>;
/** Translation input for an array of filter function calls. */
export type FiltersFunctionCallInput = NlqTranslationInput<
  FunctionCall[],
  InternalDataSchemaContext
>;
/** Translation input for an array of highlight filter function calls. */
export type HighlightsFunctionCallInput = NlqTranslationInput<
  FunctionCall[],
  InternalDataSchemaContext
>;

// Core processing input types (internal - use schemaIndex)
/** Translation input for a single function call node. */
export type NodeInput = NlqTranslationInput<FunctionCall, FunctionContext>;
/** Translation input for a single function call argument. */
export type ArgInput = NlqTranslationInput<Arg, ArgContext>;

/**
 * Custom processor function signature.
 *
 * Implementations must not mutate `processedArgs`. Returns the argument list to pass to
 * `executeFunction`—typically the same array reference when only validating, or a new array when
 * normalizing or replacing nested values.
 */
export type CustomFunctionProcessor = (
  processedArgs: ProcessedArg[],
  context: FunctionContext,
) => ProcessedArg[];

/**
 * Type guard: value is a non-null object (`Record<string, unknown>`).
 *
 * @param value - The value to test.
 * @returns True when the value is a non-null object.
 */
export function isRecordStringUnknown(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/**
 * Checks whether the value is a function call, an object with `function` and `args` keys.
 *
 * @param value - The value to test.
 * @returns True when the value has both `function` and `args` keys.
 */
export function isFunctionCall(value: unknown): value is FunctionCall {
  return typeof value === 'object' && value !== null && 'function' in value && 'args' in value;
}

/**
 * Checks whether every item of the array is a function call.
 *
 * @param value - The array to test.
 * @returns True when the value is an array whose items are all function calls.
 */
export function isFunctionCallArray(value: readonly unknown[]): value is FunctionCall[] {
  return Array.isArray(value) && value.every(isFunctionCall);
}

/**
 * Checks whether the query element is a filter.
 *
 * @param arg - The query element to test.
 * @returns True when the element has `attribute` and `config` keys.
 */
export function isFilterElement(arg: QueryElement): arg is Filter {
  return 'attribute' in arg && 'config' in arg;
}

/**
 * Checks whether the query element is a filter relations node.
 *
 * @param arg - The query element to test.
 * @returns True when the element has `left`, `right` and `operator` keys.
 */
export function isFilterRelationsElement(arg: QueryElement): arg is FilterRelations {
  return 'left' in arg && 'right' in arg && 'operator' in arg;
}

/**
 * Checks whether the query element is a calculated attribute (a calculated dimension).
 *
 * @param arg - The query element to test.
 * @returns True when the element is a calculated attribute.
 */
export function isAttributeElement(arg: QueryElement): arg is Attribute {
  return MetadataTypes.isCalculatedAttribute(arg);
}

/**
 * Checks whether the query element is a measure, that is, neither a filter, a filter relations node
 * nor a calculated attribute.
 *
 * @param arg - The query element to test.
 * @returns True when the element is a measure.
 */
export function isMeasureElement(arg: QueryElement): arg is Measure {
  // A calculated attribute carries `expression` + `context` like a calculated measure, so it must
  // be excluded explicitly — otherwise the negative test below classifies it as a measure.
  return !isFilterElement(arg) && !isFilterRelationsElement(arg) && !isAttributeElement(arg);
}

/**
 * Checks whether every item of the JSON array is a string.
 *
 * @param value - The JSON array to test.
 * @returns True when all items are strings.
 */
export function isStringArray(value: JSONArray): value is string[] {
  return value.every((item) => typeof item === 'string');
}

/**
 * Enriched dimension translation result. Style uses CategoryStyle (same as StyledColumn).
 */
export type DimensionTranslationItem = {
  attribute: Attribute;
  style?: CategoryStyle;
};

/**
 * Enriched measure translation result. Style uses ValueStyle & SeriesStyle (same as StyledMeasureColumn).
 */
export type MeasureTranslationItem = {
  measure: Measure;
  style?: ValueStyle & SeriesStyle;
};

/**
 * JSON-facing type for a styled dimension/attribute.
 * Reusable for query JSON and future chart JSON (translateChartFromJSON).
 */
export interface StyledColumnJSON extends CategoryStyle {
  /**
   * Attribute reference (composeCode), e.g. "DM.Commerce.Gender", or a calculated-dimension
   * function call, e.g. `{ function: "attributeFactory.customFormula", args: [...] }`.
   */
  column: string | FunctionCall;
}

/**
 * JSON-facing type for a styled measure.
 * Reusable for query JSON and future chart JSON (translateChartFromJSON).
 */
export interface StyledMeasureColumnJSON extends Omit<ValueStyle, 'color'>, SeriesStyle {
  /** Measure definition (function/args), e.g. `{ function: "measureFactory.sum", args: [...] }`. */
  column: FunctionCall;
  /** Color options, where a conditional rule's threshold measure is a function call. */
  color?: DataColorOptionsJSON;
}

/**
 * JSON form of {@link DataColorCondition}, where the threshold measure of a formula-driven
 * condition is a function call such as `measureFactory.average` over `DM.Commerce.Cost`.
 */
export type DataColorConditionJSON = Omit<DataColorCondition, 'valueMeasure'> & {
  valueMeasure?: FunctionCall;
};

/**
 * JSON form of {@link DataColorOptions}, with conditional rules as {@link DataColorConditionJSON}.
 */
export type DataColorOptionsJSON =
  | Exclude<DataColorOptions, ConditionalDataColorOptions>
  | (Omit<ConditionalDataColorOptions, 'conditions'> & { conditions?: DataColorConditionJSON[] });

/**
 * Dimension item in query JSON: plain composeCode string, styled column, or a function call for a
 * calculated dimension (which has no table/column to reference by name).
 *
 * @sisenseInternal
 */
export type DimensionItemJSON = string | StyledColumnJSON | FunctionCall;

/**
 * Measure item in query JSON: plain function call or styled measure.
 *
 * @sisenseInternal
 */
export type MeasureItemJSON = FunctionCall | StyledMeasureColumnJSON;

/**
 * Translation input types for query constructs (precise JSON arrays).
 */
export type DimensionsInput = NlqTranslationInput<DimensionItemJSON[], InternalDataSchemaContext>;
/** Translation input for the measures of a query. */
export type MeasuresInput = NlqTranslationInput<MeasureItemJSON[], InternalDataSchemaContext>;
/** Translation input for the filters of a query. */
export type FiltersInput = NlqTranslationInput<FunctionCall[], InternalDataSchemaContext>;
/** Translation input for the highlights of a query. */
export type HighlightsInput = NlqTranslationInput<FunctionCall[], InternalDataSchemaContext>;

/**
 * JSON representation of a query from the NLQ API.
 * Precise serializable schema for dimensions, measures, filters, and highlights.
 *
 * @sisenseInternal
 */
export interface QueryJSON {
  dimensions: DimensionItemJSON[];
  measures: MeasureItemJSON[];
  filters: FunctionCall[];
  highlights?: FunctionCall[];
}

/**
 * Input type for query translation (JSON → CSDK).
 *
 * @sisenseInternal
 */
export type QueryInput = NlqTranslationInput<QueryJSON, DataSchemaContext>;

/**
 * Input type for filters translation (JSON → CSDK). `data` is unvalidated JSON, such as an LLM's
 * output: anything other than an array of function calls is reported as an error.
 *
 * @sisenseInternal
 */
export type FiltersTranslationInput = NlqTranslationInput<unknown, DataSchemaContext>;

/**
 * Element kind for a single {@link QueryJSON} array entry.
 *
 * @sisenseInternal
 */
export type QueryElementKind = 'dimension' | 'measure' | 'filter' | 'highlight';

/**
 * Display name and kind for a query JSON element.
 *
 * @sisenseInternal
 */
export interface ElementSummary {
  readonly name: string;
  readonly type: QueryElementKind;
}

/**
 * A single item from {@link QueryJSON} dimensions, measures, filters, or highlights arrays.
 *
 * @sisenseInternal
 */
export type QueryElementItemJSON = DimensionItemJSON | MeasureItemJSON | FunctionCall;

/**
 * Checks whether the value is a function call producing a calculated dimension.
 *
 * A calculated dimension and a calculated measure are both `{ function, args }` with the same
 * argument shape, so the factory prefix is the only discriminator between them.
 *
 * @param value - The value to test.
 * @returns True when the value is an `attributeFactory` function call.
 */
export function isCalculatedDimensionFunctionCall(value: unknown): value is FunctionCall {
  // `isFunctionCall` checks only that the keys are there, so the name's type is checked here: the
  // guard runs over model output, where a key may carry the wrong shape.
  return (
    isFunctionCall(value) &&
    typeof value.function === 'string' &&
    value.function.startsWith('attributeFactory.')
  );
}

/**
 * Type guard: value is StyledColumnJSON (object with column, not a FunctionCall).
 *
 * @param value - The value to test.
 * @returns True when the value is an object whose `column` is a composeCode string or a
 *   calculated-dimension function call.
 */
export function isStyledColumnJSON(value: unknown): value is StyledColumnJSON {
  return (
    isRecordStringUnknown(value) &&
    'column' in value &&
    (typeof value.column === 'string' || isCalculatedDimensionFunctionCall(value.column)) &&
    !('function' in value && 'args' in value)
  );
}

/**
 * Type guard: value is StyledMeasureColumnJSON (object with column containing a measure definition).
 *
 * @param value - The value to test.
 * @returns True when the value is an object whose `column` is a measure function call.
 */
export function isStyledMeasureColumnJSON(value: unknown): value is StyledMeasureColumnJSON {
  if (!isRecordStringUnknown(value) || !('column' in value)) {
    return false;
  }
  // A styled calculated dimension has the same shape, so it must be excluded here.
  return isFunctionCall(value.column) && !isCalculatedDimensionFunctionCall(value.column);
}

/**
 * JSON representation of chart data options.
 * Maps axis names to arrays of dimension or measure items.
 * Supports all chart types (cartesian, categorical, scatter, etc.).
 *
 * @sisenseInternal
 */
export interface DataOptionsJSON {
  // Cartesian charts (column, line, bar, area, polar)
  /** Array for most charts; single for KPI. */
  category?: DimensionItemJSON[] | DimensionItemJSON;
  /**
   * Array for cartesian/categorical; single for calendar-heatmap, KPI and Sankey. The box plot's
   * value is a numeric column, not a measure, so dimension items are accepted too.
   */
  value?: MeasureItemJSON[] | MeasureItemJSON | DimensionItemJSON[] | DimensionItemJSON;
  breakBy?: DimensionItemJSON[];

  // Scatter charts
  x?: DimensionItemJSON | MeasureItemJSON;
  y?: DimensionItemJSON | MeasureItemJSON;
  breakByPoint?: DimensionItemJSON;
  breakByColor?: DimensionItemJSON | MeasureItemJSON;
  size?: MeasureItemJSON;

  // Categorical charts (pie, funnel, treemap, sunburst) - use category/value

  // Boxplot settings and the precomputed box plot's outliers column
  /** Which box metrics are drawn; derived from `styleOptions.subtype` when absent. */
  boxType?: BoxWhiskerType;
  /** Whether outliers are drawn; derived from `boxType` when absent. */
  outliersEnabled?: boolean;
  outliers?: MeasureItemJSON[];

  // Scattermap
  geo?: DimensionItemJSON[];
  colorBy?: MeasureItemJSON;
  details?: DimensionItemJSON;

  // Areamap
  color?: MeasureItemJSON[];

  // Calendar heatmap
  date?: DimensionItemJSON;

  // Table/Pivot
  columns?: (DimensionItemJSON | MeasureItemJSON)[];
  rows?: DimensionItemJSON[];
  values?: MeasureItemJSON[];

  // Indicator
  secondary?: MeasureItemJSON[];
  min?: MeasureItemJSON[];
  max?: MeasureItemJSON[];

  // KPI (uses category/value too)
  valueMode?: KpiValueMode;
  comparison?: KpiComparisonJSON;

  /** Member colors, accepted by every chart type whose slots offer them. */
  seriesToColorMap?: ValueToColorMap | MultiColumnValueToColorMap;
}

/**
 * JSON representation of a KPI chart comparison (`KpiComparison`).
 * Mirrors the CSDK variants; measure baselines are serialized as measure JSON.
 */
export type KpiComparisonJSON =
  | { type: 'previous-period' }
  | { type: 'delta'; value: MeasureItemJSON }
  | { type: 'target'; target: MeasureItemJSON | number }
  | { type: 'value'; value: MeasureItemJSON };

/**
 * JSON representation of a chart configuration from NLQ API.
 * Matches the structure returned by NLQ v3 for chart recommendations.
 * Reusable for chart JSON translation (translateChartFromJSON/translateChartToJSON).
 *
 * @sisenseInternal
 */
export interface ChartJSON {
  /** Chart type (e.g., 'column', 'line', 'bar', 'pie', 'scatter'). */
  chartType: string;

  /** Data options mapping chart axes to dimensions/measures. */
  dataOptions: DataOptionsJSON;

  /** Optional style options for chart appearance (colors, legend, axes, etc.). */
  styleOptions?: Record<string, unknown>;

  /** Optional filters to apply to the chart data. */
  filters?: FunctionCall[];

  /** Optional highlights (filter criteria) to apply to the chart. */
  highlights?: FunctionCall[];
}

/**
 * Input type for chart translation (JSON → CSDK).
 * Combines chartJSON with data schema context.
 *
 * @sisenseInternal
 */
export type ChartInput = NlqTranslationInput<ChartJSON, DataSchemaContext>;

/**
 * JSON representation of pivot table data options.
 *
 * @sisenseInternal
 */
export interface PivotTableDataOptionsJSON {
  rows?: DimensionItemJSON[];
  columns?: DimensionItemJSON[];
  values?: MeasureItemJSON[];
  grandTotals?: PivotGrandTotals;
}

/**
 * JSON representation of pivot table config from NLQ API.
 *
 * @sisenseInternal
 */
export interface PivotTableJSON {
  dataOptions: PivotTableDataOptionsJSON;
  styleOptions?: PivotTableStyleOptions;
  filters?: FunctionCall[];
  highlights?: FunctionCall[];
}

/**
 * Input type for pivot table translation (JSON → CSDK).
 *
 * @sisenseInternal
 */
export type PivotTableInput = NlqTranslationInput<PivotTableJSON, DataSchemaContext>;

// ─── Widget JSON utility types ────────────────────────────────────────────────

/**
 * Mirrors `WithCommonWidgetProps` for the JSON layer.
 */
type WithCommonWidgetJSON<Base, Type extends WidgetType> = Base & {
  widgetType: Type;
  readonly id: string;
};

// ─── Widget JSON types ────────────────────────────────────────────────────────

/**
 * JSON-safe subset of {@link ChartWidgetConfig} (drops function-bearing menu items).
 * Structurally assignable to every widget config because `items` is optional on the runtime type
 * and the widget-specific configs only ever drop keys from {@link ChartWidgetConfig}.
 *
 * @sisenseInternal
 */
export type WidgetConfigJSON = Pick<ChartWidgetConfig, 'actions'> & {
  header?: {
    title?: WidgetHeaderTitleConfig;
    menu?: Pick<WidgetHeaderMenuConfig, 'enabled'>;
  };
};

/**
 * Data source in NLQ JSON — title only. Full JAQL details live in {@link DataSchemaContext}.
 *
 * @sisenseInternal
 */
export type DataSourceJSON = string;

/**
 * A drilldown path in NLQ JSON: a dimension, a hierarchy by id, or a hierarchy spelled out by its
 * levels.
 */
export type DrilldownPathJSON =
  | DimensionItemJSON
  | { hierarchyId: string }
  | { title: string; levels: DimensionItemJSON[] };

/**
 * A drilldown selection in NLQ JSON: the points drilled into and the dimension drilled to.
 */
export type DrilldownSelectionJSON = {
  points: Record<string, unknown>[];
  nextDimension: DimensionItemJSON;
};

/**
 * Drilldown options of a chart or pivot widget in NLQ JSON. `drilldownTarget` is a pivot's: the
 * dimension drilled from, or its data option location.
 */
export type DrilldownOptionsJSON = {
  drilldownPaths?: DrilldownPathJSON[];
  drilldownSelections?: DrilldownSelectionJSON[];
  drilldownTarget?: DimensionItemJSON | { dataOptionName: string; dataOptionIndex?: number };
};

/**
 * JSON representation of a chart widget.
 *
 * @sisenseInternal
 */
export type ChartWidgetJSON = ChartJSON & {
  title?: string;
  description?: string;
  dataSource?: DataSourceJSON;
  config?: WidgetConfigJSON;
  highlightSelectionDisabled?: boolean;
  drilldownOptions?: DrilldownOptionsJSON;
};

/**
 * JSON representation of a pivot table widget.
 *
 * @sisenseInternal
 */
export type PivotTableWidgetJSON = PivotTableJSON & {
  title?: string;
  description?: string;
  dataSource?: DataSourceJSON;
  config?: WidgetConfigJSON;
  drilldownOptions?: DrilldownOptionsJSON;
};

/**
 * JSON representation of a text widget.
 *
 * @sisenseInternal
 */
export type TextWidgetJSON = {
  styleOptions: TextWidgetStyleOptions;
  config?: WidgetConfigJSON;
};

/**
 * JSON representation of a dashboard narrative widget payload.
 * Only the serializable widget fields are kept; the narrative text itself is generated at render
 * time. Callbacks and host chrome flags (`containerless`, `generateOnMount`) are re-supplied by the
 * hosting dashboard. `widgets` is dropped because a hosting dashboard supplies its own widgets, and
 * with `dashboardId` set they are not sent at all.
 * `sharedMode` and `adminAccess` are also left out: they shape the narrative request like
 * `dashboardId` does, but today's callers (the assistant loads dashboards through
 * `dashboardModelTranslator.toDashboardProps`) never set them. A caller that renders this JSON
 * for a dashboard opened in shared mode or through Admin Access must pass them again.
 * `widgetType` and `id` are added on `WidgetJSON` via `WithCommonWidgetJSON`.
 */
export type NarrativeWidgetJSON = {
  title?: string;
  styleOptions?: NarrativeWidgetStyleOptions;
  config?: Pick<WidgetConfigJSON, 'header'>;
  dashboardId?: string;
};

/**
 * JSON representation of a custom/plugin widget payload.
 * `dataOptions` holds item JSON per slot key when the caller supplies the widget type's metadata
 * (`NlqTranslationOptions.widgetMetadata`, the translators' second argument in both directions)
 * and that metadata declares the type's data slots; without it the translators have no schema to
 * read the keys by, so it is passed through as opaque JSON. A key the type does not declare is
 * copied through either way, after the declared ones.
 * Only `filters` and `highlights` are translated; all other fields are pass-through.
 * `widgetType` and `id` are added on `WidgetJSON` via `WithCommonWidgetJSON`.
 *
 * @sisenseInternal
 */
export type CustomWidgetJSON = {
  customWidgetType: string;
  title?: string;
  description?: string;
  dataSource?: DataSourceJSON;
  config?: WidgetConfigJSON;
  filters?: FunctionCall[];
  highlights?: FunctionCall[];
  /**
   * Item JSON per declared slot key when the caller supplies the widget type's metadata, followed
   * by the keys it does not declare, copied through; otherwise an opaque pass-through —
   * `GenericDataOptions` serialized as plain JSON.
   *
   * An undeclared key round-trips as JSON, not as props: writing serializes whatever the props
   * hold under it and reading copies that blob back, so a CSDK element saved under such a key
   * returns as its serialized JSON rather than as the element. A declared slot's items do
   * round-trip as props, through the item translators both directions share.
   *
   * The two shapes are not interchangeable where they differ: data options written without the
   * metadata hold the serialized props (`{ column: <serialized attribute> }` per item), which a
   * metadata-aware read rejects as it rejects any other non-item JSON. A read that passes no
   * metadata still reads them exactly as before. Re-exporting is therefore needed for a widget
   * whose stored data options carry such an item, not for every widget that opts in: one written
   * with no item the two shapes disagree on reads back with the metadata unchanged.
   */
  dataOptions?: Record<string, unknown>;
  styleOptions?: CustomWidgetStyleOptions;
  customOptions?: Record<string, unknown>;
};

/**
 * The settings of one filter of a filter widget, shared by the widget's top level and each of its
 * `dimensions`: the attribute it filters and how its control is drawn.
 */
export type FilterWidgetDimensionSettingsJSON = {
  /** The attribute the filter is on, as dimension item JSON (e.g. `'DM.Commerce.Gender'`). */
  attribute: DimensionItemJSON;
  /** How the filter is drawn; `'members'` when omitted. */
  filterType?: FilterWidgetFilterType;
  /** Whether the filter takes several members; `true` when omitted. */
  isMultiselect?: boolean;
  /** A Time Frame (`'period'`) filter's frames, as canonical frame keys. */
  timeFrames?: string[];
  /** Whether a Time Frame (`'period'`) filter is drawn as chips. */
  showAsChips?: boolean;
  /** The measure a `'rank'` filter ranks by, as measure item JSON. */
  rankBy?: MeasureItemJSON;
};

/** One dimension of a multi-dimension filter widget in NLQ JSON. */
export type FilterWidgetDimensionJSON = FilterWidgetDimensionSettingsJSON & {
  /** The label above the filter; the attribute's name when omitted. */
  label?: string;
};

/**
 * JSON representation of a filter widget payload: its settings only.
 *
 * A filter widget holds no selection of its own. On a dashboard it reads and writes the dashboard
 * filter on its attribute, so the selection travels in the dashboard's `filters`; the dashboard's
 * `widgetsOptions` say which of those filters each widget is linked to.
 * A widget is either one filter, given by the top-level settings (`attribute` required), or a row
 * of filters given by `dimensions`, in which case the top-level settings are not read.
 * `filters` are the widget's own dimension filters, the restriction on which members it offers;
 * they become both `dimensionFilters` and `parentFilters` of the props.
 * `widgetType` and `id` are added on `WidgetJSON` via `WithCommonWidgetJSON`.
 */
export type FilterWidgetJSON = Partial<FilterWidgetDimensionSettingsJSON> & {
  title?: string;
  dataSource?: DataSourceJSON;
  dimensions?: FilterWidgetDimensionJSON[];
  /** Whether the header shows while the dashboard is not in edit mode. */
  showTitleInViewMode?: boolean;
  filters?: FunctionCall[];
  styleOptions?: FilterWidgetStyleOptions;
  config?: Pick<WidgetConfigJSON, 'header'>;
};

/**
 * A Jump to Dashboard target in NLQ JSON: a saved dashboard by id.
 */
export type JtdTargetJSON = { caption: string; id: string };

/**
 * The Jump to Dashboard targets of one pivot dimension or measure in NLQ JSON: the dimension (with
 * the panel it sits in) or the measure a click on which jumps, and the dashboards it jumps to.
 */
export type JtdPivotTargetJSON = {
  dimension?: DimensionItemJSON;
  location?: 'row' | 'column' | 'value';
  measure?: MeasureItemJSON;
  targets: JtdTargetJSON[];
};

/**
 * Jump to Dashboard config of a widget in NLQ JSON. A pivot's targets are listed per dimension or
 * measure; every other widget's are a list of dashboards. Extra filters are filter JSON.
 */
export type JumpToDashboardConfigJSON = Omit<JumpToDashboardConfig, 'targets' | 'filtering'> & {
  targets: JtdTargetJSON[] | JtdPivotTargetJSON[];
  filtering?: Omit<NonNullable<JumpToDashboardConfig['filtering']>, 'extraFilters'> & {
    extraFilters?: FunctionCall[];
  };
};

/**
 * Dashboard-level options for a specific widget in NLQ JSON. `jtdConfig` and
 * `filterWidgetOptions` are written in their JSON forms; the saved panels snapshot is left out.
 *
 * @sisenseInternal
 */
export type SpecificWidgetOptionsJSON = {
  filtersOptions?: CommonFiltersOptions;
  jtdConfig?: JumpToDashboardConfigJSON;
  /**
   * A filter widget's link to the dashboard filters it reads and writes: per dimension, in order,
   * the index of its filter in the dashboard JSON `filters`, or `null` where it has none linked.
   * Without it, the widget finds its filter by attribute when the dashboard loads.
   */
  filterWidgetOptions?: { filterIndexes: Array<number | null> };
  partialDtoOptions?: {
    options?: Record<string, unknown>;
    style?: Record<string, unknown>;
  };
};

/**
 * Widget options map for NLQ dashboard JSON.
 *
 * @sisenseInternal
 */
export type WidgetsOptionsJSON = Record<string, SpecificWidgetOptionsJSON>;

/**
 * Discriminated union of all NLQ widget JSON representations.
 * Mirrors the `WidgetProps` discriminated union in serializable JSON form.
 *
 * @sisenseInternal
 */
export type WidgetJSON =
  | WithCommonWidgetJSON<ChartWidgetJSON, 'chart'>
  | WithCommonWidgetJSON<PivotTableWidgetJSON, 'pivot'>
  | WithCommonWidgetJSON<TextWidgetJSON, 'text'>
  | WithCommonWidgetJSON<NarrativeWidgetJSON, 'narrative'>
  | WithCommonWidgetJSON<CustomWidgetJSON, 'custom'>
  | WithCommonWidgetJSON<FilterWidgetJSON, 'filter'>;

// ─── Dashboard JSON type ──────────────────────────────────────────────────────

/**
 * A dashboard-level filter tile tagged with the data source it targets.
 * A filter tile always belongs to exactly one data source (never mixed within one tile) — mirrors
 * the real Sisense dashboard model, where every filter tile's `jaql` carries its own `datasource`.
 *
 * @sisenseInternal
 */
export interface DashboardFilterWithDataSourceJSON {
  /** Data source this filter tile targets. */
  dataSource: DataSourceJSON;
  filter: FunctionCall;
}

/**
 * A dashboard-level filter tile: either a bare filter (implies `defaultDataSource`) or one tagged
 * with the specific data source it targets, for dashboards whose filter panel spans more than one
 * data source.
 *
 * @sisenseInternal
 */
export type DashboardFilterJSON = FunctionCall | DashboardFilterWithDataSourceJSON;

/**
 * Determines whether a value is the tagged {@link DashboardFilterWithDataSourceJSON} shape, not
 * a bare {@link FunctionCall}.
 *
 * @param value - The value to test.
 * @returns True when the value has `filter` and `dataSource` keys and is not a function call.
 */
export function isDashboardFilterWithDataSource(
  value: unknown,
): value is DashboardFilterWithDataSourceJSON {
  return (
    isRecordStringUnknown(value) &&
    'filter' in value &&
    'dataSource' in value &&
    !('function' in value && 'args' in value)
  );
}

/**
 * JSON representation of a dashboard.
 *
 * @sisenseInternal
 */
export interface DashboardJSON {
  id?: string;
  title?: string;
  filters?: readonly DashboardFilterJSON[];
  widgets: WidgetJSON[];
  layoutOptions?: DashboardLayoutOptions;
  config?: DashboardConfig;
  /** Data source title only — schema details live in {@link DataSchemaContext}. */
  defaultDataSource?: DataSourceJSON;
  styleOptions?: DashboardStyleOptions;
  widgetsOptions?: WidgetsOptionsJSON;
}

// ─── Widget / Dashboard translation input types ───────────────────────────────

/**
 * Input type for widget translation (JSON → CSDK).
 *
 * @sisenseInternal
 */
export type WidgetInput = NlqTranslationInput<WidgetJSON, DataSchemaContext>;

/**
 * Input type for dashboard translation (JSON → CSDK).
 * Uses {@link MultiDataSchemaContext} since a dashboard's widgets can span multiple data sources.
 *
 * @sisenseInternal
 */
export type DashboardInput = NlqTranslationInput<DashboardJSON, MultiDataSchemaContext>;
