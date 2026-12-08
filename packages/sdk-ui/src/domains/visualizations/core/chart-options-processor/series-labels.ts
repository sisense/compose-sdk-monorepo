import type { HighchartsGradientColorObject } from '@/shared/utils/gradient';
import { withGradientConversion } from '@/shared/utils/gradient';
import { omitUndefinedAndEmpty } from '@/shared/utils/omit-undefined';
import type { SeriesLabels, TextStyle } from '@/types.js';

type DataLabelsOptions = {
  enabled: boolean;
  rotation?: number;
  inside?: boolean;
  align?: 'left' | 'center' | 'right';
  verticalAlign?: 'top' | 'middle' | 'bottom';
  style?: TextStyle;
  backgroundColor?: string | HighchartsGradientColorObject;
  borderColor?: string | HighchartsGradientColorObject;
  borderRadius?: number;
  borderWidth?: number;
  padding?: number;
  x?: number;
  y?: number;
};

/**
 * Translates the series labels style options into Highcharts data label options. Labels are off
 * unless `enabled` is set, gradient colors are converted, and unset fields are left out.
 *
 * @param seriesLabels - The series labels options. Optional.
 * @returns The Highcharts data label options.
 */
export const prepareDataLabelsOptions = (seriesLabels?: SeriesLabels): DataLabelsOptions => {
  const {
    rotation,
    alignInside,
    align,
    verticalAlign,
    textStyle,
    backgroundColor,
    borderColor,
    borderRadius,
    borderWidth,
    padding,
    xOffset,
    yOffset,
  } = seriesLabels ?? {};

  return omitUndefinedAndEmpty<DataLabelsOptions>({
    enabled: seriesLabels?.enabled ?? false,
    rotation,
    inside: alignInside,
    align,
    verticalAlign,
    style: textStyle,
    backgroundColor: withGradientConversion(backgroundColor),
    borderColor: withGradientConversion(borderColor),
    borderRadius,
    borderWidth,
    padding,
    x: xOffset,
    y: yOffset,
  });
};
