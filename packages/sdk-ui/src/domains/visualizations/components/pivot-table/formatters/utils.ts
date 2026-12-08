import {
  CALCULATED_DIMENSION_JAQL_TYPE,
  type Column,
  type DateLevelJaql,
  DateLevels,
  DimensionalLevelAttribute,
  isDateMeasure,
} from '@sisense/sdk-data';
import { type JaqlPanel } from '@sisense/sdk-pivot-query-client';

import {
  type AnyColumn,
  type PivotTableDataOptions,
  type StyledColumn,
  type StyledMeasureColumn,
} from '@/domains/visualizations/core/chart-data-options/types';
import {
  getDataOptionGranularity,
  getDefaultDateMeasureFormat,
  normalizeColumn,
} from '@/domains/visualizations/core/chart-data-options/utils';
import { getDefaultDateFormat } from '@/domains/visualizations/core/chart-options-processor/translations/axis-section';
import { getCompleteNumberFormatConfig } from '@/domains/visualizations/core/chart-options-processor/translations/number-format-config';

/**
 * Finds the data option behind a pivot JAQL panel item. The pivot query lays out its panels as all
 * rows, then all columns, then all values, so the JAQL field index maps into that combined list.
 *
 * @param dataOptions - The pivot data options.
 * @param dataOptionIndex - The panel item's `field.index`; defaults to `-1` (no item).
 * @returns The matching data option, or `undefined` when the index is out of range.
 */
export const getPivotDataOptionByJaqlIndex = (
  dataOptions: PivotTableDataOptions,
  dataOptionIndex = -1,
): AnyColumn | undefined => {
  const alignedDataOptionsArray = [
    ...(dataOptions.rows ?? []),
    ...(dataOptions.columns ?? []),
    ...(dataOptions.values ?? []),
  ];
  return alignedDataOptionsArray[dataOptionIndex];
};

/**
 * Builds the id of the data option behind a pivot JAQL panel item, as a path into the data
 * options: `rows.<i>`, `columns.<i>` or `values.<i>`. Uses the same rows-columns-values index
 * layout as {@link getPivotDataOptionByJaqlIndex}.
 *
 * @param dataOptions - The pivot data options.
 * @param dataOptionIndex - The panel item's `field.index`; defaults to `-1` (no item).
 * @returns The data option id, or `undefined` when the index is `-1` or out of range.
 */
export const getPivotDataOptionIdByJaqlIndex = (
  dataOptions: PivotTableDataOptions,
  dataOptionIndex = -1,
): string | undefined => {
  const { rows = [], columns = [], values = [] } = dataOptions;
  const rowsLength = Number(rows.length) || 0;
  const columnsLength = Number(columns.length) || 0;
  const valuesLength = Number(values.length) || 0;

  if (dataOptionIndex === -1) {
    return undefined;
  }
  if (dataOptionIndex < rowsLength) {
    return `rows.${dataOptionIndex}`;
  }
  if (dataOptionIndex < rowsLength + columnsLength) {
    return `columns.${dataOptionIndex - rowsLength}`;
  }
  if (dataOptionIndex < rowsLength + columnsLength + valuesLength) {
    return `values.${dataOptionIndex - rowsLength - columnsLength}`;
  }
  return undefined;
};

/**
 * Resolves the full number format of a data option, filling every setting the option leaves out
 * with its default.
 *
 * @param dataOption - The data option; one without a `numberFormatConfig` gets the defaults.
 * @returns The complete number format config.
 */
export const getNumberFormatConfig = (dataOption?: AnyColumn) => {
  const numberFormatConfig =
    dataOption && 'numberFormatConfig' in dataOption ? dataOption.numberFormatConfig : undefined;

  return getCompleteNumberFormatConfig(numberFormatConfig);
};

/**
 * Resolves the date mask of a date dimension data option: its own `dateFormat`, or else the
 * default mask for its granularity.
 *
 * @param dataOption - The date column or styled date column.
 * @returns The date format mask.
 */
export const getDateFormatConfig = (dataOption: Column | StyledColumn) => {
  // Note: need to normalize column in order to get `dateFormat` with default value
  const column = normalizeColumn(dataOption);
  const granularity = getDataOptionGranularity(column);
  return column?.dateFormat || getDefaultDateFormat(granularity);
};

/**
 * Resolves the mask for a date MEASURE cell.
 *
 * Masks come from `DimensionalLevelAttribute.getDefaultFormatForGranularity`, so a date measure
 * reads like the date dimension beside it. `getDateFormatConfig` is not used: it takes a dimension
 * column and falls back to `getDefaultDateFormat` (axis-section.ts), which answers days as
 * `M/d/yy` where this path answers `yyyy-MM-dd`.
 *
 * The panel-item fallback is what a measure with no level attribute resolves through, such as a
 * formula date measure.
 *
 * @param dataOption - The values data option for this cell, or undefined when there is none.
 * @param jaqlPanelItem - The panel item, used when the option carries no format of its own.
 * @returns The mask to format the cell with.
 */
export const resolvePivotDateMeasureFormat = (
  dataOption: AnyColumn | undefined,
  jaqlPanelItem: JaqlPanel | undefined,
): string => {
  const daysFormat = DimensionalLevelAttribute.getDefaultFormatForGranularity(DateLevels.Days);
  const measureColumn = dataOption as StyledMeasureColumn | undefined;

  if (measureColumn?.dateFormat) {
    return measureColumn.dateFormat;
  }

  // the shared resolver owns every rule about a date measure's default mask, the sub-day clamp
  // included, so this asks it rather than re-deriving one of them here
  if (measureColumn?.column && isDateMeasure(measureColumn.column)) {
    return getDefaultDateMeasureFormat(measureColumn.column);
  }

  if (!jaqlPanelItem?.jaql) {
    return daysFormat;
  }
  // the level travels on the panel item, so a measure with no style still masks like its dimension
  const granularity = DimensionalLevelAttribute.translateJaqlToGranularity(jaqlPanelItem.jaql);

  return DimensionalLevelAttribute.getDefaultFormatForGranularity(granularity) || daysFormat;
};

/**
 * Whether a pivot item is a datetime calculated dimension at a date level. Its header values come
 * back as the engine's day-first text, not ISO (see `parseCalculatedDimensionDateText`). One with no
 * stored level has no level to read its values at.
 *
 * @param jaql - The JAQL of the pivot item.
 * @returns `true` for a calculated dimension with a stored date level.
 */
export const isLeveledCalculatedDimensionJaql = (
  jaql: (DateLevelJaql & { type?: string }) | undefined,
): boolean =>
  jaql?.type === CALCULATED_DIMENSION_JAQL_TYPE &&
  Boolean(jaql.level || jaql.dateTimeLevel || jaql.dateTimePart);
