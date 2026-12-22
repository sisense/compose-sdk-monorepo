import type { Attribute, DataSource, Filter, QueryResultData } from '@sisense/sdk-data';
import { convertDataSource, isText, measureFactory } from '@sisense/sdk-data';

import { useExecuteQueryInternal } from '@/domains/query-execution/hooks/use-execute-query';
import type { HookEnableParam } from '@/shared/hooks/types';

const extractAttributeStats = (queryResult: QueryResultData) => {
  const [countCell, minCell, maxCell] = queryResult?.rows[0] || [];
  return {
    count: countCell?.data,
    ...(minCell && { min: minCell.data }),
    ...(maxCell && { max: maxCell.data }),
  };
};

interface UseGetAttributeStatsParams extends HookEnableParam {
  attribute: Attribute;
  filters?: Filter[];
  /** Default data source to use if attribute does not have one. */
  defaultDataSource?: DataSource;
}

/** Count of distinct values of a numeric attribute, and its minimum and maximum. */
export type NumericAttributeStats = {
  count: number;
  min: number;
  max: number;
};

type TextAttributeStats = {
  count: number;
};

/** Count of distinct values of a datetime attribute, and its earliest and latest dates. */
export type DatetimeAttributeStats = {
  count: number;
  min: string;
  max: string;
};

type AttributeStats = NumericAttributeStats | TextAttributeStats | DatetimeAttributeStats;

type AttributeStatsState<T = AttributeStats> = {
  isLoading: boolean;
  isError: boolean;
  isSuccess: boolean;
  error: Error | undefined;
  data: T | undefined;
};

/**
 * Queries the count of distinct values of an attribute and, unless it is a text attribute, its
 * minimum and maximum.
 *
 * @param params - The attribute, the filters to apply, the data source to use when the attribute
 *   has none, and `enabled`.
 * @returns The query state, with the stats as `data` once loaded.
 */
export const useGetAttributeStats = <T = AttributeStats>(
  params: UseGetAttributeStatsParams,
): AttributeStatsState<T> => {
  const { attribute, enabled, defaultDataSource, filters } = params;
  const {
    data: queryResult,
    isLoading,
    isError,
    isSuccess,
    error,
  } = useExecuteQueryInternal({
    dataSource:
      (attribute.dataSource && convertDataSource(attribute.dataSource)) || defaultDataSource,
    measures: isText(attribute.type)
      ? [measureFactory.countDistinct(attribute)]
      : [
          measureFactory.countDistinct(attribute),
          measureFactory.min(attribute),
          measureFactory.max(attribute),
        ],
    enabled,
    filters,
  });

  return {
    isLoading,
    isError,
    isSuccess,
    error,
    data: queryResult ? (extractAttributeStats(queryResult) as T) : undefined,
  };
};
