import { resolveHeaderMenuItems } from '@/domains/shared/header';

import type { WidgetHeaderMenuConfig } from './widget-header-config.js';
import { WidgetMenuButton } from './widget-menu-button.js';

/** Props of {@link WidgetHeaderMenu}. */
export interface WidgetHeaderMenuProps {
  /**
   * Configuration options for the widget header menu.
   */
  config?: WidgetHeaderMenuConfig;
  /**
   * Size (px) of the menu button, as resolved by the header layout.
   */
  size?: number;
}

/**
 * Renders the widget header menu button, or nothing when the menu is disabled or has no items.
 *
 * @param props - The menu config and the button size.
 * @returns The menu button, or `null` when the resolved menu has no items.
 */
export function WidgetHeaderMenu(props: WidgetHeaderMenuProps): JSX.Element | null {
  const { config, size } = props;
  const menuItems = resolveHeaderMenuItems(config);

  if (!menuItems.length) return null;

  return <WidgetMenuButton menuItems={menuItems} size={size} />;
}
