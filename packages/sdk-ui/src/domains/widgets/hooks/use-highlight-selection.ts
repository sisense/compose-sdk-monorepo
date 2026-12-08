import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import type {
  CartesianChartDataOptions,
  ChartDataOptions,
} from '@/domains/visualizations/core/chart-data-options/types';
import type { HighchartsOptionsInternal } from '@/domains/visualizations/core/chart-options-processor/chart-options-service';
import type { HighchartsOptions } from '@/domains/visualizations/core/chart-options-processor/chart-options-service';
import {
  isCartesian,
  isScatter,
} from '@/domains/visualizations/core/chart-options-processor/translations/types';
import type {
  ChartDataPoint,
  ChartDataPoints,
  ChartType,
  DataPoint,
  ScatterDataPoint,
} from '@/types';

/**
 * Checks if selection is allowed for the given chart type and data options.
 * @param chartType - The type of the chart.
 * @param dataOptions - The data options for the chart.
 * @param enabled - Whether selection is enabled.
 * @returns Whether selection is allowed.
 */
const isSelectionAllowedForChart = (
  chartType: ChartType,
  dataOptions: ChartDataOptions,
): boolean => {
  return (
    (isCartesian(chartType) && (dataOptions as CartesianChartDataOptions).category?.length === 1) ||
    isScatter(chartType)
  );
};

/** Parameters of {@link useHighlightSelection}. */
type UseHighlightSelectionParams = {
  chartType: ChartType;
  dataOptions: ChartDataOptions;
  enabled: boolean;
};

/**
 * Keeps the data points a user selected or clicked in a chart widget highlighted, and dims the
 * rest.
 *
 * Applies only when `enabled` and the chart allows it: a cartesian chart with exactly one category,
 * or a scatter chart. The returned `onBeforeRender` marks every point outside the selection as
 * `selected` (which the widget renders dimmed) and clears the selection on a click on the chart
 * background.
 *
 * @param params - The chart type and data options, and whether highlighting is enabled.
 * @returns The `onBeforeRender`, `onDataPointsSelected` and `onDataPointClick` handlers to pass to
 *   the chart.
 */
export function useHighlightSelection(params: UseHighlightSelectionParams) {
  const { chartType, dataOptions, enabled } = params;
  const [selectedDataPoints, setSelectedDataPoints] = useState<ChartDataPoints>([]);
  // Use a ref to avoid handlers updating (chart re-rendering) when the enabled flag changes
  const isSelectionAllowedRef = useRef<boolean>(
    enabled && isSelectionAllowedForChart(chartType, dataOptions),
  );

  useEffect(() => {
    isSelectionAllowedRef.current = enabled && isSelectionAllowedForChart(chartType, dataOptions);
  }, [chartType, dataOptions, enabled]);

  const applyPointSelections = useMemo(() => {
    if (selectedDataPoints.length === 0) {
      return (options: HighchartsOptionsInternal) => ({
        ...options,
        series: options.series.map((s) => ({
          ...s,
          data: s.data.map((d) => ({ ...d, selected: false })),
        })),
      });
    }
    if (isScatter(chartType)) {
      return (options: HighchartsOptionsInternal) => ({
        ...options,
        series: options.series.map((s) => ({
          ...s,
          data: s.data.map((d) => {
            return {
              ...d,
              selected: !(selectedDataPoints as ScatterDataPoint[]).some(
                (point) =>
                  point.x === d.x &&
                  point.y === d.y &&
                  point.size === d.z &&
                  point.breakByPoint === d.custom?.maskedBreakByPoint &&
                  point.breakByColor === d.custom?.maskedBreakByColor,
              ),
            };
          }),
        })),
      });
    } else {
      const categoryValueMap = (selectedDataPoints as DataPoint[]).reduce<Record<string, boolean>>(
        (accu, { categoryValue }) => {
          if (categoryValue) {
            accu[`${categoryValue}`] = true;
          }
          return accu;
        },
        {},
      );

      return (options: HighchartsOptionsInternal) => ({
        ...options,
        series: options.series.map((s) => ({
          ...s,
          data: s.data.map((d) =>
            categoryValueMap[(d.custom?.xValue as unknown[] | undefined)?.[0] as string]
              ? d
              : { ...d, selected: true },
          ),
        })),
      });
    }
  }, [selectedDataPoints, chartType]);

  const setOnClickOutside = useMemo(
    () => (options: HighchartsOptions) => ({
      ...options,
      chart: {
        ...options.chart,
        events: {
          ...options.chart?.events,
          click: () => {
            setSelectedDataPoints([]);
          },
        },
      },
    }),
    [],
  );

  const onBeforeRender = useCallback(
    (options: HighchartsOptions) => {
      if (isSelectionAllowedRef.current) {
        options = applyPointSelections(options as HighchartsOptionsInternal) as HighchartsOptions;
        options = setOnClickOutside(options);
      }
      return options;
    },
    [applyPointSelections, setOnClickOutside],
  );

  const onDataPointsSelected = useCallback((dataPoints: ChartDataPoints): void => {
    if (isSelectionAllowedRef.current) {
      setSelectedDataPoints(dataPoints);
    }
  }, []);

  const onDataPointClick = useCallback((dataPoint: ChartDataPoint) => {
    if (isSelectionAllowedRef.current) {
      setSelectedDataPoints([dataPoint] as ChartDataPoints);
    }
  }, []);

  return {
    onBeforeRender,
    onDataPointsSelected,
    onDataPointClick,
  };
}
