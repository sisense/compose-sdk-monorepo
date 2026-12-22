import { useCallback, useState } from 'react';

interface UseStateWithHistoryOptions<T> {
  /**
   * Maximum number of history entries to store.
   * @default 10
   */
  capacity?: number;

  /**
   * Initial history entries.
   * @default []
   */
  initialHistory?: T[];
}

interface StateWithHistoryResult<T> {
  /** Current state value. */
  state: T;

  /** All history entries. */
  history: T[];

  /** Index of the current state in history. */
  currentIndex: number;

  /** Set state and add to history. */
  setState: (value: T | ((prev: T) => T)) => void;

  /** Go back to the previous state in history. */
  undo: () => void;

  /** Go forward to the next state in history. */
  redo: () => void;

  /** Whether there's a previous state to go back to. */
  canUndo: boolean;

  /** Whether there's a next state to go forward to. */
  canRedo: boolean;

  /** Go to a specific point in history by index. */
  goTo: (index: number) => void;

  /** Clear all history except current state. */
  clearHistory: () => void;
}

/**
 * A hook that provides state management with history tracking for undo/redo functionality.
 *
 * @param initialState - The initial state value.
 * @param options - Configuration options for history management.
 * @returns An object containing the current state, history, and methods to navigate through history.
 *
 * @example
 * ```tsx
 * const {
 *   state,
 *   setState,
 *   undo,
 *   redo,
 *   canUndo,
 *   canRedo
 * } = useStateWithHistory({ count: 0 });
 *
 * // Update state
 * setState({ count: state.count + 1 });
 *
 * // Undo last action if possible
 * if (canUndo) undo();
 *
 * // Redo last undone action if possible
 * if (canRedo) redo();
 * ```
 */
export function useStateWithHistory<T>(
  initialState: T,
  options: UseStateWithHistoryOptions<T> = {},
): StateWithHistoryResult<T> {
  const { capacity = 10, initialHistory = [] } = options;

  const [{ history, currentIndex }, setTimeline] = useState<Timeline<T>>(() => {
    const initialEntries = [
      ...(initialHistory.length > 0 ? initialHistory.slice(-capacity) : []),
      initialState,
    ];
    return { history: initialEntries, currentIndex: initialEntries.length - 1 };
  });

  // The current state is always the history entry at the current index
  const state = history[currentIndex];

  const setState = useCallback(
    (value: T | ((prev: T) => T)) => {
      // A functional update reads the state of the render this setter comes from
      const newState = isUpdater(value) ? value(state) : value;
      setTimeline((timeline) => withNewState(timeline, newState, capacity));
    },
    [state, capacity],
  );

  const undo = useCallback(() => {
    setTimeline((timeline) => withCurrentIndex(timeline, timeline.currentIndex - 1));
  }, []);

  const redo = useCallback(() => {
    setTimeline((timeline) => withCurrentIndex(timeline, timeline.currentIndex + 1));
  }, []);

  const goTo = useCallback((index: number) => {
    setTimeline((timeline) => withCurrentIndex(timeline, index));
  }, []);

  const clearHistory = useCallback(() => {
    setTimeline(({ history, currentIndex }) => ({
      history: [history[currentIndex]],
      currentIndex: 0,
    }));
  }, []);

  return {
    state,
    history,
    currentIndex,
    setState,
    undo,
    redo,
    canUndo: currentIndex > 0,
    canRedo: currentIndex < history.length - 1,
    goTo,
    clearHistory,
  };
}

/** History entries together with the index of the current one. */
type Timeline<T> = {
  readonly history: T[];
  readonly currentIndex: number;
};

function isUpdater<T>(value: T | ((prev: T) => T)): value is (prev: T) => T {
  return typeof value === 'function';
}

/**
 * Appends a state after the current entry, dropping the entries that could be redone and the
 * oldest entries beyond the capacity.
 *
 * @param timeline - The current timeline.
 * @param newState - The state to append.
 * @param capacity - Maximum number of history entries.
 * @returns The timeline with the new state as its current, last entry.
 */
function withNewState<T>(timeline: Timeline<T>, newState: T, capacity: number): Timeline<T> {
  const entries = [...timeline.history.slice(0, timeline.currentIndex + 1), newState];
  const history = entries.length > capacity ? entries.slice(-capacity) : entries;
  return { history, currentIndex: history.length - 1 };
}

/**
 * Moves the current entry to the given index.
 *
 * @param timeline - The current timeline.
 * @param index - Index of the new current entry.
 * @returns The timeline at the given index, or the same timeline when the index is out of range
 *   or already current.
 */
function withCurrentIndex<T>(timeline: Timeline<T>, index: number): Timeline<T> {
  if (index < 0 || index >= timeline.history.length || index === timeline.currentIndex) {
    return timeline;
  }
  return { ...timeline, currentIndex: index };
}
