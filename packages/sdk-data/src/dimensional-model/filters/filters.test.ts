import { DimensionalAttribute, DimensionalLevelAttribute } from '../attributes/attributes.js';
import type { Filter } from '../interfaces.js';
import { DimensionalBaseMeasure } from '../measures/measures.js';
import { DateLevels } from '../types.js';
import {
  CascadingFilter,
  CustomFilter,
  DateOperators,
  DateRangeFilter,
  ExcludeFilter,
  isCascadingFilter,
  isDateRangeFilter,
  isExcludeFilter,
  isLogicalAttributeFilter,
  isMeasureFilter,
  isMeasureRankingFilter,
  isMembersFilter,
  isNumericFilter,
  isRankingFilter,
  isRelativeDateFilter,
  isTextFilter,
  LogicalAttributeFilter,
  MeasureFilter,
  MeasureRankingFilter,
  MembersFilter,
  NumericFilter,
  NumericOperators,
  RankingFilter,
  RankingOperators,
  RelativeDateFilter,
  TextFilter,
  TextOperators,
} from './filters.js';

describe('General Filter', () => {
  it('must be complete with all properties populated', () => {
    const filter = new MembersFilter(
      new DimensionalAttribute('[Commerce.Gender]', '[Commerce.Gender]'),
      ['Female'],
    );

    expect(isMembersFilter(filter)).toBe(true);

    expect(filter.attribute).toBeDefined();
    expect(filter.filterType).toBeDefined();
    expect(filter.config).toBeDefined();
    expect(filter.isScope).toBeTruthy();
  });
});

describe('MembersFilter name', () => {
  const attribute = new DimensionalAttribute('[Commerce.Gender]', '[Commerce.Gender]');
  const nameOf = (config: ConstructorParameters<typeof MembersFilter>[2]) =>
    new MembersFilter(attribute, ['Female'], config).name;

  it('changes with config that tiles show, such as multi-selection', () => {
    expect(nameOf({ enableMultiSelection: false })).not.toBe(
      nameOf({ enableMultiSelection: true }),
    );
  });

  it('ignores the guid and the tile expand state', () => {
    const name = nameOf({ guid: 'a' });

    expect(nameOf({ guid: 'b' })).toBe(name);
    expect(nameOf({ guid: 'a', collapsed: false })).toBe(name);
    expect(nameOf({ guid: 'a', collapsed: true })).toBe(name);
  });
});

describe('Filters jaql preparations', () => {
  it('must prepare members filter jaql', () => {
    const result = {
      jaql: {
        title: 'Gender',
        dim: '[Commerce.Gender]',
        datatype: 'text',
        filter: { members: ['Female'] },
      },
      panel: 'scope',
    };
    const filter = new MembersFilter(new DimensionalAttribute('Gender', '[Commerce.Gender]'), [
      'Female',
    ]);

    expect(isMembersFilter(filter)).toBe(true);

    const jaql = filter.jaql();

    expect(jaql).toStrictEqual(result);
  });

  it('must prepare exclude filter jaql', () => {
    const result = {
      jaql: {
        title: 'Gender',
        dim: '[Commerce.Gender]',
        datatype: 'text',
        filter: { exclude: { members: ['Female'] } },
      },
      panel: 'scope',
    };
    const filter = new ExcludeFilter(
      new MembersFilter(new DimensionalAttribute('Gender', '[Commerce.Gender]'), ['Female']),
    );

    expect(isExcludeFilter(filter)).toBe(true);

    const jaql = filter.jaql();

    expect(jaql).toStrictEqual(result);
  });

  it('must prepare date range filter jaql', () => {
    const result = {
      jaql: {
        title: 'Years',
        dim: '[Commerce.Date (Calendar)]',
        level: 'years',
        datatype: 'datetime',
        filter: {
          from: '2010-01-01',
          to: '2012-01-01',
        },
      },
      panel: 'scope',
    };
    const filter = new DateRangeFilter(
      new DimensionalLevelAttribute('Years', '[Commerce.Date (Calendar)]', 'Years'),
      new Date('2010-01-01'),
      new Date('2012-01-01'),
    );

    expect(isDateRangeFilter(filter)).toBe(true);

    const jaql = filter.jaql();

    expect(jaql).toStrictEqual(result);
  });

  it('strips time from closed date range bounds for date-only granularity', () => {
    const filter = new DateRangeFilter(
      new DimensionalLevelAttribute('Days', '[Commerce.Date (Calendar)]', DateLevels.Days),
      '2026-05-05T10:00:00.000Z',
      '2026-05-07T15:30:00.000Z',
    );
    const jaql = filter.jaql();
    expect(jaql.jaql.filter?.from).toBe('2026-05-05');
    expect(jaql.jaql.filter?.to).toBe('2026-05-07');
  });

  it('does not strip time from closed date range for non-period granularity', () => {
    const fromIso = '2026-05-05T10:00:00.000Z';
    const toIso = '2026-05-07T15:30:00.000Z';
    const filter = new DateRangeFilter(
      new DimensionalLevelAttribute('AggHours', '[Commerce.Date (Calendar)]', DateLevels.AggHours),
      fromIso,
      toIso,
    );
    const jaql = filter.jaql();
    expect(jaql.jaql.filter?.from).toBe(fromIso);
    expect(jaql.jaql.filter?.to).toBe(toIso);
  });

  it('leaves plain calendar strings unchanged for closed date-only range', () => {
    const filter = new DateRangeFilter(
      new DimensionalLevelAttribute('Days', '[Commerce.Date (Calendar)]', DateLevels.Days),
      '2026-05-05',
      '2026-05-07',
    );
    const jaql = filter.jaql();
    expect(jaql.jaql.filter?.from).toBe('2026-05-05');
    expect(jaql.jaql.filter?.to).toBe('2026-05-07');
  });

  it('must prepare partial date range filters jaql', () => {
    const filterFrom = new DateRangeFilter(
      new DimensionalLevelAttribute('Years', '[Commerce.Date (Calendar)]', 'Years'),
      new Date('2010-01-01'),
    );
    const filterTo = new DateRangeFilter(
      new DimensionalLevelAttribute('Years', '[Commerce.Date (Calendar)]', 'Years'),
      undefined,
      new Date('2012-01-01'),
    );

    const jaqlFrom = filterFrom.jaql();
    const jaqlTo = filterTo.jaql();

    expect(jaqlFrom.jaql.filter?.from).toBe('2010-01-01');
    expect(jaqlFrom.jaql.filter?.to).toBeUndefined();

    expect(jaqlTo.jaql.filter?.from).toBeUndefined();
    expect(jaqlTo.jaql.filter?.to).toBe('2012-01-01');
  });

  it('publishes fromNotEqual / toNotEqual instead of from / to when exclusive operators are passed', () => {
    const level = new DimensionalLevelAttribute(
      'Days',
      '[Commerce.Date (Calendar)]',
      DateLevels.Days,
    );
    const before = new DateRangeFilter(
      level,
      undefined,
      '2026-09-11',
      undefined,
      undefined,
      DateOperators.From,
      DateOperators.ToNotEqual,
    );
    const after = new DateRangeFilter(
      level,
      '2026-09-11',
      undefined,
      undefined,
      undefined,
      DateOperators.FromNotEqual,
      DateOperators.To,
    );

    expect(isDateRangeFilter(before)).toBe(true);
    expect(before.filterJaql()).toStrictEqual({
      toNotEqual: '2026-09-11',
      isAdvanced: true,
      custom: true,
    });
    expect(after.filterJaql()).toStrictEqual({
      fromNotEqual: '2026-09-11',
      isAdvanced: true,
      custom: true,
    });
  });

  it('defaults to from / to when no operator override is passed (backwards compatible)', () => {
    const level = new DimensionalLevelAttribute(
      'Days',
      '[Commerce.Date (Calendar)]',
      DateLevels.Days,
    );
    const filter = new DateRangeFilter(level, undefined, '2026-09-11');

    expect(filter.filterJaql()).toStrictEqual({ to: '2026-09-11' });
  });

  it('must prepare logical attribute filter jaql', () => {
    const result = {
      jaql: {
        title: 'Gender',
        dim: '[Commerce.Gender]',
        datatype: 'text',
        filter: {
          or: [{ members: ['Female'] }, { exclude: { members: ['Male'] } }],
        },
      },
      panel: 'scope',
    };
    const filter = new LogicalAttributeFilter(
      [
        new MembersFilter(new DimensionalAttribute('Gender', '[Commerce.Gender]'), ['Female']),
        new ExcludeFilter(
          new MembersFilter(new DimensionalAttribute('Gender', '[Commerce.Gender]'), ['Male']),
        ),
      ],
      'or',
    );

    expect(isLogicalAttributeFilter(filter)).toBe(true);

    const jaql = filter.jaql();

    expect(jaql).toStrictEqual(result);
  });

  it('must prepare measure filter jaql', () => {
    const result = {
      jaql: {
        title: 'Cost',
        dim: '[Commerce.Cost]',
        datatype: 'numeric',
        agg: 'sum',
        filter: {},
      },
      panel: 'scope',
    };
    const filter = new MeasureFilter(
      new DimensionalAttribute('Gender', '[Commerce.Gender]'),
      new DimensionalBaseMeasure(
        'Cost',
        new DimensionalAttribute('Cost', '[Commerce.Cost]', 'numeric-attribute'),
        'sum',
      ),
    );

    expect(isMeasureFilter(filter)).toBe(true);

    const jaql = filter.jaql();

    expect(jaql).toStrictEqual(result);
  });

  it('must prepare relative date (years level)  filter jaql', () => {
    const result = {
      jaql: {
        title: 'Years',
        dim: '[Commerce.Date (Calendar)]',
        level: 'years',
        datatype: 'datetime',
        filter: {
          last: { offset: 0, count: 2, anchor: '2012-01-01T00:00:00.000Z' },
        },
      },
      panel: 'scope',
    };
    const filter = new RelativeDateFilter(
      new DimensionalLevelAttribute('Years', '[Commerce.Date (Calendar)]', 'Years'),
      0,
      2,
      DateOperators.Last,
      new Date('2012-01-01'),
    );

    expect(isRelativeDateFilter(filter)).toBe(true);

    const jaql = filter.jaql();

    expect(jaql).toStrictEqual(result);
  });

  it('must prepare relative date (minutes level) filter jaql', () => {
    const result = {
      jaql: {
        title: DateLevels.AggMinutesRoundTo15,
        dim: '[Commerce.Date (Calendar)]',
        level: 'minutes',
        bucket: '15',
        datatype: 'datetime',
        filter: {
          last: { offset: 0, count: 2, anchor: '2012-01-01T00:00:00.000Z' },
        },
      },
      panel: 'scope',
    };
    const filter = new RelativeDateFilter(
      new DimensionalLevelAttribute(
        DateLevels.AggMinutesRoundTo15,
        '[Commerce.Date (Calendar)]',
        DateLevels.AggMinutesRoundTo15,
      ),
      0,
      2,
      DateOperators.Last,
      new Date('2012-01-01'),
    );

    expect(isRelativeDateFilter(filter)).toBe(true);

    const jaql = filter.jaql();

    expect(jaql).toStrictEqual(result);
  });

  it('must prepare text filter jaql', () => {
    const result = {
      jaql: {
        title: 'Gender',
        dim: '[Commerce.Gender]',
        datatype: 'text',
        filter: { contains: 'Male' },
      },
      panel: 'scope',
    };
    const filter = new TextFilter(
      new DimensionalAttribute('Gender', '[Commerce.Gender]'),
      TextOperators.Contains,
      'Male',
    );

    expect(isTextFilter(filter)).toBe(true);

    const jaql = filter.jaql();

    expect(jaql).toStrictEqual(result);
  });

  it('must prepare numeric filter jaql', () => {
    const result = {
      jaql: {
        title: 'Cost',
        dim: '[Commerce.Cost]',
        datatype: 'numeric',
        filter: { from: 1, to: 3 },
      },
      panel: 'scope',
    };
    const filter = new NumericFilter(
      new DimensionalAttribute('Cost', '[Commerce.Cost]', 'numeric-attribute'),
      NumericOperators.From,
      1,
      NumericOperators.To,
      3,
    );

    expect(isNumericFilter(filter)).toBe(true);

    const jaql = filter.jaql();

    expect(jaql).toStrictEqual(result);
  });

  it('must prepare ranking filter jaql', () => {
    const result = {
      jaql: {
        title: 'Cost',
        dim: '[Commerce.Cost]',
        datatype: 'numeric',
        filter: {
          top: 2,
          by: { title: 'Cost', agg: 'sum', dim: '[Commerce.Cost]', datatype: 'numeric' },
        },
      },
      panel: 'scope',
    };
    const filter = new RankingFilter(
      new DimensionalAttribute('Cost', '[Commerce.Cost]', 'numeric-attribute'),
      new DimensionalBaseMeasure(
        'Cost',
        new DimensionalAttribute('Cost', '[Commerce.Cost]', 'numeric-attribute'),
        'sum',
      ),
      RankingOperators.Top,
      2,
    );

    expect(isRankingFilter(filter)).toBe(true);

    const jaql = filter.jaql();

    expect(jaql).toStrictEqual(result);
  });

  it('must prepare measure ranking filter jaql', () => {
    const result = {
      jaql: {
        type: 'measure',
        title: 'Cost',
        agg: 'sum',
        dim: '[Commerce.Cost]',
        datatype: 'numeric',
        filter: {
          top: 2,
        },
      },
      panel: 'scope',
    };
    const measure = new DimensionalBaseMeasure(
      'Cost',
      new DimensionalAttribute('Cost', '[Commerce.Cost]', 'numeric-attribute'),
      'sum',
    );
    const filter = new MeasureRankingFilter(measure, RankingOperators.Top, 2);

    expect(isMeasureRankingFilter(filter)).toBe(true);

    const jaql = filter.jaql();

    expect(jaql).toStrictEqual(result);
  });

  it('must prepare cascading filter jaql', () => {
    const result = [
      {
        jaql: {
          title: 'Category',
          dim: '[Category.Category]',
          datatype: 'text',
          filter: {
            members: ['Apple Mac Desktops', 'Apple Mac Laptops', 'Calculators'],
          },
        },
        panel: 'scope',
      },
      {
        jaql: {
          title: 'Gender',
          dim: '[Commerce.Gender]',
          datatype: 'text',
          filter: {
            members: ['Female'],
          },
        },
        panel: 'scope',
      },
    ];

    const levelFilter1: Filter = new MembersFilter(
      new DimensionalAttribute('Category', '[Category.Category]'),
      ['Apple Mac Desktops', 'Apple Mac Laptops', 'Calculators'],
    );

    const levelFilter2: Filter = new MembersFilter(
      new DimensionalAttribute('Gender', '[Commerce.Gender]'),
      ['Female'],
    );

    const filter = new CascadingFilter([levelFilter1, levelFilter2]);

    expect(isCascadingFilter(filter)).toBe(true);

    const jaql = filter.jaql();
    expect(jaql).toStrictEqual(result);
  });

  it('must prepare members filter jaql with inner background filter', () => {
    const result = {
      jaql: {
        title: 'Gender',
        dim: '[Commerce.Gender]',
        datatype: 'text',
        filter: { and: [{ members: ['Female'] }, { members: ['Female', 'Male'] }] },
      },
      panel: 'scope',
    };
    const attribute = new DimensionalAttribute('Gender', '[Commerce.Gender]');
    const backgroundFilter = new MembersFilter(attribute, ['Female', 'Male']);
    const filter = new MembersFilter(attribute, ['Female']);
    filter.config = { ...filter.config, backgroundFilter, guid: 'some-id' };

    expect(filter.config.backgroundFilter).toBe(backgroundFilter);

    const jaql = filter.jaql();

    expect(jaql).toStrictEqual(result);
  });
});

describe('Disabled Filter', () => {
  it('must prepare empty jaql for attribute filter', () => {
    const filter = new MembersFilter(
      new DimensionalAttribute('[Commerce.Gender]', '[Commerce.Gender]'),
      ['Female'],
      { guid: 'filter-id', disabled: true },
    );

    expect(filter.jaql(true)).toStrictEqual({ filter: {} });
    expect(filter.jaql()).toStrictEqual({ jaql: { filter: {} } });
  });

  it('must prepare empty jaql for measure filter', () => {
    const filter = new MeasureFilter(
      new DimensionalAttribute('[Commerce.Gender]', '[Commerce.Gender]'),
      new DimensionalBaseMeasure(
        'Cost',
        new DimensionalAttribute('[Commerce.Cost]', '[Commerce.Cost]', 'numeric-attribute'),
        'sum',
      ),
      undefined,
      undefined,
      undefined,
      undefined,
      { guid: 'filter-id', disabled: true },
    );

    expect(filter.jaql(true)).toStrictEqual({ filter: {} });
    expect(filter.jaql()).toStrictEqual({ jaql: { filter: {} } });
  });
});

describe('Multiple Data Sources', () => {
  it('must prepare jaql for attribute filter', () => {
    const filter = new MembersFilter(
      new DimensionalAttribute(
        'Gender',
        '[Commerce.Gender]',
        'text-attribute',
        undefined,
        undefined,
        {
          address: 'LocalHost',
          title: 'Sample ECommerce',
          id: 'localhost_aSampleIAAaECommerce',
          database: 'aSampleIAAaECommerce',
        },
      ),
      ['Female'],
    );

    const result = {
      jaql: {
        title: 'Gender',
        dim: '[Commerce.Gender]',
        datatype: 'text',
        filter: { members: ['Female'] },
        datasource: {
          address: 'LocalHost',
          title: 'Sample ECommerce',
          id: 'localhost_aSampleIAAaECommerce',
          database: 'aSampleIAAaECommerce',
        },
      },
      panel: 'scope',
    };

    const jaql = filter.jaql();

    expect(jaql).toStrictEqual(result);
  });

  it('must prepare jaql for measure filter', () => {
    const result = {
      jaql: {
        title: 'Cost',
        dim: '[Commerce.Cost]',
        datatype: 'numeric',
        agg: 'sum',
        filter: {},
        datasource: {
          address: 'LocalHost',
          title: 'Sample ECommerce',
          id: 'localhost_aSampleIAAaECommerce',
          database: 'aSampleIAAaECommerce',
        },
      },
      panel: 'scope',
    };
    const filter = new MeasureFilter(
      new DimensionalAttribute(
        'Gender',
        '[Commerce.Gender]',
        'text-attribute',
        undefined,
        undefined,
        {
          address: 'LocalHost',
          title: 'Sample ECommerce',
          id: 'localhost_aSampleIAAaECommerce',
          database: 'aSampleIAAaECommerce',
        },
      ),
      new DimensionalBaseMeasure(
        'Cost',
        new DimensionalAttribute('Cost', '[Commerce.Cost]', 'numeric-attribute'),
        'sum',
      ),
    );

    const jaql = filter.jaql();

    expect(jaql).toStrictEqual(result);
  });
});

describe('MeasureFilter id', () => {
  it('separates each operator from its value with ":", like DoubleOperatorFilter', () => {
    const attribute = new DimensionalAttribute('Gender', '[Commerce.Gender]');
    const measure = new DimensionalBaseMeasure(
      'Cost',
      new DimensionalAttribute('Cost', '[Commerce.Cost]', 'numeric-attribute'),
      'sum',
    );
    const filter = new MeasureFilter(
      attribute,
      measure,
      NumericOperators.From,
      10,
      NumericOperators.To,
      100,
    );

    expect(filter.id).toBe(`${attribute.id}_${measure.id}_from:10_to:100`);
  });
});

describe('CascadingFilter filters', () => {
  const createLevelFilters = () => [
    new MembersFilter(new DimensionalAttribute('Category', '[Category.Category]'), ['Calculators']),
    new MembersFilter(new DimensionalAttribute('Gender', '[Commerce.Gender]'), ['Female']),
  ];

  it('applies the root disabled and locked state without changing the given level filters', () => {
    const levelFilters = createLevelFilters();
    const filter = new CascadingFilter(levelFilters, { disabled: true, locked: true });

    const [category, gender] = filter.filters;

    expect(category.config).toMatchObject({ disabled: true, locked: true });
    expect(gender.config).toMatchObject({ disabled: true, locked: true });
    expect(isMembersFilter(category)).toBe(true);
    expect(category.id).toBe(levelFilters[0].id);
    expect(levelFilters[0].config).toMatchObject({ disabled: false, locked: false });
    expect(levelFilters[1].config).toMatchObject({ disabled: false, locked: false });
  });

  it('applies a root that differs from the levels in locked only', () => {
    const levelFilters = createLevelFilters();
    const filter = new CascadingFilter(levelFilters, { locked: true });

    expect(filter.filters.map((level) => level.config.locked)).toStrictEqual([true, true]);
    expect(levelFilters.map((level) => level.config.locked)).toStrictEqual([false, false]);
  });

  it('builds the JAQL of every level as a scope filter without changing the given levels', () => {
    const levelFilters = createLevelFilters();
    levelFilters[0].isScope = false;
    const filter = new CascadingFilter(levelFilters);

    const jaql = filter.jaql() as { panel?: string }[];

    expect(jaql.map((item) => item.panel)).toStrictEqual(['scope', 'scope']);
    expect(levelFilters[0].isScope).toBe(false);
  });

  it('returns the level filters as they are when their config already matches the root', () => {
    const levelFilters = createLevelFilters();
    const filter = new CascadingFilter(levelFilters);

    expect(filter.filters[0]).toBe(levelFilters[0]);
    expect(filter.filters[1]).toBe(levelFilters[1]);
  });
});

describe('CustomFilter', () => {
  it('drops filterType from its JAQL without changing the given object', () => {
    const jaql = { filterType: 'advanced', members: ['Female'] };

    const filter = new CustomFilter(new DimensionalAttribute('Gender', '[Commerce.Gender]'), jaql);

    expect(filter.jaqlExpression).toStrictEqual({ members: ['Female'] });
    expect(jaql).toStrictEqual({ filterType: 'advanced', members: ['Female'] });
  });
});
