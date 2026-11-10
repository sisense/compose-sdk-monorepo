import type { AnyCustomVisualization } from '@/infra/plugins/widget-plugins/types';

import { PLUGIN_ABILITY_DEFAULTS } from '../widget-identity/ability-defaults';
import { customWidgetKey, type WidgetKey } from '../widget-identity/widget-key';
import type { ErasedWidgetDefinition } from './types';

/**
 * Registry tier a widget definition belongs to: the SDK's static built-ins (`'internal'`), a widget
 * plugin or a legacy custom widget registration. The tier is registry bookkeeping; it is not part of
 * the definition.
 */
export type WidgetDefinitionSource = 'internal' | 'plugin' | 'legacy';

/**
 * Tier a definition can be registered into at runtime. The `'internal'` tier is static (the
 * {@link InternalWidgetDefinitions} a registry is created with) and cannot be registered into.
 */
export type RuntimeWidgetDefinitionSource = Exclude<WidgetDefinitionSource, 'internal'>;

/**
 * The static `'internal'` tier: the SDK-shipped widget definitions, keyed by registry key. The mount
 * points pass the module-level built-in map; the registry reads it and never copies or changes it.
 */
export type InternalWidgetDefinitions = ReadonlyMap<WidgetKey, ErasedWidgetDefinition>;

/** A runtime registry entry: the definition and the tier it was registered into. */
type RuntimeEntry = {
  readonly definition: ErasedWidgetDefinition;
  readonly source: RuntimeWidgetDefinitionSource;
};

/**
 * State the views of one registry share: the runtime entries, the change listeners, a version
 * that counts the changes to the entries, and the first registry (the stable handle writers keep).
 */
type SharedRegistryState = {
  readonly entries: Map<WidgetKey, RuntimeEntry>;
  readonly listeners: Set<() => void>;
  readonly root: WidgetDefinitionRegistry;
  version: number;
};

const includesInternal = (source: WidgetDefinitionSource | undefined): boolean =>
  source === undefined || source === 'internal';

const matchesRuntimeSource = (
  entry: RuntimeEntry,
  source: WidgetDefinitionSource | undefined,
): boolean => source === undefined || entry.source === source;

/**
 * Registry of widget definitions, one per `WidgetDefinitionRegistryProvider`.
 *
 * Its contents change at runtime (plugin, legacy or late registration, unregistration). Each change
 * that alters an entry bumps {@link WidgetDefinitionRegistry.getVersion} and notifies the
 * subscribers; a registration that changes nothing does neither. Its `view` method returns a new
 * object over the same contents, which the provider hands out on each change so that memos keyed on
 * the registry re-run.
 *
 * Lookups read the internal definitions it was created with (`'internal'`) first, then the runtime entries this
 * instance holds (`'plugin'` and `'legacy'`). Built-in definitions take precedence over plugins, and
 * plugins over legacy custom widgets; within a tier, the first registration wins.
 */
export class WidgetDefinitionRegistry {
  /** State shared with every view of this registry; its entries are the plugin and legacy tiers. */
  private readonly shared: SharedRegistryState;

  /**
   * @param internalDefinitions - The static `'internal'` tier, read before the runtime entries. Held
   *   by reference: pass a module-level map, not a copy.
   * @param shared - Internal: the state of the registry this one is a view of.
   */
  constructor(
    private readonly internalDefinitions: InternalWidgetDefinitions,
    shared?: SharedRegistryState,
  ) {
    this.shared = shared ?? { entries: new Map(), listeners: new Set(), root: this, version: 0 };
  }

  private get entries(): Map<WidgetKey, RuntimeEntry> {
    return this.shared.entries;
  }

  /** Bumps the version and notifies the subscribers: called on every change to the entries. */
  private notifyChange(): void {
    this.shared.version += 1;
    this.shared.listeners.forEach((listener) => listener());
  }

  /**
   * Subscribes to changes of the registry's contents.
   *
   * @param listener - Called after each change.
   * @returns A function that removes the listener.
   */
  readonly subscribe = (listener: () => void): (() => void) => {
    this.shared.listeners.add(listener);
    return () => {
      this.shared.listeners.delete(listener);
    };
  };

  /**
   * Returns the number of changes to the registry's contents so far.
   *
   * @returns The version.
   */
  readonly getVersion = (): number => this.shared.version;

  /**
   * The registry every view shares its contents with. It never changes, so writers keep it, while
   * readers key their memos on the view they got.
   *
   * @returns The first registry over these contents.
   */
  get root(): WidgetDefinitionRegistry {
    return this.shared.root;
  }

  /**
   * Returns a new registry object over the same contents: reads and writes through either are the
   * same.
   *
   * @returns The new view.
   */
  view(): WidgetDefinitionRegistry {
    return new WidgetDefinitionRegistry(this.internalDefinitions, this.shared);
  }

  /**
   * Registers a widget definition into a runtime tier.
   *
   * A key held by a built-in definition is never replaced: a plugin registration there is ignored
   * with a warning, a legacy one is ignored silently (Angular and Vue seed the built-in tabber as a
   * legacy widget on every mount). A plugin registration replaces a legacy entry; any other
   * registration on an existing key is ignored.
   *
   * @param definition - The definition to register; its `key` is the registry key.
   * @param source - The runtime tier to register into.
   */
  register(definition: ErasedWidgetDefinition, source: RuntimeWidgetDefinitionSource): void {
    const { key } = definition;

    if (this.internalDefinitions.has(key)) {
      if (source === 'plugin') {
        console.warn(
          `[Plugin] Widget key "${key}" is reserved by a built-in widget; the plugin widget is ignored.`,
        );
      }
      return;
    }

    const existing = this.entries.get(key);
    if (existing && !(existing.source === 'legacy' && source === 'plugin')) {
      return;
    }

    this.entries.set(key, { definition, source });
    this.notifyChange();
  }

  /**
   * Removes a runtime entry. Only removes it when it belongs to the given tier; built-in
   * definitions cannot be removed.
   *
   * @param key - The registry key.
   * @param source - The runtime tier the entry must belong to.
   */
  unregister(key: WidgetKey, source: RuntimeWidgetDefinitionSource): void {
    if (this.entries.get(key)?.source === source) {
      this.entries.delete(key);
      this.notifyChange();
    }
  }

  /**
   * Looks up a widget definition, reading the built-in definitions first.
   *
   * @param key - The registry key.
   * @param source - When set, returns the definition only if it belongs to this tier.
   * @returns The definition, or `undefined` when none matches.
   */
  get(key: WidgetKey, source?: WidgetDefinitionSource): ErasedWidgetDefinition | undefined {
    const builtIn = this.internalDefinitions.get(key);
    if (builtIn) {
      return includesInternal(source) ? builtIn : undefined;
    }
    const entry = this.entries.get(key);
    return entry && matchesRuntimeSource(entry, source) ? entry.definition : undefined;
  }

  /**
   * Checks whether a widget definition is registered.
   *
   * @param key - The registry key.
   * @param source - When set, checks only this tier.
   * @returns `true` when {@link WidgetDefinitionRegistry.get} would return a definition.
   */
  has(key: WidgetKey, source?: WidgetDefinitionSource): boolean {
    return this.get(key, source) !== undefined;
  }

  /**
   * Lists the widget definitions visible through this registry: built-ins first, then runtime
   * entries in registration order.
   *
   * @param source - When set, lists only this tier.
   * @returns The matching definitions.
   */
  getAll(source?: WidgetDefinitionSource): readonly ErasedWidgetDefinition[] {
    const builtIns = includesInternal(source) ? [...this.internalDefinitions.values()] : [];
    const runtime = [...this.entries.values()]
      .filter((entry) => matchesRuntimeSource(entry, source))
      .map((entry) => entry.definition);
    return [...builtIns, ...runtime];
  }

  /**
   * Registers a custom widget component under its `customWidgetType`, with the plugin default
   * abilities. Compatibility accessor over {@link WidgetDefinitionRegistry.register}.
   *
   * @param customWidgetType - The custom widget type name, without the `custom:` prefix.
   * @param component - The component rendering the custom widget.
   * @param source - The runtime tier to register into.
   */
  registerComponent(
    customWidgetType: string,
    component: AnyCustomVisualization,
    source: RuntimeWidgetDefinitionSource,
  ): void {
    this.register(
      {
        key: customWidgetKey(customWidgetType),
        displayName: customWidgetType,
        abilities: PLUGIN_ABILITY_DEFAULTS,
        visualization: { Component: component },
      },
      source,
    );
  }

  /**
   * Removes a custom widget registered under its `customWidgetType`.
   * Compatibility accessor over {@link WidgetDefinitionRegistry.unregister}.
   *
   * @param customWidgetType - The custom widget type name, without the `custom:` prefix.
   * @param source - The runtime tier the entry must belong to.
   */
  unregisterComponent(customWidgetType: string, source: RuntimeWidgetDefinitionSource): void {
    this.unregister(customWidgetKey(customWidgetType), source);
  }

  /**
   * Gets the component of a custom widget by its `customWidgetType`, including the built-in tabber.
   * Compatibility accessor over {@link WidgetDefinitionRegistry.get}.
   *
   * @param customWidgetType - The custom widget type name, without the `custom:` prefix.
   * @param source - When set, returns the component only if its entry belongs to this tier.
   * @returns The component, or `undefined` when none matches.
   */
  getComponent(
    customWidgetType: string,
    source?: RuntimeWidgetDefinitionSource,
  ): AnyCustomVisualization | undefined {
    return this.get(customWidgetKey(customWidgetType), source)?.visualization.Component;
  }

  /**
   * Checks whether a custom widget is registered under its `customWidgetType`.
   * Compatibility accessor over {@link WidgetDefinitionRegistry.has}.
   *
   * @param customWidgetType - The custom widget type name, without the `custom:` prefix.
   * @param source - When set, checks only this tier.
   * @returns `true` when a matching entry exists.
   */
  hasComponent(customWidgetType: string, source?: RuntimeWidgetDefinitionSource): boolean {
    return this.has(customWidgetKey(customWidgetType), source);
  }
}
