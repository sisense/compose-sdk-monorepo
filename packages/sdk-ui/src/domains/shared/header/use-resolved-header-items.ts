import { useMemo } from 'react';

import type { ResolveHeaderItemsOptions } from './resolve-header-items.js';
import { resolveHeaderItems } from './resolve-header-items.js';
import type { HeaderConfig, HeaderItem, ResolvedHeaderItem } from './types.js';

/**
 * Memoized React hook wrapper around {@link resolveHeaderItems}.
 *
 * Recomputes only when the built-in items, the user config, or the auto-anchor change.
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
