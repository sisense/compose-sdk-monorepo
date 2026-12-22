import type { Filter } from '@sisense/sdk-data';

import { cloneFilter } from '@/shared/utils/filters';

/**
 * Clones a filter with the given 'locked' state, whatever its own.
 *
 * @param filter - Filter to clone.
 * @param locked - The lock state of the copy.
 * @returns A copy of the filter whose `config.locked` is `locked`.
 */
export const cloneFilterWithLocked = <TFilter extends Filter>(
  filter: TFilter,
  locked: boolean,
): TFilter => {
  const newFilter = cloneFilter(filter);
  newFilter.config.locked = locked;
  return newFilter;
};

/**
 * Clones a filter with a toggled 'locked' state.
 *
 * @param filter - Filter to clone.
 * @returns A copy of the filter whose `config.locked` is the opposite of the original's.
 */
export const cloneFilterAndToggleLocked = <TFilter extends Filter>(filter: TFilter): TFilter =>
  cloneFilterWithLocked(filter, !filter.config.locked);
