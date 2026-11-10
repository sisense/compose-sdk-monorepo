import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { DashboardPersistenceManager } from '@/domains/dashboarding/persistence/types';
import type { CustomWidgetChangeEvent } from '@/domains/widgets/change-events';
import type { VisualizationStateUpdate } from '@/infra/plugins/widget-plugins/types';

import { useWidgetUpdatesPersistence } from './use-widget-updates-persistence';

function makePersistence(): DashboardPersistenceManager {
  return {
    addWidget: vi.fn(),
    updateWidget: vi.fn().mockResolvedValue(undefined),
  };
}

function makeWidget(id: string, navigatorEnabled = true) {
  return {
    id,
    widgetType: 'chart' as const,
    styleOptions: navigatorEnabled ? { navigator: { enabled: true } } : {},
  } as never;
}

function makeTableWidget(id: string, resizable = true) {
  return {
    id,
    widgetType: 'chart' as const,
    chartType: 'table' as const,
    styleOptions: resizable ? {} : { columns: { resizable: false } },
  } as never;
}

function makeAutoWidthTableWidget(id: string) {
  return {
    id,
    widgetType: 'chart' as const,
    chartType: 'table' as const,
    styleOptions: { columns: { width: 'auto' as const, resizable: true } },
  } as never;
}

function makeCustomWidget(
  id: string,
  customOptions: Record<string, unknown> = {},
  styleOptions: Record<string, unknown> = {},
) {
  return {
    id,
    widgetType: 'custom' as const,
    customWidgetType: 'my-plugin',
    dataOptions: {},
    customOptions,
    styleOptions,
  } as never;
}

describe('useWidgetUpdatesPersistence', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('injects onScrollerChange that emits a scrollerLocation update', () => {
    const persistence = makePersistence();
    const setWidgets = vi.fn();
    const widgets = [makeWidget('w-a')];

    const { result } = renderHook(() =>
      useWidgetUpdatesPersistence(widgets, setWidgets, persistence),
    );
    const wiredNavigator = (
      result.current.widgets[0] as never as {
        styleOptions: { navigator: { onScrollerChange: (min: number, max: number) => void } };
      }
    ).styleOptions.navigator;
    expect(typeof wiredNavigator.onScrollerChange).toBe('function');

    act(() => {
      wiredNavigator.onScrollerChange(10, 90);
    });

    expect(setWidgets).toHaveBeenCalled();
    expect(persistence.updateWidget).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(500);
    });

    expect(persistence.updateWidget).toHaveBeenCalledWith('w-a', {
      styleOptions: { navigator: { scrollerLocation: { min: 10, max: 90 } } },
    });
  });

  it('coalesces with last-write-wins inside the debounce window', () => {
    const persistence = makePersistence();
    const setWidgets = vi.fn();
    const widgets = [makeWidget('w-a')];

    const { result } = renderHook(() =>
      useWidgetUpdatesPersistence(widgets, setWidgets, persistence),
    );
    const nav = (
      result.current.widgets[0] as never as {
        styleOptions: { navigator: { onScrollerChange: (min: number, max: number) => void } };
      }
    ).styleOptions.navigator;

    act(() => {
      nav.onScrollerChange(0, 100);
      nav.onScrollerChange(20, 80);
      nav.onScrollerChange(30, 70);
    });

    act(() => {
      vi.advanceTimersByTime(500);
    });

    expect(persistence.updateWidget).toHaveBeenCalledTimes(1);
    expect(persistence.updateWidget).toHaveBeenCalledWith('w-a', {
      styleOptions: { navigator: { scrollerLocation: { min: 30, max: 70 } } },
    });
  });

  it('debounces independently per widget', () => {
    const persistence = makePersistence();
    const setWidgets = vi.fn();
    const widgets = [makeWidget('w-a'), makeWidget('w-b')];

    const { result } = renderHook(() =>
      useWidgetUpdatesPersistence(widgets, setWidgets, persistence),
    );
    const getNav = (index: number) =>
      (
        result.current.widgets[index] as never as {
          styleOptions: { navigator: { onScrollerChange: (min: number, max: number) => void } };
        }
      ).styleOptions.navigator;

    act(() => {
      getNav(0).onScrollerChange(0, 50);
      getNav(1).onScrollerChange(10, 90);
    });

    act(() => {
      vi.advanceTimersByTime(500);
    });

    expect(persistence.updateWidget).toHaveBeenCalledTimes(2);
    expect(persistence.updateWidget).toHaveBeenCalledWith('w-a', {
      styleOptions: { navigator: { scrollerLocation: { min: 0, max: 50 } } },
    });
    expect(persistence.updateWidget).toHaveBeenCalledWith('w-b', {
      styleOptions: { navigator: { scrollerLocation: { min: 10, max: 90 } } },
    });
  });

  it('cancels pending debouncers on unmount', () => {
    const persistence = makePersistence();
    const setWidgets = vi.fn();
    const widgets = [makeWidget('w-a')];

    const { result, unmount } = renderHook(() =>
      useWidgetUpdatesPersistence(widgets, setWidgets, persistence),
    );
    const nav = (
      result.current.widgets[0] as never as {
        styleOptions: { navigator: { onScrollerChange: (min: number, max: number) => void } };
      }
    ).styleOptions.navigator;

    act(() => {
      nav.onScrollerChange(5, 95);
    });

    unmount();

    act(() => {
      vi.advanceTimersByTime(500);
    });

    expect(persistence.updateWidget).not.toHaveBeenCalled();
  });

  it('still applies optimistic updates when persistence is undefined', () => {
    const setWidgets = vi.fn();
    const widgets = [makeWidget('w-a')];

    const { result } = renderHook(() =>
      useWidgetUpdatesPersistence(widgets, setWidgets, undefined),
    );

    act(() => {
      (
        result.current.widgets[0] as never as {
          styleOptions: { navigator: { onScrollerChange: (min: number, max: number) => void } };
        }
      ).styleOptions.navigator.onScrollerChange(5, 95);
    });

    expect(setWidgets).toHaveBeenCalled();
  });

  it('injects onColumnsResize that emits a columns.widths update for table widgets', () => {
    const persistence = makePersistence();
    const setWidgets = vi.fn();
    const widgets = [makeTableWidget('table-a')];

    const { result } = renderHook(() =>
      useWidgetUpdatesPersistence(widgets, setWidgets, persistence),
    );
    const columns = (
      result.current.widgets[0] as never as {
        styleOptions: { columns: { onColumnsResize: (widths: number[]) => void } };
      }
    ).styleOptions.columns;
    expect(typeof columns.onColumnsResize).toBe('function');

    act(() => {
      columns.onColumnsResize([120, 200]);
    });

    expect(setWidgets).toHaveBeenCalled();
    expect(persistence.updateWidget).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(500);
    });

    expect(persistence.updateWidget).toHaveBeenCalledWith('table-a', {
      styleOptions: { columns: { widths: [120, 200] } },
    });
  });

  it('does not inject onColumnsResize when resizable is explicitly false', () => {
    const widgets = [makeTableWidget('table-a', false)];

    const { result } = renderHook(() =>
      useWidgetUpdatesPersistence(widgets, vi.fn(), makePersistence()),
    );

    expect(
      (result.current.widgets[0] as { styleOptions?: { columns?: { onColumnsResize?: unknown } } })
        .styleOptions?.columns?.onColumnsResize,
    ).toBeUndefined();
  });

  it('does not inject onColumnsResize when columns width is auto', () => {
    const widgets = [makeAutoWidthTableWidget('table-a')];

    const { result } = renderHook(() =>
      useWidgetUpdatesPersistence(widgets, vi.fn(), makePersistence()),
    );

    expect(
      (result.current.widgets[0] as { styleOptions?: { columns?: { onColumnsResize?: unknown } } })
        .styleOptions?.columns?.onColumnsResize,
    ).toBeUndefined();
  });

  it('leaves an auto-width table widget untouched', () => {
    const widgets = [makeAutoWidthTableWidget('table-a')];

    const { result } = renderHook(() =>
      useWidgetUpdatesPersistence(widgets, vi.fn(), makePersistence()),
    );

    expect(result.current.widgets[0]).toBe(widgets[0]);
  });

  it('optimistically applies table column widths to local widget state', () => {
    let stored = [makeTableWidget('table-a')];
    const setWidgets = (updater: (prev: never[]) => never[]) => {
      stored = updater(stored);
    };

    const { result } = renderHook(() =>
      useWidgetUpdatesPersistence(stored, setWidgets as never, makePersistence()),
    );

    act(() => {
      (
        result.current.widgets[0] as never as {
          styleOptions: { columns: { onColumnsResize: (widths: number[]) => void } };
        }
      ).styleOptions.columns.onColumnsResize([150, 250]);
    });

    expect(
      (stored[0] as { styleOptions: { columns: { widths?: number[] } } }).styleOptions.columns
        .widths,
    ).toEqual([150, 250]);
  });

  it('leaves widgets without a navigator unchanged', () => {
    const widgets = [makeWidget('w-a', false)];
    const setWidgets = vi.fn();

    const { result } = renderHook(() =>
      useWidgetUpdatesPersistence(widgets, setWidgets, makePersistence()),
    );

    expect(result.current.widgets[0]).toEqual(widgets[0]);
  });

  describe('custom widgets', () => {
    const getOnChange = (widget: unknown) =>
      (widget as { onChange?: (event: CustomWidgetChangeEvent) => void }).onChange;

    /**
     * Emits plugin state updates as `visualizationState/changed` events, as CustomWidget does.
     * Throws when the hook did not inject an `onChange`, so tests fail loudly instead of no-op.
     */
    const getOnVisualizationUpdate = (widget: unknown) => {
      const onChange = getOnChange(widget);
      if (!onChange) throw new Error('Expected an injected onChange handler');
      return (update: VisualizationStateUpdate) =>
        onChange({ type: 'visualizationState/changed', payload: update });
    };

    it('forwards non-visualization events (e.g. title/changed) to the upstream onChange', () => {
      const persistence = makePersistence();
      const setWidgets = vi.fn();
      const upstreamOnChange = vi.fn();
      const widgets = [{ ...(makeCustomWidget('cw-a') as object), onChange: upstreamOnChange }];
      const event: CustomWidgetChangeEvent = { type: 'title/changed', payload: { title: 'T' } };

      const { result } = renderHook(() =>
        useWidgetUpdatesPersistence(widgets as never, setWidgets, persistence),
      );

      act(() => {
        getOnChange(result.current.widgets[0])?.(event);
        vi.advanceTimersByTime(500);
      });

      expect(upstreamOnChange).toHaveBeenCalledWith(event);
      expect(setWidgets).not.toHaveBeenCalled();
      expect(persistence.updateWidget).not.toHaveBeenCalled();
    });

    it('persists visualizationState/changed and forwards it to the upstream onChange', () => {
      const persistence = makePersistence();
      const setWidgets = vi.fn();
      const upstreamOnChange = vi.fn();
      const widgets = [{ ...(makeCustomWidget('cw-a') as object), onChange: upstreamOnChange }];

      const { result } = renderHook(() =>
        useWidgetUpdatesPersistence(widgets as never, setWidgets, persistence),
      );

      act(() => {
        getOnVisualizationUpdate(result.current.widgets[0])({ customOptions: { lastPage: 3 } });
        vi.advanceTimersByTime(500);
      });

      expect(upstreamOnChange).toHaveBeenCalledTimes(1);
      expect(upstreamOnChange).toHaveBeenCalledWith({
        type: 'visualizationState/changed',
        payload: { customOptions: { lastPage: 3 } },
      });
      expect(persistence.updateWidget).toHaveBeenCalledWith('cw-a', {
        customOptions: { lastPage: 3 },
      });
    });

    it('injects onChange that emits a customOptions update', () => {
      const persistence = makePersistence();
      const setWidgets = vi.fn();
      const widgets = [makeCustomWidget('cw-a', { lastPage: 0 })];

      const { result } = renderHook(() =>
        useWidgetUpdatesPersistence(widgets, setWidgets, persistence),
      );

      const onChange = getOnVisualizationUpdate(result.current.widgets[0]);
      expect(typeof onChange).toBe('function');

      act(() => {
        onChange({ customOptions: { lastPage: 3 } });
      });

      expect(setWidgets).toHaveBeenCalled();
      expect(persistence.updateWidget).not.toHaveBeenCalled();

      act(() => {
        vi.advanceTimersByTime(500);
      });

      expect(persistence.updateWidget).toHaveBeenCalledWith('cw-a', {
        customOptions: { lastPage: 3 },
      });
    });

    it('injects onChange that emits a styleOptions update', () => {
      const persistence = makePersistence();
      const setWidgets = vi.fn();
      const widgets = [makeCustomWidget('cw-a')];

      const { result } = renderHook(() =>
        useWidgetUpdatesPersistence(widgets, setWidgets, persistence),
      );

      act(() => {
        getOnVisualizationUpdate(result.current.widgets[0])({
          styleOptions: { rowsPerPage: 20 },
        });
      });

      expect(setWidgets).toHaveBeenCalled();

      act(() => {
        vi.advanceTimersByTime(500);
      });

      expect(persistence.updateWidget).toHaveBeenCalledWith('cw-a', {
        styleOptions: { rowsPerPage: 20 },
      });
    });

    it('persists visualizationState/changed for a plugin whose styleOptions include navigator', () => {
      const persistence = makePersistence();
      const setWidgets = vi.fn();
      const upstreamOnChange = vi.fn();
      const widgets = [
        {
          ...(makeCustomWidget('cw-a', {}, { navigator: { enabled: true } }) as object),
          onChange: upstreamOnChange,
        },
      ];

      const { result } = renderHook(() =>
        useWidgetUpdatesPersistence(widgets as never, setWidgets, persistence),
      );
      const wired = result.current.widgets[0] as {
        styleOptions: { navigator: { onScrollerChange?: unknown } };
      };

      expect(wired.styleOptions.navigator.onScrollerChange).toBeUndefined();

      act(() => {
        getOnVisualizationUpdate(wired)({ customOptions: { lastPage: 3 } });
        vi.advanceTimersByTime(500);
      });

      expect(upstreamOnChange).toHaveBeenCalledWith({
        type: 'visualizationState/changed',
        payload: { customOptions: { lastPage: 3 } },
      });
      expect(persistence.updateWidget).toHaveBeenCalledWith('cw-a', {
        customOptions: { lastPage: 3 },
      });
    });

    it('optimistically merges and persists a plugin-owned navigator styleOptions update', () => {
      const persistence = makePersistence();
      let stored = [makeCustomWidget('cw-a', {}, { navigator: { enabled: true, mode: 'a' } })];
      const setWidgets = vi.fn((updater: (prev: never[]) => never[]) => {
        stored = updater(stored);
      });

      const { result } = renderHook(() =>
        useWidgetUpdatesPersistence(stored, setWidgets as never, persistence),
      );

      act(() => {
        getOnVisualizationUpdate(result.current.widgets[0])({
          styleOptions: { navigator: { mode: 'b' } },
        });
      });

      expect((stored[0] as { styleOptions: unknown }).styleOptions).toEqual({
        navigator: { enabled: true, mode: 'b' },
      });

      act(() => {
        vi.advanceTimersByTime(500);
      });

      expect(persistence.updateWidget).toHaveBeenCalledWith('cw-a', {
        styleOptions: { navigator: { mode: 'b' } },
      });
    });

    it('merges styleOptions and customOptions emitted within the same debounce window', () => {
      const persistence = makePersistence();
      const setWidgets = vi.fn();
      const widgets = [makeCustomWidget('cw-a')];

      const { result } = renderHook(() =>
        useWidgetUpdatesPersistence(widgets, setWidgets, persistence),
      );

      // Emulates a plugin handler changing both fields in one tick (e.g. selecting
      // rows-per-page resets the page) — neither update must be dropped.
      act(() => {
        const onChange = getOnVisualizationUpdate(result.current.widgets[0]);
        onChange({ styleOptions: { rowsPerPage: 20 } });
        onChange({ customOptions: { lastOpenedPage: 0 } });
      });

      act(() => {
        vi.advanceTimersByTime(500);
      });

      expect(persistence.updateWidget).toHaveBeenCalledTimes(1);
      expect(persistence.updateWidget).toHaveBeenCalledWith('cw-a', {
        styleOptions: { rowsPerPage: 20 },
        customOptions: { lastOpenedPage: 0 },
      });
    });

    it('does not emit when the update is empty', () => {
      const persistence = makePersistence();
      const setWidgets = vi.fn();
      const widgets = [makeCustomWidget('cw-a')];

      const { result } = renderHook(() =>
        useWidgetUpdatesPersistence(widgets, setWidgets, persistence),
      );

      act(() => {
        getOnVisualizationUpdate(result.current.widgets[0])({});
      });

      act(() => {
        vi.advanceTimersByTime(500);
      });

      expect(setWidgets).not.toHaveBeenCalled();
      expect(persistence.updateWidget).not.toHaveBeenCalled();
    });

    it('optimistically merges customOptions into the existing bag', () => {
      let stored = [makeCustomWidget('cw-a', { lastPage: 0, theme: 'dark' })];
      const setWidgets = (updater: (prev: never[]) => never[]) => {
        stored = updater(stored);
      };

      const { result } = renderHook(() =>
        useWidgetUpdatesPersistence(stored, setWidgets as never, makePersistence()),
      );

      act(() => {
        getOnVisualizationUpdate(result.current.widgets[0])({ customOptions: { lastPage: 5 } });
      });

      expect((stored[0] as { customOptions: unknown }).customOptions).toEqual({
        lastPage: 5,
        theme: 'dark',
      });
    });

    it('optimistically deep-merges a nested styleOptions update, preserving sibling keys', () => {
      // Oleg's pagination example: a plugin emits only the leaf that changed —
      // sibling keys of the same nested object must survive.
      let stored = [
        makeCustomWidget('cw-a', {}, { pagination: { currentPage: 1, location: 'left' } }),
      ];
      const setWidgets = (updater: (prev: never[]) => never[]) => {
        stored = updater(stored);
      };

      const { result } = renderHook(() =>
        useWidgetUpdatesPersistence(stored, setWidgets as never, makePersistence()),
      );

      act(() => {
        getOnVisualizationUpdate(result.current.widgets[0])({
          styleOptions: { pagination: { currentPage: 3 } },
        });
      });

      expect((stored[0] as { styleOptions: unknown }).styleOptions).toEqual({
        pagination: { currentPage: 3, location: 'left' },
      });
    });

    it('optimistically deep-merges a nested customOptions update, preserving sibling keys', () => {
      let stored = [makeCustomWidget('cw-a', { view: { zoom: 1, center: 'auto' }, theme: 'dark' })];
      const setWidgets = (updater: (prev: never[]) => never[]) => {
        stored = updater(stored);
      };

      const { result } = renderHook(() =>
        useWidgetUpdatesPersistence(stored, setWidgets as never, makePersistence()),
      );

      act(() => {
        getOnVisualizationUpdate(result.current.widgets[0])({
          customOptions: { view: { zoom: 2 } },
        });
      });

      expect((stored[0] as { customOptions: unknown }).customOptions).toEqual({
        view: { zoom: 2, center: 'auto' },
        theme: 'dark',
      });
    });

    it('deep-merges nested updates emitted within the same debounce window before persisting', () => {
      const persistence = makePersistence();
      const setWidgets = vi.fn();
      const widgets = [makeCustomWidget('cw-a')];

      const { result } = renderHook(() =>
        useWidgetUpdatesPersistence(widgets, setWidgets, persistence),
      );

      // Two updates touching different leaves of the same nested object —
      // neither leaf must be dropped by the accumulator.
      act(() => {
        const onChange = getOnVisualizationUpdate(result.current.widgets[0]);
        onChange({ styleOptions: { pagination: { currentPage: 3 } } });
        onChange({ styleOptions: { pagination: { rowsPerPage: 20 } } });
      });

      act(() => {
        vi.advanceTimersByTime(500);
      });

      expect(persistence.updateWidget).toHaveBeenCalledTimes(1);
      expect(persistence.updateWidget).toHaveBeenCalledWith('cw-a', {
        styleOptions: { pagination: { currentPage: 3, rowsPerPage: 20 } },
      });
    });

    it('replaces arrays wholesale instead of merging them', () => {
      let stored = [makeCustomWidget('cw-a', { selectedIds: [1, 2, 3] })];
      const setWidgets = (updater: (prev: never[]) => never[]) => {
        stored = updater(stored);
      };

      const { result } = renderHook(() =>
        useWidgetUpdatesPersistence(stored, setWidgets as never, makePersistence()),
      );

      act(() => {
        getOnVisualizationUpdate(result.current.widgets[0])({
          customOptions: { selectedIds: [4] },
        });
      });

      expect((stored[0] as { customOptions: unknown }).customOptions).toEqual({
        selectedIds: [4],
      });
    });
  });

  describe('chaining consumer-supplied callbacks', () => {
    it('calls the original navigator onScrollerChange and persists the scroller location', () => {
      const persistence = makePersistence();
      const original = vi.fn();
      const widgets = [
        {
          id: 'w-a',
          widgetType: 'chart' as const,
          styleOptions: { navigator: { enabled: true, onScrollerChange: original } },
        } as never,
      ];

      const { result } = renderHook(() =>
        useWidgetUpdatesPersistence(widgets, vi.fn(), persistence),
      );
      const { navigator } = (
        result.current.widgets[0] as never as {
          styleOptions: { navigator: { onScrollerChange: (min: number, max: number) => void } };
        }
      ).styleOptions;

      act(() => {
        navigator.onScrollerChange(10, 90);
      });
      act(() => {
        vi.advanceTimersByTime(500);
      });

      expect(original).toHaveBeenCalledTimes(1);
      expect(original).toHaveBeenCalledWith(10, 90);
      expect(persistence.updateWidget).toHaveBeenCalledWith('w-a', {
        styleOptions: { navigator: { scrollerLocation: { min: 10, max: 90 } } },
      });
    });

    it('calls the original table onColumnsResize and persists the column widths', () => {
      const persistence = makePersistence();
      const original = vi.fn();
      const widgets = [
        {
          id: 'table-a',
          widgetType: 'chart' as const,
          chartType: 'table' as const,
          styleOptions: { columns: { onColumnsResize: original } },
        } as never,
      ];

      const { result } = renderHook(() =>
        useWidgetUpdatesPersistence(widgets, vi.fn(), persistence),
      );
      const { columns } = (
        result.current.widgets[0] as never as {
          styleOptions: { columns: { onColumnsResize: (widths: number[]) => void } };
        }
      ).styleOptions;

      act(() => {
        columns.onColumnsResize([120, 200]);
      });
      act(() => {
        vi.advanceTimersByTime(500);
      });

      expect(original).toHaveBeenCalledTimes(1);
      expect(original).toHaveBeenCalledWith([120, 200]);
      expect(persistence.updateWidget).toHaveBeenCalledWith('table-a', {
        styleOptions: { columns: { widths: [120, 200] } },
      });
    });

    it('forwards an empty visualizationState/changed upstream without persisting', () => {
      const persistence = makePersistence();
      const original = vi.fn();
      const widgets = [{ ...(makeCustomWidget('cw-a') as object), onChange: original } as never];

      const { result } = renderHook(() =>
        useWidgetUpdatesPersistence(widgets, vi.fn(), persistence),
      );

      const event: CustomWidgetChangeEvent = { type: 'visualizationState/changed', payload: {} };

      act(() => {
        (result.current.widgets[0] as { onChange: (e: CustomWidgetChangeEvent) => void }).onChange(
          event,
        );
      });
      act(() => {
        vi.advanceTimersByTime(500);
      });

      expect(original).toHaveBeenCalledWith(event);
      expect(persistence.updateWidget).not.toHaveBeenCalled();
    });
  });

  describe('families without persistence', () => {
    it.each([
      { id: 'p-a', widgetType: 'pivot' as const, dataOptions: {} },
      { id: 't-a', widgetType: 'text' as const, styleOptions: { html: '<p/>' } },
      { id: 'f-a', widgetType: 'filter' as const },
      { id: 'n-a', widgetType: 'narrative' as const },
    ])('returns the $widgetType widget as the same object', (widget) => {
      const widgets = [widget as never];

      const { result } = renderHook(() =>
        useWidgetUpdatesPersistence(widgets, vi.fn(), makePersistence()),
      );

      expect(result.current.widgets[0]).toBe(widgets[0]);
    });
  });

  describe('tabber widget', () => {
    const makeTabberWidget = (onChange: (event: CustomWidgetChangeEvent) => void) => {
      const onTabSelected = vi.fn();
      const customOptions = { tabNames: ['A', 'B'], activeTab: 1, onTabSelected };
      return {
        widget: {
          id: 'tabber-a',
          widgetType: 'custom' as const,
          customWidgetType: 'tabber-buttons',
          dataOptions: {},
          customOptions,
          onChange,
        },
        customOptions,
        onTabSelected,
      };
    };

    it('keeps the tab options and forwards change events upstream', () => {
      const persistence = makePersistence();
      const upstreamOnChange = vi.fn();
      const { widget, customOptions, onTabSelected } = makeTabberWidget(upstreamOnChange);

      const { result } = renderHook(() =>
        useWidgetUpdatesPersistence([widget as never], vi.fn(), persistence),
      );
      const wired = result.current.widgets[0] as unknown as {
        customOptions: typeof customOptions;
        onChange: (event: CustomWidgetChangeEvent) => void;
      };
      const event: CustomWidgetChangeEvent = { type: 'title/changed', payload: { title: 'T' } };

      expect(wired.customOptions).toBe(customOptions);
      expect(wired.customOptions.onTabSelected).toBe(onTabSelected);
      expect(wired.onChange).not.toBe(upstreamOnChange);

      act(() => {
        wired.onChange(event);
        vi.advanceTimersByTime(500);
      });

      expect(upstreamOnChange).toHaveBeenCalledWith(event);
      expect(persistence.updateWidget).not.toHaveBeenCalled();
    });

    it('persists a visualizationState/changed event like any custom widget', () => {
      const persistence = makePersistence();
      const { widget } = makeTabberWidget(vi.fn());

      const { result } = renderHook(() =>
        useWidgetUpdatesPersistence([widget as never], vi.fn(), persistence),
      );
      const wired = result.current.widgets[0] as unknown as {
        onChange: (event: CustomWidgetChangeEvent) => void;
      };

      act(() => {
        wired.onChange({
          type: 'visualizationState/changed',
          payload: { customOptions: { activeTab: 0 } },
        });
        vi.advanceTimersByTime(500);
      });

      expect(persistence.updateWidget).toHaveBeenCalledWith('tabber-a', {
        customOptions: { activeTab: 0 },
      });
    });
  });

  describe('table chart with a navigator', () => {
    it('persists the column widths a resize emits, chaining the original callback', () => {
      const persistence = makePersistence();
      const originalResize = vi.fn();
      const widgets = [
        {
          id: 'table-nav',
          widgetType: 'chart' as const,
          chartType: 'table' as const,
          styleOptions: {
            navigator: { enabled: true },
            columns: { resizable: true, onColumnsResize: originalResize },
          },
        } as never,
      ];
      let stored: never[] = widgets;
      const setWidgets = (updater: (prev: never[]) => never[]) => {
        stored = updater(stored);
      };

      const { result } = renderHook(() =>
        useWidgetUpdatesPersistence(widgets, setWidgets as never, persistence),
      );
      const { columns } = (
        result.current.widgets[0] as never as {
          styleOptions: { columns: { onColumnsResize: (widths: number[]) => void } };
        }
      ).styleOptions;

      act(() => {
        columns.onColumnsResize([100, 150]);
        vi.advanceTimersByTime(500);
      });

      expect(originalResize).toHaveBeenCalledWith([100, 150]);
      expect(persistence.updateWidget).toHaveBeenCalledTimes(1);
      expect(persistence.updateWidget).toHaveBeenCalledWith('table-nav', {
        styleOptions: { columns: { widths: [100, 150] } },
      });
      // The optimistic apply keeps the navigator and the other column options.
      expect(stored[0]).toMatchObject({
        styleOptions: {
          navigator: { enabled: true },
          columns: { resizable: true, widths: [100, 150] },
        },
      });
    });
  });
});
