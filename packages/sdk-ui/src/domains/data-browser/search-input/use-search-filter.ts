import { useCallback, useEffect, useMemo, useState } from 'react';

import debounce from 'lodash-es/debounce';

const SEARCH_DEBOUNCE_TIME = 300;
type UseSearchFilterReturn = {
  /**
   * The search filter value to be used for querying the data.
   * Debounced by 300ms.
   */
  searchFilter: string;
  /**
   * The realtime search input value that is being typed by the user.
   */
  searchInputValue: string;
  /**
   * Update the search input value.
   */
  onSearchInputUpdate: (value: string) => void;
};
/**
 * Keeps a search input value together with a debounced copy of it to query with.
 *
 * @param initialValue - The initial value of both the input and the search filter.
 * @returns The debounced search filter, the current input value and the input update handler.
 */
export const useSearchFilter = (initialValue?: string): UseSearchFilterReturn => {
  const [searchFilter, setSearchFilter] = useState(initialValue || '');
  const [searchInputValue, setSearchInputValue] = useState(initialValue || '');

  const debouncedSetSearchFilter = useMemo(
    () =>
      debounce((value: string) => {
        setSearchFilter(value);
      }, SEARCH_DEBOUNCE_TIME),
    [setSearchFilter],
  );

  // Cleanup: cancel pending debounced calls when the component unmounts
  useEffect(() => {
    return () => {
      debouncedSetSearchFilter.cancel();
    };
  }, [debouncedSetSearchFilter]);

  const onSearchInputUpdate = useCallback(
    (value: string) => {
      debouncedSetSearchFilter(value);
    },
    [debouncedSetSearchFilter],
  );

  return {
    searchFilter,
    searchInputValue,
    onSearchInputUpdate: (value: string) => {
      setSearchInputValue(value);
      onSearchInputUpdate(value);
    },
  };
};
