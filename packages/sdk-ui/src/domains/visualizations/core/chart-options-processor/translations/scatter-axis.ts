import { isNumber } from '@sisense/sdk-data';

import { isMeasureColumn } from '@/domains/visualizations/core/chart-data-options/utils';

import type { ScatterCategories } from '../../chart-data/types';
import { fontStyleDefault } from '../defaults/cartesian.js';
import type {
  ScatterChartDataOptionsInternal,
  StyledColumn,
  StyledMeasureColumn,
} from './../../chart-data-options/types';
import type { Axis, AxisSettings } from './axis-section.js';
import { applyFormatPlainText, getCompleteNumberFormatConfig } from './number-format-config.js';

export const commonColor = '#d1d1d7';

/**
 * Formats one scatter chart axis label. A numeric value of a measure or numeric dimension gets
 * the number format of that axis; any other value is shown as is.
 *
 * @param axisAttribute - The data option shown on the axis, or `undefined` when none is set.
 * @param value - The tick value.
 * @param categories - The categories of the axis when it shows a non-numeric dimension.
 * @returns The label text; an empty string for a tick that is not one of the categories (an
 *   extra tick added so bubbles at the edge are not clipped).
 */
export function scatterFormatter(
  axisAttribute: StyledColumn | StyledMeasureColumn | undefined,
  value: string | number,
  categories: (string | number)[] | undefined,
): string {
  if (categories && categories.length && !categories.includes(value)) {
    // don't show labels for extra ticks added to keep bubbles unclipped
    // those labels will be just index of the tick
    return '';
  }

  const numberValue = typeof value === 'number' ? value : parseFloat(value);

  if (isNaN(numberValue)) {
    return `${value}`;
  }

  if (axisAttribute && !isMeasureColumn(axisAttribute) && !isNumber(axisAttribute.column.type)) {
    return `${value}`;
  }

  return applyFormatPlainText(
    getCompleteNumberFormatConfig(axisAttribute?.numberFormatConfig),
    numberValue,
  );
}

/**
 * Builds the Highcharts `xAxis` section of a scatter chart from the X-axis style: labels, title,
 * grid lines, tick interval and bounds (the last three only when the axis is enabled).
 *
 * @param xAxis - The X-axis style.
 * @param categories - The categories of a non-numeric X dimension, or `undefined` for a numeric
 *   axis.
 * @param scatterDataOptions - The scatter data options; the `x` option formats the labels.
 * @returns A one-entry array with the X-axis settings.
 */
export const getScatterXAxisSettings = (
  xAxis: Axis,
  categories: ScatterCategories,
  scatterDataOptions: ScatterChartDataOptionsInternal,
): AxisSettings[] => {
  const options: AxisSettings = {
    type: xAxis.type,
    startOnTick: false,
    endOnTick: !(xAxis.max || categories),
    labels: {
      overflow: 'justify',
      enabled: xAxis.enabled && xAxis.labels,
      autoRotation: [-10, -20, -30, -40, -50, -60, -70, -80, -90],
      style: fontStyleDefault,
      formatter: function () {
        return scatterFormatter(scatterDataOptions?.x, this.value, this.axis.categories);
      },
    },
    categories: categories || undefined,
    gridLineWidth: xAxis.enabled && xAxis.gridLine ? 1 : 0,
    gridLineColor: commonColor,
    gridLineDashStyle: 'Dot',
    title: {
      enabled: xAxis.enabled && xAxis.titleEnabled,
      margin: 25,
      text: xAxis.title || null,
    },
    lineColor: commonColor,
    lineWidth: 1,
    minorTickColor: commonColor,
    minorGridLineColor: commonColor,
    minorGridLineDashStyle: 'Dot',
    minorTickLength: 0,
    tickLength: 0,
    tickColor: commonColor,
    tickmarkPlacement: 'on',
    tickInterval: xAxis.enabled ? xAxis.tickInterval : null,
    min: xAxis.enabled ? xAxis.min : null,
    max: xAxis.enabled ? xAxis.max : null,
  };

  return [options];
};

/**
 * Builds the Highcharts `yAxis` section of a scatter chart from the Y-axis style: labels, title,
 * tick interval and bounds (the last two only when the axis is enabled). Unlike the X-axis, the
 * grid lines are always drawn and the labels follow `yAxis.labels` alone.
 *
 * @param yAxis - The Y-axis style.
 * @param categories - The categories of a non-numeric Y dimension, or `undefined` for a numeric
 *   axis.
 * @param scatterDataOptions - The scatter data options; the `y` option formats the labels.
 * @returns A one-entry array with the Y-axis settings.
 */
export const getScatterYAxisSettings = (
  yAxis: Axis,
  categories: ScatterCategories,
  scatterDataOptions: ScatterChartDataOptionsInternal,
): AxisSettings[] => {
  const options: AxisSettings = {
    type: yAxis.type,
    startOnTick: false,
    endOnTick: !(yAxis.max || categories),
    title: {
      enabled: yAxis.enabled && yAxis.titleEnabled,
      text: yAxis.title || null,
    },
    labels: {
      enabled: yAxis.labels,
      autoRotation: [-10, -20, -30, -40, -50, -60, -70, -80, -90],
      style: fontStyleDefault,
      formatter: function () {
        return scatterFormatter(scatterDataOptions?.y, this.value, this.axis.categories);
      },
    },
    categories: categories || undefined,
    gridLineColor: commonColor,
    gridLineDashStyle: 'Dot',
    gridLineWidth: 1,
    lineColor: commonColor,
    lineWidth: 1,
    maxPadding: 0.025,
    minPadding: 0.025,
    minorGridLineColor: commonColor,
    minorGridLineDashStyle: 'Dot',
    minorGridLineWidth: 0,
    minorTickColor: commonColor,
    minorTickWidth: 0,
    opposite: false,
    tickColor: commonColor,
    tickWidth: 0,
    tickmarkPlacement: 'on',
    tickInterval: yAxis.enabled ? yAxis.tickInterval : null,
    min: yAxis.enabled ? yAxis.min : null,
    max: yAxis.enabled ? yAxis.max : null,
  };

  return [options];
};
