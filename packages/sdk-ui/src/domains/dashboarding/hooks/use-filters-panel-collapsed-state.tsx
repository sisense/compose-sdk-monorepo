import { useCallback, useState } from 'react';

export const LS_KEY_FILTERS_PANEL_COLLAPSED = 'csdk_dashboard_filters_panel_collapsed';

let hasWarnedAboutLocalStorage = false;

/**
 * Logs the first storage failure of the session; the panel keeps working in memory.
 *
 * @param action - The storage operation that failed.
 * @param error - The error it threw.
 */
function warnLocalStorageFailure(action: 'read' | 'write', error: unknown): void {
  if (hasWarnedAboutLocalStorage) {
    return;
  }
  hasWarnedAboutLocalStorage = true;
  console.warn(
    `Dashboard: failed to ${action} the filters panel collapsed state in localStorage; it will not persist.`,
    error,
  );
}

/**
 * Reads the stored collapsed state.
 *
 * @returns The stored state, or `undefined` when absent or when storage is unavailable.
 */
function readStoredCollapsedState(): boolean | undefined {
  try {
    const value = localStorage.getItem(LS_KEY_FILTERS_PANEL_COLLAPSED);
    return value ? value === 'true' : undefined;
  } catch (error) {
    // Storage is blocked, e.g. in an iframe sandboxed without `allow-same-origin`.
    warnLocalStorageFailure('read', error);
    return undefined;
  }
}

function writeStoredCollapsedState(state: boolean): void {
  try {
    localStorage.setItem(LS_KEY_FILTERS_PANEL_COLLAPSED, state ? 'true' : 'false');
  } catch (error) {
    // Blocked storage or quota — the in-memory state still applies.
    warnLocalStorageFailure('write', error);
  }
}

/**
 * Returns the collapsed state of the filters panel and its setter, optionally persisted in local storage.
 *
 * @param initialState - Collapsed state to use when nothing is stored.
 * @param shouldUseLocalStorage - Whether to read and persist the state in local storage.
 * @returns The collapsed state and its setter.
 */
export const useFiltersPanelCollapsedState = (
  initialState = false,
  shouldUseLocalStorage = false,
): [boolean, (state: boolean) => void] => {
  const [isCollapsed, setIsCollapsed] = useState(() =>
    shouldUseLocalStorage ? readStoredCollapsedState() ?? initialState : initialState,
  );

  const setAndStoreIsCollapsed = useCallback(
    (state: boolean) => {
      if (shouldUseLocalStorage) {
        writeStoredCollapsedState(state);
      }
      setIsCollapsed(state);
    },
    [shouldUseLocalStorage],
  );

  return [isCollapsed, setAndStoreIsCollapsed];
};
