import { useEffect, useRef } from 'react';

/**
 * Custom hook to track if a value was modified at any point,
 * even if it returns to its initial state.
 *
 * @param value - The current value.
 * @param initialValue - The value to compare against.
 * @returns `true` once `value` has differed from `initialValue`. The flag is set in an effect, so
 *   it is first returned `true` on the render after the change.
 */
export const useWasModified = <T>(value: T, initialValue: T): boolean => {
  const wasModified = useRef(false);

  useEffect(() => {
    if (value !== initialValue) {
      wasModified.current = true;
    }
  }, [value, initialValue]);

  return wasModified.current;
};
