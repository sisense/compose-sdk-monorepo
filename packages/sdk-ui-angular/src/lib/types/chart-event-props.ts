import type { Data } from '@sisense/sdk-data';
import type {
  BeforeRenderHandler,
  IndicatorBeforeRenderHandler,
  KpiBeforeRenderHandler,
} from '@sisense/sdk-ui-preact';

import type {
  AreamapDataPointEventHandler,
  BoxplotDataPointEventHandler,
  CalendarHeatmapDataPointEventHandler,
  CalendarHeatmapDataPointsEventHandler,
  ChartDataPointClickEventHandler,
  ChartDataPointContextMenuEventHandler,
  ChartDataPointsEventHandler,
  DataPointEventHandler,
  DataPointsEventHandler,
  IndicatorDataPointEventHandler,
  KpiDataPointEventHandler,
  PivotTableDataPointEventHandler,
  ScatterDataPointEventHandler,
  ScatterDataPointsEventHandler,
  ScattermapDataPointEventHandler,
} from './data-point';

/**
 * Event props shared by the charts rendered with Highcharts: a callback to adjust the Highcharts
 * options before the chart renders.
 */
export interface HighchartsBasedChartEventProps {
  /**
   * {@inheritDoc @sisense/sdk-ui!ChartProps.onBeforeRender}
   *
   * @category Callbacks
   */
  beforeRender?: BeforeRenderHandler;
}

/**
 * Event props shared by every chart, the table and widgets: a callback to modify the query
 * result data after it is retrieved and before it is rendered.
 */
export interface BaseChartEventProps {
  /**
   * {@inheritDoc @sisense/sdk-ui!ChartProps.onDataReady}
   *
   * @category Callbacks
   */
  dataReady?: (data: Data) => Data;
}

/**
 * Event props for regular (non-specific) charts which uses DataPoint type
 * to describe data points for events.
 */
export interface RegularChartEventProps
  extends BaseChartEventProps,
    HighchartsBasedChartEventProps {
  /**
   * {@inheritDoc @sisense/sdk-ui!ChartProps.onDataPointClick}
   *
   * @category Callbacks
   */
  dataPointClick?: DataPointEventHandler;
  /**
   * {@inheritDoc @sisense/sdk-ui!ChartProps.onDataPointContextMenu}
   *
   * @category Callbacks
   */
  dataPointContextMenu?: DataPointEventHandler;
  /**
   * {@inheritDoc @sisense/sdk-ui!ChartProps.onDataPointsSelected}
   *
   * @category Callbacks
   */
  dataPointsSelect?: DataPointsEventHandler;
}

/**
 * Event props for Scatter chart which uses ScatterDataPoint type
 * to describe data points for events.
 */
export interface ScatterChartEventProps
  extends BaseChartEventProps,
    HighchartsBasedChartEventProps {
  /**
   * {@inheritDoc @sisense/sdk-ui!ScatterChartProps.onDataPointClick}
   *
   * @category Callbacks
   */
  dataPointClick?: ScatterDataPointEventHandler;
  /**
   * {@inheritDoc @sisense/sdk-ui!ScatterChartProps.onDataPointContextMenu}
   *
   * @category Callbacks
   */
  dataPointContextMenu?: ScatterDataPointEventHandler;
  /**
   * {@inheritDoc @sisense/sdk-ui!ScatterChartProps.onDataPointsSelected}
   *
   * @category Callbacks
   */
  dataPointsSelect?: ScatterDataPointsEventHandler;
}

/**
 * Event props for Areamap chart which uses AreamapDataPoint type
 * to describe data points for events.
 */
export interface AreamapChartEventProps extends BaseChartEventProps {
  /**
   * {@inheritDoc @sisense/sdk-ui!AreamapChartProps.onDataPointClick}
   *
   * @category Callbacks
   */
  dataPointClick?: AreamapDataPointEventHandler;
}

/**
 * Event props for Scattermap chart which uses ScattermapDataPoint type
 * to describe data points for events.
 */
export interface ScattermapChartEventProps extends BaseChartEventProps {
  /**
   * {@inheritDoc @sisense/sdk-ui!ScattermapChartProps.onDataPointClick}
   *
   * @category Callbacks
   */
  dataPointClick?: ScattermapDataPointEventHandler;
}

/**
 * Event props for Boxplot chart which uses BoxplotDataPoint type
 * to describe data points for events.
 */
export interface BoxplotChartEventProps
  extends BaseChartEventProps,
    HighchartsBasedChartEventProps {
  /**
   * {@inheritDoc @sisense/sdk-ui!BoxplotChartProps.onDataPointClick}
   *
   * @category Callbacks
   */
  dataPointClick?: BoxplotDataPointEventHandler;

  /**
   * {@inheritDoc @sisense/sdk-ui!BoxplotChartProps.onDataPointContextMenu}
   *
   * @category Callbacks
   */
  dataPointContextMenu?: BoxplotDataPointEventHandler;

  /**
   * {@inheritDoc @sisense/sdk-ui!BoxplotChartProps.onDataPointsSelected}
   *
   * @category Callbacks
   */
  dataPointsSelect?: DataPointsEventHandler;
}

/**
 * Event props for the indicator chart: an indicator-specific `beforeRender`, and a `dataPointClick`
 * whose event carries an `IndicatorDataPoint`.
 */
export interface IndicatorChartEventProps extends BaseChartEventProps {
  /**
   * {@inheritDoc @sisense/sdk-ui!IndicatorChartProps.onBeforeRender}
   *
   * @category Callbacks
   */
  beforeRender?: IndicatorBeforeRenderHandler;
  /**
   * {@inheritDoc @sisense/sdk-ui!IndicatorChartProps.onDataPointClick}
   *
   * @category Callbacks
   * @internal
   */
  dataPointClick?: IndicatorDataPointEventHandler;
}

/**
 * Event props for KPI chart which uses KpiDataPoint type
 * to describe data points for events.
 */
export interface KpiChartEventProps extends BaseChartEventProps {
  /**
   * {@inheritDoc @sisense/sdk-ui!KpiChartProps.onBeforeRender}
   *
   * @category Callbacks
   */
  beforeRender?: KpiBeforeRenderHandler;
  /**
   * {@inheritDoc @sisense/sdk-ui!KpiChartProps.onDataPointClick}
   *
   * @category Callbacks
   */
  dataPointClick?: KpiDataPointEventHandler;
  /**
   * {@inheritDoc @sisense/sdk-ui!KpiChartProps.onDataPointContextMenu}
   *
   * @category Callbacks
   */
  dataPointContextMenu?: KpiDataPointEventHandler;
}

/**
 * Event props for CalendarHeatmap chart which uses CalendarHeatmapDataPoint type
 * to describe data points for events.
 */
export interface CalendarHeatmapChartEventProps
  extends BaseChartEventProps,
    HighchartsBasedChartEventProps {
  /**
   * {@inheritDoc @sisense/sdk-ui!ScatterChartProps.onDataPointClick}
   *
   * @category Callbacks
   */
  dataPointClick?: CalendarHeatmapDataPointEventHandler;
  /**
   * {@inheritDoc @sisense/sdk-ui!ScatterChartProps.onDataPointContextMenu}
   *
   * @category Callbacks
   */
  dataPointContextMenu?: CalendarHeatmapDataPointEventHandler;
  /**
   * {@inheritDoc @sisense/sdk-ui!ScatterChartProps.onDataPointsSelected}
   *
   * @category Callbacks
   */
  dataPointsSelect?: CalendarHeatmapDataPointsEventHandler;
}

/**
 * Event props for the pivot table, whose cell events carry a `PivotTableDataPoint`.
 */
export interface PivotTableEventProps {
  /**
   * {@inheritDoc @sisense/sdk-ui!PivotTableProps.onDataPointClick}
   *
   * @category Callbacks
   */
  dataPointClick?: PivotTableDataPointEventHandler;
  /**
   * {@inheritDoc @sisense/sdk-ui!PivotTableProps.onDataPointContextMenu}
   *
   * @category Callbacks
   */
  dataPointContextMenu?: PivotTableDataPointEventHandler;
}

/**
 * Event props for the generic chart, whose handlers accept the data point of any chart type,
 * since the chart type is chosen at runtime.
 */
export interface ChartEventProps extends BaseChartEventProps {
  /**
   * {@inheritDoc @sisense/sdk-ui!ChartProps.onDataPointClick}
   *
   * @category Callbacks
   */
  dataPointClick?: ChartDataPointClickEventHandler;

  /**
   * {@inheritDoc @sisense/sdk-ui!ChartProps.onDataPointContextMenu}
   *
   * @category Callbacks
   */
  dataPointContextMenu?: ChartDataPointContextMenuEventHandler;

  /**
   * {@inheritDoc @sisense/sdk-ui!ChartProps.onDataPointsSelected}
   *
   * @category Callbacks
   */
  dataPointsSelect?: ChartDataPointsEventHandler;

  /**
   * {@inheritDoc @sisense/sdk-ui!ChartProps.onBeforeRender}
   *
   * @category Callbacks
   */
  beforeRender?:
    | HighchartsBasedChartEventProps['beforeRender']
    | IndicatorChartEventProps['beforeRender']
    | KpiBeforeRenderHandler;
}

/**
 * Removes the `on*` event props of a Preact chart props type, so an Angular component can declare
 * its own event props (named without the `on` prefix) in their place.
 */
export type WithoutPreactChartEventProps<T> = Omit<
  T,
  | 'onBeforeRender'
  | 'onDataReady'
  | 'onDataPointClick'
  | 'onDataPointContextMenu'
  | 'onDataPointsSelected'
>;
