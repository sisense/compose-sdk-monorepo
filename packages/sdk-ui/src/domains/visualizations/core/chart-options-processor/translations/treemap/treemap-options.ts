import type { TFunction } from '@sisense/sdk-common';

import { getDataOptionTitle } from '@/domains/visualizations/core/chart-data-options/utils';

import type { CompleteThemeSettingsInternal } from '../../../../../../types';
import type { CategoricalChartDataOptionsInternal } from '../../../chart-data-options/types';
import type { CategoricalChartData } from '../../../chart-data/types';
import type { HighchartsOptionsInternal } from '../../chart-options-service';
import type { TreemapChartDesignOptions } from '../design-options';
import { prepareTreemapLevels } from './treemap-labels';
import { prepareTreemapDataItems } from './treemap-series';
import { getTreemapTooltipSettings } from './treemap-tooltip';

const DEFAULT_TREEMAP_SERIES_COLOR = 'rgb(0, 206, 230)';

const DEFAULT_TREEMAP_SERIES = {
  type: 'treemap',
  layoutAlgorithm: 'strip',
  layoutStartingDirection: 'horizontal',
  clip: false,
  color: DEFAULT_TREEMAP_SERIES_COLOR,
  dataLabels: {
    style: {
      textOutline: 'none',
    },
  },
};

const DEFAULT_TREEMAP_OPTIONS: HighchartsOptionsInternal = {
  title: { text: null },
  chart: {
    type: 'treemap',
    spacing: [20, 20, 20, 20],
    alignTicks: false,
    polar: false,
    animation: {
      duration: 300,
    },
  },
  series: [],
};

/**
 * Builds the Highcharts options of a treemap chart: one treemap series, named after the first
 * measure, with its points and levels, plus the tooltip.
 *
 * @param chartData - The categorical chart data.
 * @param dataOptions - The categorical data options.
 * @param designOptions - The treemap design options, for the levels and the tooltip.
 * @param translate - Translation function for the tooltip labels.
 * @param themeSettings - The theme, for the palette and the label font. Optional.
 * @returns The Highcharts options of the chart.
 */
export function prepareTreemapOptions(
  chartData: CategoricalChartData,
  dataOptions: CategoricalChartDataOptionsInternal,
  designOptions: TreemapChartDesignOptions,
  translate: TFunction,
  themeSettings?: CompleteThemeSettingsInternal,
): HighchartsOptionsInternal {
  return {
    ...DEFAULT_TREEMAP_OPTIONS,
    series: [
      {
        ...DEFAULT_TREEMAP_SERIES,
        name: dataOptions.y[0] ? getDataOptionTitle(dataOptions.y[0]) : '',
        data: prepareTreemapDataItems(chartData, dataOptions, themeSettings),
        levels: prepareTreemapLevels(dataOptions, designOptions, themeSettings),
      },
    ],
    tooltip: getTreemapTooltipSettings(dataOptions, designOptions, translate),
  };
}
