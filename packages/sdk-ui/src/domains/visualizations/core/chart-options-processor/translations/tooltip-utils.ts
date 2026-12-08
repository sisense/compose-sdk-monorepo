import { isNumber } from '@sisense/sdk-data';
import type { CSSObject, TooltipFormatterContextObject } from '@sisense/sisense-charts';

import { isMeasureColumn } from '@/domains/visualizations/core/chart-data-options/utils.js';
import type { SeriesChartType } from '@/types';

import type { StyledColumn, StyledMeasureColumn } from '../../chart-data-options/types.js';
import { applyFormat, getCompleteNumberFormatConfig } from './number-format-config.js';

/**
 * Tells whether a data option holds numeric values: it is a measure, or a numeric dimension.
 *
 * @param value - The data option, or `undefined` when none is set.
 * @returns A truthy value when the data option is numeric; `false` when it is not set.
 */
export const isValueNumeric = (value: StyledMeasureColumn | StyledColumn | undefined) =>
  value ? isMeasureColumn(value) || (value.column.type && isNumber(value.column.type)) : false;

const formatNumericTooltipValue = (
  dataOption: StyledMeasureColumn | StyledColumn | undefined,
  value: number | undefined,
  displayValue: string,
) => {
  if (!dataOption || value === undefined || isNaN(value)) return displayValue;

  const numberFormatConfig = getCompleteNumberFormatConfig(dataOption.numberFormatConfig);
  return applyFormat(numberFormatConfig, value);
};

/**
 * Formats a value shown in a tooltip. A value of a numeric data option gets that option's number
 * format; any other value is shown as its display value.
 *
 * @param dataOption - The data option the value belongs to, or `undefined` when none is set.
 * @param value - The raw value.
 * @param displayValue - The text shown when the value is not numeric or cannot be parsed.
 * @returns The formatted value.
 */
export const formatTooltipValue = (
  dataOption: StyledMeasureColumn | StyledColumn | undefined,
  value: number | string | undefined,
  displayValue: string,
) => {
  const isNumeric = isValueNumeric(dataOption);

  return isNumeric
    ? formatNumericTooltipValue(dataOption, parseFloat(`${value}`), displayValue)
    : displayValue;
};

const percentSupportedSubChartTypes: SeriesChartType[] = [
  'auto',
  'column',
  'area',
  'areaspline',
  'bar',
  'scatter',
  'arearange',
];
/**
 * Tells whether the tooltip of a value may show its percentage of the total, which only some
 * series types support.
 *
 * @param options - The value data option, or `undefined` when none is set.
 * @returns `true` when the series type supports it or no series type is set on the option.
 */
export function isTooltipPercentValueSupported(options: StyledMeasureColumn | undefined) {
  if (options?.chartType) {
    return percentSupportedSubChartTypes.includes(options.chartType);
  }
  return true;
}

/** Highcharts `tooltip` options, as produced by the chart options processor. */
export type TooltipSettings = {
  enabled?: boolean;
  animation?: boolean;
  backgroundColor?: string;
  borderColor?: string;
  borderRadius?: number;
  borderWidth?: number;
  useHTML?: boolean;
  crosshairs?: boolean;
  shared?: boolean;
  formatter?: (this: HighchartsDataPointContext) => string | false;
  style?: CSSObject;
  padding?: number;
  outside?: boolean;
  position?: {
    relativeTo?: 'chart';
  };
  followPointer?: boolean;
};

/**
 * A node of a hierarchical chart (such as a treemap or sunburst) in a tooltip context: its value,
 * name, color and parent node.
 */
export type HighchartsDataPointContextNode = {
  val: number;
  name: string;
  parentNode?: HighchartsDataPointContextNode;
  color?: string;
};

/**
 * Context of a hovered data point in a Highcharts chart for the tooltip formatter function.
 */
export type HighchartsDataPointContext = {
  series: { name: string; color: string };
  x: string;
  y: number;
  point: {
    x?: number | string;
    y?: number;
    yBottom?: number;
    z?: number;
    high?: number;
    low?: number;
    q1?: number;
    q3?: number;
    index?: number;
    median?: number;
    name: string;
    color: string;
    custom?: {
      number1?: number;
      string1?: string;
      xDisplayValue?: string | string[];
      xValue?: (number | string)[];
      monthDay?: number;
      hasData?: boolean;
    };
    upperPointName?: string;
    lowerPointName?: string;
    trend?: {
      min: number;
      max: number;
      median: number;
      average: number;
    };
    options?: TooltipFormatterContextObject['point']['options'];
    node?: HighchartsDataPointContextNode;
    date?: string | number | Date;
    value?: number;
  };
  percentage?: number;
  color?: string;
};
