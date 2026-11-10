import { render, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import {
  useWidgetDefinitionRegistry,
  WIDGET_DEFINITION_REGISTRY_MISSING_MESSAGE,
} from '@/domains/widgets/widget-definitions';

import { PluginProvider } from './plugin-provider.js';
import { usePlugins } from './use-plugins.js';
import type { AnyWidgetPlugin } from './widget-plugins/types.js';

const widgetPlugin: AnyWidgetPlugin = {
  name: 'test-plugin',
  version: '1.0.0',
  requiredApiVersion: '^2.0.0',
  pluginType: 'widget',
};

describe('PluginProvider', () => {
  it('should render children', () => {
    const { container } = render(
      <PluginProvider widgetPlugins={[]}>
        <div>Test Child</div>
      </PluginProvider>,
    );

    expect(container.textContent).toBe('Test Child');
  });

  it('should provide the given widget plugins to usePlugins', () => {
    const { result } = renderHook(() => usePlugins(), {
      wrapper: ({ children }) => (
        <PluginProvider widgetPlugins={[widgetPlugin]}>{children}</PluginProvider>
      ),
    });

    expect(result.current.getPlugin('test-plugin')).toBe(widgetPlugin);
  });

  it('should not mount the widget definition registry', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(() =>
      renderHook(() => useWidgetDefinitionRegistry(), {
        wrapper: ({ children }) => <PluginProvider widgetPlugins={[]}>{children}</PluginProvider>,
      }),
    ).toThrow(WIDGET_DEFINITION_REGISTRY_MISSING_MESSAGE);
  });
});
