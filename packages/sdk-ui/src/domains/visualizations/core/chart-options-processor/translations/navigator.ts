import { colorChineseSilver, colorWhite } from '../../chart-data-options/coloring/consts';
import type { AxisSettings } from './axis-section.js';
import type { HighchartsType } from './translations-to-highcharts.js';

type Navigator = {
  series: { type: HighchartsType; dataGrouping: { enabled: boolean } };
  enabled: boolean;
  margin: number;
  height: number;
  xAxis: AxisSettings;
  handles: {
    symbols: string[];
    backgroundColor: string;
    borderColor: string;
  };
  maskInside: boolean;
  maskFill: string;
  outlineColor: string;
  outlineWidth: number;
  threshold?: number;
  tooltipFormatter?: (min: number, max: number) => { left: string; right: string };
};

// temp until we formally implement colors
/**
 * Builds the Highcharts `navigator` section: the range selector shown under (or beside) the
 * chart when its categories do not fit. Each X-axis category needs 20 px, so the navigator is
 * shown only when the categories need at least as much room as the chart has.
 *
 * @param type - The Highcharts series type drawn in the navigator preview.
 * @param enabled - Whether the navigator is enabled in the chart options.
 * @param xAxisCount - The number of X-axis categories.
 * @param dimension - The chart size along the X-axis in px: its width, or its height when the
 *   chart is vertical.
 * @param isVertical - Whether the X-axis is vertical, as in a bar chart.
 * @returns The navigator settings, or `{ enabled: false }` when the navigator is disabled, the
 *   chart is smaller than 200 px (vertical) or 400 px (horizontal), or the categories need
 *   strictly less room than the chart has.
 */
export const getNavigator = (
  type: HighchartsType,
  enabled: boolean,
  xAxisCount: number,
  dimension: number, //chart width or height depending on isVertical
  isVertical = false,
): Navigator | { enabled: boolean } => {
  const verticalMinDimensionToDisplayNavigator = 200;
  const horizontalMinDimensionToDisplayNavigator = 400;
  const minDimensionToDisplayNavigator = isVertical
    ? verticalMinDimensionToDisplayNavigator
    : horizontalMinDimensionToDisplayNavigator;
  const isBelowThreshold = dimension < minDimensionToDisplayNavigator;
  const pxPerXAxis = 20;
  const threshold = xAxisCount * pxPerXAxis;
  const isAboveThreshold = dimension > threshold;
  if (!enabled || isBelowThreshold || isAboveThreshold) {
    return { enabled: false };
  }

  // this is a placeholder until we implement xAxis dates
  // and upgrade to sisense-charts version 2.1.3
  const tooltipFormatter = () => ({
    left: '',
    right: '',
  });
  return {
    series: {
      type: type,
      dataGrouping: {
        enabled: false,
      },
    },
    tooltipFormatter,
    enabled: true,
    margin: 30,
    height: 40,
    xAxis: {
      labels: {
        enabled: false,
      },
    },
    handles: {
      symbols: ['navigator-handle', 'navigator-handle'],
      backgroundColor: colorChineseSilver,
      borderColor: colorWhite,
    },
    maskInside: true,
    maskFill: 'rgba(91,99,114, 0.15)',
    outlineColor: colorChineseSilver,
    outlineWidth: 1,
  };
};

/**
 * Moves the navigator scroller of a rendered chart to the given range by setting the extremes of
 * its first X-axis, without redrawing the chart.
 *
 * @param chart - The rendered Highcharts chart; it is changed in place.
 * @param scrollerStart - The start of the range, as an X-axis value.
 * @param scrollerEnd - The end of the range, as an X-axis value.
 */
export function setInitialScrollerPosition(
  chart: Highcharts.Chart,
  scrollerStart: number,
  scrollerEnd: number,
) {
  const xAxis = chart.xAxis[0];
  // Directly set the extremes using the provided absolute values
  xAxis.setExtremes(scrollerStart, scrollerEnd, false);
}
