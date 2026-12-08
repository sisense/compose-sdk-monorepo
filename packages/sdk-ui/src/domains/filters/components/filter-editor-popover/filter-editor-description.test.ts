import { filterFactory, measureFactory } from '@sisense/sdk-data';

import * as DM from '@/__test-helpers__/sample-ecommerce';

import { formatRangeBound, getFilterEditorDescription } from './filter-editor-description.js';

describe('getFilterEditorDescription', () => {
  it('describes nothing without a filter', () => {
    expect(getFilterEditorDescription(null)).toBeNull();
  });

  it('describes nothing when every value is included', () => {
    expect(getFilterEditorDescription(filterFactory.members(DM.Commerce.AgeRange, []))).toBeNull();
  });

  it('describes nothing for a filter the editor does not support', () => {
    const customFilter = filterFactory.customFilter(DM.Commerce.AgeRange, { explicit: true });
    expect(getFilterEditorDescription(customFilter)).toBeNull();
  });

  it('counts the selected text members', () => {
    const filter = filterFactory.members(DM.Commerce.AgeRange, ['0-18', '19-24', '25-34', '35-44']);
    expect(getFilterEditorDescription(filter)).toEqual({ kind: 'selected', count: 4 });
  });

  it('counts the selected numeric members', () => {
    const filter = filterFactory.members(DM.Commerce.Revenue, ['0']);
    expect(getFilterEditorDescription(filter)).toEqual({ kind: 'selected', count: 1 });
  });

  it('describes nothing when only deactivated members are selected', () => {
    const filter = filterFactory.members(DM.Commerce.AgeRange, [], {
      deactivatedMembers: ['0-18'],
    });
    expect(getFilterEditorDescription(filter)).toBeNull();
  });

  it('reads a numeric From / To range back', () => {
    const filter = filterFactory.between(DM.Commerce.Revenue, 0, 4496232.59765625);
    expect(getFilterEditorDescription(filter)).toEqual({
      kind: 'range',
      from: 0,
      to: 4496232.59765625,
    });
  });

  it.each([
    [
      'exclude members',
      filterFactory.members(DM.Commerce.AgeRange, ['0-18'], { excludeMembers: true }),
    ],
    ['text condition', filterFactory.contains(DM.Commerce.AgeRange, '1')],
    ['numeric condition', filterFactory.greaterThan(DM.Commerce.Revenue, 0)],
    ['numeric From-only range', filterFactory.greaterThanOrEqual(DM.Commerce.Revenue, 0)],
    [
      'ranking',
      filterFactory.topRanking(DM.Commerce.AgeRange, measureFactory.sum(DM.Commerce.Revenue), 5),
    ],
  ])('describes a %s as a condition', (_, filter) => {
    expect(getFilterEditorDescription(filter)).toEqual({ kind: 'condition', isDatetime: false });
  });

  it('describes a date condition as a condition on a date field', () => {
    const filter = filterFactory.members(DM.Commerce.Date.Years, ['2013-01-01T00:00:00'], {
      excludeMembers: true,
    });
    expect(getFilterEditorDescription(filter)).toEqual({ kind: 'condition', isDatetime: true });
  });

  it.each([
    ['date members', filterFactory.members(DM.Commerce.Date.Years, ['2013-01-01T00:00:00'])],
    ['relative date', filterFactory.dateRelativeTo(DM.Commerce.Date.Months, 0, 1)],
    ['date range', filterFactory.dateRange(DM.Commerce.Date.Days, '2013-01-01', '2013-12-31')],
  ])('describes nothing for %s', (_, filter) => {
    expect(getFilterEditorDescription(filter)).toBeNull();
  });
});

describe('formatRangeBound', () => {
  it.each([
    [1234.5, 'en', '1,234.5'],
    [1.234, 'es-ES', '1,234'],
    [0.1, 'en', '0.1'],
    [0.30000000000000004, 'en', '0.30000000000000004'],
    [1e-21, 'en', '0.000000000000000000001'],
    [-0.000001, 'en', '-0.000001'],
    [0, 'en', '0'],
  ])('formats %d for %s as %s', (value, locale, expected) => {
    expect(formatRangeBound(value, locale)).toBe(expected);
  });
});
