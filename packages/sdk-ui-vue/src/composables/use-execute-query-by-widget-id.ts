import { getFilterListAndRelationsJaql } from '@sisense/sdk-data';
import type { ExecuteQueryByWidgetIdParams, QueryByWidgetIdState } from '@sisense/sdk-ui-preact';
import type { ClientApplication } from '@sisense/sdk-ui-preact/internal';
import { executeQueryByWidgetId, queryStateReducer } from '@sisense/sdk-ui-preact/internal';
import { ref, toRefs, type ToRefs, watch } from 'vue';

import { useReducer } from '../helpers/use-reducer';
import { getSisenseContext } from '../providers/sisense-context-provider';
import type { MaybeRefOrWithRefs } from '../types';
import { collectRefs, toPlainObject, toPlainValue } from '../utils';
import { useTracking } from './use-tracking';

/**
 * A Vue composable function `useExecuteQueryByWidgetId` for executing queries by widget ID using the Sisense SDK.
 * It simplifies the process of fetching data related to a specific widget based on provided parameters and manages
 * the query's loading, success, and error states. This composable integrates with the Sisense application context
 * to perform queries and handle their results within Vue components.
 *
 * **Note:** Widget extensions based on JS scripts and add-ons in Fusion are not supported.
 *
 * @param {ExecuteQueryByWidgetIdParams} params - Parameters for executing the query, including widget ID, filters,
 * and other relevant query options. The `filters` parameter allows for specifying dynamic filters for the query.
 *
 * @example
 * Here's how to use `useExecuteQueryByWidgetId` within a Vue component:
 * ```vue
 * <script setup>
 * import { ref } from 'vue';
 * import { useExecuteQueryByWidgetId } from '@sisense/sdk-ui-vue';
 *
 * const widgetId = ref('your_widget_id_here');
 * const filters = ref([...]); // Define filters if necessary
 *
 * const { data, isLoading, isError, isSuccess, error } = useExecuteQueryByWidgetId({
 *   widgetId,
 *   filters,
 *   enabled: true, // Optional: Use to enable/disable the query execution
 * });
 * </script>
 * ```
 *
 * This composable returns an object containing reactive state management properties for the query:
 * - `data`: The result of the query, undefined until the query completes successfully.
 * - `isLoading`: A boolean indicating if the query is currently loading.
 * - `isError`: A boolean indicating if an error occurred during the query execution.
 * - `isSuccess`: A boolean indicating if the query executed successfully.
 * - `error`: An Error object containing the error details if an error occurred.
 * - `query`: The query object returned for chart widget, useful for debugging or advanced handling.
 * - `pivotQuery`: The pivot query object returned for pivot widget, useful for debugging or advanced handling.
 *
 * Utilizing this composable allows for declarative and reactive handling of widget-specific queries within Vue applications,
 * facilitating easier data fetching and state management with the Sisense SDK.
 *
 * @group Fusion Assets
 * @fusionEmbed
 * @public
 */
export const useExecuteQueryByWidgetId = (
  params: MaybeRefOrWithRefs<ExecuteQueryByWidgetIdParams>,
) => {
  const query = ref<QueryByWidgetIdState['query']>(undefined);
  const pivotQuery = ref<QueryByWidgetIdState['pivotQuery']>(undefined);
  const rowCount = ref<QueryByWidgetIdState['rowCount']>(undefined);
  const { hasTrackedRef } = useTracking('useExecuteQueryByWidgetId');
  const [queryState, dispatch] = useReducer(queryStateReducer, {
    isLoading: true,
    isError: false,
    isSuccess: false,
    status: 'loading',
    error: undefined,
    data: undefined,
  });
  const context = getSisenseContext();

  const runExecuteQueryByWidgetId = async (application: ClientApplication) => {
    try {
      dispatch({ type: 'loading' });
      const { filters, ...rest } = toPlainObject(params);
      const { filters: filterList } = getFilterListAndRelationsJaql(toPlainValue(filters));
      const {
        data,
        query: resQuery,
        pivotQuery: resPivotQuery,
        rowCount: resRowCount,
      } = await executeQueryByWidgetId({
        ...rest,
        filters: filterList,
        app: application!,
      });

      dispatch({ type: 'success', data });
      query.value = resQuery;
      pivotQuery.value = resPivotQuery;
      rowCount.value = resRowCount;
    } catch (error) {
      dispatch({ type: 'error', error: error as Error });
    }
  };

  watch(
    [...collectRefs(params), () => context.value.app],
    () => {
      const { app } = context.value;
      const { enabled } = toPlainObject(params);
      const isEnabled = enabled === undefined || enabled === true;
      if (!app || !isEnabled) return;
      runExecuteQueryByWidgetId(app);
    },
    { immediate: true },
  );

  return {
    ...toRefs(queryState.value),
    query: query,
    pivotQuery: pivotQuery,
    rowCount: rowCount,
  } as ToRefs<QueryByWidgetIdState>;
};
