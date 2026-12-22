import { describe, expect, it } from 'vitest';

import {
  cascading,
  datasource,
  dateJaql,
  numericJaql,
  regular,
  textJaql,
} from './__test-helpers__/filter-fixtures';
import { planFilterConversion } from './plan-filter-conversion';

const categoryDimension = {
  dim: '[Category.Category]',
  table: 'Category',
  column: 'Category',
  datatype: 'text',
  title: 'Category',
  datasource,
};

describe('planFilterConversion — the widget for a filter', () => {
  it('plans a List widget for an include-all filter and leaves the filter as it is', () => {
    const jaql = textJaql({ all: true });

    expect(planFilterConversion(regular(jaql))).toEqual({
      reasons: [],
      widget: {
        dimension: { jaql: categoryDimension },
        style: { filterType: 'members', allowMultiselect: true, multiSelection: true },
        linkedFilter: {
          instanceid: 'filter-1',
          jaql: { ...jaql, collapsed: true },
          locked: false,
          isPrimary: false,
        },
      },
    });
  });

  it('collapses the tile of the filter, whatever it was before', () => {
    const expanded = planFilterConversion(
      regular(textJaql({ members: ['Cell Phones'] }, { collapsed: false })),
    );
    const unset = planFilterConversion(regular(textJaql({ members: ['Cell Phones'] })));

    expect(expanded?.widget.linkedFilter.jaql.collapsed).toBe(true);
    expect(unset?.widget.linkedFilter.jaql.collapsed).toBe(true);
  });

  it('keeps a single-select List single-select under both multi-select keys', () => {
    const plan = planFilterConversion(
      regular(textJaql({ members: ['Cell Phones'], multiSelection: false })),
    );

    expect(plan?.widget.style).toEqual({
      filterType: 'members',
      allowMultiselect: false,
      multiSelection: false,
    });
  });

  it.each([
    ['a Condition', 'condition', textJaql({ contains: 'phone' })],
    ['a Range', 'range', numericJaql({ from: 100, to: 500 })],
  ])('plans %s widget with multi-select on', (_name, filterType, jaql) => {
    const plan = planFilterConversion(regular(jaql));

    expect(plan?.widget.style).toEqual({
      filterType,
      allowMultiselect: true,
      multiSelection: true,
    });
  });

  it('keeps the filter id on the linked filter', () => {
    const plan = planFilterConversion({ ...regular(textJaql({ all: true })), instanceid: 'my-id' });

    expect(plan?.widget.linkedFilter.instanceid).toBe('my-id');
  });
});

describe('planFilterConversion — the widget dimension and its name', () => {
  it('names the dimension like the filter, so the title the editor generated carries over', () => {
    const jaql = dateJaql(
      { last: { count: 3, offset: 1 } },
      { level: 'months', title: 'Months in Date' },
    );

    const plan = planFilterConversion(regular(jaql));

    expect(plan?.widget.dimension.jaql.title).toBe('Months in Date');
  });

  it('keeps a title the user gave the filter', () => {
    const plan = planFilterConversion(
      regular(textJaql({ all: true }, { title: 'Renamed filter' })),
    );

    expect(plan?.widget.dimension.jaql.title).toBe('Renamed filter');
  });

  it('names the dimension from its path when the filter has no title', () => {
    const plan = planFilterConversion(
      regular(textJaql({ all: true }, { title: '', table: undefined, column: undefined })),
    );

    expect(plan?.widget.dimension.jaql.title).toBe('Category');
  });

  it('keeps the date level and bucket', () => {
    const jaql = dateJaql({ last: { count: 3, offset: 1 } }, { level: 'minutes', bucket: '15' });

    const plan = planFilterConversion(regular(jaql));

    expect(plan?.widget.dimension.jaql).toMatchObject({ level: 'minutes', bucket: '15' });
  });

  it('plans a filter that names no table or column, as dashboards store a date filter', () => {
    const jaql = dateJaql(
      { all: true },
      { title: 'Years in Date', table: undefined, column: undefined },
    );

    const plan = planFilterConversion(regular(jaql));

    expect(plan?.widget.dimension.jaql).toEqual({
      dim: '[Commerce.Date (Calendar)]',
      datatype: 'datetime',
      title: 'Years in Date',
      datasource,
      level: 'years',
    });
  });

  it('does not copy the filter clause onto the dimension', () => {
    const plan = planFilterConversion(regular(textJaql({ members: ['Cell Phones'] })));

    expect(plan?.widget.dimension.jaql).not.toHaveProperty('filter');
  });
});

describe('planFilterConversion — data source and nothing to plan', () => {
  it('uses the default data source when the filter names none', () => {
    const plan = planFilterConversion(regular(textJaql({ all: true }, { datasource: undefined })), {
      defaultDataSource: datasource,
    });

    expect(plan?.widget.dimension.jaql.datasource).toEqual(datasource);
  });

  it('returns null when no data source is known', () => {
    expect(
      planFilterConversion(regular(textJaql({ all: true }, { datasource: undefined }))),
    ).toBeNull();
  });

  it('returns null for a filter without a dimension', () => {
    expect(planFilterConversion(regular(textJaql({ all: true }, { dim: undefined })))).toBeNull();
  });

  it('returns null for a cascading filter, so the option is not offered', () => {
    const item = cascading([
      textJaql({ all: true }),
      textJaql({ all: true }, { dim: '[Brand.Brand]', title: 'Brand' }),
    ]);

    expect(planFilterConversion(item)).toBeNull();
  });
});

describe('planFilterConversion — the filter after the conversion', () => {
  it('keeps the lock of the linked filter, clears primary and reports only primary', () => {
    const jaql = textJaql({ members: ['Cell Phones'] }, { isPrimary: true });

    const plan = planFilterConversion(regular(jaql, { locked: true }));

    expect(plan?.reasons).toEqual(['primary']);
    expect(plan?.widget.linkedFilter).toMatchObject({ locked: true, isPrimary: false });
    expect(plan?.widget.linkedFilter.jaql).not.toHaveProperty('isPrimary');
    expect(plan?.widget.linkedFilter.jaql.filter).toEqual({ members: ['Cell Phones'] });
  });

  it('leaves an unlocked filter unlocked', () => {
    const plan = planFilterConversion(regular(textJaql({ members: ['Cell Phones'] })));

    expect(plan?.widget.linkedFilter.locked).toBe(false);
  });

  it('turns an is within filter into an empty Condition on the same level', () => {
    const jaql = dateJaql(
      { last: { count: 1, offset: 1, anchor: '2013-12-04T00:00:00' } },
      { level: 'months' },
    );

    const plan = planFilterConversion(regular(jaql));

    expect(plan?.reasons).toEqual(['isWithin']);
    expect(plan?.widget.style.filterType).toBe('condition');
    expect(plan?.widget.dimension.jaql.level).toBe('months');
    expect(plan?.widget.linkedFilter.jaql).toEqual({
      ...jaql,
      collapsed: true,
      filter: { all: true },
    });
  });

  it('turns a custom filter into an empty multi-select List', () => {
    const jaql = textJaql({
      custom: true,
      isAdvanced: true,
      members: ['a'],
      multiSelection: false,
    });

    const plan = planFilterConversion(regular(jaql));

    expect(plan?.reasons).toEqual(['custom']);
    expect(plan?.widget.style).toEqual({
      filterType: 'members',
      allowMultiselect: true,
      multiSelection: true,
    });
    expect(plan?.widget.linkedFilter.jaql.filter).toEqual({ all: true });
  });

  it('turns any other unsupported filter into an empty List and reports it as unsupported', () => {
    const jaql = dateJaql({ last: { count: 1, offset: 3 } }, { level: 'months' });

    const plan = planFilterConversion(regular(jaql));

    expect(plan?.reasons).toEqual(['unsupported']);
    expect(plan?.widget.style.filterType).toBe('members');
    expect(plan?.widget.linkedFilter.jaql).toEqual({
      ...jaql,
      collapsed: true,
      filter: { all: true },
    });
  });
});

describe('planFilterConversion — turned-off members', () => {
  const turnedOff = (members: string[]) => ({ turnedOff: true, exclude: { members } });

  it('keeps the whole member list and drops the nested turned-off clause', () => {
    const members = ['Apple Mac Desktops', 'Apple Mac Laptops', 'Calculators'];
    const jaql = textJaql({ members, filter: turnedOff(['Calculators']) });

    const plan = planFilterConversion(regular(jaql));

    expect(plan?.reasons).toEqual([]);
    expect(plan?.widget.linkedFilter.jaql.filter).toEqual({ members });
    expect(plan?.widget.dimensionFilter).toBeUndefined();
  });

  it('keeps the exclude list of an is not filter whole', () => {
    const jaql = textJaql({
      exclude: { members: ['Cell Phones', 'GPS Devices'] },
      filter: turnedOff(['GPS Devices']),
    });

    const plan = planFilterConversion(regular(jaql));

    expect(plan?.widget.linkedFilter.jaql.filter).toEqual({
      exclude: { members: ['Cell Phones', 'GPS Devices'] },
    });
  });

  it('keeps every member of a background filter and drops its turned-off clause', () => {
    const background = { members: ['Cell Phones', 'GPS Devices'] };
    const jaql = textJaql({
      members: ['Cell Phones'],
      filter: { ...background, filter: turnedOff(['GPS Devices']) },
    });

    const plan = planFilterConversion(regular(jaql));

    expect(plan?.widget.dimensionFilter?.jaql.filter).toEqual(background);
    expect(plan?.widget.linkedFilter.jaql.filter).toEqual({
      members: ['Cell Phones'],
      filter: background,
    });
  });
});

describe('planFilterConversion — a background filter', () => {
  const background = { members: ['Cell Phones', 'GPS Devices'] };

  it('carries the background clause as the Dimension Filter and keeps it on the filter', () => {
    const jaql = textJaql({ members: ['Cell Phones'], filter: background });

    const plan = planFilterConversion(regular(jaql));

    expect(plan?.widget.dimensionFilter).toEqual({
      jaql: { ...categoryDimension, filter: background },
    });
    expect(plan?.widget.linkedFilter.jaql).toEqual({ ...jaql, collapsed: true });
  });

  it('keeps the background clause when the filter is reset to include-all', () => {
    const jaql = textJaql({ custom: true, isAdvanced: true, members: ['a'], filter: background });

    const plan = planFilterConversion(regular(jaql));

    expect(plan?.widget.linkedFilter.jaql.filter).toEqual({ all: true, filter: background });
    expect(plan?.widget.dimensionFilter?.jaql.filter).toEqual(background);
  });

  it('carries the background of a Condition filter the same way', () => {
    const plan = planFilterConversion(regular(textJaql({ contains: 'phone', filter: background })));

    expect(plan?.widget.style.filterType).toBe('condition');
    expect(plan?.widget.dimensionFilter?.jaql.filter).toEqual(background);
  });
});

describe('planFilterConversion — Rank and purity', () => {
  const by = {
    agg: 'sum',
    dim: '[Commerce.Revenue]',
    table: 'Commerce',
    column: 'Revenue',
    datatype: 'numeric',
  };

  it('stores the ranking measure on the Rank widget style', () => {
    const plan = planFilterConversion(regular(textJaql({ top: 5, by, rankingMessage: 'Top 5' })));

    expect(plan?.widget.style).toEqual({
      filterType: 'rank',
      allowMultiselect: true,
      multiSelection: true,
      rankBy: by,
    });
  });

  it('does not change the filter it is given', () => {
    const item = regular(
      textJaql(
        { custom: true, isAdvanced: true, members: ['a'], filter: { members: ['b'] } },
        { isPrimary: true },
      ),
      { locked: true },
    );
    const before = structuredClone(item);

    planFilterConversion(item);

    expect(item).toEqual(before);
  });
});
