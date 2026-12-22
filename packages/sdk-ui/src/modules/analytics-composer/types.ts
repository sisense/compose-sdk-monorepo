import type { JaqlDataSourceForDto, MetadataItem } from '@sisense/sdk-data';

import type { DashboardByIdConfig } from '@/domains/dashboarding';
import type { DashboardProps } from '@/domains/dashboarding/types.js';
import type {
  ExecutePivotQueryParams,
  ExecuteQueryParams,
} from '@/domains/query-execution/index.js';
import type { AnyColumn } from '@/domains/visualizations/core/chart-data-options/types.js';
import type { DynamicChartType } from '@/domains/visualizations/core/chart-options-processor/translations/types.js';
import type { ChartWidgetProps } from '@/domains/widgets/components/chart-widget/types';
import type { PivotTableWidgetProps } from '@/domains/widgets/components/pivot-table-widget/types';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';
import type { WidgetMetadata } from '@/domains/widgets/widget-metadata/types';
import type { ChartDataOptions, ChartStyleOptions } from '@/types';

type Stringify<T> = {
  [K in keyof T as `${K & string}String`]: string;
};

type ExtraWidgetCodeProps = {
  componentString: string;
  extraImportsString: string;
  idString?: string;
  widgetTypeString?: 'chart' | 'pivot' | 'text' | 'custom';
};

/** @sisenseInternal */
export type KeysOfUnion<T> = T extends T ? keyof T : never;
/** @sisenseInternal */
export type AllPossibleChartOptionKeys = KeysOfUnion<ChartDataOptions>;
/** @sisenseInternal */
export type AxesMappingKey = Exclude<AllPossibleChartOptionKeys, 'seriesToColorMap'>;
/** @sisenseInternal */
export type AxesMapping = Partial<Record<AxesMappingKey, Array<AnyColumn>>>;

/** @sisenseInternal */
export interface ChartRecommendations {
  chartFamily: string;
  chartType: string;
  axesMapping: AxesMapping;
  styleOptions?: ChartStyleOptions;
}

/**
 * Expanded Query Model that is based on NlqResponseData.
 * It contains expanded JAQL and chart recommendations returned from the chat response.
 *
 * @sisenseInternal
 */
export interface ExpandedQueryModel {
  /** @internal */
  chartRecommendations: ChartRecommendations | {};
  /** @internal */
  jaql: {
    datasource: {
      id?: string;
      type?: 'elasticube' | 'live';
      title: string;
    };
    metadata: MetadataItem[];
  };
  /** @internal */
  queryTitle: string;
}

/**
 * Empty Expanded Query Model.
 *
 * Used as a default value for ExpandedQueryModel.
 *
 * @sisenseInternal
 */
export const EMPTY_EXPANDED_QUERY_MODEL: ExpandedQueryModel = {
  jaql: { datasource: { title: '', type: 'elasticube' }, metadata: [] },
  queryTitle: '',
  chartRecommendations: {},
};

/**
 * Simple Chart Recommendations.
 *
 * @sisenseInternal
 */
export interface SimpleChartRecommendations {
  chartType: string;
  dataOptions: AxesMapping;
  styleOptions: ChartStyleOptions;
}

/**
 * Simple Query Model that is a simplified version of ExpandedQueryModel.
 *
 * It removes any JAQL syntax or information that already exists in the schema.
 * Also, any parameters that have a default do not need to be specified.
 *
 * Users manipulates this model via the query in YAML format.
 *
 * QueryTranslator is responsible for translating this query model to ExpandedWidgetModel.
 *
 * @sisenseInternal
 */
export interface SimpleQueryModel {
  /**
   * The data model or perspective title.
   */
  model: string;
  metadata: MetadataItem[];
  chart: SimpleChartRecommendations | {};
  /**
   * Title of the query.
   */
  queryTitle: string;
}

/**
 * Empty Simple Query Model.
 *
 * Used as a default value for SimpleQueryModel.
 *
 * @sisenseInternal
 */
export const EMPTY_SIMPLE_QUERY_MODEL: SimpleQueryModel = {
  model: '',
  metadata: [],
  chart: {},
  queryTitle: '',
};

/**
 * UI Framework.
 *
 * @sisenseInternal
 */
export type UiFramework = 'react' | 'vue' | 'angular';

/**
 * Code Template Key.
 *
 * @sisenseInternal
 */
export type CodeTemplateKey =
  | 'baseChartTmpl'
  | 'chartTmpl'
  | 'chartWidgetTmpl'
  | 'chartWidgetPropsTmpl'
  | 'widgetByIdTmpl'
  | 'executeQueryByWidgetIdTmpl'
  | 'executeQueryTmpl'
  | 'executePivotQueryTmpl'
  | 'pivotTableWidgetTmpl'
  | 'pivotTableWidgetPropsTmpl'
  | 'customWidgetTmpl'
  | 'dashboardByIdTmpl'
  | 'dashboardTmpl';

/**
 * Code Templates.
 *
 * @sisenseInternal
 */
export type CodeTemplates = {
  [key in UiFramework]: { [key in CodeTemplateKey]: string };
};

/**
 * Code Placeholder Map.
 *
 * @sisenseInternal
 */
export type CodePlaceholderMap = Record<string, string>;

/**
 * Base Code Config.
 *
 * @sisenseInternal
 */
export type BaseCodeConfig = { uiFramework?: UiFramework };

/** TYPES FOR WIDGET CODE. */

/**
 * Widget Code Config.
 *
 * @sisenseInternal
 */
export type WidgetCodeConfig = BaseCodeConfig & { includeChart?: boolean };

/**
 * Client-side Widget Code Params.
 *
 * @sisenseInternal
 */
export type ClientSideWidgetCodeParams = BaseCodeConfig & {
  widgetProps: WidgetProps;
  removeDefaultProps?: boolean;
};

/**
 * By ID Widget Code Params.
 *
 * @sisenseInternal
 */
export type ByIdWidgetCodeParams = WidgetCodeConfig & {
  dashboardOid: string;
  widgetOid: string;
  chartType: DynamicChartType;
};

/**
 * Widget Code Params.
 *
 * @sisenseInternal
 */
export type WidgetCodeParams = ClientSideWidgetCodeParams | ByIdWidgetCodeParams;

/**
 * Check if widget code params is for client-side code.
 *
 * @param params - The widget code params.
 * @returns `true` if the params carry widget props.
 * @sisenseInternal
 */
export const isClientSideWidgetCodeParams = (
  params: WidgetCodeParams,
): params is ClientSideWidgetCodeParams => {
  return 'widgetProps' in params;
};

/**
 * Check if widget code params is for by ID code.
 *
 * @param params - The widget code params.
 * @returns `true` if the params carry a dashboard ID and a widget ID.
 * @sisenseInternal
 */
export const isByIdWidgetCodeParams = (
  params: WidgetCodeParams,
): params is ByIdWidgetCodeParams => {
  return 'dashboardOid' in params && 'widgetOid' in params;
};

/**
 * Widget Props Config.
 *
 * @sisenseInternal
 */
export type WidgetPropsConfig = { useCustomizedStyleOptions?: boolean };

/**
 * Execute Query Code Params.
 *
 * @sisenseInternal
 */
export type ExecuteQueryCodeParams = BaseCodeConfig & {
  queryParams: ExecuteQueryParams;
};

/**
 * Execute Pivot Query Code Params.
 *
 * @sisenseInternal
 */
export type ExecutePivotQueryCodeParams = BaseCodeConfig & {
  pivotQueryParams: ExecutePivotQueryParams;
};

/**
 * Execute Query Code Props.
 *
 * @sisenseInternal
 */
export type ExecuteQueryCodeProps = Stringify<ExecuteQueryParams> & { extraImportsString: string };

/**
 * @sisenseInternal
 */
export type ExecutePivotQueryCodeProps = Stringify<ExecutePivotQueryParams> & {
  extraImportsString: string;
};

/**
 * Chart Widget Code Props.
 *
 * @sisenseInternal
 */
export type ChartWidgetCodeProps = Stringify<ChartWidgetProps> & ExtraWidgetCodeProps;

/**
 * Pivot Table Widget Code Props.
 *
 * @sisenseInternal
 */
export type PivotTableWidgetCodeProps = Stringify<PivotTableWidgetProps> & ExtraWidgetCodeProps;

/**
 * Custom Widget Code Props.
 *
 * @sisenseInternal
 */
export type CustomWidgetCodeProps = {
  customWidgetTypeString: string;
  titleString: string;
  dataSourceString: string;
  dataOptionsString: string;
  filtersString: string;
  extraImportsString: string;
  styleOptionsString: string;
  customOptionsString: string;
};

/**
 * Template Key by Widget Type.
 *
 * @sisenseInternal
 */
export type TemplateKeyMapByWidgetType = {
  chart: CodeTemplateKey;
  pivot: CodeTemplateKey;
  text?: CodeTemplateKey;
  custom?: CodeTemplateKey;
};

/** TYPE FOR DASHBOARD CODE. */

/**
 * Dashboard Code Config.
 *
 * @sisenseInternal
 */
export type DashboardCodeConfig = BaseCodeConfig;

/**
 * Client-side Dashboard Code Params.
 *
 * @sisenseInternal
 */
export type ClientSideDashboardCodeParams = BaseCodeConfig & {
  dashboardProps: DashboardProps;
};

/**
 * By ID Dashboard Code Params.
 *
 * @sisenseInternal
 */
export type ByIdDashboardCodeParams = DashboardCodeConfig & {
  dashboardOid: string;
  config?: DashboardByIdConfig;
};

/**
 * Dashboard Code Params.
 *
 * @sisenseInternal
 */
export type DashboardCodeParams = ClientSideDashboardCodeParams | ByIdDashboardCodeParams;

/**
 * Check if dashboard code params is for client-side code.
 *
 * @param params - The dashboard code params.
 * @returns `true` if the params carry dashboard props.
 * @sisenseInternal
 */
export const isClientSideDashboardCodeParams = (
  params: DashboardCodeParams,
): params is ClientSideDashboardCodeParams => {
  return 'dashboardProps' in params;
};

/**
 * Check if dashboard code params is for by ID code.
 *
 * @param params - The dashboard code params.
 * @returns `true` if the params carry a dashboard ID.
 * @sisenseInternal
 */
export const isByIdDashboardCodeParams = (
  params: DashboardCodeParams,
): params is ByIdDashboardCodeParams => {
  return 'dashboardOid' in params;
};

/**
 * Dashboard Code Props.
 *
 * @sisenseInternal
 */
export type DashboardCodeProps = Stringify<DashboardProps> & ExtraWidgetCodeProps;

/**
 * @sisenseInternal
 */
export type NormalizedColumn = {
  name: string;
  dataType: string;
  expression: string;
  description?: string;
};

/**
 * @sisenseInternal
 */
export type NormalizedTable = {
  name: string;
  columns: NormalizedColumn[];
};

/**
 * NLQ generic input with context for translation.
 *
 * @sisenseInternal
 */
export type NlqTranslationInput<DataType, ContextType> = {
  data: DataType;
  context: ContextType;
};

/**
 * Data schema context for translation.
 *
 * @sisenseInternal
 */
export interface DataSchemaContext {
  /** The data source being used for the query. */
  readonly dataSource: JaqlDataSourceForDto;
  /** Available tables for attribute resolution. */
  readonly tables: NormalizedTable[];
}

/**
 * Options of the translators, in both directions: the widget types the JSON and the props are
 * translated against.
 *
 * They are options rather than part of the {@link DataSchemaContext} because a context describes
 * ONE data source while the widget types are one set per application: on the context, a
 * translation spanning several data sources would have to repeat the same view on every entry of
 * {@link MultiDataSchemaContext}, and an entry that left it out would pass its custom widgets
 * through without an error.
 *
 * Left out altogether, every custom widget's `dataOptions` is read and written as opaque JSON,
 * which is what every caller saw before these options existed.
 *
 * @sisenseInternal
 */
export interface NlqTranslationOptions {
  /**
   * The widget types the JSON and the props are translated against. Defaults to
   * `getWidgetMetadata()`, the built-in types. A host that renders plugins passes the registered
   * view, so a custom widget whose key the view holds with declared data slots is translated by
   * those slots, exactly as a chart is by its; a custom widget type the view does not hold keeps
   * the `dataOptions` pass-through.
   *
   * A view given here REPLACES the built-in one, it does not extend it: the registered view of a
   * host that renders plugins holds the built-in types as well, and a view that holds none of them
   * leaves every built-in chart type without valid `dataOptions` keys.
   *
   * A custom widget's `dataOptions` written WITHOUT this view is the opaque pass-through shape —
   * the serialized props, `{ column: <serialized attribute> }` per item — which is not the item
   * JSON a view-aware read accepts. Nothing already stored becomes unreadable by itself, since a
   * caller that passes no view reads it exactly as before. What needs re-exporting before it can
   * be read WITH a view is each widget whose stored data options actually carry such an item: one
   * written empty, every declared slot optional and unfilled, reads back unchanged, because the
   * reader supplies `[]` for an omitted slot.
   */
  readonly widgetMetadata?: readonly WidgetMetadata[];
}

/**
 * One {@link DataSchemaContext} per data source, for translating inputs (e.g. dashboards) that
 * can span more than one data source.
 *
 * @sisenseInternal
 */
export type MultiDataSchemaContext = readonly DataSchemaContext[];

/**
 * Context used when building translation errors (before message is attached).
 *
 * @sisenseInternal
 */
export type NlqTranslationErrorContext = {
  /**
   * Structural location in the JSON being translated, using pathPrefix notation.
   * e.g. "widgets[0].dataOptions.category[0]" or "filters[0]".
   */
  path: string;
  /** The complete original input that caused the error. */
  input: unknown;
};

/**
 * Structured error information for translation failures.
 *
 * @sisenseInternal
 */
export type NlqTranslationError = NlqTranslationErrorContext & {
  /** Human-readable error message describing what went wrong. */
  message: string;
};

/**
 * Structured error response format for translation failures.
 *
 * @sisenseInternal
 */
export type NlqTranslationErrorResult = {
  success: false;
  errors: NlqTranslationError[];
};

/**
 * Success response format for translation operations.
 *
 * @sisenseInternal
 */
export type NlqTranslationSuccessResult<T> = {
  success: true;
  data: T;
};
/**
 * Represents the result of a translation operation that can either succeed with data or fail with errors.
 *
 * @sisenseInternal
 */
export type NlqTranslationResult<T> = NlqTranslationSuccessResult<T> | NlqTranslationErrorResult;
