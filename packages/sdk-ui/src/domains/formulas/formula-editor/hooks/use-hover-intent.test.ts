import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { HOVER_OPEN_DELAY, useHoverIntent } from './use-hover-intent';

describe('useHoverIntent', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('opens the first card once the pointer has rested, and the next one at once while it is up', () => {
    const { result } = renderHook(() => useHoverIntent<string>());

    act(() => result.current.open('AVG'));
    expect(result.current.hovered).toBeNull();
    act(() => vi.advanceTimersByTime(HOVER_OPEN_DELAY));
    expect(result.current.hovered).toBe('AVG');

    act(() => result.current.open('SUM'));
    expect(result.current.hovered).toBe('SUM');
  });
});
