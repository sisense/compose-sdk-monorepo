import { usePrevious } from '@/shared/hooks/use-previous.js';
import type { AnyArray, RestApiHookState } from '@/shared/utils/utility-types';

import type { HookExecutionStatus, WithLoadMore } from '../../types.js';

/** Options of {@link useGetHookStateResult}. */
type UseGetHookStateResultOptions<DataKey extends string, SuccessDataType extends AnyArray> = {
  /** The execution status of the decorated hook. */
  status: HookExecutionStatus;
  /** The key under which the data is returned. */
  dataKey: DataKey;
  /** The accumulated data. */
  data: SuccessDataType;
  /** The function that loads the next chunk of data. */
  loadMore: () => void;
  /** Whether the accumulated data is being reset. */
  isDataReset: boolean;
  /** The error of the decorated hook, if any. */
  error?: Error;
};

/**
 * Builds the state returned by a lazy-loading hook from the status, data and error of the
 * decorated hook.
 *
 * @param options - The status, data, error and `loadMore` function to combine.
 * @returns The hook state with the data under `dataKey` and the `loadMore` function. While a
 *   reset follows a synchronous `success` → `success` change, the previous data is returned to
 *   avoid flickering.
 * @throws An error if the status is not `loading`, `success` or `error`.
 */
export function useGetHookStateResult<DataKey extends string, SuccessDataType extends AnyArray>(
  options: UseGetHookStateResultOptions<DataKey, SuccessDataType>,
): WithLoadMore<RestApiHookState<DataKey, SuccessDataType>> {
  const { status, dataKey, data, loadMore, error, isDataReset } = options;
  const prevStatus = usePrevious(status);
  const prevData = usePrevious(data);
  const wasDataCached = prevStatus === 'success' && status === 'success' && prevData !== data;
  // data reset causes accumulated data to be empty at least for one render
  // but if the new data synchronously taken from the cache ('success' -> 'success'),
  // we want to return the previous data (instead of empty) for this render to avoid flickering
  const dataToReturn = wasDataCached && isDataReset ? prevData : data;
  switch (status) {
    case 'loading':
      return {
        isLoading: true,
        isError: false,
        isSuccess: false,
        error: undefined,
        status: 'loading',
        [dataKey]: dataToReturn && dataToReturn.length ? dataToReturn : undefined,
        loadMore,
      };
    case 'success':
      return {
        isLoading: false,
        isError: false,
        isSuccess: true,
        error: undefined,
        status: 'success',
        [dataKey]: dataToReturn,
        loadMore,
      };
    case 'error':
      return {
        isLoading: false,
        isError: true,
        isSuccess: false,
        // the decorated hook always reports an error with the 'error' status
        error: error ?? new Error('Lazy-loaded hook reported an error status without an error'),
        status: 'error',
        [dataKey]: undefined,
        loadMore,
      };
    default:
      throw new Error('Invalid hook status');
  }
}
