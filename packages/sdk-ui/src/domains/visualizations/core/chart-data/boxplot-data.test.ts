import { createAttribute, measureFactory, Sort } from '@sisense/sdk-data';

import type { StyledColumn } from '../chart-data-options/types';
import { normalizeColumn, normalizeMeasureColumn } from '../chart-data-options/utils';
import { createDataTableFromData } from '../chart-data-processor/table-creators';
import { boxplotData } from './boxplot-data';

const day = createAttribute({ name: 'Day', type: 'text-attribute', expression: '[Days.Day]' });
const stat = (name: string) =>
  normalizeMeasureColumn(
    measureFactory.sum(
      createAttribute({ name, type: 'numeric-attribute', expression: `[Stats.${name}]` }),
      name,
    ),
  );

// Rows in source order, deliberately not alphabetical.
const dataTable = () =>
  createDataTableFromData({
    columns: [
      { name: 'Day', type: 'text' },
      ...['Q1', 'Median', 'Q3', 'Low', 'High'].map((name) => ({ name, type: 'number' })),
    ],
    rows: ['Sunday', 'Monday', 'Tuesday'].map((dayName) => [
      { data: dayName },
      { data: 2 },
      { data: 3 },
      { data: 4 },
      { data: 1 },
      { data: 5 },
    ]),
  });

const renderedCategories = (category: StyledColumn) => {
  const table = dataTable();
  const columnsBefore = structuredClone(table.columns);
  const chartData = boxplotData(
    {
      category,
      boxMin: stat('Q1'),
      boxMedian: stat('Median'),
      boxMax: stat('Q3'),
      whiskerMin: stat('Low'),
      whiskerMax: stat('High'),
      valueTitle: 'Value',
    },
    table,
  );
  return {
    columnsBefore,
    columnsAfter: table.columns,
    categories: chartData.xValues.map(({ xValues }) => xValues[0]),
  };
};

describe('boxplotData category order', () => {
  it('renders an unsorted category ascending', () => {
    expect(renderedCategories(normalizeColumn(day)).categories).toEqual([
      'Monday',
      'Sunday',
      'Tuesday',
    ]);
  });

  it('orders the category by its attribute sort when sortType is not set', () => {
    expect(renderedCategories(normalizeColumn(day.sort(Sort.Descending))).categories).toEqual([
      'Tuesday',
      'Sunday',
      'Monday',
    ]);
  });

  it('lets an explicit sortType override the attribute sort', () => {
    const category = normalizeColumn({ column: day.sort(Sort.Descending), sortType: 'sortNone' });

    expect(renderedCategories(category).categories).toEqual(['Sunday', 'Monday', 'Tuesday']);
  });

  it('leaves the input table columns untouched', () => {
    const { columnsBefore, columnsAfter } = renderedCategories(
      normalizeColumn(day.sort(Sort.Descending)),
    );

    expect(columnsAfter).toEqual(columnsBefore);
  });
});
