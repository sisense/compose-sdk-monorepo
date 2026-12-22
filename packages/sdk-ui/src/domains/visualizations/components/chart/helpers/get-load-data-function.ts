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
import type { ChartBuilder } from '../restructured-charts/types';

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

/**
 * Gets the function that loads a chart's data: its builder's, when the chart type has one and the
 * data options ask for no trend or forecast, and the legacy one otherwise.
 *
 * The builder is handed in by the caller, which got it from the shared chart body that closes over
 * it; this helper resolves no builder of its own.
 *
 * @param chartBuilder - The builder of the chart type, absent for a chart type that has none.
 * @param chartType - The chart type, which still picks the legacy loader.
 * @param isForecastOrTrendChart - Whether the data options carry trend or forecast measures, which
 * only the legacy path serves.
 * @returns The function that loads the chart's data.
 */
export function getLoadDataFunction(
  chartBuilder: ChartBuilder | undefined,
  chartType: ChartType,
  isForecastOrTrendChart: boolean,
): LoadDataFunction {
  if (chartBuilder && !isForecastOrTrendChart) {
    return chartBuilder.data.loadData as LoadDataFunction;
  }
  if (chartType === 'boxplot') {
    return loadDataForBoxplotChart;
  }
  return loadDataForRegularChart;
}
