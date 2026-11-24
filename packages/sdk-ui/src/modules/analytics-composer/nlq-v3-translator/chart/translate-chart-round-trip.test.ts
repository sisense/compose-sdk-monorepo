import { getWidgetMetadata } from '@/domains/widgets/built-in-widgets/get-widget-metadata';

import {
  MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
  MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
} from '../../__mocks__/mock-data-sources.js';
import { getSuccessData } from '../shared/utils/translation-helpers.js';
import type { ChartJSON, FunctionCall } from '../types.js';
import { translateChartFromJSON } from './translate-chart-from-json.js';
import { translateChartToJSON } from './translate-chart-to-json.js';

const context = {
  dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
  tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
};

const REVENUE: FunctionCall = {
  function: 'measureFactory.sum',
  args: ['DM.Commerce.Revenue', 'Revenue'],
};
const COST: FunctionCall = { function: 'measureFactory.sum', args: ['DM.Commerce.Cost', 'Cost'] };
const YEARS = 'DM.Commerce.Date.Years';
const CATEGORY = 'DM.Category.Category';
const GENDER = 'DM.Commerce.Gender';
const COUNTRY = 'DM.Country.Country';

/**
 * A chart JSON. `dataOptions` is typed as the input contract declares it, so a fixture that does
 * not meet it fails type-check instead of being cast past it.
 */
const chartJson = (
  chartType: string,
  dataOptions: ChartJSON['dataOptions'],
  styleOptions?: ChartJSON['styleOptions'],
): ChartJSON => ({ chartType, dataOptions, ...(styleOptions && { styleOptions }) });

/** A cartesian chart JSON, as the model writes it: without the empty `breakBy`. */
const cartesian = (chartType: string) =>
  chartJson(chartType, { category: [YEARS], value: [REVENUE] });

/** A categorical chart JSON. */
const categorical = (chartType: string) =>
  chartJson(chartType, { category: [CATEGORY], value: [REVENUE] });

/** One chart JSON per built-in chart type. */
const CHART_JSON_BY_TYPE: Readonly<Record<string, ChartJSON>> = {
  line: cartesian('line'),
  area: cartesian('area'),
  bar: cartesian('bar'),
  column: cartesian('column'),
  polar: cartesian('polar'),
  streamgraph: cartesian('streamgraph'),
  arearange: cartesian('arearange'),
  pie: categorical('pie'),
  funnel: categorical('funnel'),
  treemap: categorical('treemap'),
  sunburst: categorical('sunburst'),
  sankey: chartJson('sankey', { category: [GENDER, CATEGORY], value: REVENUE }),
  scatter: chartJson('scatter', {
    x: CATEGORY,
    y: REVENUE,
    breakByColor: GENDER,
    size: COST,
  }),
  table: chartJson('table', { columns: [CATEGORY, REVENUE] }),
  indicator: chartJson('indicator', { value: [REVENUE], secondary: [COST] }),
  kpi: chartJson('kpi', {
    value: REVENUE,
    category: YEARS,
    comparison: { type: 'previous-period' },
  }),
  boxplot: chartJson(
    'boxplot',
    { category: [CATEGORY], value: ['DM.Commerce.Cost'] },
    { subtype: 'boxplot/iqr' },
  ),
  areamap: chartJson('areamap', { geo: [COUNTRY], color: [REVENUE] }),
  scattermap: chartJson('scattermap', { geo: [COUNTRY], size: REVENUE, colorBy: COST }),
  'calendar-heatmap': chartJson('calendar-heatmap', {
    date: 'DM.Commerce.Date.Days',
    value: REVENUE,
  }),
};

/** The chart types of the built-in widget metadata: the types the translator accepts. */
const BUILT_IN_CHART_TYPES = getWidgetMetadata()
  .filter(({ widgetType }) => widgetType === 'chart')
  .map(({ chartType }) => chartType as string);

describe('chart JSON round trip', () => {
  it('covers every built-in chart type', () => {
    expect(Object.keys(CHART_JSON_BY_TYPE).sort()).toEqual([...BUILT_IN_CHART_TYPES].sort());
  });

  it.each(BUILT_IN_CHART_TYPES)('fromJSON(toJSON(props)) returns the props: %s', (chartType) => {
    const props = getSuccessData(
      translateChartFromJSON({ data: CHART_JSON_BY_TYPE[chartType], context }),
    );

    const json = getSuccessData(translateChartToJSON(props));
    const reverseProps = getSuccessData(translateChartFromJSON({ data: json, context }));

    expect(reverseProps).toEqual(props);
  });

  it.each(BUILT_IN_CHART_TYPES)('keeps toJSON stable across the round trip: %s', (chartType) => {
    const props = getSuccessData(
      translateChartFromJSON({ data: CHART_JSON_BY_TYPE[chartType], context }),
    );
    const json = getSuccessData(translateChartToJSON(props));
    const reverseProps = getSuccessData(translateChartFromJSON({ data: json, context }));

    expect(getSuccessData(translateChartToJSON(reverseProps))).toEqual(json);
  });
});
