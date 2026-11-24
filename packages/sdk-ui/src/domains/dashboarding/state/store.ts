import type { DashboardStore, DashboardStoreState } from './types.js';

/**
 * Creates a dashboard store: one state reference, replaced wholesale, with synchronous
 * notification of the listeners in subscription order. A listener that throws is logged and does
 * not stop the others.
 *
 * @param initial - The initial state.
 * @returns The store.
 */
export function createDashboardStore(initial: DashboardStoreState): DashboardStore {
  let state = initial;
  const listeners = new Set<() => void>();

  return {
    getState: () => state,
    setState(next) {
      if (next === state) return;
      state = next;
      [...listeners].forEach((listener) => {
        try {
          listener();
        } catch (error) {
          console.error('[DashboardStore] listener failed', error);
        }
      });
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    destroy() {
      listeners.clear();
    },
  };
}
