import { useContext } from 'react';

import type { BuiltInWidgetKey } from '../widget-identity/types';
import type { ErasedWidgetDefinition } from './types';
import {
  WIDGET_DEFINITION_REGISTRY_MISSING_MESSAGE,
  WidgetDefinitionRegistryRootContext,
} from './widget-definition-registry-context';

/**
 * Reads the widget definition of a built-in widget key: a plain lookup on every render, never
 * memoized on the registry.
 *
 * It resolves against the stable root, not the view: the internal tier is fixed for a root, so a
 * built-in body can neither be registered nor replaced at runtime, and a built-in host is not
 * re-rendered by a plugin or legacy registration. A custom widget key is read against the view by
 * its own hook instead (`useCustomWidgetDefinition`); a key's family is part of its identity,
 * so every host knows statically which of the two it needs.
 *
 * @param key - The built-in registry key of the widget's type.
 * @returns The widget definition, or `undefined` when the registry was created without it.
 * @throws When there is no `WidgetDefinitionRegistryProvider` ancestor.
 */
export const useBuiltInWidgetDefinition = (
  key: BuiltInWidgetKey,
): ErasedWidgetDefinition | undefined => {
  const registry = useContext(WidgetDefinitionRegistryRootContext);
  if (registry === null) {
    throw new Error(WIDGET_DEFINITION_REGISTRY_MISSING_MESSAGE);
  }
  return registry.get(key);
};
