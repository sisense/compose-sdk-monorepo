/**
 * Characterization of `isDimensionAxisType`: what it answers for every built-in chart type and
 * every data options key that chart type holds, and for every key without a chart type.
 *
 * The answers are committed as a table rather than derived, so a change of the rule behind the
 * function shows up here as a diff of recorded answers. The function is exported to in-company
 * consumers, so its answers are a contract, not an implementation detail.
 *
 * Each recorded pair is the answer for a dimension-shaped value and for a measure-shaped one, so
 * the keys whose answer comes from the content (the mixed slots `x`, `y`, `breakByColor` and
 * `columns`) are told apart from the keys whose answer is fixed.
 */
import { getWidgetMetadata } from '@/domains/widgets/built-in-widgets/get-widget-metadata.js';
import { dataOptionsKeysOf } from '@/domains/widgets/widget-metadata/data-options-keys.js';

import type { DimensionItemJSON, MeasureItemJSON } from '../../types.js';
import { isDimensionAxisType } from './axis-type-detection.js';

/** A dimension-shaped axis value: a column, which no factory call can be. */
const DIMENSION_VALUE: DimensionItemJSON[] = ['DM.Commerce.Gender'];

/** A measure-shaped axis value: a measure factory call. */
const MEASURE_VALUE: MeasureItemJSON[] = [
  { function: 'measureFactory.sum', args: ['DM.Commerce.Cost'] },
];

/** The answers for a dimension-shaped value and for a measure-shaped one, in that order. */
type Answers = readonly [dimensionValue: boolean, measureValue: boolean];

/** What the function answers for each data options key of each built-in chart type. */
const BY_CHART_TYPE: Readonly<Record<string, Readonly<Record<string, Answers>>>> = {
  line: {
    category: [true, true],
    value: [false, false],
    breakBy: [true, true],
    seriesToColorMap: [true, false],
  },
  area: {
    category: [true, true],
    value: [false, false],
    breakBy: [true, true],
    seriesToColorMap: [true, false],
  },
  bar: {
    category: [true, true],
    value: [false, false],
    breakBy: [true, true],
    seriesToColorMap: [true, false],
  },
  column: {
    category: [true, true],
    value: [false, false],
    breakBy: [true, true],
    seriesToColorMap: [true, false],
  },
  polar: {
    category: [true, true],
    value: [false, false],
    breakBy: [true, true],
    seriesToColorMap: [true, false],
  },
  streamgraph: {
    category: [true, true],
    value: [false, false],
    breakBy: [true, true],
    seriesToColorMap: [true, false],
  },
  arearange: {
    category: [true, true],
    value: [false, false],
    breakBy: [true, true],
    seriesToColorMap: [true, false],
  },
  pie: {
    category: [true, true],
    value: [false, false],
    seriesToColorMap: [true, false],
  },
  funnel: {
    category: [true, true],
    value: [false, false],
    seriesToColorMap: [true, false],
  },
  treemap: {
    category: [true, true],
    value: [false, false],
    seriesToColorMap: [true, false],
  },
  sunburst: {
    category: [true, true],
    value: [false, false],
    seriesToColorMap: [true, false],
  },
  sankey: {
    category: [true, true],
    value: [false, false],
    seriesToColorMap: [true, false],
  },
  scatter: {
    // `x`, `y` and `breakByColor` accept items of either type: the content decides.
    x: [true, false],
    y: [true, false],
    breakByPoint: [true, true],
    breakByColor: [true, false],
    size: [false, false],
    seriesToColorMap: [true, false],
  },
  indicator: {
    value: [false, false],
    secondary: [false, false],
    min: [false, false],
    max: [false, false],
  },
  kpi: {
    value: [false, false],
    category: [true, true],
    valueMode: [true, false],
    comparison: [true, false],
  },
  boxplot: {
    category: [true, true],
    // A numeric attribute, not a measure: the box metrics are computed from its raw values.
    value: [true, true],
    // A setting, not an axis: no slot fixes what it holds, so its content decides.
    boxType: [true, false],
    outliersEnabled: [true, false],
    outliers: [false, false],
  },
  scattermap: {
    geo: [true, true],
    colorBy: [false, false],
    size: [false, false],
    // The slot takes a dimension or a measure: the content decides.
    details: [true, false],
  },
  areamap: {
    geo: [true, true],
    color: [false, false],
  },
  'calendar-heatmap': {
    date: [true, true],
    value: [false, false],
  },
  table: {
    // The table's one slot takes dimensions and measures together: the content decides.
    columns: [true, false],
  },
};

/** What the function answers for each key when no chart type is given. */
const WITHOUT_CHART_TYPE: Readonly<Record<string, Answers>> = {
  category: [true, true],
  // The box plot fills `value` with a numeric attribute and every other chart type with a
  // measure, so without a chart type the content decides.
  value: [true, false],
  breakBy: [true, true],
  breakByPoint: [true, true],
  breakByColor: [true, false],
  seriesToColorMap: [true, false],
  x: [true, false],
  y: [true, false],
  size: [false, false],
  secondary: [false, false],
  min: [false, false],
  max: [false, false],
  valueMode: [true, false],
  comparison: [true, false],
  boxType: [true, false],
  outliersEnabled: [true, false],
  outliers: [false, false],
  geo: [true, true],
  colorBy: [false, false],
  details: [true, false],
  color: [false, false],
  date: [true, true],
  columns: [true, false],
  rows: [true, true],
  values: [false, false],
};

/** The answers for one key, with and without a chart type. */
const answersOf = (axisKey: string, chartType?: string): Answers => [
  isDimensionAxisType(axisKey, DIMENSION_VALUE, chartType),
  isDimensionAxisType(axisKey, MEASURE_VALUE, chartType),
];

/** The data options keys of every built-in chart type, keyed by chart type. */
const keysByChartType = (): Readonly<Record<string, readonly string[]>> =>
  Object.fromEntries(
    getWidgetMetadata()
      .filter((widget) => widget.widgetType === 'chart' && widget.chartType !== undefined)
      .map((widget) => [
        widget.chartType as string,
        dataOptionsKeysOf(widget).map((key) => key.key),
      ]),
  );

describe('isDimensionAxisType characterization', () => {
  it('covers every built-in chart type, and every key each one holds', () => {
    const recorded = Object.fromEntries(
      Object.entries(BY_CHART_TYPE).map(([chartType, keys]) => [chartType, Object.keys(keys)]),
    );

    expect(recorded).toEqual(keysByChartType());
  });

  it.each(Object.keys(BY_CHART_TYPE))('answers as recorded for %s', (chartType) => {
    const answers = Object.fromEntries(
      Object.keys(BY_CHART_TYPE[chartType]).map((axisKey) => [
        axisKey,
        answersOf(axisKey, chartType),
      ]),
    );

    expect(answers).toEqual(BY_CHART_TYPE[chartType]);
  });

  it('answers as recorded without a chart type', () => {
    const answers = Object.fromEntries(
      Object.keys(WITHOUT_CHART_TYPE).map((axisKey) => [axisKey, answersOf(axisKey)]),
    );

    expect(answers).toEqual(WITHOUT_CHART_TYPE);
  });

  it('records every key of every chart type, and the pivot keys, without a chart type', () => {
    const chartKeys = Object.values(BY_CHART_TYPE).flatMap((keys) => Object.keys(keys));

    expect(Object.keys(WITHOUT_CHART_TYPE)).toEqual(
      expect.arrayContaining([...new Set(chartKeys)]),
    );
  });

  it('answers dimensions for an empty list of a key the content decides', () => {
    expect(isDimensionAxisType('x', [], 'scatter')).toBe(true);
    expect(isDimensionAxisType('columns', [])).toBe(true);
  });

  it('keeps the answer of a key the chart type does not hold', () => {
    expect(isDimensionAxisType('category', MEASURE_VALUE, 'indicator')).toBe(true);
    expect(isDimensionAxisType('size', DIMENSION_VALUE, 'line')).toBe(false);
  });
});
