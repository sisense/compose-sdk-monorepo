import type { Stacking } from '@/domains/visualizations/core/chart-options-processor/chart-options-service.js';
import { stackTotalFontStyleDefault } from '@/domains/visualizations/core/chart-options-processor/defaults/cartesian.js';
import { prepareStackLabels } from '@/domains/visualizations/core/chart-options-processor/stack-labels.js';
import type { AxisSettings } from '@/domains/visualizations/core/chart-options-processor/translations/axis-section.js';
import {
  applyFormatPlainText,
  formatNumberWithFallback,
} from '@/domains/visualizations/core/chart-options-processor/translations/number-format-config.js';
import type { NumberFormatConfig, TotalLabels } from '@/types';

import type { BuildContext } from '../../../../types.js';
import type { StackableChartTypes } from '../../types.js';

/**
 * Stacking configuration metadata.
 */
interface StackingMeta {
  stacking?: Stacking;
  totalLabels?: TotalLabels;
}

/**
 * Builds stacking configuration metadata from stackable design options.
 * This is a simplified version that doesn't depend on chart type since all
 * stackable chart types (bar, column, area) use identical stacking logic.
 *
 * @param stackableOptions - Stackable chart design options.
 * @returns Stacking metadata containing stacking type and totalLabels options.
 */
const buildStackingMeta = (
  stackableOptions: BuildContext<StackableChartTypes>['designOptions'],
): StackingMeta => {
  const defaultTotalLabels: TotalLabels = { enabled: false };

  switch (stackableOptions.stackType) {
    case 'stacked':
      return {
        stacking: 'normal',
        totalLabels: stackableOptions.totalLabels ?? defaultTotalLabels,
      };
    case 'stack100':
      return {
        stacking: 'percent',
        totalLabels: stackableOptions.totalLabels ?? defaultTotalLabels,
      };
    default:
      return { totalLabels: defaultTotalLabels };
  }
};

/**
 * Functional transformer that applies stacking-specific Y-axis enhancements.
 * This transformer adds stacking-related properties (stack labels, total labels, formatting)
 * to basic Y-axis settings for stackable charts (bar, column, area).
 *
 * This version is chart-type independent since all stackable chart types use identical stacking logic.
 *
 * @param ctx - Build context containing chart data, options, and configuration.
 * @returns A function that transforms basic Y-axis settings to include stacking support.
 *
 * @example
 * ```typescript
 * // Apply stacking enhancements to basic Y-axis
 * const basicYAxisSettings = getBasicYAxisSettings(ctx);
 * const stackedYAxis = withStacking(ctx)(basicYAxisSettings);
 * ```
 */
export const withStacking =
  (ctx: BuildContext<StackableChartTypes>) =>
  (basicYAxisSettings: AxisSettings[]): AxisSettings[] => {
    // Extract stacking options - no chart type needed since logic is identical for all stackable charts
    const stackableOptions = ctx.designOptions;

    // Build stacking metadata (chart-type independent)
    const stackingMeta: StackingMeta = buildStackingMeta(stackableOptions);
    const { stacking, totalLabels } = stackingMeta;

    // Early return if no stacking features are needed
    if (!totalLabels?.enabled && !stacking) {
      return basicYAxisSettings;
    }

    // Get number format configs for primary and secondary axes
    const { defaultNumberFormattingEnabled } = ctx.extraConfig;
    const cartesianDataOptions = ctx.dataOptions;
    const y1Axis = cartesianDataOptions.y.find(({ showOnRightAxis }) => !showOnRightAxis);
    const y2Axis = cartesianDataOptions.y.find(({ showOnRightAxis }) => !!showOnRightAxis);

    /**
     * Creates formatter function for stacking labels with proper number formatting.
     *
     * @param rawConfig - The number format of the axis the labels belong to.
     * @param stackingType - The Highcharts stacking; `percent` adds a `%` sign.
     * @param isTotal - Whether the labels are total (stack) labels. A total label shows the stack
     *   total, falling back to the value when the total is missing or 0, and adds the total labels'
     *   prefix and suffix.
     * @returns A Highcharts label formatter.
     */
    function getStackingLabelsFormatter(
      rawConfig: NumberFormatConfig | undefined,
      stackingType?: Stacking,
      isTotal = false,
    ) {
      return function (this: { value: string | number; total?: number }) {
        const numericValue = typeof this.value === 'number' ? this.value : parseFloat(this.value);
        const valueToFormat = isTotal ? this.total || numericValue : numericValue;
        const formattedValue = formatNumberWithFallback(
          valueToFormat,
          rawConfig,
          defaultNumberFormattingEnabled,
          applyFormatPlainText,
        );
        const text = stackingType === 'percent' ? `${formattedValue}%` : formattedValue;
        return isTotal ? `${totalLabels?.prefix ?? ''}${text}${totalLabels?.suffix ?? ''}` : text;
      };
    }

    // Apply stacking-specific enhancements to each axis
    return basicYAxisSettings.map((axisSettings, index) => {
      const isSecondaryAxis = index === 1;
      const axisRawConfig = (isSecondaryAxis ? y2Axis : y1Axis)?.numberFormatConfig;

      return {
        ...axisSettings,
        // Apply stacking-specific axis label formatting
        labels: stacking
          ? {
              ...axisSettings.labels,
              formatter: getStackingLabelsFormatter(axisRawConfig, stacking),
            }
          : axisSettings.labels,
        // Apply stack labels configuration matching legacy functionality exactly
        stackLabels: totalLabels?.enabled
          ? {
              ...axisSettings.stackLabels,
              ...prepareStackLabels(totalLabels),
              formatter: getStackingLabelsFormatter(axisRawConfig, 'normal', true),
              style: {
                ...stackTotalFontStyleDefault,
                ...(ctx.extraConfig.themeSettings
                  ? { color: ctx.extraConfig.themeSettings.typography.primaryTextColor }
                  : null),
                ...prepareStackLabels(totalLabels).style,
              },
              crop: true,
              allowOverlap: false,
              labelrank: 99999,
            }
          : axisSettings.stackLabels,
      };
    });
  };
