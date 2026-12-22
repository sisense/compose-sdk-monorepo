import type { DataLabelsOptions } from '@sisense/sisense-charts';

import type { HighchartsGradientColorObject } from '@/shared/utils/gradient';
import type { NumberFormatConfig, SeriesLabels } from '@/types';

import { prepareDataLabelsOptions } from '../series-labels.js';
import type { AxisOrientation } from './axis-section.js';
import type { PolarType } from './design-options.js';
import { applyFormatPlainText, getCompleteNumberFormatConfig } from './number-format-config.js';
import type { HighchartsDataPointContext } from './tooltip-utils.js';
import type { TextStyle } from './types.js';

/** Value label switches of a chart: whether labels show, their rotation and their content. */
export type ValueLabelOptions = {
  enabled?: boolean;
  rotation?: number;
  showValue?: boolean;
  showPercentage?: boolean;
};

/** Rough direction of a rotated value label, which decides how the label is aligned. */
export type RotationType = 'horizontal' | 'diagonal' | 'vertical';

/** Highcharts `dataLabels` options of a series, as produced from the series labels style. */
export type DataLabelsSettings = {
  enabled?: boolean;
  align?: string;
  inside?: boolean;
  crop?: boolean;
  rotation?: number;
  y?: number;
  x?: number;
  style?: TextStyle;
  overflow?: string;
  allowOverlap?: boolean;
  verticalAlign?: 'bottom' | 'middle' | 'top';
  padding?: number;
  color?: 'contrast' | string;
  backgroundColor?: string | HighchartsGradientColorObject;
  borderColor?: string | HighchartsGradientColorObject;
  borderRadius?: number;
  borderWidth?: number;
  animation?: {
    defer?: boolean | number;
  };
  types?: {
    count: boolean;
    relative: boolean;
    totals: boolean;
  };
  formatter?: (
    this: HighchartsDataPointContext,
    options?: DataLabelsOptions,
    valuePropName?: string,
  ) => string;
};

const defaultDataLabelsSettings: DataLabelsSettings = {
  enabled: true,
  types: {
    count: false,
    relative: true,
    totals: true,
  },
};

/**
 * Creates the Highcharts `dataLabels.formatter` of a series: the formatted value, its percentage
 * of the total (when shown and known), and the label prefix and suffix.
 *
 * @param numberFormatConfig - The number format of the series value.
 * @param options - The series labels style: what the label shows, and its prefix and suffix.
 * @returns The formatter. It returns an empty string for a point with no value, and for the
 *   zero-value placeholder point between category groups of a chart with two X-axes.
 */
export const createDataLabelsFormatter = (
  numberFormatConfig?: NumberFormatConfig,
  options?: SeriesLabels,
) => {
  return function (this: HighchartsDataPointContext) {
    const isDummyPointBetweenCategoriesGroups = this.y === 0 && this.x === ' ';
    if (this.y === undefined || isNaN(this.y) || isDummyPointBetweenCategoriesGroups) {
      return '';
    }

    let labelText = '';
    const showValue = options?.showValue ?? true;
    if (showValue) {
      labelText += applyFormatPlainText(getCompleteNumberFormatConfig(numberFormatConfig), this.y);
    }
    if (showValue && options?.showPercentage && this.percentage !== undefined) {
      labelText += ' / ';
    }
    if (options?.showPercentage && this.percentage !== undefined) {
      labelText += `${Math.round(this.percentage)}%`;
    }

    return `${options?.prefix ?? ''}${labelText}${options?.suffix ?? ''}`;
  };
};

/**
 * Classifies a label rotation as horizontal (within 20 degrees of level), vertical (within 30
 * degrees of upright) or diagonal; rotations are read modulo 180 degrees, ignoring the sign.
 *
 * @param rotation - The rotation, in degrees.
 * @returns The rotation type.
 */
export const getRotationType = (rotation: number): RotationType => {
  const normalizedRotation = Math.abs(rotation) % 180;
  if (normalizedRotation < 20) {
    return 'horizontal';
  } else if (normalizedRotation < 60) {
    return 'diagonal';
  } else if (normalizedRotation < 120) {
    return 'vertical';
  } else if (normalizedRotation < 160) {
    return 'diagonal';
  } else {
    return 'horizontal';
  }
};

/**
 * Builds the Highcharts `dataLabels` section of a cartesian series from the series labels style.
 * Labels outside the bars are aligned by their rotation and by the X-axis orientation, so they sit
 * next to the end of their bar or point.
 *
 * @param xAxisOrientation - The X-axis direction; `'vertical'` for a bar chart.
 * @param seriesLabels - The series labels style.
 * @param inside - Whether the labels are drawn inside the bars, which keeps them centered.
 * @returns The data labels settings, or `{ enabled: false }` when the series labels are not
 *   enabled.
 */
export const getDataLabelsSettings = (
  xAxisOrientation: AxisOrientation,
  seriesLabels?: SeriesLabels,
  inside?: boolean,
): DataLabelsSettings => {
  if (!seriesLabels?.enabled) {
    return { enabled: false };
  }

  const settings: DataLabelsSettings = {
    ...defaultDataLabelsSettings,
    align: 'center',
    verticalAlign: 'middle',
    rotation: seriesLabels.rotation ?? 0,
    ...prepareDataLabelsOptions(seriesLabels),
  };

  if (inside) {
    return settings;
  }

  const rotationType = getRotationType(settings.rotation ?? 0);

  if (xAxisOrientation === 'vertical') {
    // Bar chart's value label has different settings from other charts,
    // because it's x-axis is vertical and other charts it's horizontal
    return {
      ...settings,
      align: rotationType === 'horizontal' ? 'left' : 'center',
      ...prepareDataLabelsOptions(seriesLabels),
    };
  } else {
    switch (rotationType) {
      case 'horizontal':
        return {
          ...settings,
          verticalAlign: 'bottom',
          padding: 5,
          ...prepareDataLabelsOptions(seriesLabels),
        };
      case 'diagonal':
        return {
          ...settings,
          align: 'left',
          y: -10,
          x: -2,
          ...prepareDataLabelsOptions(seriesLabels),
        };
      case 'vertical':
        return {
          ...settings,
          align: 'left',
          y: -10,
          ...prepareDataLabelsOptions(seriesLabels),
        };
    }
  }
};

/**
 * Builds the Highcharts `dataLabels` section of a polar chart series from the series labels style.
 *
 * @param seriesLabels - The series labels style; labels are enabled unless it sets
 *   `enabled: false`.
 * @param polarType - The polar chart type; line labels sit above their points, others centered.
 * @returns The data labels settings, or `{ enabled: false }` when no series labels style is given.
 */
export const getPolarDataLabelsSettings = (
  seriesLabels: SeriesLabels | undefined,
  polarType: PolarType,
): DataLabelsSettings => {
  if (!seriesLabels) {
    return { enabled: false };
  }
  const rotation = seriesLabels.rotation ?? 0;
  const enabled = seriesLabels.enabled ?? defaultDataLabelsSettings.enabled;
  return {
    ...defaultDataLabelsSettings,
    verticalAlign: polarType === 'line' ? 'bottom' : 'middle',
    rotation: rotation,
    align: getRotationType(rotation) === 'vertical' ? 'left' : 'center',
    padding: 5,
    ...prepareDataLabelsOptions({ ...seriesLabels, enabled }),
  };
};
