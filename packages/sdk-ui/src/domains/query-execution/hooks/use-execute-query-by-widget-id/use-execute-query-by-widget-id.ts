import { useEffect, useReducer } from 'react';

import type { Filter, QueryResultData } from '@sisense/sdk-data';
import { getFilterListAndRelationsJaql } from '@sisense/sdk-data';

import { widgetModelTranslator } from '@/domains/widgets/widget-model';
import { mergeFiltersByStrategy } from '@/shared/utils/filter-relations';
import { isFiltersChanged } from '@/shared/utils/filters-comparator';

import { RestApi } from '../../../../infra/api/rest-api';
import { type ClientApplication } from '../../../../infra/app/types';
import { useSisenseContext } from '../../../../infra/contexts/sisense-context/sisense-context';
import { withTracking } from '../../../../infra/decorators/hook-decorators';
import { TranslatableError } from '../../../../infra/translation/translatable-error';
import { useHasChanged } from '../../../../shared/hooks/use-has-changed';
import { useShouldLoad } from '../../../../shared/hooks/use-should-load';
import { extractDashboardFiltersForWidget } from '../../../widgets/components/widget-by-id/translate-dashboard-filters';
import { fetchWidgetDtoModel } from '../../../widgets/components/widget-by-id/use-fetch-widget-dto-model';
import {
  convertFilterRelationsModelToJaql,
  isPivotWidget,
  mergeFilters,
} from '../../../widgets/components/widget-by-id/utils';
import type { ExecuteQueryByWidgetId } from '../../components/execute-query-by-widget-id';
import {
  executePivotQuery,
  executeQuery,
  executeQueryWithRowCount,
} from '../../core/execute-query';
import type {
  ExecutePivotQueryParams,
  ExecuteQueryByWidgetIdParams,
  ExecuteQueryParams,
  QueryByWidgetIdQueryParams,
  QueryByWidgetIdState,
  QueryState,
} from '../../types';
import { convertToQueryDescription } from '../../utils';
import { queryStateReducer } from '../shared/query-state-reducer';
import type { useExecuteQuery } from '../use-execute-query/use-execute-query';

/**
 * React hook that executes a data query extracted from an existing widget in the Sisense instance.
 *
 * This approach, which offers an alternative to {@link ExecuteQueryByWidgetId} component, is similar to React Query's `useQuery` hook.
 *
 * **Note:** Widget extensions based on JS scripts and add-ons in Fusion are not supported.
 *
 * @example
 * The example below executes a query over the existing dashboard widget with the specified widget and dashboard OIDs.
 * ```tsx
 * const { data, isLoading, isError } = useExecuteQueryByWidgetId({
 *   widgetOid: '64473e07dac1920034bce77f',
 *   dashboardOid: '6441e728dac1920034bce737'
 * });
 * if (isLoading) {
 *   return <div>Loading...</div>;
 * }
 * if (isError) {
 *   return <div>Error</div>;
 * }
 * if (data) {
 *   return <div>{`Total Rows: ${data.rows.length}`}</div>;
 * }
 * return null;
 * ```
 * See also hook {@link useExecuteQuery}, which executes a query specified in code.
 * @returns Query state that contains the status of the query execution, the result data, the constructed query parameters, or the error if any occurred.
 * @group Fusion Assets
 * @fusionEmbed
 * @public
 */
export const useExecuteQueryByWidgetId = withTracking('useExecuteQueryByWidgetId')(
  useExecuteQueryByWidgetIdInternal,
);

/**
 * {@link useExecuteQueryByWidgetId} without tracking to be used inside other hooks or components in Compose SDK.
 *
 * @param params - Parameters to identify the target widget.
 * @returns Query state that contains the status of the query execution, the result data, the
 *   constructed query parameters, or the error if any occurred.
 */
export function useExecuteQueryByWidgetIdInternal(
  params: ExecuteQueryByWidgetIdParams,
): QueryByWidgetIdState {
  const isParamsChanged = useParamsChanged(params);
  const shouldLoad = useShouldLoad(params, isParamsChanged);
  const { isInitialized, app } = useSisenseContext();
  const [{ queryState, executed }, dispatch] = useReducer(widgetQueryStateReducer, {
    queryState: {
      isLoading: true,
      isError: false,
      isSuccess: false,
      status: 'loading',
      error: undefined,
      data: undefined,
    },
    executed: { query: undefined, pivotQuery: undefined, rowCount: undefined },
  });

  useEffect(() => {
    if (!isInitialized) {
      dispatch({
        type: 'error',
        error: new TranslatableError('errors.executeQueryNoSisenseContext'),
      });
    }

    if (shouldLoad(app)) {
      const {
        widgetOid,
        dashboardOid,
        filters,
        highlights,
        filtersMergeStrategy,
        count,
        offset,
        includeRowCount,
        includeDashboardFilters,
        onBeforeQuery,
      } = params;

      dispatch({ type: 'loading' });

      void executeQueryByWidgetId({
        widgetOid,
        dashboardOid,
        filters,
        highlights,
        filtersMergeStrategy,
        app,
        count,
        offset,
        includeRowCount,
        includeDashboardFilters,
        onBeforeQuery,
      })
        .then(({ data, query, pivotQuery, rowCount }) => {
          dispatch({ type: 'success', data, executed: { query, pivotQuery, rowCount } });
        })
        .catch((error: Error) => {
          dispatch({ type: 'error', error });
        });
    }
  }, [params, app, isInitialized, shouldLoad]);

  return {
    ...queryState,
    ...executed,
  };
}

/** The query and row count of the last successful execution. */
type ExecutedWidgetQuery = QueryByWidgetIdQueryParams & { rowCount?: number };

/** The query state plus what the last successful execution ran. */
type WidgetQueryState = { queryState: QueryState; executed: ExecutedWidgetQuery };

/** Actions of {@link widgetQueryStateReducer}: a success carries what was executed. */
type WidgetQueryAction =
  | { type: 'loading' }
  | { type: 'error'; error: Error }
  | { type: 'success'; data: QueryResultData; executed: ExecutedWidgetQuery };

/**
 * Reduces the query state of {@link useExecuteQueryByWidgetIdInternal}. The executed query and
 * row count change only together with a success, and are kept while loading and on error.
 *
 * @param state - Current state.
 * @param action - Action to apply.
 * @returns The next state, or the current one when nothing changed.
 */
function widgetQueryStateReducer(
  state: WidgetQueryState,
  action: WidgetQueryAction,
): WidgetQueryState {
  if (action.type === 'success') {
    return {
      queryState: queryStateReducer(state.queryState, { type: 'success', data: action.data }),
      executed: action.executed,
    };
  }
  const queryState = queryStateReducer(state.queryState, action);
  return queryState === state.queryState ? state : { ...state, queryState };
}

/** List of parameters that can be compared by deep comparison. */
const simplySerializableParamNames: (keyof ExecuteQueryByWidgetIdParams)[] = [
  'widgetOid',
  'dashboardOid',
  'count',
  'offset',
  'includeRowCount',
  'filtersMergeStrategy',
  'includeDashboardFilters',
  'onBeforeQuery',
];

/**
 * Checks if the query parameters have changed by deep comparison.
 *
 * @param params - New query parameters.
 * @returns Whether the query parameters have changed since the previous render.
 */
export function useParamsChanged(params: ExecuteQueryByWidgetIdParams) {
  return useHasChanged(params, simplySerializableParamNames, (params, prev) => {
    const isRegularFiltersChanged = isFiltersChanged(prev.filters, params.filters);
    const isHighlightFiltersChanged = isFiltersChanged(prev.highlights, params.highlights);
    return isRegularFiltersChanged || isHighlightFiltersChanged;
  });
}

/**
 * Fetches a widget (and its dashboard when dashboard filters are included), translates it into a
 * query, merges the given filters and highlights into it, and executes the query.
 *
 * @param params - Parameters to identify the target widget, plus the client application to
 *   query with.
 * @returns The query result data, the row count when requested, and the executed query
 *   parameters (`pivotQuery` for a pivot widget, `query` otherwise).
 * @internal
 */
export async function executeQueryByWidgetId(
  params: ExecuteQueryByWidgetIdParams & { app: ClientApplication },
): Promise<{ data: QueryResultData; rowCount?: number } & QueryByWidgetIdQueryParams> {
  const {
    widgetOid,
    dashboardOid,
    filters,
    highlights,
    filtersMergeStrategy,
    count,
    offset,
    includeRowCount,
    includeDashboardFilters,
    app,
    onBeforeQuery,
  } = params;
  const api = new RestApi(app.httpClient);
  const { widget: fetchedWidget, dashboard: fetchedDashboard } = await fetchWidgetDtoModel({
    widgetOid,
    dashboardOid,
    includeDashboard: includeDashboardFilters,
    api,
  });

  if (!fetchedWidget) {
    throw new TranslatableError('errors.widgetByIdInvalidIdentifier', { widgetOid, dashboardOid });
  }

  const widgetModel = widgetModelTranslator.fromWidgetDto(fetchedWidget);

  const prepareExecuteQueryParams = (
    query: ExecuteQueryParams | ExecutePivotQueryParams,
    isPivot: boolean,
  ): ExecuteQueryParams | ExecutePivotQueryParams => {
    const { dataSource, filters: widgetFilters, highlights: widgetHighlights } = query;

    // TODO: correctly handle filter relations - here just getting only pure filters array without relations
    const { filters: widgetFiltersWithoutRelations } = getFilterListAndRelationsJaql(widgetFilters);
    let mergedFilters = widgetFiltersWithoutRelations;
    let mergedHighlights = widgetHighlights;

    if (includeDashboardFilters && fetchedDashboard) {
      const { filters: dashboardFilters, highlights: dashboardHighlight } =
        extractDashboardFiltersForWidget(fetchedDashboard, fetchedWidget);
      mergedFilters = mergeFilters(dashboardFilters, widgetFiltersWithoutRelations);
      mergedHighlights = mergeFilters(dashboardHighlight, widgetHighlights);
    }

    mergedFilters = mergeFiltersByStrategy(
      mergedFilters,
      filters,
      filtersMergeStrategy,
    ) as Filter[];
    mergedHighlights = mergeFiltersByStrategy(
      mergedHighlights,
      highlights,
      filtersMergeStrategy,
    ) as Filter[];

    const filterRelations = fetchedDashboard?.filterRelations?.length
      ? convertFilterRelationsModelToJaql(fetchedDashboard.filterRelations[0].filterRelations)
      : undefined;

    const baseParams = {
      dataSource,
      filters: mergedFilters,
      filterRelations,
      highlights: mergedHighlights,
      count,
      offset,
    };

    if (isPivot) {
      const { rows, columns, values, grandTotals } = query as ExecutePivotQueryParams;
      return {
        ...baseParams,
        rows,
        columns,
        values,
        grandTotals,
      };
    } else {
      const { dimensions, measures, ungroup } = query as ExecuteQueryParams;
      return {
        ...baseParams,
        dimensions,
        measures,
        ungroup,
      };
    }
  };

  if (isPivotWidget(widgetModel.widgetType)) {
    const widgetQuery = widgetModelTranslator.toExecutePivotQueryParams(widgetModel);
    const executePivotQueryParams: ExecutePivotQueryParams = prepareExecuteQueryParams(
      widgetQuery,
      true,
    );
    const pivotQueryDescription = convertToQueryDescription(executePivotQueryParams);
    const pivotData = await executePivotQuery(pivotQueryDescription, app, { onBeforeQuery });

    return {
      // return flat table structure only
      data: pivotData.table,
      query: undefined,
      // return pivotQuery instead of query
      pivotQuery: executePivotQueryParams,
    };
  } else {
    const widgetQuery = widgetModelTranslator.toExecuteQueryParams(widgetModel);
    const executeQueryParams: ExecuteQueryParams = {
      ...prepareExecuteQueryParams(widgetQuery, false),
      includeRowCount,
    };
    const queryDescription = convertToQueryDescription(executeQueryParams);

    if (includeRowCount) {
      const { data, rowCount } = await executeQueryWithRowCount(queryDescription, app, {
        onBeforeQuery,
      });
      return { data, rowCount, query: executeQueryParams, pivotQuery: undefined };
    }

    const data = await executeQuery(queryDescription, app, { onBeforeQuery });
    return {
      data,
      query: executeQueryParams,
      pivotQuery: undefined,
    };
  }
}
