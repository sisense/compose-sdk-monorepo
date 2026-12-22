import type { CSSProperties, ReactNode } from 'react';
import { useCallback, useRef, useState } from 'react';

import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';

import { useThemeContext } from '@/infra/contexts/theme-provider/theme-context';
import { DEFAULT_BACKGROUND_COLOR, DEFAULT_TEXT_COLOR } from '@/shared/const.js';

import RightArrowIcon from './right-arrow-icon.js';

type NestedMenuItemProps = {
  children: ReactNode;
  label: string | ReactNode;
  allowOpen: boolean;
  disabled?: boolean;
  style?: CSSProperties;
  className?: string;
};

/**
 * Context menu item that opens a submenu with its children while hovered.
 *
 * @param props - Nested menu item props; the submenu opens only while `allowOpen` is true.
 * @returns The menu item element with its submenu.
 */
export const NestedMenuItem = (props: NestedMenuItemProps) => {
  const { children, label, allowOpen, disabled, style, className = '' } = props;
  const { themeSettings } = useThemeContext();
  // Held in state (via a callback ref) so the submenu can anchor to it without reading a ref while rendering
  const [menuItemElement, setMenuItemElement] = useState<HTMLDivElement | null>(null);
  const nestedMenuRef = useRef<HTMLDivElement | null>(null);
  const [isSubMenuOpen, setIsSubMenuOpen] = useState(false);

  const handleMenuItemMouseEnter = useCallback(() => {
    if (!disabled) {
      setIsSubMenuOpen(true);
    }
  }, [disabled]);
  const handleMenuItemMouseLeave = useCallback(() => setIsSubMenuOpen(false), []);
  const handleNestedMenuMouseEnter = useCallback(() => setIsSubMenuOpen(true), []);
  const handleNestedMenuMouseLeave = useCallback(() => setIsSubMenuOpen(false), []);

  const open = isSubMenuOpen && allowOpen;

  return (
    <div ref={setMenuItemElement} className={`csdk-menu-item ${className}`}>
      <MenuItem
        disabled={disabled}
        sx={{
          width: '100%',
          minWidth: '170px',
          height: '29px',
          minHeight: '29px',
          fontFamily: themeSettings.typography.fontFamily,
          fontSize: '13px',
          paddingLeft: '30px',
          paddingRight: '0px',
          color: DEFAULT_TEXT_COLOR,
          '&:hover': {
            backgroundColor: DEFAULT_BACKGROUND_COLOR,
          },
          ...style,
        }}
        onMouseEnter={handleMenuItemMouseEnter}
        onMouseLeave={handleMenuItemMouseLeave}
      >
        <div
          className="csdk-menu-item-content"
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: `space-between`,
          }}
        >
          {label}
          <RightArrowIcon />
        </div>
      </MenuItem>
      <Menu
        ref={nestedMenuRef}
        style={{ pointerEvents: 'none' }}
        anchorEl={menuItemElement}
        anchorOrigin={{
          horizontal: 'right',
          vertical: 'top',
        }}
        transformOrigin={{
          horizontal: 'left',
          vertical: 'top',
        }}
        open={open}
        autoFocus={false}
        disableAutoFocus
        disableEnforceFocus
        MenuListProps={{
          sx: {
            paddingTop: 0,
            paddingBottom: 0,
          },
        }}
        slotProps={{
          paper: {
            sx: {
              borderRadius: 0,
              border: '1px solid #bababa',
              boxShadow: '0 2px 4px 0 rgba(0,0,0,0.3)',
              fontFamily: themeSettings.typography.fontFamily,
            },
          },
        }}
        onClose={() => {
          setIsSubMenuOpen(false);
        }}
        onMouseEnter={handleNestedMenuMouseEnter}
        onMouseLeave={handleNestedMenuMouseLeave}
      >
        <div style={{ pointerEvents: 'auto' }}>{children}</div>
      </Menu>
    </div>
  );
};
