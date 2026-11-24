import {
  createCalculatedAttribute,
  DateLevels,
  DimensionalCalculatedLevelAttribute,
  measureFactory,
} from '@sisense/sdk-data';
import { describe, expect, it } from 'vitest';

import * as DM from '@/__test-helpers__/sample-ecommerce';

import type { CartesianChartDataOptions } from '../../../..';
import { extractForecastMeasures, extractTrendMeasures } from './advanced-chart-options';

const revenue = measureFactory.sum(DM.Commerce.Revenue);

/** One category and one measure that asks for both a trend and a forecast. */
const dataOptionsWithCategory = (
  category: CartesianChartDataOptions['category'][number],
): CartesianChartDataOptions => ({
  category: [category],
  value: [{ column: revenue, trend: {}, forecast: {} }],
  breakBy: [],
});

describe('advanced analytics on a calculated dimension axis', () => {
  it('adds a trend and a forecast when the only category is a calculated dimension at a date level', () => {
    const leveled = new DimensionalCalculatedLevelAttribute(
      'Plus week',
      'AddDays([A1],7)',
      { '[A1]': DM.Commerce.Date.Days },
      DateLevels.Months,
    );
    const dataOptions = dataOptionsWithCategory({ column: leveled });

    expect(extractTrendMeasures(dataOptions)).toHaveLength(1);
    expect(extractForecastMeasures(dataOptions)).toHaveLength(1);
  });

  it('adds neither for a calculated dimension with no date level', () => {
    const plain = createCalculatedAttribute({
      type: 'calculated_dimension',
      title: 'Plus week',
      formula: 'AddDays([A1],7)',
      context: { '[A1]': { dim: '[Commerce.Date]', datatype: 'datetime' } },
      datatype: 'datetime',
    });
    const dataOptions = dataOptionsWithCategory({ column: plain });

    expect(extractTrendMeasures(dataOptions)).toHaveLength(0);
    expect(extractForecastMeasures(dataOptions)).toHaveLength(0);
  });
});
