import curry from 'lodash-es/curry.js';

import { loadDataBySingleQuery } from '../../../../helpers/data-loading.js';
import { isRendererReady } from '../../../../helpers/readiness.js';
import type { ChartBuilder } from '../../../../types.js';
import {
  createHighchartsBasedChartRenderer,
  isHighchartsBasedChartRendererProps,
} from '../../../highcharts-based-chart-renderer/highcharts-based-chart-renderer.js';
import { getCommonCartesianAlerts } from '../../helpers/alerts.js';
import { cartesianDataOptions } from '../../helpers/data-options.js';
import { getCartesianChartData } from '../../helpers/data.js';
import {
  isStackableStyleOptions,
  translateStackableStyleOptionsToDesignOptions,
} from '../helpers/design-options.js';
import { columnHighchartsOptionsBuilder } from './highcharts-options-builder.js';

export const columnChartBuilder: ChartBuilder<'column'> = {
  dataOptions: cartesianDataOptions,
  data: { loadData: loadDataBySingleQuery, getChartData: getCartesianChartData },
  designOptions: {
    translateStyleOptionsToDesignOptions: curry(translateStackableStyleOptionsToDesignOptions)(
      'column',
    ),
    isCorrectStyleOptions: isStackableStyleOptions,
  },
  renderer: {
    ChartRendererComponent: createHighchartsBasedChartRenderer({
      highchartsOptionsBuilder: columnHighchartsOptionsBuilder,
      getAlerts: getCommonCartesianAlerts,
    }),
    isCorrectRendererProps: isHighchartsBasedChartRendererProps,
    isReady: isRendererReady,
  },
};
