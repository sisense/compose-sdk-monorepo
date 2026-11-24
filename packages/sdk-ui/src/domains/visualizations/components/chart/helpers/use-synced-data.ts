import { useEffect, useMemo, useState } from 'react';

import type {
  Attribute,
  Data,
  DataSource,
  Filter,
  FilterRelations,
  Measure,
} from '@sisense/sdk-data';
import { isDataSource } from '@sisense/sdk-data';
import { getFilterListAndRelationsJaql } from '@sisense/sdk-data';
import isEqual from 'lodash-es/isEqual';

import { useSisenseContext } from '../../../../../infra/contexts/sisense-context/sisense-context';
import { useSetError } from '../../../../../infra/error-boundary/use-set-error';
import {
  isFiltersChanged,
  isRelationsChanged,
} from '../../../../../shared/utils/filters-comparator';
import type { ChartType } from '../../../../../types';
import { applyDateFormats } from '../../../../query-execution/core/query-result-date-formatting';
import type { ChartDataOptionsInternal } from '../../../core/chart-data-options/types';
import type { DataColumnNamesMapping } from '../../../core/chart-data-options/validate-data-options';
import { validateDataOptionsAgainstData } from '../../../core/chart-data-options/validate-data-options';
import '../chart.css';
import { deriveChartFamily } from './derive-chart-family';
import type { LoadDataFunction } from './get-load-data-function';

type DataSet = DataSource | Data | undefined;

const isFilterQueryChanged = (
  previous: Filter[] | FilterRelations | undefined,
  next: Filter[] | FilterRelations | undefined,
): boolean => {
  const prev = getFilterListAndRelationsJaql(previous);
  const curr = getFilterListAndRelationsJaql(next);
  return (
    isFiltersChanged(prev.filters, curr.filters) ||
    isRelationsChanged(prev.filters, curr.filters, prev.relations, curr.relations)
  );
};

// Raw data is compared by reference only, so its rows are never compared deeply on each render
const isDataSetChanged = (previous: DataSet, next: DataSet): boolean =>
  !(isDataSource(previous) && isDataSource(next) && isEqual(previous, next));

const isDeepChanged = <T>(previous: T, next: T): boolean => !isEqual(previous, next);

/**
 * Keeps the previous value until the next one makes a different query. A host that rebuilds its
 * props on every dashboard change, for example when a filter tile is expanded, then doesn't reload
 * the chart data.
 *
 * @param value - Value of the current render.
 * @param isChanged - Whether two values make different queries.
 * @returns The value to query with.
 */
function useQueryStable<T>(value: T, isChanged: (previous: T, next: T) => boolean): T {
  const [stableValue, setStableValue] = useState(value);
  if (stableValue !== value && isChanged(stableValue, value)) {
    // adjusting state while rendering, as React suggests: it re-renders before committing
    setStableValue(value);
  }
  return stableValue;
}

const chartDataOptionsFamily = (chartType: ChartType): string => {
  // funnel sorting makes it a special case of categorical
  if (chartType === 'funnel') return chartType;
  return deriveChartFamily(chartType);
};

type UseSyncedDataProps = {
  dataSet: DataSet;
  chartDataOptions: ChartDataOptionsInternal;
  chartType: ChartType;
  attributes: Attribute[];
  measures: Measure[];
  dataColumnNamesMapping: DataColumnNamesMapping;
  filters?: Filter[] | FilterRelations;
  highlights?: Filter[];
  refreshCounter?: number;
  enabled?: boolean;
  loadData: LoadDataFunction;
};
export const useSyncedData = ({
  dataSet,
  chartDataOptions,
  chartType,
  attributes,
  measures,
  dataColumnNamesMapping,
  filters,
  highlights,
  refreshCounter,
  enabled = true,
  loadData,
}: UseSyncedDataProps) => {
  const setError = useSetError();
  const [isLoading, setIsLoading] = useState(false);

  const chartFamily = useMemo(() => chartDataOptionsFamily(chartType), [chartType]);
  const undefinedSynchedData = useMemo(() => [undefined, chartDataOptions], [chartDataOptions]);
  const [synchedData, setSynchedData] = useState<{
    [key: string]: [Data, ChartDataOptionsInternal];
  }>({});
  const { app } = useSisenseContext();
  const queryDataSet = useQueryStable(dataSet, isDataSetChanged);
  const queryDataOptions = useQueryStable(chartDataOptions, isDeepChanged);
  const queryFilters = useQueryStable(filters, isFilterQueryChanged);
  const queryHighlights = useQueryStable(highlights, isFiltersChanged);

  useEffect(() => {
    if (!enabled) {
      return;
    }
    let ignore = false;

    const { filters: filterList, relations: filterRelations } =
      getFilterListAndRelationsJaql(queryFilters);
    if (isDataSource(queryDataSet)) {
      if (!app) {
        return;
      }
      setIsLoading(true);

      const executeQueryPromise = loadData({
        app,
        chartDataOptionsInternal: queryDataOptions,
        queryDescription: {
          dataSource: queryDataSet,
          dimensions: attributes,
          measures,
          filters: filterList,
          filterRelations,
          highlights: queryHighlights,
          count: app.settings.queryLimit,
        },
      });

      executeQueryPromise
        .then((queryResultData) => {
          const dataWithDateFormatting = applyDateFormats(
            queryResultData,
            queryDataOptions,
            app?.settings.locale,
            app?.settings.dateConfig,
          );

          if (!ignore) {
            setSynchedData({ [chartFamily]: [dataWithDateFormatting, queryDataOptions] });
          }
        })
        .catch((asyncError: Error) => {
          // set error state to trigger rerender and throw synchronous error
          setError(asyncError);
        })
        .finally(() => {
          setIsLoading(false);
        });
    } else {
      // Issues related to queried data such as data access permission, non-existent data source,
      // mismatched or ill-formed attributes/measures should already be caught by JAQL API.
      // The following validates data options against user-provided data.
      validateDataOptionsAgainstData(
        queryDataSet,
        attributes,
        measures,
        dataColumnNamesMapping,
        filterList,
        queryHighlights,
      );

      const dataWithDateFormatting = applyDateFormats(
        queryDataSet,
        queryDataOptions,
        app?.settings.locale,
        app?.settings.dateConfig,
      );

      setSynchedData({ [chartFamily]: [dataWithDateFormatting, queryDataOptions] });
    }

    // Set up cleanup function to ignore async fetch results of previous render
    // when the Effect is firing twice in Strict Mode
    // Reference: https://react.dev/learn/synchronizing-with-effects#fetching-data
    return () => {
      ignore = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    chartType,
    queryDataOptions,
    queryDataSet,
    queryFilters,
    queryHighlights,
    app,
    refreshCounter,
    enabled,
  ]);

  const [data, dataOptions] = synchedData[chartFamily] || undefinedSynchedData;

  return {
    isLoading,
    data: data,
    dataOptions: dataOptions,
  };
};
