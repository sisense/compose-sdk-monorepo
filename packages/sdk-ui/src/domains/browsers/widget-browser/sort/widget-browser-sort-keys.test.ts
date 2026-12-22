import {
  getWidgetBrowserSortKey,
  isWidgetBrowserSortKey,
  pickWidgetBrowserSort,
} from './widget-browser-sort-keys';

describe('widget browser sort keys', () => {
  it('reads an unsorted list as Recent, and a sorted one as its column', () => {
    expect(getWidgetBrowserSortKey(undefined)).toBe('recent');
    expect(getWidgetBrowserSortKey({ columnId: 'dimensions', direction: 'ascending' })).toBe(
      'dimensions',
    );
  });

  it('offers only its own orders', () => {
    expect(isWidgetBrowserSortKey('author')).toBe(true);
    expect(isWidgetBrowserSortKey('dimensions')).toBe(false);
  });

  it('drops the sort for Recent', () => {
    expect(
      pickWidgetBrowserSort({ columnId: 'name', direction: 'ascending' }, 'recent'),
    ).toBeUndefined();
  });

  it('starts Last modified with the newest, and every other order from A', () => {
    expect(pickWidgetBrowserSort(undefined, 'lastModified')).toEqual({
      columnId: 'lastModified',
      direction: 'descending',
    });
    expect(
      pickWidgetBrowserSort({ columnId: 'lastModified', direction: 'ascending' }, 'author'),
    ).toEqual({ columnId: 'author', direction: 'ascending' });
  });

  it('turns the order in use round when it is picked again', () => {
    expect(pickWidgetBrowserSort({ columnId: 'name', direction: 'ascending' }, 'name')).toEqual({
      columnId: 'name',
      direction: 'descending',
    });
    expect(pickWidgetBrowserSort({ columnId: 'name', direction: 'descending' }, 'name')).toEqual({
      columnId: 'name',
      direction: 'ascending',
    });
  });
});
