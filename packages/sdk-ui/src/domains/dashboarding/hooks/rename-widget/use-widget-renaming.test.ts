import { createAttribute } from '@sisense/sdk-data';
import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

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

function getWidgetOnChange(widget: WidgetProps): unknown {
  return 'onChange' in widget ? widget.onChange : undefined;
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
    const params: UseWidgetRenamingParams = { widgets, enabled: false };

    const { result } = renderHook(() => useWidgetRenaming(params), {
      wrapper: BuiltInWidgetRegistryProvider,
    });

    expect(result.current.widgets).toEqual(widgets);
    expect(result.current.widgets[0]?.config?.header?.title?.editing?.enabled).toBeUndefined();
  });

  it('returns widgets with config.header.title.editing.enabled when enabled is true', () => {
    const widgets = [createMinimalWidget({ id: 'w1' })];
    const params: UseWidgetRenamingParams = { widgets, enabled: true };

    const { result } = renderHook(() => useWidgetRenaming(params), {
      wrapper: BuiltInWidgetRegistryProvider,
    });

    expect(result.current.widgets).toHaveLength(1);
    expect(result.current.widgets[0]?.config?.header?.title?.editing?.enabled).toBe(true);
  });

  it('keeps the existing header config when enabling title editing', () => {
    const widgets = [
      createMinimalWidget({
        id: 'w1',
        config: { header: { title: { visible: true } } },
      } as Partial<WidgetProps>),
    ];

    const { result } = renderHook(() => useWidgetRenaming({ widgets, enabled: true }), {
      wrapper: BuiltInWidgetRegistryProvider,
    });

    expect(result.current.widgets[0]?.config?.header?.title).toEqual({
      visible: true,
      editing: { enabled: true },
    });
  });

  it('defaults enabled to false when not provided', () => {
    const widgets = [createMinimalWidget({ id: 'w1' })];
    const params: UseWidgetRenamingParams = { widgets };

    const { result } = renderHook(() => useWidgetRenaming(params), {
      wrapper: BuiltInWidgetRegistryProvider,
    });

    expect(result.current.widgets).toEqual(widgets);
    expect(result.current.widgets[0]?.config?.header?.title?.editing?.enabled).toBeUndefined();
  });

  it('does not wrap onChange when enabled', () => {
    const onChange = vi.fn();
    const widgets = [createMinimalWidget({ id: 'w1', onChange })];

    const { result } = renderHook(() => useWidgetRenaming({ widgets, enabled: true }), {
      wrapper: BuiltInWidgetRegistryProvider,
    });

    expect(getWidgetOnChange(result.current.widgets[0])).toBe(onChange);
  });

  it('does not wrap the onChange of a FilterWidget', () => {
    const onChange = vi.fn();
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
      }),
    ];

    const { result } = renderHook(() => useWidgetRenaming({ widgets, enabled: true }), {
      wrapper: BuiltInWidgetRegistryProvider,
    });

    const fw = result.current.widgets[0];
    expect(getWidgetOnChange(fw)).toBe(onChange);
    expect(fw.config?.header?.title?.editing?.enabled).toBe(true);
  });

  it('does not wrap the onChange of a custom widget', () => {
    const onChange = vi.fn();
    const widgets = [
      createMinimalWidget({
        id: 'cw-1',
        widgetType: 'custom',
        customWidgetType: 'my-plugin',
        onChange,
      }),
    ];

    const { result } = renderHook(() => useWidgetRenaming({ widgets, enabled: true }), {
      wrapper: BuiltInWidgetRegistryProvider,
    });

    expect(getWidgetOnChange(result.current.widgets[0])).toBe(onChange);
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
        createMinimalWidget({ id: 'w1', chartType: undefined }),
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
