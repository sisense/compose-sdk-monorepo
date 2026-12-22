import * as DM from '@/__test-helpers__/sample-ecommerce';

import { generateBoxplotValues } from './translate-boxplot-data-options';
import type { StyledColumn } from './types';

describe('generateBoxplotValues', () => {
  it('copies a sort direction of the target onto each box and whisker measure', () => {
    const target: StyledColumn = {
      column: DM.Commerce.Revenue,
      sortType: 'sortAsc',
      name: 'Revenue',
    };

    const { values } = generateBoxplotValues(target, 'iqr', false);

    expect(values).toHaveLength(6);
    values.forEach((value) => {
      expect(value).toMatchObject({ sortType: 'sortAsc', name: 'Revenue' });
    });
  });

  it('does not copy a pivot rows sort of the target onto the measures, only its other style', () => {
    const target: StyledColumn = {
      column: DM.Commerce.Revenue,
      sortType: { direction: 'sortDesc', by: { valuesIndex: 0 } },
      name: 'Revenue',
    };

    const { values, outliers } = generateBoxplotValues(target, 'iqr', true);

    expect(values).toHaveLength(6);
    values.forEach((value) => {
      expect(value).toMatchObject({ name: 'Revenue' });
      expect(value).not.toHaveProperty('sortType');
    });
    // The outliers attribute keeps the target's whole style, as before.
    expect(outliers).toMatchObject({
      sortType: { direction: 'sortDesc', by: { valuesIndex: 0 } },
      name: 'Revenue',
    });
  });
});
