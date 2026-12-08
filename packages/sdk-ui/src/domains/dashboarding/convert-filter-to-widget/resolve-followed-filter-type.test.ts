import { describe, expect, it } from 'vitest';

import type { FilterWidgetFilterType } from '@/domains/widgets/components/filter-widget/types';

import {
  cascading,
  dateJaql,
  type FilterClause,
  numericJaql,
  regular,
  textJaql,
} from './__test-helpers__/filter-fixtures';
import { resolveFollowedFilterType } from './resolve-followed-filter-type';

const revenueRanking = {
  agg: 'sum',
  dim: '[Commerce.Revenue]',
  table: 'Commerce',
  column: 'Revenue',
  datatype: 'numeric',
};

const members = regular(textJaql({ members: ['Cell Phones', 'GPS Devices'] }));
const ranking = regular(
  textJaql({ top: 5, by: revenueRanking, rankingMessage: 'Top 5 by Revenue' }),
);

describe('resolveFollowedFilterType — a selection in a chart', () => {
  it.each(['condition', 'range', 'period', 'rank'] as FilterWidgetFilterType[])(
    'turns a %s dimension into a List for the members a selection wrote',
    (currentType) => {
      expect(resolveFollowedFilterType(currentType, members)).toEqual({ filterType: 'members' });
    },
  );

  it.each([undefined, 'members', 'calendar', 'chips'] as Array<FilterWidgetFilterType | undefined>)(
    'keeps the %s type, which shows the members as they are',
    (currentType) => {
      expect(resolveFollowedFilterType(currentType, members)).toBeNull();
    },
  );

  it('reads a filter in the stored form, which marks it as not cascading', () => {
    expect(resolveFollowedFilterType('condition', { ...members, isCascading: false })).toEqual({
      filterType: 'members',
    });
  });

  it('turns a Rank dimension into a List for an exclude filter too', () => {
    const exclude = regular(textJaql({ exclude: { members: ['Cell Phones'] } }));

    expect(resolveFollowedFilterType('rank', exclude)).toEqual({ filterType: 'members' });
  });

  it('follows a locked or primary filter, which it never rewrites', () => {
    const lockedPrimary = regular(textJaql({ members: ['Cell Phones'] }, { isPrimary: true }), {
      locked: true,
    });

    expect(resolveFollowedFilterType('condition', lockedPrimary)).toEqual({
      filterType: 'members',
    });
  });
});

describe('resolveFollowedFilterType — any other change', () => {
  it.each([
    ['a text condition', textJaql({ contains: 'phone' }), 'condition'],
    ['a relative date filter', dateJaql({ last: { count: 3, offset: 1 } }), 'condition'],
    [
      'a date range',
      dateJaql({ from: '2020-01-01', to: '2020-12-31' }, { level: 'days' }),
      'range',
    ],
    ['a numeric range', numericJaql({ from: 100, to: 500 }), 'range'],
  ] as Array<[string, ReturnType<typeof textJaql>, FilterWidgetFilterType]>)(
    'turns a List into the type of the conversion for %s',
    (_name, jaql, expected) => {
      expect(resolveFollowedFilterType('members', regular(jaql))).toEqual({ filterType: expected });
    },
  );

  it('turns a List into a Rank with the ranking measure', () => {
    expect(resolveFollowedFilterType('members', ranking)).toEqual({
      filterType: 'rank',
      rankBy: revenueRanking,
    });
  });

  it('turns a Condition into a Rank, which Condition cannot show', () => {
    expect(resolveFollowedFilterType('condition', ranking)).toEqual({
      filterType: 'rank',
      rankBy: revenueRanking,
    });
  });

  it.each([
    ['a Time Frame', 'period', dateJaql({ last: { count: 3, offset: 1 } })],
    ['a Condition', 'condition', dateJaql({ last: { count: 3, offset: 1 } })],
    ['a Range', 'range', dateJaql({ from: '2020-01-01', to: '2020-12-31' }, { level: 'days' })],
    ['a Rank', 'rank', textJaql({ top: 5, by: revenueRanking })],
  ] as Array<[string, FilterWidgetFilterType, ReturnType<typeof textJaql>]>)(
    'keeps %s that already shows the filter',
    (_name, currentType, jaql) => {
      expect(resolveFollowedFilterType(currentType, regular(jaql))).toBeNull();
    },
  );

  it('turns a Range into a Condition for a relative filter it cannot show', () => {
    const relative = regular(dateJaql({ last: { count: 3, offset: 1 } }));

    expect(resolveFollowedFilterType('range', relative)).toEqual({ filterType: 'condition' });
  });
});

describe('resolveFollowedFilterType — the type stays', () => {
  it.each([
    'members',
    'condition',
    'range',
    'period',
    'rank',
    'calendar',
    'chips',
  ] as FilterWidgetFilterType[])('for an include-all filter on a %s dimension', (currentType) => {
    expect(resolveFollowedFilterType(currentType, regular(textJaql({ all: true })))).toBeNull();
  });

  it.each([
    ['is within', dateJaql({ last: { count: 1, offset: 1, anchor: '2013-12-04T00:00:00' } })],
    ['a custom filter', textJaql({ custom: true, isAdvanced: true, members: ['a'] })],
    [
      'a chain nested deeper than the widget edits',
      textJaql({ or: [{ and: [{ contains: 'a' }, { contains: 'b' }] }, { contains: 'c' }] }),
    ],
    ['a Top filter without a ranking measure', textJaql({ top: 5 })],
  ] as Array<[string, ReturnType<typeof textJaql>]>)(
    'for %s, which no type shows without rewriting it',
    (_name, jaql) => {
      expect(resolveFollowedFilterType('rank', regular(jaql))).toBeNull();
    },
  );

  it('for a cascading filter', () => {
    const clause: FilterClause = { members: ['a'] };

    expect(resolveFollowedFilterType('condition', cascading([textJaql(clause)]))).toBeNull();
  });

  it('for a filter without a dimension', () => {
    const noDim = regular({ ...textJaql({ members: ['a'] }), dim: '' });

    expect(resolveFollowedFilterType('condition', noDim)).toBeNull();
  });
});
