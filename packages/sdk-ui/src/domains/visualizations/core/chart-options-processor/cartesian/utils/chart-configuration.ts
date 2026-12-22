import type { ChartDesignOptions } from '@/domains/visualizations/core/chart-options-processor/translations/types';

import type { AxisSettings } from '../../translations/axis-section';
import type { PolarType } from '../../translations/design-options';

/**
 * Configuration for Y-axis label positioning adjustments.
 */
type YAxisLabelPositioningConfig = {
  readonly rightShift: number;
  readonly topShift: number;
};

/**
 * Configuration for X-axis label positioning adjustments.
 */
type XAxisLabelPositioningConfig = {
  readonly totalLabelRightSpacing: number;
  readonly totalLabelTopSpacing: number;
};

/**
 * Higher-order function to apply stack label positioning to a Y-axis settings object.
 *
 * @param rightShift - Pixels added to the stack labels' `x` offset.
 * @param topShift - Pixels added to the stack labels' `y` offset.
 * @returns A transformer that shifts `stackLabels` of one Y-axis, or returns the axis unchanged
 *   when it has no stack labels.
 */
const withStackLabelPositioning =
  (rightShift: number, topShift: number) =>
  (axis: AxisSettings): AxisSettings => {
    if (!axis.stackLabels) {
      return axis;
    }

    return {
      ...axis,
      stackLabels: {
        ...axis.stackLabels,
        x: (axis.stackLabels.x ?? 0) + rightShift,
        y: (axis.stackLabels.y ?? 0) + topShift,
      },
    };
  };

/**
 * Higher-order function to apply plot band label positioning to an X-axis settings object.
 *
 * @param totalLabelRightSpacing - Right spacing reserved for total labels, in pixels. When
 *   non-zero, plot band labels move right by it plus 15 pixels.
 * @param totalLabelTopSpacing - Top spacing reserved for total labels, in pixels. When non-zero,
 *   plot band labels move up by it plus 15 pixels.
 * @returns A transformer that shifts the plot band labels of one X-axis, or returns the axis
 *   unchanged when it has no plot bands.
 */
const withPlotBandLabelPositioning =
  (totalLabelRightSpacing: number, totalLabelTopSpacing: number) =>
  (axis: AxisSettings): AxisSettings => {
    if (!axis.plotBands?.length) {
      return axis;
    }

    const ADDITIONAL_SPACING = 15;

    const updatedPlotBands = axis.plotBands.map((plotBand) => {
      if (!plotBand.label) {
        return plotBand;
      }

      const currentX = plotBand.label.x ?? 0;
      const currentY = plotBand.label.y ?? 0;

      const xAdjustment = totalLabelRightSpacing ? totalLabelRightSpacing + ADDITIONAL_SPACING : 0;

      const yAdjustment = totalLabelTopSpacing ? totalLabelTopSpacing + ADDITIONAL_SPACING : 0;

      return {
        ...plotBand,
        label: {
          ...plotBand.label,
          x: currentX + xAdjustment,
          y: currentY - yAdjustment,
        },
      };
    });

    return {
      ...axis,
      plotBands: updatedPlotBands,
    };
  };

/**
 * Higher-order function for Y-axis label positioning adjustments.
 * Returns a function that transforms Y-axis settings without mutating the input parameters.
 *
 * @param config - The `rightShift` and `topShift` pixel offsets added to every Y-axis'
 *   stack labels.
 * @returns A transformer that applies the offsets to each Y-axis that has stack labels.
 * @example
 * ```ts
 * const positionYAxisLabels = withYAxisLabelPositioning({ rightShift: 10, topShift: 20 });
 * const updatedSettings = positionYAxisLabels(yAxisSettings);
 * ```
 */
export function withYAxisLabelPositioning(
  config: YAxisLabelPositioningConfig,
): (yAxisSettings: AxisSettings[]) => AxisSettings[] {
  return (yAxisSettings: AxisSettings[]) =>
    yAxisSettings.map(withStackLabelPositioning(config.rightShift, config.topShift));
}

/**
 * Higher-order function for X-axis label positioning adjustments.
 * Returns a function that transforms X-axis settings without mutating the input parameters.
 *
 * @param config - The right and top spacing reserved for total labels, in pixels, which push the
 *   X-axis plot band labels right and up.
 * @returns A transformer that applies the offsets to each X-axis that has plot bands.
 * @example
 * ```ts
 * const positionXAxisLabels = withXAxisLabelPositioning({
 *   totalLabelRightSpacing: 15,
 *   totalLabelTopSpacing: 25,
 * });
 * const updatedSettings = positionXAxisLabels(xAxisSettings);
 * ```
 */
export function withXAxisLabelPositioning(
  config: XAxisLabelPositioningConfig,
): (xAxisSettings: AxisSettings[]) => AxisSettings[] {
  return (xAxisSettings: AxisSettings[]) =>
    xAxisSettings.map(
      withPlotBandLabelPositioning(config.totalLabelRightSpacing, config.totalLabelTopSpacing),
    );
}

/**
 * What {@link determineChartState} reports: `polarType` is set exactly when `isPolarChart` is `true`.
 */
type ChartState = { treatNullDataAsZeros: boolean } & (
  | { isPolarChart: true; polarType: PolarType }
  | { isPolarChart: false; polarType: undefined }
);

/**
 * Determine chart state information.
 *
 * @param chartType - The Compose SDK chart type.
 * @param chartDesignOptions - The chart design options; a `polarType` in them marks a polar chart.
 * @param stacking - The stacking mode, or `undefined` when the series are not stacked.
 * @returns Whether null values become zeros (stacked area charts only), whether the chart is
 *   polar, and the polar type, which is `undefined` for non-polar charts.
 */
export function determineChartState(
  chartType: string,
  chartDesignOptions: ChartDesignOptions,
  stacking?: string,
): ChartState {
  // Change null data to 0 for area stacked charts
  const treatNullDataAsZeros = chartType === 'area' && stacking !== undefined;

  // Determine if it's a polar chart
  const polarType = 'polarType' in chartDesignOptions ? chartDesignOptions.polarType : undefined;

  return polarType
    ? { treatNullDataAsZeros, isPolarChart: true, polarType }
    : { treatNullDataAsZeros, isPolarChart: false, polarType: undefined };
}
