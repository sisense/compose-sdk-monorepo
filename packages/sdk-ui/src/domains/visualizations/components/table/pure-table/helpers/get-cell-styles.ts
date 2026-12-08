import { getSlightlyDifferentColor } from '@/shared/utils/color/index.js';

import type { CompleteThemeSettingsInternal } from '../../../../../../types.js';
import type { TableCustomStyles } from '../types.js';

const oddIndex = (rowIndex: number) => rowIndex % 2 === 1;

type GetCellStylesParams = {
  colIndex?: number;
  rowIndex?: number;
  themeSettings: CompleteThemeSettingsInternal;
  customStyles?: TableCustomStyles;
  isHeaderCell?: boolean;
};

/**
 * Resolves the text color, background color and font of a table cell.
 *
 * Cells start from the theme's chart text and background colors. A header cell takes the header
 * color when it is enabled. A data cell in an odd column or odd row (zero-based) takes the
 * alternating column or row color when enabled; the row color wins where both apply. An enabled
 * color with no background falls back to a shade slightly off the theme background.
 *
 * @param params - The cell's zero-based column and row index (both default to `0`), the theme,
 *   the table's custom styles, and whether the cell is a header cell.
 * @returns The cell's `color`, `backgroundColor` and `fontFamily`.
 */
export const getCellStyles = (params: GetCellStylesParams) => {
  const { colIndex = 0, rowIndex = 0, themeSettings, customStyles, isHeaderCell } = params;
  let color = themeSettings.chart.textColor;
  const fontFamily = themeSettings.typography.fontFamily;
  let backgroundColor = themeSettings.chart.backgroundColor;
  const fillBGColor = getSlightlyDifferentColor(backgroundColor);

  if (isHeaderCell) {
    if (customStyles?.header?.color?.enabled) {
      backgroundColor = customStyles?.header?.color?.backgroundColor || fillBGColor;
      color = customStyles?.header?.color?.textColor || color;
    }
  } else {
    if (customStyles?.columns?.alternatingColor?.enabled && oddIndex(colIndex)) {
      backgroundColor = customStyles?.columns?.alternatingColor?.backgroundColor || fillBGColor;
      color = customStyles?.columns?.alternatingColor?.textColor || color;
    }
    if (customStyles?.rows?.alternatingColor?.enabled && oddIndex(rowIndex)) {
      backgroundColor = customStyles?.rows?.alternatingColor?.backgroundColor || fillBGColor;
      color = customStyles?.rows?.alternatingColor?.textColor || color;
    }
  }

  return {
    color,
    backgroundColor,
    fontFamily,
  };
};
