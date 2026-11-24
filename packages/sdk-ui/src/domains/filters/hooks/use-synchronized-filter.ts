import { useCallback, useEffect, useRef, useState } from 'react';

import type { Filter } from '@sisense/sdk-data';

import { cloneFilterAndSetCollapsed } from '@/domains/filters/shared/filter-tile-collapsed';
import { TranslatableError } from '@/infra/translation/translatable-error';

/**
 * Filter tiles supposed to be Controlled components (stateless) and to react on passed `filter`.
 * But to achieve backward compatibility, we also need to handle `filter` as internal state
 * in case of using Filter tile as Uncontrolled component (statefull).
 *
 * This hook helps with synchronization for both patterns.
 *
 * @param filterFromProps - Filter passed to the tile, or `null` for an uncontrolled tile.
 * @param updateFilterFromProps - Tile's filter change callback.
 * @param createEmptyFilter - Creates the initial filter when `filterFromProps` is `null`.
 * @returns The current filter and the function that changes it.
 */
export function useSynchronizedFilter<TFilter extends Filter = Filter>(
  filterFromProps: TFilter | null,
  updateFilterFromProps: (filter: TFilter) => void,
  createEmptyFilter?: () => TFilter,
) {
  const initialFilter = filterFromProps || createEmptyFilter?.();
  if (!initialFilter) {
    throw new TranslatableError('errors.synchronizedFilterInvalidProps');
  }

  const [filter, setFilter] = useState<TFilter>(initialFilter);
  // Starts at the mount prop, which the state already holds: setting it again from the mount
  // effect would undo a change (e.g. an expand click) made before that effect ran
  const prevFilterFromPropsRef = useRef(filterFromProps);
  useEffect(() => {
    const prevFilterFromProps = prevFilterFromPropsRef.current;
    prevFilterFromPropsRef.current = filterFromProps;
    if (
      filterFromProps &&
      (!prevFilterFromProps ||
        !isFiltersEqual(prevFilterFromProps, filterFromProps) ||
        prevFilterFromProps.config.collapsed !== filterFromProps.config.collapsed)
    ) {
      setFilter(filterFromProps);
    }
  }, [filterFromProps]);

  const updateFilter = useCallback(
    (newFilter: TFilter) => {
      // Editors rebuild the filter from its value, so keep the tile expand state of the current one
      const filterToSet =
        newFilter.config.collapsed === undefined && filter.config.collapsed !== undefined
          ? cloneFilterAndSetCollapsed(newFilter, filter.config.collapsed)
          : newFilter;
      setFilter(filterToSet);
      updateFilterFromProps(filterToSet);
    },
    [filter, updateFilterFromProps],
  );

  return {
    filter,
    updateFilter,
  };
}

/**
 * Compares 2 filters on equality.
 * `name` property of filter contains hash of relevant filter's properties,
 * so filters will be decided as equal if they are identical, but have different guids.
 * The tile expand state is not part of the hash and is compared on its own by the caller.
 *
 * @param filter1 - First filter.
 * @param filter2 - Second filter.
 * @returns Whether the filters are equal.
 */
function isFiltersEqual(filter1: Filter, filter2: Filter): boolean {
  return filter1 === filter2 || filter1.name === filter2.name;
}
