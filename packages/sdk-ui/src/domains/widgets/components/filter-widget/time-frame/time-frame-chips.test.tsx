/** @vitest-environment jsdom */
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { DEFAULT_DATE_MASK } from '../components/date-text.js';
import type { RelativeSpec } from './time-frame-catalogue';
import { DEFAULT_TIME_FRAME_KEYS, readTimeFramesInput, specKey } from './time-frame-catalogue';
import { TimeFrameChips } from './time-frame-chips';

/** Echoes the key, with the count appended for plural keys — same stub as the dropdown's tests. */
vi.mock('react-i18next', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-i18next')>();
  return {
    ...actual,
    useTranslation: () => ({
      t: (key: string, options?: { count?: number }) =>
        options && typeof options.count === 'number' ? `${key}(${options.count})` : key,
      i18n: { language: 'en-US' },
    }),
  };
});

vi.mock('../components/use-date-mask', () => ({
  useDateMask: () => ({ mask: DEFAULT_DATE_MASK, locale: 'en-US' }),
}));

const DEFAULT_OFFERED = readTimeFramesInput(undefined) as RelativeSpec[];
const TODAY = new Date(2026, 8, 21);

const setup = (props: Partial<React.ComponentProps<typeof TimeFrameChips>> = {}) => {
  const onPick = vi.fn();
  const result = render(
    <TimeFrameChips
      offered={DEFAULT_OFFERED}
      selectedKey={undefined}
      onPick={onPick}
      today={TODAY}
      {...props}
    />,
  );
  return { onPick, ...result };
};

/** Tabs through the row until `target` has keyboard focus — a real focus path, not a dispatched event. */
const tabTo = async (user: ReturnType<typeof userEvent.setup>, target: HTMLElement) => {
  for (let step = 0; step < 20 && document.activeElement !== target; step += 1) {
    await user.tab();
  }
  expect(document.activeElement).toBe(target);
};

const chipKeys = () =>
  within(screen.getByTestId('filter-widget-time-frame-chips'))
    .getAllByRole('button')
    .map((chip) => chip.getAttribute('data-chip-key'))
    .filter(Boolean);

describe('TimeFrameChips — the row', () => {
  it('draws one chip per offered frame, named, in catalogue order', () => {
    setup();
    expect(chipKeys()).toEqual([...DEFAULT_TIME_FRAME_KEYS]);
    expect(screen.getByTestId('filter-widget-time-frame-chip-this:1:Month')).toHaveTextContent(
      'filterWidget.timeFrame.labels.this.month',
    );
  });

  it('draws exactly the curated set it is given', () => {
    setup({ offered: readTimeFramesInput(['last:7:Day', 'this:1:Year']) });
    expect(chipKeys()).toEqual(['last:7:Day', 'this:1:Year']);
  });

  it('is a named group of toggle buttons, only the selected one pressed', () => {
    setup({ selectedKey: 'last:1:Week' });
    expect(screen.getByRole('group', { name: 'filterWidget.timeFrame.listboxLabel' })).toBeTruthy();
    const pressed = screen
      .getAllByRole('button')
      .filter((chip) => chip.getAttribute('aria-pressed') === 'true');
    expect(pressed.map((chip) => chip.getAttribute('data-chip-key'))).toEqual(['last:1:Week']);
    expect(screen.getByTestId('filter-widget-time-frame-chip-last:1:Week')).toHaveAttribute(
      'data-selected',
      'true',
    );
  });

  it('has no × to clear', () => {
    setup({ selectedKey: 'last:1:Week' });
    expect(screen.queryByTestId('filter-widget-select-clear')).toBeNull();
  });
});

describe('TimeFrameChips — picking', () => {
  it('applies a clicked frame at once', () => {
    const { onPick } = setup();
    fireEvent.click(screen.getByTestId('filter-widget-time-frame-chip-this:1:Month'));
    expect(onPick).toHaveBeenCalledTimes(1);
    expect(specKey(onPick.mock.calls[0][0] as RelativeSpec)).toBe('this:1:Month');
  });

  it('clears the filter when the selected chip is clicked again', () => {
    const { onPick } = setup({ selectedKey: 'this:1:Month' });
    fireEvent.click(screen.getByTestId('filter-widget-time-frame-chip-this:1:Month'));
    expect(onPick).toHaveBeenCalledWith(null);
  });

  it('moves the selection when another chip is clicked', () => {
    const { onPick } = setup({ selectedKey: 'this:1:Month' });
    fireEvent.click(screen.getByTestId('filter-widget-time-frame-chip-last:1:Month'));
    expect(specKey(onPick.mock.calls[0][0] as RelativeSpec)).toBe('last:1:Month');
  });
});

describe('TimeFrameChips — tooltip', () => {
  it('shows the resolved range on hover, one date for a one-day frame', () => {
    setup();
    fireEvent.mouseEnter(screen.getByTestId('filter-widget-time-frame-chip-this:1:Month'));
    expect(screen.getByTestId('filter-widget-time-frame-chip-tooltip')).toHaveTextContent(
      'Sep 1, 2026 – Sep 30, 2026',
    );
    fireEvent.mouseLeave(screen.getByTestId('filter-widget-time-frame-chip-this:1:Month'));
    fireEvent.mouseEnter(screen.getByTestId('filter-widget-time-frame-chip-this:1:Day'));
    expect(screen.getByTestId('filter-widget-time-frame-chip-tooltip')).toHaveTextContent(
      /^Sep 21, 2026$/,
    );
  });

  it('stays while the pointer moves from the chip onto it, and closes once it leaves', () => {
    vi.useFakeTimers();
    try {
      setup();
      const chip = screen.getByTestId('filter-widget-time-frame-chip-this:1:Month');
      fireEvent.mouseEnter(chip);
      expect(chip).toHaveAttribute('aria-describedby', expect.stringMatching(/-tip$/));

      fireEvent.mouseLeave(chip);
      const tooltip = screen.getByTestId('filter-widget-time-frame-chip-tooltip');
      fireEvent.mouseEnter(tooltip);
      act(() => {
        vi.advanceTimersByTime(500);
      });
      expect(screen.getByTestId('filter-widget-time-frame-chip-tooltip')).toBeTruthy();

      fireEvent.mouseLeave(tooltip);
      act(() => {
        vi.advanceTimersByTime(500);
      });
      expect(screen.queryByTestId('filter-widget-time-frame-chip-tooltip')).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('stays while its chip keeps keyboard focus, whatever the pointer does', async () => {
    vi.useFakeTimers();
    try {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      setup();
      const chip = screen.getByTestId('filter-widget-time-frame-chip-this:1:Month');
      await tabTo(user, chip);
      await user.hover(chip);
      await user.unhover(chip);
      act(() => {
        vi.advanceTimersByTime(500);
      });
      expect(screen.getByTestId('filter-widget-time-frame-chip-tooltip')).toBeTruthy();

      // Focus moves on to `Last month`: the tooltip follows it.
      await user.tab();
      expect(screen.getByTestId('filter-widget-time-frame-chip-tooltip')).toHaveTextContent(
        'Aug 1, 2026 – Aug 31, 2026',
      );
    } finally {
      vi.useRealTimers();
    }
  });

  it('closes shortly after the pointer leaves the chip for elsewhere', () => {
    vi.useFakeTimers();
    try {
      setup();
      const chip = screen.getByTestId('filter-widget-time-frame-chip-this:1:Month');
      fireEvent.mouseEnter(chip);
      fireEvent.mouseLeave(chip);
      act(() => {
        vi.advanceTimersByTime(500);
      });
      expect(screen.queryByTestId('filter-widget-time-frame-chip-tooltip')).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('shows on keyboard focus too, and Escape closes it', async () => {
    const user = userEvent.setup();
    setup();
    const chip = screen.getByTestId('filter-widget-time-frame-chip-last:1:Month');
    await tabTo(user, chip);
    expect(screen.getByTestId('filter-widget-time-frame-chip-tooltip')).toHaveTextContent(
      'Aug 1, 2026 – Aug 31, 2026',
    );
    await user.keyboard('{Escape}');
    expect(screen.queryByTestId('filter-widget-time-frame-chip-tooltip')).toBeNull();
  });

  it('describes the focused chip by its tooltip, so a screen reader reads the dates too', async () => {
    const user = userEvent.setup();
    setup();
    const chip = screen.getByTestId('filter-widget-time-frame-chip-last:1:Month');
    await tabTo(user, chip);
    const tooltip = screen.getByTestId('filter-widget-time-frame-chip-tooltip');
    expect(tooltip).toHaveAttribute('role', 'tooltip');
    expect(chip.getAttribute('aria-describedby')).toBe(tooltip.id);

    await user.tab();
    expect(chip).not.toHaveAttribute('aria-describedby');
  });
});

describe('TimeFrameChips — Align Horizontally', () => {
  it.each([
    ['left', 'flex-start'],
    ['center', 'center'],
    ['right', 'flex-end'],
  ] as const)('places a row of chips %s', (align, justify) => {
    setup({ align });
    expect(screen.getByTestId('filter-widget-time-frame-chips')).toHaveAttribute(
      'data-align',
      align,
    );
    expect(screen.getByTestId('filter-widget-time-frame-chips-row')).toHaveStyle({
      justifyContent: justify,
    });
  });

  it('aligns the no-frames text the same way', () => {
    setup({ offered: [], align: 'right' });
    expect(screen.getByTestId('filter-widget-time-frame-chips-empty')).toHaveStyle({
      textAlign: 'right',
    });
  });
});

describe('TimeFrameChips — no frame left', () => {
  it('says so in place of the chips', () => {
    setup({ offered: [] });
    expect(screen.queryByTestId('filter-widget-time-frame-chips')).toBeNull();
    expect(screen.getByTestId('filter-widget-time-frame-chips-empty')).toHaveTextContent(
      'filterWidget.timeFrame.noFramesAvailable',
    );
  });
});

describe('TimeFrameChips — +N', () => {
  /* A 500px row of 60px chips and a 30px +N: 7 of the default 11 fit beside +N, 4 behind it. */
  let rowWidth = 500;
  let restore: () => void;

  beforeEach(() => {
    const originalObserver = globalThis.ResizeObserver;
    const clientWidth = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientWidth');
    globalThis.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
      configurable: true,
      get() {
        return rowWidth;
      },
    });
    const rect = vi
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockImplementation(function getRect(this: HTMLElement) {
        const width = this.hasAttribute('data-chip-more')
          ? 30
          : this.hasAttribute('data-chip-id')
          ? 60
          : 0;
        return DOMRect.fromRect({ width, height: 28 });
      });
    restore = () => {
      globalThis.ResizeObserver = originalObserver;
      if (clientWidth) Object.defineProperty(HTMLElement.prototype, 'clientWidth', clientWidth);
      rect.mockRestore();
    };
  });

  afterEach(() => {
    restore();
    rowWidth = 500;
  });

  const HIDDEN = DEFAULT_TIME_FRAME_KEYS.slice(7);

  it('folds what does not fit behind a +N chip named by its count', () => {
    setup();
    expect(chipKeys()).toEqual(DEFAULT_TIME_FRAME_KEYS.slice(0, 7));
    const more = screen.getByTestId('filter-widget-time-frame-chips-more');
    expect(more).toHaveTextContent('+4');
    expect(more).toHaveAttribute('aria-label', 'filterWidget.timeFrame.moreFrames(4)');
    expect(more).toHaveAttribute('aria-haspopup', 'listbox');
    expect(more).toHaveAttribute('aria-expanded', 'false');
  });

  it('opens a menu of the hidden frames, in catalogue order, with the preview bar under it', () => {
    setup();
    fireEvent.click(screen.getByTestId('filter-widget-time-frame-chips-more'));
    const menu = screen.getByTestId('filter-widget-time-frame-chips-menu');
    const rows = within(menu).getAllByRole('option');
    expect(rows.map((row) => row.getAttribute('data-chip-key'))).toEqual(HIDDEN);
    expect(within(menu).queryByRole('searchbox')).toBeNull();
    expect(within(menu).getByTestId('filter-widget-time-frame-preview')).toBeTruthy();
  });

  it('previews the dates of the row under the pointer', () => {
    setup();
    fireEvent.click(screen.getByTestId('filter-widget-time-frame-chips-more'));
    fireEvent.mouseEnter(screen.getByTestId('filter-widget-time-frame-chips-menu-row-this:1:Year'));
    const preview = screen.getByTestId('filter-widget-time-frame-preview');
    expect(preview).toHaveAttribute('data-state', 'hovered');
    expect(preview).toHaveTextContent('Jan 1, 2026 – Dec 31, 2026');
  });

  it('picks a frame from the menu and closes it', () => {
    const { onPick } = setup();
    fireEvent.click(screen.getByTestId('filter-widget-time-frame-chips-more'));
    fireEvent.click(screen.getByTestId('filter-widget-time-frame-chips-menu-row-this:1:Year'));
    expect(specKey(onPick.mock.calls[0][0] as RelativeSpec)).toBe('this:1:Year');
    expect(screen.queryByTestId('filter-widget-time-frame-chips-menu')).toBeNull();
  });

  it('surfaces a frame picked from +N into the last visible slot', () => {
    setup({ selectedKey: 'last:1:Year' });
    const keys = chipKeys();
    expect(keys[keys.length - 1]).toBe('last:1:Year');
    expect(keys.slice(0, -1)).toEqual(DEFAULT_TIME_FRAME_KEYS.slice(0, 6));
  });

  it.each([
    [
      'Enter on the focused chip',
      (user: ReturnType<typeof userEvent.setup>) => user.keyboard('{Enter}'),
    ],
    [
      'a click on it',
      (user: ReturnType<typeof userEvent.setup>) =>
        user.click(screen.getByTestId('filter-widget-time-frame-chip-last:1:Year')),
    ],
  ])(
    'keeps focus in the row when %s clears a frame surfaced from +N and takes its chip away',
    async (_, clear) => {
      const user = userEvent.setup();
      const { rerender, onPick } = setup({ selectedKey: 'last:1:Year' });
      await tabTo(user, screen.getByTestId('filter-widget-time-frame-chip-last:1:Year'));
      await clear(user);
      expect(onPick).toHaveBeenCalledTimes(1);
      rerender(
        <TimeFrameChips
          offered={DEFAULT_OFFERED}
          selectedKey={undefined}
          onPick={onPick}
          today={TODAY}
        />,
      );
      expect(screen.queryByTestId('filter-widget-time-frame-chip-last:1:Year')).toBeNull();
      expect(document.activeElement).toBe(
        screen.getByTestId(`filter-widget-time-frame-chip-${DEFAULT_TIME_FRAME_KEYS[6]}`),
      );
    },
  );

  it('closes the menu once nothing is behind +N, so it does not reopen when the row narrows', async () => {
    const resizes: Array<() => void> = [];
    globalThis.ResizeObserver = class implements ResizeObserver {
      constructor(callback: ResizeObserverCallback) {
        resizes.push(() => callback([], this));
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    };
    const resize = (width: number) => {
      rowWidth = width;
      act(() => resizes.forEach((callback) => callback()));
    };
    const user = userEvent.setup();
    setup();
    await user.click(screen.getByTestId('filter-widget-time-frame-chips-more'));
    expect(screen.getByTestId('filter-widget-time-frame-chips-menu')).toBeTruthy();
    resize(2000);
    expect(screen.queryByTestId('filter-widget-time-frame-chips-more')).toBeNull();
    // the menu held focus; it moves to the last chip, where +N stood, not to the page
    expect(document.activeElement).toBe(
      screen.getByTestId(`filter-widget-time-frame-chip-${DEFAULT_TIME_FRAME_KEYS[10]}`),
    );
    resize(500);
    expect(screen.getByTestId('filter-widget-time-frame-chips-more')).toHaveAttribute(
      'aria-expanded',
      'false',
    );
    expect(screen.queryByTestId('filter-widget-time-frame-chips-menu')).toBeNull();
  });

  it('moves focus to +N when a resize puts the focused chip behind it', async () => {
    const resizes: Array<() => void> = [];
    globalThis.ResizeObserver = class implements ResizeObserver {
      constructor(callback: ResizeObserverCallback) {
        resizes.push(() => callback([], this));
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    };
    const user = userEvent.setup();
    setup();
    const seventh = screen.getByTestId(
      `filter-widget-time-frame-chip-${DEFAULT_TIME_FRAME_KEYS[6]}`,
    );
    await tabTo(user, seventh);
    /* 400px fits five 60px chips beside +N: the seventh chip goes behind it. */
    rowWidth = 400;
    act(() => resizes.forEach((callback) => callback()));
    expect(chipKeys()).not.toContain(DEFAULT_TIME_FRAME_KEYS[6]);
    expect(document.activeElement).toBe(screen.getByTestId('filter-widget-time-frame-chips-more'));
  });

  it('leaves focus where the user put it when the menu was dismissed from outside', async () => {
    const resizes: Array<() => void> = [];
    globalThis.ResizeObserver = class implements ResizeObserver {
      constructor(callback: ResizeObserverCallback) {
        resizes.push(() => callback([], this));
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    };
    const user = userEvent.setup();
    setup();
    render(<button type="button">Outside</button>);
    const outside = screen.getByRole('button', { name: 'Outside' });
    await user.click(screen.getByTestId('filter-widget-time-frame-chips-more'));
    await user.click(outside);
    expect(screen.queryByTestId('filter-widget-time-frame-chips-menu')).toBeNull();
    expect(document.activeElement).toBe(outside);
    rowWidth = 2000;
    act(() => resizes.forEach((callback) => callback()));
    expect(screen.queryByTestId('filter-widget-time-frame-chips-more')).toBeNull();
    expect(document.activeElement).toBe(outside);
  });

  it('drops the menu highlight once a resize brings that frame back into the row', async () => {
    const resizes: Array<() => void> = [];
    globalThis.ResizeObserver = class implements ResizeObserver {
      constructor(callback: ResizeObserverCallback) {
        resizes.push(() => callback([], this));
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    };
    const user = userEvent.setup();
    const { onPick } = setup();
    await user.click(screen.getByTestId('filter-widget-time-frame-chips-more'));
    await user.keyboard('{ArrowDown}');
    const list = within(screen.getByTestId('filter-widget-time-frame-chips-menu')).getByRole(
      'listbox',
    );
    /* The row's DOM id is positional (a value can hold spaces); the row it names is the frame's. */
    const activeRowId = list.getAttribute('aria-activedescendant') as string;
    expect(document.getElementById(activeRowId)).toHaveAttribute('data-chip-key', HIDDEN[0]);
    /* 560px fits eight 60px chips beside +N: the highlighted frame joins the row, three stay behind. */
    rowWidth = 560;
    act(() => resizes.forEach((callback) => callback()));
    expect(chipKeys()).toContain(HIDDEN[0]);
    expect(screen.getByTestId('filter-widget-time-frame-chips-more')).toHaveTextContent('+3');
    expect(list).not.toHaveAttribute('aria-activedescendant');
    await user.keyboard('{Enter}');
    expect(onPick).not.toHaveBeenCalled();
  });

  it('stacks on a narrow widget, Align Horizontally placing the chips across the column', () => {
    rowWidth = 150;
    setup({ align: 'center' });
    expect(screen.getByTestId('filter-widget-time-frame-chips')).toHaveAttribute(
      'data-layout',
      'stack',
    );
    expect(screen.getByTestId('filter-widget-time-frame-chips-row')).toHaveStyle({
      flexDirection: 'column',
      alignItems: 'center',
    });
  });

  it('works from the keyboard: arrows move, Enter picks, Escape closes back to +N', () => {
    const { onPick } = setup();
    const more = screen.getByTestId('filter-widget-time-frame-chips-more');
    fireEvent.click(more);
    const list = within(screen.getByTestId('filter-widget-time-frame-chips-menu')).getByRole(
      'listbox',
    );
    expect(document.activeElement).toBe(list);
    fireEvent.keyDown(list, { key: 'ArrowDown' });
    fireEvent.keyDown(list, { key: 'ArrowDown' });
    fireEvent.keyDown(list, { key: 'Enter' });
    expect(specKey(onPick.mock.calls[0][0] as RelativeSpec)).toBe(HIDDEN[1]);
    expect(document.activeElement).toBe(more);

    fireEvent.click(more);
    fireEvent.keyDown(
      within(screen.getByTestId('filter-widget-time-frame-chips-menu')).getByRole('listbox'),
      { key: 'Escape' },
    );
    expect(screen.queryByTestId('filter-widget-time-frame-chips-menu')).toBeNull();
    expect(document.activeElement).toBe(more);
  });
});
