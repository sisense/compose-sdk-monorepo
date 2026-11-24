import { type ReactNode } from 'react';

import { act, render, renderHook } from '@testing-library/react';

import { getWidgetMetadata } from '@/domains/widgets/built-in-widgets/get-widget-metadata';
import { BUILT_IN_WIDGET_DEFINITIONS } from '@/domains/widgets/widget-definitions/built-in-definitions';
import type { ErasedWidgetDefinition } from '@/domains/widgets/widget-definitions/types';
import { WidgetDefinitionRegistryProvider } from '@/domains/widgets/widget-definitions/widget-definition-registry-context';
import { PLUGIN_ABILITY_DEFAULTS } from '@/domains/widgets/widget-identity/ability-defaults';
import { customWidgetKey } from '@/domains/widgets/widget-identity/widget-key';
import type { WidgetMetadata } from '@/domains/widgets/widget-metadata/types';
import type { Plugin } from '@/infra/plugins/types';
import { getValidPlugins } from '@/infra/plugins/validate-plugins';
import { toLegacyWidgetDefinition } from '@/infra/plugins/widget-plugins/to-legacy-widget-definition';
import { toWidgetDefinition } from '@/infra/plugins/widget-plugins/to-widget-definition';

import * as SisenseInternal from './index';

/**
 * The metadata hook has to be reachable from the entry a consumer imports, not only from its
 * source module, so every call below goes through the entry namespace: removing the barrel line
 * fails this file. The provider is deliberately NOT exported, so the test mounts it from source —
 * a consumer gets it from `SisenseContextProvider`.
 */
const PLUGIN_KEY = customWidgetKey('some-plugin');

const pluginDefinition: ErasedWidgetDefinition = {
  key: PLUGIN_KEY,
  displayName: 'Some plugin',
  abilities: PLUGIN_ABILITY_DEFAULTS,
  dataPanel: { config: { inputs: [{ name: 'value', type: 'measure', minItems: 1 }] } },
  visualization: { Component: () => null },
};

const renderMetadataFromEntry = (definitions?: readonly ErasedWidgetDefinition[]) =>
  renderHook(() => SisenseInternal.useWidgetMetadata(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <WidgetDefinitionRegistryProvider
        internalDefinitions={BUILT_IN_WIDGET_DEFINITIONS}
        definitions={definitions}
      >
        {children}
      </WidgetDefinitionRegistryProvider>
    ),
  });

/**
 * Mounts a reader of the entry's hook under a provider, collecting every array it is rendered
 * with, and lets the caller hand the provider a new definitions list.
 */
const renderReaderFromEntry = (definitions: readonly ErasedWidgetDefinition[]) => {
  const seen: (readonly WidgetMetadata[])[] = [];
  const Reader = () => {
    seen.push(SisenseInternal.useWidgetMetadata());
    return null;
  };
  const tree = (next: readonly ErasedWidgetDefinition[]) => (
    <WidgetDefinitionRegistryProvider
      internalDefinitions={BUILT_IN_WIDGET_DEFINITIONS}
      definitions={next}
    >
      <Reader />
    </WidgetDefinitionRegistryProvider>
  );
  const { rerender } = render(tree(definitions));
  return { seen, rerender: (next: readonly ErasedWidgetDefinition[]) => rerender(tree(next)) };
};

const keysOf = (metadata: readonly WidgetMetadata[]) => metadata.map(({ key }) => key);

describe('useWidgetMetadata on the sisense-internal entry', () => {
  it('is exported as a runtime value by the entry', () => {
    expect(typeof SisenseInternal.useWidgetMetadata).toBe('function');
  });

  it('opens with the built-in metadata, entry for entry, in getWidgetMetadata order', () => {
    const { result } = renderMetadataFromEntry([pluginDefinition]);

    const builtIns = getWidgetMetadata();
    expect(result.current.slice(0, builtIns.length)).toEqual([...builtIns]);
    expect(keysOf(result.current.slice(0, builtIns.length))).toEqual(keysOf([...builtIns]));
  });

  it('lists a registered plugin by its custom key, with its metadata and without its body', () => {
    const { result } = renderMetadataFromEntry([pluginDefinition]);

    const keys = keysOf(result.current);
    expect(new Set(keys).size).toBe(keys.length);
    const plugin = result.current.find(({ key }) => key === PLUGIN_KEY);
    expect(plugin).toBeDefined();
    expect(plugin?.displayName).toBe('Some plugin');
    expect(plugin?.abilities).toEqual(PLUGIN_ABILITY_DEFAULTS);
    expect(plugin?.dataPanel?.config).toEqual(pluginDefinition.dataPanel?.config);
    expect(Object.keys(plugin ?? {})).not.toContain('visualization');
  });

  it('tells a custom entry by its family and name, not by the shape of its key', () => {
    // Built through the real builders, so the test covers what a plugin and a `useCustomWidgets`
    // registration actually put in the registry, not a hand-written definition.
    const { result } = renderMetadataFromEntry([
      toWidgetDefinition(
        {
          name: 'some-plugin',
          displayName: 'Some plugin',
          visualization: { Component: () => null },
        },
        'some-plugin-manifest',
      ),
      toLegacyWidgetDefinition('legacy-type', () => null),
    ]);

    const withoutFamily = keysOf(result.current.filter(({ widgetType }) => !widgetType));
    expect(withoutFamily).toEqual([]);

    const customEntries = result.current.filter(({ widgetType }) => widgetType === 'custom');
    expect(customEntries.map(({ key }) => key)).toEqual([
      'custom:tabber-buttons',
      PLUGIN_KEY,
      customWidgetKey('legacy-type'),
    ]);
    expect(customEntries.map(({ customWidgetType }) => customWidgetType)).toEqual([
      'tabber-buttons',
      'some-plugin',
      'legacy-type',
    ]);

    const builtIns = getWidgetMetadata();
    const builtInEntries = result.current.slice(0, builtIns.length);
    const builtInsWithName = keysOf(
      builtInEntries.filter(({ customWidgetType }) => customWidgetType),
    );
    expect(builtInsWithName).toEqual([]);
    expect(builtInEntries).toEqual([...builtIns]);
  });

  it('hands every entry out as data that survives structuredClone and JSON, plugins included', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    // The whole path a plugin takes: a manifest from host code, validated, mapped, registered.
    const plugin = {
      name: 'some-plugin-manifest',
      version: '1.0.0',
      requiredApiVersion: '*',
      pluginType: 'widget',
      customWidget: {
        name: 'some-plugin',
        displayName: 'Some plugin',
        visualization: { Component: () => null },
        dataPanel: {
          config: {
            inputs: [
              {
                name: 'value',
                type: 'measure',
                format: () => 'x',
                maxItems: Infinity,
                visibleWhen: { path: 'settings.mode', in: [undefined, 'advanced'] },
              },
            ],
          },
        },
      },
    } as unknown as Plugin;
    const [validated] = getValidPlugins([plugin], __PACKAGE_VERSION__);
    const { customWidget } = validated;
    if (!customWidget) {
      throw new Error('the plugin above declares a custom widget; validation must keep it');
    }

    const { result } = renderMetadataFromEntry([toWidgetDefinition(customWidget, validated.name)]);

    // structuredClone throws on the first value that is not plain data, so this is the promise
    // itself: before the data panel was made plain at registration, the manifest's function
    // reached the entry and the clone threw.
    expect(result.current).toEqual(structuredClone(result.current.map((entry) => ({ ...entry }))));
    // And the same through JSON, the third serializer the promise names: a host that caches an
    // entry as JSON reads back what it stored. A value JSON alone changes — a non-finite number,
    // an `undefined` array element — is dropped at registration rather than written as `null`
    // here.
    expect(JSON.parse(JSON.stringify(result.current))).toEqual(
      result.current.map((entry) => ({ ...entry })),
    );
    expect(result.current.find(({ key }) => key === PLUGIN_KEY)?.dataPanel?.config).toEqual({
      inputs: [
        {
          name: 'value',
          type: 'measure',
          visibleWhen: { path: 'settings.mode', in: ['advanced'] },
        },
      ],
    });
    warn.mockRestore();
  });

  it('lists the SDK tabber after the built-ins and the plugin after it', () => {
    const { result } = renderMetadataFromEntry([pluginDefinition]);

    const customKeys = keysOf(result.current).filter((key) => key.startsWith('custom:'));
    expect(customKeys).toEqual(['custom:tabber-buttons', PLUGIN_KEY]);
  });

  it('freezes every entry it returns', () => {
    const { result } = renderMetadataFromEntry([pluginDefinition]);

    const plugin = result.current.find(({ key }) => key === PLUGIN_KEY);
    // The outer array too, not only its entries: the TSDoc promises a frozen result, and without
    // this the outer `Object.freeze` can be dropped with every test still green.
    expect(Object.isFrozen(result.current)).toBe(true);
    expect(result.current.every((entry) => Object.isFrozen(entry))).toBe(true);
    expect(Object.isFrozen(plugin?.dataPanel?.config?.inputs?.[0])).toBe(true);
  });

  it('gives the caller a new array without the plugin once it is removed', async () => {
    const { seen, rerender } = renderReaderFromEntry([pluginDefinition]);
    const before = seen.at(-1);
    expect(keysOf(before ?? [])).toContain(PLUGIN_KEY);

    rerender([]);
    await act(async () => {});

    const after = seen.at(-1);
    expect(after).not.toBe(before);
    expect(keysOf(after ?? [])).not.toContain(PLUGIN_KEY);
  });

  it('gives the caller a new array once a plugin is registered', async () => {
    const { seen, rerender } = renderReaderFromEntry([]);
    const before = seen.at(-1);
    expect(keysOf(before ?? [])).not.toContain(PLUGIN_KEY);

    rerender([pluginDefinition]);
    await act(async () => {});

    const after = seen.at(-1);
    expect(after).not.toBe(before);
    expect(keysOf(after ?? [])).toContain(PLUGIN_KEY);
  });

  it('throws when it is called with no provider ancestor', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(() => renderHook(() => SisenseInternal.useWidgetMetadata())).toThrow(
      /WidgetDefinitionRegistryProvider/,
    );
  });
});
