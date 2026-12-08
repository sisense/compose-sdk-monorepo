import { colorChineseSilver, colorWhite } from '../chart-data-options/coloring/consts';
import type {
  CartesianChartDataOptionsInternal,
  ChartDataOptionsInternal,
} from '../chart-data-options/types';
import { getDataOptionTitle } from '../chart-data-options/utils.js';
import { formatNumberWithFallback } from './translations/number-format-config.js';
import { spanSegment, tooltipSeparator, tooltipWrapper } from './translations/scatter-tooltip.js';
import type {
  HighchartsDataPointContext,
  HighchartsDataPointContextNode,
  TooltipSettings,
} from './translations/tooltip-utils.js';

export type { TooltipSettings, HighchartsDataPointContext, HighchartsDataPointContextNode };

const formatTooltipContent = (
  highchartsDataPoint: HighchartsDataPointContext,
  showDecimals: boolean | undefined,
  chartDataOptions: ChartDataOptionsInternal,
  defaultNumberFormattingEnabled = true,
): string => {
  // Calculate percentage for pie and funnel charts
  const formattedPercentage = highchartsDataPoint.percentage
    ? showDecimals
      ? highchartsDataPoint.percentage.toFixed(1)
      : `${Math.round(highchartsDataPoint.percentage)}`
    : undefined;

  const cartesianChartDataOptions = chartDataOptions as CartesianChartDataOptionsInternal;

  // Find number format configuration
  const getNumberFormatConfig = () => {
    // Matched by `getDataOptionTitle`, the same resolution the series name is built from, so a
    // styled column's optional `name` override (or a `title`) still resolves to its own format.
    const matchingY = cartesianChartDataOptions.y?.find(
      (y) => getDataOptionTitle(y) === highchartsDataPoint.series.name,
    );

    if (matchingY?.numberFormatConfig) {
      return matchingY.numberFormatConfig;
    }

    if (cartesianChartDataOptions.breakBy.length > 0) {
      return cartesianChartDataOptions.y?.find((y) => y.enabled)?.numberFormatConfig;
    }

    return undefined;
  };

  const rawConfig = getNumberFormatConfig();
  const xValueRaw = highchartsDataPoint.point?.custom?.xDisplayValue ?? highchartsDataPoint.x;
  const xValue = Array.isArray(xValueRaw) ? xValueRaw.join(', ') : xValueRaw;
  const rawValue = highchartsDataPoint.y;
  const formattedValue =
    (rawValue != null
      ? formatNumberWithFallback(rawValue, rawConfig, defaultNumberFormattingEnabled)
      : '') + (formattedPercentage ? ` / ${formattedPercentage}%` : '');
  const color = highchartsDataPoint.point.color || highchartsDataPoint.series.color;

  const seriesName = highchartsDataPoint.series.name || '';
  const pointName = highchartsDataPoint.point.name || '';
  const separator = seriesName && pointName ? ' - ' : '';

  return tooltipWrapper(`
      ${seriesName}
      ${separator}
      ${pointName}
      <br />
      ${spanSegment(formattedValue, color)}
      ${xValue ? tooltipSeparator() + xValue : ''}
    `);
};

/**
 * Builds the Highcharts tooltip settings of a cartesian chart: a white HTML tooltip that shows
 * the series and point names, the formatted value (with the point's percentage, when it has one)
 * and the x value.
 *
 * @param showDecimals - Whether the percentage shows one decimal. Optional; otherwise it is
 *   rounded to a whole number.
 * @param chartDataOptions - The chart's internal data options, for the number formats.
 * @param defaultNumberFormattingEnabled - Whether values without a number format get the default
 *   format. Defaults to `true`.
 * @returns The Highcharts tooltip settings.
 */
export const getCategoryTooltipSettings = (
  showDecimals: boolean | undefined,
  chartDataOptions: ChartDataOptionsInternal,
  defaultNumberFormattingEnabled = true,
): TooltipSettings => {
  return {
    animation: false,
    backgroundColor: colorWhite,
    borderColor: colorChineseSilver,
    borderRadius: 10,
    borderWidth: 1,
    useHTML: true,
    formatter: function () {
      return formatTooltipContent(
        this,
        showDecimals,
        chartDataOptions,
        defaultNumberFormattingEnabled,
      );
    },
  };
};
