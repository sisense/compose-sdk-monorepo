import { useCallback, useRef } from 'react';

import type { MenuOptions } from '../types.js';
import { useMenu } from './use-menu.js';

/** Combines the options of several menus into the options of one menu. */
export type CombineMenusFn = (menusOptions: MenuOptions[]) => MenuOptions;

/** Parameters of {@link useCombinedMenu}. */
export interface CombinedMenuParams {
  /** Function to combine the current menu options with the captured menu options. */
  combineMenus: CombineMenusFn;
}

/**
 * Custom hook to manage a combined menu flow,
 * allowing to combine multiple menus options opened one after the other.
 *
 * @param params - The function that combines the captured menus options.
 * @returns An `openMenu` function that captures the options and opens the combined menu.
 */
export const useCombinedMenu = (params: CombinedMenuParams) => {
  const { combineMenus } = params;
  const capturedMenusOptions = useRef<MenuOptions[]>([]);
  const menuApi = useMenu();

  const openCombinedMenu = useCallback(() => {
    const combinedMenusOptions =
      capturedMenusOptions.current.length === 1
        ? capturedMenusOptions.current[0]
        : combineMenus(capturedMenusOptions.current);

    menuApi.openMenu({
      ...combinedMenusOptions,
      onClose: () => {
        // Reset first so a throwing caller handler cannot leave stale captured menus behind
        capturedMenusOptions.current = [];
        combinedMenusOptions.onClose?.();
      },
    });
  }, [menuApi, combineMenus]);

  const openMenu = useCallback(
    (options: MenuOptions) => {
      capturedMenusOptions.current.push(options);

      openCombinedMenu();
    },
    [openCombinedMenu],
  );

  return {
    openMenu,
  };
};
