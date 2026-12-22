import { useEffect, useReducer } from 'react';

import { useSisenseContext } from '../../../../infra/contexts/sisense-context/sisense-context.js';
import { TranslatableError } from '../../../../infra/translation/translatable-error.js';
import { dataLoadStateReducer } from '../../../../shared/hooks/data-load-state-reducer.js';
import type { useShouldLoad } from '../../../../shared/hooks/use-should-load.js';
import { executeExcelQuery } from '../../core/execute-excel-query.js';
import type { ExcelQueryAction, ExcelQueryState, ExecuteExcelQueryParams } from '../../types.js';
import type { useExecuteCsvQueryInternal } from '../use-execute-csv-query/use-execute-csv-query.js';
import { useExcelQueryParamsChanged } from './use-excel-query-params-changed.js';

/**
 * Runs JAQL XLSX export without tracking to be used inside other hooks or components in Compose SDK.
 *
 * @param params - Parameters of the export query.
 * @returns Query state that contains the status of the export, the XLSX file as a `Blob`, or the
 *   error if any occurred.
 */
export function useExecuteExcelQueryInternal(params: ExecuteExcelQueryParams): ExcelQueryState {
  const isQueryParamsChanged = useExcelQueryParamsChanged(params);
  const [queryState, dispatch] = useReducer(dataLoadStateReducer<Blob>, {
    isLoading: true,
    isError: false,
    isSuccess: false,
    status: 'loading',
    error: undefined,
    data: undefined,
  });
  const { isInitialized, app } = useSisenseContext();

  /**
   * Runs one JAQL XLSX export per `params` identity while `enabled` is true. Unlike
   * {@link useExecuteCsvQueryInternal}, this hook does not use {@link useShouldLoad}: that helper
   * skips runs when `enabled` stays true and `isParamsChanged` is false on the same render pass,
   * which breaks on-demand downloads (repeat clicks, switching merge rows).
   */
  useEffect(() => {
    let isCancelled = false;
    const safeDispatch = (action: ExcelQueryAction) => {
      if (!isCancelled) {
        dispatch(action);
      }
    };

    if (!params.enabled) {
      return () => {
        isCancelled = true;
      };
    }

    if (!isInitialized) {
      safeDispatch({
        type: 'error',
        error: new TranslatableError('errors.executeQueryNoSisenseContext'),
      });
      return () => {
        isCancelled = true;
      };
    }

    // A missing widgetType / widgetId is reported as an error with no `loading` before it.
    if (params.widgetType && params.widgetId) {
      safeDispatch({ type: 'loading' });
    }
    executeExcelQuery(params, app)
      .then((data) => {
        safeDispatch({ type: 'success', data });
      })
      .catch((error: Error) => {
        safeDispatch({ type: 'error', error });
      });

    return () => {
      isCancelled = true;
    };
  }, [app, isInitialized, params]);

  if (queryState.data && isQueryParamsChanged) {
    return dataLoadStateReducer<Blob>(queryState, { type: 'loading' });
  }

  return queryState;
}
