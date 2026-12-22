import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { defined } from '@/__test-helpers__/defined';
import type { CustomWidgetChangeEvent } from '@/domains/widgets/change-events';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';
import type { VisualizationStateUpdate } from '@/infra/plugins/widget-plugins/types';

import { useWidgetUpdatesWiring } from './use-widget-updates-wiring';

type ScrollerChange = (min: number, max: number) => void;
type ColumnsResize = (widths: number[]) => void;

function makeWidget(
  id: string,
  navigator?: { enabled: boolean; onScrollerChange?: ScrollerChange },
) {
  const widget: WidgetProps = {
    id,
    widgetType: 'chart',
    chartType: 'line',
    dataOptions: { category: [], value: [], breakBy: [] },
    styleOptions: navigator ? { navigator } : {},
  };
  return widget;
}

function makeTableWidget(
  id: string,
  columns: { resizable?: boolean; width?: 'auto'; onColumnsResize?: ColumnsResize } = {},
) {
  const widget: WidgetProps = {
    id,
    widgetType: 'chart',
    chartType: 'table',
    dataOptions: { columns: [] },
    styleOptions: { columns },
  };
  return widget;
}

function makeCustomWidget(
  id: string,
  styleOptions: Record<string, unknown> = {},
  onChange?: (event: CustomWidgetChangeEvent) => void,
) {
  const widget: WidgetProps = {
    id,
    widgetType: 'custom',
    customWidgetType: 'my-plugin',
    dataOptions: {},
    customOptions: {},
    styleOptions,
    ...(onChange && { onChange }),
  };
  return widget;
}

const styleOptionsOf = (widget: WidgetProps | undefined) =>
  (widget as { styleOptions?: Record<string, unknown> } | undefined)?.styleOptions;

const getOnScrollerChange = (widget: WidgetProps | undefined) =>
  (styleOptionsOf(widget)?.navigator as { onScrollerChange?: ScrollerChange } | undefined)
    ?.onScrollerChange;

const getOnColumnsResize = (widget: WidgetProps | undefined) =>
  (styleOptionsOf(widget)?.columns as { onColumnsResize?: ColumnsResize } | undefined)
    ?.onColumnsResize;

const getOnChange = (widget: WidgetProps | undefined) =>
  (widget as { onChange?: (event: CustomWidgetChangeEvent) => void } | undefined)?.onChange;

/**
 * Emits plugin state updates as `visualizationState/changed` events, as CustomWidget does.
 */
const visualizationUpdater = (widget: WidgetProps | undefined) => {
  const onChange = defined(getOnChange(widget), 'injected onChange handler');
  return (update: VisualizationStateUpdate) =>
    onChange({ type: 'visualizationState/changed', payload: update });
};

describe('useWidgetUpdatesWiring', () => {
  it('injects onScrollerChange that emits a scrollerLocation update', () => {
    const emit = vi.fn();
    const widgets = [makeWidget('w-a', { enabled: true })];

    const { result } = renderHook(() => useWidgetUpdatesWiring(widgets, emit));
    const onScrollerChange = defined(
      getOnScrollerChange(result.current.widgets[0]),
      'injected onScrollerChange handler',
    );

    act(() => onScrollerChange(10, 90));

    expect(emit).toHaveBeenCalledTimes(1);
    expect(emit).toHaveBeenCalledWith('w-a', {
      styleOptions: { navigator: { scrollerLocation: { min: 10, max: 90 } } },
    });
  });

  it('emits for the widget whose handler was called', () => {
    const emit = vi.fn();
    const widgets = [makeWidget('w-a', { enabled: true }), makeWidget('w-b', { enabled: true })];

    const { result } = renderHook(() => useWidgetUpdatesWiring(widgets, emit));

    act(() =>
      defined(getOnScrollerChange(result.current.widgets[1]), 'injected onScrollerChange handler')(
        0,
        50,
      ),
    );

    expect(emit).toHaveBeenCalledWith('w-b', {
      styleOptions: { navigator: { scrollerLocation: { min: 0, max: 50 } } },
    });
    expect(getOnScrollerChange(result.current.widgets[0])).not.toBe(
      getOnScrollerChange(result.current.widgets[1]),
    );
  });

  it('leaves widgets without a navigator unchanged', () => {
    const widgets = [makeWidget('w-a')];

    const { result } = renderHook(() => useWidgetUpdatesWiring(widgets, vi.fn()));

    expect(result.current.widgets[0]).toEqual(widgets[0]);
  });

  it('injects onColumnsResize that emits a columns.widths update for table widgets', () => {
    const emit = vi.fn();
    const widgets = [makeTableWidget('table-a')];

    const { result } = renderHook(() => useWidgetUpdatesWiring(widgets, emit));

    act(() =>
      defined(
        getOnColumnsResize(result.current.widgets[0]),
        'injected onColumnsResize handler',
      )([120, 200]),
    );

    expect(emit).toHaveBeenCalledWith('table-a', {
      styleOptions: { columns: { widths: [120, 200] } },
    });
  });

  it('does not inject onColumnsResize when resizable is explicitly false', () => {
    const widgets = [makeTableWidget('table-a', { resizable: false })];

    const { result } = renderHook(() => useWidgetUpdatesWiring(widgets, vi.fn()));

    expect(getOnColumnsResize(result.current.widgets[0])).toBeUndefined();
  });

  it('does not inject onColumnsResize when columns width is auto', () => {
    const widgets = [makeTableWidget('table-a', { width: 'auto', resizable: true })];

    const { result } = renderHook(() => useWidgetUpdatesWiring(widgets, vi.fn()));

    expect(getOnColumnsResize(result.current.widgets[0])).toBeUndefined();
    expect(result.current.widgets[0]).toBe(widgets[0]);
  });

  describe('custom widgets', () => {
    it('forwards non-visualization events (e.g. title/changed) upstream without emitting', () => {
      const emit = vi.fn();
      const upstreamOnChange = vi.fn();
      const widgets = [makeCustomWidget('cw-a', {}, upstreamOnChange)];
      const event: CustomWidgetChangeEvent = { type: 'title/changed', payload: { title: 'T' } };

      const { result } = renderHook(() => useWidgetUpdatesWiring(widgets, emit));

      act(() =>
        defined(getOnChange(result.current.widgets[0]), 'injected onChange handler')(event),
      );

      expect(upstreamOnChange).toHaveBeenCalledWith(event);
      expect(emit).not.toHaveBeenCalled();
    });

    it('emits visualizationState/changed and forwards it upstream', () => {
      const emit = vi.fn();
      const upstreamOnChange = vi.fn();
      const widgets = [makeCustomWidget('cw-a', {}, upstreamOnChange)];

      const { result } = renderHook(() => useWidgetUpdatesWiring(widgets, emit));

      act(() =>
        visualizationUpdater(result.current.widgets[0])({ customOptions: { lastPage: 3 } }),
      );

      expect(emit).toHaveBeenCalledWith('cw-a', { customOptions: { lastPage: 3 } });
      expect(upstreamOnChange).toHaveBeenCalledTimes(1);
      expect(upstreamOnChange).toHaveBeenCalledWith({
        type: 'visualizationState/changed',
        payload: { customOptions: { lastPage: 3 } },
      });
    });

    it('emits a styleOptions update', () => {
      const emit = vi.fn();
      const widgets = [makeCustomWidget('cw-a')];

      const { result } = renderHook(() => useWidgetUpdatesWiring(widgets, emit));

      act(() =>
        visualizationUpdater(result.current.widgets[0])({ styleOptions: { rowsPerPage: 20 } }),
      );

      expect(emit).toHaveBeenCalledWith('cw-a', { styleOptions: { rowsPerPage: 20 } });
    });

    it('emits styleOptions and customOptions of one update together', () => {
      const emit = vi.fn();
      const widgets = [makeCustomWidget('cw-a')];

      const { result } = renderHook(() => useWidgetUpdatesWiring(widgets, emit));

      act(() =>
        visualizationUpdater(result.current.widgets[0])({
          styleOptions: { rowsPerPage: 20 },
          customOptions: { lastOpenedPage: 0 },
        }),
      );

      expect(emit).toHaveBeenCalledTimes(1);
      expect(emit).toHaveBeenCalledWith('cw-a', {
        styleOptions: { rowsPerPage: 20 },
        customOptions: { lastOpenedPage: 0 },
      });
    });

    it('wires a plugin whose styleOptions include navigator through onChange, not onScrollerChange', () => {
      const emit = vi.fn();
      const upstreamOnChange = vi.fn();
      const widgets = [
        makeCustomWidget('cw-a', { navigator: { enabled: true } }, upstreamOnChange),
      ];

      const { result } = renderHook(() => useWidgetUpdatesWiring(widgets, emit));
      const wired = result.current.widgets[0];

      expect(getOnScrollerChange(wired)).toBeUndefined();

      act(() => visualizationUpdater(wired)({ styleOptions: { navigator: { mode: 'b' } } }));

      expect(emit).toHaveBeenCalledWith('cw-a', { styleOptions: { navigator: { mode: 'b' } } });
      expect(upstreamOnChange).toHaveBeenCalledTimes(1);
    });

    it('does not emit an empty update but still forwards it upstream', () => {
      const emit = vi.fn();
      const upstreamOnChange = vi.fn();
      const widgets = [makeCustomWidget('cw-a', {}, upstreamOnChange)];
      const event: CustomWidgetChangeEvent = { type: 'visualizationState/changed', payload: {} };

      const { result } = renderHook(() => useWidgetUpdatesWiring(widgets, emit));

      act(() =>
        defined(getOnChange(result.current.widgets[0]), 'injected onChange handler')(event),
      );

      expect(emit).not.toHaveBeenCalled();
      expect(upstreamOnChange).toHaveBeenCalledWith(event);
    });
  });

  describe('chaining consumer-supplied callbacks', () => {
    it('calls the original navigator onScrollerChange after emitting', () => {
      const calls: string[] = [];
      const emit = vi.fn(() => calls.push('emit'));
      const original = vi.fn(() => calls.push('original'));
      const widgets = [makeWidget('w-a', { enabled: true, onScrollerChange: original })];

      const { result } = renderHook(() => useWidgetUpdatesWiring(widgets, emit));

      act(() =>
        defined(
          getOnScrollerChange(result.current.widgets[0]),
          'injected onScrollerChange handler',
        )(10, 90),
      );

      expect(original).toHaveBeenCalledTimes(1);
      expect(original).toHaveBeenCalledWith(10, 90);
      expect(calls).toEqual(['emit', 'original']);
    });

    it('calls the original table onColumnsResize after emitting', () => {
      const calls: string[] = [];
      const emit = vi.fn(() => calls.push('emit'));
      const original = vi.fn(() => calls.push('original'));
      const widgets = [makeTableWidget('table-a', { onColumnsResize: original })];

      const { result } = renderHook(() => useWidgetUpdatesWiring(widgets, emit));

      act(() =>
        defined(
          getOnColumnsResize(result.current.widgets[0]),
          'injected onColumnsResize handler',
        )([120, 200]),
      );

      expect(original).toHaveBeenCalledTimes(1);
      expect(original).toHaveBeenCalledWith([120, 200]);
      expect(calls).toEqual(['emit', 'original']);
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

      const { result } = renderHook(() => useWidgetUpdatesWiring(widgets, vi.fn()));

      expect(result.current.widgets[0]).toBe(widgets[0]);
    });
  });

  describe('tabber widget', () => {
    const makeTabberWidget = (onChange: (event: CustomWidgetChangeEvent) => void) => {
      const onTabSelected = vi.fn();
      const customOptions = { tabNames: ['A', 'B'], activeTab: 1, onTabSelected };
      const widget: WidgetProps = {
        id: 'tabber-a',
        widgetType: 'custom',
        customWidgetType: 'tabber-buttons',
        dataOptions: {},
        customOptions,
        onChange,
      };
      return { widget, customOptions, onTabSelected };
    };

    it('keeps the tab options and forwards change events upstream without emitting', () => {
      const emit = vi.fn();
      const upstreamOnChange = vi.fn();
      const { widget, customOptions, onTabSelected } = makeTabberWidget(upstreamOnChange);

      const { result } = renderHook(() => useWidgetUpdatesWiring([widget], emit));
      const wired = result.current.widgets[0] as { customOptions?: typeof customOptions };
      const onChange = defined(getOnChange(result.current.widgets[0]), 'injected onChange handler');
      const event: CustomWidgetChangeEvent = { type: 'title/changed', payload: { title: 'T' } };

      expect(wired.customOptions).toBe(customOptions);
      expect(wired.customOptions?.onTabSelected).toBe(onTabSelected);
      expect(onChange).not.toBe(upstreamOnChange);

      act(() => onChange(event));

      expect(upstreamOnChange).toHaveBeenCalledWith(event);
      expect(emit).not.toHaveBeenCalled();
    });

    it('emits a visualizationState/changed event like any custom widget', () => {
      const emit = vi.fn();
      const { widget } = makeTabberWidget(vi.fn());

      const { result } = renderHook(() => useWidgetUpdatesWiring([widget], emit));

      act(() =>
        visualizationUpdater(result.current.widgets[0])({ customOptions: { activeTab: 0 } }),
      );

      expect(emit).toHaveBeenCalledWith('tabber-a', { customOptions: { activeTab: 0 } });
    });
  });

  it('wires both handlers on a table chart with a navigator', () => {
    const emit = vi.fn();
    const originalResize = vi.fn();
    const widget: WidgetProps = {
      id: 'table-nav',
      widgetType: 'chart',
      chartType: 'table',
      dataOptions: { columns: [] },
      styleOptions: {
        navigator: { enabled: true },
        columns: { resizable: true, onColumnsResize: originalResize },
      } as never,
    };

    const { result } = renderHook(() => useWidgetUpdatesWiring([widget], emit));
    const [wired] = result.current.widgets;

    act(() => defined(getOnColumnsResize(wired), 'injected onColumnsResize handler')([100, 150]));

    expect(originalResize).toHaveBeenCalledWith([100, 150]);
    expect(emit).toHaveBeenCalledWith('table-nav', {
      styleOptions: { columns: { widths: [100, 150] } },
    });
    expect(getOnScrollerChange(wired)).toBeTypeOf('function');
  });
});
