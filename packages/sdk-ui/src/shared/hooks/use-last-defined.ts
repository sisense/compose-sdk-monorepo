import { useEffect, useRef } from 'react';

/**
 * Hook that returns the last defined value.
 *
 * @param value - Last defined value to return.
 * @returns `value` if it is truthy, otherwise the last value that was neither `null` nor
 *   `undefined`.
 */
export function useLastDefined<T>(value: T | null | undefined): T {
  const ref = useRef<T | null | undefined>(undefined);
  useEffect(() => {
    if (value !== null && value !== undefined) {
      ref.current = value;
    }
  }, [value]);
  return value ? value : (ref.current as T);
}
