import { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import { FilterTileMenuTargets } from '@/domains/filters/components/filter-tile/filter-tile-menu-targets';
import type { MenuActionItem } from '@/shared/types/menu-item';

type LockMenuItemParams = {
  /** Current lock state. */
  locked: boolean;
  /** Handler for lock toggle. */
  onLockToggle: () => void;
};

/**
 * Builds the lock menu item for the filter tile.
 *
 * @param params - The current lock state and the handler that toggles it.
 * @returns Filter tile lock menu item.
 */
export function useFilterTileLockMenuItem(params: LockMenuItemParams): MenuActionItem {
  const { locked, onLockToggle } = params;
  const { t } = useTranslation();

  const lockCaption = useCallback((): string => {
    return locked ? t('filterTile.menu.unlock') : t('filterTile.menu.lock');
  }, [locked, t]);

  return useMemo(() => {
    return {
      type: 'action' as const,
      id: FilterTileMenuTargets.Lock,
      caption: lockCaption(),
      onClick: onLockToggle,
    };
  }, [lockCaption, onLockToggle]);
}
