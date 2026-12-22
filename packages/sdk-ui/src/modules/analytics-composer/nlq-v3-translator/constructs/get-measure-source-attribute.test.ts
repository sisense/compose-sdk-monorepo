import { describe, expect, it } from 'vitest';

import type { QueryElementItemJSON } from '../types.js';
import { getMeasureSourceAttribute } from './get-measure-source-attribute.js';

describe('getMeasureSourceAttribute', () => {
  it('names the attribute of a plain aggregation', () => {
    expect(
      getMeasureSourceAttribute({
        function: 'measureFactory.sum',
        args: ['DM.Commerce.Revenue', 'Total Revenue'],
      }),
    ).toBe('DM.Commerce.Revenue');
  });

  it('names the attribute of a styled aggregation', () => {
    expect(
      getMeasureSourceAttribute({
        column: {
          function: 'measureFactory.sum',
          args: ['DM.Commerce.Revenue', 'Total Revenue'],
        },
        sortType: 'sortDesc',
      }),
    ).toBe('DM.Commerce.Revenue');
  });

  it('names the attribute of an aggregate measure, whose aggregation type follows it', () => {
    expect(
      getMeasureSourceAttribute({
        function: 'measureFactory.aggregate',
        args: ['DM.Commerce.Cost', 'avg', 'Average Cost'],
      }),
    ).toBe('DM.Commerce.Cost');
  });

  it('names a text attribute counted by a measure, leaving the data-type check to the caller', () => {
    expect(
      getMeasureSourceAttribute({
        function: 'measureFactory.count',
        args: ['DM.Commerce.Country', 'Countries'],
      }),
    ).toBe('DM.Commerce.Country');
  });

  it('returns null for a custom formula', () => {
    expect(
      getMeasureSourceAttribute({
        function: 'measureFactory.customFormula',
        args: ['Margin', '[Revenue] - [Cost]', { Revenue: 'DM.Commerce.Revenue' }],
      }),
    ).toBeNull();
  });

  it('returns null for a constant', () => {
    expect(
      getMeasureSourceAttribute({
        function: 'measureFactory.constant',
        args: [42],
      }),
    ).toBeNull();
  });

  it('returns null when a nested call stands where the attribute would', () => {
    expect(
      getMeasureSourceAttribute({
        function: 'measureFactory.sum',
        args: [
          {
            function: 'attributeFactory.customFormula',
            args: ['Discounted', '[Revenue] * 0.9', { Revenue: 'DM.Commerce.Revenue' }],
          },
          'Discounted Revenue',
        ],
      }),
    ).toBeNull();
  });

  it('returns null for a dimension string', () => {
    expect(getMeasureSourceAttribute('DM.Commerce.Revenue')).toBeNull();
  });

  it('returns null for a styled dimension', () => {
    expect(
      getMeasureSourceAttribute({
        column: 'DM.Commerce.Gender',
        sortType: 'sortAsc',
      }),
    ).toBeNull();
  });

  it('returns null for a filter, whose schema also takes an attribute first', () => {
    expect(
      getMeasureSourceAttribute({
        function: 'filterFactory.equals',
        args: ['DM.Commerce.Country', 'USA'],
      }),
    ).toBeNull();
  });

  it('returns null for a function the translators do not know', () => {
    expect(
      getMeasureSourceAttribute({
        function: 'measureFactory.notAFunction',
        args: ['DM.Commerce.Revenue'],
      }),
    ).toBeNull();
  });

  it('returns null for a measure built over another measure', () => {
    expect(
      getMeasureSourceAttribute({
        function: 'measureFactory.yearToDateSum',
        args: [{ function: 'measureFactory.sum', args: ['DM.Commerce.Revenue'] }],
      }),
    ).toBeNull();
  });

  // A host reads this over model output, where a key may be there with the wrong shape.
  it.each([
    ['a function name that is not a string', { function: 42, args: ['DM.Commerce.Revenue'] }],
    ['an undefined function name', { function: undefined, args: ['DM.Commerce.Revenue'] }],
    ['args that are not a list', { function: 'measureFactory.sum', args: undefined }],
    [
      'a styled measure whose function name is not a string',
      { column: { function: 42, args: ['DM.Commerce.Revenue'] } },
    ],
    [
      'a styled measure with an undefined function name',
      { column: { function: undefined, args: ['DM.Commerce.Revenue'] } },
    ],
  ])('returns null, not a throw, for %s', (_label, item) => {
    expect(getMeasureSourceAttribute(item as unknown as QueryElementItemJSON)).toBeNull();
  });
});
