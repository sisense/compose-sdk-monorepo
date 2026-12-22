import { useCallback, useMemo, useState } from 'react';

import { useLastDefined } from '@/shared/hooks/use-last-defined';

import type { DataChunk, Slice } from '../../types';
import { calculateIfAllItemsLoaded } from '../utils';

/** Options of {@link useManageSliceToLoad}. */
type UseManageSliceToLoadOptions = {
  /** Number of items to load initially. */
  initialCount: number;
  /** Number of items each `increaseSliceToLoad` call adds. */
  chunkSize: number;
  /** The data chunks loaded so far. */
  accumulatedData: DataChunk[];
  /** Whether the total slice should be reset to the initial one. */
  shouldBeReset: boolean;
};

/**
 * Tracks the total slice of items requested by a lazy-loading hook and derives the next slice to
 * load from the data already loaded.
 *
 * @param options - The initial count, chunk size, loaded data and reset flag.
 * @returns The slice to load next (the last one while nothing is left to load) and a function
 *   that extends the total slice by one chunk.
 */
export function useManageSliceToLoad(options: UseManageSliceToLoadOptions): {
  sliceToLoad: Slice;
  increaseSliceToLoad: () => void;
} {
  const { initialCount, chunkSize, accumulatedData, shouldBeReset } = options;
  const initialSlice: Slice = useMemo(() => ({ count: initialCount, offset: 0 }), [initialCount]);

  const [totalSlice, setTotalSlice] = useState<Slice>(initialSlice);

  // A reset is applied while rendering; it settles at once, as the target is the initial slice
  if (shouldBeReset && totalSlice !== initialSlice) {
    setTotalSlice(initialSlice);
  }

  const sliceToLoad = useLastDefined(
    getSliceToLoad(shouldBeReset ? initialSlice : totalSlice, accumulatedData),
  );

  const increaseSliceToLoad = useCallback(() => {
    setTotalSlice({
      offset: 0,
      count: totalSlice.count + chunkSize,
    });
  }, [chunkSize, totalSlice.count]);

  return { sliceToLoad, increaseSliceToLoad };
}

function getSliceToLoad(totalSlice: Slice, alreadyLoadedData: DataChunk[]): Slice | null {
  const alreadyLoadedCount = alreadyLoadedData.reduce((acc, { slice }) => acc + slice.count, 0);

  if (alreadyLoadedCount === 0) {
    return totalSlice;
  }

  if (alreadyLoadedCount === totalSlice.count) {
    return null;
  }

  const isAllItemsLoaded = alreadyLoadedData.some(calculateIfAllItemsLoaded);
  if (isAllItemsLoaded) {
    return null;
  }

  const lastLoadedSlice = alreadyLoadedData[alreadyLoadedData.length - 1].slice;
  const nextSliceOffset = lastLoadedSlice.offset + lastLoadedSlice.count;
  const nextSliceCount = totalSlice.count - alreadyLoadedCount;
  return { count: nextSliceCount, offset: nextSliceOffset };
}
