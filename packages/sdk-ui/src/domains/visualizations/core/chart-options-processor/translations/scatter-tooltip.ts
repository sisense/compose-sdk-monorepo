import DOMPurify from 'dompurify';

import type { ScatterChartDataOptionsInternal } from '../../chart-data-options/types';
import { getDataOptionTitle } from '../../chart-data-options/utils';
import type { HighchartsDataPointContext, TooltipSettings } from './tooltip-utils.js';
import { formatTooltipValue } from './tooltip-utils.js';

/** HTML fragments of a scatter tooltip, one per data option of the point. */
export interface ScatterTooltipElements {
  x: string;
  y: string;
  breakByPoint: string;
  breakByColor: string;
  size: string;
}

/**
 * Formatted values a scatter bubble point carries in its Highcharts `custom` options, shown in
 * data labels and tooltips.
 */
export interface ScatterCustomPointOptions {
  maskedX: string;
  maskedY: string;
  maskedBreakByPoint?: string;
  maskedBreakByColor?: string;
  maskedSize?: string;
}

/**
 * Wraps a tooltip value in a colored HTML span.
 *
 * @param value - The formatted value.
 * @param color - The text color; the current text color when not set.
 * @returns The HTML span, or an empty string when `value` is an empty string.
 */
export const spanSegment = (value: number | string, color?: string): string =>
  value !== ''
    ? `<span style="color:${
        color ?? 'currentColor'
      }; font-size: 15px; line-height: 18px">${value}</span>`
    : '';

const block = (element: string, title?: string): string => {
  return `${title || ''}${title && element ? '<br />' : ''}${element || ''}`;
};

/**
 * Wraps tooltip content in the styled tooltip container and sanitizes the result with DOMPurify.
 *
 * @param content - The tooltip content, as HTML.
 * @returns The sanitized tooltip HTML.
 */
export const tooltipWrapper = (content: string) =>
  DOMPurify.sanitize(
    `<div style="min-width: 100px; color: #5B6372; font-size: 13px; line-height: 18px; margin: 4px 6px">
    ${content}
  </div>`,
  );

/**
 * Builds the horizontal rule drawn between tooltip blocks.
 *
 * @returns The separator HTML.
 */
export const tooltipSeparator = () => '<hr class="csdk-border-t" style="margin: 7px 0px" />';

const buildTooltip = (blocks: string[]): string => {
  const content = blocks
    .map((value, index) => (value && index > 0 ? tooltipSeparator() + value : value))
    .join('');

  return tooltipWrapper(content);
};

const buildSpans = (
  ctx: HighchartsDataPointContext,
  dataOptions: ScatterChartDataOptionsInternal,
): ScatterTooltipElements => {
  const { maskedX, maskedY, maskedBreakByPoint, maskedSize, maskedBreakByColor } = ctx.point
    .custom as ScatterCustomPointOptions;

  const formatedX = formatTooltipValue(dataOptions.x, ctx.point.x, maskedX);
  const formatedY = formatTooltipValue(dataOptions.y, ctx.point.y, maskedY);
  const formatedSize = formatTooltipValue(dataOptions.size, ctx.point.z, maskedSize || '');

  const x = spanSegment(formatedX, ctx.point.color);
  const y = spanSegment(formatedY, ctx.point.color);
  const breakByPoint = spanSegment(maskedBreakByPoint || '', ctx.point.color);
  const breakByColor = spanSegment(maskedBreakByColor || '', ctx.point.color);
  const size = spanSegment(formatedSize, ctx.point.color);

  return {
    x,
    y,
    breakByPoint,
    breakByColor,
    size,
  };
};

const buildBlocks = (
  spans: ScatterTooltipElements,
  dataOptions: ScatterChartDataOptionsInternal,
): ScatterTooltipElements => {
  const x = block(spans.x, dataOptions.x && getDataOptionTitle(dataOptions.x));
  const y = block(spans.y, dataOptions.y && getDataOptionTitle(dataOptions.y));
  const breakByPoint = block(
    spans.breakByPoint,
    dataOptions.breakByPoint && getDataOptionTitle(dataOptions.breakByPoint),
  );
  const breakByColor = block(
    spans.breakByColor,
    dataOptions.breakByColor && getDataOptionTitle(dataOptions.breakByColor),
  );
  const size = block(spans.size, dataOptions.size && getDataOptionTitle(dataOptions.size));

  return {
    x,
    y,
    breakByPoint,
    breakByColor,
    size,
  };
};

/**
 * Builds the tooltip of a scatter chart point: one block per data option (X, Y, point, color and
 * size), each with the data option title and the formatted value, separated by rules.
 *
 * @param ctx - The Highcharts context of the hovered point; its `custom` options hold the
 *   formatted values.
 * @param dataOptions - The scatter data options; they give the block titles and number formats.
 * @returns The sanitized tooltip HTML.
 */
export const tooltipFormatter = (
  ctx: HighchartsDataPointContext,
  dataOptions: ScatterChartDataOptionsInternal,
): string => {
  const spans = buildSpans(ctx, dataOptions);
  const { x, y, breakByPoint, breakByColor, size } = buildBlocks(spans, dataOptions);

  return buildTooltip([x, y, breakByPoint, breakByColor, size]);
};

/**
 * Builds the Highcharts `tooltip` section of a scatter chart: an HTML tooltip formatted by
 * {@link tooltipFormatter}.
 *
 * @param dataOptions - The scatter data options.
 * @returns The tooltip settings.
 */
export const getScatterTooltipSettings = (
  dataOptions: ScatterChartDataOptionsInternal,
): TooltipSettings => ({
  enabled: true,
  useHTML: true,
  formatter(this: HighchartsDataPointContext): string {
    return tooltipFormatter(this, dataOptions);
  },
});
