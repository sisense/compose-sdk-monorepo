/**
 * Measures the width of the browser window's vertical scrollbar.
 *
 * @returns The scrollbar width in pixels, or `0` outside a browser.
 */
export const getScrollbarWidth = (): number => {
  if (
    typeof window === 'undefined' ||
    typeof document === 'undefined' ||
    !document.body ||
    typeof window.innerWidth !== 'number' ||
    typeof document.body.clientWidth !== 'number'
  ) {
    return 0;
  }

  return Math.max(0, window.innerWidth - document.body.clientWidth);
};
