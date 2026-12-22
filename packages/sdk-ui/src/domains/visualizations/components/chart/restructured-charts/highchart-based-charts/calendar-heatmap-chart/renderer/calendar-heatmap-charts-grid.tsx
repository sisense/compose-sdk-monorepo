import type { CSSProperties } from 'react';
import React, { useMemo } from 'react';

import styled from '@emotion/styled';

import type { HighchartsOptionsInternal } from '@/domains/visualizations/core/chart-options-processor/chart-options-service.js';
import { HighchartsRenderer } from '@/domains/visualizations/core/highcharts-renderer';
import { useThemeContext } from '@/infra/contexts/theme-provider/theme-context';
import type { ContainerSize } from '@/shared/components/dynamic-size-container/dynamic-size-container';
import type { CalendarHeatmapSubtype, CalendarHeatmapViewType, TextStyle } from '@/types';

import { CALENDAR_HEATMAP_SIZING } from '../constants.js';
import { ViewType } from '../types.js';
import { getViewGridInfo } from './helpers/sizing-helpers.js';
import type { MonthData, MonthInfo } from './helpers/view-helpers.js';
import { getDisplayMonths, shouldUseShortMonthNames } from './helpers/view-helpers.js';

type CssPointerEvents = NonNullable<CSSProperties['pointerEvents']>;

const CSS_POINTER_EVENTS: readonly CssPointerEvents[] = [
  'auto',
  'none',
  'visiblePainted',
  'visibleFill',
  'visibleStroke',
  'visible',
  'painted',
  'fill',
  'stroke',
  'all',
  'inherit',
  'initial',
  'revert',
  'revert-layer',
  'unset',
  '-moz-initial',
];

/**
 * Checks whether a `pointerEvents` text style value is a CSS `pointer-events` value. A browser
 * ignores any other value, so leaving it out of the style changes nothing on screen.
 *
 * @param value - The `pointerEvents` value of a text style.
 * @returns `true` for a CSS `pointer-events` value.
 */
const isCssPointerEvents = (value: string): value is CssPointerEvents => {
  const normalized = value.trim().toLowerCase();
  // CSS keywords are case-insensitive, and any property value may be a `var()` or `env()` reference.
  return (
    normalized.startsWith('var(') ||
    normalized.startsWith('env(') ||
    CSS_POINTER_EVENTS.some((cssValue) => cssValue.toLowerCase() === normalized)
  );
};

export const ChartsContainer = styled.div<{
  viewType: CalendarHeatmapViewType;
  gridCols: number;
  gridRows: number;
}>`
  display: grid;
  column-gap: 30px;
  row-gap: 10px;
  grid-template-columns: repeat(${(props) => props.gridCols}, 1fr);
  grid-template-rows: repeat(${(props) => props.gridRows}, 1fr);
  background-color: transparent;
  place-items: center; /* Center each grid item horizontally and vertically */
`;

export const ChartWrapper = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
`;

export const ChartTitle = styled.h3`
  font-size: 13px;
  font-weight: 400;
  color: #333;
  text-align: center;
  text-transform: capitalize;
  margin: 0;
  height: ${CALENDAR_HEATMAP_SIZING.TITLE_HEIGHT}px;
`;

interface CalendarHeatmapChartsGridProps {
  monthCharts: (HighchartsOptionsInternal | null)[];
  availableMonths: MonthInfo[];
  currentMonth: MonthData;
  subtype: CalendarHeatmapSubtype;
  viewType: CalendarHeatmapViewType;
  size: ContainerSize;
  monthLabels?: {
    enabled?: boolean;
    style?: TextStyle;
  };
  /** Render signal — fired from the first month chart's Highcharts load/render. */
  onReady?: () => void;
}

/**
 * Renders the months in view of a calendar heatmap as a grid of Highcharts charts, one per entry
 * of `monthCharts`. The split subtype has one chart per month in view, with a month title above
 * each chart when month labels are enabled (never in the single-month view); the continuous
 * subtype merges the months into fewer charts (one for the month, quarter and half-year views,
 * two for the year view). Used by `CalendarHeatmap` for every view type.
 *
 * @param props - The per-month Highcharts options, the available months and the month in view
 *   (which pick the months shown), the chart subtype and view type, the container size (which
 *   sets the grid columns and rows), the month label settings, and an optional `onReady` callback
 *   fired by the first rendered month chart.
 * @returns The grid of month charts, or `null` when there are no available months.
 */
export const CalendarHeatmapChartsGrid: React.FC<CalendarHeatmapChartsGridProps> = (props) => {
  const {
    monthCharts,
    availableMonths,
    currentMonth,
    subtype,
    viewType,
    monthLabels,
    size,
    onReady,
  } = props;
  const { themeSettings } = useThemeContext();

  // Calculate responsive grid layout
  const gridInfo = useMemo(() => {
    return getViewGridInfo(viewType, size, subtype);
  }, [viewType, subtype, size]);

  if (availableMonths.length === 0) return null;

  const monthsToDisplay = getDisplayMonths(availableMonths, currentMonth, viewType);
  const firstRenderableIndex = monthCharts.findIndex(
    (chartOptions, index) => !!chartOptions && !!monthsToDisplay[index],
  );

  return (
    <ChartsContainer viewType={viewType} gridCols={gridInfo.cols} gridRows={gridInfo.rows}>
      {monthCharts.map((chartOptions, index) => {
        if (!chartOptions) return null;

        const month = monthsToDisplay[index];
        if (!month) return null;

        // Determine whether to use short month names based on chart width
        const shouldUseShortMonthName = shouldUseShortMonthNames(chartOptions.chart.width ?? 0);

        // Attach render→onReady to the first rendered month chart only.
        const chartOnReady = index === firstRenderableIndex ? onReady : undefined;

        const { pointerEvents, ...monthLabelsStyle } = monthLabels?.style ?? {};
        const monthTitleStyle: CSSProperties = {
          ...monthLabelsStyle,
          ...(pointerEvents !== undefined &&
            isCssPointerEvents(pointerEvents) && { pointerEvents }),
          color: monthLabels?.style?.color || themeSettings?.chart.textColor,
          fontFamily: monthLabels?.style?.fontFamily || themeSettings?.typography.fontFamily,
        };

        return (
          <ChartWrapper key={`${month.year}-${month.month}`}>
            {monthLabels?.enabled &&
              viewType !== ViewType.MONTH &&
              subtype === 'calendar-heatmap/split' && (
                <ChartTitle style={monthTitleStyle}>
                  {shouldUseShortMonthName ? month.shortMonthName : month.monthName}
                </ChartTitle>
              )}
            <HighchartsRenderer options={chartOptions} onReady={chartOnReady} />
          </ChartWrapper>
        );
      })}
    </ChartsContainer>
  );
};
