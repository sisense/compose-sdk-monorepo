import type { AnyArray } from '@/shared/utils/utility-types';

import { useHasChanged } from '../../use-has-changed.js';
import {
  useDataAccumulation,
  useGetHookStateResult,
  useGetLoadMoreFunction,
  useLoadDataFromInternalHook,
  useManageSliceToLoad,
} from './helpers/hooks/index.js';
import { calculateIfAllItemsLoaded } from './helpers/utils/index.js';
import type {
  HookWithLazyLoading,
  LazyLoadingConfig,
  RestApiHookParams,
  SliceableRestApiHook,
  UnsliceableParams,
} from './types.js';

/**
 * A decorator that adds lazy loading functionality to a hook.
 *
 * @param config - The initial count, chunk size and data key of the lazy loading.
 * @returns A function that takes a sliceable hook and returns a hook that loads the data in
 *   chunks, accumulates them and exposes a `loadMore` function. The accumulated data is reset when
 *   the params change.
 */
export const withLazyLoading =
  (config: LazyLoadingConfig) =>
  <HookParams extends RestApiHookParams, DataKey extends string, SuccessDataType extends AnyArray>(
    /**
     * The hook to decorate. It should be a sliceable hook (i.e. it should accept `count` and `offset` parameters).
     */
    hook: SliceableRestApiHook<HookParams, DataKey, SuccessDataType>,
  ): HookWithLazyLoading<HookParams, DataKey, SuccessDataType, typeof hook> => {
    return (params: UnsliceableParams<HookParams>) => {
      const areParamsChanged = useHasChanged(params);
      const { accumulatedData, addData, isDataReset } = useDataAccumulation({
        shouldBeReset: areParamsChanged,
      });

      const { sliceToLoad, increaseSliceToLoad } = useManageSliceToLoad({
        initialCount: config.initialCount,
        chunkSize: config.chunkSize,
        accumulatedData,
        shouldBeReset: areParamsChanged,
      });

      const { dataChunk, hookExecutionStatus, dataLoadingError } = useLoadDataFromInternalHook({
        hook,
        params,
        sliceToLoad,
        dataKey: config.dataKey,
      });
      addData(dataChunk);

      const isAllItemsLoaded = calculateIfAllItemsLoaded(dataChunk);

      const isLoadMoreRequestsForbidden =
        isAllItemsLoaded || hookExecutionStatus !== 'success' || areParamsChanged;

      return useGetHookStateResult({
        status: hookExecutionStatus,
        dataKey: config.dataKey,
        data: accumulatedData.flatMap((chunk) => chunk.data),
        loadMore: useGetLoadMoreFunction({
          increaseSliceToLoad,
          isLoadMoreRequestsForbidden,
        }),
        error: dataLoadingError,
        isDataReset,
      });
    };
  };
