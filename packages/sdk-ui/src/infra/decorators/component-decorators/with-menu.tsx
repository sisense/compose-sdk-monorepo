import { useMenuContext } from '@/infra/contexts/menu-provider/menu-context';
import { MenuProvider } from '@/infra/contexts/menu-provider/menu-provider';

import type { ComponentDecorator } from './as-sisense-component';

/** Configuration of {@link withMenu}. */
type MenuConfig = {
  /** Whether the component gets its own menu root when no ancestor provides one. */
  shouldHaveOwnMenuRoot?: boolean;
};

/**
 * Adds a menu root to the component when it should have its own and no ancestor provides one.
 *
 * @param config - Whether the component should have its own menu root.
 * @returns A function that wraps a component in a menu provider when needed.
 */
export const withMenu: ComponentDecorator<MenuConfig> = (config = {}) => {
  const { shouldHaveOwnMenuRoot } = config;
  return (Component) => {
    return function MenuRoot(props) {
      const menuContext = useMenuContext();
      const hasParentMenuRoot = !!menuContext;
      const shouldInitializeMenuRoot = shouldHaveOwnMenuRoot && !hasParentMenuRoot;

      if (shouldInitializeMenuRoot) {
        return (
          <MenuProvider>
            <Component {...props} />
          </MenuProvider>
        );
      }

      return <Component {...props} />;
    };
  };
};
