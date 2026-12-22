import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Dropdown } from './dropdown';

vi.mock('react-i18next', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-i18next')>();
  return { ...actual, useTranslation: () => ({ t: (key: string) => key }) };
});

const ITEMS = [
  { id: 'a', label: 'A' },
  { id: 'b', label: 'B' },
];

// Outlasts the list's scroll throttle, so the next scroll reports straight away.
const PAST_THROTTLE_MS = 400;

/** Scrolls the list to `top`, as a browser would, with 300px of it scrollable. */
const scrollListTo = (top: number) => {
  const list = screen.getByTestId('filter-widget-select-list');
  Object.defineProperty(list, 'scrollHeight', { configurable: true, value: 400 });
  Object.defineProperty(list, 'clientHeight', { configurable: true, value: 100 });
  Object.defineProperty(list, 'scrollTop', { configurable: true, value: top });
  fireEvent.scroll(list);
  act(() => {
    vi.advanceTimersByTime(PAST_THROTTLE_MS);
  });
};

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('Dropdown — scroll reporting', () => {
  it('reports how far down the list is and which way it moved', () => {
    const onScroll = vi.fn();
    render(<Dropdown items={ITEMS} onScroll={onScroll} />);

    scrollListTo(150);
    expect(onScroll).toHaveBeenLastCalledWith({ top: 0.5, direction: 'down' });

    scrollListTo(60);
    expect(onScroll).toHaveBeenLastCalledWith({ top: 0.2, direction: 'up' });

    scrollListTo(300);
    expect(onScroll).toHaveBeenLastCalledWith({ top: 1, direction: 'down' });
  });

  it('judges the direction against the last position even after the handler changes', () => {
    const first = vi.fn();
    const next = vi.fn();
    const { rerender } = render(<Dropdown items={ITEMS} onScroll={first} />);
    scrollListTo(150);

    rerender(<Dropdown items={ITEMS} onScroll={next} />);
    scrollListTo(90);

    expect(next).toHaveBeenLastCalledWith({ top: 0.3, direction: 'up' });
  });

  it('drops a pending trailing report once the list unmounts', () => {
    const onScroll = vi.fn();
    const { unmount } = render(<Dropdown items={ITEMS} onScroll={onScroll} />);
    const list = screen.getByTestId('filter-widget-select-list');
    Object.defineProperty(list, 'scrollHeight', { configurable: true, value: 400 });
    Object.defineProperty(list, 'clientHeight', { configurable: true, value: 100 });
    Object.defineProperty(list, 'scrollTop', { configurable: true, value: 30 });
    fireEvent.scroll(list);
    Object.defineProperty(list, 'scrollTop', { configurable: true, value: 60 });
    fireEvent.scroll(list);
    expect(onScroll).toHaveBeenCalledTimes(1);

    unmount();
    act(() => {
      vi.advanceTimersByTime(PAST_THROTTLE_MS);
    });

    expect(onScroll).toHaveBeenCalledTimes(1);
  });
});
