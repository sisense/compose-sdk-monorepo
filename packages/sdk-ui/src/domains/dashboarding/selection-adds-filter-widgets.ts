import { createContext, useContext } from 'react';

/**
 * Whether a selection may add filter widgets to the dashboards below it. Only narrows what the Sisense
 * instance allows: it can turn adding off, never on.
 */
const SelectionAddsFilterWidgetsContext = createContext(true);

/**
 * Provides whether a selection may add filter widgets to the dashboards below it — `false` for a
 * dashboard whose layout changes are discarded, such as a jump-to-dashboard popup.
 */
export const SelectionAddsFilterWidgetsProvider = SelectionAddsFilterWidgetsContext.Provider;

/**
 * Reads whether a selection may add filter widgets here; `true` outside any provider.
 *
 * @returns `false` when a provider above turned adding off.
 */
export const useSelectionAddsFilterWidgets = (): boolean =>
  useContext(SelectionAddsFilterWidgetsContext);
