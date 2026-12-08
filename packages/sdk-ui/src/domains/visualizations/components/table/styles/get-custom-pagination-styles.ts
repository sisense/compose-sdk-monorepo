import type { CompleteThemeSettingsInternal } from '../../../../../types';

/**
 * Builds the MUI `sx` styles for the table's pagination control: the item list kept on one line,
 * and the page items colored and typed from the theme (the selected page in the main text color).
 *
 * @param themeSettings - The theme settings.
 * @returns The `sx` style object for the MUI `Pagination` component.
 */
export const getCustomPaginationStyles = (themeSettings: CompleteThemeSettingsInternal) => {
  return {
    // MUI wraps the item list by default, which would push the control onto a second row and out
    // of the fixed-height footer. It is compacted to fit instead — see `getPaginationFooterLayout`.
    '& .MuiPagination-ul': {
      flexWrap: 'nowrap',
    },
    '& .MuiPaginationItem-circular.Mui-selected': {
      color: themeSettings.chart.textColor,
    },
    '& .MuiPaginationItem-circular': {
      color: themeSettings.chart.secondaryTextColor,
      fontFamily: themeSettings.typography.fontFamily,
    },
  };
};
