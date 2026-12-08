import isNumber from 'lodash-es/isNumber';

import type { IndicatorChartDataOptions, ThemeSettings } from '../../../../../../../types';
import type { IndicatorChartData } from '../../../../../core/chart-data/types';
import type {
  IndicatorStyleType,
  NumericIndicatorSubType,
} from '../../../../../core/chart-options-processor/translations/design-options';
import type { LegacyIndicatorChartOptions } from '../types';
import {
  defaultGaugeOptions,
  defaultNumericBarOptions,
  defaultNumericSimpleOptions,
} from './default-options.js';
import { legacyOptionsToThemeSettingsDictionary } from './legacy-chart-options-to-theme-settings-dictionary';
import { overrideWithThemeSettings } from './override-with-theme-settings';
import { getValueColorOptions, overrideWithValueColor } from './override-with-value-color';

/** The data and theme an indicator's drawing options are derived from. */
export type ChartRenderingOptions = {
  chartData: IndicatorChartData;
  dataOptions: IndicatorChartDataOptions;
  themeSettings?: ThemeSettings;
};

/**
 * The indicator type to build drawing options for, and whether the ticker view is forced. A gauge
 * can also set the ticker bar height.
 */
export type IndicatorTypeOptions =
  | {
      type: Exclude<IndicatorStyleType, 'numeric'>;
      forceTickerView: boolean;
      tickerBarHeight?: number;
    }
  | {
      type: 'numeric';
      numericSubtype?: NumericIndicatorSubType;
      forceTickerView: boolean;
    };

/**
 * Builds the drawing options of the legacy indicator renderer: the defaults of the indicator type,
 * overridden by the theme settings and by the color of the value measure.
 *
 * @param typeOptions - The indicator type and its ticker view settings.
 * @param chartRenderingOptions - The chart data, data options and theme settings.
 * @returns The drawing options for the indicator type.
 */
export const createIndicatorLegacyChartOptions = (
  typeOptions: IndicatorTypeOptions,
  chartRenderingOptions: ChartRenderingOptions,
): LegacyIndicatorChartOptions => {
  const { chartData, dataOptions, themeSettings } = chartRenderingOptions;
  const { type } = typeOptions;
  let legacyChartOptions: LegacyIndicatorChartOptions;
  switch (type) {
    case 'gauge':
      legacyChartOptions = defaultGaugeOptions;
      break;
    case 'numeric':
      if (typeOptions.numericSubtype === 'numericBar') {
        legacyChartOptions = defaultNumericBarOptions;
      } else {
        legacyChartOptions = defaultNumericSimpleOptions;
      }
      break;
    default:
      legacyChartOptions = defaultNumericSimpleOptions;
  }
  if (themeSettings) {
    legacyChartOptions = overrideWithThemeSettings(
      themeSettings,
      legacyOptionsToThemeSettingsDictionary,
      legacyChartOptions,
    );
  }

  const customColorOptions = getValueColorOptions(dataOptions, chartData.colorConditionValues);
  if (customColorOptions && chartData.value && isNumber(chartData.value)) {
    legacyChartOptions = overrideWithValueColor(
      customColorOptions,
      chartData.value,
      legacyChartOptions,
    );
  }
  return {
    ...legacyChartOptions,
    forceTickerView: typeOptions.forceTickerView,
    ...(typeOptions.type === 'gauge' && typeOptions.tickerBarHeight
      ? { tickerBarHeight: typeOptions.tickerBarHeight }
      : null),
  };
};
