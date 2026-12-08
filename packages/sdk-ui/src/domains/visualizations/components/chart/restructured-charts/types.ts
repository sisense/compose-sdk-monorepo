import type { Attribute, Measure, QueryResultData } from '@sisense/sdk-data';
import type { QueryExecutionConfig } from '@sisense/sdk-query-client';
import type { DeepPartial } from 'ts-essentials';

import type { QueryDescription } from '@/domains/query-execution/core/execute-query';
import type { ChartRendererProps } from '@/domains/visualizations/components/chart';
import type { ScattermapProps } from '@/domains/visualizations/components/chart/components/scattermap/scattermap';
import type { AreamapProps } from '@/domains/visualizations/components/chart/restructured-charts/areamap-chart/renderer';
import type {
  AreamapChartDataOptions,
  AreamapChartDataOptionsInternal,
  CalendarHeatmapChartDataOptions,
  CalendarHeatmapChartDataOptionsInternal,
  CartesianChartDataOptions,
  CartesianChartDataOptionsInternal,
  CategoricalChartDataOptions,
  CategoricalChartDataOptionsInternal,
  ChartDataOptionsInternal,
  KpiChartDataOptions,
  KpiChartDataOptionsInternal,
  SankeyChartDataOptions,
  SankeyChartDataOptionsInternal,
  ScattermapChartDataOptions,
  ScattermapChartDataOptionsInternal,
} from '@/domains/visualizations/core/chart-data-options/types';
import type { DataTable } from '@/domains/visualizations/core/chart-data-processor/table-processor';
import type {
  CartesianChartData,
  CategoricalChartData,
  ChartData,
  ScattermapChartData,
} from '@/domains/visualizations/core/chart-data/types';
import type { DesignOptions } from '@/domains/visualizations/core/chart-options-processor/translations/types';
import { type ClientApplication } from '@/infra/app/types';
import type {
  AreamapStyleOptions,
  AreaStyleOptions,
  CalendarHeatmapStyleOptions,
  ChartDataOptions,
  ChartStyleOptions,
  ChartType,
  FunnelStyleOptions,
  KpiStyleOptions,
  LineStyleOptions,
  PieStyleOptions,
  PolarStyleOptions,
  SankeyStyleOptions,
  ScattermapStyleOptions,
  StackableStyleOptions,
  StreamgraphStyleOptions,
  SunburstStyleOptions,
  TreemapStyleOptions,
} from '@/types';

import type { AreamapData } from './areamap-chart/types';
import type { CalendarHeatmapChartData } from './highchart-based-charts/calendar-heatmap-chart/data';
import type { HighchartsBasedChartRendererProps } from './highchart-based-charts/highcharts-based-chart-renderer/highcharts-based-chart-renderer';
import type { SankeyChartData } from './highchart-based-charts/sankey-chart/types';
import type { KpiChartRendererProps } from './kpi-chart/renderer/index';
import type { KpiChartData } from './kpi-chart/types';

/**
 * The chart types built with the restructured chart architecture, each with its own `ChartBuilder`.
 */
export type SupportedChartType =
  | 'areamap'
  | 'column'
  | 'bar'
  | 'line'
  | 'area'
  | 'polar'
  | 'pie'
  | 'funnel'
  | 'calendar-heatmap'
  | 'kpi'
  | 'treemap'
  | 'sunburst'
  | 'streamgraph'
  | 'sankey';

/**
 * The public data options type of a restructured chart type.
 */
export type TypedChartDataOptions<CT extends SupportedChartType> = CT extends 'areamap'
  ? AreamapChartDataOptions
  : CT extends 'scattermap'
  ? ScattermapChartDataOptions
  : CT extends 'pie' | 'funnel' | 'treemap' | 'sunburst'
  ? CategoricalChartDataOptions
  : CT extends 'column' | 'bar' | 'line' | 'area' | 'polar' | 'streamgraph'
  ? CartesianChartDataOptions
  : CT extends 'calendar-heatmap'
  ? CalendarHeatmapChartDataOptions
  : CT extends 'sankey'
  ? SankeyChartDataOptions
  : CT extends 'kpi'
  ? KpiChartDataOptions
  : never;

/**
 * The internal data options type of a restructured chart type.
 */
export type TypedDataOptionsInternal<CT extends SupportedChartType> = CT extends 'areamap'
  ? AreamapChartDataOptionsInternal
  : CT extends 'scattermap'
  ? ScattermapChartDataOptionsInternal
  : CT extends 'pie' | 'funnel' | 'treemap' | 'sunburst'
  ? CategoricalChartDataOptionsInternal
  : CT extends 'column' | 'bar' | 'line' | 'area' | 'polar' | 'streamgraph'
  ? CartesianChartDataOptionsInternal
  : CT extends 'calendar-heatmap'
  ? CalendarHeatmapChartDataOptionsInternal
  : CT extends 'sankey'
  ? SankeyChartDataOptionsInternal
  : CT extends 'kpi'
  ? KpiChartDataOptionsInternal
  : never;

/**
 * The style options type of a restructured chart type.
 */
export type TypedChartStyleOptions<CT extends SupportedChartType> = CT extends 'areamap'
  ? AreamapStyleOptions
  : CT extends 'scattermap'
  ? ScattermapStyleOptions
  : CT extends 'pie'
  ? PieStyleOptions
  : CT extends 'funnel'
  ? FunnelStyleOptions
  : CT extends 'treemap'
  ? TreemapStyleOptions
  : CT extends 'sunburst'
  ? SunburstStyleOptions
  : CT extends 'column' | 'bar'
  ? StackableStyleOptions
  : CT extends 'line'
  ? LineStyleOptions
  : CT extends 'area'
  ? AreaStyleOptions
  : CT extends 'polar'
  ? PolarStyleOptions
  : CT extends 'calendar-heatmap'
  ? CalendarHeatmapStyleOptions
  : CT extends 'kpi'
  ? KpiStyleOptions
  : CT extends 'streamgraph'
  ? StreamgraphStyleOptions
  : CT extends 'sankey'
  ? SankeyStyleOptions
  : never;

/**
 * The design options type of a restructured chart type.
 */
export type TypedDesignOptions<CT extends SupportedChartType> = DesignOptions<CT>;

/**
 * The chart data type of a restructured chart type.
 */
export type TypedChartData<CT extends SupportedChartType> = CT extends 'areamap'
  ? AreamapData
  : CT extends 'scattermap'
  ? ScattermapChartData
  : CT extends 'pie' | 'funnel' | 'treemap' | 'sunburst'
  ? CategoricalChartData
  : CT extends 'column' | 'bar' | 'line' | 'area' | 'polar' | 'streamgraph'
  ? CartesianChartData
  : CT extends 'calendar-heatmap'
  ? CalendarHeatmapChartData
  : CT extends 'sankey'
  ? SankeyChartData
  : CT extends 'kpi'
  ? KpiChartData
  : never;

/**
 * Loads a restructured chart's data.
 *
 * @param options - The app, the query to run, its execution config and the chart's internal data
 *   options.
 * @returns The query result.
 */
export type TypedLoadDataFunction<CT extends SupportedChartType> = (options: {
  app: ClientApplication;
  chartDataOptionsInternal: TypedDataOptionsInternal<CT>;
  queryDescription: QueryDescription;
  executionConfig?: QueryExecutionConfig;
}) => Promise<QueryResultData>;

/**
 * The renderer props type of a restructured chart type.
 */
export type TypedChartRendererProps<CT extends SupportedChartType> = CT extends 'areamap'
  ? AreamapProps
  : CT extends 'scattermap'
  ? ScattermapProps
  : CT extends
      | 'column'
      | 'bar'
      | 'line'
      | 'area'
      | 'polar'
      | 'pie'
      | 'funnel'
      | 'calendar-heatmap'
      | 'treemap'
      | 'sunburst'
      | 'streamgraph'
      | 'sankey'
  ? HighchartsBasedChartRendererProps<CT>
  : CT extends 'kpi'
  ? KpiChartRendererProps
  : never;

/**
 * Signals passed to a chart's `renderer.isReady` predicate to compute rising-edge
 * readiness for the consumer `onReady` callback (Fusion `domready` / PDF).
 */
export type ChartReadinessState = {
  /** Chart type the signals belong to; identifies how to interpret `chartData`. */
  chartType: ChartType;
  /** Whether a query / data sync is in progress. */
  isLoading: boolean;
  /**
   * Whether the active renderer has signaled paint for the current cycle
   * (`ChartRendererProps.onReady`, e.g. Highcharts `chart.events.load` /
   * `render`).
   */
  rendererPainted: boolean;
  /** Whether data options have no attributes or measures. */
  hasNoDimensions: boolean;
  /** Prepared chart data, or `null` while unavailable. */
  chartData: ChartData | null;
};

/**
 * Chart builder interface.
 */
export interface ChartBuilder<CT extends SupportedChartType = SupportedChartType> {
  /**
   * Data options translation utils.
   */
  dataOptions: {
    /**
     * Translates the data options to the internal format.
     */
    translateDataOptionsToInternal: (
      dataOptions: TypedChartDataOptions<CT>,
    ) => TypedDataOptionsInternal<CT>;

    /**
     * Returns the attributes from the internal data options.
     */
    getAttributes: (internalDataOptions: TypedDataOptionsInternal<CT>) => Attribute[];

    /**
     * Returns the measures from the internal data options.
     */
    getMeasures: (internalDataOptions: TypedDataOptionsInternal<CT>) => Measure[];

    /**
     * Checks if the data options are correct for the current chart type.
     */
    isCorrectDataOptions: (
      dataOptions: ChartDataOptions,
    ) => dataOptions is TypedChartDataOptions<CT>;

    /**
     * Checks if the data options are correct for the internal format.
     */
    isCorrectDataOptionsInternal: (
      dataOptions: ChartDataOptionsInternal,
    ) => dataOptions is TypedDataOptionsInternal<CT>;
  };

  /**
   * Data retrieving and translation utils.
   */
  data: {
    /**
     * Loads the data from backend.
     */
    loadData: TypedLoadDataFunction<CT>;

    /**
     * Translates the data table to the chart data.
     */
    getChartData: (
      chartDataOptions: TypedDataOptionsInternal<CT>,
      dataTable: DataTable,
      options?: { defaultNumberFormattingEnabled?: boolean },
    ) => TypedChartData<CT>;
  };

  /**
   * Design options translation utils.
   */
  designOptions: {
    /**
     * Translates the style options to the design options.
     */
    translateStyleOptionsToDesignOptions: (
      styleOptions: TypedChartStyleOptions<CT>,
      dataOptionsInternal: TypedDataOptionsInternal<CT>,
    ) => TypedDesignOptions<CT>;

    /**
     * Checks if the style options are correct for the current chart type.
     */
    isCorrectStyleOptions: (
      styleOptions: ChartStyleOptions,
    ) => styleOptions is TypedChartStyleOptions<CT>;

    /**
     * Returns the default style options for the current chart type.
     */
    getDefaultStyleOptions?: () => TypedChartStyleOptions<CT>;

    /**
     * Translates legacy style options to modern style options.
     */
    translateLegacyStyleOptionsToModern?: (
      styleOptions?: DeepPartial<TypedChartStyleOptions<CT>>,
    ) => DeepPartial<TypedChartStyleOptions<CT>>;
  };

  /**
   * Chart renderer component and related utils.
   */
  renderer: {
    /**
     * Chart renderer component.
     */
    ChartRendererComponent: React.ComponentType<TypedChartRendererProps<CT>>;
    /**
     * Type guard for the chart renderer props.
     */
    isCorrectRendererProps: (props: ChartRendererProps) => props is TypedChartRendererProps<CT>;

    /**
     * Whether this renderer has finished rendering the current cycle, which drives the
     * consumer `onReady` prop (Fusion `domready` / PDF). RegularChart feeds in the
     * renderer's own paint signal (`ChartRendererProps.onReady`) alongside the loading
     * and data signals, and fires `onReady` on each rising edge.
     *
     * Use `isRendererReady` when the renderer reports paint, or `isRendererDataReady`
     * when it does not and readiness follows the data alone.
     */
    isReady: (state: ChartReadinessState) => boolean;
  };
}
