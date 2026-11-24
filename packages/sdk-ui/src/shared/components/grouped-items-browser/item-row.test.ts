import { describe, expect, it } from 'vitest';

import { scrollRowIntoList } from './item-row';

/** Gives an element the box the browser would measure for it, `height` tall from `top`. */
const place = (element: HTMLElement, top: number, height: number) => {
  element.getBoundingClientRect = () => new DOMRect(0, top, 300, height);
};

/** Makes an element scroll, with a scroll position the test can set and read back. */
const scrolling = (element: HTMLElement, scrollTop = 0) => {
  let value = scrollTop;
  Object.defineProperty(element, 'scrollTop', {
    configurable: true,
    get: () => value,
    set: (next: number) => {
      value = next;
    },
  });
  element.style.overflowY = 'auto';
};

/** A page that scrolls, a list in it that scrolls, and a row in the list under a plain wrapper. */
const setupList = (listScrollTop = 0) => {
  const page = document.createElement('div');
  const list = document.createElement('div');
  const wrapper = document.createElement('div');
  const row = document.createElement('div');
  wrapper.append(row);
  list.append(wrapper);
  page.append(list);
  document.body.append(page);
  scrolling(page);
  scrolling(list, listScrollTop);
  place(list, 100, 200);
  return { page, list, row };
};

describe('scrollRowIntoList', () => {
  it('scrolls only the list the row is in, by as much as the row is below it', () => {
    const { page, list, row } = setupList();
    place(row, 350, 20);

    scrollRowIntoList(row);

    expect(list.scrollTop).toBe(70);
    expect(page.scrollTop).toBe(0);
  });

  it('scrolls up to a row above the list, and leaves a row in view where it is', () => {
    const { list, row } = setupList(100);
    place(row, 60, 20);
    scrollRowIntoList(row);
    expect(list.scrollTop).toBe(60);

    place(row, 150, 20);
    scrollRowIntoList(row);
    expect(list.scrollTop).toBe(60);
  });
});
