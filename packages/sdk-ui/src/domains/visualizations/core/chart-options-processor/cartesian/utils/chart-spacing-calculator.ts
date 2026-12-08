import { isLegendOnRight } from '@/domains/visualizations/core/chart-options-processor/translations/legend-section';

import type { ChartType } from '../../../../../../types';
import type { CartesianChartDataOptionsInternal } from '../../../chart-data-options/types';
import type { CartesianChartData } from '../../../chart-data/types';
import type { StackableChartDesignOptions } from '../../translations/design-options';
import type { ChartDesignOptions } from '../../translations/types';

const DEFAULT_CHART_SPACING = 20;

// Rotation angle thresholds for total label spacing calculations
const LABEL_ROTATION_THRESHOLD = {
  HORIZONTAL: 20, // Labels are nearly horizontal
  DIAGONAL: 70, // Labels are diagonal
  VERTICAL: 110, // Labels are nearly vertical
  INVERTED_DIAGONAL: 160, // Labels are inverted diagonal
} as const;

// Axis label spacing constants
const AXIS_LABEL_SPACING = {
  X_AXIS_VERTICAL_RIGHT: 70, // Right spacing when x-axis labels are vertical
  X_AXIS_HORIZONTAL_TOP: 20, // Top spacing when x-axis labels are horizontal
} as const;

// Total label shift constants
const TOTAL_LABEL_SHIFT = {
  TOP_DIVISOR: 2, // Divisor for calculating top shift
  RIGHT_SHIFT: 0.1, // Fixed right shift value
} as const;

// Legend constants
const LEGEND_SETTINGS = {
  RIGHT_MARGIN: 80, // Right margin for legend
} as const;

// Rotation calculation constants
const ROTATION_CALCULATION = {
  FULL_ROTATION: 180, // Full rotation angle for modulo calculation
} as const;

enum TotalLabelVerticalSpacing {
  Small = 10,
  Medium = 30,
  Large = 40,
}

enum TotalLabelHorizontalSpacing {
  Small = 15,
  Medium = 25,
  Large = 40,
}

/**
 * Configuration for chart spacing calculations.
 */
interface SpacingConfig {
  chartType: ChartType;
  chartData: CartesianChartData;
  chartDesignOptions: ChartDesignOptions;
  xAxisOrientation: 'horizontal' | 'vertical';
}

/**
 * Result of spacing calculations.
 */
interface SpacingResult {
  totalTopSpacing: number;
  totalRightSpacing: number;
  rightShift: number;
  topShift: number;
}

/**
 * Get additional spacing around chart needed for the total labels based on the chart type and
 * design options.
 *
 * @param chartType - The chart type. Only `bar` gets right spacing, and only `column` and `area`
 *   get top spacing.
 * @param chartDesignOptions - The stackable design options; their total labels rotation picks
 *   the size of the spacing.
 * @returns The extra right and top spacing, in pixels. Both are 0 unless total labels are enabled
 *   on a 100% stacked (`stack100`) chart.
 */
export function getChartSpacingForTotalLabels(
  chartType: ChartType,
  chartDesignOptions: StackableChartDesignOptions,
) {
  let rightSpacing = 0;
  let topSpacing = 0;

  if (chartDesignOptions.totalLabels?.enabled && chartDesignOptions.stackType === 'stack100') {
    const rotation =
      Math.abs(chartDesignOptions.totalLabels.rotation || 0) % ROTATION_CALCULATION.FULL_ROTATION;

    if (chartType === 'bar') {
      if (rotation < LABEL_ROTATION_THRESHOLD.HORIZONTAL) {
        rightSpacing = TotalLabelHorizontalSpacing.Large;
      } else if (rotation < LABEL_ROTATION_THRESHOLD.DIAGONAL) {
        rightSpacing = TotalLabelHorizontalSpacing.Medium;
      } else if (rotation < LABEL_ROTATION_THRESHOLD.VERTICAL) {
        rightSpacing = TotalLabelHorizontalSpacing.Small;
      } else if (rotation < LABEL_ROTATION_THRESHOLD.INVERTED_DIAGONAL) {
        rightSpacing = TotalLabelHorizontalSpacing.Medium;
      } else {
        rightSpacing = TotalLabelHorizontalSpacing.Large;
      }
    }

    if (chartType === 'column' || chartType === 'area') {
      if (rotation < LABEL_ROTATION_THRESHOLD.HORIZONTAL) {
        topSpacing = TotalLabelVerticalSpacing.Small;
      } else if (rotation < LABEL_ROTATION_THRESHOLD.DIAGONAL) {
        topSpacing = TotalLabelVerticalSpacing.Medium;
      } else if (rotation < LABEL_ROTATION_THRESHOLD.VERTICAL) {
        topSpacing = TotalLabelVerticalSpacing.Large;
      } else if (rotation < LABEL_ROTATION_THRESHOLD.INVERTED_DIAGONAL) {
        topSpacing = TotalLabelVerticalSpacing.Medium;
      } else {
        topSpacing = TotalLabelVerticalSpacing.Small;
      }
    }
  }

  return { rightSpacing, topSpacing };
}

/**
 * Get the shift for the total labels based on the chart type and design options.
 *
 * @param chartType - The chart type.
 * @param chartDesignOptions - The stackable design options.
 * @returns The offsets to add to the stack labels' position: `topShift` is minus half the top
 *   spacing reserved for total labels, `rightShift` is a small fixed shift when right spacing is
 *   reserved. Both are 0 when no total labels spacing is needed.
 */
function getTotalLabelsShift(
  chartType: ChartType,
  chartDesignOptions: StackableChartDesignOptions,
) {
  const { rightSpacing, topSpacing } = getChartSpacingForTotalLabels(chartType, chartDesignOptions);
  let rightShift = 0;
  let topShift = 0;

  if (topSpacing > 0) {
    topShift = -1 * (topSpacing / TOTAL_LABEL_SHIFT.TOP_DIVISOR);
  }
  if (rightSpacing > 0) {
    rightShift = TOTAL_LABEL_SHIFT.RIGHT_SHIFT;
  }

  return { rightShift, topShift };
}

/**
 * Calculate spacing requirements for axis labels.
 *
 * @param config - The chart type, data, design options and x-axis orientation.
 * @returns The extra right and top spacing, in pixels, for a two-level x-axis: right spacing
 *   when the x-axis is vertical and the legend is not on the right, top spacing when it is
 *   horizontal. Both are 0 for a single x-axis.
 */
function calculateAxisLabelSpacing(config: SpacingConfig): {
  rightSpacing: number;
  topSpacing: number;
} {
  const { chartData, chartDesignOptions, xAxisOrientation } = config;

  // X-axis label spacing calculations
  const xAxisLabelRightSpacing =
    !isLegendOnRight(chartDesignOptions.legend) &&
    chartData.xAxisCount > 1 &&
    xAxisOrientation === 'vertical'
      ? AXIS_LABEL_SPACING.X_AXIS_VERTICAL_RIGHT
      : 0;

  const xAxisLabelTopSpacing =
    chartData.xAxisCount > 1 && xAxisOrientation === 'horizontal'
      ? AXIS_LABEL_SPACING.X_AXIS_HORIZONTAL_TOP
      : 0;

  return {
    rightSpacing: xAxisLabelRightSpacing,
    topSpacing: xAxisLabelTopSpacing,
  };
}

/**
 * Calculate total label spacing.
 *
 * @param config - The chart type, data, design options and x-axis orientation.
 * @returns The extra right and top spacing, in pixels, for the total labels; see
 *   `getChartSpacingForTotalLabels`.
 */
function calculateTotalLabelSpacing(config: SpacingConfig): {
  rightSpacing: number;
  topSpacing: number;
} {
  const { chartType, chartDesignOptions } = config;
  return getChartSpacingForTotalLabels(
    chartType,
    chartDesignOptions as StackableChartDesignOptions,
  );
}

/**
 * Calculate complete spacing configuration for a cartesian chart.
 *
 * @param config - The chart type, data, design options and x-axis orientation.
 * @returns The top and right values for the Highcharts `chart.spacing` option, in pixels (the
 *   20-pixel default plus total labels and axis labels spacing), and the shifts to apply to the
 *   Y-axis stack labels.
 */
export function calculateChartSpacing(config: SpacingConfig): SpacingResult {
  const axisLabelSpacing = calculateAxisLabelSpacing(config);
  const totalLabelSpacing = calculateTotalLabelSpacing(config);
  const labelShifts = getTotalLabelsShift(
    config.chartType,
    config.chartDesignOptions as StackableChartDesignOptions,
  );

  const totalTopSpacing =
    DEFAULT_CHART_SPACING + totalLabelSpacing.topSpacing + axisLabelSpacing.topSpacing;
  const totalRightSpacing =
    DEFAULT_CHART_SPACING + totalLabelSpacing.rightSpacing + axisLabelSpacing.rightSpacing;

  return {
    totalTopSpacing,
    totalRightSpacing,
    rightShift: labelShifts.rightShift,
    topShift: labelShifts.topShift,
  };
}

/**
 * Get additional legend settings based on the chart type and data options.
 *
 * @param chartType - The chart type.
 * @param dataOptions - The cartesian data options; the number of x-axis columns matters.
 * @param chartDesignOptions - The design options, for the legend position and margin.
 * @returns A `legend.margin` override (the legend's own margin, or 80 pixels) for a bar chart with
 *   a two-level x-axis and the legend on the right, or `undefined` otherwise.
 */
export function getAdditionalLegendSettings(
  chartType: ChartType,
  dataOptions: CartesianChartDataOptionsInternal,
  chartDesignOptions: ChartDesignOptions,
): { margin?: number } | undefined {
  if (
    chartType === 'bar' &&
    dataOptions.x.length > 1 &&
    isLegendOnRight(chartDesignOptions.legend)
  ) {
    return { margin: chartDesignOptions.legend?.margin ?? LEGEND_SETTINGS.RIGHT_MARGIN };
  }
  return undefined;
}

export type { SpacingConfig, SpacingResult };
