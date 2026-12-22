import { useCallback } from 'react';

/** Options of {@link useGetLoadMoreFunction}. */
type UseGetLoadMoreFunctionOptions = {
  /** Function that extends the slice of data to load by one chunk. */
  increaseSliceToLoad: () => void;
  /** Whether loading more data is currently forbidden. */
  isLoadMoreRequestsForbidden: boolean;
};

/**
 * Creates the `loadMore` function of a lazy-loading hook.
 *
 * @param options - The function that extends the slice and whether loading more is forbidden.
 * @returns A memoized function that extends the slice to load, or does nothing while loading more
 *   is forbidden.
 */
export function useGetLoadMoreFunction(options: UseGetLoadMoreFunctionOptions): () => void {
  const { increaseSliceToLoad, isLoadMoreRequestsForbidden } = options;
  return useCallback(() => {
    if (isLoadMoreRequestsForbidden) {
      return;
    }
    increaseSliceToLoad();
  }, [isLoadMoreRequestsForbidden, increaseSliceToLoad]);
}
