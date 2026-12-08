/* eslint-disable @typescript-eslint/no-use-before-define */
import { merge } from 'ts-deepmerge';
import type { DeepPartial } from 'ts-essentials';

import { prepareDataLabelsOptions } from '@/domains/visualizations/core/chart-options-processor/series-labels';
import { FUNNEL_STYLE_DEFAULTS } from '@/domains/widgets/built-in-widgets/funnel/style-defaults';

import type { FunnelSeriesLabels, NumberFormatConfig } from '../../../../../types';
import type {
  CategoricalChartDataOptionsInternal,
  ChartDataOptionsInternal,
} from '../../chart-data-options/types';
import { fraction, fromFraction, withPercentSign } from '../../chart-data/utils';
import type { PlotOptions } from '../chart-options-service';
import { fontStyleDefault } from '../defaults/cartesian';
import type { FunnelChartDesignOptions } from './design-options';
import { applyFormatPlainText, formatNumberWithFallback } from './number-format-config';
import type { HighchartsDataPointContext } from './tooltip-utils';
import type { DataLabelsSettings } from './value-label-section';

/**
 * Default configuration for funnel chart series labels.
 * Enables all label components (category, value, percentage) by default.
 */
export const DefaultFunnelSeriesLabels: FunnelSeriesLabels = FUNNEL_STYLE_DEFAULTS.seriesLabels;

export const DefaultFunnelSize: FunnelSize = FUNNEL_STYLE_DEFAULTS.funnelSize;
export const funnelSizes = ['wide', 'regular', 'narrow'] as const;
/** Visual size of the lowest slice (degree of funnel narrowing from highest to lowest slices). */
export type FunnelSize = (typeof funnelSizes)[number];

export const DefaultFunnelType: FunnelType = FUNNEL_STYLE_DEFAULTS.funnelType;
export const funnelTypes = ['regular', 'pinched'] as const;
/** Visual type of the lowest slice of Funnel chart. */
export type FunnelType = (typeof funnelTypes)[number];

export const DefaultFunnelDirection: FunnelDirection = FUNNEL_STYLE_DEFAULTS.funnelDirection;
export const funnelDirections = ['regular', 'inverted'] as const;
/** Direction of Funnel chart narrowing. */
export type FunnelDirection = (typeof funnelDirections)[number];
/** Funnel-specific data labels settings extending the base data labels configuration. */
export type FunnelDataLabelsSettings = DataLabelsSettings & {
  funnelMinimumFontSizeToTextLabel: number;
};

/** Highcharts `plotOptions.funnel` section built for a funnel chart. */
export type FunnelOptions = {
  allowPointSelect: boolean;
  cursor: 'pointer';
  dataLabels: FunnelDataLabelsSettings;
  showInLegend: boolean;
  reversed: boolean;
  neckWidth: string | number;
  neckHeight: string | number;
  width: string | number;
};

/**
 * Tells whether the funnel is drawn reversed in Highcharts terms.
 *
 * @param direction - The funnel direction from the style options.
 * @returns `true` for any direction other than `'regular'`.
 */
export const isFunnelReversed = (direction: FunnelDirection): boolean => direction !== 'regular';

const defaultFunnelOptions = (): FunnelOptions => ({
  allowPointSelect: false,
  cursor: 'pointer',
  showInLegend: true,
  dataLabels: {
    enabled: false,
    funnelMinimumFontSizeToTextLabel: 8,
    align: 'center',
    style: fontStyleDefault,
  },
  reversed: true,
  neckWidth: DEFAULT_NECK_WIDTH,
  neckHeight: 0,
  width: MAX_FUNNEL_WIDTH,
});

const prepareFunnelDataLabelsOptions = (
  seriesLabels: FunnelSeriesLabels,
): Partial<FunnelDataLabelsSettings> => {
  const { enabled, showCategory, showValue, showPercentage } = seriesLabels;
  return {
    ...prepareDataLabelsOptions(seriesLabels),
    enabled: enabled && [showCategory, showValue, showPercentage].find(Boolean) !== undefined,
  };
};

const getCategory = (ctx: HighchartsDataPointContext, labels: FunnelSeriesLabels): string => {
  if (!labels.showCategory) return '';

  return ctx.point.name || ctx.series.name;
};

const getValue = (
  ctx: HighchartsDataPointContext,
  labels: FunnelSeriesLabels,
  rawConfig: NumberFormatConfig | undefined,
  isDefaultNumberFormattingEnabled: boolean,
): string => {
  if (!labels.showValue) return '';
  const value =
    ctx.y != null
      ? formatNumberWithFallback(
          ctx.y,
          rawConfig,
          isDefaultNumberFormattingEnabled,
          applyFormatPlainText,
        )
      : '';
  if (labels.showValue && labels.showCategory) return `<br />${value}`;

  return value;
};

const getPercent = (ctx: HighchartsDataPointContext, labels: FunnelSeriesLabels): string => {
  if (!labels.showPercentage) return '';
  const percent = ctx.point?.custom?.number1 || 0;
  const percentString = labels.showPercentDecimals ? percent.toFixed(1) : `${Math.round(percent)}`;

  return ` <b>${withPercentSign(percentString)}</b>`;
};

/** Size, in pixels, of the element the funnel chart is rendered into. */
export type RenderTo = { clientWidth: number; clientHeight: number };

export const MAX_FUNNEL_WIDTH = 66.6; // percentage
export const HEIGHT_TO_WIDTH_COEFFICIENT = 1.5;
export const DEFAULT_NECK_WIDTH = 15; // percentage
export const DEFAULT_SHIFT = 50; // percentage

const noMeasurableClientWidth = (renderTo: RenderTo | null): renderTo is null =>
  renderTo === null || renderTo.clientWidth === 0;

/**
 * Computes the funnel width as a percentage of the container width, so that the funnel keeps a
 * width-to-height ratio of `HEIGHT_TO_WIDTH_COEFFICIENT` without exceeding `MAX_FUNNEL_WIDTH`.
 *
 * @param renderTo - The container size, or `null` when it is not known.
 * @returns The width percentage; `MAX_FUNNEL_WIDTH` when the container is `null` or has no width.
 */
export const funnelWidthPercentage = (renderTo: RenderTo | null): number => {
  if (noMeasurableClientWidth(renderTo)) return MAX_FUNNEL_WIDTH;

  const { clientWidth, clientHeight } = renderTo;
  const maxFunnelWidth = fraction(clientWidth, MAX_FUNNEL_WIDTH);
  const funnelWidth = clientHeight * HEIGHT_TO_WIDTH_COEFFICIENT;

  return funnelWidth > maxFunnelWidth ? MAX_FUNNEL_WIDTH : fromFraction(clientWidth, funnelWidth);
};

const funnelNeck: Record<FunnelSize, number> = {
  wide: 60,
  regular: 30,
  narrow: 15,
};

/**
 * Computes the width of the funnel neck (its lowest slice) for the given funnel size.
 *
 * @param widthPercentage - The funnel width, as a percentage of the container width.
 * @param funnelSize - The funnel size; a wider size gives a wider neck.
 * @returns The neck width, as a rounded percentage of the container width.
 */
export const funnelNeckWidth = (widthPercentage: number, funnelSize: FunnelSize): number =>
  Math.round(fraction(widthPercentage, funnelNeck[funnelSize]));

/**
 * Computes the height of the funnel neck for the given funnel type.
 *
 * @param type - The funnel type.
 * @returns The neck height in percent: `30` for a `'pinched'` funnel, otherwise `0`.
 */
export const funnelNeckHeight = (type: FunnelType): number => (type === 'pinched' ? 30 : 0);

/**
 * Builds the Highcharts `plotOptions.funnel` section from the funnel design options: data label
 * content and formatting, direction, neck size and funnel width. The width is always the
 * maximum, because no container size is known at this point.
 *
 * @param funnelDesignOptions - The funnel style: type, size, direction and series labels.
 * @param chartDataOptions - The chart data options; the number format of the first value
 *   formats the label values.
 * @param defaultNumberFormattingEnabled - Whether values with no number format get the default
 *   number formatting.
 * @returns The plot options, with the `funnel` section set and an empty `series` section.
 */
export const getFunnelPlotOptions = (
  funnelDesignOptions: FunnelChartDesignOptions,
  chartDataOptions: ChartDataOptionsInternal,
  defaultNumberFormattingEnabled = true,
): PlotOptions => {
  const {
    funnelType = DefaultFunnelType,
    funnelSize = DefaultFunnelSize,
    funnelDirection = DefaultFunnelDirection,
    seriesLabels = DefaultFunnelSeriesLabels,
  } = funnelDesignOptions;

  const rawConfig = (chartDataOptions as CategoricalChartDataOptionsInternal).y[0]
    ?.numberFormatConfig;
  const renderTo = null;

  const funnelWidth = funnelWidthPercentage(renderTo);

  const preparedOptions: DeepPartial<FunnelOptions> = {
    dataLabels: {
      ...prepareFunnelDataLabelsOptions(seriesLabels),

      formatter: function (this: HighchartsDataPointContext) {
        const category = getCategory(this, seriesLabels);
        const value = getValue(this, seriesLabels, rawConfig, defaultNumberFormattingEnabled);
        const percent = getPercent(this, seriesLabels);

        return `${seriesLabels?.prefix ?? ''}${category}${value}${percent}${
          seriesLabels?.suffix ?? ''
        }`;
      },
    },
    reversed: isFunnelReversed(funnelDirection),
    neckWidth: withPercentSign(funnelNeckWidth(funnelWidth, funnelSize)),
    neckHeight: withPercentSign(funnelNeckHeight(funnelType)),
    width: withPercentSign(funnelWidth),
  };

  const funnelOptions = merge(defaultFunnelOptions(), preparedOptions) as FunnelOptions;

  return {
    funnel: funnelOptions,
    series: {},
  };
};
