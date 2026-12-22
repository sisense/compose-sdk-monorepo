import { useCallback, useEffect, useReducer, useRef, useState } from 'react';

import { getFilterListAndRelationsJaql } from '@sisense/sdk-data';

import {
  areQueryParamsDifferent,
  useQueryParamsChanged,
} from '@/domains/query-execution/hooks/shared/query-params-comparator';
import { type ClientApplication } from '@/infra/app/types';
import type { CacheKey } from '@/shared/utils/create-cache';

import { useSisenseContext } from '../../../../infra/contexts/sisense-context/sisense-context';
import { withTracking } from '../../../../infra/decorators/hook-decorators';
import { TranslatableError } from '../../../../infra/translation/translatable-error';
import { useShouldLoad } from '../../../../shared/hooks/use-should-load';
import type { ExecuteQuery } from '../../components/execute-query';
import {
  clearExecuteQueryCache,
  clearRowCountQueryCache,
  createExecuteQueryCacheKey,
  createRowCountQueryCacheKey,
  executeQueryWithCache,
  executeQuery as executeQueryWithoutCache,
  executeQueryWithRowCount,
} from '../../core/execute-query';
import type { ExecuteQueryParams, ExecuteQueryResult } from '../../types';
import { queryStateReducer } from '../shared/query-state-reducer';

/**
 * React hook that executes a data query.
 *
 * This approach, which offers an alternative to the {@link ExecuteQuery} component, is similar to React Query's `useQuery` hook.
 *
 * @example
 * Execute a query to retrieve revenue per country per year from the Sample ECommerce data model, sorted by revenue and year, and display the data in a table.
 *
 * ```tsx
 * import { Table, useExecuteQuery } from '@sisense/sdk-ui';
 * import { measureFactory, Sort } from '@sisense/sdk-data';
 * import * as DM from './sample-ecommerce';
 *
 * const CodeExample = () => {
 *   const { data } = useExecuteQuery({
 *     dataSource: DM.DataSource,
 *     dimensions: [DM.Commerce.Date.Years.sort(Sort.Descending), DM.Country.Country],
 *     measures: [measureFactory.count(DM.Commerce.Revenue, 'Revenue').sort(Sort.Descending)],
 *   });
 *
 *   return (
 *     <>
 *       {data && (
 *         <Table
 *           dataSet={data}
 *           dataOptions={{ columns: data.columns }}
 *           styleOptions={{ rowsPerPage: 20, height: 650 }}
 *         />
 *       )}
 *     </>
 *   );
 * };
 *
 * export default CodeExample;
 * ```
 *
 * <img src="media://use-execute-query-example-1.png" width="700px" />
 *
 * See also: [Take Control of Your Data Visualizations](https://www.sisense.com/blog/take-control-of-your-data-visualizations/),
 * a blog post with examples of using the hook to fetch data to display in third-party charts.
 *
 * @returns Query state that contains the status of the query execution, the result data, or the error if any occurred.
 * @group Queries
 * @public
 */
export const useExecuteQuery = withTracking('useExecuteQuery')(useExecuteQueryInternal);

/** A `loadMore` request: how many rows to load. Each call makes a new request object. */
type LoadMoreRequest = { count: number };

/** Where `loadMore` starts once paging (re)starts. Each restart makes a new object. */
type PagingStart = { offset: number };

/**
 * Computes where the first `loadMore` starts: right after the rows of the initial query.
 *
 * @param params - Parameters of the query.
 * @param app - The client application, whose query limit applies when `count` is not set.
 * @returns The offset of the first row after the initial query's rows.
 */
const getInitialLoadMoreOffset = (params: ExecuteQueryParams, app: ClientApplication | undefined) =>
  (params.offset ?? 0) + (params.count ?? app?.settings.queryLimit ?? 0);

/**
 * {@link useExecuteQuery} without tracking to be used inside other hooks or components in Compose SDK.
 *
 * @param params - Parameters of the query.
 * @returns Query state that contains the status of the query execution, the result data, or the
 *   error if any occurred, plus functions to refetch the query and to load more rows.
 */
export function useExecuteQueryInternal(params: ExecuteQueryParams): ExecuteQueryResult {
  const isParamsChanged = useQueryParamsChanged(params);
  const shouldLoad = useShouldLoad(params, isParamsChanged);
  // Bumped by `refetch`; the query effect forces an execution when it differs from the last one
  // it handled.
  const [refetchRequest, setRefetchRequest] = useState(0);
  const handledRefetchRequest = useRef(0);
  // Read only by `refetch`, to clear the cache entries of the last execution.
  const lastQueryCacheKey = useRef<CacheKey | undefined>(undefined);
  const lastRowCountCacheKey = useRef<CacheKey | undefined>(undefined);
  const { isInitialized, app } = useSisenseContext();
  const isCacheEnabled = app?.settings.queryCacheConfig?.enabled;
  const executeQuery = isCacheEnabled ? executeQueryWithCache : executeQueryWithoutCache;

  const [pagingStart, setPagingStart] = useState<PagingStart>(() => ({
    offset: getInitialLoadMoreOffset(params, app),
  }));
  // Set by `loadMore`; the load-more effect runs each request once.
  const [loadMoreRequest, setLoadMoreRequest] = useState<LoadMoreRequest | undefined>(undefined);
  const handledLoadMoreRequest = useRef<LoadMoreRequest | undefined>(undefined);
  // Where the rows the last load-more requested end, for the paging that started at `start`.
  // The offset is read when a request runs, not when `loadMore` is called, so a `loadMore` kept
  // from an earlier render still continues from the latest rows.
  const loadMoreEnd = useRef<{ start: PagingStart; offset: number } | undefined>(undefined);
  const [isAllItemsLoaded, setIsAllItemsLoaded] = useState(false);
  const [rowCount, setRowCount] = useState<number | undefined>(undefined);

  const resetLoadMore = useCallback(() => {
    setPagingStart({ offset: getInitialLoadMoreOffset(params, app) });
    setIsAllItemsLoaded(false);
    setLoadMoreRequest(undefined);
  }, [params, app]);

  // New params start paging over, during render so this render already reports it. Without a
  // row count requested, the total of a previous query no longer applies. Compared by value: a
  // caller that builds `params` in its render passes a new object on every render retry, which
  // must not reset again.
  const [pagedParams, setPagedParams] = useState(params);
  if (isParamsChanged && areQueryParamsDifferent(pagedParams, params)) {
    setPagedParams(params);
    setPagingStart({ offset: getInitialLoadMoreOffset(params, app) });
    setIsAllItemsLoaded(false);
    setLoadMoreRequest(undefined);
    if (!params.includeRowCount) {
      setRowCount(undefined);
    }
  }

  const [queryState, dispatch] = useReducer(queryStateReducer, {
    isLoading: true,
    isError: false,
    isSuccess: false,
    status: 'loading',
    error: undefined,
    data: undefined,
  });

  const refetch = useCallback(() => {
    if (isCacheEnabled && lastQueryCacheKey.current) {
      clearExecuteQueryCache(lastQueryCacheKey.current);
      lastQueryCacheKey.current = undefined;
    }
    if (lastRowCountCacheKey.current) {
      clearRowCountQueryCache(lastRowCountCacheKey.current);
      lastRowCountCacheKey.current = undefined;
    }
    if (!queryState.isLoading) {
      resetLoadMore();
      setRefetchRequest((request) => request + 1);
    }
  }, [isCacheEnabled, queryState.isLoading, resetLoadMore]);

  const runQuery = useCallback(
    (app: ClientApplication, params: ExecuteQueryParams, extendData = false) => {
      const {
        dataSource,
        dimensions,
        measures,
        filters,
        highlights,
        count = app.settings.queryLimit,
        offset,
        ungroup,
        includeRowCount,
        onBeforeQuery,
      } = params;

      dispatch({ type: 'loading' });

      const { filters: filterList, relations: filterRelations } =
        getFilterListAndRelationsJaql(filters);
      const queryDescription = {
        dataSource,
        dimensions,
        measures,
        filters: filterList,
        filterRelations,
        highlights,
        count,
        offset,
        ungroup,
      };
      const executionConfig = { onBeforeQuery };
      const executeQueryParams: Parameters<typeof executeQuery> = [
        queryDescription,
        app,
        executionConfig,
      ];
      if (isCacheEnabled) {
        lastQueryCacheKey.current = createExecuteQueryCacheKey(...executeQueryParams);
      }
      if (includeRowCount) {
        lastRowCountCacheKey.current = createRowCountQueryCacheKey(...executeQueryParams);
      }
      let dataPromise: ReturnType<typeof executeQuery>;
      if (includeRowCount) {
        // Keep the previously resolved total visible while the next page loads
        // (it is page-independent and cached); it is updated once the result resolves.
        dataPromise = executeQueryWithRowCount(
          queryDescription,
          app,
          executionConfig,
          executeQuery,
        ).then((result) => {
          setRowCount(result.rowCount);
          return result.data;
        });
      } else {
        // The row count was reset when the params stopped requesting it.
        dataPromise = executeQuery(...executeQueryParams);
      }

      void dataPromise
        .then((data) => {
          if (count > data.rows.length) {
            setIsAllItemsLoaded(true);
          }
          dispatch({ type: extendData ? 'success-load-more' : 'success', data });
        })
        .catch((error: Error) => {
          dispatch({ type: 'error', error });
        });
    },
    [executeQuery, isCacheEnabled],
  );

  const loadMore = useCallback(
    (count: number) => {
      if (
        params.enabled !== false &&
        app &&
        count > 0 &&
        !isAllItemsLoaded &&
        !queryState.isError &&
        !queryState.isLoading
      ) {
        // Requests made together collapse into the last one.
        setLoadMoreRequest({ count });
      }
    },
    [params.enabled, app, isAllItemsLoaded, queryState.isLoading, queryState.isError],
  );

  useEffect(() => {
    if (
      isInitialized &&
      app &&
      loadMoreRequest &&
      loadMoreRequest !== handledLoadMoreRequest.current
    ) {
      handledLoadMoreRequest.current = loadMoreRequest;
      const { count } = loadMoreRequest;
      const offset =
        loadMoreEnd.current?.start === pagingStart
          ? loadMoreEnd.current.offset
          : pagingStart.offset;
      loadMoreEnd.current = { start: pagingStart, offset: offset + count };
      runQuery(app, { ...params, count, offset }, true);
    }
  }, [isInitialized, params, loadMoreRequest, pagingStart, app, runQuery]);

  useEffect(() => {
    if (!isInitialized) {
      dispatch({
        type: 'error',
        error: new TranslatableError('errors.executeQueryNoSisenseContext'),
      });
    }
    const shouldForceRefetch = refetchRequest !== handledRefetchRequest.current;
    handledRefetchRequest.current = refetchRequest;
    if (shouldLoad(app, shouldForceRefetch)) {
      runQuery(app, params);
    }
  }, [app, executeQuery, isInitialized, params, runQuery, shouldLoad, refetchRequest]);

  // Return the loading state on the first render, before the loading action is
  // dispatched in useEffect().
  if (queryState.data && isParamsChanged) {
    return {
      ...queryStateReducer(queryState, { type: 'loading' }),
      refetch,
      loadMore,
      isAllItemsLoaded,
      rowCount,
    };
  }

  return {
    ...queryState,
    refetch,
    loadMore,
    isAllItemsLoaded,
    rowCount,
  };
}
