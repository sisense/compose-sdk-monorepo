import { CALCULATED_DIMENSION_JAQL_TYPE, type Column, type DateLevelJaql } from '@sisense/sdk-data';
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
import { getDateFormatConfig, getPivotDataOptionByJaqlIndex } from '../utils.js';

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
        const panelJaql: (DateLevelJaql & { type?: string }) | undefined = jaqlPanelItem?.jaql;
        const isLeveledCalculatedDimension =
          panelJaql?.type === CALCULATED_DIMENSION_JAQL_TYPE &&
          Boolean(panelJaql.level || panelJaql.dateTimeLevel || panelJaql.dateTimePart);
        const value =
          (isLeveledCalculatedDimension && parseCalculatedDimensionDateText(cell.value)) ||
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
