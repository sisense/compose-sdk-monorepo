import { useMemo } from 'react';

import type { Data, DataSource } from '@sisense/sdk-data';
import { isDataSource } from '@sisense/sdk-data';

import type { ChartDataOptionsInternal } from '@/domains/visualizations/core/chart-data-options/types.js';
import type { ChartData } from '@/domains/visualizations/core/chart-data/types.js';
import type { DesignOptions } from '@/domains/visualizations/core/chart-options-processor/translations/types.js';
import type { ChartProps } from '@/props';
import type { ChartType } from '@/types';

import type { ChartRendererProps } from '../types.js';

type UnpreparedInternalChartProps = {
  dataSet?: DataSource | Data;
  chartType: ChartType;
  chartData: ChartData | null;
  internalDataOptions: ChartDataOptionsInternal;
  designOptions: DesignOptions | null;
  onDataPointClick?: ChartProps['onDataPointClick'];
  onDataPointContextMenu?: ChartProps['onDataPointContextMenu'];
  onDataPointsSelected?: ChartProps['onDataPointsSelected'];
  onBeforeRender?: ChartProps['onBeforeRender'];
  onReady?: ChartProps['onReady'];
  // separate filters may be needed for scattermap renederer
  filters?: ChartProps['filters'];
};

/**
 * Prepares the props for the chart renderer.
 *
 * @param internalProps - Unprepared internal chart props.
 * @returns Chart renderer props or null if the chart props is not ready yet.
 */
export function useChartRendererProps(
  internalProps: UnpreparedInternalChartProps,
): ChartRendererProps | null {
  const {
    dataSet,
    chartType,
    chartData,
    internalDataOptions,
    designOptions,
    onBeforeRender,
    onDataPointClick,
    onDataPointContextMenu,
    onDataPointsSelected,
    onReady,
  } = internalProps;
  return useMemo(() => {
    if (!internalDataOptions || !designOptions) {
      return null;
    }
    return {
      dataSource: isDataSource(dataSet) ? dataSet : null,
      chartType,
      chartData,
      dataOptions: internalDataOptions,
      designOptions,
      onBeforeRender,
      onDataPointClick,
      onDataPointContextMenu,
      onDataPointsSelected,
      onReady,
    };
  }, [
    dataSet,
    chartType,
    chartData,
    internalDataOptions,
    designOptions,
    onBeforeRender,
    onDataPointClick,
    onDataPointContextMenu,
    onDataPointsSelected,
    onReady,
  ]);
}
