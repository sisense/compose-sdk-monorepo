import { StrictMode } from 'react';

import { render, waitFor } from '@testing-library/react';

import {
  WidgetDefinitionRegistry,
  WidgetDefinitionRegistryRootContext,
} from '@/domains/widgets/widget-definitions';
import { BUILT_IN_WIDGET_DEFINITIONS } from '@/domains/widgets/widget-definitions/built-in-definitions';
import { customWidgetKey } from '@/domains/widgets/widget-identity';
import { PLUGIN_ABILITY_DEFAULTS } from '@/domains/widgets/widget-identity/ability-defaults';

import { CustomWidgetsProviderAdapter } from './custom-widgets-provider-adapter';
import type { CustomWidgetComponent } from './types';

describe('CustomWidgetsProviderAdapter', () => {
  it('throws when error is provided', () => {
    const error = new Error('adapter error');

    expect(() =>
      render(
        <CustomWidgetsProviderAdapter error={error}>
          <div />
        </CustomWidgetsProviderAdapter>,
      ),
    ).toThrow(error);
  });

  it('registers customWidgetsMap entries into the plugin registry', async () => {
    const widget: CustomWidgetComponent = () => null;
    const customWidgetsMap = new Map<string, CustomWidgetComponent>([['example', widget]]);
    const widgetRegistry = new WidgetDefinitionRegistry(BUILT_IN_WIDGET_DEFINITIONS);

    render(
      <WidgetDefinitionRegistryRootContext.Provider value={widgetRegistry}>
        <CustomWidgetsProviderAdapter context={{ customWidgetsMap }}>
          <div data-testid="child" />
        </CustomWidgetsProviderAdapter>
      </WidgetDefinitionRegistryRootContext.Provider>,
    );

    await waitFor(() => {
      expect(widgetRegistry.has(customWidgetKey('example'))).toBe(true);
      expect(widgetRegistry.get(customWidgetKey('example'))?.visualization.Component).toBe(widget);
    });
  });

  describe('keeps the legacy tier equal to the current map', () => {
    const widgetA: CustomWidgetComponent = () => null;
    const widgetB: CustomWidgetComponent = () => null;

    const setup = (customWidgetsMap: Map<string, CustomWidgetComponent>) => {
      const registry = new WidgetDefinitionRegistry(BUILT_IN_WIDGET_DEFINITIONS);
      const tree = (map: Map<string, CustomWidgetComponent>) => (
        <WidgetDefinitionRegistryRootContext.Provider value={registry}>
          <CustomWidgetsProviderAdapter context={{ customWidgetsMap: map }}>
            <div />
          </CustomWidgetsProviderAdapter>
        </WidgetDefinitionRegistryRootContext.Provider>
      );
      const view = render(tree(customWidgetsMap));
      return {
        registry,
        rerender: (map: Map<string, CustomWidgetComponent>) => view.rerender(tree(map)),
        unmount: view.unmount,
      };
    };

    const expectRegistered = (
      registry: WidgetDefinitionRegistry,
      name: string,
      component: CustomWidgetComponent,
    ) => {
      expect(registry.get(customWidgetKey(name), 'legacy')?.visualization.Component).toBe(
        component,
      );
      expect(registry.get(`custom:${name}`)?.abilities).toBe(PLUGIN_ABILITY_DEFAULTS);
    };

    it('keeps A when a new map adds B (as the Vue useCustomWidgets does)', () => {
      const { registry, rerender } = setup(new Map([['a', widgetA]]));
      const version = registry.getVersion();

      rerender(
        new Map([
          ['a', widgetA],
          ['b', widgetB],
        ]),
      );

      expectRegistered(registry, 'a', widgetA);
      expectRegistered(registry, 'b', widgetB);
      // Only B was registered: A, unchanged, was not touched.
      expect(registry.getVersion()).toBe(version + 1);
    });

    it('does not touch the registry for a new map with the same entries', () => {
      const { registry, rerender } = setup(new Map([['a', widgetA]]));
      const version = registry.getVersion();

      rerender(new Map([['a', widgetA]]));

      expect(registry.getVersion()).toBe(version);
    });

    it('keeps the widgets under StrictMode (mount, cleanup, mount)', () => {
      const registry = new WidgetDefinitionRegistry(BUILT_IN_WIDGET_DEFINITIONS);

      render(
        <StrictMode>
          <WidgetDefinitionRegistryRootContext.Provider value={registry}>
            <CustomWidgetsProviderAdapter context={{ customWidgetsMap: new Map([['a', widgetA]]) }}>
              <div />
            </CustomWidgetsProviderAdapter>
          </WidgetDefinitionRegistryRootContext.Provider>
        </StrictMode>,
      );

      expectRegistered(registry, 'a', widgetA);
      expect(registry.getAll('legacy')).toHaveLength(1);
    });

    it('replaces the component of a key', () => {
      const { registry, rerender } = setup(new Map([['a', widgetA]]));

      rerender(new Map([['a', widgetB]]));

      expectRegistered(registry, 'a', widgetB);
      expect(registry.getAll('legacy')).toHaveLength(1);
    });

    it('removes a key dropped from the map, keeping the others', () => {
      const { registry, rerender } = setup(
        new Map([
          ['a', widgetA],
          ['b', widgetB],
        ]),
      );

      rerender(new Map([['b', widgetB]]));

      expect(registry.has(customWidgetKey('a'))).toBe(false);
      expectRegistered(registry, 'b', widgetB);
    });

    it('clears every widget on unmount', () => {
      const { registry, unmount } = setup(
        new Map([
          ['a', widgetA],
          ['b', widgetB],
        ]),
      );

      unmount();

      expect(registry.getAll('legacy')).toEqual([]);
    });
  });
});
