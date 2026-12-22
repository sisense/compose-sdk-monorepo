import type { DataChunk } from '../../types.js';

/**
 * Checks whether a data chunk shows that all items are loaded, that is, it holds fewer items than
 * its slice requested.
 *
 * @param dataChunk - The loaded data chunk, or `null` if none.
 * @returns `true` if the chunk holds fewer items than requested, `false` otherwise.
 */
export const calculateIfAllItemsLoaded = (dataChunk: DataChunk | null): boolean => {
  return !!(dataChunk && dataChunk.data.length < dataChunk.slice.count);
};
