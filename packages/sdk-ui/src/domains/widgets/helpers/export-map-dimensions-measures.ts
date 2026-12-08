import {
  type Attribute,
  type CalculatedMeasureColumn,
  DimensionalLevelAttribute,
  getDefaultDateMeasureFormat,
  hasDateMeasureLevel,
  isLevelAttribute,
  type Measure,
  type MeasureColumn,
} from '@sisense/sdk-data';

import type { StyledMeasureColumn } from '@/domains/visualizations/core/chart-data-options/types.js';
import {
  safeCombine,
  translateColumnToMeasure,
} from '@/domains/visualizations/core/chart-data-options/utils.js';
import type { NumberFormatConfig } from '@/types';

const DEFAULT_MEASURE_NUMBER_FORMAT = '0,0';

/**
 * A measure for Excel export, carrying the column's number format so the export can write it as
 * the cell format.
 */
export type MeasureWithExcelExportFormat = Measure & {
  readonly excelNumberFormatConfig?: NumberFormatConfig;
};

type MeasureColumnInput = MeasureColumn | CalculatedMeasureColumn | StyledMeasureColumn;

/**
 * Returns attributes prepared for Excel JAQL export: level attributes (a date column or a datetime
 * calculated dimension at a date level) without an
 * explicit display format receive a level-appropriate default so the backend renders human-readable
 * date strings (e.g. "2009" for Years) instead of raw datetime values.
 * Attributes that already carry a display format are returned unchanged.
 *
 * @param attributes - Raw attributes from chart or pivot translation.
 * @returns New array of attributes safe to pass as export dimensions.
 */
export function mapAttributesForExcelExport(attributes: readonly Attribute[]): Attribute[] {
  return attributes.map((attribute) => {
    if (!isLevelAttribute(attribute) || typeof attribute.format !== 'function') {
      return attribute;
    }
    if (attribute.getFormat()) {
      return attribute;
    }
    const fallbackFormat = DimensionalLevelAttribute.getDefaultFormatForGranularity(
      attribute.granularity,
    );
    return fallbackFormat ? attribute.format(fallbackFormat) : attribute;
  });
}

/**
 * Returns measures prepared for Excel JAQL export: applies a default number format when none is set.
 *
 * @param measures - Raw measures from chart or pivot translation.
 * @returns New array of measures safe to pass as export measures.
 */
export function mapMeasuresForExcelExport(
  measures: readonly Measure[],
): MeasureWithExcelExportFormat[] {
  return measures.map((measure) => {
    if (typeof measure.format !== 'function') {
      return measure;
    }
    // a number format would overwrite the mask a date measure carries from `Measure.jaql()`
    if (hasDateMeasureLevel(measure)) {
      return measure;
    }
    const existingFormat =
      typeof measure.getFormat === 'function' ? measure.getFormat() : undefined;
    if (existingFormat) {
      return measure;
    }
    return measure.format(DEFAULT_MEASURE_NUMBER_FORMAT);
  });
}

/**
 * Returns measures prepared for CSV download: gives a date measure its display format so the
 * server writes a readable date instead of raw datetime values.
 *
 * Every other measure is returned unchanged, so a CSV with no date measure is unaffected.
 *
 * @param measures - Raw measures from chart, pivot or custom widget translation.
 * @returns New array, with only the date measures replaced.
 */
export function mapMeasuresForCsvExport(measures: readonly Measure[]): Measure[] {
  return measures.map((measure) => {
    if (typeof measure.format !== 'function' || !hasDateMeasureLevel(measure)) {
      return measure;
    }
    const existingFormat =
      typeof measure.getFormat === 'function' ? measure.getFormat() : undefined;

    return existingFormat ? measure : measure.format(getDefaultDateMeasureFormat(measure));
  });
}

/**
 * Maps a styled measure column to a measure for Excel export, preserving `numberFormatConfig`.
 *
 * @param column - A measure column, possibly styled with a `numberFormatConfig`.
 * @returns The measure, with a default date format when it is a date-level measure without one,
 *   and `excelNumberFormatConfig` set when the column has a number format.
 */
export function mapMeasureColumnForExcelExport(
  column: MeasureColumnInput,
): MeasureWithExcelExportFormat {
  const [measure] = mapMeasuresForExcelExport([translateColumnToMeasure(column)]);
  const excelNumberFormatConfig =
    'numberFormatConfig' in column ? column.numberFormatConfig : undefined;

  if (!excelNumberFormatConfig) {
    return measure;
  }

  return safeCombine(measure, { excelNumberFormatConfig });
}

/**
 * Maps measure columns to measures for Excel export, preserving per-column `numberFormatConfig`.
 *
 * @param columns - The measure columns, in export order.
 * @returns The export measures, in the same order.
 */
export function mapMeasureColumnsForExcelExport(
  columns: readonly MeasureColumnInput[],
): MeasureWithExcelExportFormat[] {
  return columns.map(mapMeasureColumnForExcelExport);
}
