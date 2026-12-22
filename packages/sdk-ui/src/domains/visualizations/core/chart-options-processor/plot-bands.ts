/* eslint-disable sonarjs/no-ignored-return */
import { isDatetime, isNumber } from '@sisense/sdk-data';

import { parseISOWithTimezoneCheck } from '@/shared/utils/parseISOWithTimezoneCheck';

import type {
  CartesianChartDataOptionsInternal,
  ChartDataOptionsInternal,
  StyledColumn,
} from '../chart-data-options/types';
import { getDataOptionGranularity, getDataOptionTitle } from '../chart-data-options/utils';
import type { CartesianChartData, CategoricalXValues, ChartData } from '../chart-data/types';
import { onlyY, onlyYAndSeries } from '../chart-data/utils';
import type { PlotBand } from './translations/axis-section.js';
import { getCategoricalCompareValue, getDefaultDateFormat } from './translations/axis-section.js';
import type { StackableChartDesignOptions } from './translations/design-options.js';
import {
  applyFormatPlainText,
  getCompleteNumberFormatConfig,
} from './translations/number-format-config.js';
import type { DesignOptions } from './translations/types.js';

type CategoryIndexMapPlotBands = {
  categories: string[];
  indexMap: number[];
  plotBands: PlotBand[];
};

function parseRawToDate(raw: string | number | undefined): Date | undefined {
  if (raw == null) return undefined;
  if (typeof raw === 'number') {
    const d = new Date(raw);
    return Number.isNaN(d.getTime()) ? undefined : d;
  }
  const s = String(raw);
  if (/^\d+$/.test(s)) {
    const d = new Date(Number(s));
    return Number.isNaN(d.getTime()) ? undefined : d;
  }
  if (/^\d{4}-\d{2}-\d{2}/.test(s) || s.includes('T')) {
    const d = parseISOWithTimezoneCheck(s);
    return Number.isNaN(d.getTime()) ? undefined : d;
  }
  return undefined;
}

function formatCategoricalDatetimeLabel(
  column: StyledColumn | undefined,
  displayFallback: string,
  raw: string | number | undefined,
  dateFormatter?: (date: Date, format: string, timeZone?: string) => string,
): string {
  if (!dateFormatter || !column || !isDatetime(column.column.type)) {
    return displayFallback;
  }
  const format = column.dateFormat || getDefaultDateFormat(getDataOptionGranularity(column));
  if (!format) return displayFallback;

  const date = parseRawToDate(raw);
  if (!date) return displayFallback;
  return dateFormatter(date, format);
}

/**
 * Applies the number formats of a two-category cartesian chart to its axis labels: the inner
 * category (`x[1]`) formats the x-axis categories and the outer one (`x[0]`) formats the plot band
 * labels. Only numeric categories are formatted. Other charts are returned as they are.
 *
 * @param dataOptions - The chart's internal data options.
 * @param categoryIndexMapPlotBands - The categories, index map and plot bands to format.
 * @returns The same structure with formatted category and plot band labels.
 */
export const applyNumberFormatToPlotBands = (
  dataOptions: ChartDataOptionsInternal,
  categoryIndexMapPlotBands: CategoryIndexMapPlotBands,
): CategoryIndexMapPlotBands => {
  const cartesianChartDataOptions = dataOptions as CartesianChartDataOptionsInternal;
  if (cartesianChartDataOptions.x.length !== 2) {
    return categoryIndexMapPlotBands;
  }
  const { categories, indexMap, plotBands } = categoryIndexMapPlotBands;
  const x1 = cartesianChartDataOptions.x[1];
  const x2 = cartesianChartDataOptions.x[0];

  const x1NumberFormatConfig = getCompleteNumberFormatConfig(x1?.numberFormatConfig);
  const x2NumberFormatConfig = getCompleteNumberFormatConfig(x2?.numberFormatConfig);

  // Category is x1
  let newCategories: string[] = categories;
  if (x1 && isNumber(x1.column.type)) {
    newCategories = categories.map((category: string) => {
      return applyFormatPlainText(x1NumberFormatConfig, parseFloat(category));
    });
  }

  // PlotBand is x2
  let newPlotBands: PlotBand[] = plotBands;
  if (x2 && isNumber(x2.column.type)) {
    newPlotBands = plotBands.map((plotBand: PlotBand) => {
      const text = applyFormatPlainText(x2NumberFormatConfig, parseFloat(plotBand.text));
      return { ...plotBand, text };
    });
  }

  return { categories: newCategories, indexMap, plotBands: newPlotBands };
};

/**
 * When no X columns on a chart and it's not stacked the x-axis categories are taken from
 * Y column titles.
 *
 * @param dataOptions - The chart's internal data options.
 * @param designOptions - The chart's design options, for the stack type.
 * @returns `true` when the chart has only value columns (and maybe a break by) and is not
 *   stacked.
 */
const takeCategoriesFromYColumns = (
  dataOptions: CartesianChartDataOptionsInternal,
  designOptions: DesignOptions,
): boolean => {
  const { stackType } = designOptions as StackableChartDesignOptions;

  return stackType === 'classic' && (onlyY(dataOptions) || onlyYAndSeries(dataOptions));
};

/**
 * With one axis there is an xValue per tic and no plot bands
 * The tic index equals xValue index
 * For more than two xAxisCount is not allowed by UI
 * however code below treats this as single XAxis.
 *
 * @param data - The chart data.
 * @returns `true` unless the chart has two x-axes and at least one x value.
 */
const takeCategoriesFromXValues = (data: ChartData): boolean => {
  const { xValues, xAxisCount } = data as CartesianChartData;

  return xAxisCount !== 2 || xValues.length === 0;
};

const noPlotBandsSection = (
  xValues: CategoricalXValues[],
  categories: string[],
): CategoryIndexMapPlotBands => {
  return {
    plotBands: [],
    indexMap: xValues.map((s, i) => i),
    categories,
  };
};

/**
 * This method returns three arrays to create chart options
 * categories - values to display on the bottom X1 axis
 * indexMap - tic index to xValue index
 * plotBands - information to create plot bands for X2 axis.
 *
 * @param data - The chart data.
 * @param dataOptions - The chart's internal data options.
 * @param designOptions - The chart's design options.
 * @param continuousDatetimeXAxis - Whether the x-axis is a continuous datetime axis.
 * @param dateFormatter - When set, formats datetime x1/x2 labels from raw values (dual
 *   categorical axes).
 * @returns The x-axis categories, the tick-to-x-value index map and the x2 plot bands.
 */
export const getCategoriesIndexMapAndPlotBands = (
  data: ChartData,
  dataOptions: CartesianChartDataOptionsInternal,
  designOptions: DesignOptions,
  continuousDatetimeXAxis: boolean,
  dateFormatter?: (date: Date, format: string, timeZone?: string) => string,
): CategoryIndexMapPlotBands => {
  const x2PanelIndex = 0;
  const xAxisIndex = 1;
  const { xValues } = data as CartesianChartData;
  const { y } = dataOptions;

  // chart only contains values and no categories
  if (takeCategoriesFromYColumns(dataOptions, designOptions)) {
    return noPlotBandsSection(
      xValues,
      y.map((yValue) => getDataOptionTitle(yValue)),
    );
  }

  // chart has one continuous datetime axis
  if (continuousDatetimeXAxis) {
    return noPlotBandsSection(
      xValues,
      xValues.map(getCategoricalCompareValue).map((v) => `${v}`),
    );
  }

  // chart is not a two category axes chart
  if (takeCategoriesFromXValues(data)) {
    return noPlotBandsSection(
      xValues,
      xValues.map((xAxisValue) => xAxisValue.xValues[0]),
    );
  }

  // when there are two xAxes, null categories (tics) are
  // added to create plot bands, one plot band per X2 xValue.
  // The adding of null categories (tics) requires an indexMap
  // to map a xValue index to a tic index.
  const indexMap: number[] = [];
  const plotBands: PlotBand[] = [];
  const categories: string[] = [];
  let prevX2Value = xValues[0].xValues[x2PanelIndex];
  let from = -0.5;
  xValues.map((xAxisValue, index) => {
    const x1Value = formatCategoricalDatetimeLabel(
      dataOptions.x[1],
      xAxisValue.xValues[xAxisIndex],
      xAxisValue.rawValues?.[xAxisIndex],
      dateFormatter,
    );
    const x2Value = xAxisValue.xValues[x2PanelIndex];
    if (x2Value !== prevX2Value) {
      indexMap.push(-1);
      const to = indexMap.length - 1;
      categories.push(' ');
      plotBands.push({
        text: formatCategoricalDatetimeLabel(
          dataOptions.x[0],
          prevX2Value,
          xValues[index - 1]?.rawValues?.[x2PanelIndex],
          dateFormatter,
        ),
        from: from,
        to: to,
      });
      from = to;
      prevX2Value = x2Value;
    }
    indexMap.push(index);
    categories.push(x1Value);
    return xAxisValue.xValues[xAxisIndex];
  });
  const lastXIndex = xValues.length - 1;
  const lastX2 = xValues[lastXIndex].xValues[x2PanelIndex];
  plotBands.push({
    text: formatCategoricalDatetimeLabel(
      dataOptions.x[0],
      lastX2,
      xValues[lastXIndex].rawValues?.[x2PanelIndex],
      dateFormatter,
    ),
    from: from,
    to: indexMap.length - 0.5,
  });
  return { categories, indexMap, plotBands };
};
