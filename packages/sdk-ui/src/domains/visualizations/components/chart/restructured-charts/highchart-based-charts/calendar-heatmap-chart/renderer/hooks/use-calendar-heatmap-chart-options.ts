import { useMemo } from 'react';

import type {
  SisenseChartDataPointEventHandler,
  SisenseChartDataPointsEventHandler,
} from '@/domains/visualizations/components/chart/components/sisense-chart/types.js';
import type { CalendarHeatmapChartDataOptionsInternal } from '@/domains/visualizations/core/chart-data-options/types.js';
import type { HighchartsOptionsInternal } from '@/domains/visualizations/core/chart-options-processor/chart-options-service.js';
import type { CalendarHeatmapChartDesignOptions } from '@/domains/visualizations/core/chart-options-processor/translations/design-options.js';
import type { BeforeRenderHandler } from '@/props';
import type { CalendarHeatmapChartEventProps } from '@/props.jsx';
import type { ContainerSize } from '@/shared/components/dynamic-size-container/dynamic-size-container';
import type { CalendarHeatmapSubtype, CalendarHeatmapViewType } from '@/types.js';

import { buildHighchartsOptions } from '../../../highcharts-based-chart-renderer/build-highchart-options.js';
import { useExtraConfig } from '../../../highcharts-based-chart-renderer/use-extra-config.js';
import type { CalendarHeatmapChartData } from '../../data.js';
import { getCalendarHeatmapHighchartsOptionsBuilder } from '../../highchart-options-builder/index.js';
import {
  getCalendarHeatmapDefaultColorOptions,
  withCalendarHeatmapDataColoring,
} from '../../utils/with-calendar-heatmap-data-coloring.js';
import { getDataPerChartInstance } from '../helpers/data-per-chart-instance.js';
import { calculateChartInstanceSize } from '../helpers/sizing-helpers.js';
import type { MonthData, MonthInfo } from '../helpers/view-helpers.js';
import { getDisplayMonths } from '../helpers/view-helpers.js';

/**
 * Custom hook for generating extra config for calendar heatmap chart.
 *
 * @returns Extra config object.
 */
const useCalendarHeatmapExtraConfig = () => {
  const extraConfig = useExtraConfig();
  return useMemo(
    () => ({
      ...extraConfig,
      themeSettings: {
        ...extraConfig.themeSettings,
        chart: {
          ...extraConfig.themeSettings.chart,
          animation: {
            ...extraConfig.themeSettings.chart.animation,
            redraw: {
              ...extraConfig.themeSettings.chart.animation.redraw,
              // Disable errorneous "redraw" animation for calendar heatmap chart
              duration: 0,
            },
          },
        },
      },
    }),
    [extraConfig],
  );
};

/**
 * Inputs of {@link useCalendarHeatmapChartOptions}.
 */
export interface UseCalendarHeatmapChartOptionsParams {
  chartData: CalendarHeatmapChartData;
  dataOptions: CalendarHeatmapChartDataOptionsInternal;
  designOptions: CalendarHeatmapChartDesignOptions;
  availableMonths: MonthInfo[];
  currentMonth: MonthData;
  subtype: CalendarHeatmapSubtype;
  viewType: CalendarHeatmapViewType;
  containerSize: ContainerSize;
  eventHandlers: Pick<
    CalendarHeatmapChartEventProps,
    'onDataPointClick' | 'onDataPointContextMenu' | 'onDataPointsSelected'
  >;
  onBeforeRender?: BeforeRenderHandler;
}

/**
 * Custom hook for generating Highcharts options for calendar heatmap charts.
 *
 * Transforms chart data, design options, and event handlers into Highcharts configuration
 * objects for each month in the current view. Each month gets its own chart instance
 * with filtered data and appropriate sizing.
 *
 * @param params - The complete chart data, the internal data options, the design options, every
 *   month that has data, the month in view, the chart subtype, the view type (which sets how many
 *   months are shown), the container size used to size each month's chart, the data point event
 *   handlers, and an optional callback run before each chart renders.
 * @returns Array of Highcharts options objects, one for each month in the current view.
 *
 * @example
 * ```typescript
 * const chartOptionsPerMonth = useCalendarHeatmapChartOptions({
 *   chartData,
 *   dataOptions,
 *   designOptions,
 *   availableMonths,
 *   currentMonth,
 *   viewType,
 *   containerSize,
 *   eventHandlers: { onDataPointClick: handleClick },
 *   onBeforeRender
 * });
 * ```
 */
export function useCalendarHeatmapChartOptions(
  params: UseCalendarHeatmapChartOptionsParams,
): HighchartsOptionsInternal[] {
  const {
    chartData,
    dataOptions,
    designOptions,
    availableMonths,
    currentMonth,
    subtype,
    viewType,
    containerSize,
    eventHandlers,
    onBeforeRender,
  } = params;
  const extraConfig = useCalendarHeatmapExtraConfig();

  // Coloring should be applied to entire chart data, not just month data
  const chartDataWithColoring = useMemo(() => {
    const colorOptions =
      dataOptions.value.color ?? getCalendarHeatmapDefaultColorOptions(extraConfig.themeSettings);
    return withCalendarHeatmapDataColoring(colorOptions)(chartData);
  }, [chartData, dataOptions.value.color, extraConfig.themeSettings]);

  // Generate chart options for each chart instance
  return useMemo(() => {
    if (availableMonths.length === 0) return [];

    const monthsToDisplay = getDisplayMonths(availableMonths, currentMonth, viewType);
    const dataPerChartInstance = getDataPerChartInstance(
      subtype,
      viewType,
      monthsToDisplay,
      chartDataWithColoring,
    );

    return dataPerChartInstance.map((data) => {
      // Calculate chart size for this specific chart instance
      const chartSize = calculateChartInstanceSize(
        containerSize,
        subtype,
        viewType,
        data,
        designOptions.startOfWeek,
      );

      const highchartsOptionsBuilder = getCalendarHeatmapHighchartsOptionsBuilder(subtype);

      return buildHighchartsOptions({
        highchartsOptionsBuilder,
        chartData: data,
        dataOptions,
        designOptions: {
          ...designOptions,
          width: chartSize.width,
          height: chartSize.height,
          cellSize: chartSize.cellSize,
        },
        dataPointsEventHandlers: {
          onDataPointClick: eventHandlers.onDataPointClick as SisenseChartDataPointEventHandler,
          onDataPointContextMenu:
            eventHandlers.onDataPointContextMenu as SisenseChartDataPointEventHandler,
          onDataPointsSelected:
            eventHandlers.onDataPointsSelected as SisenseChartDataPointsEventHandler,
        },
        extraConfig,
        onBeforeRender,
      });
    });
  }, [
    availableMonths,
    currentMonth,
    viewType,
    subtype,
    chartDataWithColoring,
    dataOptions,
    designOptions,
    containerSize,
    eventHandlers.onDataPointClick,
    eventHandlers.onDataPointContextMenu,
    eventHandlers.onDataPointsSelected,
    extraConfig,
    onBeforeRender,
  ]);
}
