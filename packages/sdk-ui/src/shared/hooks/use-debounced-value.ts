import { useEffect, useMemo, useState } from 'react';

import debounce from 'lodash-es/debounce';

/**
 * A hook that returns a debounced version of the given value.
 * The value is updated only after the specified delay (`wait`), preventing frequent updates.
 *
 * @param value - The value to debounce.
 * @param wait - The delay, in milliseconds, after the last change before the value is updated.
 * @returns The debounced value, initially equal to `value`.
 */
export function useDebouncedValue<T>(value: T, wait: number): T {
  const [debouncedValue, setDebouncedValue] = useState(value);

  const updateDebouncedValue = useMemo(() => {
    return debounce((value: T) => {
      setDebouncedValue(value);
    }, wait);
  }, [wait]);

  useEffect(() => {
    updateDebouncedValue(value);
  }, [value, updateDebouncedValue]);

  // Cleanup: cancel pending debounced calls when the component unmounts
  useEffect(() => {
    return () => {
      updateDebouncedValue.cancel();
    };
  }, [updateDebouncedValue]);

  return debouncedValue;
}
