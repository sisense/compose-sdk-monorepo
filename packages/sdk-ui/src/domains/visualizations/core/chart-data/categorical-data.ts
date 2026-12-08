import { isNumber } from '@sisense/sdk-data';

import type {
  CartesianChartDataOptionsInternal,
  CategoricalChartDataOptionsInternal,
} from '../chart-data-options/types';
import type { DataTable } from '../chart-data-processor/table-processor';
import {
  applyFormatPlainText,
  getCompleteNumberFormatConfig,
} from '../chart-options-processor/translations/number-format-config';
import { cartesianData } from './cartesian-data.js';
import type { CategoricalChartData } from './types.js';
import { isEnabled } from './utils.js';

/**
 * Drops the disabled y data options, and the break-by options unless exactly one y column is
 * left, since a chart breaks by category only with a single value. The input is not mutated.
 *
 * @param chartDataOptions - The internal categorical chart data options.
 * @returns A copy of the options with only the columns the chart can use.
 */
export const validateCategoricalChartDataOptions = (
  chartDataOptions: CategoricalChartDataOptionsInternal,
): CategoricalChartDataOptionsInternal => {
  const y = chartDataOptions.y.filter(({ enabled }) => isEnabled(enabled));

  // break by series column only when there is one y column
  const isBreakByAllowed = y.length === 1 && chartDataOptions.breakBy.length > 0;
  const breakBy = isBreakByAllowed ? chartDataOptions.breakBy : [];

  return {
    ...chartDataOptions,
    y,
    breakBy,
  };
};

/**
 * Creates the data of a categorical chart (pie, funnel, treemap, sunburst and others) from a
 * data table. The break-by categories become the x values of a cartesian computation, and
 * numeric categories are formatted as text when number formatting applies to them.
 *
 * @param dataOptions - The internal categorical chart data options.
 * @param dataTable - The data table to read.
 * @param defaultNumberFormattingEnabled - Whether numeric categories without an explicit number
 *   format get the default one.
 * @returns The categorical chart data, with one x value per category combination.
 */
export const categoricalData = (
  dataOptions: CategoricalChartDataOptionsInternal,
  dataTable: DataTable,
  defaultNumberFormattingEnabled = true,
): CategoricalChartData => {
  const cartesianChartDataOptions = {
    ...dataOptions,
    x: dataOptions.breakBy,
    breakBy: [],
  } as CartesianChartDataOptionsInternal;
  let cartesianChartData = cartesianData(
    cartesianChartDataOptions,
    dataTable,
    defaultNumberFormattingEnabled,
  );
  // maybe format break By values
  const breakByHasNumberFormatConfig = dataOptions.breakBy.some(
    ({ column: { type }, numberFormatConfig }) =>
      isNumber(type) && (defaultNumberFormattingEnabled || numberFormatConfig),
  );
  if (breakByHasNumberFormatConfig) {
    const xValues = cartesianChartData.xValues.map((xValue) => {
      const formattedXValues: string[] = [];
      dataOptions.breakBy.forEach(({ column: { type }, numberFormatConfig }, index) => {
        const hasExplicitConfig = numberFormatConfig !== undefined;
        const value = xValue.xValues[index];
        if (isNumber(type) && (defaultNumberFormattingEnabled || hasExplicitConfig)) {
          const completeNumberFormatConfig = getCompleteNumberFormatConfig(numberFormatConfig);
          formattedXValues.push(
            applyFormatPlainText(completeNumberFormatConfig, parseFloat(value)),
          );
        } else {
          formattedXValues.push(value);
        }
      });
      return {
        ...xValue,
        xValues: formattedXValues,
      };
    });
    cartesianChartData = {
      ...cartesianChartData,
      xValues,
    };
  }

  return {
    ...cartesianChartData,
    type: 'categorical',
  };
};
