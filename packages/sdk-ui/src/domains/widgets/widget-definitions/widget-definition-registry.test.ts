import { TabberButtonsWidget } from '@/domains/widgets/components/tabber-buttons-widget';
import { toLegacyWidgetDefinition } from '@/infra/plugins/widget-plugins/to-legacy-widget-definition';

import { BUILT_IN_WIDGETS } from '../built-in-widgets';
import { PLUGIN_ABILITY_DEFAULTS } from '../widget-identity/ability-defaults';
import type { BuiltInWidgetKey } from '../widget-identity/types';
import { customWidgetKey, isBuiltInWidgetKey } from '../widget-identity/widget-key';
import type { WidgetKey } from '../widget-identity/widget-key';
import type { BuiltInWidget } from '../widget-metadata/built-in-widget';
import { loadingSkeletonOf } from '../widget-metadata/loading-skeleton';
import { BUILT_IN_WIDGET_DEFINITIONS } from './built-in-definitions';
import type { ErasedWidgetDefinition } from './types';
import {
  type RuntimeWidgetDefinitionSource,
  WidgetDefinitionRegistry,
} from './widget-definition-registry';

describe('WidgetDefinitionRegistry', () => {
  const createMockComponent = () => vi.fn(() => null);
  let consoleWarnSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    consoleWarnSpy.mockRestore();
  });

  describe('change tracking', () => {
    it('bumps the version and notifies only on a change to its entries', () => {
      const registry = new WidgetDefinitionRegistry(BUILT_IN_WIDGET_DEFINITIONS);
      const listener = vi.fn();
      registry.subscribe(listener);
      const component = createMockComponent();

      registry.register(toLegacyWidgetDefinition('chart-a', component), 'legacy');
      registry.register(toLegacyWidgetDefinition('chart-a', component), 'legacy');
      registry.register(toLegacyWidgetDefinition('tabber-buttons', component), 'legacy');
      registry.unregister(customWidgetKey('missing'), 'legacy');
      expect(registry.getVersion()).toBe(1);

      registry.unregister(customWidgetKey('chart-a'), 'legacy');
      expect(registry.getVersion()).toBe(2);
      expect(listener).toHaveBeenCalledTimes(2);
    });

    it('bumps the version before it notifies, so a listener reads the new one', () => {
      const registry = new WidgetDefinitionRegistry(BUILT_IN_WIDGET_DEFINITIONS);
      const seenVersions: number[] = [];
      registry.subscribe(() => seenVersions.push(registry.getVersion()));

      registry.register(toLegacyWidgetDefinition('chart-a', createMockComponent()), 'legacy');
      registry.unregister(customWidgetKey('chart-a'), 'legacy');

      expect(seenVersions).toEqual([1, 2]);
    });

    it('shares its contents, version and root with every view', () => {
      const registry = new WidgetDefinitionRegistry(BUILT_IN_WIDGET_DEFINITIONS);
      const view = registry.view();

      view.register(toLegacyWidgetDefinition('chart-a', createMockComponent()), 'legacy');

      expect(view).not.toBe(registry);
      expect(registry.has(customWidgetKey('chart-a'))).toBe(true);
      expect(registry.getVersion()).toBe(view.getVersion());
      expect(view.root).toBe(registry);
    });
  });

  describe('legacy custom widget registrations', () => {
    it('should register and retrieve a component', () => {
      const registry = new WidgetDefinitionRegistry(BUILT_IN_WIDGET_DEFINITIONS);
      const component = createMockComponent();

      registry.register(toLegacyWidgetDefinition('my-widget', component), 'legacy');

      expect(registry.has(customWidgetKey('my-widget'))).toBe(true);
      expect(registry.get(customWidgetKey('my-widget'))?.visualization.Component).toBe(component);
    });

    it('should give a component registration the plugin default abilities', () => {
      const registry = new WidgetDefinitionRegistry(BUILT_IN_WIDGET_DEFINITIONS);

      registry.register(toLegacyWidgetDefinition('my-widget', createMockComponent()), 'legacy');

      expect(registry.get('custom:my-widget')?.abilities).toBe(PLUGIN_ABILITY_DEFAULTS);
    });

    it('should return undefined for unregistered widget type', () => {
      const registry = new WidgetDefinitionRegistry(BUILT_IN_WIDGET_DEFINITIONS);

      expect(registry.has(customWidgetKey('unknown'))).toBe(false);
      expect(registry.get(customWidgetKey('unknown'))?.visualization.Component).toBeUndefined();
    });

    it('should unregister legacy entry by type name and source', () => {
      const registry = new WidgetDefinitionRegistry(BUILT_IN_WIDGET_DEFINITIONS);
      const component = createMockComponent();

      registry.register(toLegacyWidgetDefinition('my-widget', component), 'legacy');
      expect(registry.has(customWidgetKey('my-widget'))).toBe(true);

      registry.unregister(customWidgetKey('my-widget'), 'legacy');
      expect(registry.has(customWidgetKey('my-widget'))).toBe(false);
      expect(registry.get(customWidgetKey('my-widget'))?.visualization.Component).toBeUndefined();
    });

    it('should not unregister when source does not match', () => {
      const registry = new WidgetDefinitionRegistry(BUILT_IN_WIDGET_DEFINITIONS);
      const component = createMockComponent();

      registry.register(toLegacyWidgetDefinition('my-widget', component), 'plugin');
      registry.unregister(customWidgetKey('my-widget'), 'legacy');

      expect(registry.has(customWidgetKey('my-widget'))).toBe(true);
      expect(registry.get(customWidgetKey('my-widget'))?.visualization.Component).toBe(component);
    });

    it.each<RuntimeWidgetDefinitionSource>(['plugin', 'legacy'])(
      'should register a legacy definition under the custom:x key (%s)',
      (source) => {
        const registry = new WidgetDefinitionRegistry(BUILT_IN_WIDGET_DEFINITIONS);
        const component = createMockComponent();

        registry.register(toLegacyWidgetDefinition('x', component), source);

        expect(registry.get('custom:x')).toMatchObject({
          key: 'custom:x',
          displayName: 'x',
          visualization: { Component: component },
        });
        expect(registry.get(customWidgetKey('x'))?.visualization.Component).toBe(component);
        expect(registry.get(customWidgetKey('x'), source)?.visualization.Component).toBe(component);
      },
    );

    it('should resolve the built-in tabber through the static map', () => {
      const registry = new WidgetDefinitionRegistry(BUILT_IN_WIDGET_DEFINITIONS);

      expect(registry.has(customWidgetKey('tabber-buttons'))).toBe(true);
      expect(registry.get(customWidgetKey('tabber-buttons'))?.visualization.Component).toBe(
        TabberButtonsWidget,
      );
    });
  });

  describe('precedence (internal > plugin > legacy, first write wins within a tier)', () => {
    type Existing = 'none' | 'internal' | RuntimeWidgetDefinitionSource;
    type Case = {
      existing: Existing;
      incoming: RuntimeWidgetDefinitionSource;
      winner: 'existing' | 'incoming';
    };

    const cases: Case[] = [
      { existing: 'none', incoming: 'plugin', winner: 'incoming' },
      { existing: 'none', incoming: 'legacy', winner: 'incoming' },
      { existing: 'internal', incoming: 'plugin', winner: 'existing' },
      { existing: 'internal', incoming: 'legacy', winner: 'existing' },
      { existing: 'plugin', incoming: 'plugin', winner: 'existing' },
      { existing: 'plugin', incoming: 'legacy', winner: 'existing' },
      { existing: 'legacy', incoming: 'plugin', winner: 'incoming' },
      { existing: 'legacy', incoming: 'legacy', winner: 'existing' },
    ];

    it.each(cases)(
      'existing $existing + incoming $incoming: $winner wins',
      ({ existing, incoming, winner }) => {
        const registry = new WidgetDefinitionRegistry(BUILT_IN_WIDGET_DEFINITIONS);
        const customWidgetType = existing === 'internal' ? 'tabber-buttons' : 'widget';
        const existingComponent = createMockComponent();
        const incomingComponent = createMockComponent();

        if (existing === 'plugin' || existing === 'legacy') {
          registry.register(
            toLegacyWidgetDefinition(customWidgetType, existingComponent),
            existing,
          );
        }
        registry.register(toLegacyWidgetDefinition(customWidgetType, incomingComponent), incoming);

        const winningExistingComponent =
          existing === 'internal' ? TabberButtonsWidget : existingComponent;
        const expectedComponent =
          winner === 'incoming' ? incomingComponent : winningExistingComponent;
        const expectedSource = winner === 'incoming' || existing === 'none' ? incoming : existing;
        expect(registry.get(customWidgetKey(customWidgetType))?.visualization.Component).toBe(
          expectedComponent,
        );
        expect(registry.has(`custom:${customWidgetType}`, expectedSource)).toBe(true);
      },
    );

    it('should reveal the legacy definition again when the shadowing plugin is unregistered', () => {
      const registry = new WidgetDefinitionRegistry(BUILT_IN_WIDGET_DEFINITIONS);
      const legacyComponent = createMockComponent();
      const pluginComponent = createMockComponent();
      registry.register(toLegacyWidgetDefinition('widget', legacyComponent), 'legacy');
      registry.register(toLegacyWidgetDefinition('widget', pluginComponent), 'plugin');
      expect(registry.get('custom:widget')?.visualization.Component).toBe(pluginComponent);

      registry.unregister('custom:widget', 'plugin');

      expect(registry.get('custom:widget')?.visualization.Component).toBe(legacyComponent);
      expect(registry.has('custom:widget', 'legacy')).toBe(true);
      expect(registry.has('custom:widget', 'plugin')).toBe(false);
    });

    it('should keep the legacy tier readable while a plugin shadows the key', () => {
      const registry = new WidgetDefinitionRegistry(BUILT_IN_WIDGET_DEFINITIONS);
      const legacyComponent = createMockComponent();
      const pluginComponent = createMockComponent();
      registry.register(toLegacyWidgetDefinition('widget', pluginComponent), 'plugin');
      registry.register(toLegacyWidgetDefinition('widget', legacyComponent), 'legacy');

      expect(registry.get('custom:widget')?.visualization.Component).toBe(pluginComponent);
      expect(registry.get('custom:widget', 'legacy')?.visualization.Component).toBe(
        legacyComponent,
      );
      expect(registry.getAll().filter((definition) => definition.key === 'custom:widget')).toEqual([
        registry.get('custom:widget', 'plugin'),
      ]);
    });

    it('should not notify when a write lands in a tier the plugin shadows', () => {
      const registry = new WidgetDefinitionRegistry(BUILT_IN_WIDGET_DEFINITIONS);
      const listener = vi.fn();
      const pluginComponent = createMockComponent();
      registry.register(toLegacyWidgetDefinition('widget', pluginComponent), 'plugin');
      const version = registry.getVersion();
      registry.subscribe(listener);

      registry.register(toLegacyWidgetDefinition('widget', createMockComponent()), 'legacy');
      expect(registry.getVersion()).toBe(version);
      expect(registry.has('custom:widget', 'legacy')).toBe(true);
      expect(registry.get('custom:widget')?.visualization.Component).toBe(pluginComponent);

      registry.unregister('custom:widget', 'legacy');

      expect(registry.getVersion()).toBe(version);
      expect(listener).not.toHaveBeenCalled();
      expect(registry.get('custom:widget')?.visualization.Component).toBe(pluginComponent);
      expect(registry.has('custom:widget', 'legacy')).toBe(false);
    });

    it('should ignore a plugin on a built-in key with one [Plugin] warning', () => {
      const registry = new WidgetDefinitionRegistry(BUILT_IN_WIDGET_DEFINITIONS);

      registry.register(
        toLegacyWidgetDefinition('tabber-buttons', createMockComponent()),
        'plugin',
      );

      expect(consoleWarnSpy).toHaveBeenCalledTimes(1);
      expect(consoleWarnSpy).toHaveBeenCalledWith(expect.stringContaining('[Plugin]'));
      expect(consoleWarnSpy).toHaveBeenCalledWith(expect.stringContaining('custom:tabber-buttons'));
      expect(registry.get(customWidgetKey('tabber-buttons'))?.visualization.Component).toBe(
        TabberButtonsWidget,
      );
      expect(registry.has(customWidgetKey('tabber-buttons'), 'plugin')).toBe(false);
    });

    it('should silently ignore the legacy tabber seed (Angular and Vue mounts)', () => {
      const registry = new WidgetDefinitionRegistry(BUILT_IN_WIDGET_DEFINITIONS);

      registry.register(
        toLegacyWidgetDefinition('tabber-buttons', createMockComponent()),
        'legacy',
      );

      expect(consoleWarnSpy).not.toHaveBeenCalled();
      expect(registry.has(customWidgetKey('tabber-buttons'), 'legacy')).toBe(false);
      expect(registry.get(customWidgetKey('tabber-buttons'))?.visualization.Component).toBe(
        TabberButtonsWidget,
      );
    });

    it('should store a plugin named like a built-in key under custom:<name>', () => {
      const registry = new WidgetDefinitionRegistry(BUILT_IN_WIDGET_DEFINITIONS);
      const component = createMockComponent();

      registry.register(toLegacyWidgetDefinition('line', component), 'plugin');

      expect(registry.get('custom:line')?.visualization.Component).toBe(component);
      // The bare key stays the built-in line chart.
      expect(registry.get('line')).toBe(BUILT_IN_WIDGET_DEFINITIONS.get('line'));
      expect(registry.has('line', 'plugin')).toBe(false);
      expect(consoleWarnSpy).not.toHaveBeenCalled();
    });
  });

  describe('tiers', () => {
    it('should return the static tabber definition from the internal tier', () => {
      const registry = new WidgetDefinitionRegistry(BUILT_IN_WIDGET_DEFINITIONS);

      const definition = registry.get('custom:tabber-buttons');

      expect(definition).toBe(BUILT_IN_WIDGET_DEFINITIONS.get('custom:tabber-buttons'));
      expect(registry.has('custom:tabber-buttons', 'internal')).toBe(true);
      expect(registry.has('custom:tabber-buttons', 'plugin')).toBe(false);
    });

    it('should return built-in widget definitions from the internal tier only', () => {
      const registry = new WidgetDefinitionRegistry(BUILT_IN_WIDGET_DEFINITIONS);

      expect(registry.get('line')).toBe(BUILT_IN_WIDGET_DEFINITIONS.get('line'));
      expect(registry.get('pivot', 'internal')?.key).toBe('pivot');
      expect(registry.get('line', 'plugin')).toBeUndefined();
      expect(registry.has('pivot', 'legacy')).toBe(false);
      // Text, filter and narrative have manifests only.
      expect(registry.has('text')).toBe(false);
    });

    it('should scope unregister to the given tier', () => {
      const registry = new WidgetDefinitionRegistry(BUILT_IN_WIDGET_DEFINITIONS);
      registry.register(toLegacyWidgetDefinition('legacy-widget', createMockComponent()), 'legacy');
      registry.register(toLegacyWidgetDefinition('plugin-widget', createMockComponent()), 'plugin');

      registry.unregister('custom:legacy-widget', 'plugin');
      registry.unregister('custom:plugin-widget', 'legacy');
      expect(registry.has('custom:legacy-widget')).toBe(true);
      expect(registry.has('custom:plugin-widget')).toBe(true);

      registry.unregister('custom:legacy-widget', 'legacy');
      registry.unregister('custom:plugin-widget', 'plugin');
      expect(registry.has('custom:legacy-widget')).toBe(false);
      expect(registry.has('custom:plugin-widget')).toBe(false);
    });

    it.each<RuntimeWidgetDefinitionSource>(['plugin', 'legacy'])(
      'should not remove a static entry through unregister (%s)',
      (source) => {
        const registry = new WidgetDefinitionRegistry(BUILT_IN_WIDGET_DEFINITIONS);

        registry.unregister('custom:tabber-buttons', source);
        registry.unregister(customWidgetKey('tabber-buttons'), source);

        expect(registry.has('custom:tabber-buttons', 'internal')).toBe(true);
      },
    );

    it('should list each tier with getAll', () => {
      const registry = new WidgetDefinitionRegistry(BUILT_IN_WIDGET_DEFINITIONS);
      registry.register(toLegacyWidgetDefinition('plugin-widget', createMockComponent()), 'plugin');
      registry.register(toLegacyWidgetDefinition('legacy-widget', createMockComponent()), 'legacy');

      const keysOf = (source?: 'internal' | RuntimeWidgetDefinitionSource): WidgetKey[] =>
        registry.getAll(source).map((definition) => definition.key);

      expect(keysOf('internal')).toEqual([...BUILT_IN_WIDGET_DEFINITIONS.keys()]);
      expect(keysOf('plugin')).toEqual(['custom:plugin-widget']);
      expect(keysOf('legacy')).toEqual(['custom:legacy-widget']);
      expect(keysOf()).toEqual([
        ...BUILT_IN_WIDGET_DEFINITIONS.keys(),
        'custom:plugin-widget',
        'custom:legacy-widget',
      ]);
    });

    it('lists a shadowed legacy definition under its own tier, and once overall', () => {
      const registry = new WidgetDefinitionRegistry(BUILT_IN_WIDGET_DEFINITIONS);
      const legacy = toLegacyWidgetDefinition('shared-widget', createMockComponent());
      const plugin = toLegacyWidgetDefinition('shared-widget', createMockComponent());
      registry.register(legacy, 'legacy');
      registry.register(plugin, 'plugin');

      expect(registry.getAll('legacy')).toEqual([legacy]);
      expect(registry.getAll('plugin')).toEqual([plugin]);
      // Unfiltered, the key is reported once, through the tier it resolves to.
      expect(
        registry
          .getAll()
          .filter((definition) => definition.key === customWidgetKey('shared-widget')),
      ).toEqual([plugin]);
    });

    it('should register a full definition unchanged and record its tier', () => {
      const registry = new WidgetDefinitionRegistry(BUILT_IN_WIDGET_DEFINITIONS);
      const component = createMockComponent();

      registry.register(
        {
          key: 'custom:my-plugin',
          displayName: 'My Plugin',
          abilities: PLUGIN_ABILITY_DEFAULTS,
          dataPanel: { config: { inputs: [{ name: 'category', type: 'dimension' }] } },
          visualization: { Component: component },
        },
        'plugin',
      );

      expect(registry.get('custom:my-plugin', 'plugin')).toEqual({
        key: 'custom:my-plugin',
        displayName: 'My Plugin',
        abilities: PLUGIN_ABILITY_DEFAULTS,
        dataPanel: { config: { inputs: [{ name: 'category', type: 'dimension' }] } },
        visualization: { Component: component },
      });
      expect(registry.has('custom:my-plugin', 'legacy')).toBe(false);
    });
  });

  describe('loading skeleton', () => {
    it('gives a built-in key the shape its manifest declares', () => {
      const registry = new WidgetDefinitionRegistry(BUILT_IN_WIDGET_DEFINITIONS);

      expect(loadingSkeletonOf(registry.get('column'))).toBe(
        BUILT_IN_WIDGETS.column.loadingSkeleton,
      );
      expect(loadingSkeletonOf(registry.get('column'))).toBe('columns');
    });

    it('carries every manifest shape into its built-in definition', () => {
      const manifestOf = (key: BuiltInWidgetKey): BuiltInWidget => BUILT_IN_WIDGETS[key];
      const builtIns = [...BUILT_IN_WIDGET_DEFINITIONS].flatMap(([key, definition]) =>
        isBuiltInWidgetKey(key) ? [{ key, definition }] : [],
      );

      expect(builtIns.map(({ definition }) => definition.loadingSkeleton)).toEqual(
        builtIns.map(({ key }) => manifestOf(key).loadingSkeleton),
      );
      expect(builtIns).toHaveLength(21);
    });

    it('gives a plugin definition, which declares no shape, the generic one', () => {
      const registry = new WidgetDefinitionRegistry(BUILT_IN_WIDGET_DEFINITIONS);
      registry.register(
        {
          key: 'custom:my-plugin',
          displayName: 'My Plugin',
          abilities: PLUGIN_ABILITY_DEFAULTS,
          visualization: { Component: createMockComponent() },
        },
        'plugin',
      );

      expect(loadingSkeletonOf(registry.get('custom:my-plugin'))).toBe('generic');
      expect(loadingSkeletonOf(registry.get('custom:unknown'))).toBe('generic');
    });
  });

  describe('internal definitions input', () => {
    const definitionOf = (key: WidgetKey): ErasedWidgetDefinition => ({
      key,
      displayName: key,
      abilities: PLUGIN_ABILITY_DEFAULTS,
      visualization: { Component: createMockComponent() },
    });

    it('should hold no built-ins when given an empty internal tier', () => {
      const registry = new WidgetDefinitionRegistry(new Map());
      const tabber = definitionOf('custom:tabber-buttons');

      registry.register(tabber, 'plugin');

      expect(registry.get('line')).toBeUndefined();
      expect(registry.getAll('internal')).toEqual([]);
      expect(registry.get('custom:tabber-buttons', 'plugin')).toBe(tabber);
      expect(consoleWarnSpy).not.toHaveBeenCalled();
    });

    it('should read the internal tier it is given, and reserve its keys', () => {
      const internal = definitionOf('custom:my-internal');
      const registry = new WidgetDefinitionRegistry(new Map([[internal.key, internal]]));

      registry.register(definitionOf('custom:my-internal'), 'plugin');

      expect(registry.get('custom:my-internal')).toBe(internal);
      expect(registry.getAll()).toEqual([internal]);
      expect(registry.get('line')).toBeUndefined();
      expect(consoleWarnSpy).toHaveBeenCalledTimes(1);
      expect(consoleWarnSpy).toHaveBeenCalledWith(expect.stringContaining('[Plugin]'));
    });
  });
});
