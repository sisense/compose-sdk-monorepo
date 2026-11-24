import { type ReactNode } from 'react';

import { render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { TabberButtonsWidget } from '@/domains/widgets/components/tabber-buttons-widget';
import {
  type ReadonlyWidgetDefinitionRegistry,
  useWidgetDefinitionRegistry,
} from '@/domains/widgets/widget-definitions';
import { abilitiesOfKey } from '@/domains/widgets/widget-identity';
import { customWidgetKey } from '@/domains/widgets/widget-identity';

import { SisenseContextProvider } from '../contexts/sisense-context/sisense-context-provider.js';
import { CustomPluginContextProvider } from './custom-plugin-context-provider.js';
import type { Plugin } from './types.js';
import { usePlugins } from './use-plugins.js';

vi.mock('../app/client-application', () => ({
  // Never resolves: the provider renders its children without a client application.
  createClientApplication: vi.fn(() => new Promise(() => {})),
}));

const widgetPlugin = (
  customWidgetName: string,
  overrides: Partial<Plugin> = {},
  abilities?: NonNullable<Plugin['customWidget']>['abilities'],
): Plugin => ({
  name: `${customWidgetName}-plugin`,
  version: '1.0.0',
  requiredApiVersion: '^2.0.0',
  pluginType: 'widget',
  customWidget: {
    name: customWidgetName,
    displayName: 'Plugin Widget',
    visualization: { Component: () => null },
    ...(abilities && { abilities }),
  },
  ...overrides,
});

type Probe = {
  registry: ReadonlyWidgetDefinitionRegistry;
  hasPlugin: (name: string) => boolean;
};

/** The two mount points; `CustomPluginContextProvider` is what the Angular/Vue connector mounts. */
const MOUNT_POINTS = [
  {
    name: 'SisenseContextProvider',
    mount: (plugins: Plugin[], child: ReactNode) => (
      <SisenseContextProvider url="http://localhost" token="token" plugins={plugins}>
        {child}
      </SisenseContextProvider>
    ),
  },
  {
    name: 'CustomPluginContextProvider (Angular/Vue connector)',
    mount: (plugins: Plugin[], child: ReactNode) => (
      <CustomPluginContextProvider context={{ plugins }}>{child}</CustomPluginContextProvider>
    ),
  },
] as const;

describe.each(MOUNT_POINTS)('$name', ({ mount }) => {
  let consoleWarnSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    vi.stubGlobal('__PACKAGE_VERSION__', '2.0.0');
    consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    consoleWarnSpy.mockRestore();
    vi.unstubAllGlobals();
  });

  const renderProbe = async (plugins: Plugin[]): Promise<Probe> => {
    const probes: Probe[] = [];
    const ProbeComponent = () => {
      const registry = useWidgetDefinitionRegistry();
      const { hasPlugin } = usePlugins();
      probes.push({ registry, hasPlugin });
      return null;
    };
    render(mount(plugins, <ProbeComponent />));
    // SisenseContextProvider mounts its children once translations are initialized.
    await waitFor(() => expect(probes.length).toBeGreaterThan(0));
    return probes[probes.length - 1];
  };

  it("resolves a plugin's declared abilities through the registry it mounts", async () => {
    const plugins = [widgetPlugin('static-widget', {}, { data: 'none', duplicable: false })];

    const { registry, hasPlugin } = await renderProbe(plugins);

    expect(abilitiesOfKey('custom:static-widget', registry)).toMatchObject({
      data: 'none',
      duplicable: false,
    });
    expect(hasPlugin('static-widget-plugin')).toBe(true);
  });

  it('serves the built-in definitions, the tabber included', async () => {
    const { registry } = await renderProbe([]);

    expect(registry.get('line', 'internal')?.key).toBe('line');
    expect(registry.get(customWidgetKey('tabber-buttons'))?.visualization.Component).toBe(
      TabberButtonsWidget,
    );
  });

  it('keeps the built-in tabber over a plugin named tabber-buttons, with one warning', async () => {
    const { registry } = await renderProbe([widgetPlugin('tabber-buttons')]);

    expect(registry.get(customWidgetKey('tabber-buttons'))?.visualization.Component).toBe(
      TabberButtonsWidget,
    );
    expect(consoleWarnSpy).toHaveBeenCalledTimes(1);
    expect(consoleWarnSpy).toHaveBeenCalledWith(expect.stringContaining('[Plugin]'));
  });

  it('validates the plugins once: an invalid plugin warns exactly once', async () => {
    const { hasPlugin } = await renderProbe([
      widgetPlugin('invalid', { requiredApiVersion: '^100.0.0' }),
    ]);

    expect(hasPlugin('invalid-plugin')).toBe(false);
    expect(consoleWarnSpy).toHaveBeenCalledTimes(1);
    expect(consoleWarnSpy).toHaveBeenCalledWith(expect.stringContaining('requires API versions'));
  });
});

describe('SisenseContextProvider with a malformed plugin', () => {
  beforeEach(() => {
    vi.stubGlobal('__PACKAGE_VERSION__', '2.0.0');
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('reports a plugin that fails validation through its error boundary', async () => {
    const onError = vi.fn();
    // Untyped JS can pass a plugin without `requiredApiVersion`; validation then throws.
    const malformed = { name: 'bad', version: '1', pluginType: 'widget' } as unknown as Plugin;

    expect(() =>
      render(
        <SisenseContextProvider
          url="http://localhost"
          token="token"
          plugins={[malformed]}
          onError={onError}
        >
          <div />
        </SisenseContextProvider>,
      ),
    ).not.toThrow();
    await waitFor(() => expect(onError).toHaveBeenCalledTimes(1));
    expect(onError.mock.calls[0][0]).toBeInstanceOf(TypeError);
  });
});
