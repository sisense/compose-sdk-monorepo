import type { TFunction } from '@sisense/sdk-common';
import { DateLevels } from '@sisense/sdk-data';
import { describe, expect, it } from 'vitest';

import type { RangeChartDataOptionsInternal } from '../chart-data-options/types';
import { createDataTableFromData } from '../chart-data-processor/table-creators';
import { rangeData } from '../chart-data/range-data';
import { getRangeChartOptions } from './range-chart-options.js';
import { BaseDesignOptions } from './translations/base-design-options';
import type { LineChartDesignOptions } from './translations/design-options';

const designOptions: LineChartDesignOptions = {
  ...(BaseDesignOptions as unknown as LineChartDesignOptions),
  designPerSeries: {},
  line: { width: 2 },
};

const translate = ((key: string) => key) as unknown as TFunction;

const daysTable = createDataTableFromData({
  columns: [
    { name: 'Days', type: 'date' },
    { name: 'Lower', type: 'number' },
    { name: 'Upper', type: 'number' },
  ],
  rows: [
    ['2024-01-04', 10, 20],
    ['2024-01-05', 15, 25],
    ['2024-01-08', 12, 30],
  ],
});

const makeDataOptions = (continuous: boolean): RangeChartDataOptionsInternal => {
  // Both bounds of a range share a title: the range series are paired by name
  const lower = { column: { name: 'Lower', aggregation: 'sum', title: 'Range' } };
  const upper = { column: { name: 'Upper', aggregation: 'sum', title: 'Range' } };
  return {
    x: [
      {
        column: { name: 'Days', type: 'date' },
        continuous,
        granularity: DateLevels.Days,
        dateFormat: 'yyyy-MM-dd',
      },
    ],
    y: [lower, upper],
    breakBy: [],
    rangeValues: [[lower, upper]],
    seriesValues: [],
  };
};

const getOptions = (continuous: boolean) => {
  const dataOptions = makeDataOptions(continuous);
  return getRangeChartOptions(
    rangeData(dataOptions, daysTable),
    'arearange',
    designOptions,
    dataOptions,
    translate,
  ).options;
};

describe('getRangeChartOptions', () => {
  it('renders the ticks of a continuous date axis in UTC, like its data points', () => {
    expect(getOptions(true).time).toEqual({ useUTC: true });
  });

  it('leaves the time options of a non-continuous date axis unset', () => {
    expect(getOptions(false)).not.toHaveProperty('time');
  });
});
