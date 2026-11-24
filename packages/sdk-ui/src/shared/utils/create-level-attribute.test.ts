import {
  DateLevels,
  DimensionalCalculatedLevelAttribute,
  type DimensionalLevelAttribute,
  isDimensionalCalculatedLevelAttribute,
  isDimensionalLevelAttribute,
} from '@sisense/sdk-data';
import { describe, expect, it } from 'vitest';

import * as DM from '@/__test-helpers__/sample-ecommerce';

import { createLevelAttribute } from './create-level-attribute';

describe('createLevelAttribute', () => {
  it('rebuilds a date column at the new level, named after the column', () => {
    const years = DM.Commerce.Date.Years as DimensionalLevelAttribute;
    const result = createLevelAttribute(years, DateLevels.Days);

    expect(isDimensionalLevelAttribute(result)).toBe(true);
    expect(result.granularity).toBe(DateLevels.Days);
    expect(result.expression).toBe(years.expression);
    expect(result.name).toBe('Date');
    expect(result.getFormat()).toBe('yyyy-MM-dd');
  });

  it('keeps a datetime calculated dimension, with its name and formula, at the new level', () => {
    const context = { '[A1]': DM.Commerce.Date.Years };
    const cd = new DimensionalCalculatedLevelAttribute(
      'Plus month',
      'AddMonths([A1],[B2])',
      context,
      DateLevels.Years,
      'yyyy',
    );
    const result = createLevelAttribute(cd, DateLevels.Months);

    expect(isDimensionalCalculatedLevelAttribute(result)).toBe(true);
    expect(result.granularity).toBe(DateLevels.Months);
    expect(result.name).toBe('Plus month');
    expect(result.expression).toBe('AddMonths([A1],[B2])');
    expect((result as DimensionalCalculatedLevelAttribute).context).toBe(context);
    expect(result.getFormat()).toBe('yyyy-MM');
  });
});
