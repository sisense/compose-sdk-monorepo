import { useCallback, useEffect, useState } from 'react';

import type { DataChunk } from '../../types.js';

/** Options of {@link useDataAccumulation}. */
type UseDataAccumulationOptions = {
  /** Whether the accumulated data should be discarded (for example, because the params changed). */
  shouldBeReset: boolean;
};

/**
 * Accumulates the data chunks loaded by a lazy-loading hook, skipping a chunk whose slice was
 * already added.
 *
 * @param options - The accumulation options.
 * @returns The accumulated chunks (empty while a reset is requested), a function that adds a
 *   chunk (a `null` chunk is ignored), and whether the data is being reset.
 */
export function useDataAccumulation(options: UseDataAccumulationOptions): {
  accumulatedData: DataChunk[];
  addData: (dataChunk: DataChunk | null) => void;
  isDataReset: boolean;
} {
  const { shouldBeReset } = options;
  const [accumulatedData, setAccumulatedData] = useState<DataChunk[]>([]);

  const addData = useCallback(
    (dataChunk: DataChunk | null) => {
      if (
        !dataChunk ||
        accumulatedData.some(
          (accumulatedChunk) =>
            accumulatedChunk.slice.offset === dataChunk.slice.offset &&
            accumulatedChunk.slice.count === dataChunk.slice.count,
        )
      ) {
        return;
      }
      setAccumulatedData((prev) => [...prev, dataChunk]);
    },
    [accumulatedData],
  );

  useEffect(() => {
    if (shouldBeReset) {
      setAccumulatedData([]);
    }
  }, [shouldBeReset]);

  return {
    accumulatedData: shouldBeReset ? [] : accumulatedData,
    addData,
    isDataReset: shouldBeReset,
  };
}
