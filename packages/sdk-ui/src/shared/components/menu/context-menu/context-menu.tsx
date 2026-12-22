import { useState } from 'react';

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
 * @param props - Context menu props.
 * @returns Context menu.
 * @group Drilldown
 * @public
 */
export const ContextMenu = (props: ContextMenuProps) => {
  const { position, itemSections, children, closeContextMenu, alignment } = props;
  const [lastItemSections, setLastItemSections] = useState(itemSections);
  const open = !!position;

  // Note: prevents the immediate removal of the "itemSections" value, which causes flickering during the menu close animation.
  if (itemSections && itemSections !== lastItemSections) {
    setLastItemSections(itemSections);
  }
  const innerItemSections = itemSections || lastItemSections;

  return (
    <>
      <Menu
        position={position ?? null}
        open={open}
        onClose={closeContextMenu}
        alignment={alignment}
      >
        {innerItemSections?.map((itemSection, index) =>
          renderMenuItemSection(itemSection, index, { open, closeContextMenu }),
        )}
        {children}
      </Menu>
    </>
  );
};

/** What {@link renderMenuItemSection} needs from the context menu. */
type MenuItemSectionContext = {
  /** Whether the context menu is open; nested submenus open only while it is. */
  open: boolean;
  /** Closes the context menu; called before an item's click handler. */
  closeContextMenu: () => void;
};

/**
 * Renders a menu section with its title and items, recursing into the sub-items of nested items.
 *
 * @param itemSection - The section to render.
 * @param key - The React key, used when the section has no title.
 * @param context - The open state and the close handler of the context menu.
 * @returns The section element.
 */
function renderMenuItemSection(
  itemSection: MenuItemSection,
  key: string | number | undefined,
  context: MenuItemSectionContext,
) {
  const { open, closeContextMenu } = context;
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
              {subItems.map((subItem, subIndex) =>
                renderMenuItemSection(subItem, subIndex, context),
              )}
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
}
