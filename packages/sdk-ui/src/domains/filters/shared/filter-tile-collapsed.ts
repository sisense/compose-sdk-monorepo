import { useState } from 'react';

import type { Filter } from '@sisense/sdk-data';

import { cloneFilter } from '@/shared/utils/filters';

const isFilterTileCollapsed = (filter: Filter) => filter.config.collapsed ?? true;

/**
 * Clones a filter with the given filter tile expand state.
 *
 * @param filter - Filter to clone.
 * @param collapsed - New expand state of the tile.
 * @returns The cloned filter.
 */
export const cloneFilterAndSetCollapsed = <TFilter extends Filter>(
  filter: TFilter,
  collapsed: boolean,
): TFilter => {
  const newFilter = cloneFilter(filter);
  newFilter.config.collapsed = collapsed;
  return newFilter;
};

/**
 * Returns the `FilterTileContainer` props that take the tile expand state from
 * `filter.config.collapsed` and report its changes through `updateFilter`.
 *
 * @param filter - Filter shown by the tile.
 * @param updateFilter - Tile's filter change callback.
 * @returns `collapsed` and `onCollapsedChange` props.
 */
export const getFilterTileCollapseProps = <TFilter extends Filter>(
  filter: TFilter,
  updateFilter: (filter: TFilter) => void,
) => ({
  collapsed: isFilterTileCollapsed(filter),
  onCollapsedChange: (collapsed: boolean) =>
    updateFilter(cloneFilterAndSetCollapsed(filter, collapsed)),
});

/**
 * Tells whether a filter tile is expanded or has been expanded before, so the tile can defer its
 * queries until the user first expands it. Stays `true` after the tile collapses again, so the
 * loaded data is kept and not fetched again.
 *
 * @param filter - Filter shown by the tile.
 * @returns Whether the tile has been expanded.
 */
export const useFilterTileExpandedOnce = (filter: Filter): boolean => {
  const isExpanded = !isFilterTileCollapsed(filter);
  const [wasExpanded, setWasExpanded] = useState(isExpanded);
  if (isExpanded && !wasExpanded) {
    setWasExpanded(true);
  }
  return wasExpanded || isExpanded;
};
