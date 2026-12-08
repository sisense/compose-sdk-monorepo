import type { CompleteThemeSettingsInternal, PieSeriesLabels } from '@/types';

import type {
  CategoricalChartDataOptionsInternal,
  ChartDataOptionsInternal,
} from '../../chart-data-options/types';
import type { PlotOptions } from '../chart-options-service.js';
import { fontStyleDefault } from '../defaults/cartesian.js';
import { prepareDataLabelsOptions } from '../series-labels.js';
import { applyFormatPlainText, formatNumberWithFallback } from './number-format-config.js';
import type { HighchartsDataPointContext } from './tooltip-utils.js';
import type { DataLabelsSettings } from './value-label-section.js';

export const DefaultPieSeriesLabels: PieSeriesLabels = {
  enabled: true,
  showCategory: true,
  showValue: true,
  percentageLabels: {
    enabled: true,
    showDecimals: false,
  },
};

/** Data label switches of a pie chart: what each slice label shows and whether it is shown. */
export type PieLabels = {
  enabled: boolean;
  showCategories: boolean;
  showValue: boolean;
  showPercent: boolean;
  showDecimals: boolean;
};

export const DefaultPieType: PieType = 'classic';
export const pieTypes = ['classic', 'donut', 'ring'] as const;
/**
 * Pie chart subtype: a full pie (`'classic'`), or a hole of 40% (`'donut'`) or 80% (`'ring'`)
 * of the pie size.
 */
export type PieType = (typeof pieTypes)[number];

/** Highcharts `plotOptions.pie` section built for a pie chart. */
export type PieOptions = {
  allowPointSelect: boolean;
  cursor?: string;
  dataLabels: DataLabelsSettings & {
    showPercentLabels: boolean;
    showDecimals: boolean;
    pieMinimumFontSizeToTextLabel: number;
    formatter?: () => string;
  };
  showInLegend: boolean;
  innerSize?: InnerSize;
  startAngle?: number;
  endAngle?: number;
  center?: [string | number, string | number];
};

type InnerSize = '0%' | '40%' | '80%';
const pieTypeToInnerSize: Record<PieType, InnerSize> = {
  classic: '0%',
  donut: '40%',
  ring: '80%',
};

const defaultPieOptions = (): PieOptions => ({
  allowPointSelect: false,
  showInLegend: true,
  dataLabels: {
    enabled: false,
    showPercentLabels: false,
    showDecimals: false,
    pieMinimumFontSizeToTextLabel: 8,
    align: 'center',
    style: fontStyleDefault,
  },
  innerSize: '0%',
});

const defaultSeriesOptions = (): PlotOptions['series'] => ({
  dataLabels: {
    enabled: false,
  },
});

/** Input of {@link getPiePlotOptions}. */
export type GetPiePlotOptionsParams = {
  pieType?: PieType;
  seriesLabels?: PieSeriesLabels;
  chartDataOptions: ChartDataOptionsInternal;
  themeSettings?: CompleteThemeSettingsInternal;
  semiCircle?: boolean;
  defaultNumberFormattingEnabled?: boolean;
};

/**
 * Builds the Highcharts `plotOptions.pie` and `plotOptions.series` sections of a pie chart: the
 * hole size from the pie type, the slice labels (category, value and percentage) from the series
 * labels, the label font from the theme, and half-circle angles when `semiCircle` is set.
 *
 * @param params - The pie type, series labels, chart data options (the number format of the
 *   first value formats the label values), theme settings, whether to draw a half circle, and
 *   whether values with no number format get the default number formatting.
 * @returns The plot options, with the `pie` and `series` sections set.
 */
export const getPiePlotOptions = (params: GetPiePlotOptionsParams): PlotOptions => {
  const {
    pieType = DefaultPieType,
    seriesLabels = DefaultPieSeriesLabels,
    chartDataOptions,
    themeSettings,
    semiCircle,
    defaultNumberFormattingEnabled = true,
  } = params;
  const pieOptions = defaultPieOptions();
  const seriesOptions = defaultSeriesOptions();
  pieOptions.innerSize = pieTypeToInnerSize[pieType];

  if (themeSettings) {
    pieOptions.dataLabels.style = {
      color: themeSettings.chart.textColor,
      fontFamily: themeSettings.typography.fontFamily,
      textOutline: 'none',
    };
  }

  if (seriesLabels.enabled) {
    const rawConfig = (chartDataOptions as CategoricalChartDataOptionsInternal).y[0]
      ?.numberFormatConfig;
    const shouldEnableDataLabels =
      seriesLabels.enabled && (seriesLabels.showCategory || seriesLabels.showValue);
    const dataLabelsOptions = prepareDataLabelsOptions(seriesLabels);
    pieOptions.dataLabels = {
      ...pieOptions.dataLabels,
      ...dataLabelsOptions,
      enabled: shouldEnableDataLabels,
      style: {
        ...pieOptions.dataLabels.style,
        ...dataLabelsOptions.style,
      },
      formatter: function (this: HighchartsDataPointContext) {
        const name = this.point.name || this.series.name;
        const value = this.y;
        return (
          '<div>' +
          (seriesLabels.prefix ?? '') +
          (seriesLabels.showCategory ? name : '') +
          (seriesLabels.showCategory && seriesLabels.showValue ? '<br />' : '') +
          (seriesLabels.showValue
            ? formatNumberWithFallback(
                value ?? 0,
                rawConfig,
                defaultNumberFormattingEnabled,
                applyFormatPlainText,
              )
            : '') +
          (seriesLabels.suffix ?? '') +
          '</div>'
        );
      },
      // custom options applicable only by `@sisense/sisense-charts`
      showPercentLabels: seriesLabels?.percentageLabels?.enabled ?? false,
      showDecimals: seriesLabels?.percentageLabels?.showDecimals ?? false,
    };
  }

  if (seriesOptions.dataLabels) seriesOptions.dataLabels.enabled = seriesLabels.enabled;

  // Apply semicircle angles and center positioning if enabled
  if (semiCircle) {
    pieOptions.startAngle = -90;
    pieOptions.endAngle = 90;
    // Position the center lower to better utilize vertical space
    pieOptions.center = ['50%', '75%'];
  }

  return {
    pie: pieOptions,
    series: seriesOptions,
  };
};
