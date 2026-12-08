import { type JaqlPanel, UserType } from '@sisense/sdk-pivot-query-client';
import type { InputStyles, PivotDataNode, PivotTreeNode } from '@sisense/sdk-pivot-ui';

import { getColoringServiceByColorOptions } from '@/domains/visualizations/core/chart-data-options/coloring';
import { getInterpolatorFn } from '@/domains/visualizations/core/chart-data-options/coloring/range-coloring';
import type {
  PivotTableDataOptions,
  StyledMeasureColumn,
} from '@/domains/visualizations/core/chart-data-options/types';
import type { RangeDataColorOptions } from '@/domains/visualizations/core/chart-data/data-coloring';
import { scaleBrightness, toGray } from '@/shared/utils/color';
import type { CompleteThemeSettingsInternal } from '@/types';

import { getPivotDataOptionByJaqlIndex } from '../utils';

const DEFAULT_MIN_COLOR = '#000000';
const DEFAULT_MAX_COLOR = '#ffffff';

/**
 * Creates the pivot data-cell formatter that applies the conditional background color and the
 * data-bar color of each measure.
 *
 * The returned formatter mutates the cell: it merges `backgroundColor` / `databarColor` into
 * `cell.style`, and for range (`Relative`) coloring stores the interpolator setup on `cell.store`
 * so the pivot renderer can color the cell against the column's min/max. Subtotal and grand-total
 * cells are left uncolored, and a date measure keeps only static colors.
 *
 * @param dataOptions - The pivot data options, used to find the measure behind each cell.
 * @param themeSettings - The theme; its first variant color seeds the default range colors.
 * @returns A data-cell formatter, run on the data service's cell-format event.
 */
export function createDataCellColorFormatter(
  dataOptions: PivotTableDataOptions,
  themeSettings: CompleteThemeSettingsInternal,
) {
  return (
    cell: PivotDataNode,
    rowItem: PivotTreeNode,
    columnItem: PivotTreeNode,
    jaqlPanelItem: JaqlPanel | undefined,
  ) => {
    const style: InputStyles = {};

    if (
      rowItem.userType === UserType.SUB_TOTAL ||
      rowItem.userType === UserType.GRAND_TOTAL ||
      columnItem.userType === UserType.SUB_TOTAL ||
      columnItem.userType === UserType.GRAND_TOTAL ||
      (columnItem.parent && columnItem.parent.userType === UserType.SUB_TOTAL) ||
      (columnItem.parent && columnItem.parent.userType === UserType.GRAND_TOTAL)
    ) {
      return;
    }

    const dataOption = getPivotDataOptionByJaqlIndex(dataOptions, jaqlPanelItem?.field?.index);
    const colorFormat = (dataOption as StyledMeasureColumn)?.color;
    const dataBarsColorFormat = (dataOption as StyledMeasureColumn)?.dataBarsColor;
    // a date has no numeric scale, so a colour that reads the cell value would compare against an
    // ISO string; a Static colour never reads the value and is kept, Absolute and Relative are
    // skipped
    const isDateCell = jaqlPanelItem?.jaql?.datatype === 'datetime';

    if (colorFormat) {
      const coloringService = getColoringServiceByColorOptions(colorFormat);

      if (
        coloringService.type === 'Static' ||
        (coloringService.type === 'Absolute' && !isDateCell)
      ) {
        const color = coloringService.getColor(cell.value);
        if (color) style.backgroundColor = color as string;
      } else if (coloringService.type === 'Relative' && !isDateCell) {
        const rangeColorOptions = colorFormat as RangeDataColorOptions;
        const [baseColor] = themeSettings.palette.variantColors;
        const minColor = baseColor ? scaleBrightness(baseColor, 0.2) : DEFAULT_MIN_COLOR;
        const maxColor = baseColor ? scaleBrightness(baseColor, -0.2) : DEFAULT_MAX_COLOR;

        const compileRangeArgs = {
          steps: rangeColorOptions.steps,
          min: rangeColorOptions.minColor,
          max: rangeColorOptions.maxColor,
          minDef: minColor,
          maxDef: maxColor,
          minGray: toGray(minColor),
          maxGray: toGray(maxColor),
        };

        cell.store = cell.store || {};
        cell.store.compileRange = ({ min, max, minvalue, midvalue, maxvalue }) =>
          getInterpolatorFn(
            min ?? '#000000',
            max ?? '#ffffff',
            minvalue ?? 0,
            midvalue ?? 0,
            maxvalue ?? 0,
          );
        cell.store.compileRangeContext = {};
        cell.store.compileRangeArgs = compileRangeArgs;
      }
    }

    if (dataBarsColorFormat) {
      const dataBarsColoringService = getColoringServiceByColorOptions(dataBarsColorFormat);
      if (
        dataBarsColoringService.type === 'Static' ||
        (dataBarsColoringService.type === 'Absolute' && !isDateCell)
      ) {
        const color = dataBarsColoringService.getColor(cell.value);
        if (color) {
          style.databarColor = color as string;
        }
      }
    }

    if (Object.keys(style).length > 0) {
      cell.style = cell.style || {};
      Object.assign(cell.style, style);
    }
  };
}
