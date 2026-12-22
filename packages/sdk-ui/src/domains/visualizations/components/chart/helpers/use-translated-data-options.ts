import type { ChartDataOptions, ChartType } from '@/types';

import { chartDataOptionsOf } from '../restructured-charts/chart-data-options-map.js';
import { isRestructuredChartType } from '../restructured-charts/utils.js';
import {
  type TranslateDataOptionsOptions,
  translateDataOptionsWith,
} from './translate-data-options.js';

/**
 * Translates the data options of a chart type known only at runtime.
 *
 * This is the entry point for a reader outside the chart's own render path — the query
 * definition, a widget export, the narrative query — which has a chart type and data options and
 * nothing else. It resolves the chart type's translation in `CHART_DATA_OPTIONS`, a table of pure
 * data-options translators that reaches no renderer, no chart body and no widget definition, and
 * falls back to the legacy translation for a chart type that has none.
 *
 * **Its module is separate from `translate-data-options.ts` on purpose**: that one is on the chart
 * render path, where the translation arrives from the chart's own definition, so the table must
 * not be reachable from it. Both end in the same `translateDataOptionsWith`, so the two routes
 * cannot answer differently for the same chart type.
 *
 * @param chartDataOptions - The chart's data options.
 * @param chartType - The chart type the data options belong to.
 * @param options - Forecast/trend routing and unique column names.
 * @returns The internal data options, the attributes, the measures and the column-name mapping.
 * @throws When the chart type's translation rejects the data options as not of its shape.
 */
export function getTranslatedDataOptions(
  chartDataOptions: ChartDataOptions,
  chartType: ChartType,
  options?: TranslateDataOptionsOptions,
) {
  const dataOptionsTranslation = isRestructuredChartType(chartType)
    ? chartDataOptionsOf(chartType)
    : undefined;
  return translateDataOptionsWith(dataOptionsTranslation, chartDataOptions, chartType, options);
}
