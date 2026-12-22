import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useScrollerLocationSave } from './use-scroller-location-save';

const { patchWidgetInDashboard, restApi } = vi.hoisted(() => {
  const patchWidgetInDashboard = vi.fn().mockResolvedValue(undefined);
  // The same client on every render, as the real provider gives
  return { patchWidgetInDashboard, restApi: { patchWidgetInDashboard } };
});

vi.mock('@/infra/api/rest-api', () => ({
  useRestApi: () => ({
    restApi,
    isReady: true,
  }),
}));

describe('useScrollerLocationSave', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    patchWidgetInDashboard.mockClear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('debounces patchWidgetInDashboard calls', () => {
    const { result } = renderHook(() => useScrollerLocationSave('dash-1', 'w-a'));

    act(() => {
      result.current(0, 1);
      result.current(2, 3);
    });

    expect(patchWidgetInDashboard).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(500);
    });

    expect(patchWidgetInDashboard).toHaveBeenCalledTimes(1);
    expect(patchWidgetInDashboard).toHaveBeenCalledWith('dash-1', 'w-a', {
      options: { previousScrollerLocation: { min: 2, max: 3 } },
    });
  });

  it('merges currentOptions into the patch so other option fields are preserved', () => {
    const currentOptions = {
      dashboardFiltersMode: 'select' as const,
      selector: true,
      triggersDomready: true,
      autoUpdateOnEveryChange: true,
      drillToAnywhere: true,
    };
    const { result } = renderHook(() => useScrollerLocationSave('dash-1', 'w-a', currentOptions));

    act(() => {
      result.current(10, 90);
    });

    act(() => {
      vi.advanceTimersByTime(500);
    });

    expect(patchWidgetInDashboard).toHaveBeenCalledWith('dash-1', 'w-a', {
      options: {
        ...currentOptions,
        previousScrollerLocation: { min: 10, max: 90 },
      },
    });
  });

  it('cancels pending save on unmount', () => {
    const { result, unmount } = renderHook(() => useScrollerLocationSave('dash-1', 'w-a'));

    act(() => {
      result.current(5, 95);
    });

    unmount();

    act(() => {
      vi.advanceTimersByTime(500);
    });

    expect(patchWidgetInDashboard).not.toHaveBeenCalled();
  });

  it('sends the options of the latest render, read when the save fires', () => {
    type Options = Parameters<typeof useScrollerLocationSave>[2];
    const { result, rerender } = renderHook(
      ({ options }: { options: Options }) => useScrollerLocationSave('dash-1', 'w-a', options),
      { initialProps: { options: { dashboardFiltersMode: 'select', selector: false } } },
    );
    const save = result.current;

    act(() => {
      save(10, 90);
    });
    rerender({ options: { dashboardFiltersMode: 'select', selector: true } });

    // The options changed while the save was pending: the save is kept and the function too
    expect(result.current).toBe(save);
    act(() => {
      vi.advanceTimersByTime(500);
    });

    expect(patchWidgetInDashboard).toHaveBeenCalledTimes(1);
    expect(patchWidgetInDashboard).toHaveBeenCalledWith('dash-1', 'w-a', {
      options: {
        dashboardFiltersMode: 'select',
        selector: true,
        previousScrollerLocation: { min: 10, max: 90 },
      },
    });
  });

  it('returns a new function, cancelling the pending save, when the widget changes', () => {
    const { result, rerender } = renderHook(
      ({ widgetOid }: { widgetOid: string }) => useScrollerLocationSave('dash-1', widgetOid),
      { initialProps: { widgetOid: 'w-a' } },
    );
    const save = result.current;

    act(() => {
      save(10, 90);
    });
    rerender({ widgetOid: 'w-b' });

    expect(result.current).not.toBe(save);
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(patchWidgetInDashboard).not.toHaveBeenCalled();
  });
});
