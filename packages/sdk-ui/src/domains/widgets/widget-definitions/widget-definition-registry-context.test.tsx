import { type ReactNode, useEffect } from 'react';

import { act, render, renderHook } from '@testing-library/react';

import { PLUGIN_ABILITY_DEFAULTS } from '../widget-identity/ability-defaults';
import { customWidgetKey } from '../widget-identity/widget-key';
import { BUILT_IN_WIDGET_DEFINITIONS } from './built-in-definitions';
import type { ErasedWidgetDefinition } from './types';
import type {
  InternalWidgetDefinitions,
  ReadonlyWidgetDefinitionRegistry,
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
        views: [] as ReadonlyWidgetDefinitionRegistry[],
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
      expect(seen.roots[0]).toBe(root);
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

  describe('one registry per mount point', () => {
    /** Mounts the provider with a definitions list that can be swapped, over one view reader. */
    const renderWithDefinitions = (definitions: readonly ErasedWidgetDefinition[]) => {
      const seen: { root: WidgetDefinitionRegistry; view: ReadonlyWidgetDefinitionRegistry }[] = [];
      const Reader = () => {
        const view = useWidgetDefinitionRegistry();
        const root = useWidgetDefinitionRegistryRoot();
        seen.push({ root, view });
        return null;
      };
      const tree = (current: readonly ErasedWidgetDefinition[]) => (
        <WidgetDefinitionRegistryProvider
          internalDefinitions={BUILT_IN_WIDGET_DEFINITIONS}
          definitions={current}
        >
          <Reader />
        </WidgetDefinitionRegistryProvider>
      );
      const { rerender } = render(tree(definitions));
      const first = seen[0];
      if (!first) throw new Error('The reader did not render');
      return {
        seen,
        root: first.root,
        rerender: (next: readonly ErasedWidgetDefinition[]) => rerender(tree(next)),
      };
    };

    it('keeps its registry and reconciles the plugin tier when a new definitions list arrives', async () => {
      const kept = definitionOf('kept');
      const dropped = definitionOf('dropped');
      const added = definitionOf('added');
      const { seen, root, rerender } = renderWithDefinitions([kept, dropped]);

      // A new list, as an inline `plugins={[plugin]}` array gives on every parent render.
      rerender([kept, added]);
      await act(async () => {});

      expect(seen.at(-1)?.root).toBe(root);
      expect(root.get(kept.key, 'plugin')).toBe(kept);
      expect(root.get(added.key, 'plugin')).toBe(added);
      expect(root.has(dropped.key, 'plugin')).toBe(false);
      // The reader sees the reconciled tier through a new view.
      expect(seen.at(-1)?.view.has(added.key)).toBe(true);
    });

    it('leaves a key whose definition is unchanged untouched', async () => {
      const kept = definitionOf('kept');
      const { root, rerender } = renderWithDefinitions([kept]);
      const version = root.getVersion();

      rerender([kept]);
      await act(async () => {});

      expect(root.getVersion()).toBe(version);
    });

    it('keeps the first of two definitions sharing a key, and keeps it across a new list', async () => {
      const first = definitionOf('shared-key');
      const second = definitionOf('shared-key');
      const { root, rerender } = renderWithDefinitions([first, second]);

      expect(root.get(first.key, 'plugin')).toBe(first);

      // A new list in the same order resolves to the same winner, not to the later definition.
      rerender([first, second]);
      await act(async () => {});

      expect(root.get(first.key, 'plugin')).toBe(first);
    });

    it('serves the legacy widget again when a plugin shadowing its key leaves the list', async () => {
      const legacy = definitionOf('shared-widget');
      const plugin = definitionOf('shared-widget');
      const unrelated = definitionOf('unrelated');
      const { root, rerender } = renderWithDefinitions([]);
      act(() => root.register(legacy, 'legacy'));

      rerender([plugin]);
      await act(async () => {});
      expect(root.get(legacy.key)).toBe(plugin);

      rerender([unrelated]);
      await act(async () => {});

      expect(root.get(legacy.key)).toBe(legacy);
      expect(root.has(legacy.key, 'plugin')).toBe(false);
    });

    it('reconciles the plugin tier before the children run their effects', () => {
      const added = definitionOf('added-in-effect');
      const seenInEffect: boolean[] = [];
      const EffectReader = ({ pass }: { pass: number }) => {
        const root = useWidgetDefinitionRegistryRoot();
        useEffect(() => {
          seenInEffect.push(root.has(added.key));
        }, [root, pass]);
        return null;
      };
      const tree = (definitions: readonly ErasedWidgetDefinition[], pass: number) => (
        <WidgetDefinitionRegistryProvider
          internalDefinitions={BUILT_IN_WIDGET_DEFINITIONS}
          definitions={definitions}
        >
          <EffectReader pass={pass} />
        </WidgetDefinitionRegistryProvider>
      );
      const { rerender } = render(tree([], 0));

      rerender(tree([added], 1));

      // The child's effect runs after the provider's layout effect reconciled the new list.
      expect(seenInEffect).toEqual([false, true]);
    });

    it('keeps the legacy tier across a new definitions list', async () => {
      const legacy = definitionOf('legacy-widget');
      const { root, rerender } = renderWithDefinitions([]);
      act(() => root.register(legacy, 'legacy'));

      rerender([definitionOf('plugin-widget')]);
      await act(async () => {});

      expect(root.get(legacy.key, 'legacy')).toBe(legacy);
    });
  });
});
