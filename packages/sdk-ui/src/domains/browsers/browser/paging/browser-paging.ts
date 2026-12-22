/** Page sizes offered when the caller names none: 12 rows by default, then 24 and 48. */
export const DEFAULT_BROWSER_PAGE_SIZE_OPTIONS: readonly number[] = [12, 24, 48];

/** One page of a list, with where it sits in the whole list. */
export type BrowserPage<T> = {
  /** The items on the page. */
  readonly items: readonly T[];
  /** Zero-based index of the page, clamped to the pages that exist. */
  readonly pageIndex: number;
  /** Number of pages; at least 1, even for an empty list. */
  readonly pageCount: number;
  /** One-based position of the first item on the page; 0 for an empty list. */
  readonly from: number;
  /** One-based position of the last item on the page; 0 for an empty list. */
  readonly to: number;
};

/**
 * Cuts one page out of a list.
 *
 * @param items - The whole list, in display order.
 * @param pageIndex - Zero-based index of the wanted page. Past the last page it gives the last one.
 * @param pageSize - Items per page; values below 1 count as 1.
 * @returns The page and its position in the list.
 */
export const getBrowserPage = <T>(
  items: readonly T[],
  pageIndex: number,
  pageSize: number,
): BrowserPage<T> => {
  const size = Math.max(1, Math.floor(pageSize));
  const pageCount = Math.max(1, Math.ceil(items.length / size));
  const index = Math.min(Math.max(0, Math.floor(pageIndex)), pageCount - 1);
  const start = index * size;
  const pageItems = items.slice(start, start + size);
  return {
    items: pageItems,
    pageIndex: index,
    pageCount,
    from: pageItems.length === 0 ? 0 : start + 1,
    to: start + pageItems.length,
  };
};

/**
 * @param pageSizeOptions - Page sizes the caller offers.
 * @returns The positive whole sizes among them, without repeats, in their order; the defaults when
 * none is left.
 */
export const sanitizePageSizeOptions = (
  pageSizeOptions: readonly number[] | undefined,
): readonly number[] => {
  const valid = [
    ...new Set((pageSizeOptions ?? []).filter((size) => Number.isInteger(size) && size > 0)),
  ];
  return valid.length > 0 ? valid : DEFAULT_BROWSER_PAGE_SIZE_OPTIONS;
};

/** Most pages a pager lists in full; past this it lists the first, the last and those near the current one. */
const MAX_LISTED_PAGES = 7;

/**
 * The page numbers a pager shows, with `'gap'` where it skips some: every page up to seven
 * pages; past that the first and last pages, the current one with its neighbours (the first or
 * last four near either end), and a gap wherever numbers are skipped.
 *
 * @param page - One-based number of the current page.
 * @param pageCount - Number of pages.
 * @returns One-based page numbers in order, with `'gap'` between non-adjacent ones.
 */
export const getBrowserPageList = (page: number, pageCount: number): (number | 'gap')[] => {
  if (pageCount <= MAX_LISTED_PAGES) {
    return Array.from({ length: pageCount }, (_, index) => index + 1);
  }
  const near =
    page <= 3
      ? [1, 2, 3, 4]
      : page >= pageCount - 2
      ? [pageCount - 3, pageCount - 2, pageCount - 1, pageCount]
      : [page - 1, page, page + 1];
  const numbers = [...new Set([1, ...near, pageCount])].sort((a, b) => a - b);
  return numbers.flatMap((number, index): (number | 'gap')[] =>
    index > 0 && number - numbers[index - 1] > 1 ? ['gap', number] : [number],
  );
};
