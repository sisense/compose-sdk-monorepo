import { measureFactory } from '@sisense/sdk-data';
import uniqueId from 'lodash-es/uniqueId';
import { merge } from 'ts-deepmerge';

import * as DM from '@/__test-helpers__/sample-ecommerce';
import type { HighchartsPoint } from '@/types';

import type {
  BoxplotChartDataOptionsInternal,
  CalendarHeatmapChartDataOptionsInternal,
  CartesianChartDataOptionsInternal,
  CategoricalChartDataOptionsInternal,
  RangeChartDataOptionsInternal,
  ScatterChartDataOptionsInternal,
  StyledColumn,
  StyledMeasureColumn,
} from '../chart-data-options/types';
import { createFormatter, getDataPoint } from './data-points';

/** A Highcharts point with every field, at any depth, optional. */
type PointMock<T> = {
  [K in keyof T]?: T[K] extends object ? PointMock<T[K]> : T[K];
};

const createPointMock = (chartType: string, point: PointMock<HighchartsPoint>) => {
  return merge(
    {
      series: {
        chart: {
          options: {
            chart: {
              type: chartType,
            },
          },
        },
      },
      options: {
        custom: {},
      },
    },
    point,
  ) as HighchartsPoint;
};

const createDataOptionMock = (isMeasure?: boolean) => {
  const base = { testId: uniqueId() };

  if (isMeasure) {
    return {
      ...base,
      column: {
        name: 'some measure name',
        aggregation: 'sum',
      },
    } as StyledMeasureColumn;
  }
  return {
    ...base,
    column: {
      name: 'some attribute name',
      type: 'attribute',
    },
  } as StyledColumn;
};

describe('getDataPoint', () => {
  it('should prepare scatter data point with valid entries', () => {
    const rawPoint = createPointMock('scatter', {
      custom: {
        maskedX: '1',
        maskedY: '2',
        maskedBreakByPoint: '3',
        maskedBreakByColor: '4',
        maskedSize: '5',
        rawValue: '6',
      },
    });
    const dataOptions = {
      x: createDataOptionMock(),
      y: createDataOptionMock(),
      breakByPoint: createDataOptionMock(),
      breakByColor: createDataOptionMock(),
      size: createDataOptionMock(true),
    } as ScatterChartDataOptionsInternal;

    const { entries } = getDataPoint(rawPoint, dataOptions);

    expect(entries).toMatchObject({
      x: {
        value: '1',
        dataOption: dataOptions.x,
      },
      y: {
        value: '2',
        dataOption: dataOptions.y,
      },
      breakByPoint: {
        value: '3',
        dataOption: dataOptions.breakByPoint,
      },
      breakByColor: {
        value: '4',
        dataOption: dataOptions.breakByColor,
      },
      size: {
        value: '5',
        dataOption: dataOptions.size,
      },
    });
  });

  it('should prepare funnel data point with valid entries', () => {
    const rawPoint = createPointMock('funnel', {
      custom: {
        xValue: [1],
        rawValue: 2,
      },
    });
    const dataOptions = {
      breakBy: [createDataOptionMock()],
      y: [createDataOptionMock(true)],
    } as unknown as CategoricalChartDataOptionsInternal;

    const { entries } = getDataPoint(rawPoint, dataOptions);

    expect(entries).toMatchObject({
      category: [
        {
          value: 1,
          dataOption: dataOptions.breakBy[0],
        },
      ],
      value: [
        {
          value: 2,
          dataOption: dataOptions.y[0],
        },
      ],
    });
  });

  it('should prepare pie data point with valid entries', () => {
    const rawPoint = createPointMock('pie', {
      custom: {
        xValue: [1],
        rawValue: 2,
      },
    });
    const dataOptions = {
      breakBy: [createDataOptionMock()],
      y: [createDataOptionMock(true)],
    } as unknown as CategoricalChartDataOptionsInternal;

    const { entries } = getDataPoint(rawPoint, dataOptions);

    expect(entries).toMatchObject({
      category: [
        {
          value: 1,
          dataOption: dataOptions.breakBy[0],
        },
      ],
      value: [
        {
          value: 2,
          dataOption: dataOptions.y[0],
        },
      ],
    });
  });

  it('should prepare treemap/sunburst data point with valid entries', () => {
    const rawPoint = createPointMock('treemap', {
      custom: {
        rawValues: [1],
      },
      value: 2,
      options: {
        custom: {
          level: 1,
        },
      },
    });
    const dataOptions = {
      breakBy: [createDataOptionMock()],
      y: [createDataOptionMock(true)],
    } as unknown as CategoricalChartDataOptionsInternal;

    const { entries } = getDataPoint(rawPoint, dataOptions);

    expect(entries).toMatchObject({
      category: [
        {
          value: 1,
          dataOption: dataOptions.breakBy[0],
        },
      ],
      value: [
        {
          value: 2,
          dataOption: dataOptions.y[0],
        },
      ],
    });
  });

  it('should prepare boxplot data point with valid entries', () => {
    const rawPoint = createPointMock('boxplot', {
      options: {
        q1: 1,
        median: 2,
        q3: 3,
        low: 4,
        high: 5,
      },
      custom: {
        xValue: [6],
      },
    });
    const dataOptions = {
      category: createDataOptionMock(),
      boxMin: createDataOptionMock(true),
      boxMedian: createDataOptionMock(true),
      boxMax: createDataOptionMock(true),
      whiskerMin: createDataOptionMock(true),
      whiskerMax: createDataOptionMock(true),
    } as BoxplotChartDataOptionsInternal;

    const { entries } = getDataPoint(rawPoint, dataOptions);

    expect(entries).toMatchObject({
      category: [
        {
          value: 6,
          dataOption: dataOptions.category,
        },
      ],
      value: [
        {
          value: 1,
          dataOption: dataOptions.boxMin,
        },
        {
          value: 2,
          dataOption: dataOptions.boxMedian,
        },
        {
          value: 3,
          dataOption: dataOptions.boxMax,
        },
        {
          value: 4,
          dataOption: dataOptions.whiskerMin,
        },
        {
          value: 5,
          dataOption: dataOptions.whiskerMax,
        },
      ],
    });
  });

  it('should prepare arearange data point with valid entries', () => {
    const rawPoint = createPointMock('arearange', {
      custom: {
        xValue: [1],
      },
      options: {
        low: 2,
        high: 3,
      },
      series: {
        index: 0,
        options: {
          custom: {
            rawValue: [4],
          },
        },
      },
    });
    const dataOptions = {
      x: [createDataOptionMock()],
      rangeValues: [[createDataOptionMock(true), createDataOptionMock(true)]],
      breakBy: [createDataOptionMock()],
    } as unknown as RangeChartDataOptionsInternal;

    const { entries } = getDataPoint(rawPoint, dataOptions);

    expect(entries).toMatchObject({
      category: [
        {
          value: 1,
          dataOption: dataOptions.x[0],
        },
      ],
      value: [
        {
          value: 2,
          dataOption: dataOptions.rangeValues[0][0],
        },
        {
          value: 3,
          dataOption: dataOptions.rangeValues[0][1],
        },
      ],
      breakBy: [
        {
          value: 4,
          dataOption: dataOptions.breakBy[0],
        },
      ],
    });
  });

  it('should prepare cartesian data point with valid entries', () => {
    const rawPoint = createPointMock('column', {
      custom: {
        rawValue: 2,
        xValue: [1],
      },
      series: {
        index: 0,
        options: {
          custom: {
            rawValue: [3],
          },
        },
      },
    });
    const dataOptions: CartesianChartDataOptionsInternal = {
      x: [{ column: DM.Category.Category }],
      y: [{ column: measureFactory.sum(DM.Commerce.Revenue) }],
      breakBy: [{ column: DM.Commerce.AgeRange }],
    };

    const { entries } = getDataPoint(rawPoint, dataOptions);

    expect(entries).toMatchObject({
      category: [
        {
          value: 1,
          dataOption: dataOptions.x[0],
        },
      ],
      value: [
        {
          value: 2,
          dataOption: dataOptions.y[0],
        },
      ],
      breakBy: [
        {
          value: 3,
          dataOption: dataOptions.breakBy[0],
        },
      ],
    });
  });

  it('leaves out the category entry of a cartesian point without xValue', () => {
    const rawPoint = createPointMock('column', {
      custom: {
        rawValue: 2,
      },
      series: {
        index: 0,
        options: {
          custom: {
            rawValue: [3],
          },
        },
      },
    });
    const dataOptions: CartesianChartDataOptionsInternal = {
      x: [{ column: DM.Category.Category }],
      y: [{ column: measureFactory.sum(DM.Commerce.Revenue) }],
      breakBy: [{ column: DM.Commerce.AgeRange }],
    };

    const { entries } = getDataPoint(rawPoint, dataOptions);

    expect(entries).toMatchObject({ category: [] });
    expect(entries).toHaveProperty('value.length', 1);
    expect(entries).toHaveProperty('breakBy.length', 1);
  });

  it('leaves out the breakByColor entry of a scatter point without a masked break by color', () => {
    const rawPoint = createPointMock('scatter', {
      custom: {
        maskedX: '1',
        maskedY: '2',
        rawValue: '6',
      },
    });
    const dataOptions: ScatterChartDataOptionsInternal = {
      x: { column: DM.Commerce.Quantity },
      y: { column: DM.Commerce.Revenue },
      breakByColor: { column: DM.Commerce.AgeRange },
    };

    const { entries } = getDataPoint(rawPoint, dataOptions);

    expect(entries).not.toHaveProperty('breakByColor');
    expect(entries).toMatchObject({ x: { value: '1' }, y: { value: '2' } });
  });

  it('gives a treemap parent category entry a string display value', () => {
    const rawPoint = createPointMock('treemap', {
      custom: {
        rawValues: [1],
      },
      value: 2,
      options: {
        custom: {
          level: 1,
        },
      },
    });
    const dataOptions: CategoricalChartDataOptionsInternal = {
      breakBy: [{ column: DM.Category.Category }],
      y: [{ column: measureFactory.sum(DM.Commerce.Revenue) }],
    };

    const { entries } = getDataPoint(rawPoint, dataOptions);

    expect(entries).toMatchObject({ category: [{ value: 1, displayValue: '1' }] });
  });

  it('gives a boxplot box without a category option empty category and outliers lists', () => {
    const rawPoint = createPointMock('boxplot', {
      options: {
        q1: 1,
        median: 2,
        q3: 3,
      },
      custom: {},
    });
    const dataOptions: BoxplotChartDataOptionsInternal = {
      valueTitle: 'Revenue',
      boxMin: { column: measureFactory.sum(DM.Commerce.Revenue, 'Box Min') },
      boxMedian: { column: measureFactory.sum(DM.Commerce.Revenue, 'Box Median') },
      boxMax: { column: measureFactory.sum(DM.Commerce.Revenue, 'Box Max') },
    };

    const { entries } = getDataPoint(rawPoint, dataOptions);

    expect(entries).toMatchObject({ category: [], outliers: [] });
    expect(entries).toHaveProperty('value.length', 3);
  });

  it('keeps the entry of a boxplot outlier point in value and gives it empty outliers', () => {
    const rawPoint = createPointMock('boxplot', {
      options: {
        y: 7,
      },
      custom: {
        xValue: [6],
      },
      series: {
        type: 'scatter',
      },
    });
    const dataOptions: BoxplotChartDataOptionsInternal = {
      valueTitle: 'Revenue',
      category: { column: DM.Category.Category },
      outliers: { column: measureFactory.sum(DM.Commerce.Revenue, 'Outliers') },
    };

    const { entries } = getDataPoint(rawPoint, dataOptions);

    expect(entries).toMatchObject({
      category: [{ value: 6, dataOption: dataOptions.category }],
      value: [{ value: 7, dataOption: dataOptions.outliers }],
      outliers: [],
    });
  });

  describe('leaves out an entry whose value is missing', () => {
    const revenue = (title: string): StyledMeasureColumn => ({
      column: measureFactory.sum(DM.Commerce.Revenue, title),
    });

    it('cartesian: the breakBy entry of a series without a raw value', () => {
      const rawPoint = createPointMock('column', {
        custom: { rawValue: 2, xValue: [1] },
        series: { index: 0, options: { custom: {} } },
      });
      const dataOptions: CartesianChartDataOptionsInternal = {
        x: [{ column: DM.Category.Category }],
        y: [revenue('Revenue')],
        breakBy: [{ column: DM.Commerce.AgeRange }],
      };

      const { entries } = getDataPoint(rawPoint, dataOptions);

      expect(entries).toMatchObject({
        category: [{ value: 1 }],
        value: [{ value: 2 }],
        breakBy: [],
      });
    });

    it('range: the category, a missing bound and the breakBy entry', () => {
      const rawPoint = createPointMock('arearange', {
        custom: {},
        options: { high: 3 },
        series: { index: 0, options: { custom: {} } },
      });
      const dataOptions: RangeChartDataOptionsInternal = {
        x: [{ column: DM.Category.Category }],
        y: [],
        breakBy: [{ column: DM.Commerce.AgeRange }],
        rangeValues: [[revenue('Lower'), revenue('Upper')]],
        seriesValues: [],
      };

      const { entries } = getDataPoint(rawPoint, dataOptions);

      expect(entries).toEqual({
        category: [],
        value: [expect.objectContaining({ value: 3, dataOption: dataOptions.rangeValues[0][1] })],
        breakBy: [],
      });
    });

    it.each(['funnel', 'pie'])('%s: the category entry of a point without xValue', (chartType) => {
      const rawPoint = createPointMock(chartType, {
        custom: { rawValue: 2 },
        series: { index: 0 },
        options: { custom: { number1: 2 } },
      });
      const dataOptions: CategoricalChartDataOptionsInternal = {
        breakBy: [{ column: DM.Category.Category }],
        y: [revenue('Revenue')],
      };

      const { entries } = getDataPoint(rawPoint, dataOptions);

      expect(entries).toMatchObject({ category: [], value: [{ value: 2 }] });
    });

    it('treemap: the category and value entries of a parent without raw values or a value', () => {
      const rawPoint = createPointMock('treemap', {
        custom: {},
        series: { index: 0 },
        options: { custom: { level: 1, levelsCount: 2 } },
      });
      const dataOptions: CategoricalChartDataOptionsInternal = {
        breakBy: [{ column: DM.Category.Category }, { column: DM.Commerce.AgeRange }],
        y: [revenue('Revenue')],
      };

      const { entries } = getDataPoint(rawPoint, dataOptions);

      expect(entries).toEqual({ category: [], value: [] });
    });

    it('treemap: the category entry of a leaf without xValue', () => {
      const rawPoint = createPointMock('treemap', {
        custom: { rawValue: 2 },
        series: { index: 0 },
        options: { custom: { level: 1, levelsCount: 1 } },
      });
      const dataOptions: CategoricalChartDataOptionsInternal = {
        breakBy: [{ column: DM.Category.Category }],
        y: [revenue('Revenue')],
      };

      const { entries } = getDataPoint(rawPoint, dataOptions);

      expect(entries).toMatchObject({ category: [], value: [{ value: 2 }] });
    });

    it('boxplot: a missing quartile and the category entry of a box without xValue', () => {
      const rawPoint = createPointMock('boxplot', {
        options: { q1: 1, q3: 3, low: 0, high: 4 },
        custom: {},
      });
      const dataOptions: BoxplotChartDataOptionsInternal = {
        valueTitle: 'Revenue',
        category: { column: DM.Category.Category },
        boxMin: revenue('Box Min'),
        boxMedian: revenue('Box Median'),
        boxMax: revenue('Box Max'),
        whiskerMin: revenue('Whisker Min'),
        whiskerMax: revenue('Whisker Max'),
      };

      const { entries } = getDataPoint(rawPoint, dataOptions);

      expect(entries).toMatchObject({
        category: [],
        value: [
          { value: 1, dataOption: dataOptions.boxMin },
          { value: 3, dataOption: dataOptions.boxMax },
          { value: 0, dataOption: dataOptions.whiskerMin },
          { value: 4, dataOption: dataOptions.whiskerMax },
        ],
        outliers: [],
      });
    });

    it('boxplot: the value entry of an outlier point without y', () => {
      const rawPoint = createPointMock('boxplot', {
        options: {},
        custom: { xValue: [6] },
        series: { type: 'scatter' },
      });
      const dataOptions: BoxplotChartDataOptionsInternal = {
        valueTitle: 'Revenue',
        category: { column: DM.Category.Category },
        outliers: { column: measureFactory.sum(DM.Commerce.Revenue, 'Outliers') },
      };

      const { entries } = getDataPoint(rawPoint, dataOptions);

      expect(entries).toMatchObject({ category: [{ value: 6 }], value: [], outliers: [] });
    });

    it('scatter: the x, y, breakByPoint and size entries without masked values', () => {
      const rawPoint = createPointMock('scatter', {
        custom: { maskedBreakByColor: '4' },
      });
      const dataOptions: ScatterChartDataOptionsInternal = {
        x: { column: DM.Commerce.Quantity },
        y: { column: DM.Commerce.Revenue },
        breakByPoint: { column: DM.Category.Category },
        breakByColor: { column: DM.Commerce.AgeRange },
        size: revenue('Size'),
      };

      const { entries } = getDataPoint(rawPoint, dataOptions);

      expect(entries).toEqual({ breakByColor: expect.objectContaining({ value: '4' }) });
    });
  });

  it('should prepare calendar heatmap data point with valid entries', () => {
    const testDate = new Date('2023-01-15T00:00:00.000Z');
    const rawPoint = createPointMock('heatmap', {
      options: {
        name: 'test-point',
        custom: {},
        date: testDate.getTime(),
        dateString: '2023-01-15',
        value: 1500,
      },
    });
    const dataOptions = {
      date: createDataOptionMock(),
      value: createDataOptionMock(true),
    } as CalendarHeatmapChartDataOptionsInternal;

    const { entries } = getDataPoint(rawPoint, dataOptions);

    expect(entries).toMatchObject({
      date: {
        value: '2023-01-15',
        dataOption: dataOptions.date,
      },
      value: {
        value: 1500,
        dataOption: dataOptions.value,
      },
    });
  });

  it('should prepare calendar heatmap data point without value when value is not provided', () => {
    const testDate = new Date('2023-01-15T00:00:00.000Z');
    const rawPoint = createPointMock('heatmap', {
      options: {
        name: 'test-point',
        custom: {},
        date: testDate.getTime(),
        dateString: '2023-01-15',
        value: undefined,
      },
    });
    const dataOptions = {
      date: createDataOptionMock(),
      value: createDataOptionMock(true),
    } as CalendarHeatmapChartDataOptionsInternal;

    const { entries } = getDataPoint(rawPoint, dataOptions);

    expect(entries).toMatchObject({
      date: {
        value: '2023-01-15',
        dataOption: dataOptions.date,
      },
      value: undefined,
    });
  });

  it('should prepare calendar heatmap data point without value option', () => {
    const testDate = new Date('2023-01-15T00:00:00.000Z');
    const rawPoint = createPointMock('heatmap', {
      options: {
        name: 'test-point',
        custom: {},
        date: testDate.getTime(),
        dateString: '2023-01-15',
        value: 1500,
      },
    });
    const dataOptions = {
      date: createDataOptionMock(),
    } as CalendarHeatmapChartDataOptionsInternal;

    const { entries } = getDataPoint(rawPoint, dataOptions);

    expect(entries).toMatchObject({
      date: {
        value: '2023-01-15',
        dataOption: dataOptions.date,
      },
      value: undefined,
    });
  });
});

describe('createFormatter', () => {
  const dateDataOption = {
    column: { name: 'Date', type: 'datetime', granularity: 'Days' },
    dateFormat: 'yyyy-MM-dd',
  } as StyledColumn;

  it('formats a timestamp, a Date and an ISO string of a datetime column the same way', () => {
    const format = createFormatter(dateDataOption);
    const date = new Date('2023-01-15T00:00:00.000Z');
    expect(format(date.getTime())).toBe('2023-01-15');
    expect(format(date)).toBe('2023-01-15');
    expect(format('2023-01-15T00:00:00')).toBe('2023-01-15');
  });

  it('returns an empty string for undefined', () => {
    expect(createFormatter(dateDataOption)(undefined)).toBe('');
  });
});
