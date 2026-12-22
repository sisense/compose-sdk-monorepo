import { describe, expect, it } from 'vitest';

import {
  DEFAULT_BROWSER_PAGE_SIZE_OPTIONS,
  getBrowserPage,
  getBrowserPageList,
  sanitizePageSizeOptions,
} from './browser-paging';

const range = (count: number) => Array.from({ length: count }, (_, index) => index + 1);

describe('getBrowserPage', () => {
  it('cuts the first page of a list', () => {
    expect(getBrowserPage(range(30), 0, 12)).toEqual({
      items: range(12),
      pageIndex: 0,
      pageCount: 3,
      from: 1,
      to: 12,
    });
  });

  it('gives a short last page', () => {
    const page = getBrowserPage(range(30), 2, 12);
    expect(page.items).toEqual([25, 26, 27, 28, 29, 30]);
    expect(page).toMatchObject({ from: 25, to: 30, pageCount: 3 });
  });

  it('clamps a page index past the last page to the last page', () => {
    expect(getBrowserPage(range(5), 3, 12)).toMatchObject({ pageIndex: 0, from: 1, to: 5 });
  });

  it('gives one empty page for an empty list', () => {
    expect(getBrowserPage([], 0, 12)).toEqual({
      items: [],
      pageIndex: 0,
      pageCount: 1,
      from: 0,
      to: 0,
    });
  });
});

describe('sanitizePageSizeOptions', () => {
  it('keeps positive whole sizes once, in their order', () => {
    expect(sanitizePageSizeOptions([24, 0, 12, 24, -1, 1.5])).toEqual([24, 12]);
  });

  it('falls back to 12, 24 and 48 when no size is usable', () => {
    expect(sanitizePageSizeOptions(undefined)).toBe(DEFAULT_BROWSER_PAGE_SIZE_OPTIONS);
    expect(sanitizePageSizeOptions([0])).toEqual([12, 24, 48]);
  });
});

describe('getBrowserPageList', () => {
  it('lists every page up to seven pages', () => {
    expect(getBrowserPageList(1, 1)).toEqual([1]);
    expect(getBrowserPageList(4, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it('lists the first four pages and the last one near the start', () => {
    expect(getBrowserPageList(2, 10)).toEqual([1, 2, 3, 4, 'gap', 10]);
  });

  it('lists the current page with its neighbours in the middle', () => {
    expect(getBrowserPageList(5, 10)).toEqual([1, 'gap', 4, 5, 6, 'gap', 10]);
  });

  it('lists the first page and the last four near the end', () => {
    expect(getBrowserPageList(9, 10)).toEqual([1, 'gap', 7, 8, 9, 10]);
  });

  it('leaves no gap between adjacent pages', () => {
    expect(getBrowserPageList(4, 8)).toEqual([1, 'gap', 3, 4, 5, 'gap', 8]);
    expect(getBrowserPageList(3, 8)).toEqual([1, 2, 3, 4, 'gap', 8]);
  });
});
