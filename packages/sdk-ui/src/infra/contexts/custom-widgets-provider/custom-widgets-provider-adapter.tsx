import type { PropsWithChildren } from 'react';
import { useEffect, useRef } from 'react';

import type { ErasedWidgetDefinition } from '@/domains/widgets/widget-definitions';
import { useWidgetDefinitionRegistryRoot } from '@/domains/widgets/widget-definitions';
import { type CustomWidgetKey, customWidgetKey } from '@/domains/widgets/widget-identity';
import { toLegacyWidgetDefinition } from '@/infra/plugins/widget-plugins/to-legacy-widget-definition';
import type { CustomVisualization } from '@/infra/plugins/widget-plugins/types';

import type { CustomContextProviderProps } from '../../../types';
import type { CustomWidgetComponent, CustomWidgetComponentProps } from './types.js';

/** @internal */
export type CustomWidgetsProviderAdapterProps = CustomContextProviderProps<
  CustomWidgetsContextAdapter<CustomWidgetComponentProps>
>;

/** @internal */
export type CustomWidgetsContextAdapter<T = CustomWidgetComponentProps> = {
  customWidgetsMap: Map<string, CustomWidgetComponent<T>>;
};

/**
 * Minimal registry interface for legacy widget reconciliation.
 * Keeps the helper decoupled from the concrete registry implementation.
 */
interface LegacyWidgetRegistry {
  register(definition: ErasedWidgetDefinition, source: 'legacy'): void;
  unregister(key: CustomWidgetKey, source: 'legacy'): void;
}

/**
 * Reconciles the registry with the current customWidgetsMap:
 * - Registers new or changed widgets (unregister first if component reference changed).
 * - Unregisters widgets that were removed from the map.
 * - Leaves a key whose component is unchanged untouched.
 *
 * @param registry - The registry to update.
 * @param current - The custom widgets map to reconcile to.
 * @param prev - The custom widgets map the registry was last reconciled to.
 */
function reconcileLegacyWidgets(
  registry: LegacyWidgetRegistry,
  current: Map<string, CustomWidgetComponent<CustomWidgetComponentProps>>,
  prev: Map<string, CustomWidgetComponent<CustomWidgetComponentProps>>,
): void {
  current.forEach((component, widgetTypeName) => {
    const prevComponent = prev.get(widgetTypeName);
    if (prevComponent !== component) {
      registry.unregister(customWidgetKey(widgetTypeName), 'legacy');
      registry.register(
        toLegacyWidgetDefinition(widgetTypeName, component as CustomVisualization),
        'legacy',
      );
    }
  });

  prev.forEach((_, widgetTypeName) => {
    if (!current.has(widgetTypeName)) {
      registry.unregister(customWidgetKey(widgetTypeName), 'legacy');
    }
  });
}

/**
 * Custom Widget Provider Adapter component that allows passing external custom widgets context.
 *
 * Bridges pre-initialized custom widget data from an external wrapper to child React components.
 * Syncs the widget registry with customWidgetsMap on updates and cleans up on unmount.
 *
 * @param props - The external custom widgets context, an optional error to throw, and children.
 * @returns The children, rendered unchanged.
 * @internal
 */
export const CustomWidgetsProviderAdapter: React.FC<
  PropsWithChildren<CustomWidgetsProviderAdapterProps>
> = (props) => {
  const { error, context, children } = props;
  if (error) {
    throw error;
  }
  // The stable root, from its own context: a registration neither re-renders this adapter nor
  // re-runs the effects below.
  const widgetRegistry = useWidgetDefinitionRegistryRoot();
  const { customWidgetsMap } = context;
  const prevRef = useRef<Map<string, CustomWidgetComponent<CustomWidgetComponentProps>>>(new Map());

  // One rule: the legacy tier equals the current map. A map change touches only the keys it changes.
  useEffect(() => {
    reconcileLegacyWidgets(widgetRegistry, customWidgetsMap, prevRef.current);
    prevRef.current = new Map(customWidgetsMap);
  }, [customWidgetsMap, widgetRegistry]);

  // Everything is cleared only on unmount. Resetting `prevRef` lets a remount (StrictMode runs
  // mount, cleanup, mount) register the whole map again.
  useEffect(
    () => () => {
      prevRef.current.forEach((_, widgetTypeName) =>
        widgetRegistry.unregister(customWidgetKey(widgetTypeName), 'legacy'),
      );
      prevRef.current = new Map();
    },
    [widgetRegistry],
  );

  return <>{children}</>;
};
