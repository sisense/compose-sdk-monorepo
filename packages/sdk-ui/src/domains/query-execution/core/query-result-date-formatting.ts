import { getDateMeasureAttribute, isDatetime } from '@sisense/sdk-data';
import type { Cell, Column, Data, QueryResultData } from '@sisense/sdk-data';

import { isMeasureColumn } from '@/domains/visualizations/core/chart-data-options/utils';
import { NOT_AVAILABLE_DATA_VALUE } from '@/shared/const';

import type { StyledColumn } from '../../visualizations/core/chart-data-options/types.js';
import { getBaseDateFnsLocale } from '../../visualizations/core/chart-data-processor/data-table-date-period.js';
import { createCompareValue } from '../../visualizations/core/chart-data-processor/row-comparator.js';
import { isCell } from '../../visualizations/core/chart-data-processor/table-creators.js';
import { formatDateValue } from './date-formats/apply-date-format.js';
import { defaultDateConfig } from './date-formats/index.js';
import type { DateConfig, DateFormat } from './date-formats/index.js';

/**
 * The data options whose columns can carry a date format. Each holds one column or an array of
 * columns, depending on the chart.
 */
type DateFormattableDataOptions = {
  readonly breakBy?: unknown;
  readonly x?: unknown;
  readonly columns?: unknown;
  readonly value?: unknown;
  readonly secondary?: unknown;
  readonly min?: unknown;
  readonly max?: unknown;
};

//TODO: refactor this function
/**
 * Formats the date cells of the query result with the date formats of the matching data options
 * (`breakBy`, `x`, `columns`, `value`, `secondary`, `min` and `max`).
 *
 * Replaces `data.rows` in place: each formatted cell gets the formatted date as its `text`.
 *
 * @param data - The query result data.
 * @param chartDataOptions - The chart data options that hold the date formats.
 * @param locale - Locale for formatting; defaults to the base `date-fns` locale.
 * @param dateConfig - Date configuration (fiscal year, first day of the week, date level and
 *   time zone).
 * @returns The same data object, with its date cells formatted.
 */
export function applyDateFormats(
  data: QueryResultData | Data,
  chartDataOptions: object,
  locale: Locale = getBaseDateFnsLocale(),
  dateConfig: DateConfig = defaultDateConfig,
): QueryResultData | Data {
  const dateFormattableDataOptions: DateFormattableDataOptions = chartDataOptions;
  /** Index of a column in the query result. */
  type ColumnIndex = number;
  const dateFormats = new Map<ColumnIndex, DateFormat>();
  // the indicator reads its date measures from value, secondary, min and max. Some other options
  // hold one column instead of an array, so both shapes are accepted.
  const asOptions = (option: unknown): StyledColumn[] =>
    option ? (Array.isArray(option) ? option : [option]) : [];

  [
    ...asOptions(dateFormattableDataOptions.breakBy),
    ...asOptions(dateFormattableDataOptions.x),
    ...asOptions(dateFormattableDataOptions.columns),
    ...asOptions(dateFormattableDataOptions.value),
    ...asOptions(dateFormattableDataOptions.secondary),
    ...asOptions(dateFormattableDataOptions.min),
    ...asOptions(dateFormattableDataOptions.max),
  ].forEach(function collectDateFormatsFromDataOptions(dataOption: StyledColumn): void {
    if (!dataOption.dateFormat || !data?.columns) {
      return;
    }

    // A date measure has no datetime type of its own: the attribute it aggregates carries it.
    const dateMeasureAttribute = getDateMeasureAttribute(dataOption.column);
    if (isMeasureColumn(dataOption) && !dateMeasureAttribute) {
      return;
    }
    const dataOptionType = dateMeasureAttribute?.type ?? dataOption.column.type;

    const columnIndex = data.columns.findIndex(function isDatetimeColumnWithSameNameSameType(
      column: Column,
    ): boolean {
      return (
        column.name === dataOption.column.name &&
        isDatetime(dataOptionType) &&
        isDatetime(column.type)
      );
    });

    if (columnIndex === -1) {
      return;
    }

    dateFormats.set(columnIndex, dataOption.dateFormat);
  });

  if (dateFormats.size === 0) {
    return data;
  }

  data.rows = data.rows.map(function makeNewRow(
    oldRow: (string | number | Cell)[],
  ): (string | number | Cell)[] {
    return oldRow.map(function maybeMakeNewCellWithDateFormattedText(
      oldCell: string | number | Cell,
      columnIndex: number,
    ): string | number | Cell {
      const dateFormatForThisColumn = dateFormats.get(columnIndex);
      if (!dateFormatForThisColumn || oldCell === NOT_AVAILABLE_DATA_VALUE) {
        return oldCell;
      }

      let newCell;
      let date;
      if (isCell(oldCell)) {
        if (oldCell.data === NOT_AVAILABLE_DATA_VALUE) {
          return oldCell;
        }
        newCell = { ...oldCell };
      } else {
        // oldCell is a date string, emulate how JAQL results treats dates
        const compareValue = createCompareValue(`${oldCell}`, 'datetime');
        // an unparseable value would throw on toISOString and abort the whole pass
        if (compareValue.valueIsNaN) {
          return oldCell;
        }
        date = new Date(compareValue.value);
        newCell = { data: date.toISOString(), text: `${oldCell}` };
      }
      if (!newCell.data) {
        return oldCell;
      }

      let text = newCell.text;
      try {
        text = formatDateValue(newCell.data, dateFormatForThisColumn, locale, dateConfig);
      } catch (e: unknown) {
        console.error(e);
      }
      newCell.text = text;
      return newCell;
    });
  });

  return data;
}
