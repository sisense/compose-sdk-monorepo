import type { HighchartsGradientColorObject } from '@/shared/utils/gradient';
import { withGradientConversion } from '@/shared/utils/gradient';
import { omitUndefinedAndEmpty } from '@/shared/utils/omit-undefined';
import type { TextStyle, TotalLabels } from '@/types';

type StackLabelsOptions = {
  enabled: boolean;
  rotation?: number;
  align?: 'left' | 'center' | 'right';
  textAlign?: 'left' | 'center' | 'right';
  verticalAlign?: 'top' | 'middle' | 'bottom';
  animation?: { defer: number };
  backgroundColor?: string | HighchartsGradientColorObject;
  borderColor?: string | HighchartsGradientColorObject;
  borderRadius?: number;
  borderWidth?: number;
  style?: TextStyle;
  x?: number;
  y?: number;
};

/**
 * Translates the total labels style options into Highcharts stack label options. Labels are off
 * unless `enabled` is set, `delay` becomes the animation defer time, the text style's `align`
 * becomes `textAlign`, gradient colors are converted, and unset fields are left out.
 *
 * @param totalLabels - The total labels options.
 * @returns The Highcharts stack label options.
 */
export const prepareStackLabels = (totalLabels: TotalLabels): StackLabelsOptions => {
  const {
    enabled,
    rotation,
    align,
    verticalAlign,
    delay,
    backgroundColor,
    borderColor,
    borderRadius,
    borderWidth,
    textStyle,
    xOffset,
    yOffset,
  } = totalLabels ?? {};
  const { align: textAlign, ...style } = textStyle ?? {};
  return omitUndefinedAndEmpty<StackLabelsOptions>({
    enabled: enabled ?? false,
    rotation,
    align,
    textAlign,
    verticalAlign,
    animation: delay !== undefined ? { defer: delay } : undefined,
    backgroundColor: withGradientConversion(backgroundColor),
    borderColor: withGradientConversion(borderColor),
    borderRadius,
    borderWidth,
    style,
    x: xOffset,
    y: yOffset,
  });
};
