import { EVENT_FIRST_PAGE_RENDERED, EVENT_QUERY_START, PivotBuilder } from '@sisense/sdk-pivot-ui';
import { renderHook } from '@testing-library/react';

import { usePivotOnReady } from './use-pivot-on-ready';

type Listener = (...args: unknown[]) => void;

class MockPivotBuilder extends PivotBuilder {
  listeners: Record<string, Listener[]> = {};

  on(event: string, callback: Listener) {
    this.listeners[event] = [...(this.listeners[event] ?? []), callback];
  }

  off(event: string, callback: Listener) {
    this.listeners[event] = (this.listeners[event] ?? []).filter((cb) => cb !== callback);
  }

  trigger(event: string) {
    (this.listeners[event] ?? []).forEach((callback) => callback());
  }
}

describe('usePivotOnReady', () => {
  let pivotBuilder: MockPivotBuilder;

  beforeEach(() => {
    pivotBuilder = new MockPivotBuilder();
  });

  it('fires once when the first page is drawn', () => {
    const onReady = vi.fn();
    renderHook(() => usePivotOnReady({ pivotBuilder, isNoResults: false, onReady }));

    pivotBuilder.trigger(EVENT_QUERY_START);
    expect(onReady).not.toHaveBeenCalled();

    pivotBuilder.trigger(EVENT_FIRST_PAGE_RENDERED);
    pivotBuilder.trigger(EVENT_FIRST_PAGE_RENDERED);
    expect(onReady).toHaveBeenCalledTimes(1);
  });

  it('fires again after a new query is drawn', () => {
    const onReady = vi.fn();
    renderHook(() => usePivotOnReady({ pivotBuilder, isNoResults: false, onReady }));

    pivotBuilder.trigger(EVENT_QUERY_START);
    pivotBuilder.trigger(EVENT_FIRST_PAGE_RENDERED);
    pivotBuilder.trigger(EVENT_QUERY_START);
    pivotBuilder.trigger(EVENT_FIRST_PAGE_RENDERED);

    expect(onReady).toHaveBeenCalledTimes(2);
  });

  it('fires when an empty result shows the no-results overlay', () => {
    const onReady = vi.fn();
    const { rerender } = renderHook(
      ({ isNoResults }) => usePivotOnReady({ pivotBuilder, isNoResults, onReady }),
      { initialProps: { isNoResults: false } },
    );

    pivotBuilder.trigger(EVENT_QUERY_START);
    rerender({ isNoResults: true });

    expect(onReady).toHaveBeenCalledTimes(1);
  });

  it('does not fire twice when an empty result also draws a page', () => {
    const onReady = vi.fn();
    const { rerender } = renderHook(
      ({ isNoResults }) => usePivotOnReady({ pivotBuilder, isNoResults, onReady }),
      { initialProps: { isNoResults: false } },
    );

    pivotBuilder.trigger(EVENT_QUERY_START);
    rerender({ isNoResults: true });
    pivotBuilder.trigger(EVENT_FIRST_PAGE_RENDERED);

    expect(onReady).toHaveBeenCalledTimes(1);
  });

  it('calls the latest callback without firing again for a new identity', () => {
    const first = vi.fn();
    const second = vi.fn();
    const { rerender } = renderHook(
      ({ onReady }) => usePivotOnReady({ pivotBuilder, isNoResults: false, onReady }),
      { initialProps: { onReady: first } },
    );

    rerender({ onReady: second });
    pivotBuilder.trigger(EVENT_QUERY_START);
    pivotBuilder.trigger(EVENT_FIRST_PAGE_RENDERED);

    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });

  it('does not fire a callback that replaces the old one after its cycle until the next query', () => {
    const first = vi.fn();
    const second = vi.fn();
    const { rerender } = renderHook(
      ({ onReady }) => usePivotOnReady({ pivotBuilder, isNoResults: false, onReady }),
      { initialProps: { onReady: first } },
    );
    pivotBuilder.trigger(EVENT_QUERY_START);
    pivotBuilder.trigger(EVENT_FIRST_PAGE_RENDERED);

    rerender({ onReady: second });
    pivotBuilder.trigger(EVENT_FIRST_PAGE_RENDERED);
    expect(second).not.toHaveBeenCalled();

    pivotBuilder.trigger(EVENT_QUERY_START);
    pivotBuilder.trigger(EVENT_FIRST_PAGE_RENDERED);
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(1);
  });

  it('stops listening on unmount', () => {
    const onReady = vi.fn();
    const { unmount } = renderHook(() =>
      usePivotOnReady({ pivotBuilder, isNoResults: false, onReady }),
    );

    unmount();
    pivotBuilder.trigger(EVENT_FIRST_PAGE_RENDERED);

    expect(onReady).not.toHaveBeenCalled();
    expect(pivotBuilder.listeners[EVENT_FIRST_PAGE_RENDERED]).toEqual([]);
  });
});
