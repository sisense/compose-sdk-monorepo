/* eslint-disable @typescript-eslint/no-use-before-define */
import type Highcharts from '@sisense/sisense-charts';
import type { SeriesLegendItemClickCallbackFunction } from '@sisense/sisense-charts';
import merge from 'deepmerge';
import isNull from 'lodash-es/isNull';

import type { ChartDataOptionsInternal } from '@/domains/visualizations/core/chart-data-options/types.js';
import type {
  HighchartsPoint,
  HighchartsPointerEvent,
  HighchartsSelectEvent,
  HighchartsSelectEventAxis,
} from '@/types.js';

import type {
  SisenseChartDataPointEventHandler,
  SisenseChartDataPointsEventHandler,
} from '../../components/chart/components/sisense-chart/types';
import type { HighchartsOptionsInternal } from './chart-options-service';
import { getDataPoint } from './data-points';

type HighchartsChartWithCustomProperties = Highcharts.Chart & {
  /**
   * Custom property that indicates that redraw was triggered by drill action.
   */
  isDrillingDownAction?: boolean;
  /**
   * Method to drill up.
   * Exposed Highcharts internal method.
   */
  drillUp: () => void;
};

/**
 * The Highcharts event settings {@link applyEventHandlersToChart} merges into the chart options:
 * selection, drilldown and redraw events on the chart, legend clicks and point events on the
 * series.
 */
export type HighchartsEventOptions = {
  chart: {
    zoomType?: string;
    events: {
      selection?: (ev: HighchartsSelectEvent) => void;
      drilldown?: (this: HighchartsChartWithCustomProperties) => void;
      redraw?: (this: HighchartsChartWithCustomProperties) => void;
    };
  };
  plotOptions: {
    series: {
      events?: {
        legendItemClick?: SeriesLegendItemClickCallbackFunction;
      };
      point: {
        events: {
          click?: (ev: HighchartsPointerEvent) => void;
          contextmenu?: (ev: HighchartsPointerEvent) => void;
        };
      };
    };
  };
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const getStringProp = (obj: unknown, key: string): string | undefined => {
  if (!isRecord(obj)) return undefined;
  const value = obj[key];
  return typeof value === 'string' ? value : undefined;
};

const toggleRelatedSeriesVisibility: SeriesLegendItemClickCallbackFunction = function () {
  const clickedSeriesName = this.name;
  const clickedSeriesId = getStringProp(this.options, 'id');

  const nextVisible = !this.visible;
  const linkedSeries = this.chart.series.filter((series) => {
    if (series === this) return false;
    const relatesTo = getStringProp(series.options, 'statisticalSeriesRelatesToSeries');
    if (relatesTo === undefined) return false;
    return (
      relatesTo === clickedSeriesName ||
      (clickedSeriesId !== undefined && relatesTo === clickedSeriesId)
    );
  });

  linkedSeries.forEach((series) => series.setVisible(nextVisible, false));
};

/**
 * The data point event handlers a chart can take. Each one is optional.
 */
type ChartEventHandlers = {
  /** Called when a data point is clicked. */
  onDataPointClick?: SisenseChartDataPointEventHandler;
  /** Called when a data point is right-clicked. */
  onDataPointContextMenu?: SisenseChartDataPointEventHandler;
  /** Called when data points are selected by dragging over the chart. */
  onDataPointsSelected?: SisenseChartDataPointsEventHandler;
};

/**
 * Adds event handling to Highcharts options:
 * - a legend click on a series also shows or hides its trend and forecast series;
 * - a pie chart drills up on redraw unless the redraw comes from a drilldown;
 * - each given handler is wired to the matching Highcharts event, and receives the data point
 *   built from the Highcharts point and `dataOptions`.
 *
 * A selection handler turns on drag-selection along x, or along x and y for scatter and bubble
 * charts. Heatmaps get no zoom type.
 *
 * @param chartOptions - The Highcharts options to extend. Not mutated.
 * @param dataOptions - The chart's internal data options, used to build data points.
 * @param handlers - The data point event handlers.
 * @returns New Highcharts options with the event settings merged in.
 */
export const applyEventHandlersToChart = (
  chartOptions: HighchartsOptionsInternal,
  dataOptions: ChartDataOptionsInternal,
  handlers: ChartEventHandlers = {},
): HighchartsOptionsInternal => {
  const { onDataPointClick, onDataPointContextMenu, onDataPointsSelected } = handlers;
  const eventOptions: HighchartsEventOptions = {
    chart: {
      events: {
        drilldown: function () {
          if (this.options?.chart?.type === 'pie') {
            this.isDrillingDownAction = true; // Set custom flag
          }
        },
        redraw: function () {
          if (this.options?.chart?.type === 'pie') {
            if (!this.isDrillingDownAction) {
              this.drillUp();
            } else {
              delete this.isDrillingDownAction;
            }
          }
        },
      },
    },
    plotOptions: {
      series: {
        events: {
          legendItemClick: toggleRelatedSeriesVisibility,
        },
        point: {
          events: {
            // will be overwritten if onDataPointClick is provided
            click: () => {},
          },
        },
      },
    },
  };

  if (onDataPointsSelected) {
    // make selection one dimensional (X) for all charts except heatmap
    if (chartOptions.chart?.type !== 'heatmap') {
      eventOptions.chart.zoomType = 'x';
    }
    // make selection two dimensional (X and Y) for scatter charts
    if (['scatter', 'bubble'].includes(chartOptions.chart?.type)) {
      eventOptions.chart.zoomType = 'xy';
    }
    eventOptions.chart.events.selection = (nativeEvent: HighchartsSelectEvent) => {
      nativeEvent.preventDefault();
      const { xAxis, yAxis, originalEvent } = nativeEvent;
      const selectedPoints = getSelectedPoints(xAxis[0], yAxis[0]);
      selectedPoints.forEach((point) => {
        point.state = '';
      });
      onDataPointsSelected(
        selectedPoints.map((p) => getDataPoint(p, dataOptions)),
        originalEvent,
      );
    };
  }

  if (onDataPointClick) {
    eventOptions.plotOptions.series.point.events.click = (nativeEvent: HighchartsPointerEvent) => {
      const isValidPoint = !!nativeEvent.point.options; // any valid point should contain `options` property
      if (isValidPoint) {
        nativeEvent.point.state = 'hover';
        onDataPointClick(getDataPoint(nativeEvent.point, dataOptions), nativeEvent);
      }
    };
  }

  if (onDataPointContextMenu) {
    eventOptions.plotOptions.series.point.events.contextmenu = (
      nativeEvent: HighchartsPointerEvent,
    ) => {
      nativeEvent.preventDefault();
      onDataPointContextMenu(getDataPoint(nativeEvent.point, dataOptions), nativeEvent);
    };
  }

  return merge(chartOptions, eventOptions);
};

/**
 * Composable variant of applyEventHandlersToChart.
 * Returns a function that applies event handlers to the chart options.
 *
 * @param dataOptions - The data options to use.
 * @param handlers - The data point event handlers.
 * @returns A function that applies event handlers to the chart options.
 */
export function withEventHandlers(
  dataOptions: ChartDataOptionsInternal,
  handlers: ChartEventHandlers = {},
): (chartOptions: HighchartsOptionsInternal) => HighchartsOptionsInternal {
  const { onDataPointClick, onDataPointContextMenu, onDataPointsSelected } = handlers;
  return (chartOptions) =>
    applyEventHandlersToChart(chartOptions, dataOptions, {
      onDataPointClick,
      onDataPointContextMenu,
      onDataPointsSelected,
    });
}

const getSelectedPoints = (
  xAxis: HighchartsSelectEventAxis,
  yAxis?: HighchartsSelectEventAxis,
): HighchartsPoint[] => {
  const xPoints = xAxis.axis.series
    .flatMap((series) => series.points)
    .filter(({ x, y }) => {
      const isInRange = x >= xAxis.min && x <= xAxis.max;
      // filters out the redundant points (for cartesian chart with 2 categories)
      const isValidPoint = !isNull(y);
      return isInRange && isValidPoint;
    });

  if (!yAxis) return xPoints;

  const yPoints = yAxis.axis.series
    .flatMap((series) => series.points)
    .filter(({ y }) => y >= yAxis.min && y <= yAxis.max);

  return xPoints.filter((point) => yPoints.includes(point));
};
