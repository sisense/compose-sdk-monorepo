import { useSyncExternalStoreWithSelector } from 'use-sync-external-store/shim/with-selector.js';

import type { DashboardStore, DashboardStoreState } from './types.js';

/**
 * Reads a slice of a dashboard store and re-renders when it changes. Works on React 17 through the
 * official `useSyncExternalStore` shim. The selector must return a state slice, not a fresh object.
 *
 * @param store - The dashboard store.
 * @param selector - Picks the slice.
 * @returns The selected slice.
 */
export function useDashboardStoreSelector<T>(
  store: DashboardStore,
  selector: (state: DashboardStoreState) => T,
): T {
  return useSyncExternalStoreWithSelector(
    store.subscribe,
    store.getState,
    store.getState,
    selector,
  );
}
