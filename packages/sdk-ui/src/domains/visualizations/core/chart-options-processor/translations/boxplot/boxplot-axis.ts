import { isNumber as isNumberType } from '@sisense/sdk-data';
import isNumber from 'lodash-es/isNumber';

import { isMeasureColumn } from '@/domains/visualizations/core/chart-data-options/utils';

import type { StyledColumn, StyledMeasureColumn } from '../../../chart-data-options/types';
import type { BoxplotChartData } from '../../../chart-data/types';
import { fontStyleDefault } from '../../defaults/cartesian.js';
import type { Axis, AxisLabelsFormatterContextObject, AxisSettings } from '../axis-section.js';
import { applyFormatPlainText, getCompleteNumberFormatConfig } from '../number-format-config.js';

export const commonColor = '#d1d1d7';

/**
 * Calculates the y-axis range that fits every box and whisker of a boxplot.
 *
 * @param chartData - The boxplot chart data; only the first (box) series is read.
 * @returns The lowest whisker `low` and the highest whisker `high`. With no data points `min` is
 *   `Infinity` and `max` is `-Infinity`.
 */
export const calculateYAxisMinMax = (chartData: BoxplotChartData) => {
  return chartData.series[0].data.reduce(
    (axisMinMax, { low, high }) => {
      return {
        min: Math.min(axisMinMax.min, low),
        max: Math.max(axisMinMax.max, high),
      };
    },
    { min: Number.POSITIVE_INFINITY, max: Number.NEGATIVE_INFINITY },
  );
};

/**
 * Builds the Highcharts `xAxis` settings of a boxplot chart.
 *
 * @param axis - The x-axis design options: visibility, labels, title, grid lines and range.
 * @param categories - The category labels, one per box.
 * @param axisDataOption - The category data option. When it is a numeric column (or not set),
 *   numeric labels are formatted with its number format; other labels are shown as they are.
 * @returns A single-item array with the x-axis settings.
 */
export const getBoxplotXAxisSettings = (
  axis: Axis,
  categories: string[],
  axisDataOption?: StyledColumn,
): AxisSettings[] => {
  return [
    {
      labels: {
        overflow: 'none',
        enabled: axis.enabled && axis.labels,
        autoRotation: [-10, -20, -30, -40, -50, -60, -70, -80, -90],
        style: fontStyleDefault,
        formatter(this: AxisLabelsFormatterContextObject) {
          const { value } = this;

          if (
            axisDataOption &&
            !isMeasureColumn(axisDataOption) &&
            !isNumberType(axisDataOption.column.type)
          ) {
            return `${value}`;
          }

          const numberValue = typeof value === 'number' ? value : parseFloat(value);

          if (isNaN(numberValue)) {
            return `${value}`;
          }

          return applyFormatPlainText(
            getCompleteNumberFormatConfig(axisDataOption?.numberFormatConfig),
            numberValue,
          );
        },
      },
      categories,
      title: {
        text: (axis.enabled && axis.titleEnabled && axis.title) || null,
        margin: 25,
      },
      tickmarkPlacement: 'on',
      gridLineWidth: axis.enabled && axis.gridLine ? 1 : 0,
      minorTickLength: 0,
      tickLength: 0,
      startOnTick: true,
      endOnTick: true,
      lineColor: commonColor,
      tickColor: commonColor,
      minorTickColor: commonColor,
      gridLineColor: commonColor,
      gridLineDashStyle: 'Dot',
      minorGridLineColor: commonColor,
      minorGridLineDashStyle: 'Dot',
      min: axis.enabled ? axis.min : null,
      max: axis.enabled ? axis.max : null,
    },
  ];
};

/**
 * Builds the Highcharts `yAxis` settings of a boxplot chart.
 *
 * @param axis - The y-axis design options: visibility, labels, title, grid lines, range and tick
 *   interval.
 * @param chartData - The boxplot chart data, used for the automatic range when `axis` sets no
 *   numeric `min` / `max`.
 * @param axisDataOption - The value data option whose number format formats the labels. Optional.
 * @returns A single-item array with the y-axis settings.
 */
export const getBoxplotYAxisSettings = (
  axis: Axis,
  chartData: BoxplotChartData,
  axisDataOption?: StyledMeasureColumn,
): AxisSettings[] => {
  const axisAutoMinMax = calculateYAxisMinMax(chartData);
  return [
    {
      labels: {
        enabled: axis.enabled && axis.labels,
        autoRotation: [-10, -20, -30, -40, -50, -60, -70, -80, -90],
        style: fontStyleDefault,
        formatter(this: AxisLabelsFormatterContextObject) {
          return applyFormatPlainText(
            getCompleteNumberFormatConfig(axisDataOption?.numberFormatConfig),
            this.value as number,
          );
        },
      },
      tickmarkPlacement: 'on',
      title: {
        text: (axis.enabled && axis.titleEnabled && axis.title) || null,
        margin: 25,
        style: fontStyleDefault,
      },
      minorGridLineWidth: 0,
      lineColor: commonColor,
      lineWidth: 1,
      tickColor: commonColor,
      minorTickColor: commonColor,
      gridLineColor: commonColor,
      gridLineDashStyle: 'Dot',
      gridLineWidth: axis.enabled && axis.gridLine ? 1 : 0,
      minorGridLineColor: commonColor,
      minorGridLineDashStyle: 'Dot',
      min: axis.enabled && isNumber(axis.min) ? axis.min : axisAutoMinMax.min,
      max: axis.enabled && isNumber(axis.max) ? axis.max : axisAutoMinMax.max,
      tickInterval: axis.enabled ? axis.tickInterval : null,
    },
  ];
};
