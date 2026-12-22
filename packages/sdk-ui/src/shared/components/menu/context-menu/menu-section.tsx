import type { ReactNode } from 'react';

import ListSubheader from '@mui/material/ListSubheader';

import { useThemeContext } from '@/infra/contexts/theme-provider/theme-context';
import { DEFAULT_TEXT_COLOR } from '@/shared/const';

type MenuSectionProps = {
  children: ReactNode;
};

/**
 * Themed context menu section title.
 *
 * @param props - The section title content.
 * @returns The section header element.
 */
export const MenuSection = (props: MenuSectionProps) => {
  const { children } = props;
  const { themeSettings } = useThemeContext();
  return (
    <ListSubheader
      sx={{
        width: '100%',
        minWidth: '170px',
        backgroundColor: '#f2f2f2',
        borderBottom: '1px solid #e6e6e6',
        height: '29px',
        lineHeight: '29px',
        fontFamily: themeSettings.typography.fontFamily,
        fontSize: '13px',
        paddingLeft: '15px',
        paddingRight: '15px',
        color: DEFAULT_TEXT_COLOR,
      }}
    >
      {children}
    </ListSubheader>
  );
};
