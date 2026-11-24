import { useEffect, useRef, useState } from 'react';

/** How long a loader stays once it shows, so an answer that comes at once does not flash it. */
export const MIN_LOADER_MS = 400;

/**
 * A loading flag held on for at least {@link MIN_LOADER_MS} once it turns on: a quick answer swaps
 * the loader for what it waited for after a beat, instead of flashing it.
 *
 * @param isLoading - Whether the data is loading.
 * @returns Whether to show the loader.
 */
export function useHeldLoading(isLoading: boolean): boolean {
  const [held, setHeld] = useState(isLoading);
  // A load that starts holds the loader. Set while rendering — React's pattern for state that
  // follows a prop — so the hold begins in the same render as the load.
  if (isLoading && !held) {
    setHeld(true);
  }
  const shownAt = useRef(0);

  // The minimum runs from when the loader shows: a load that starts while it is still up does not
  // start it again. On a monotonic clock, so a change of the system time neither stretches nor cuts it.
  useEffect(() => {
    if (held) {
      shownAt.current = performance.now();
    }
  }, [held]);

  useEffect(() => {
    if (isLoading || !held) {
      return undefined;
    }
    // The load is over: let the loader go once it has shown for its minimum.
    const left = Math.max(0, MIN_LOADER_MS - (performance.now() - shownAt.current));
    const timer = setTimeout(() => setHeld(false), left);
    return () => clearTimeout(timer);
  }, [isLoading, held]);

  return isLoading || held;
}
