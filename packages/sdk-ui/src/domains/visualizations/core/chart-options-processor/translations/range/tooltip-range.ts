import type { TFunction } from '@sisense/sdk-common';

import { getDataOptionTitle } from '@/domains/visualizations/core/chart-data-options/utils';

import { colorChineseSilver, colorWhite } from '../../../chart-data-options/coloring/consts';
import type { RangeChartDataOptionsInternal } from '../../../chart-data-options/types';
import { spanSegment, tooltipSeparator, tooltipWrapper } from '../scatter-tooltip.js';
import type { HighchartsDataPointContext, TooltipSettings } from '../tooltip-utils.js';
import { formatTooltipValue, isTooltipPercentValueSupported } from '../tooltip-utils.js';
import { cartesianDataFormatter } from '../tooltip.js';

/**
 * Builds the Highcharts `tooltip` section of a range chart: an HTML tooltip with the series name,
 * the formatted upper and lower values with their labels, and the X-axis value. A point that
 * lacks a low or high value (including a value of `0`) gets the cartesian tooltip instead.
 *
 * @param showDecimals - Whether a percentage is shown with one decimal.
 * @param chartDataOptions - The range chart data options; they give the number formats.
 * @param translate - The translation function for the default "max" and "min" labels.
 * @returns The tooltip settings.
 */
export const getRangeTooltipSettings = (
  showDecimals: boolean | undefined,
  chartDataOptions: RangeChartDataOptionsInternal,
  translate: TFunction,
): TooltipSettings => {
  return {
    animation: false,
    crosshairs: true,
    backgroundColor: colorWhite,
    borderColor: colorChineseSilver,
    borderRadius: 10,
    borderWidth: 1,
    useHTML: true,
    formatter: function (this: HighchartsDataPointContext) {
      if (!this.point.low || !this.point.high) {
        return cartesianDataFormatter(this, chartDataOptions, translate);
      }

      // Applicable only to pie and funnel charts
      let percentage: string | undefined;
      if (this.percentage) {
        percentage = showDecimals ? this.percentage.toFixed(1) : `${Math.round(this.percentage)}`;
      }

      const rangeChartDataOptions: RangeChartDataOptionsInternal = chartDataOptions;

      const dataOptions = rangeChartDataOptions.rangeValues?.find(
        rangeChartDataOptions.breakBy.length > 0
          ? (y) => y[0].enabled
          : (y) => getDataOptionTitle(y[0]) === this.series.name,
      );

      // If dataOptions is defined, destructure it, otherwise set to a default value
      const [dataOptionY, dataOptionY2] = dataOptions ?? [undefined, undefined];

      const isPercentValueSupported = isTooltipPercentValueSupported(dataOptionY);

      const upperYValue = formatTooltipValue(dataOptionY, this.point.high, '');
      const bottomYValue = formatTooltipValue(dataOptionY2, this.point.low, '');

      const xDisplay = this.point?.custom?.xDisplayValue;
      const maskedX: string = Array.isArray(xDisplay)
        ? String(xDisplay[0] ?? this.x)
        : xDisplay ?? this.x;
      const x1Value = rangeChartDataOptions.x
        ? formatTooltipValue(rangeChartDataOptions.x[0], this.x, maskedX)
        : maskedX;

      const topValue =
        upperYValue + (isPercentValueSupported && percentage ? ` / ${percentage}%` : '');
      const bottomValue =
        bottomYValue + (isPercentValueSupported && percentage ? ` / ${percentage}%` : '');

      const color = this.point.color || this.series.color;
      const { upperPointName, lowerPointName } = this.point;
      return tooltipWrapper(`
      <div>${this.series.name}</div>
      <div class="csdk-range-tooltip-row">
        <span>${upperPointName || translate('arearange.tooltip.max')}</span>
        ${spanSegment(topValue, color)}
      </div>
      <div class="csdk-range-tooltip-row">
        <span>${lowerPointName || translate('arearange.tooltip.min')}</span>
        ${spanSegment(bottomValue, color)}
      </div>
      ${tooltipSeparator()}
      <div>${x1Value ? x1Value : ''}</div>
    `);
    },
  };
};
