import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { MIN_LOADER_MS, useHeldLoading } from './use-held-loading';

describe('useHeldLoading', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('holds the loader for at least 400 ms', () => {
    expect(MIN_LOADER_MS).toBe(400);
  });

  it('shows nothing when nothing loads', () => {
    const { result } = renderHook(() => useHeldLoading(false));

    expect(result.current).toBe(false);
  });

  it('holds the loader for its minimum when the answer comes at once', () => {
    const { result, rerender } = renderHook(({ loading }) => useHeldLoading(loading), {
      initialProps: { loading: true },
    });

    act(() => vi.advanceTimersByTime(50));
    rerender({ loading: false });
    expect(result.current).toBe(true);

    act(() => vi.advanceTimersByTime(MIN_LOADER_MS - 60));
    expect(result.current).toBe(true);
    act(() => vi.advanceTimersByTime(20));
    expect(result.current).toBe(false);
  });

  it('lets the loader go at once when it has already shown long enough', () => {
    const { result, rerender } = renderHook(({ loading }) => useHeldLoading(loading), {
      initialProps: { loading: true },
    });

    act(() => vi.advanceTimersByTime(MIN_LOADER_MS + 100));
    rerender({ loading: false });
    // Released on the next tick, with nothing left to wait for.
    act(() => vi.advanceTimersByTime(0));

    expect(result.current).toBe(false);
  });

  it('holds it again for a load that starts after the last one ended', () => {
    const { result, rerender } = renderHook(({ loading }) => useHeldLoading(loading), {
      initialProps: { loading: true },
    });
    rerender({ loading: false });
    act(() => vi.advanceTimersByTime(MIN_LOADER_MS));
    expect(result.current).toBe(false);

    // The next load, after the first one's loader went, gets a whole minimum of its own.
    rerender({ loading: true });
    act(() => vi.advanceTimersByTime(10));
    rerender({ loading: false });
    act(() => vi.advanceTimersByTime(MIN_LOADER_MS - 20));
    expect(result.current).toBe(true);
    act(() => vi.advanceTimersByTime(20));
    expect(result.current).toBe(false);
  });

  it('counts the minimum from when the loader showed, not from a load that starts while it is up', () => {
    const { result, rerender } = renderHook(({ loading }) => useHeldLoading(loading), {
      initialProps: { loading: true },
    });
    act(() => vi.advanceTimersByTime(50));
    rerender({ loading: false });
    act(() => vi.advanceTimersByTime(340));

    // Another load starts while the loader is still up, and its answer comes 60 ms later, when the
    // loader has shown for longer than its minimum: it goes at once.
    rerender({ loading: true });
    act(() => vi.advanceTimersByTime(60));
    rerender({ loading: false });
    act(() => vi.advanceTimersByTime(0));

    expect(result.current).toBe(false);
  });

  it('keeps to its minimum when the system clock is set back', () => {
    const { result, rerender } = renderHook(({ loading }) => useHeldLoading(loading), {
      initialProps: { loading: true },
    });
    act(() => vi.advanceTimersByTime(50));

    // The system time goes back a minute; the loader still goes when its minimum is up, not
    // before and not a minute later.
    vi.setSystemTime(Date.now() - 60_000);
    rerender({ loading: false });
    act(() => vi.advanceTimersByTime(MIN_LOADER_MS - 51));
    expect(result.current).toBe(true);
    act(() => vi.advanceTimersByTime(1));

    expect(result.current).toBe(false);
  });
});
