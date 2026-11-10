import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { Plugin } from './types.js';
import { useValidatedPlugins } from './use-validated-plugins.js';

const widgetPlugin = (name: string, requiredApiVersion = '^2.0.0'): Plugin => ({
  name,
  version: '1.0.0',
  requiredApiVersion,
  pluginType: 'widget',
  customWidget: {
    name: `${name}-widget`,
    displayName: name,
    visualization: { Component: () => null },
  },
});

describe('useValidatedPlugins', () => {
  let consoleWarnSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    vi.stubGlobal('__PACKAGE_VERSION__', '2.0.0');
    consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    consoleWarnSpy.mockRestore();
    vi.unstubAllGlobals();
  });

  it('returns the valid widget plugins and the definitions of their custom widgets', () => {
    const valid = widgetPlugin('valid');

    const { result } = renderHook(() =>
      useValidatedPlugins([valid, widgetPlugin('invalid', '^100.0.0')]),
    );

    expect(result.current.widgetPlugins).toEqual([valid]);
    expect(result.current.widgetDefinitions.map((definition) => definition.key)).toEqual([
      'custom:valid-widget',
    ]);
  });

  it('validates a plugins list once across re-renders', () => {
    const plugins = [widgetPlugin('invalid', '^100.0.0')];

    const { result, rerender } = renderHook(() => useValidatedPlugins(plugins));
    const first = result.current;
    rerender();
    rerender();

    expect(result.current).toBe(first);
    expect(consoleWarnSpy).toHaveBeenCalledTimes(1);
    expect(consoleWarnSpy).toHaveBeenCalledWith(expect.stringContaining('requires API versions'));
  });
});
