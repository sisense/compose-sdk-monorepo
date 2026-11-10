import { createAttribute } from '@sisense/sdk-data';
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { WidgetChangeEvent } from '@/domains/widgets/change-events.js';
import type { WidgetProps } from '@/domains/widgets/components/widget/types.js';
import {
  BUILT_IN_KEYS,
  builtInWidgetProps,
  BuiltInWidgetRegistryProvider,
  createTestWidgetRegistry,
  customWidgetProps,
  DEFAULT_PLUGIN,
  FIXED_TITLE_PLUGIN,
  TABBER,
  withWidgetRegistry,
} from '@/infra/plugins/__test-helpers__/widget-abilities-registry';

import { useWidgetRenaming, type UseWidgetRenamingParams } from './use-widget-renaming.js';

function getWidgetOnChange(widget: WidgetProps): ((event: WidgetChangeEvent) => void) | undefined {
  return 'onChange' in widget && typeof widget.onChange === 'function'
    ? (widget.onChange as (event: WidgetChangeEvent) => void)
    : undefined;
}

/** Narrows away `undefined`, failing the test when the value is missing. */
function defined<T>(value: T | undefined): T {
  if (value === undefined) throw new Error('Expected a defined value');
  return value;
}

const createMinimalWidget = (overrides?: Partial<WidgetProps>): WidgetProps =>
  ({
    id: 'widget-1',
    widgetType: 'chart',
    chartType: 'column',
    dataOptions: {},
    ...overrides,
  } as WidgetProps);

describe('useWidgetRenaming', () => {
  it('returns widgets unchanged when enabled is false', () => {
    const widgets = [createMinimalWidget({ id: 'w1' })];
    const params: UseWidgetRenamingParams = {
      widgets,
    };

    const { result } = renderHook(() => useWidgetRenaming(params), {
      wrapper: BuiltInWidgetRegistryProvider,
    });

    expect(result.current.widgets).toEqual(widgets);
    expect(result.current.widgets[0]?.config?.header?.title?.editing?.enabled).toBeUndefined();
  });

  it('returns widgets with config.header.title.editing.enabled when enabled is true', () => {
    const widgets = [createMinimalWidget({ id: 'w1' })];
    const params: UseWidgetRenamingParams = {
      widgets,
      enabled: true,
    };

    const { result } = renderHook(() => useWidgetRenaming(params), {
      wrapper: BuiltInWidgetRegistryProvider,
    });

    expect(result.current.widgets).toHaveLength(1);
    expect(result.current.widgets[0]?.config?.header?.title?.editing?.enabled).toBe(true);
  });

  it('when persistence is set and onChange is called with title/changed, updateWidget is invoked', () => {
    const onChange = vi.fn();
    const updateWidget = vi.fn().mockResolvedValue(undefined);
    const widgets = [createMinimalWidget({ id: 'w1', onChange })];
    const params: UseWidgetRenamingParams = {
      widgets,
      enabled: true,
      persistence: { updateWidget },
    };

    const { result } = renderHook(() => useWidgetRenaming(params), {
      wrapper: BuiltInWidgetRegistryProvider,
    });

    const wrappedOnChange = getWidgetOnChange(result.current.widgets[0]);
    expect(wrappedOnChange).toBeDefined();
    act(() => {
      defined(wrappedOnChange)({ type: 'title/changed', payload: { title: 'Renamed Widget' } });
    });

    expect(updateWidget).toHaveBeenCalledWith('w1', { title: 'Renamed Widget' });
  });

  it('forwards onChange to original handler after persistence', () => {
    const onChange = vi.fn();
    const updateWidget = vi.fn().mockResolvedValue(undefined);
    const widgets = [createMinimalWidget({ id: 'w1', onChange })];
    const params: UseWidgetRenamingParams = {
      widgets,
      enabled: true,
      persistence: { updateWidget },
    };

    const { result } = renderHook(() => useWidgetRenaming(params), {
      wrapper: BuiltInWidgetRegistryProvider,
    });

    const wrappedOnChange = getWidgetOnChange(result.current.widgets[0]);
    expect(wrappedOnChange).toBeDefined();
    act(() => {
      defined(wrappedOnChange)({ type: 'title/changed', payload: { title: 'New Title' } });
    });

    expect(onChange).toHaveBeenCalledWith({
      type: 'title/changed',
      payload: { title: 'New Title' },
    });
  });

  it('when persistence fails, logs error but still forwards onChange', async () => {
    const onChange = vi.fn();
    const updateWidget = vi.fn().mockRejectedValue(new Error('Network error'));
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const widgets = [createMinimalWidget({ id: 'w1', onChange })];
    const params: UseWidgetRenamingParams = {
      widgets,
      enabled: true,
      persistence: { updateWidget },
    };

    const { result } = renderHook(() => useWidgetRenaming(params), {
      wrapper: BuiltInWidgetRegistryProvider,
    });

    const wrappedOnChange = getWidgetOnChange(result.current.widgets[0]);
    expect(wrappedOnChange).toBeDefined();
    await act(async () => {
      defined(wrappedOnChange)({ type: 'title/changed', payload: { title: 'New Title' } });
      await Promise.resolve();
    });

    expect(onChange).toHaveBeenCalledWith({
      type: 'title/changed',
      payload: { title: 'New Title' },
    });
    expect(updateWidget).toHaveBeenCalledWith('w1', { title: 'New Title' });
    expect(consoleErrorSpy).toHaveBeenCalledWith(
      '[useWidgetRenaming] Failed to persist widget rename:',
      expect.any(Error),
    );
    consoleErrorSpy.mockRestore();
  });

  it('defaults enabled to false when not provided', () => {
    const widgets = [createMinimalWidget({ id: 'w1' })];
    const params: UseWidgetRenamingParams = {
      widgets,
    };

    const { result } = renderHook(() => useWidgetRenaming(params), {
      wrapper: BuiltInWidgetRegistryProvider,
    });

    expect(result.current.widgets).toEqual(widgets);
    expect(result.current.widgets[0]?.config?.header?.title?.editing?.enabled).toBeUndefined();
  });

  it('when enabled without persistence, does not wrap onChange', () => {
    const onChange = vi.fn();
    const widgets = [createMinimalWidget({ id: 'w1', onChange })];
    const params: UseWidgetRenamingParams = {
      widgets,
      enabled: true,
    };

    const { result } = renderHook(() => useWidgetRenaming(params), {
      wrapper: BuiltInWidgetRegistryProvider,
    });

    expect(getWidgetOnChange(result.current.widgets[0])).toBe(onChange);
  });

  it('FilterWidget: wraps the unified onChange for persistence on title/changed', () => {
    const onChange = vi.fn();
    const updateWidget = vi.fn().mockResolvedValue(undefined);
    const widgets = [
      createMinimalWidget({
        id: 'fw-1',
        widgetType: 'filter',
        attribute: createAttribute({
          name: 'Country',
          expression: '[Country]',
          type: 'text-attribute',
        }),
        onChange,
      } as Partial<WidgetProps>),
    ];
    const params: UseWidgetRenamingParams = {
      widgets,
      enabled: true,
      persistence: { updateWidget },
    };

    const { result } = renderHook(() => useWidgetRenaming(params), {
      wrapper: BuiltInWidgetRegistryProvider,
    });

    const fw = result.current.widgets[0];
    const wrappedOnChange = defined(getWidgetOnChange(fw));
    expect(wrappedOnChange).not.toBe(onChange);
    act(() => {
      wrappedOnChange({ type: 'title/changed', payload: { title: 'My Filter' } });
    });

    expect(updateWidget).toHaveBeenCalledWith('fw-1', { title: 'My Filter' });
    expect(onChange).toHaveBeenCalledWith({
      type: 'title/changed',
      payload: { title: 'My Filter' },
    });
    expect(fw.config?.header?.title?.editing?.enabled).toBe(true);
  });

  it('FilterWidget: forwards non-title events (e.g. filter/changed) without persistence calls', () => {
    const onChange = vi.fn();
    const updateWidget = vi.fn().mockResolvedValue(undefined);
    const widgets = [
      createMinimalWidget({
        id: 'fw-1',
        widgetType: 'filter',
        attribute: createAttribute({
          name: 'Country',
          expression: '[Country]',
          type: 'text-attribute',
        }),
        onChange,
      } as Partial<WidgetProps>),
    ];
    const params: UseWidgetRenamingParams = {
      widgets,
      enabled: true,
      persistence: { updateWidget },
    };

    const { result } = renderHook(() => useWidgetRenaming(params), {
      wrapper: BuiltInWidgetRegistryProvider,
    });

    const event = { type: 'filter/changed', payload: { filter: null } } as const;
    act(() => {
      defined(getWidgetOnChange(result.current.widgets[0]))(event);
    });

    expect(updateWidget).not.toHaveBeenCalled();
    expect(onChange).toHaveBeenCalledWith(event);
  });

  describe('custom widget', () => {
    const createCustomWidget = (onChange = vi.fn()) =>
      createMinimalWidget({
        id: 'cw-1',
        widgetType: 'custom',
        customWidgetType: DEFAULT_PLUGIN,
        title: 'Old Title',
        onChange,
      } as Partial<WidgetProps>);

    it('persists title/changed via updateWidget and forwards it to the original onChange', () => {
      const onChange = vi.fn();
      const updateWidget = vi.fn().mockResolvedValue(undefined);

      const { result } = renderHook(
        () =>
          useWidgetRenaming({
            widgets: [createCustomWidget(onChange)],
            enabled: true,
            persistence: { updateWidget },
          }),
        { wrapper: withWidgetRegistry(createTestWidgetRegistry()) },
      );

      const widget = result.current.widgets[0];
      expect(widget?.config?.header?.title?.editing?.enabled).toBe(true);
      const event: WidgetChangeEvent = { type: 'title/changed', payload: { title: 'Renamed' } };
      act(() => {
        defined(getWidgetOnChange(widget))(event);
      });

      expect(updateWidget).toHaveBeenCalledWith('cw-1', { title: 'Renamed' });
      expect(onChange).toHaveBeenCalledWith(event);
    });

    it('forwards visualizationState/changed without persisting it as a rename', () => {
      const onChange = vi.fn();
      const updateWidget = vi.fn().mockResolvedValue(undefined);

      const { result } = renderHook(
        () =>
          useWidgetRenaming({
            widgets: [createCustomWidget(onChange)],
            enabled: true,
            persistence: { updateWidget },
          }),
        { wrapper: withWidgetRegistry(createTestWidgetRegistry()) },
      );

      const event: WidgetChangeEvent = {
        type: 'visualizationState/changed',
        payload: { customOptions: { lastPage: 3 } },
      };
      act(() => {
        defined(getWidgetOnChange(result.current.widgets[0]))(event);
      });

      expect(updateWidget).not.toHaveBeenCalled();
      expect(onChange).toHaveBeenCalledWith(event);
    });
  });

  it('NarrativeWidget: wraps the unified onChange for persistence on title/changed', () => {
    const onChange = vi.fn();
    const updateWidget = vi.fn().mockResolvedValue(undefined);
    const widgets = [
      createMinimalWidget({
        id: 'nw-1',
        widgetType: 'narrative',
        onChange,
      } as Partial<WidgetProps>),
    ];
    const params: UseWidgetRenamingParams = {
      widgets,
      enabled: true,
      persistence: { updateWidget },
    };

    const { result } = renderHook(() => useWidgetRenaming(params), {
      wrapper: BuiltInWidgetRegistryProvider,
    });

    const nw = result.current.widgets[0];
    const wrappedOnChange = defined(getWidgetOnChange(nw));
    expect(wrappedOnChange).not.toBe(onChange);
    act(() => {
      wrappedOnChange({ type: 'title/changed', payload: { title: 'My Narrative' } });
    });

    expect(updateWidget).toHaveBeenCalledWith('nw-1', { title: 'My Narrative' });
    expect(onChange).toHaveBeenCalledWith({
      type: 'title/changed',
      payload: { title: 'My Narrative' },
    });
    expect(nw.config?.header?.title?.editing?.enabled).toBe(true);
  });

  describe('editableTitle ability', () => {
    const renamed = (widgets: WidgetProps[]) =>
      renderHook(() => useWidgetRenaming({ widgets, enabled: true }), {
        wrapper: withWidgetRegistry(createTestWidgetRegistry()),
      }).result.current.widgets;
    const isEditable = (widget: WidgetProps | undefined): boolean =>
      widget?.config?.header?.title?.editing?.enabled === true;

    it('enables renaming on the same built-in widget types as before (all but text)', () => {
      const editable = renamed(BUILT_IN_KEYS.map((key) => builtInWidgetProps(key)))
        .filter(isEditable)
        .map((widget) => widget.id);

      expect(editable).toEqual(BUILT_IN_KEYS.filter((key) => key !== 'text'));
    });

    it('leaves a text widget untouched (it has no title bar; before, it got an unused flag)', () => {
      const widgets = [builtInWidgetProps('text')];

      expect(renamed(widgets)[0]).toBe(widgets[0]);
    });

    it('leaves a widget without a widget key untouched (it renders only an error)', () => {
      const widgets = [
        createMinimalWidget({ id: 'w1', chartType: undefined } as Partial<WidgetProps>),
        createMinimalWidget({ id: 'w2', chartType: 'image' } as Partial<WidgetProps>),
      ];

      expect(renamed(widgets)).toEqual(widgets);
    });

    it('does not enable renaming on a plugin that declares editableTitle false', () => {
      const widgets = [customWidgetProps(FIXED_TITLE_PLUGIN)];

      expect(renamed(widgets)[0]).toBe(widgets[0]);
    });

    it('enables renaming on a plugin without a declaration and on the tabber, as before', () => {
      const result = renamed([customWidgetProps(DEFAULT_PLUGIN), customWidgetProps(TABBER)]);

      expect(result.map(isEditable)).toEqual([true, true]);
    });
  });
});
