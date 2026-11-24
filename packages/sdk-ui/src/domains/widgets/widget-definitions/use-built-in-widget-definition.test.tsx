import type { ReactNode } from 'react';

import { act, render, renderHook } from '@testing-library/react';

import { UNKNOWN_WIDGET_ABILITIES } from '../widget-identity/ability-defaults';
import { customWidgetKey } from '../widget-identity/widget-key';
import { eraseWidgetDefinition } from './erase-widget-definition';
import type { ErasedWidgetDefinition } from './types';
import { useBuiltInWidgetDefinition } from './use-built-in-widget-definition';
import type {
  InternalWidgetDefinitions,
  WidgetDefinitionRegistry,
} from './widget-definition-registry';
import {
  useWidgetDefinitionRegistryRoot,
  WIDGET_DEFINITION_REGISTRY_MISSING_MESSAGE,
  WidgetDefinitionRegistryProvider,
} from './widget-definition-registry-context';

const pivotBody = () => null;

const internalDefinitions: InternalWidgetDefinitions = new Map([
  [
    'pivot',
    eraseWidgetDefinition({
      key: 'pivot',
      displayName: 'Pivot',
      abilities: UNKNOWN_WIDGET_ABILITIES,
      visualization: { Component: pivotBody },
    }),
  ],
]);

const Providers = ({ children }: { children: ReactNode }) => (
  <WidgetDefinitionRegistryProvider internalDefinitions={internalDefinitions}>
    {children}
  </WidgetDefinitionRegistryProvider>
);

/** Runs the deferred registry view update, scheduled in a microtask after a change. */
const flushRegistryUpdate = () => act(async () => {});

describe('useBuiltInWidgetDefinition', () => {
  it('throws without a registry provider', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(() => renderHook(() => useBuiltInWidgetDefinition('pivot'))).toThrow(
      WIDGET_DEFINITION_REGISTRY_MISSING_MESSAGE,
    );

    consoleError.mockRestore();
  });

  it('gives a built-in key the definition the registry was created with', () => {
    const { result } = renderHook(() => useBuiltInWidgetDefinition('pivot'), {
      wrapper: Providers,
    });

    expect(result.current?.visualization.Component).toBe(pivotBody);
  });

  it('gives a built-in key the registry was created without no definition', () => {
    const { result } = renderHook(() => useBuiltInWidgetDefinition('line'), {
      wrapper: Providers,
    });

    expect(result.current).toBeUndefined();
  });

  it('does not re-render its reader when something is registered', async () => {
    const seen: (ErasedWidgetDefinition | undefined)[] = [];
    const roots: WidgetDefinitionRegistry[] = [];
    const BuiltInReader = () => {
      seen.push(useBuiltInWidgetDefinition('pivot'));
      return null;
    };
    const RootProbe = () => {
      roots.push(useWidgetDefinitionRegistryRoot());
      return null;
    };
    render(
      <Providers>
        <RootProbe />
        <BuiltInReader />
      </Providers>,
    );
    const rendersBefore = seen.length;
    const root = roots[0];
    if (!root) throw new Error('The root probe did not render');

    act(() =>
      root.register(
        eraseWidgetDefinition({
          key: customWidgetKey('late'),
          displayName: 'Late',
          abilities: UNKNOWN_WIDGET_ABILITIES,
          visualization: { Component: () => null },
        }),
        'plugin',
      ),
    );
    await flushRegistryUpdate();

    expect(seen).toHaveLength(rendersBefore);
  });
});
