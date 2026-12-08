import React, { useMemo } from 'react';

import styled from '@emotion/styled';

import type { ChartRendererProps } from '@/domains/visualizations/components/chart/types.js';
import { useThemeContext } from '@/infra/contexts/theme-provider/index.js';
import type { Themable } from '@/infra/contexts/theme-provider/types.js';
import { useDateFormatter } from '@/shared/hooks/useDateFormatter.js';
import type { CalendarHeatmapSubtype, CalendarHeatmapViewType } from '@/types.js';

import type { HighchartsBasedChartRendererProps } from '../../highcharts-based-chart-renderer/highcharts-based-chart-renderer.js';
import { isCalendarHeatmapChartDataOptionsInternal } from '../data-options/index.js';
import { isCalendarHeatmapChartData } from '../data.js';
import { CalendarHeatmapChartsGrid } from './calendar-heatmap-charts-grid.js';
import { CalendarPagination } from './calendar-pagination/index.js';
import { getAvailableMonths } from './helpers/view-helpers.js';
import { useCalendarHeatmapChartOptions, useCalendarHeatmapPagination } from './hooks/index.js';

export const ChartRootContainer = styled.div<Themable>`
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  margin: 0 auto;
  background-color: ${({ theme }) => theme.chart.backgroundColor};
`;

export const ChartsWrapper = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  flex: 1;
`;

/**
 * Props of the calendar heatmap renderer: the Highcharts-based renderer props specialized for the
 * `calendar-heatmap` chart type.
 */
export type CalendarHeatmapProps = HighchartsBasedChartRendererProps<'calendar-heatmap'>;

/**
 * Renders a calendar heatmap: an optional month pagination bar above a grid of Highcharts charts
 * (one per month in view in the split subtype; the continuous subtype merges the months into one
 * chart, or two in the year view). The calendar heatmap chart builder registers it as its renderer
 * component; it keeps the month in view as local state, starting from `pagination.startMonth`
 * of the design options.
 *
 * @param props - The calendar heatmap chart data, data options and design options, the container
 *   size, and the data point click, context menu and selection handlers, plus the `onBeforeRender`
 *   and `onReady` callbacks passed through to the month charts.
 * @returns The pagination bar (when enabled) and the grid of month charts.
 */
export function CalendarHeatmap(props: CalendarHeatmapProps) {
  const {
    chartData,
    dataOptions,
    designOptions,
    onDataPointClick,
    onDataPointContextMenu,
    onDataPointsSelected,
    onBeforeRender,
    onReady,
    size,
  } = props;
  const { themeSettings } = useThemeContext();
  const dateFormatter = useDateFormatter();
  const subtype: CalendarHeatmapSubtype = designOptions.subtype;
  const viewType: CalendarHeatmapViewType = designOptions.viewType;

  const { currentMonth, setCurrentMonth } = useCalendarHeatmapPagination({
    chartData,
    startMonth: designOptions.pagination?.startMonth,
  });

  // Get available months from data
  const availableMonths = useMemo(() => {
    return getAvailableMonths(chartData, dateFormatter, currentMonth, viewType);
  }, [chartData, dateFormatter, currentMonth, viewType]);

  // Generate chart options
  const chartOptionsPerMonth = useCalendarHeatmapChartOptions({
    chartData,
    dataOptions,
    designOptions,
    availableMonths,
    currentMonth,
    subtype,
    viewType,
    containerSize: size,
    eventHandlers: {
      onDataPointClick,
      onDataPointContextMenu,
      onDataPointsSelected,
    },
    onBeforeRender,
  });

  return (
    <ChartRootContainer theme={themeSettings}>
      {availableMonths.length > 0 && designOptions.pagination?.enabled && (
        <CalendarPagination
          value={currentMonth}
          availableMonths={availableMonths}
          viewType={viewType}
          onChange={setCurrentMonth}
          labelStyle={designOptions.pagination?.style}
        />
      )}

      <ChartsWrapper>
        <CalendarHeatmapChartsGrid
          monthCharts={chartOptionsPerMonth}
          availableMonths={availableMonths}
          currentMonth={currentMonth}
          viewType={viewType}
          subtype={subtype}
          monthLabels={designOptions.monthLabels}
          size={size}
          onReady={onReady}
        />
      </ChartsWrapper>
    </ChartRootContainer>
  );
}

/**
 * Type guard that tells whether generic chart renderer props carry calendar heatmap chart data and
 * calendar heatmap data options, so they can be passed to {@link CalendarHeatmap}.
 *
 * @param props - Chart renderer props to check.
 * @returns `true` when the props are calendar heatmap renderer props.
 */
export const isCalendarHeatmapProps = (props: ChartRendererProps): props is CalendarHeatmapProps =>
  !!props.chartData &&
  isCalendarHeatmapChartData(props.chartData) &&
  isCalendarHeatmapChartDataOptionsInternal(props.dataOptions);
