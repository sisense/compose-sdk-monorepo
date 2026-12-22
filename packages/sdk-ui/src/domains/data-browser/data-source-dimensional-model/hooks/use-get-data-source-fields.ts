import type { DataSource, DataSourceField } from '@sisense/sdk-data';
import { isDataSourceInfo } from '@sisense/sdk-data';
import { useQuery } from '@tanstack/react-query';
import isNumber from 'lodash-es/isNumber';

import { RestApi } from '@/infra/api/rest-api.js';
import { useSisenseContext } from '@/infra/contexts/sisense-context/sisense-context.js';
import type { RestApiHookState } from '@/shared/utils/utility-types';

import type { useGetDataSourceDimensions } from './use-get-data-source-dimensions.js';

/** Parameters of {@link useGetDataSourceFields}. */
type GetDataSourceFieldsParams = {
  /** The data source to get the fields for; the app's default data source when `undefined`. */
  dataSource: DataSource | undefined;
  /** Whether the query should be enabled. Defaults to `true`. */
  enabled?: boolean;
  /** The number of items to return. */
  count?: number;
  /** The offset for pagination. */
  offset?: number;
  /** The search value to filter by. */
  searchValue?: string;
  /** The cache time in milliseconds. */
  cacheTime?: number;
};

/**
 * Gets the legacy Fusion data structure to describe a column (attribute) in a data source.
 * Prefer using {@link useGetDataSourceDimensions} instead if possible.
 *
 * @param params - The data source to get the fields for, whether the query is enabled, the
 *   pagination (`count` and `offset`), the search value to filter by, and the cache time in
 *   milliseconds.
 * @returns The data source fields state.
 * @internal
 * @sisenseInternal
 */
export const useGetDataSourceFields = (
  params: GetDataSourceFieldsParams,
): DataSourceFieldsState => {
  const { dataSource, enabled = true, count, offset, searchValue, cacheTime } = params;
  const { app, isInitialized } = useSisenseContext();
  const canLoad = isInitialized && !!app;
  const api = canLoad ? new RestApi(app?.httpClient, app?.defaultDataSource) : undefined;

  const dataSourceToQuery = dataSource || app?.defaultDataSource;
  const shouldBeQueried = !!(enabled && dataSourceToQuery && api);

  const dataSourceString = dataSourceToQuery
    ? isDataSourceInfo(dataSourceToQuery)
      ? dataSourceToQuery.title
      : dataSourceToQuery
    : undefined;

  const displayNameConfig = app?.settings?.displayNameConfig;
  const live =
    dataSourceToQuery && isDataSourceInfo(dataSourceToQuery)
      ? dataSourceToQuery.type === 'live'
      : undefined;

  const {
    data,
    status,
    error: unknownError,
  } = useQuery({
    queryKey: [
      'getDataSourceFields',
      dataSource,
      count,
      offset,
      searchValue,
      displayNameConfig,
      live,
    ],
    queryFn: () =>
      dataSourceString && api
        ? api.getDataSourceFields(dataSourceString, {
            count,
            offset,
            searchValue,
            displayNameConfig,
            live,
          })
        : undefined,
    enabled: shouldBeQueried,
    ...(isNumber(cacheTime) && { cacheTime }),
  });

  switch (status) {
    case 'success':
      // react-query fails a query whose function resolves to `undefined`, so success has data
      if (data === undefined) {
        throw new Error('Data source fields query succeeded without data');
      }
      return {
        dataSourceFields: data,
        isLoading: false,
        isError: false,
        isSuccess: true,
        error: undefined,
        status,
      };
    case 'loading':
      return {
        dataSourceFields: undefined,
        isLoading: true,
        isError: false,
        isSuccess: false,
        error: undefined,
        status: 'loading',
      };
    case 'error':
      return {
        dataSourceFields: undefined,
        isLoading: false,
        isError: true,
        isSuccess: false,
        error: unknownError as Error,
        status,
      };
    default:
      throw new Error(`Unknown status: ${status}`);
  }
};

type DataSourceFieldsState = RestApiHookState<'dataSourceFields', DataSourceField[]>;
