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
