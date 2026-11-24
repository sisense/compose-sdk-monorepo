import { useCallback, useEffect, useState } from 'react';

import type { ContextMenuProps, MenuItemSection } from '../../../../props.js';
import './context-menu.scss';
import { MenuItem } from './menu-item.js';
import { MenuSection } from './menu-section.js';
import { Menu } from './menu.js';
import { NestedMenuItem } from './nested-menu-item.js';

export const CONTEXT_MENU_SELECTED_WITH_DOT_CLASS = 'csdk-context-menu-selected-with-dot';

/**
 * Context menu.
 *
 * @example
 * ```tsx
 * import { useState } from 'react';
 * import { ContextMenu, MenuPosition } from '@sisense/sdk-ui';
 *
 * const CodeExample = () => {
 *   const [position, setPosition] = useState<MenuPosition | null>(null);
 *
 *   return (
 *     <div
 *       onContextMenu={(event) => {
 *         event.preventDefault();
 *         setPosition({ left: event.clientX, top: event.clientY });
 *       }}
 *     >
 *       Right-click me
 *       <ContextMenu
 *         position={position}
 *         closeContextMenu={() => setPosition(null)}
 *         itemSections={[
 *           { items: [{ caption: 'Option 1', onClick: () => console.log('Option 1') }] },
 *         ]}
 *       />
 *     </div>
 *   );
 * };
 *
 * export default CodeExample;
 * ```
 *
 * @group Drilldown
 * @public
 */
export const ContextMenu = ({
  position,
  itemSections,
  children,
  closeContextMenu,
  alignment,
}: ContextMenuProps) => {
  const [innerItemSections, setInnerItemSections] = useState(itemSections);
  const open = !!position;

  // Note: prevents the immediate removal of the "itemSections" value, which causes flickering during the menu close animation.
  useEffect(() => {
    if (itemSections) {
      setInnerItemSections(itemSections);
    }
  }, [itemSections]);

  const renderMenuItemSection = useCallback(
    (itemSection: MenuItemSection, key?: string | number) => {
      const { sectionTitle, items = [] } = itemSection;

      return (
        <div key={key ?? sectionTitle} className="csdk-menu-section">
          {sectionTitle && <MenuSection>{sectionTitle}</MenuSection>}

          {items.map((item, index) => {
            const { subItems } = item;
            const hasSubItems = subItems && subItems.length;

            if (hasSubItems) {
              return (
                <NestedMenuItem
                  key={index}
                  label={item.caption}
                  allowOpen={open}
                  style={item.style}
                  className={item.class}
                >
                  {subItems.map(renderMenuItemSection)}
                </NestedMenuItem>
              );
            }

            return (
              <MenuItem
                key={index}
                disabled={item.disabled}
                style={item.style}
                className={item.class}
                onClick={() => {
                  closeContextMenu();
                  item.onClick?.();
                }}
              >
                {item.caption}
              </MenuItem>
            );
          })}
        </div>
      );
    },
    [closeContextMenu, open],
  );

  return (
    <>
      <Menu
        position={position ?? null}
        open={open}
        onClose={closeContextMenu}
        alignment={alignment}
      >
        {innerItemSections?.map(renderMenuItemSection)}
        {children}
      </Menu>
    </>
  );
};
