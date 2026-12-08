/** @vitest-environment jsdom */
import { HookAdapter } from '@sisense/sdk-ui-preact/internal';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ref } from 'vue';

import { useComposedDashboard } from './use-composed-dashboard';
import { useJtdWidget } from './use-jtd-widget';

vi.mock('@sisense/sdk-ui-preact/internal', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@sisense/sdk-ui-preact/internal')>();
  return {
    ...actual,
    HookAdapter: vi.fn().mockImplementation(function () {
      return {
        subscribe: vi.fn(),
        run: vi.fn(),
        destroy: vi.fn(),
      };
    }),
  };
});

const { connectorOf } = vi.hoisted(() => ({
  connectorOf: (name: string) => () => ({
    name,
    propsObserver: { setValue: vi.fn() },
    providerComponent: vi.fn(),
  }),
}));

vi.mock('../helpers/context-connectors', () => ({
  createPluginContextConnector: vi.fn(connectorOf('plugin')),
  createSisenseContextConnector: vi.fn(connectorOf('sisense')),
  createThemeContextConnector: vi.fn(connectorOf('theme')),
}));

vi.mock('./use-tracking', () => ({
  useTracking: vi.fn(() => ({ hasTrackedRef: ref(false) })),
}));

vi.mock('vue', async (importOriginal) => ({
  ...(await importOriginal<typeof import('vue')>()),
  onBeforeUnmount: vi.fn(),
}));

/** Names of the context connectors the last `HookAdapter` was created with. */
const connectedContexts = (): string[] => {
  const connectors = vi.mocked(HookAdapter).mock.calls.at(-1)?.[1] ?? [];
  return connectors.map((connector) => (connector as unknown as { name: string }).name);
};

/**
 * Both composables render widgets, which read the widget definition registry. The plugin context
 * connector mounts the registry, so each of them must connect it.
 */
describe('plugin context wiring', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('useComposedDashboard connects the plugin context', () => {
    useComposedDashboard({ widgets: [] });

    expect(connectedContexts()).toContain('plugin');
  });

  it('useJtdWidget connects the plugin context', () => {
    useJtdWidget(null, { enabled: true, targets: [] });

    expect(connectedContexts()).toContain('plugin');
  });
});
