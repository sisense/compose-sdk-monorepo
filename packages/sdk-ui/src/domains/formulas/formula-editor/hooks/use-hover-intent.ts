import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * How long the pointer must rest before a card opens. Long enough that running quickly down a list
 * does not flash one card per row, short enough that stopping on a row feels like it answered at
 * once. While a card is already up, the next row's opens with no wait at all.
 */
export const HOVER_OPEN_DELAY = 120;

/**
 * How long a card stays up after the pointer leaves the row that opened it, with `closeSoon`: time
 * enough to cross into the card.
 */
const HOVER_CLOSE_GRACE = 150;

/**
 * Hover intent: opens after a short pause — or at once, while another card is up — and closes at once.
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
  /**
   * Closes after a short grace, so the pointer can cross from the row into a card it can use; `open`,
   * `openNow` and `hold` keep it.
   */
  closeSoon: () => void;
  /** Keeps what is shown: drops a pending close or open. */
  hold: () => void;
} {
  const [hovered, setHovered] = useState<T | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // What is showing, readable from `open` without making it change with every card.
  const shown = useRef<T | null>(null);
  useEffect(() => {
    shown.current = hovered;
  }, [hovered]);

  const cancel = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  }, []);

  const open = useCallback(
    (value: T) => {
      cancel();
      // Moving from one row to the next while a card is up: the next one follows at once.
      if (shown.current !== null) {
        setHovered(value);
        return;
      }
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

  const closeSoon = useCallback(() => {
    cancel();
    timer.current = setTimeout(() => {
      timer.current = null;
      setHovered(null);
    }, HOVER_CLOSE_GRACE);
  }, [cancel]);

  useEffect(() => cancel, [cancel]);

  return { hovered, open, openNow, close, closeSoon, hold: cancel };
}
