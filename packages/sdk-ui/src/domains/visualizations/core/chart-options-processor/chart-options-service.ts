import type { TFunction } from '@sisense/sdk-common';
import type {
  DrilldownOptions,
  Options,
  SeriesLegendItemClickCallbackFunction,
} from '@sisense/sisense-charts';
import cloneDeep from 'lodash-es/cloneDeep';

import {
  createForecastDataOptions,
  isForecastChart,
} from '@/domains/visualizations/core/chart-data/advanced-analytics-data';
import { TranslatableError } from '@/infra/translation/translatable-error';

import type {
  ChartStyleOptions,
  ChartType,
  CompleteThemeSettingsInternal,
  HighchartsSelectEvent,
  OptionsWithAlerts,
} from '../../../../types';
import type {
  BoxplotChartDataOptionsInternal,
  CartesianChartDataOptionsInternal,
  ChartDataOptionsInternal,
  RangeChartDataOptionsInternal,
} from '../chart-data-options/types';
import type { ChartData } from '../chart-data/types';
import { formatAdvancedAnalyticsSeries } from './advanced-chart-options';
import { getBoxplotChartOptions } from './boxplot-chart-options';
import { getCartesianChartOptions } from './cartesian/cartesian-chart-options';
import { getCategoricalChartOptions } from './category-chart-options/category-chart-options';
import { getRangeChartOptions } from './range-chart-options';
import { getScatterChartOptions } from './scatter-chart-options';
import type { TooltipSettings } from './tooltip';
import type { AxisSettings } from './translations/axis-section';
import type { FunnelOptions } from './translations/funnel-plot-options';
import type { LegendSettings } from './translations/legend-section';
import type { MarkerSettings } from './translations/marker-section';
import type { PieOptions } from './translations/pie-plot-options';
import type { ScatterBubbleOptions } from './translations/scatter-plot-options';
import type {
  HighchartsSeriesValues,
  HighchartsType,
} from './translations/translations-to-highcharts';
import type { ChartDesignOptions } from './translations/types';
import type { DataLabelsSettings } from './translations/value-label-section';

// Notes: extends type by recreating it via `Pick` in order to force IntelliSense to use it as target type.
/**
 * Highcharts options.
 *
 * @example
 * Used to type the `highchartsOptions` argument of a chart's `onBeforeRender` callback, which
 * lets you customize the underlying Highcharts config before it renders:
 *
 * ```tsx
 * import { Chart, HighchartsOptions } from '@sisense/sdk-ui';
 * import { measureFactory } from '@sisense/sdk-data';
 * import * as DM from './sample-ecommerce';
 *
 * const onBeforeRender = (options: HighchartsOptions): HighchartsOptions => ({
 *   ...options,
 *   chart: { ...options.chart, backgroundColor: '#f5f5f5' },
 * });
 *
 * const CodeExample = () => (
 *   <Chart
 *     chartType="column"
 *     dataSet={DM.DataSource}
 *     dataOptions={{
 *       category: [DM.Commerce.Date.Years],
 *       value: [measureFactory.sum(DM.Commerce.Revenue)],
 *       breakBy: [],
 *     }}
 *     onBeforeRender={onBeforeRender}
 *   />
 * );
 *
 * export default CodeExample;
 * ```
 *
 * @alpha
 */
export type HighchartsOptions = Pick<Options, keyof Options>;

/**
 * Convert intermediate chart data, data options, and design options
 * into pure highcharts config data.
 *
 * Forecast cartesian charts are built as range charts. Trend series are formatted afterwards.
 *
 * @param chartData - The data for the chart in an intermediate format. Its `type` picks the
 *   builder.
 * @param chartType - The chart type.
 * @param chartDesignOptions - The resolved design options of the chart.
 * @param dataOptions - The internal data options of the chart.
 * @param translate - Translation function.
 * @param themeSettings - The theme, for colors and fonts. Optional.
 * @param dateFormatter - Formats a date with a format string, for date axes and tooltips.
 *   Optional.
 * @returns The Highcharts options, with any alerts raised while building them.
 * @throws A {@link TranslatableError} when the chart data type is not supported.
 */
export const highchartsOptionsService = (
  chartData: ChartData,
  chartType: ChartType,
  chartDesignOptions: ChartDesignOptions,
  dataOptions: ChartDataOptionsInternal,
  translate: TFunction,
  themeSettings?: CompleteThemeSettingsInternal,
  dateFormatter?: (date: Date, format: string, timeZone?: string) => string,
): OptionsWithAlerts<HighchartsOptionsInternal> => {
  switch (chartData.type) {
    case 'range': {
      return getRangeChartOptions(
        chartData,
        chartType,
        chartDesignOptions,
        dataOptions as RangeChartDataOptionsInternal,
        translate,
        themeSettings,
        dateFormatter,
      );
    }
    case 'cartesian': {
      const cartesianChartDataOptions = dataOptions as CartesianChartDataOptionsInternal;
      const { seriesOther } = chartData;
      // Forecast data is drawn as a range chart only when it carries its second data set.
      const optionsWithAlerts =
        isForecastChart(cartesianChartDataOptions) && seriesOther
          ? getRangeChartOptions(
              { ...chartData, type: 'range', seriesOther },
              chartType,
              chartDesignOptions,
              createForecastDataOptions(cartesianChartDataOptions),
              translate,
              themeSettings,
              dateFormatter,
            )
          : getCartesianChartOptions(
              chartData,
              chartType,
              chartDesignOptions,
              cartesianChartDataOptions,
              translate,
              themeSettings,
              dateFormatter,
            );
      formatAdvancedAnalyticsSeries(optionsWithAlerts.options.series);
      return optionsWithAlerts;
    }
    case 'categorical': {
      return getCategoricalChartOptions(
        chartData,
        chartType,
        chartDesignOptions,
        dataOptions,
        translate,
        themeSettings,
      );
    }
    case 'scatter': {
      return getScatterChartOptions(
        chartData,
        chartType,
        chartDesignOptions,
        dataOptions,
        themeSettings,
      );
    }
    case 'boxplot': {
      return getBoxplotChartOptions(
        chartData,
        chartDesignOptions,
        dataOptions as BoxplotChartDataOptionsInternal,
        translate,
        themeSettings,
      );
    }
    default:
      // TODO: "typescript exhaustive union type switch" so this is a compile error
      throw new TranslatableError('errors.unexpectedChartType', { chartType: chartData.type });
  }
};

/**
 * A Highcharts series as the chart options builders produce it: the series values plus the
 * Highcharts series settings they set.
 */
export type SeriesType = HighchartsSeriesValues & {
  /**
   * Name of the series that this series is related to.
   * Used for statistical model data (forecast, trend).
   */
  statisticalSeriesRelatesToSeries?: string;
  index?: number;
  animation?: boolean;
  showInNavigator?: boolean;
  showInLegend?: boolean;
  stickyTracking?: boolean;
  boostThreshold?: number;
  turboThreshold?: number;
  color?: string;
  yAxis?: number;
  marker?: MarkerSettings;
  type?: string;
  id?: string;
  medianWidth?: number;
  maxPointWidth?: number;
  minPointWidth?: number;
  whiskerWidth?: number;
  whiskerLength?: number | string;
  fillOpacity?: number;
  strokeOpacity?: number;
  enableMouseTracking?: boolean;
  legendIndex?: number;
  dashStyle?: string;
  lineWidth?: number;
  step?: boolean | 'left' | 'center' | 'right';
  dataLabels?: DataLabelsSettings;
  zIndex?: number;
  keys?: string[];
  nullColor?: string;
  borderWidth?: number;
  borderColor?: string;
  colsize?: number;
  rowsize?: number;
};

type ChartPlotOptions = {
  dataLabels?: DataLabelsSettings;
  groupPadding?: number;
  pointPadding?: number;
  pointPlacement?: null;
  animation?: boolean;
  shadow?: boolean;
  marker?: MarkerSettings;
  borderWidth?: number;
  className?: string;
  events?: {
    legendItemClick?: SeriesLegendItemClickCallbackFunction;
  };
  states?: {
    inactive?: {
      enabled?: boolean;
      opacity?: number;
    };
  };
  tooltip?: TooltipSettings;
};

/**
 * Highcharts stacking mode: `normal` stacks values, `percent` stacks them to 100%, and `stream`
 * centers the stack around the axis, for a streamgraph.
 */
export type Stacking = 'normal' | 'percent' | 'stream';

/**
 * The Highcharts `plotOptions` section the chart options builders produce.
 */
export type PlotOptions = {
  series: {
    lineWidth?: number;
    dataLabels?: DataLabelsSettings;
    marker?: MarkerSettings;
    stacking?: Stacking;
    stickyTracking?: boolean;
    groupPadding?: number;
    pointPadding?: number;
    grouping?: boolean;
    events?: {
      legendItemClick?: SeriesLegendItemClickCallbackFunction;
    };
    states?: {
      select?: {
        color?: string | null;
        opacity?: number;
        borderColor?: string;
      };
    };
    allowPointSelect?: boolean;
    boostThreshold?: number;
    turboThreshold?: number;
    softThreshold?: boolean;
    fillOpacity?: number;
    connectNulls?: boolean;
    step?: boolean | 'left' | 'center' | 'right';
    animation?: {
      duration?: number;
    };
    /** Series labels are automatically placed as close to the series as possible. */
    label?: {
      enabled?: boolean;
      minFontSize?: number;
      maxFontSize?: number;
      style?: {
        color?: string;
        fontWeight?: string;
        fontSize?: string;
      };
    };
  };
  line?: ChartPlotOptions;
  area?: ChartPlotOptions;
  bar?: ChartPlotOptions;
  column?: ChartPlotOptions;
  pie?: PieOptions;
  funnel?: FunnelOptions;
  bubble?: ScatterBubbleOptions;
  sunburst?: ChartPlotOptions;
  boxplot?: ChartPlotOptions;
  scatter?: ChartPlotOptions;
  arearange?: ChartPlotOptions;
  heatmap?: ChartPlotOptions;
  sankey?: ChartPlotOptions;
  streamgraph?: {
    lineWidth?: number;
    fillOpacity?: number;
    label?: {
      enabled?: boolean;
      minFontSize?: number;
      maxFontSize?: number;
      style?: {
        color?: string;
        fontWeight?: string;
        fontSize?: string;
      };
    };
    dataLabels?: DataLabelsSettings;
  };
};

/**
 * Highcharts options internal.
 */
export type HighchartsOptionsInternal = {
  chart: {
    type: HighchartsType;
    renderTo?: string; // DOM element id
    events?: {
      load?: () => void;
      render?: () => void;
      redraw?: () => void;
      selection?: (nativeEvent: HighchartsSelectEvent) => void;
    };
    spacing?: number[];
    marginTop?: number;
    alignTicks?: boolean;
    /** When true, x and y axes are swapped (e.g. vertical Sankey). */
    inverted?: boolean;
    polar: boolean;
    zoomType?: 'x' | 'y';
    scrollablePlotArea?: {
      minWidth?: number;
      scrollPositionX?: number;
    };
    animation?: {
      duration?: number;
    };
    zooming?: {
      type: string;
    };
    plotBorderWidth?: number;
    backgroundColor?: string;
    marginBottom?: number;
    marginLeft?: number;
    marginRight?: number;
    width?: number;
    height?: number;
  };
  title?: {
    text: string | null;
  };
  subtitle?: {
    text: string | null;
  };
  series: SeriesType[];
  xAxis?: AxisSettings[];
  yAxis?: AxisSettings[];
  legend?: LegendSettings;
  plotOptions?: PlotOptions;
  navigator?: Navigator | { enabled: boolean; series?: { type: ChartType } };
  tooltip?: TooltipSettings;
  boost?: { useGPUTranslations: boolean; usePreAllocated: boolean };
  credits?: { enabled: boolean };
  exporting?: { enabled: boolean };
  drilldown?: DrilldownOptions;
  accessibility?: {
    enabled?: boolean;
    landmarkVerbosity?: 'one' | 'all';
  };
  time?: {
    useUTC?: boolean;
  };
  colorAxis?: {
    min?: number;
    max?: number;
    stops?: [number, string][];
    labels?: {
      format: string;
    };
  };
};

type Navigator = {
  series: {
    type: HighchartsType;
    dataGrouping: { enabled: boolean };
    color?: string;
  };
  enabled: boolean;
  margin: number;
  height: number;
  xAxis: AxisSettings;
  handles: {
    symbols?: string[];
    backgroundColor?: string;
    borderColor?: string;
  };
  maskInside: boolean;
  maskFill: string;
  outlineColor: string;
  outlineWidth: number;
  threshold?: number;
  tooltipFormatter?: (min: number, max: number) => { left: string; right: string };
};

const DEFAULT_STYLE_OPTIONS: ChartStyleOptions = {
  legend: {
    enabled: true,
    position: 'bottom',
  },
  navigator: {
    enabled: true,
  },
  markers: { enabled: false, fill: 'filled', size: 'small' },
  seriesLabels: { enabled: false, rotation: 0 },
  xAxis: {
    enabled: true,
    gridLines: false,
    isIntervalEnabled: false,
    labels: {
      enabled: true,
    },
    logarithmic: false,
    title: {
      enabled: false,
      text: 'X Axis title',
    },
  },
  yAxis: {
    enabled: true,
    gridLines: true,
    isIntervalEnabled: false,
    labels: {
      enabled: true,
    },
    logarithmic: false,
    title: {
      enabled: false,
      text: 'Y Axis title',
    },
  },
  y2Axis: {
    enabled: true,
    gridLines: true,
    isIntervalEnabled: false,
    labels: {
      enabled: true,
    },
    logarithmic: false,
    title: {
      enabled: false,
      text: 'Y2 Axis title',
    },
  },
  convolution: {
    enabled: false,
    selectedConvolutionType: 'byPercentage',
    minimalIndependentSlicePercentage: 3,
    independentSlicesCount: 7,
  },
  labels: {
    categories: true,
    enabled: true,
    percent: true,
    decimals: false,
    value: false,
  },
} as const;

/**
 * Returns default style options, which can be used as base for custom style options.
 *
 * @returns Style options object.
 */
export const getDefaultStyleOptions = (): typeof DEFAULT_STYLE_OPTIONS =>
  cloneDeep(DEFAULT_STYLE_OPTIONS);
