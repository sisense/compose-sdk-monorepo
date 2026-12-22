import { useMemo } from 'react';

import type { ResolveHeaderItemsOptions } from './resolve-header-items.js';
import { resolveHeaderItems } from './resolve-header-items.js';
import type { HeaderConfig, HeaderItem, ResolvedHeaderItem } from './types.js';

/**
 * Memoized React hook wrapper around {@link resolveHeaderItems}.
 *
 * Recomputes only when the built-in items, the user config, or the auto-anchor change.
 *
 * @param builtInItems - The component's built-in items in their declared order.
 * @param config - The user header configuration.
 * @param options - The resolution options; only `autoAnchorId` is read.
 * @returns The visible items in their final order.
 */
export const useResolvedHeaderItems = (
  builtInItems: HeaderItem[],
  config?: HeaderConfig,
  options?: ResolveHeaderItemsOptions,
): ResolvedHeaderItem[] => {
  const autoAnchorId = options?.autoAnchorId;
  return useMemo(
    () => resolveHeaderItems(builtInItems, config, { autoAnchorId }),
    [builtInItems, config, autoAnchorId],
  );
};
