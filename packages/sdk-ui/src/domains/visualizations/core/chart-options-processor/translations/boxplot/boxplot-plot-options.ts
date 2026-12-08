import type { DataLabelsOptions } from '@sisense/sisense-charts';

import { prepareDataLabelsOptions } from '@/domains/visualizations/core/chart-options-processor/series-labels.js';
import type { SeriesLabels } from '@/types.js';

import type { PlotOptions } from '../../chart-options-service.js';
import { applyFormatPlainText, getCompleteNumberFormatConfig } from '../number-format-config.js';
import type { HighchartsDataPointContext } from '../tooltip-utils.js';

const createDataLabelsFormatter = (seriesLabels: SeriesLabels | undefined) => {
  return function (
    this: HighchartsDataPointContext,
    _options?: DataLabelsOptions,
    valueProp?: string,
  ) {
    const value = valueProp
      ? ((this.point as Record<string, unknown>)[valueProp] as number)
      : undefined;
    if (value === undefined || isNaN(value)) {
      return '';
    }
    return `${seriesLabels?.prefix ?? ''}${applyFormatPlainText(
      getCompleteNumberFormatConfig(),
      value,
    )}${seriesLabels?.suffix ?? ''}`;
  };
};

/**
 * Builds the Highcharts `plotOptions` of a boxplot chart: data labels for the `series` and
 * `boxplot` sections, with the series labels' prefix and suffix around the formatted value, and
 * no data labels on the outlier `scatter` points.
 *
 * @param seriesLabels - The series labels design options. Optional.
 * @returns The `plotOptions` with `series`, `boxplot` and `scatter` sections.
 */
export const getBoxplotPlotOptions = (seriesLabels: SeriesLabels | undefined): PlotOptions => {
  const dataLabelsFromDesignOptions = prepareDataLabelsOptions(seriesLabels);
  return {
    series: {
      dataLabels: {
        rotation: seriesLabels?.rotation ?? 0,
        align: 'center',
        ...dataLabelsFromDesignOptions,
        style: {
          fontSize: '13px',
          fontWeight: 'normal',
          ...dataLabelsFromDesignOptions.style,
        },
        formatter: createDataLabelsFormatter(seriesLabels),
      },
      grouping: false,
      stickyTracking: false,
      turboThreshold: 0,
      boostThreshold: 0,
      softThreshold: false,
    },
    boxplot: {
      dataLabels: {
        rotation: seriesLabels?.rotation ?? 0,
        align: 'center',
        ...dataLabelsFromDesignOptions,
        style: {
          fontSize: '13px',
          fontWeight: 'normal',
          ...dataLabelsFromDesignOptions.style,
        },
        formatter: createDataLabelsFormatter(seriesLabels),
      },
    },
    scatter: {
      dataLabels: {
        enabled: false,
      },
    },
  };
};
