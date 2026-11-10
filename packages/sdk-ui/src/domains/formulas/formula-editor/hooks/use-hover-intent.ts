import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * How long the pointer must rest before a card opens. Long enough that running down a list does not
 * flash one card per row, short enough that stopping on a row feels like it answered.
 */
export const HOVER_OPEN_DELAY = 350;

/**
 * Hover intent: opens after a pause, closes at once.
 *
 * Every hover card in the editor goes through this, so none of them can flash on a pointer that was
 * only passing through, and all of them wait the same amount of time.
 *
 * @param delay - How long, in ms, the pointer must rest before a scheduled `open` takes effect.
 * @returns The value currently shown, plus the functions that schedule, force and close it.
 */
export function useHoverIntent<T>(delay = HOVER_OPEN_DELAY): {
  /** What is currently shown, or `null`. */
  hovered: T | null;
  /** Schedules `value` to open once the pointer has rested. */
  open: (value: T) => void;
  /** Opens `value` now — for a click, which has already said what it wants. */
  openNow: (value: T) => void;
  /** Closes, and abandons anything pending. */
  close: () => void;
} {
  const [hovered, setHovered] = useState<T | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancel = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  }, []);

  const open = useCallback(
    (value: T) => {
      cancel();
      timer.current = setTimeout(() => {
        timer.current = null;
        setHovered(value);
      }, delay);
    },
    [cancel, delay],
  );

  const openNow = useCallback(
    (value: T) => {
      cancel();
      setHovered(value);
    },
    [cancel],
  );

  const close = useCallback(() => {
    cancel();
    setHovered(null);
  }, [cancel]);

  useEffect(() => cancel, [cancel]);

  return { hovered, open, openNow, close };
}
