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

export type SisenseChartDataPointsEventHandler = (
  points: SisenseChartDataPoint[],
  nativeEvent: MouseEvent,
) => void;

export type SisenseChartDataPoint =
  | DataPoint
  | ScatterDataPoint
  | BoxplotDataPoint
  | CalendarHeatmapDataPoint;

export type SisenseChartDataPointEventHandler = (
  point: SisenseChartDataPoint,
  nativeEvent: PointerEvent,
) => void;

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

export type SisenseChartType =
  | CartesianChartType
  | CategoricalChartType
  | ScatterChartType
  | BoxplotChartType;
