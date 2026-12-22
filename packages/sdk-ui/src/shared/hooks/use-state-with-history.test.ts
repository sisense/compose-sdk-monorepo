import { act, renderHook } from '@testing-library/react';

import { useStateWithHistory } from './use-state-with-history.js';

describe('useStateWithHistory', () => {
  it('should initialize with the provided initial state', () => {
    const { result } = renderHook(() => useStateWithHistory(42));

    expect(result.current.state).toBe(42);
    expect(result.current.history).toEqual([42]);
    expect(result.current.currentIndex).toBe(0);
    expect(result.current.canUndo).toBe(false);
    expect(result.current.canRedo).toBe(false);
  });

  it('should initialize with provided initial history', () => {
    const initialHistory = [1, 2, 3];
    const { result } = renderHook(() => useStateWithHistory(4, { initialHistory }));

    expect(result.current.history).toEqual([1, 2, 3, 4]);
    expect(result.current.currentIndex).toBe(3);
  });

  it('should respect capacity limit', () => {
    const { result } = renderHook(() => useStateWithHistory(1, { capacity: 3 }));

    act(() => {
      result.current.setState(2);
      result.current.setState(3);
      result.current.setState(4);
      result.current.setState(5);
    });

    expect(result.current.history).toEqual([3, 4, 5]);
    expect(result.current.history.length).toBe(3);
  });

  it('should update state and add to history', () => {
    const { result } = renderHook(() => useStateWithHistory(1));

    act(() => {
      result.current.setState(2);
    });

    expect(result.current.state).toBe(2);
    expect(result.current.history).toEqual([1, 2]);
    expect(result.current.currentIndex).toBe(1);
    expect(result.current.canUndo).toBe(true);
    expect(result.current.canRedo).toBe(false);
  });

  it('should support functional updates', () => {
    const { result } = renderHook(() => useStateWithHistory({ count: 1 }));

    act(() => {
      result.current.setState((prev) => ({ count: prev.count + 1 }));
    });

    expect(result.current.state).toEqual({ count: 2 });
  });

  it('should handle undo operation', () => {
    const { result } = renderHook(() => useStateWithHistory(1));

    act(() => {
      result.current.setState(2);
      result.current.setState(3);
      result.current.undo();
    });

    expect(result.current.state).toBe(2);
    expect(result.current.currentIndex).toBe(1);
    expect(result.current.canUndo).toBe(true);
    expect(result.current.canRedo).toBe(true);
  });

  it('should handle redo operation', () => {
    const { result } = renderHook(() => useStateWithHistory(1));

    act(() => {
      result.current.setState(2);
      result.current.setState(3);
      result.current.undo();
      result.current.redo();
    });

    expect(result.current.state).toBe(3);
    expect(result.current.currentIndex).toBe(2);
    expect(result.current.canUndo).toBe(true);
    expect(result.current.canRedo).toBe(false);
  });

  it('should handle goTo operation', () => {
    const { result } = renderHook(() => useStateWithHistory(1));

    act(() => {
      result.current.setState(2);
      result.current.setState(3);
      result.current.goTo(1);
    });

    expect(result.current.state).toBe(2);
    expect(result.current.currentIndex).toBe(1);
  });

  it('should not allow goTo with invalid index', () => {
    const { result } = renderHook(() => useStateWithHistory(1));

    act(() => {
      result.current.setState(2);
      result.current.goTo(-1); // Invalid index
      result.current.goTo(2); // Invalid index
    });

    expect(result.current.state).toBe(2);
    expect(result.current.currentIndex).toBe(1);
  });

  it('should clear history except current state', () => {
    const { result } = renderHook(() => useStateWithHistory(1));

    act(() => {
      result.current.setState(2);
      result.current.setState(3);
      result.current.clearHistory();
    });

    expect(result.current.history).toEqual([3]);
    expect(result.current.currentIndex).toBe(0);
    expect(result.current.canUndo).toBe(false);
    expect(result.current.canRedo).toBe(false);
  });

  it('should handle complex objects in state', () => {
    const initialState = { name: 'John', age: 30 };
    const { result } = renderHook(() => useStateWithHistory(initialState));

    act(() => {
      result.current.setState({ name: 'Jane', age: 31 });
    });

    expect(result.current.state).toEqual({ name: 'Jane', age: 31 });
    expect(result.current.history).toEqual([
      { name: 'John', age: 30 },
      { name: 'Jane', age: 31 },
    ]);
  });
  it('should replace the redo branch when a new state is set after undo', () => {
    const { result } = renderHook(() => useStateWithHistory(1));

    act(() => {
      result.current.setState(2);
      result.current.setState(3);
      result.current.undo();
      result.current.undo();
    });
    act(() => {
      result.current.setState(4);
    });

    expect(result.current.history).toEqual([1, 4]);
    expect(result.current.state).toBe(4);
    expect(result.current.currentIndex).toBe(1);
    expect(result.current.canUndo).toBe(true);
    expect(result.current.canRedo).toBe(false);
  });

  it('should keep the newest initial history entries within the capacity', () => {
    const { result } = renderHook(() =>
      useStateWithHistory(5, { initialHistory: [1, 2, 3, 4], capacity: 2 }),
    );

    expect(result.current.history).toEqual([3, 4, 5]);
    expect(result.current.currentIndex).toBe(2);
    expect(result.current.canUndo).toBe(true);
    expect(result.current.canRedo).toBe(false);

    act(() => {
      result.current.setState(6);
    });
    expect(result.current.history).toEqual([5, 6]);
    expect(result.current.currentIndex).toBe(1);
  });

  it('should reset to a state with a fresh history when setState is followed by clearHistory', () => {
    const { result } = renderHook(() => useStateWithHistory('a'));

    act(() => {
      result.current.setState('b');
      result.current.setState('c');
    });
    act(() => {
      result.current.setState('initial');
      result.current.clearHistory();
    });

    expect(result.current.state).toBe('initial');
    expect(result.current.history).toEqual(['initial']);
    expect(result.current.currentIndex).toBe(0);
    expect(result.current.canUndo).toBe(false);
    expect(result.current.canRedo).toBe(false);
  });

  it('should keep the state reached by undo when the history is cleared', () => {
    const { result } = renderHook(() => useStateWithHistory(1));

    act(() => {
      result.current.setState(2);
      result.current.setState(3);
      result.current.undo();
      result.current.clearHistory();
    });

    expect(result.current.state).toBe(2);
    expect(result.current.history).toEqual([2]);
    expect(result.current.canRedo).toBe(false);

    act(() => {
      result.current.redo();
      result.current.undo();
    });
    expect(result.current.state).toBe(2);
  });

  it('should apply functional updates to the state of the render the setter came from', () => {
    const { result } = renderHook(() => useStateWithHistory(1));

    act(() => {
      result.current.setState((prev) => prev + 1);
      result.current.setState((prev) => prev + 1);
    });

    expect(result.current.state).toBe(2);
    expect(result.current.history).toEqual([1, 2, 2]);

    act(() => {
      result.current.setState((prev) => prev * 10);
    });
    expect(result.current.state).toBe(20);
  });

  it('should ignore goTo the current index and out-of-range undo and redo', () => {
    const { result } = renderHook(() => useStateWithHistory(1));

    act(() => {
      result.current.undo();
      result.current.redo();
      result.current.setState(2);
      result.current.goTo(1);
      result.current.redo();
    });

    expect(result.current.history).toEqual([1, 2]);
    expect(result.current.state).toBe(2);
    expect(result.current.currentIndex).toBe(1);

    act(() => {
      result.current.goTo(0);
    });
    expect(result.current.state).toBe(1);
    expect(result.current.canUndo).toBe(false);
    expect(result.current.canRedo).toBe(true);
  });

  it('should keep the navigation callbacks stable and renew setState only when the state changes', () => {
    const { result, rerender } = renderHook(() => useStateWithHistory(1));
    const first = result.current;

    rerender();
    expect(result.current.setState).toBe(first.setState);
    expect(result.current.undo).toBe(first.undo);

    act(() => {
      result.current.setState(2);
    });
    expect(result.current.setState).not.toBe(first.setState);
    expect(result.current.undo).toBe(first.undo);
    expect(result.current.redo).toBe(first.redo);
    expect(result.current.goTo).toBe(first.goTo);
    expect(result.current.clearHistory).toBe(first.clearHistory);
  });
  it('should keep the first initial state when given a new initial object on every render', () => {
    const { result, rerender } = renderHook(({ count }) => useStateWithHistory({ count }), {
      initialProps: { count: 1 },
    });
    const initial = result.current.state;

    rerender({ count: 1 });
    rerender({ count: 2 });

    expect(result.current.state).toBe(initial);
    expect(result.current.history).toEqual([{ count: 1 }]);
  });
});
