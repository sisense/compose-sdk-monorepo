import { useMemo } from 'react';

import pick from 'lodash-es/pick';

import { getWidgetMetadata, toFrozenPlainData } from '../built-in-widgets/get-widget-metadata';
import { isCustomWidgetKey } from '../widget-identity/widget-key';
import { METADATA_FIELDS, type WidgetMetadata } from '../widget-metadata/types';
import type { ErasedWidgetDefinition } from './types';
import { useWidgetDefinitionRegistry } from './widget-definition-registry-context';

/**
 * The metadata half of a registered definition: its {@link METADATA_FIELDS} picked and deeply
 * frozen through the same projection the built-in manifests go through, so neither the body
 * component, the data options mapping nor the definition object itself can be reached through the
 * result.
 *
 * @param definition - The registered widget definition.
 * @returns The metadata of the widget type, frozen.
 */
const toWidgetMetadata = (definition: ErasedWidgetDefinition): WidgetMetadata =>
  toFrozenPlainData<WidgetMetadata>(pick(definition, METADATA_FIELDS));

/**
 * Hook for the metadata of every widget type the app can render: the built-in types and the
 * `custom:` types the registry of the nearest `WidgetDefinitionRegistryProvider` resolves — the
 * SDK's tabber, the widget plugins of the `plugins` prop and the types registered through
 * `useCustomWidgets`. One entry per key, built-ins first in `getWidgetMetadata()` order, then the
 * custom keys in registration order.
 *
 * It is the React twin of `getWidgetMetadata()`, which lists the built-in types alone and needs no
 * React: both return {@link WidgetMetadata}, so a host reads one shape. A plugin's entry is told by
 * its `widgetType`, `'custom'`, and carries its `customWidgetType`.
 *
 * Each entry is plain, deeply frozen data — no component, no data options mapping and no registry
 * object — so a host can keep, serialize or send it as it is. The result is memoised on the
 * registry view: a registration or an unregistration re-renders the caller with a new array, and
 * the entries of the types that did not change are rebuilt with it.
 *
 * @returns The metadata of every widget type the app can render, frozen.
 * @throws An error when there is no `WidgetDefinitionRegistryProvider` ancestor: call it under a
 *   provider that mounts one, which both `SisenseContextProvider` and
 *   `CustomPluginContextProvider` do.
 * @example
 * ```ts
 * import { useWidgetMetadata } from '@sisense/sdk-ui/sisense-internal';
 *
 * const metadata = useWidgetMetadata();
 * const plugins = metadata.filter(({ widgetType }) => widgetType === 'custom');
 * ```
 * @sisenseInternal
 */
export const useWidgetMetadata = (): readonly WidgetMetadata[] => {
  const registry = useWidgetDefinitionRegistry();
  return useMemo(
    () =>
      Object.freeze([
        ...getWidgetMetadata(),
        ...registry
          .getAll()
          .filter(({ key }) => isCustomWidgetKey(key))
          .map(toWidgetMetadata),
      ]),
    [registry],
  );
};
