import type { TFunction } from '@sisense/sdk-common';

import { getDataOptionTitle } from '@/domains/visualizations/core/chart-data-options/utils';

import type {
  CompleteThemeSettingsInternal,
  UniformDataColorOptions,
} from '../../../../../../types';
import { getPaletteColor } from '../../../chart-data-options/coloring/utils';
import type { CategoricalChartDataOptionsInternal } from '../../../chart-data-options/types';
import type { CategoricalChartData } from '../../../chart-data/types';
import type { HighchartsOptionsInternal } from '../../chart-options-service';
import type { SunburstChartDesignOptions } from '../design-options';
import { getLegendSettings } from '../legend-section';
import type { HighchartsDataPointContext } from '../tooltip-utils';
import { getTreemapTooltipSettings } from '../treemap/treemap-tooltip';
import { prepareSunburstLevels } from './sunburst-levels';
import { prepareSunburstDataItems, SUNBURST_ROOT_PARENT_ID } from './sunburst-series';
import './sunburst.scss';

const DEFAULT_SUNBURST_SERIES = {
  type: 'sunburst',
  borderWidth: 0,
  dataLabels: {
    style: {
      textOutline: 'none',
    },
  },
};

const DEFAULT_SUNBURST_OPTIONS: HighchartsOptionsInternal = {
  title: { text: null },
  chart: {
    type: 'sunburst',
    spacing: [20, 20, 20, 20],
    alignTicks: false,
    polar: false,
    animation: {
      duration: 300,
    },
  },
  series: [],
  plotOptions: {
    series: {},
    sunburst: {
      events: {
        legendItemClick: function (e) {
          e.preventDefault();
        },
      },
    },
  },
};

/**
 * Prepares the series configuration for sunburst chart.
 */
export function prepareSunburstSeries(
  chartData: CategoricalChartData,
  dataOptions: CategoricalChartDataOptionsInternal,
  designOptions: SunburstChartDesignOptions,
  themeSettings?: CompleteThemeSettingsInternal,
  defaultNumberFormattingEnabled = true,
) {
  return [
    {
      ...DEFAULT_SUNBURST_SERIES,
      name: 'Root',
      data: prepareSunburstDataItems(chartData, dataOptions, themeSettings),
      levels: prepareSunburstLevels(
        chartData,
        dataOptions,
        designOptions,
        themeSettings,
        defaultNumberFormattingEnabled,
      ),
      showInLegend: false,
      // Disable turboThreshold: sunburst points are always object-shaped
      // ({ id, parent, value, ... }), which Highcharts rejects once a series
      // exceeds the threshold (error #12), rendering an empty chart. The node
      // count grows multiplicatively per category, so 4+ high-cardinality
      // categories easily crossed the old 2000 limit. 0 disables the check.
      turboThreshold: 0,
    },
    ...dataOptions.breakBy.map((column, index) => ({
      name: getDataOptionTitle(column),
      showInLegend: true,
      color:
        (column?.color as UniformDataColorOptions)?.color ||
        getPaletteColor(themeSettings?.palette.variantColors, index),
      data: [],
      states: {
        hover: {
          enabled: false,
        },
      },
    })),
  ];
}

/**
 * Prepares the tooltip configuration for sunburst chart.
 */
export function prepareSunburstTooltip(
  dataOptions: CategoricalChartDataOptionsInternal,
  designOptions: SunburstChartDesignOptions,
  translate: TFunction,
) {
  return getTreemapTooltipSettings(dataOptions, designOptions, translate, {
    displayTotalContribution: true,
    displayColorCircles: true,
    shouldSkip: (context: HighchartsDataPointContext) =>
      context.point.options?.id === SUNBURST_ROOT_PARENT_ID,
  });
}

export function prepareSunburstOptions(
  chartData: CategoricalChartData,
  dataOptions: CategoricalChartDataOptionsInternal,
  designOptions: SunburstChartDesignOptions,
  translate: TFunction,
  themeSettings?: CompleteThemeSettingsInternal,
): HighchartsOptionsInternal {
  return {
    ...DEFAULT_SUNBURST_OPTIONS,
    series: prepareSunburstSeries(chartData, dataOptions, designOptions, themeSettings),
    tooltip: prepareSunburstTooltip(dataOptions, designOptions, translate),
    legend: getLegendSettings(designOptions.legend),
  };
}
