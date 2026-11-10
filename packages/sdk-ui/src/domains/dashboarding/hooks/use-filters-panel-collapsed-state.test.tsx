import { act, renderHook } from '@testing-library/react';
import type { MockInstance } from 'vitest';

import {
  LS_KEY_FILTERS_PANEL_COLLAPSED,
  useFiltersPanelCollapsedState,
} from './use-filters-panel-collapsed-state.js';

describe('useFiltersPanelCollapsedState', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('returns initial state as false when no initialState is provided', () => {
    const { result } = renderHook(() => useFiltersPanelCollapsedState());
    const [isCollapsed] = result.current;
    expect(isCollapsed).toBe(false);
  });

  it('returns initial state as true when initialState is true', () => {
    const { result } = renderHook(() => useFiltersPanelCollapsedState(true));
    const [isCollapsed] = result.current;
    expect(isCollapsed).toBe(true);
  });

  it('updates state without storing in localStorage when shouldStoreInLS is false', () => {
    const { result } = renderHook(() => useFiltersPanelCollapsedState(false, false));
    const [, setCollapsed] = result.current;

    act(() => {
      setCollapsed(true);
    });

    expect(result.current[0]).toBe(true);
    expect(localStorage.getItem(LS_KEY_FILTERS_PANEL_COLLAPSED)).toBeNull();
  });

  it('stores state in localStorage when shouldStoreInLS is true', () => {
    const { result } = renderHook(() => useFiltersPanelCollapsedState(false, true));
    const [, setCollapsed] = result.current;

    act(() => {
      setCollapsed(true);
    });

    expect(result.current[0]).toBe(true);
    expect(localStorage.getItem(LS_KEY_FILTERS_PANEL_COLLAPSED)).toBe('true');
  });

  it('retrieves initial state from localStorage if available and shouldStoreInLS is true', () => {
    localStorage.setItem(LS_KEY_FILTERS_PANEL_COLLAPSED, 'true');
    const { result } = renderHook(() => useFiltersPanelCollapsedState(false, true));
    const [isCollapsed] = result.current;

    expect(isCollapsed).toBe(true);
  });

  it('uses provided initial state if localStorage is empty and shouldStoreInLS is true', () => {
    const { result } = renderHook(() => useFiltersPanelCollapsedState(true, true));
    const [isCollapsed] = result.current;

    expect(isCollapsed).toBe(true);
  });

  it('clears stored state when set to false with shouldStoreInLS true', () => {
    localStorage.setItem(LS_KEY_FILTERS_PANEL_COLLAPSED, 'true');
    const { result } = renderHook(() => useFiltersPanelCollapsedState(false, true));
    const [, setCollapsed] = result.current;

    act(() => {
      setCollapsed(false);
    });

    expect(result.current[0]).toBe(false);
    expect(localStorage.getItem(LS_KEY_FILTERS_PANEL_COLLAPSED)).toBe('false');
  });

  describe('when localStorage is blocked', () => {
    let localStorageGetter: MockInstance<() => Storage>;
    let consoleWarn: MockInstance<typeof console.warn>;

    beforeEach(() => {
      // Mirrors an iframe sandboxed without `allow-same-origin`: any access to `window.localStorage` throws.
      localStorageGetter = vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
        throw new DOMException('The document is sandboxed', 'SecurityError');
      });
      consoleWarn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    });

    afterEach(() => {
      localStorageGetter.mockRestore();
      consoleWarn.mockRestore();
    });

    it('does not touch storage when persistence is off', () => {
      const { result } = renderHook(() => useFiltersPanelCollapsedState(true, false));

      act(() => {
        result.current[1](false);
      });

      expect(result.current[0]).toBe(false);
      expect(localStorageGetter).not.toHaveBeenCalled();
    });

    it.each([false, true])(
      'falls back to initialState %s and keeps updating when persistence is on',
      (initialState) => {
        const { result } = renderHook(() => useFiltersPanelCollapsedState(initialState, true));

        expect(result.current[0]).toBe(initialState);

        act(() => {
          result.current[1](!initialState);
        });

        expect(result.current[0]).toBe(!initialState);
      },
    );
  });

  it('reads the stored state and keeps updating when localStorage is full', () => {
    localStorage.setItem(LS_KEY_FILTERS_PANEL_COLLAPSED, 'true');
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('The quota has been exceeded', 'QuotaExceededError');
    });
    const consoleWarn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    try {
      const { result } = renderHook(() => useFiltersPanelCollapsedState(false, true));

      expect(result.current[0]).toBe(true);

      act(() => {
        result.current[1](false);
      });

      expect(result.current[0]).toBe(false);
      expect(setItem).toHaveBeenCalledWith(LS_KEY_FILTERS_PANEL_COLLAPSED, 'false');
      expect(localStorage.getItem(LS_KEY_FILTERS_PANEL_COLLAPSED)).toBe('true');
    } finally {
      setItem.mockRestore();
      consoleWarn.mockRestore();
    }
  });
});
