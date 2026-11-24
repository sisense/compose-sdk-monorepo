import type { WidgetKey } from '../widget-identity/widget-key';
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

/**
 * What a reader of the registry can do: look definitions up, never change them. The view handed to
 * render-time readers is typed as this, so a definition is registered only through the root, which
 * the writers take from their own context.
 */
export interface ReadonlyWidgetDefinitionRegistry {
  /**
   * Looks a widget definition up: with no tier the one its highest present tier holds (internal
   * over plugin over legacy), otherwise the one that tier holds.
   *
   * @param key - The registry key.
   * @param source - When set, returns the definition only if that tier holds the key.
   * @returns The definition, or `undefined` when none matches.
   */
  get(key: WidgetKey, source?: WidgetDefinitionSource): ErasedWidgetDefinition | undefined;
  /**
   * Checks whether a widget definition is registered.
   *
   * @param key - The registry key.
   * @param source - When set, checks only this tier.
   * @returns `true` when a definition is registered under the key.
   */
  has(key: WidgetKey, source?: WidgetDefinitionSource): boolean;
  /**
   * Lists the widget definitions visible through the registry, one per key.
   *
   * @param source - When set, lists only this tier.
   * @returns The matching definitions.
   */
  getAll(source?: WidgetDefinitionSource): readonly ErasedWidgetDefinition[];
}

/**
 * The runtime slots of one registry key: at most one definition per runtime tier. A plugin
 * definition shadows a legacy one on the same key instead of replacing it, so removing the plugin
 * reveals the legacy definition again.
 */
type RuntimeSlots = {
  readonly [source in RuntimeWidgetDefinitionSource]?: ErasedWidgetDefinition;
};

/** The runtime tiers, highest precedence first: a key resolves to the first tier that holds it. */
const RUNTIME_TIERS_BY_PRECEDENCE: readonly RuntimeWidgetDefinitionSource[] = ['plugin', 'legacy'];

/**
 * Resolves the runtime slots of a key to the definition the registry serves for it.
 *
 * @param slots - The slots of the key, or `undefined` when it holds none.
 * @returns The definition of the highest present tier, or `undefined` when there is none.
 */
const visibleOf = (slots: RuntimeSlots | undefined): ErasedWidgetDefinition | undefined =>
  slots && RUNTIME_TIERS_BY_PRECEDENCE.map((tier) => slots[tier]).find(Boolean);

/**
 * State the views of one registry share: the runtime slots by key, the change listeners, a version
 * that counts the changes to the visible definitions, and the first registry (the stable handle
 * writers keep).
 */
type SharedRegistryState = {
  readonly entries: Map<WidgetKey, RuntimeSlots>;
  readonly listeners: Set<() => void>;
  readonly root: WidgetDefinitionRegistry;
  version: number;
};

const includesInternal = (source: WidgetDefinitionSource | undefined): boolean =>
  source === undefined || source === 'internal';

/**
 * Registry of widget definitions, one per `WidgetDefinitionRegistryProvider`.
 *
 * It keeps one slot per tier per key: the static built-ins (`'internal'`) it was created with, and
 * the runtime `'plugin'` and `'legacy'` tiers it is registered into. A key resolves to the highest
 * tier that holds it — internal over plugin, plugin over legacy — so a plugin registered on a key
 * the legacy tier already holds shadows it rather than replacing it, and unregistering the plugin
 * reveals the legacy definition again. Within a tier the first registration wins.
 *
 * Its contents change at runtime (plugin, legacy or late registration, unregistration). Each change
 * to the definition a key RESOLVES to bumps {@link WidgetDefinitionRegistry.getVersion} and notifies
 * the subscribers; a change only to a shadowed tier, like registering a legacy definition under a
 * plugin-held key, does neither, since the definition every key resolves to is unchanged — a
 * tier-scoped read such as `getAll('legacy')` does see it, and sees it without a re-render. Its `view` method
 * returns a new object over the same contents, which the provider hands out on each change so that
 * memos keyed on the registry re-run.
 */
export class WidgetDefinitionRegistry implements ReadonlyWidgetDefinitionRegistry {
  /** State shared with every view of this registry; its entries are the plugin and legacy tiers. */
  private readonly shared: SharedRegistryState;

  /**
   * @param internalDefinitions - The static `'internal'` tier, read before the runtime tiers. Held
   *   by reference: pass a module-level map, not a copy.
   * @param shared - Internal: the state of the registry this one is a view of.
   */
  constructor(
    private readonly internalDefinitions: InternalWidgetDefinitions,
    shared?: SharedRegistryState,
  ) {
    this.shared = shared ?? { entries: new Map(), listeners: new Set(), root: this, version: 0 };
  }

  private get entries(): Map<WidgetKey, RuntimeSlots> {
    return this.shared.entries;
  }

  /** Bumps the version and notifies the subscribers: called when a key resolves to another definition. */
  private notifyChange(): void {
    this.shared.version += 1;
    this.shared.listeners.forEach((listener) => listener());
  }

  /**
   * Writes the runtime slots of a key, dropping the key once it holds none, and notifies when the
   * definition the key resolves to changed.
   *
   * @param key - The registry key.
   * @param slots - The slots the key must hold.
   */
  private setSlots(key: WidgetKey, slots: RuntimeSlots): void {
    const before = visibleOf(this.entries.get(key));
    if (visibleOf(slots)) {
      this.entries.set(key, slots);
    } else {
      this.entries.delete(key);
    }
    if (visibleOf(slots) !== before) this.notifyChange();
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
   * Returns the number of changes to the resolved definitions so far: a write that leaves every
   * key's visible definition unchanged does not count.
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
   * Registers a widget definition into a runtime tier. The first registration into that tier wins:
   * a tier that already holds the key keeps its definition. The other tier is untouched, so the
   * registration may shadow a lower tier's definition, or be shadowed by a higher one.
   *
   * A key held by a built-in definition is never registered into: a plugin registration there is
   * ignored with a warning, a legacy one is ignored silently (Angular and Vue seed the built-in
   * tabber as a legacy widget on every mount).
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

    const slots = this.entries.get(key);
    if (slots?.[source]) return;

    this.setSlots(key, { ...slots, [source]: definition });
  }

  /**
   * Removes a runtime entry from the given tier only, revealing the next tier's definition when it
   * holds one. Built-in definitions cannot be removed.
   *
   * @param key - The registry key.
   * @param source - The runtime tier to remove from.
   */
  unregister(key: WidgetKey, source: RuntimeWidgetDefinitionSource): void {
    const slots = this.entries.get(key);
    if (!slots?.[source]) return;

    this.setSlots(key, { ...slots, [source]: undefined });
  }

  /**
   * Looks up a widget definition: with no tier the one its highest present tier holds, otherwise
   * the one that tier holds.
   *
   * @param key - The registry key.
   * @param source - When set, returns the definition only if that tier holds the key.
   * @returns The definition, or `undefined` when none matches.
   */
  get(key: WidgetKey, source?: WidgetDefinitionSource): ErasedWidgetDefinition | undefined {
    const builtIn = this.internalDefinitions.get(key);
    if (builtIn) {
      return includesInternal(source) ? builtIn : undefined;
    }
    const slots = this.entries.get(key);
    if (source === undefined) return visibleOf(slots);
    return source === 'internal' ? undefined : slots?.[source];
  }

  /**
   * Checks whether a widget definition is registered. With a tier it answers for that tier alone,
   * so a key the legacy tier holds under a shadowing plugin still answers `true` for `'legacy'`.
   *
   * @param key - The registry key.
   * @param source - When set, checks only this tier.
   * @returns `true` when {@link WidgetDefinitionRegistry.get} would return a definition.
   */
  has(key: WidgetKey, source?: WidgetDefinitionSource): boolean {
    return this.get(key, source) !== undefined;
  }

  /**
   * Lists the widget definitions visible through this registry: built-ins first, then the runtime
   * keys in registration order, each one through the tier it resolves to — a shadowed definition is
   * not listed beside the one shadowing it.
   *
   * @param source - When set, lists only this tier.
   * @returns The matching definitions.
   */
  getAll(source?: WidgetDefinitionSource): readonly ErasedWidgetDefinition[] {
    const builtIns = includesInternal(source) ? [...this.internalDefinitions.values()] : [];
    const runtime =
      source === 'internal'
        ? []
        : [...this.entries.values()].flatMap((slots) => {
            const definition = source === undefined ? visibleOf(slots) : slots[source];
            return definition ? [definition] : [];
          });
    return [...builtIns, ...runtime];
  }
}
