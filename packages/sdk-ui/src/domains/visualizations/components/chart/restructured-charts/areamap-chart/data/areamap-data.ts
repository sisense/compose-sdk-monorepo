import { type AreamapChartDataOptionsInternal } from '@/domains/visualizations/core/chart-data-options/types.js';
import type { DataTable } from '@/domains/visualizations/core/chart-data-processor/table-processor.js';
import {
  getColumnByName,
  getValue,
} from '@/domains/visualizations/core/chart-data-processor/table-processor.js';
import {
  applyFormatPlainText,
  formatNumberWithFallback,
} from '@/domains/visualizations/core/chart-options-processor/translations/number-format-config.js';
import { createValueColorOptions } from '@/domains/widgets/components/widget-by-id/translate-panel-color-format.js';
import { TranslatableError } from '@/infra/translation/translatable-error.js';

import type { AreamapData, RawGeoDataElement } from '../types.js';
import { geoDataColoringFunction } from './geo-data-coloring-function.js';

const defaultAreamapColorOptions = createValueColorOptions({
  type: 'range',
  steps: 5,
  rangeMode: 'auto',
});

/** Options of {@link getAreamapData}. */
type GetAreamapDataOptions = {
  /** Whether numbers without their own format get the default number format; defaults to `true`. */
  defaultNumberFormattingEnabled?: boolean;
};

/**
 * Builds the areamap chart data: one geo data element per row, with its formatted value and, when
 * the chart has a `color` data option, a fill color.
 *
 * Without a `color` data option the geo column also serves as the value column, and no colors are
 * set.
 *
 * @param dataOptions - The chart's internal data options.
 * @param dataTable - The loaded data.
 * @param options - Number formatting options.
 * @returns The areamap chart data.
 * @throws When the data has no geo or color column.
 */
export const getAreamapData = (
  dataOptions: AreamapChartDataOptionsInternal,
  dataTable: DataTable,
  options?: GetAreamapDataOptions,
): AreamapData => {
  const geoColumn = getColumnByName(dataTable, dataOptions.geo.column.name);
  const colorColumn = getColumnByName(
    dataTable,
    dataOptions.color?.column.name ?? dataOptions.geo.column.name,
  );
  if (!geoColumn || !colorColumn) {
    throw new TranslatableError('errors.requiredColumnMissing', {
      hint: 'geo or color column is missing for Areamap',
    });
  }

  const defaultNumberFormattingEnabled = options?.defaultNumberFormattingEnabled ?? true;

  const rawGeoData: RawGeoDataElement[] = dataTable.rows.map((row) => {
    const originalValue = getValue(row, colorColumn) as number;
    const formattedOriginalValue = formatNumberWithFallback(
      originalValue,
      dataOptions.color?.numberFormatConfig,
      defaultNumberFormattingEnabled,
      applyFormatPlainText,
    );
    return {
      geoName: getValue(row, geoColumn) as string,
      originalValue,
      formattedOriginalValue,
    };
  });

  let coloredGeoData;
  // the default options are always defined: createValueColorOptions returns undefined only for
  // an undefined format
  const colorOptions = dataOptions.color && (dataOptions.color.color || defaultAreamapColorOptions);
  if (colorOptions) {
    coloredGeoData = geoDataColoringFunction(rawGeoData, colorOptions);
  }

  return {
    type: 'areamap',
    geoData: coloredGeoData || rawGeoData,
  };
};
