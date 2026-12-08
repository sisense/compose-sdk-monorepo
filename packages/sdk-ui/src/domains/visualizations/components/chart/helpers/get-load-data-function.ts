import type { QueryResultData } from '@sisense/sdk-data';
import type { QueryExecutionConfig } from '@sisense/sdk-query-client';

import type { QueryDescription } from '@/domains/query-execution/core/execute-query';
import {
  executeQueryWithCache,
  executeQuery as executeQueryWithoutCache,
} from '@/domains/query-execution/core/execute-query';
import { executeBoxplotQuery } from '@/domains/visualizations/components/boxplot-chart/boxplot-utils';
import { type ClientApplication } from '@/infra/app/types';
import type { ChartType } from '@/types';

import type {
  BoxplotChartDataOptionsInternal,
  ChartDataOptionsInternal,
} from '../../../core/chart-data-options/types';
import { getChartBuilder } from '../restructured-charts/chart-builder-factory';
import { isRestructuredChartType } from '../restructured-charts/utils';

/**
 * Loads a chart's data from a data source.
 *
 * @param options - The app, the query to run, its execution config and the chart's internal data
 *   options.
 * @returns The query result.
 */
export type LoadDataFunction = (options: {
  app: ClientApplication;
  chartDataOptionsInternal?: ChartDataOptionsInternal;
  queryDescription: QueryDescription;
  executionConfig?: QueryExecutionConfig;
}) => Promise<QueryResultData>;

/**
 * Get the load data function based on the chart type.
 *
 * @param chartType - The chart type.
 * @param isForecastOrTrendChart - Whether the chart has trend or forecast measures; those charts
 *   always take the legacy path, even when their type has a chart builder.
 * @returns The chart builder's own loader for a restructured chart type, the boxplot query for a
 *   boxplot, else a plain query (cached when the app's query cache is on).
 */
export function getLoadDataFunction(
  chartType: ChartType,
  isForecastOrTrendChart: boolean,
): LoadDataFunction {
  if (isRestructuredChartType(chartType) && !isForecastOrTrendChart) {
    const chartBuilder = getChartBuilder(chartType);
    return chartBuilder.data.loadData as LoadDataFunction;
  }
  if (chartType === 'boxplot') {
    return loadDataForBoxplotChart;
  }
  return loadDataForRegularChart;
}

const loadDataForRegularChart: LoadDataFunction = async ({
  app,
  queryDescription,
  executionConfig,
}) => {
  // TODO: move selection of cache vs no-cache to a common place
  const isCacheEnabled = app?.settings.queryCacheConfig?.enabled ?? false;
  const executeQuery = isCacheEnabled ? executeQueryWithCache : executeQueryWithoutCache;
  return executeQuery(queryDescription, app, executionConfig);
};

const loadDataForBoxplotChart: LoadDataFunction = async ({
  app,
  chartDataOptionsInternal,
  queryDescription,
}) => {
  // TODO: move selection of cache vs no-cache to a common place
  const isCacheEnabled = app?.settings.queryCacheConfig?.enabled ?? false;
  const executeQuery = isCacheEnabled ? executeQueryWithCache : executeQueryWithoutCache;
  return executeBoxplotQuery(
    {
      app,
      chartDataOptions: chartDataOptionsInternal as BoxplotChartDataOptionsInternal,
      dataSource: queryDescription.dataSource,
      attributes: queryDescription.dimensions ?? [],
      measures: queryDescription.measures ?? [],
      filters: queryDescription.filters,
      highlights: queryDescription.highlights,
      filterRelations: queryDescription.filterRelations,
    },
    executeQuery,
  );
};
