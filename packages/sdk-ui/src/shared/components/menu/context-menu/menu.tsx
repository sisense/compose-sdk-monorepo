import type { ReactNode } from 'react';
import { useMemo } from 'react';

import type { MenuProps as MuiMenuProps } from '@mui/material/Menu';
import MuiMenu from '@mui/material/Menu';

import { useThemeContext } from '@/infra/contexts/theme-provider/theme-context';
import type { MenuAlignment, MenuPosition } from '@/types';

type MenuProps = {
  children: ReactNode;
  open: boolean;
  position: MenuPosition | null;
  onClose: () => void;
  alignment?: MenuAlignment;
};

// Converts the alignment to the anchor origin and transform origin for the MuiMenu component
const getOrigins = (
  alignment?: MenuAlignment,
): Pick<MuiMenuProps, 'anchorOrigin' | 'transformOrigin'> => {
  const horizontalTransform = alignment?.horizontal === 'right' ? 'right' : 'left';
  const verticalTransform = alignment?.vertical === 'bottom' ? 'bottom' : 'top';

  return {
    anchorOrigin: {
      vertical: 'top',
      horizontal: 'left',
    },
    transformOrigin: {
      vertical: verticalTransform,
      horizontal: horizontalTransform,
    },
  };
};

/**
 * Themed popup menu anchored at a screen position.
 *
 * @param props - Menu props: content, open state, anchor `position`, close handler and alignment
 *   relative to the position.
 * @returns The menu element.
 */
export const Menu = (props: MenuProps) => {
  const { children, open, position, onClose, alignment } = props;
  const { themeSettings } = useThemeContext();
  const origins = useMemo(() => getOrigins(alignment), [alignment]);

  return (
    <MuiMenu
      MenuListProps={{
        dense: true,
        sx: {
          paddingTop: 0,
          paddingBottom: 0,
          fontFamily: themeSettings.typography.fontFamily,
        },
      }}
      anchorReference="anchorPosition"
      anchorPosition={position ?? { left: 0, top: 0 }}
      anchorOrigin={origins.anchorOrigin}
      transformOrigin={origins.transformOrigin}
      disableEnforceFocus
      disableRestoreFocus
      open={open}
      onClose={onClose}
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
    >
      {children}
    </MuiMenu>
  );
};
