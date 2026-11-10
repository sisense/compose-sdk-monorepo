import { type ReactNode, useMemo } from 'react';

import { act, render, renderHook } from '@testing-library/react';

import { PLUGIN_ABILITY_DEFAULTS } from '../widget-identity/ability-defaults';
import { customWidgetKey } from '../widget-identity/widget-key';
import { BUILT_IN_WIDGET_DEFINITIONS } from './built-in-definitions';
import type { ErasedWidgetDefinition } from './types';
import type {
  InternalWidgetDefinitions,
  WidgetDefinitionRegistry,
} from './widget-definition-registry';
import {
  useWidgetDefinitionRegistry,
  useWidgetDefinitionRegistryRoot,
  WIDGET_DEFINITION_REGISTRY_MISSING_MESSAGE,
  WidgetDefinitionRegistryProvider,
} from './widget-definition-registry-context';

const definitionOf = (name: string): ErasedWidgetDefinition => ({
  key: customWidgetKey(name),
  displayName: name,
  abilities: PLUGIN_ABILITY_DEFAULTS,
  visualization: { Component: () => null },
});

const renderRegistry = (
  definitions?: readonly ErasedWidgetDefinition[],
  internalDefinitions: InternalWidgetDefinitions = BUILT_IN_WIDGET_DEFINITIONS,
) =>
  renderHook(() => useWidgetDefinitionRegistry(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <WidgetDefinitionRegistryProvider
        internalDefinitions={internalDefinitions}
        definitions={definitions}
      >
        {children}
      </WidgetDefinitionRegistryProvider>
    ),
  });

describe('useWidgetDefinitionRegistry', () => {
  it('throws outside a WidgetDefinitionRegistryProvider', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(() => renderHook(() => useWidgetDefinitionRegistry())).toThrow(
      WIDGET_DEFINITION_REGISTRY_MISSING_MESSAGE,
    );
  });
});

describe('useWidgetDefinitionRegistryRoot', () => {
  it('throws outside a WidgetDefinitionRegistryProvider', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(() => renderHook(() => useWidgetDefinitionRegistryRoot())).toThrow(
      WIDGET_DEFINITION_REGISTRY_MISSING_MESSAGE,
    );
  });
});

describe('WidgetDefinitionRegistryProvider', () => {
  it('registers the given definitions into the plugin tier', () => {
    const definition = definitionOf('my-widget');

    const registry = renderRegistry([definition]).result.current;

    expect(registry.get(definition.key, 'plugin')).toBe(definition);
  });

  it('provides a registry holding only the built-ins when no definitions are given', () => {
    const registry = renderRegistry().result.current;

    expect(registry.getAll('plugin')).toEqual([]);
    expect(registry.has(customWidgetKey('tabber-buttons'))).toBe(true);
  });

  it('reads the internal definitions it is given', () => {
    const internal = definitionOf('my-internal');

    const registry = renderRegistry(undefined, new Map([[internal.key, internal]])).result.current;

    expect(registry.get(internal.key, 'internal')).toBe(internal);
    expect(registry.has('line')).toBe(false);
  });

  it('serves the built-in definitions from the table it is given', () => {
    const registry = renderRegistry().result.current;

    expect(registry.get('line')).toBe(BUILT_IN_WIDGET_DEFINITIONS.get('line'));
  });

  it('keeps the same registry across renders while the definitions are unchanged', () => {
    const { result, rerender } = renderRegistry();
    const first = result.current;

    rerender();

    expect(result.current).toBe(first);
  });

  describe('view and root', () => {
    /** Mounts a provider with one view reader and one root reader that count their renders. */
    const renderReaders = () => {
      const seen = {
        views: [] as WidgetDefinitionRegistry[],
        roots: [] as WidgetDefinitionRegistry[],
      };
      const ViewReader = () => {
        seen.views.push(useWidgetDefinitionRegistry());
        return null;
      };
      const RootReader = () => {
        seen.roots.push(useWidgetDefinitionRegistryRoot());
        return null;
      };
      const view = render(
        <WidgetDefinitionRegistryProvider internalDefinitions={BUILT_IN_WIDGET_DEFINITIONS}>
          <ViewReader />
          <RootReader />
        </WidgetDefinitionRegistryProvider>,
      );
      const root = seen.roots[0];
      if (!root) throw new Error('The root reader did not render');
      return { seen, root, unmount: view.unmount };
    };

    it('gives view readers a new view on a change, and leaves root readers alone', async () => {
      const { seen, root } = renderReaders();

      act(() => root.register(definitionOf('late'), 'plugin'));
      // The view update runs in a microtask after the change.
      await act(async () => {});

      expect(seen.views).toHaveLength(2);
      expect(seen.views[1]).not.toBe(seen.views[0]);
      expect(seen.views[1]?.has(customWidgetKey('late'))).toBe(true);
      expect(seen.roots).toHaveLength(1);
      expect(seen.views[1]?.root).toBe(root);
    });

    it('unsubscribes from the registry on unmount', () => {
      const { root, unmount } = renderReaders();

      unmount();
      // The provider's listener reads the version: a listener left behind would call it.
      const getVersion = vi.spyOn(root, 'getVersion');
      root.register(definitionOf('after-unmount'), 'plugin');

      expect(getVersion).not.toHaveBeenCalled();
      getVersion.mockRestore();
    });
  });

  it('gives readers a new view for a registry created on new definitions, whatever its version', async () => {
    const LATE_KEY = customWidgetKey('late');
    const seen: { root: WidgetDefinitionRegistry; hasLate: boolean }[] = [];
    // Keys a render-time value on the view, as the abilities and menu readers do.
    const MemoReader = () => {
      const view = useWidgetDefinitionRegistry();
      const hasLate = useMemo(() => view.has(LATE_KEY), [view]);
      seen.push({ root: view.root, hasLate });
      return null;
    };
    const tree = (definitions: readonly ErasedWidgetDefinition[]) => (
      <WidgetDefinitionRegistryProvider
        internalDefinitions={BUILT_IN_WIDGET_DEFINITIONS}
        definitions={definitions}
      >
        <MemoReader />
      </WidgetDefinitionRegistryProvider>
    );
    const view = render(tree([]));
    const firstRoot = seen[0]?.root;
    if (!firstRoot) throw new Error('The reader did not render');
    // The first registry reaches version 3.
    act(() => ['a', 'b', 'c'].forEach((name) => firstRoot.register(definitionOf(name), 'plugin')));
    await act(async () => {});

    // New definitions create a new registry at version 1; two changes bring it to 3 before the
    // deferred update runs.
    view.rerender(tree([definitionOf('swapped')]));
    const newRoot = seen.at(-1)?.root;
    if (!newRoot || newRoot === firstRoot) throw new Error('The registry was not re-created');
    newRoot.register(definitionOf('other'), 'plugin');
    newRoot.register(definitionOf('late'), 'plugin');
    expect(newRoot.getVersion()).toBe(firstRoot.getVersion());
    await act(async () => {});

    expect(seen.at(-1)?.hasLate).toBe(true);
  });
});
