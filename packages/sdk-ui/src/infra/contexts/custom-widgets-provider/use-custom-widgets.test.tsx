import { type PropsWithChildren, useEffect } from 'react';

import { act, render, renderHook } from '@testing-library/react';

import {
  WidgetDefinitionRegistry,
  WidgetDefinitionRegistryProvider,
  WidgetDefinitionRegistryRootContext,
} from '@/domains/widgets/widget-definitions';
import { BUILT_IN_WIDGET_DEFINITIONS } from '@/domains/widgets/widget-definitions/built-in-definitions';
import { customWidgetKey } from '@/domains/widgets/widget-identity';
import { toLegacyWidgetDefinition } from '@/infra/plugins/widget-plugins/to-legacy-widget-definition';

import type { CustomWidgetComponent } from './types';
import { useCustomWidgets } from './use-custom-widgets';

const createWrapper = (widgetRegistry: WidgetDefinitionRegistry) =>
  function Wrapper({ children }: PropsWithChildren) {
    return (
      <WidgetDefinitionRegistryRootContext.Provider value={widgetRegistry}>
        {children}
      </WidgetDefinitionRegistryRootContext.Provider>
    );
  };

describe('useCustomWidgets', () => {
  it('registers and exposes custom widgets via the widget definition registry', () => {
    const widgetRegistry = new WidgetDefinitionRegistry(BUILT_IN_WIDGET_DEFINITIONS);
    const Wrapper = createWrapper(widgetRegistry);

    const widgetA: CustomWidgetComponent = vi.fn(() => null);
    const widgetB: CustomWidgetComponent = vi.fn(() => null);

    const { result } = renderHook(() => useCustomWidgets(), { wrapper: Wrapper });

    act(() => result.current.registerCustomWidget('widget-a', widgetA));

    expect(widgetRegistry.get(customWidgetKey('widget-a'))?.visualization.Component).toBe(widgetA);
    expect(result.current.hasCustomWidget('widget-a')).toBe(true);
    expect(result.current.getCustomWidget('widget-a')).toBe(widgetA);

    act(() => result.current.registerCustomWidget('widget-a', widgetB));

    expect(widgetRegistry.get(customWidgetKey('widget-a'))?.visualization.Component).toBe(widgetA);
    expect(result.current.hasCustomWidget('missing')).toBe(false);
  });

  it('answers for the legacy tier: a plugin entry is not visible, a legacy registration under one is', () => {
    const widgetRegistry = new WidgetDefinitionRegistry(BUILT_IN_WIDGET_DEFINITIONS);
    const Wrapper = createWrapper(widgetRegistry);

    const pluginWidget = vi.fn(() => null);
    const legacyWidget = vi.fn(() => null);

    widgetRegistry.register(toLegacyWidgetDefinition('shared-type', pluginWidget), 'plugin');

    const { result } = renderHook(() => useCustomWidgets(), { wrapper: Wrapper });

    expect(result.current.hasCustomWidget('shared-type')).toBe(false);
    expect(result.current.getCustomWidget('shared-type')).toBeUndefined();

    act(() => result.current.registerCustomWidget('shared-type', legacyWidget));
    expect(result.current.hasCustomWidget('shared-type')).toBe(true);
    expect(result.current.getCustomWidget('shared-type')).toBe(legacyWidget);
    // The other half of the rule: the plugin still wins what actually renders.
    expect(widgetRegistry.get(customWidgetKey('shared-type'))?.visualization.Component).toBe(
      pluginWidget,
    );

    act(() => result.current.registerCustomWidget('legacy-only', legacyWidget));
    expect(result.current.hasCustomWidget('legacy-only')).toBe(true);
    expect(result.current.getCustomWidget('legacy-only')).toBe(legacyWidget);
  });

  it('unregisterCustomWidget removes a legacy registration', () => {
    const widgetRegistry = new WidgetDefinitionRegistry(BUILT_IN_WIDGET_DEFINITIONS);
    const Wrapper = createWrapper(widgetRegistry);
    const widget: CustomWidgetComponent = vi.fn(() => null);

    const { result } = renderHook(() => useCustomWidgets(), { wrapper: Wrapper });

    act(() => result.current.registerCustomWidget('widget-x', widget));
    expect(result.current.hasCustomWidget('widget-x')).toBe(true);

    act(() => result.current.unregisterCustomWidget('widget-x'));

    expect(result.current.hasCustomWidget('widget-x')).toBe(false);
    expect(result.current.getCustomWidget('widget-x')).toBeUndefined();
    expect(
      widgetRegistry.get(customWidgetKey('widget-x'), 'legacy')?.visualization.Component,
    ).toBeUndefined();
  });

  it('unregisterCustomWidget for unknown type does not throw', () => {
    const widgetRegistry = new WidgetDefinitionRegistry(BUILT_IN_WIDGET_DEFINITIONS);
    const Wrapper = createWrapper(widgetRegistry);
    const { result } = renderHook(() => useCustomWidgets(), { wrapper: Wrapper });

    expect(() =>
      act(() => result.current.unregisterCustomWidget('never-registered')),
    ).not.toThrow();
    expect(result.current.hasCustomWidget('never-registered')).toBe(false);
  });

  it('unregisterCustomWidget does not remove plugin-sourced widgets', () => {
    const widgetRegistry = new WidgetDefinitionRegistry(BUILT_IN_WIDGET_DEFINITIONS);
    const Wrapper = createWrapper(widgetRegistry);
    const pluginWidget = vi.fn(() => null);

    widgetRegistry.register(toLegacyWidgetDefinition('plugin-only', pluginWidget), 'plugin');

    const { result } = renderHook(() => useCustomWidgets(), { wrapper: Wrapper });

    act(() => result.current.unregisterCustomWidget('plugin-only'));

    expect(
      widgetRegistry.get(customWidgetKey('plugin-only'), 'plugin')?.visualization.Component,
    ).toBe(pluginWidget);
    expect(result.current.hasCustomWidget('plugin-only')).toBe(false);
  });

  it('allows registering a new legacy widget after unregister', () => {
    const widgetRegistry = new WidgetDefinitionRegistry(BUILT_IN_WIDGET_DEFINITIONS);
    const Wrapper = createWrapper(widgetRegistry);
    const widgetA: CustomWidgetComponent = vi.fn(() => null);
    const widgetB: CustomWidgetComponent = vi.fn(() => null);

    const { result } = renderHook(() => useCustomWidgets(), { wrapper: Wrapper });

    act(() => result.current.registerCustomWidget('reusable-type', widgetA));
    act(() => result.current.unregisterCustomWidget('reusable-type'));
    act(() => result.current.registerCustomWidget('reusable-type', widgetB));

    expect(result.current.getCustomWidget('reusable-type')).toBe(widgetB);
    expect(
      widgetRegistry.get(customWidgetKey('reusable-type'), 'legacy')?.visualization.Component,
    ).toBe(widgetB);
  });

  it('does not re-render its caller on a registration', () => {
    const widget: CustomWidgetComponent = vi.fn(() => null);
    let renders = 0;
    const Registrar = () => {
      renders += 1;
      const { registerCustomWidget, unregisterCustomWidget } = useCustomWidgets();
      // No deps array on purpose: the effect re-runs on every render of this component, so a
      // re-render caused by its own registration would loop.
      useEffect(() => {
        // Stops a loop, so a regression fails the assertion instead of hanging the test.
        if (renders > 20) return;
        registerCustomWidget('effect-widget', widget);
        return () => unregisterCustomWidget('effect-widget');
      });
      return null;
    };

    render(
      <WidgetDefinitionRegistryProvider internalDefinitions={BUILT_IN_WIDGET_DEFINITIONS}>
        <Registrar />
      </WidgetDefinitionRegistryProvider>,
    );

    expect(renders).toBeLessThanOrEqual(2);
  });
});
