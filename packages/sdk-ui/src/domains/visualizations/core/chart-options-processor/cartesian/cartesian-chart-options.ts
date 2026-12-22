/* eslint-disable @typescript-eslint/no-unnecessary-type-assertion */
import type { TFunction } from '@sisense/sdk-common';
import merge from 'deepmerge';
import flow from 'lodash-es/flow';

import { TranslatableError } from '@/infra/translation/translatable-error';
import { categoriesSliceWarning, seriesSliceWarning } from '@/shared/utils/data-limit-warning';

import type { ChartType, CompleteThemeSettingsInternal } from '../../../../../types';
import type { OptionsWithAlerts } from '../../../../../types';
import type { CartesianChartDataOptionsInternal } from '../../chart-data-options/types';
import type { ChartData } from '../../chart-data/types';
import type { HighchartsOptionsInternal, Stacking } from '../chart-options-service';
import { chartOptionsDefaults } from '../defaults/cartesian';
import { withScrollerEvent } from '../translations/axis-section';
import type {
  LineChartDesignOptions,
  StackableChartDesignOptions,
} from '../translations/design-options';
import { getLegendSettings } from '../translations/legend-section';
import { getMarkerSettings } from '../translations/marker-section';
import { getNavigator, setInitialScrollerPosition } from '../translations/navigator';
import { getCartesianTooltipSettings } from '../translations/tooltip';
import { determineHighchartsChartType } from '../translations/translations-to-highcharts';
import type { ChartDesignOptions } from '../translations/types';
import {
  getDataLabelsSettings,
  getPolarDataLabelsSettings,
} from '../translations/value-label-section';
import {
  areAllDatetimeXAxes,
  buildCategoriesMeta,
  buildStackingMeta,
  buildXAxisSettings,
  buildYAxisMeta,
  buildYAxisMinMax,
  buildYAxisSettings,
  type CategoriesMeta,
  getXAxisOrientation,
  hasSecondaryYAxis,
  isContinuousDatetimeXAxis,
  type StackingMeta,
  withChartSpecificAxisSettings,
  type XAxisOrientation,
  type YAxisMeta,
} from './utils/axis/axis-builders';
import {
  determineChartState,
  withXAxisLabelPositioning,
  withYAxisLabelPositioning,
} from './utils/chart-configuration';
// Import our new utilities
import {
  calculateChartSpacing,
  getAdditionalLegendSettings,
  getChartSpacingForTotalLabels,
} from './utils/chart-spacing-calculator';
import { processSeries } from './utils/series-processor';

const DEFAULT_CHART_SPACING = 20;

/**
 * Convert intermediate chart data, data options, and design options
 * into pure highcharts config data.
 *
 * @param chartData - The data for the chart in an intermediate format.
 * @param chartType - The Compose SDK chart type, such as `column`, `line` or `polar`.
 * @param chartDesignOptions - The design options translated from the chart style options.
 * @param dataOptions - The cartesian data options (x, y and breakBy columns).
 * @param translate - The i18n function used for the tooltip texts.
 * @param themeSettings - The theme, for colors and fonts. Optional.
 * @param dateFormatter - Formats a date with a format string, for date axes and tooltips.
 *   Optional.
 * @returns The Highcharts options, plus alerts for data that exceeds the categories or series
 *   capacity and was sliced.
 * @throws {@link TranslatableError} When `chartData` is not cartesian data.
 */
export const getCartesianChartOptions = (
  chartData: ChartData,
  chartType: ChartType,
  chartDesignOptions: ChartDesignOptions,
  dataOptions: CartesianChartDataOptionsInternal,
  translate: TFunction,
  themeSettings?: CompleteThemeSettingsInternal,
  dateFormatter?: (date: Date, format: string, timeZone?: string) => string,
): OptionsWithAlerts<HighchartsOptionsInternal> => {
  const alerts: OptionsWithAlerts<HighchartsOptionsInternal>['alerts'] = [];

  // Validate chart data type
  if (chartData.type !== 'cartesian') {
    throw new TranslatableError('errors.unexpectedChartType', { chartType: chartData.type });
  }

  const sisenseChartType = determineHighchartsChartType(chartType, chartDesignOptions);
  const { seriesCapacity, categoriesCapacity } = chartDesignOptions.dataLimits;

  // Check data limits and add alerts
  if (chartData.xValues.length > categoriesCapacity) {
    alerts.push(categoriesSliceWarning('x', chartData.xValues.length, categoriesCapacity));
  }
  if (chartData.series.length > seriesCapacity) {
    alerts.push(seriesSliceWarning(chartData.series.length, seriesCapacity));
  }

  // Configure axes using functional builders
  const continuousDatetimeXAxis = isContinuousDatetimeXAxis(dataOptions.x);
  const yAxisMeta: YAxisMeta = buildYAxisMeta(chartData, dataOptions);
  const xAxisOrientation: XAxisOrientation = getXAxisOrientation(chartType, yAxisMeta.chartType);

  const categoriesMeta: CategoriesMeta = buildCategoriesMeta(
    chartData,
    dataOptions,
    chartDesignOptions,
    continuousDatetimeXAxis,
    dateFormatter,
  );

  const xAxisSettings = buildXAxisSettings({
    designOptions: chartDesignOptions,
    dataOptions,
    chartData,
    categoriesMeta,
    orientation: xAxisOrientation,
    isContinuous: continuousDatetimeXAxis,
    dateFormatter,
  });

  // Calculate Y-axis min/max for primary axis
  const primaryMinMax = buildYAxisMinMax(
    0,
    chartType,
    chartData,
    chartDesignOptions,
    yAxisMeta.side,
    yAxisMeta.treatNullAsZero,
  );

  // Calculate Y-axis min/max for secondary axis if needed
  const secondaryMinMax = hasSecondaryYAxis(yAxisMeta.side)
    ? buildYAxisMinMax(
        1,
        chartType,
        chartData,
        chartDesignOptions,
        yAxisMeta.side,
        yAxisMeta.treatNullAsZero,
      )
    : undefined;

  const stackingMeta: StackingMeta = buildStackingMeta(
    chartType,
    chartDesignOptions as StackableChartDesignOptions,
  );

  const yAxisResult = buildYAxisSettings(
    chartDesignOptions.yAxis,
    chartDesignOptions.y2Axis,
    primaryMinMax,
    secondaryMinMax,
    stackingMeta,
    dataOptions,
    themeSettings,
  );

  // Calculate spacing using the extracted utility
  const spacingConfig = calculateChartSpacing({
    chartType,
    chartData,
    chartDesignOptions: chartDesignOptions,
    xAxisOrientation,
  });

  // Determine chart state
  const chartState = determineChartState(chartType, chartDesignOptions, stackingMeta.stacking);

  // Apply label positioning adjustments
  const stackableDesignOptions = chartDesignOptions as StackableChartDesignOptions;

  // Calculate spacing that should be applied specifically for total labels.
  const { rightSpacing: totalLabelRightSpacing, topSpacing: totalLabelTopSpacing } =
    stackableDesignOptions.totalLabels?.enabled && stackableDesignOptions.stackType === 'stack100'
      ? getChartSpacingForTotalLabels(chartType, stackableDesignOptions)
      : { rightSpacing: 0, topSpacing: 0 };

  const updatedXAxisSettings = flow(
    withChartSpecificAxisSettings(chartType),
    withXAxisLabelPositioning({
      totalLabelRightSpacing,
      totalLabelTopSpacing,
    }),
    withScrollerEvent(chartDesignOptions.autoZoom?.onScrollerChange),
  )(xAxisSettings);

  const updatedYAxisSettings = withYAxisLabelPositioning({
    rightShift: spacingConfig.rightShift,
    topShift: spacingConfig.topShift,
  })(yAxisResult.settings);

  // Process series data using the extracted utility
  const processedSeries = processSeries({
    chartData,
    chartType,
    chartDesignOptions: chartDesignOptions,
    dataOptions,
    continuousDatetimeXAxis,
    indexMap: categoriesMeta.indexMap,
    categories: categoriesMeta.categories,
    treatNullDataAsZeros: chartState.treatNullDataAsZeros,
    yTreatNullDataAsZeros: yAxisMeta.treatNullAsZero,
    yConnectNulls: yAxisMeta.connectNulls,
    yAxisSide: yAxisMeta.side,
    yAxisChartType: yAxisMeta.chartType,
    yAxisSettings: updatedYAxisSettings,
    axisClipped: yAxisResult.clipped,
    xAxisSettings: updatedXAxisSettings,
    stacking: stackingMeta.stacking,
    themeSettings,
    dateFormatter,
  });

  // Assemble the final chart configuration
  const options = merge<HighchartsOptionsInternal>(
    chartOptionsDefaults(chartType, chartState.polarType, stackingMeta.stacking as Stacking),
    {
      title: { text: null },
      chart: {
        type: sisenseChartType,
        spacing: [
          spacingConfig.totalTopSpacing,
          spacingConfig.totalRightSpacing,
          DEFAULT_CHART_SPACING,
          DEFAULT_CHART_SPACING,
        ],
        alignTicks: false,
        polar: chartState.isPolarChart,
        events: {
          load: function () {
            if (dataOptions.x.length === 2 && !areAllDatetimeXAxes(dataOptions.x)) return;
            const chart = this as Highcharts.Chart;
            const chartWidth = chart.chartWidth;
            const chartHeight = chart.chartHeight;

            const navigator = getNavigator(
              sisenseChartType,
              chartDesignOptions.autoZoom.enabled,
              chartData.xValues.length,
              chartType === 'bar' ? chartHeight : chartWidth,
              chartType === 'bar',
            );

            if (navigator.enabled && chartDesignOptions.autoZoom?.scrollerLocation) {
              const { min, max } = chartDesignOptions.autoZoom.scrollerLocation;
              if (min >= 0 && max >= min && max < chartData.xValues.length) {
                setInitialScrollerPosition(chart, min, max);
              }
            }

            chart.update({ navigator: navigator as Highcharts.NavigatorOptions }, true);
          },
        },
      },
      xAxis: updatedXAxisSettings,
      yAxis: updatedYAxisSettings,
      legend: {
        ...getLegendSettings(chartDesignOptions.legend),
        ...getAdditionalLegendSettings(chartType, dataOptions, chartDesignOptions),
      },
      series: processedSeries,
      plotOptions: {
        series: {
          dataLabels: chartState.isPolarChart
            ? getPolarDataLabelsSettings(chartDesignOptions.seriesLabels, chartState.polarType)
            : getDataLabelsSettings(
                xAxisOrientation,
                chartDesignOptions.seriesLabels,
                Boolean(stackingMeta.stacking && chartType !== 'area'),
              ),
          marker: getMarkerSettings(chartDesignOptions.marker),
          stacking: (stackingMeta.stacking as Stacking) || undefined,
          connectNulls: false,
          ...(chartType === 'line' && {
            step: (chartDesignOptions as LineChartDesignOptions).step ?? false,
          }),
          // Disable series labels by default for non-streamgraph charts
          label: {
            enabled: false,
          },
        },
      },
      tooltip: getCartesianTooltipSettings(dataOptions, translate),
      // Points of a continuous date axis sit on UTC boundaries, so ticks have to be computed
      // in UTC too: browser-local ticks land hours away from the points.
      ...(continuousDatetimeXAxis && { time: { useUTC: true } }),
    },
  );

  return { options, alerts };
};
