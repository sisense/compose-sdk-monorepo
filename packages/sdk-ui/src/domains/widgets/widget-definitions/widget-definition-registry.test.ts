import { TabberButtonsWidget } from '@/domains/widgets/components/tabber-buttons-widget';

import { BUILT_IN_WIDGETS } from '../built-in-widgets';
import { PLUGIN_ABILITY_DEFAULTS } from '../widget-identity/ability-defaults';
import type { BuiltInWidgetKey } from '../widget-identity/types';
import { isBuiltInWidgetKey } from '../widget-identity/widget-key';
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

      registry.registerComponent('chart-a', component, 'legacy');
      registry.registerComponent('chart-a', component, 'legacy');
      registry.registerComponent('tabber-buttons', component, 'legacy');
      registry.unregisterComponent('missing', 'legacy');
      expect(registry.getVersion()).toBe(1);

      registry.unregisterComponent('chart-a', 'legacy');
      expect(registry.getVersion()).toBe(2);
      expect(listener).toHaveBeenCalledTimes(2);
    });

    it('shares its contents, version and root with every view', () => {
      const registry = new WidgetDefinitionRegistry(BUILT_IN_WIDGET_DEFINITIONS);
      const view = registry.view();

      view.registerComponent('chart-a', createMockComponent(), 'legacy');

      expect(view).not.toBe(registry);
      expect(registry.hasComponent('chart-a')).toBe(true);
      expect(registry.getVersion()).toBe(view.getVersion());
      expect(view.root).toBe(registry);
    });
  });

  describe('compatibility accessors', () => {
    it('should register and retrieve a component', () => {
      const registry = new WidgetDefinitionRegistry(BUILT_IN_WIDGET_DEFINITIONS);
      const component = createMockComponent();

      registry.registerComponent('my-widget', component, 'legacy');

      expect(registry.hasComponent('my-widget')).toBe(true);
      expect(registry.getComponent('my-widget')).toBe(component);
    });

    it('should give a component registration the plugin default abilities', () => {
      const registry = new WidgetDefinitionRegistry(BUILT_IN_WIDGET_DEFINITIONS);

      registry.registerComponent('my-widget', createMockComponent(), 'legacy');

      expect(registry.get('custom:my-widget')?.abilities).toBe(PLUGIN_ABILITY_DEFAULTS);
    });

    it('should return undefined for unregistered widget type', () => {
      const registry = new WidgetDefinitionRegistry(BUILT_IN_WIDGET_DEFINITIONS);

      expect(registry.hasComponent('unknown')).toBe(false);
      expect(registry.getComponent('unknown')).toBeUndefined();
    });

    it('should unregister legacy entry by type name and source', () => {
      const registry = new WidgetDefinitionRegistry(BUILT_IN_WIDGET_DEFINITIONS);
      const component = createMockComponent();

      registry.registerComponent('my-widget', component, 'legacy');
      expect(registry.hasComponent('my-widget')).toBe(true);

      registry.unregisterComponent('my-widget', 'legacy');
      expect(registry.hasComponent('my-widget')).toBe(false);
      expect(registry.getComponent('my-widget')).toBeUndefined();
    });

    it('should not unregister when source does not match', () => {
      const registry = new WidgetDefinitionRegistry(BUILT_IN_WIDGET_DEFINITIONS);
      const component = createMockComponent();

      registry.registerComponent('my-widget', component, 'plugin');
      registry.unregisterComponent('my-widget', 'legacy');

      expect(registry.hasComponent('my-widget')).toBe(true);
      expect(registry.getComponent('my-widget')).toBe(component);
    });

    it.each<RuntimeWidgetDefinitionSource>(['plugin', 'legacy'])(
      'should resolve getComponent("x") through the custom:x key (%s)',
      (source) => {
        const registry = new WidgetDefinitionRegistry(BUILT_IN_WIDGET_DEFINITIONS);
        const component = createMockComponent();

        registry.registerComponent('x', component, source);

        expect(registry.get('custom:x')).toMatchObject({
          key: 'custom:x',
          displayName: 'x',
          visualization: { Component: component },
        });
        expect(registry.getComponent('x')).toBe(component);
        expect(registry.getComponent('x', source)).toBe(component);
      },
    );

    it('should resolve the built-in tabber through the static map', () => {
      const registry = new WidgetDefinitionRegistry(BUILT_IN_WIDGET_DEFINITIONS);

      expect(registry.hasComponent('tabber-buttons')).toBe(true);
      expect(registry.getComponent('tabber-buttons')).toBe(TabberButtonsWidget);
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
          registry.registerComponent(customWidgetType, existingComponent, existing);
        }
        registry.registerComponent(customWidgetType, incomingComponent, incoming);

        const winningExistingComponent =
          existing === 'internal' ? TabberButtonsWidget : existingComponent;
        const expectedComponent =
          winner === 'incoming' ? incomingComponent : winningExistingComponent;
        const expectedSource = winner === 'incoming' || existing === 'none' ? incoming : existing;
        expect(registry.getComponent(customWidgetType)).toBe(expectedComponent);
        expect(registry.has(`custom:${customWidgetType}`, expectedSource)).toBe(true);
      },
    );

    it('should ignore a plugin on a built-in key with one [Plugin] warning', () => {
      const registry = new WidgetDefinitionRegistry(BUILT_IN_WIDGET_DEFINITIONS);

      registry.registerComponent('tabber-buttons', createMockComponent(), 'plugin');

      expect(consoleWarnSpy).toHaveBeenCalledTimes(1);
      expect(consoleWarnSpy).toHaveBeenCalledWith(expect.stringContaining('[Plugin]'));
      expect(consoleWarnSpy).toHaveBeenCalledWith(expect.stringContaining('custom:tabber-buttons'));
      expect(registry.getComponent('tabber-buttons')).toBe(TabberButtonsWidget);
      expect(registry.hasComponent('tabber-buttons', 'plugin')).toBe(false);
    });

    it('should silently ignore the legacy tabber seed (Angular and Vue mounts)', () => {
      const registry = new WidgetDefinitionRegistry(BUILT_IN_WIDGET_DEFINITIONS);

      registry.registerComponent('tabber-buttons', createMockComponent(), 'legacy');

      expect(consoleWarnSpy).not.toHaveBeenCalled();
      expect(registry.hasComponent('tabber-buttons', 'legacy')).toBe(false);
      expect(registry.getComponent('tabber-buttons')).toBe(TabberButtonsWidget);
    });

    it('should store a plugin named like a built-in key under custom:<name>', () => {
      const registry = new WidgetDefinitionRegistry(BUILT_IN_WIDGET_DEFINITIONS);
      const component = createMockComponent();

      registry.registerComponent('line', component, 'plugin');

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
      registry.registerComponent('legacy-widget', createMockComponent(), 'legacy');
      registry.registerComponent('plugin-widget', createMockComponent(), 'plugin');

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
        registry.unregisterComponent('tabber-buttons', source);

        expect(registry.has('custom:tabber-buttons', 'internal')).toBe(true);
      },
    );

    it('should list each tier with getAll', () => {
      const registry = new WidgetDefinitionRegistry(BUILT_IN_WIDGET_DEFINITIONS);
      registry.registerComponent('plugin-widget', createMockComponent(), 'plugin');
      registry.registerComponent('legacy-widget', createMockComponent(), 'legacy');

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
