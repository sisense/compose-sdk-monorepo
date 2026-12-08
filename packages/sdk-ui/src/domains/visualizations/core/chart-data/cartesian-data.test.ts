import type { Column, Data } from '@sisense/sdk-data';
import { createAttribute, measureFactory, Sort } from '@sisense/sdk-data';

import type { SortDirection } from '../../../../types';
import type { StyledColumn } from '../chart-data-options/types';
import { normalizeColumn, normalizeMeasureColumn } from '../chart-data-options/utils';
import { createDataTableFromData } from '../chart-data-processor/table-creators';
import { cartesianData, getCategorySortType } from './cartesian-data';
import { categoricalData } from './categorical-data';

const dayAttribute = createAttribute({
  name: 'Day',
  type: 'text-attribute',
  expression: '[Days.Day]',
});
const revenue = measureFactory.sum(
  createAttribute({ name: 'Revenue', type: 'numeric-attribute', expression: '[Sales.Revenue]' }),
  'Revenue',
);

// Rows in the order a query sorted by a day-number column returns them.
const data: Data = {
  columns: [
    { name: 'Day', type: 'text' },
    { name: 'Revenue', type: 'number' },
  ],
  rows: [
    [{ data: 'Sunday' }, { data: 10 }],
    [{ data: 'Monday' }, { data: 20 }],
    [{ data: 'Tuesday' }, { data: 30 }],
  ],
};

// The source order is deliberately not alphabetical, so 'sortNone' and ascending differ.
const sourceOrder = ['Sunday', 'Monday', 'Tuesday'];
const ascending = ['Monday', 'Sunday', 'Tuesday'];
const descending = ['Tuesday', 'Sunday', 'Monday'];

const renderedCategories = (category: StyledColumn) =>
  cartesianData(
    { x: [category], y: [normalizeMeasureColumn(revenue)], breakBy: [] },
    createDataTableFromData(data),
  ).xValues.map(({ xValues }) => xValues[0]);

const renderedPieSlices = (category: StyledColumn) =>
  categoricalData(
    { y: [normalizeMeasureColumn(revenue)], breakBy: [category] },
    createDataTableFromData(data),
  ).xValues.map(({ xValues }) => xValues[0]);

describe('getCategorySortType', () => {
  it('is undefined when neither sortType nor an attribute sort is set', () => {
    expect(getCategorySortType(normalizeColumn(dayAttribute))).toBeUndefined();
  });

  it('is undefined for an attribute explicitly sorted with Sort.None', () => {
    expect(getCategorySortType(normalizeColumn(dayAttribute.sort(Sort.None)))).toBeUndefined();
  });

  it('takes sortType alone', () => {
    expect(getCategorySortType({ column: dayAttribute, sortType: 'sortNone' })).toBe('sortNone');
  });

  it.each([
    [Sort.Ascending, 'sortAsc'],
    [Sort.Descending, 'sortDesc'],
  ] as const)('takes attribute sort %s alone as %s', (sort, expected) => {
    expect(getCategorySortType(normalizeColumn(dayAttribute.sort(sort)))).toBe(expected);
  });

  it('prefers an explicit sortType over the attribute sort', () => {
    const category = { column: dayAttribute.sort(Sort.Descending), sortType: 'sortAsc' as const };

    expect(getCategorySortType(category)).toBe('sortAsc');
  });

  it('ignores a sortType that is not a sort direction and falls back to the attribute sort', () => {
    const category: StyledColumn = {
      column: dayAttribute.sort(Sort.Descending),
      sortType: { direction: 'sortAsc' },
    };

    expect(getCategorySortType(category)).toBe('sortDesc');
  });

  it('is undefined for a plain data column without sort', () => {
    const plainColumn: Column = { name: 'Day', type: 'text' };

    expect(getCategorySortType({ column: plainColumn })).toBeUndefined();
  });
});

describe('category order in cartesian and categorical charts', () => {
  it('renders an unsorted category ascending', () => {
    expect(renderedCategories(normalizeColumn(dayAttribute))).toEqual(ascending);
    expect(renderedPieSlices(normalizeColumn(dayAttribute))).toEqual(ascending);
  });

  it('renders a category sorted descending with attribute.sort() descending', () => {
    const category = normalizeColumn(dayAttribute.sort(Sort.Descending));

    expect(renderedCategories(category)).toEqual(descending);
    expect(renderedPieSlices(category)).toEqual(descending);
  });

  it.each<[SortDirection, string[]]>([
    ['sortAsc', ascending],
    ['sortDesc', descending],
    ['sortNone', sourceOrder],
  ])('lets sortType %s override the attribute sort', (sortType, expected) => {
    const category = normalizeColumn({ column: dayAttribute.sort(Sort.Descending), sortType });

    expect(renderedCategories(category)).toEqual(expected);
  });

  it('applies the attribute sort to both categories of a two-category chart', () => {
    const regionAttribute = createAttribute({
      name: 'Region',
      type: 'text-attribute',
      expression: '[Regions.Region]',
    });
    const twoCategoryData: Data = {
      columns: [
        { name: 'Region', type: 'text' },
        { name: 'Day', type: 'text' },
        { name: 'Revenue', type: 'number' },
      ],
      rows: [
        [{ data: 'East' }, { data: 'Monday' }, { data: 1 }],
        [{ data: 'East' }, { data: 'Tuesday' }, { data: 2 }],
        [{ data: 'West' }, { data: 'Monday' }, { data: 3 }],
        [{ data: 'West' }, { data: 'Tuesday' }, { data: 4 }],
      ],
    };

    const { xValues } = cartesianData(
      {
        x: [
          normalizeColumn(regionAttribute.sort(Sort.Descending)),
          normalizeColumn(dayAttribute.sort(Sort.Descending)),
        ],
        y: [normalizeMeasureColumn(revenue)],
        breakBy: [],
      },
      createDataTableFromData(twoCategoryData),
    );

    expect(xValues.map((value) => value.xValues.join('/'))).toEqual([
      'West/Tuesday',
      'West/Monday',
      'East/Tuesday',
      'East/Monday',
    ]);
  });

  describe('on a continuous date axis', () => {
    const dateAttribute = createAttribute({
      name: 'Months',
      type: 'datelevel',
      expression: '[Commerce.Date (Calendar)]',
      granularity: 'Months',
    });
    const monthsData: Data = {
      columns: [
        { name: 'Months', type: 'datetime' },
        { name: 'Revenue', type: 'number' },
      ],
      rows: [
        [{ data: '2024-03-01T00:00:00' }, { data: 3 }],
        [{ data: '2024-02-01T00:00:00' }, { data: 2 }],
        [{ data: '2024-01-01T00:00:00' }, { data: 1 }],
      ],
    };
    const renderedMonths = (category: StyledColumn, value = normalizeMeasureColumn(revenue)) =>
      cartesianData(
        { x: [category], y: [value], breakBy: [] },
        createDataTableFromData(monthsData),
      ).xValues.map(({ rawValues }) => rawValues?.[0]);
    const ascendingMonths = ['2024-01-01T00:00:00', '2024-02-01T00:00:00', '2024-03-01T00:00:00'];

    it('keeps time ascending when the attribute is sorted descending', () => {
      const category = normalizeColumn({
        column: dateAttribute.sort(Sort.Descending),
        continuous: true,
      });

      expect(renderedMonths(category)).toEqual(ascendingMonths);
    });

    it('keeps time ascending whatever the sortType', () => {
      const category = normalizeColumn({
        column: dateAttribute,
        continuous: true,
        sortType: 'sortDesc',
      });

      expect(renderedMonths(category)).toEqual(ascendingMonths);
    });

    it('keeps time ascending when a value is sorted', () => {
      const category = normalizeColumn({ column: dateAttribute, continuous: true });
      const sortedRevenue = normalizeMeasureColumn({ column: revenue, sortType: 'sortDesc' });

      expect(renderedMonths(category, sortedRevenue)).toEqual(ascendingMonths);
    });

    it('follows the attribute sort when the axis is not continuous', () => {
      const category = normalizeColumn(dateAttribute.sort(Sort.Descending));

      expect(renderedMonths(category)).toEqual([...ascendingMonths].reverse());
    });
  });

  it('keeps the source row order with sortNone', () => {
    const category = normalizeColumn({
      column: { name: 'Day', type: 'text' },
      sortType: 'sortNone',
    });

    expect(renderedCategories(category)).toEqual(sourceOrder);
    expect(renderedPieSlices(category)).toEqual(sourceOrder);
  });
});
