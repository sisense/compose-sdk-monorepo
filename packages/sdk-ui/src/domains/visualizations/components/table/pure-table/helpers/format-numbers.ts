import { isNumber } from '@sisense/sdk-data';

import type { TableDataOptionsInternal } from '@/domains/visualizations/core/chart-data-options/types';
import { createCompareValue } from '@/domains/visualizations/core/chart-data-processor/row-comparator';
import type { DataTable } from '@/domains/visualizations/core/chart-data-processor/table-processor';
import {
  applyFormatPlainText,
  getCompleteNumberFormatConfig,
} from '@/domains/visualizations/core/chart-options-processor/translations/number-format-config';

/**
 * Formats the numeric cells of a table with their column's number format.
 *
 * Each numeric cell's display value is replaced by the formatted number, and its compare value is
 * rebuilt from the original display value so sorting stays numeric. Columns are matched to data
 * options by position. With default number formatting off, only columns that set a
 * `numberFormatConfig` are formatted.
 *
 * @param table - The table to format; it is not mutated.
 * @param chartDataOptions - The internal table data options, in the table's column order.
 * @param defaultNumberFormattingEnabled - Whether columns with no number format of their own still
 *   get the default number formatting.
 * @returns A new table with formatted numeric cells, or the same table when it has no numeric
 *   column.
 */
export const formatNumbers = (
  table: DataTable,
  chartDataOptions: TableDataOptionsInternal,
  defaultNumberFormattingEnabled = true,
): DataTable => {
  // If there are no numberFormatConfigs, there is no formatting to be done
  if (!table.columns.some((c) => isNumber(c.type))) return table;

  // This reads the number format config from chartDataOptions,
  // and apply the format to display value
  const columns = table.columns;
  const rows = table.rows;

  const newRows = rows.map((row) => {
    return row.map((r, index) => {
      const columnType = columns[index].type;

      if (isNumber(columnType)) {
        const hasExplicitConfig = chartDataOptions.columns[index].numberFormatConfig !== undefined;
        if (!defaultNumberFormattingEnabled && !hasExplicitConfig) {
          return r;
        }
        const numberFormatConfig = getCompleteNumberFormatConfig(
          chartDataOptions.columns[index].numberFormatConfig,
        );
        const compareValue = createCompareValue(r.displayValue, columnType);
        return {
          displayValue: applyFormatPlainText(numberFormatConfig, compareValue.value as number),
          compareValue: compareValue,
        };
      } else {
        return r;
      }
    });
  });

  const newTable: DataTable = { columns, rows: newRows };
  return newTable;
};
