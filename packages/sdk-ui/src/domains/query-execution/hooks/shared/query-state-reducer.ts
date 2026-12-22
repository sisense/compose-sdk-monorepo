import type { QueryResultData } from '@sisense/sdk-data';

import { dataLoadStateReducer } from '../../../../shared/hooks/data-load-state-reducer';
import type { QueryAction, QueryState } from '../../types';

/**
 * Reduces the state of a data query: appends the rows of a `success-load-more` action to the
 * loaded data, and handles every other action as a regular data load.
 *
 * @param state - Current query state.
 * @param action - Action to apply.
 * @returns The next query state.
 * @internal
 */
export function queryStateReducer(state: QueryState, action: QueryAction): QueryState {
  // eslint-disable-next-line sonarjs/no-small-switch
  switch (action.type) {
    case 'success-load-more':
      return {
        ...state,
        isLoading: false,
        isError: false,
        isSuccess: true,
        status: 'success',
        error: undefined,
        data: {
          columns: state.data?.columns ?? action.data?.columns ?? [],
          rows: [
            ...(state?.data?.rows ? state.data.rows : []),
            ...(action.data.rows ? action.data.rows : []),
          ],
        },
      };
    default:
      return dataLoadStateReducer<QueryResultData>(state, action);
  }
}
