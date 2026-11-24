import { useContext } from 'react';

import type { CustomWidgetKey } from '../widget-identity/widget-key';
import type { ErasedWidgetDefinition } from './types';
import {
  WIDGET_DEFINITION_REGISTRY_MISSING_MESSAGE,
  WidgetDefinitionRegistryContext,
} from './widget-definition-registry-context';

/**
 * Reads the widget definition registered under a custom widget key: a plain lookup on every render,
 * never memoized on the registry.
 *
 * It resolves against the view, which changes with the registry's contents, so a widget registered
 * after the first render gets its body on that change. A built-in key is read against the stable
 * root by its own hook instead: a key's family is part of its identity, so every host knows
 * statically which of the two it needs, and a built-in host is not re-rendered by a registration.
 *
 * Values derived from the result (a body wrapped in an error boundary, for example) are memoized on
 * `definition.visualization.Component`, not on the registry.
 *
 * @param key - The `custom:`-prefixed registry key of the widget's type.
 * @returns The widget definition, or `undefined` when none is registered under the key.
 * @throws When there is no `WidgetDefinitionRegistryProvider` ancestor.
 */
export const useCustomWidgetDefinition = (
  key: CustomWidgetKey,
): ErasedWidgetDefinition | undefined => {
  const registry = useContext(WidgetDefinitionRegistryContext);
  if (registry === null) {
    throw new Error(WIDGET_DEFINITION_REGISTRY_MISSING_MESSAGE);
  }
  return registry.get(key);
};
