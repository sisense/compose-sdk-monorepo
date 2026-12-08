import { type Column } from '@sisense/sdk-data';
import { type JaqlPanel, UserType } from '@sisense/sdk-pivot-query-client';
import { type PivotTreeNode } from '@sisense/sdk-pivot-ui';

import type {
  PivotTableDataOptions,
  StyledColumn,
} from '@/domains/visualizations/core/chart-data-options/types.js';
import {
  applyFormatPlainText,
  formatNumberWithFallback,
} from '@/domains/visualizations/core/chart-options-processor/translations/number-format-config.js';
import { NOT_AVAILABLE_DATA_VALUE } from '@/shared/const.js';
import type { DateFormatter } from '@/shared/formatters/create-date-formatter.js';
import { formatDatetimeString } from '@/shared/formatters/format-datetime-string';
import { parseCalculatedDimensionDateText } from '@/shared/formatters/parse-calculated-dimension-date-text';

import type { HeaderCellFormatter } from '../types.js';
import {
  getDateFormatConfig,
  getPivotDataOptionByJaqlIndex,
  isLeveledCalculatedDimensionJaql,
} from '../utils.js';

/**
 * Creates the pivot header-cell formatter that writes each header's display text.
 *
 * The returned formatter mutates the cell's `content`: a numeric header is number-formatted with
 * the dimension's `numberFormatConfig`, a datetime header is masked with the dimension's date
 * format, and anything else is shown as is. Measure, corner and unmatched headers keep their raw
 * value. An empty result is replaced by the "not available" placeholder, and a dimension marked
 * `isHtml` gets `contentType = 'html'`.
 *
 * @param dataOptions - The pivot data options, used to find the dimension behind each header.
 * @param dateFormatter - Formats datetime header values.
 * @param defaultNumberFormattingEnabled - Whether a numeric header with no number format of its
 *   own still gets the default number formatting.
 * @returns A header-cell formatter, run on the data service's cell-format event.
 */
export const createHeaderCellValueFormatter = (
  dataOptions: PivotTableDataOptions,
  dateFormatter: DateFormatter,
  defaultNumberFormattingEnabled = true,
): HeaderCellFormatter => {
  return (cell: PivotTreeNode, jaqlPanelItem: JaqlPanel | undefined) => {
    const isMeasureHeader = jaqlPanelItem?.panel === 'measures';
    const isCorner = cell.userType === UserType.CORNER;
    const dataOption = getPivotDataOptionByJaqlIndex(dataOptions, jaqlPanelItem?.field?.index);

    if (isMeasureHeader || isCorner || !dataOption) {
      cell.content = cell.value;
      return;
    }

    // Only dimensions (Column/StyledColumn) can have date formatting, not measures
    const isDimension =
      'type' in dataOption || ('column' in dataOption && 'type' in dataOption.column);
    const dateFormat = isDimension
      ? getDateFormatConfig(dataOption as Column | StyledColumn)
      : undefined;

    switch (jaqlPanelItem?.jaql?.datatype) {
      case 'numeric': {
        const rawConfig =
          'numberFormatConfig' in dataOption ? dataOption.numberFormatConfig : undefined;
        const numericValue = parseFloat(`${cell.value}`);
        cell.content = Number.isNaN(numericValue)
          ? ''
          : formatNumberWithFallback(
              numericValue,
              rawConfig,
              defaultNumberFormattingEnabled,
              applyFormatPlainText,
            );
        break;
      }
      case 'datetime': {
        // A datetime calculated dimension at a date level comes back as the engine's day-first
        // text, not ISO. One with no stored level is left as it was: it has no level to format at.
        const value =
          (isLeveledCalculatedDimensionJaql(jaqlPanelItem?.jaql) &&
            parseCalculatedDimensionDateText(cell.value)) ||
          (cell.value ?? '');
        cell.content = formatDatetimeString(value, dateFormatter, dateFormat);
        break;
      }
      default:
        cell.content = cell.value;
    }

    if (dataOption && 'isHtml' in dataOption && dataOption.isHtml) {
      cell.contentType = 'html';
    }

    if (cell.content === '') {
      cell.content = NOT_AVAILABLE_DATA_VALUE;
    }
  };
};
