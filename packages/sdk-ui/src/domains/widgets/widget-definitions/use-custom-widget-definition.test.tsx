import type { ReactNode } from 'react';

import { act, render, renderHook } from '@testing-library/react';

import { PLUGIN_ABILITY_DEFAULTS } from '../widget-identity/ability-defaults';
import { customWidgetKey } from '../widget-identity/widget-key';
import { BUILT_IN_WIDGET_DEFINITIONS } from './built-in-definitions';
import type { ErasedWidgetDefinition } from './types';
import { useCustomWidgetDefinition } from './use-custom-widget-definition';
import type { WidgetDefinitionRegistry } from './widget-definition-registry';
import {
  useWidgetDefinitionRegistryRoot,
  WIDGET_DEFINITION_REGISTRY_MISSING_MESSAGE,
  WidgetDefinitionRegistryProvider,
} from './widget-definition-registry-context';

const LATE = customWidgetKey('late');

const definitionOf = (key: `custom:${string}`): ErasedWidgetDefinition => ({
  key,
  displayName: key,
  abilities: PLUGIN_ABILITY_DEFAULTS,
  visualization: { Component: () => null },
});

const Providers = ({ children }: { children: ReactNode }) => (
  <WidgetDefinitionRegistryProvider internalDefinitions={BUILT_IN_WIDGET_DEFINITIONS}>
    {children}
  </WidgetDefinitionRegistryProvider>
);

/** Runs the deferred registry view update, scheduled in a microtask after a change. */
const flushRegistryUpdate = () => act(async () => {});

describe('useCustomWidgetDefinition', () => {
  it('throws without a registry provider', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(() => renderHook(() => useCustomWidgetDefinition(LATE))).toThrow(
      WIDGET_DEFINITION_REGISTRY_MISSING_MESSAGE,
    );

    consoleError.mockRestore();
  });

  it('gives a custom key with nothing registered under it no definition', () => {
    const { result } = renderHook(() => useCustomWidgetDefinition(LATE), { wrapper: Providers });

    expect(result.current).toBeUndefined();
  });

  it('gives a custom key the definition registered after the first render', async () => {
    const seen: (ErasedWidgetDefinition | undefined)[] = [];
    const roots: WidgetDefinitionRegistry[] = [];
    const CustomReader = () => {
      seen.push(useCustomWidgetDefinition(LATE));
      return null;
    };
    const RootProbe = () => {
      roots.push(useWidgetDefinitionRegistryRoot());
      return null;
    };
    render(
      <Providers>
        <RootProbe />
        <CustomReader />
      </Providers>,
    );
    expect(seen.at(-1)).toBeUndefined();
    const root = roots[0];
    if (!root) throw new Error('The root probe did not render');

    act(() => root.register(definitionOf(LATE), 'plugin'));
    await flushRegistryUpdate();

    expect(seen.at(-1)?.key).toBe(LATE);
  });
});
