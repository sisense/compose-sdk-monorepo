import { useEffect, useReducer, useRef } from 'react';

import { getFilterListAndRelationsJaql, type PivotQueryResultData } from '@sisense/sdk-data';

import { isFiltersChanged } from '@/shared/utils/filters-comparator';

import { useSisenseContext } from '../../../../infra/contexts/sisense-context/sisense-context';
import { withTracking } from '../../../../infra/decorators/hook-decorators';
import { TranslatableError } from '../../../../infra/translation/translatable-error';
import { dataLoadStateReducer } from '../../../../shared/hooks/data-load-state-reducer';
import { useHasChanged } from '../../../../shared/hooks/use-has-changed';
import { useShouldLoad } from '../../../../shared/hooks/use-should-load';
import { startPivotQuery } from '../../core/execute-query';
import type { ExecutePivotQueryParams, PivotQueryState } from '../../types';

type RunningPivotQuery = { cancel: () => void };

/**
 * React hook that executes a data query for a pivot table.
 * This approach is similar to React Query's `useQuery` hook.
 *
 * @example
 * Execute a pivot query on the Sample ECommerce data model and display the results in a table.
 *
 * ```tsx
 * import { Table, useExecutePivotQuery, ExecutePivotQueryParams } from '@sisense/sdk-ui';
 * import { measureFactory, Sort } from '@sisense/sdk-data';
 * import * as DM from './sample-ecommerce';
 *
 * const CodeExample = () => {
 *   const pivotQueryProps: ExecutePivotQueryParams = {
 *     dataSource: DM.DataSource,
 *     rows: [
 *       { attribute: DM.Commerce.Date.Years.sort(Sort.None), includeSubTotals: true },
 *       { attribute: DM.Commerce.Condition, includeSubTotals: false },
 *     ],
 *     values: [measureFactory.count(DM.Commerce.Revenue, 'Revenue').sort(Sort.Descending)],
 *     grandTotals: { rows: true },
 *   };
 *
 *   const { data: pivotData, isLoading } = useExecutePivotQuery(pivotQueryProps);
 *
 *   return (
 *     <>
 *       {isLoading && <div>Loading...</div>}
 *       {pivotData && (
 *         <Table
 *           dataSet={pivotData.table}
 *           dataOptions={{ columns: pivotData.table.columns }}
 *           styleOptions={{ rowsPerPage: 21, height: 650 }}
 *         />
 *       )}
 *     </>
 *   );
 * };
 *
 * export default CodeExample;
 * ```
 *
 * <img src="media://use-execute-pivot-query-example-1.png" width="700px" />
 *
 * @returns Query state that contains the status of the query execution, the result data, or the error if any occurred.
 * @group Queries
 * @public
 */
export const useExecutePivotQuery = withTracking('useExecutePivotQuery')(
  useExecutePivotQueryInternal,
);

/**
 * {@link useExecutePivotQuery} without tracking to be used inside other hooks or components in Compose SDK.
 *
 * @param params - Parameters of the query.
 * @returns Query state that contains the status of the query execution, the result data, or the
 *   error if any occurred.
 * @internal
 */
export function useExecutePivotQueryInternal(params: ExecutePivotQueryParams): PivotQueryState {
  const isPivotQueryParamsChanged = usePivotQueryParamsChanged(params);
  const shouldLoad = useShouldLoad(params, isPivotQueryParamsChanged);
  const [queryState, dispatch] = useReducer(dataLoadStateReducer<PivotQueryResultData>, {
    isLoading: true,
    isError: false,
    isSuccess: false,
    status: 'loading',
    error: undefined,
    data: undefined,
  });
  const { isInitialized, app } = useSisenseContext();
  // The query in flight. Tracked in a ref rather than cancelled in the loading effect's cleanup,
  // because that effect also re-runs when `shouldLoad` changes without starting a new query.
  const runningQueryRef = useRef<RunningPivotQuery | undefined>(undefined);

  useEffect(() => () => runningQueryRef.current?.cancel(), []);

  useEffect(() => {
    if (!isInitialized) {
      dispatch({
        type: 'error',
        error: new TranslatableError('errors.executeQueryNoSisenseContext'),
      });
    }
    if (shouldLoad(app)) {
      dispatch({ type: 'loading' });
      const {
        dataSource,
        rows,
        columns,
        values,
        grandTotals,
        filters,
        highlights,
        count,
        offset,
        onBeforeQuery,
      } = params;

      const { filters: filterList, relations: filterRelations } =
        getFilterListAndRelationsJaql(filters);

      // A new query supersedes the one still running: cancel it on the server, and ignore its
      // result so that a slower, older response can't overwrite this one.
      runningQueryRef.current?.cancel();
      const { resultPromise, cancel } = startPivotQuery(
        {
          dataSource,
          rows,
          columns,
          values,
          grandTotals,
          filters: filterList,
          filterRelations,
          highlights,
          count,
          offset,
        },
        app,
        { onBeforeQuery },
      );
      const runningQuery: RunningPivotQuery = {
        cancel: () => {
          cancel().catch((error: unknown) => {
            console.warn('Failed to cancel a superseded pivot query', error);
          });
        },
      };
      runningQueryRef.current = runningQuery;
      const settle = (action: Parameters<typeof dispatch>[0]) => {
        if (runningQueryRef.current !== runningQuery) return;
        runningQueryRef.current = undefined;
        dispatch(action);
      };

      resultPromise
        .then((data) => settle({ type: 'success', data }))
        .catch((error: Error) => settle({ type: 'error', error }));
    }
  }, [app, isInitialized, params, shouldLoad]);

  // Return the loading state on the first render, before the loading action is
  // dispatched in useEffect().
  if (queryState.data && isPivotQueryParamsChanged) {
    return dataLoadStateReducer<PivotQueryResultData>(queryState, { type: 'loading' });
  }

  return queryState;
}

/** List of parameters that can be compared by deep comparison. */
const simplySerializableParamNames: (keyof ExecutePivotQueryParams)[] = [
  'dataSource',
  'rows',
  'columns',
  'values',
  'grandTotals',
  'count',
  'offset',
  'onBeforeQuery',
];

/**
 * Checks if the query parameters have changed by deep comparison.
 *
 * @param params - New query parameters.
 * @returns Whether the query parameters have changed since the previous render.
 */
export function usePivotQueryParamsChanged(params: ExecutePivotQueryParams) {
  return useHasChanged(params, simplySerializableParamNames, (params, prev) => {
    // Function has to compare logical structure of relations, not just references
    const { filters: prevFilterList } = getFilterListAndRelationsJaql(prev.filters);
    const { filters: newFilterList } = getFilterListAndRelationsJaql(params.filters);
    return (
      isFiltersChanged(prevFilterList, newFilterList) ||
      isFiltersChanged(prev.highlights, params.highlights)
    );
  });
}
