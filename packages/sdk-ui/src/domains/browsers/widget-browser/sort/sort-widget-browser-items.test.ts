import { measureFactory } from '@sisense/sdk-data';

import * as DM from '@/__test-helpers__/sample-ecommerce';

import type { WidgetBrowserItemProps } from '../types';
import { sortWidgetBrowserItems } from './sort-widget-browser-items';

const widget = (
  id: string,
  extras: Partial<Pick<WidgetBrowserItemProps, 'author' | 'lastModified' | 'dashboardTitle'>> & {
    title?: string;
  } = {},
): WidgetBrowserItemProps => ({
  id,
  widgetType: 'chart',
  chartType: 'column',
  dataSource: DM.DataSource,
  dataOptions: { category: [DM.Category.Category], value: [], breakBy: [] },
  ...extras,
});

const ids = (items: readonly WidgetBrowserItemProps[]) => items.map(({ id }) => id);

describe('sortWidgetBrowserItems', () => {
  const items = [
    widget('b', { title: 'Beta', author: 'Zoe', lastModified: '2025-01-02T00:00:00Z' }),
    widget('none'),
    widget('a', { title: 'alpha', author: 'Adam', lastModified: '2025-03-01T00:00:00Z' }),
    widget('c', { title: 'Gamma 10', lastModified: 'not a date' }),
    widget('d', { title: 'Gamma 9' }),
  ];

  it('keeps the given order without a sort', () => {
    expect(ids(sortWidgetBrowserItems(items, undefined))).toEqual(['b', 'none', 'a', 'c', 'd']);
  });

  it('sorts by name, ignoring case and reading numbers as numbers, untitled widgets last', () => {
    expect(
      ids(sortWidgetBrowserItems(items, { columnId: 'name', direction: 'ascending' })),
    ).toEqual(['a', 'b', 'd', 'c', 'none']);
  });

  it('turns the order round when descending, still keeping widgets without a value last', () => {
    expect(
      ids(sortWidgetBrowserItems(items, { columnId: 'name', direction: 'descending' })),
    ).toEqual(['c', 'd', 'b', 'a', 'none']);
  });

  it('sorts by the modified date, skipping dates it cannot read', () => {
    expect(
      ids(sortWidgetBrowserItems(items, { columnId: 'lastModified', direction: 'descending' })),
    ).toEqual(['a', 'b', 'none', 'c', 'd']);
  });

  it('sorts by author', () => {
    expect(
      ids(sortWidgetBrowserItems(items, { columnId: 'author', direction: 'ascending' })),
    ).toEqual(['a', 'b', 'none', 'c', 'd']);
  });

  it('sorts by the names of the measures', () => {
    const withMeasure = (id: string, measureName: string): WidgetBrowserItemProps => ({
      id,
      widgetType: 'chart',
      chartType: 'column',
      dataSource: DM.DataSource,
      dataOptions: {
        category: [],
        value: [measureFactory.sum(DM.Commerce.Revenue, measureName)],
        breakBy: [],
      },
    });
    const sorted = sortWidgetBrowserItems(
      [withMeasure('x', 'Revenue'), withMeasure('y', 'Cost'), widget('z')],
      { columnId: 'measures', direction: 'ascending' },
    );
    expect(ids(sorted)).toEqual(['y', 'x', 'z']);
  });

  it('keeps the given order for a column it does not know', () => {
    expect(
      ids(sortWidgetBrowserItems(items, { columnId: 'unknown', direction: 'ascending' })),
    ).toEqual(['b', 'none', 'a', 'c', 'd']);
  });

  it('does not change the input', () => {
    const copy = [...items];
    sortWidgetBrowserItems(items, { columnId: 'name', direction: 'ascending' });
    expect(items).toEqual(copy);
  });
});
