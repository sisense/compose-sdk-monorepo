import { TranslatableError } from '../../../../../infra/translation/translatable-error';
import type {
  AreaStyleOptions,
  BoxplotStyleOptions,
  ChartStyleOptions,
  ChartType,
  FunnelStyleOptions,
  IndicatorStyleOptions,
  LineStyleOptions,
  PieStyleOptions,
  PolarStyleOptions,
  ScattermapStyleOptions,
  ScatterStyleOptions,
  SunburstStyleOptions,
  TreemapStyleOptions,
} from '../../../../../types';
import type {
  CartesianChartDataOptionsInternal,
  ChartDataOptionsInternal,
  ValueStyle,
} from '../../chart-data-options/types';
import type { ChartSubtype } from '../subtype-to-design-options';
import { chartSubtypeToDesignOptions } from '../subtype-to-design-options';
import type { DesignOptions } from '../translations/types';
import {
  getAreaChartDesignOptions,
  getBoxplotChartDesignOptions,
  getFunnelChartDesignOptions,
  getLineChartDesignOptions,
  getPieChartDesignOptions,
  getPolarChartDesignOptions,
  getScatterChartDesignOptions,
  getScattermapChartDesignOptions,
  getSunburstChartDesignOptions,
  getTreemapChartDesignOptions,
} from './translate-to-highcharts-options';
import { getIndicatorChartDesignOptions } from './translate-to-indicator-options';

/**
 * Legacy translator from chart style options to design options, for chart types that are not
 * restructured yet. It picks the per-chart-type translator, then overlays the design options of
 * the style options' `subtype` (`line/basic` when unset).
 *
 * @param chartType - The chart type; selects the translator.
 * @param styleOptions - The style options, already merged with the defaults.
 * @param dataOptions - The internal data options; a y column with `showOnRightAxis` enables the
 *   secondary y-axis for area and line charts.
 * @returns The design options of the chart.
 * @throws {@link TranslatableError} When the chart type is not supported by this translator.
 */
export const translateStyleOptionsToDesignOptions = (
  chartType: ChartType,
  styleOptions: ChartStyleOptions,
  dataOptions: ChartDataOptionsInternal,
): DesignOptions => {
  const hasY2Axis =
    'y' in dataOptions && Array.isArray(dataOptions.y)
      ? dataOptions.y.some((y) => (y as ValueStyle).showOnRightAxis)
      : false;

  let intermediateDesignOptions: DesignOptions;
  switch (chartType) {
    case 'area':
      intermediateDesignOptions = getAreaChartDesignOptions(
        styleOptions as AreaStyleOptions,
        dataOptions as CartesianChartDataOptionsInternal,
        hasY2Axis,
      );
      break;
    case 'arearange':
    case 'line':
      intermediateDesignOptions = getLineChartDesignOptions(
        styleOptions as LineStyleOptions,
        dataOptions as CartesianChartDataOptionsInternal,
        hasY2Axis,
      );
      break;
    case 'pie':
      intermediateDesignOptions = getPieChartDesignOptions(styleOptions as PieStyleOptions);
      break;
    case 'funnel':
      intermediateDesignOptions = getFunnelChartDesignOptions(styleOptions as FunnelStyleOptions);
      break;
    case 'treemap':
      intermediateDesignOptions = getTreemapChartDesignOptions(styleOptions as TreemapStyleOptions);
      break;
    case 'sunburst':
      intermediateDesignOptions = getSunburstChartDesignOptions(
        styleOptions as SunburstStyleOptions,
      );
      break;
    case 'polar':
      intermediateDesignOptions = getPolarChartDesignOptions(
        styleOptions as PolarStyleOptions,
        dataOptions as CartesianChartDataOptionsInternal,
      );
      break;
    case 'indicator':
      intermediateDesignOptions = getIndicatorChartDesignOptions(
        styleOptions as IndicatorStyleOptions,
      );
      break;
    case 'scatter':
      intermediateDesignOptions = getScatterChartDesignOptions(styleOptions as ScatterStyleOptions);
      break;
    case 'boxplot':
      intermediateDesignOptions = getBoxplotChartDesignOptions(styleOptions as BoxplotStyleOptions);
      break;
    case 'scattermap':
      intermediateDesignOptions = getScattermapChartDesignOptions(
        styleOptions as ScattermapStyleOptions,
      );
      break;
    default:
      throw new TranslatableError('errors.chartTypeNotSupported', { chartType });
  }

  const subtype =
    'subtype' in styleOptions && styleOptions.subtype ? styleOptions.subtype : 'line/basic';
  const subtypeOptions = chartSubtypeToDesignOptions[subtype as ChartSubtype];

  return {
    ...intermediateDesignOptions,
    ...subtypeOptions,
  };
};
