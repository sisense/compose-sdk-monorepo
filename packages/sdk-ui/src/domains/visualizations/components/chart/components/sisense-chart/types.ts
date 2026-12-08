import type { ChartDataOptionsInternal } from '@/domains/visualizations/core/chart-data-options/types';
import type { ChartData } from '@/domains/visualizations/core/chart-data/types.js';
import type { ChartDesignOptions } from '@/domains/visualizations/core/chart-options-processor/translations/types.js';
import type { BeforeRenderHandler } from '@/props.js';
import type {
  BoxplotChartType,
  BoxplotDataPoint,
  CalendarHeatmapDataPoint,
  CartesianChartType,
  CategoricalChartType,
  DataPoint,
  ScatterChartType,
  ScatterDataPoint,
} from '@/types.js';

/**
 * Handler for a selection of several data points (a drag-select on the chart).
 *
 * @param points - The selected data points.
 * @param nativeEvent - The mouse event that ended the selection.
 */
export type SisenseChartDataPointsEventHandler = (
  points: SisenseChartDataPoint[],
  nativeEvent: MouseEvent,
) => void;

/**
 * A data point of any chart type that {@link SisenseChartProps} renders.
 */
export type SisenseChartDataPoint =
  | DataPoint
  | ScatterDataPoint
  | BoxplotDataPoint
  | CalendarHeatmapDataPoint;

/**
 * Handler for an event on one data point, such as a click or a context menu.
 *
 * @param point - The data point.
 * @param nativeEvent - The pointer event.
 */
export type SisenseChartDataPointEventHandler = (
  point: SisenseChartDataPoint,
  nativeEvent: PointerEvent,
) => void;

/**
 * Props of the `SisenseChart` component.
 */
export interface SisenseChartProps {
  chartType: SisenseChartType;
  chartData: ChartData;
  dataOptions: ChartDataOptionsInternal;
  designOptions: ChartDesignOptions;
  onDataPointClick?: SisenseChartDataPointEventHandler;
  onDataPointContextMenu?: SisenseChartDataPointEventHandler;
  onDataPointsSelected?: SisenseChartDataPointsEventHandler;
  onBeforeRender?: BeforeRenderHandler;
  /**
   * Called when Highcharts finishes painting the chart (`chart.events.load` /
   * `render`). Used by RegularChart as the paint signal for the shared chart
   * `onReady` readiness contract (see `BaseChartEventProps.onReady` in props).
   */
  onReady?: () => void;
  size?: {
    width?: number;
    height?: number;
  };
}

/**
 * The chart types that the `SisenseChart` component renders.
 */
export type SisenseChartType =
  | CartesianChartType
  | CategoricalChartType
  | ScatterChartType
  | BoxplotChartType;
