/** @vitest-environment jsdom */
import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { Member } from '@/domains/filters/components/member-filter-tile/members-reducer';

import { selectedChipKey, ValueChips } from './value-chips';

/** Echoes the key, with the count appended for plural keys — same stub as the Time Frame chips' tests. */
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

const members = (...titles: string[]): Member[] => titles.map((title) => ({ key: title, title }));
const MEMBERS = members('Apparel', 'Books', 'Cameras');

const setup = (props: Partial<React.ComponentProps<typeof ValueChips>> = {}) => {
  const onPick = vi.fn();
  const result = render(
    <ValueChips
      members={MEMBERS}
      selectedMembers={[]}
      excludeMembers={false}
      onPick={onPick}
      {...props}
    />,
  );
  return { onPick, ...result };
};

const chipKeys = () =>
  within(screen.getByTestId('filter-widget-value-chips-row'))
    .getAllByRole('button')
    .map((chip) => chip.getAttribute('data-chip-key'))
    .filter((key) => key !== null);

describe('selectedChipKey', () => {
  it('is nothing for include-all', () => {
    expect(selectedChipKey([], false)).toBeNull();
  });

  it('is the one selected value', () => {
    expect(selectedChipKey([{ key: 'Books', title: 'Books' }], false)).toBe('Books');
  });

  it('is the first selected value when the filter holds several (AC-28)', () => {
    expect(
      selectedChipKey(
        [
          { key: 'Books', title: 'Books' },
          { key: 'Cameras', title: 'Cameras' },
        ],
        false,
      ),
    ).toBe('Books');
  });

  it('is the first value in saved order, not in chip order (AC-28)', () => {
    /* Zebra comes first among the chips; the filter saved it second. */
    expect(
      selectedChipKey(
        [
          { key: 'Zebra', title: 'Zebra' },
          { key: 'Books', title: 'Books' },
        ],
        false,
        ['Books', 'Zebra'],
      ),
    ).toBe('Books');
  });

  it('matches numeric saved members by their key', () => {
    expect(
      selectedChipKey(
        [
          { key: '7', title: '7' },
          { key: '3', title: '3' },
        ],
        false,
        [3, 7],
      ),
    ).toBe('3');
  });

  it('skips a deactivated value', () => {
    expect(
      selectedChipKey(
        [
          { key: 'Books', title: 'Books', inactive: true },
          { key: 'Cameras', title: 'Cameras' },
        ],
        false,
      ),
    ).toBe('Cameras');
  });

  it('is nothing for an exclude (AC-28)', () => {
    expect(selectedChipKey([{ key: 'Books', title: 'Books' }], true)).toBeNull();
  });

  it('keeps an empty-string value', () => {
    expect(selectedChipKey([{ key: '', title: '' }], false)).toBe('');
  });
});

describe('ValueChips — the row', () => {
  it('draws one chip per value, in the order given, labelled with its title (AC-4)', () => {
    setup();
    expect(chipKeys()).toEqual(['Apparel', 'Books', 'Cameras']);
    expect(screen.getByTestId('filter-widget-value-chip-Books')).toHaveTextContent('Books');
  });

  it('is a named group of toggle buttons with the test hooks (AC-22, AC-25)', () => {
    setup({ selectedMembers: [{ key: 'Books', title: 'Books' }] });
    const group = screen.getByRole('group', { name: 'filterWidget.chips.listboxLabel' });
    expect(group).toHaveAttribute('data-testid', 'filter-widget-value-chips');
    const books = screen.getByTestId('filter-widget-value-chip-Books');
    expect(books.tagName).toBe('BUTTON');
    expect(books).toHaveAttribute('aria-pressed', 'true');
    expect(books).toHaveAttribute('data-selected', 'true');
    expect(screen.getByTestId('filter-widget-value-chip-Apparel')).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  it('labels an empty-string value "(blank)", as the List does (AC-4)', () => {
    setup({ members: members('', 'Books') });
    const empty = screen.getByTestId('filter-widget-value-chip-');
    expect(empty).toHaveTextContent('filterWidget.blankValue');
    expect(empty).toHaveAccessibleName('filterWidget.blankValue');
    expect(screen.getByTestId('filter-widget-value-chip-Books')).toHaveAccessibleName('Books');
  });

  it('shows the first of several selected values as the selected chip (AC-28)', () => {
    setup({
      selectedMembers: [
        { key: 'Books', title: 'Books' },
        { key: 'Cameras', title: 'Cameras' },
      ],
    });
    const pressed = screen
      .getAllByRole('button')
      .filter((chip) => chip.getAttribute('aria-pressed') === 'true');
    expect(pressed.map((chip) => chip.getAttribute('data-chip-key'))).toEqual(['Books']);
  });

  it('selects nothing for an exclude (AC-28)', () => {
    setup({ selectedMembers: [{ key: 'Books', title: 'Books' }], excludeMembers: true });
    expect(
      screen.getAllByRole('button').filter((chip) => chip.getAttribute('aria-pressed') === 'true'),
    ).toHaveLength(0);
  });
});

describe('ValueChips — picking', () => {
  it('publishes the clicked value (AC-6)', () => {
    const { onPick } = setup();
    fireEvent.click(screen.getByTestId('filter-widget-value-chip-Books'));
    expect(onPick).toHaveBeenCalledWith('Books');
  });

  it('clears when the selected chip is clicked again (AC-7)', () => {
    const { onPick } = setup({ selectedMembers: [{ key: 'Books', title: 'Books' }] });
    fireEvent.click(screen.getByTestId('filter-widget-value-chip-Books'));
    expect(onPick).toHaveBeenCalledWith(null);
  });

  it('moves the selection to a different chip (AC-7)', () => {
    const { onPick } = setup({ selectedMembers: [{ key: 'Books', title: 'Books' }] });
    fireEvent.click(screen.getByTestId('filter-widget-value-chip-Cameras'));
    expect(onPick).toHaveBeenCalledWith('Cameras');
  });

  it('picks an empty-string value like any other (AC-4)', () => {
    const { onPick } = setup({ members: members('', 'Books') });
    fireEvent.click(screen.getByTestId('filter-widget-value-chip-'));
    expect(onPick).toHaveBeenCalledWith('');
  });

  it('has no × anywhere (AC-7)', () => {
    setup({ selectedMembers: [{ key: 'Books', title: 'Books' }] });
    expect(screen.queryByRole('button', { name: /clear/i })).toBeNull();
  });
});

describe('ValueChips — +N and its menu', () => {
  /* A 500px row of 60px chips and a 30px +N: 7 chips fit beside +N. */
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

  /** `count` values named `Value 01`, `Value 02`, … — with spaces, as column values have. */
  const manyValues = (count: number) =>
    members(...Array.from({ length: count }, (_, i) => `Value ${String(i + 1).padStart(2, '0')}`));

  const openMenu = () => {
    fireEvent.click(screen.getByTestId('filter-widget-value-chips-more'));
    return screen.getByTestId('filter-widget-value-chips-menu');
  };

  it('folds the rest behind +N, named by its count (AC-10, AC-22)', () => {
    setup({ members: manyValues(12) });
    expect(chipKeys()).toHaveLength(7);
    const more = screen.getByTestId('filter-widget-value-chips-more');
    expect(more).toHaveTextContent('+5');
    expect(more).toHaveAttribute('aria-label', 'filterWidget.chips.moreValues(5)');
    expect(more).toHaveAttribute('aria-haspopup', 'listbox');
  });

  /* A switched-off filter: the selection stays readable, nothing takes focus or a click. */
  it('disables every chip when the filter is off, the +N chip included', () => {
    const { onPick } = setup({
      members: manyValues(12),
      selectedMembers: [{ key: 'Value 01', title: 'Value 01' }],
      disabled: true,
    });

    const selected = screen.getByTestId('filter-widget-value-chip-Value 01');
    expect(selected).toHaveAttribute('aria-pressed', 'true');
    expect(selected).toBeDisabled();
    fireEvent.click(selected);
    expect(onPick).not.toHaveBeenCalled();
    expect(screen.getByTestId('filter-widget-value-chips-more')).toBeDisabled();
    screen.queryAllByRole('button').forEach((button) => expect(button).toBeDisabled());
    expect(screen.getByTestId('filter-widget-value-chips')).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  });

  it('has no search box with 10 hidden values or fewer (AC-11)', () => {
    setup({ members: manyValues(17) });
    const menu = openMenu();
    expect(within(menu).getAllByRole('option')).toHaveLength(10);
    expect(screen.queryByTestId('filter-widget-value-chips-menu-search')).toBeNull();
  });

  it('has a focused, named search box past 10 hidden values (AC-11, AC-22)', () => {
    setup({ members: manyValues(18) });
    openMenu();
    const search = screen.getByTestId('filter-widget-value-chips-menu-search');
    expect(search).toHaveAccessibleName('filterWidget.controls.findInList');
    expect(document.activeElement).toBe(search);
  });

  it('narrows the rows by label, case-insensitive, without a query (AC-11)', () => {
    setup({ members: manyValues(18) });
    const menu = openMenu();
    fireEvent.change(screen.getByTestId('filter-widget-value-chips-menu-search'), {
      target: { value: 'value 1' },
    });
    expect(
      within(menu)
        .getAllByRole('option')
        .map((row) => row.textContent),
    ).toEqual([
      'Value 10',
      'Value 11',
      'Value 12',
      'Value 13',
      'Value 14',
      'Value 15',
      'Value 16',
      'Value 17',
      'Value 18',
    ]);
  });

  it('shows "No matches" when nothing matches (AC-11)', () => {
    setup({ members: manyValues(18) });
    const menu = openMenu();
    fireEvent.change(screen.getByTestId('filter-widget-value-chips-menu-search'), {
      target: { value: 'zzz' },
    });
    expect(within(menu).queryAllByRole('option')).toHaveLength(0);
    expect(within(menu).getByText('filterWidget.controls.noMatches')).toBeTruthy();
  });

  it('finds an empty-string value by its "(blank)" label (AC-11)', () => {
    setup({ members: [...manyValues(17), { key: '', title: '' }] });
    const menu = openMenu();
    fireEvent.change(screen.getByTestId('filter-widget-value-chips-menu-search'), {
      target: { value: 'blankvalue' },
    });
    const rows = within(menu).getAllByRole('option');
    expect(rows.map((row) => row.getAttribute('data-chip-key'))).toEqual(['']);
    expect(rows[0]).toHaveAccessibleName('filterWidget.blankValue');
  });

  it('moves through the rows from the search box and picks with Enter (AC-22)', () => {
    const { onPick } = setup({ members: manyValues(18) });
    openMenu();
    const search = screen.getByTestId('filter-widget-value-chips-menu-search');
    fireEvent.keyDown(search, { key: 'ArrowDown' });
    fireEvent.keyDown(search, { key: 'ArrowDown' });
    const activeRow = document.getElementById(
      search.getAttribute('aria-activedescendant') as string,
    );
    expect(activeRow).toHaveAttribute('data-chip-key', 'Value 09');
    fireEvent.keyDown(search, { key: 'Enter' });
    expect(onPick).toHaveBeenCalledWith('Value 09');
    expect(screen.queryByTestId('filter-widget-value-chips-menu')).toBeNull();
    expect(document.activeElement).toBe(screen.getByTestId('filter-widget-value-chips-more'));
  });

  it('types a space into the search instead of picking (AC-11)', () => {
    const { onPick } = setup({ members: manyValues(18) });
    openMenu();
    const search = screen.getByTestId('filter-widget-value-chips-menu-search');
    fireEvent.keyDown(search, { key: 'ArrowDown' });
    fireEvent.keyDown(search, { key: ' ' });
    expect(onPick).not.toHaveBeenCalled();
  });

  it('closes on Escape and returns focus to +N (AC-22)', () => {
    setup({ members: manyValues(18) });
    openMenu();
    fireEvent.keyDown(screen.getByTestId('filter-widget-value-chips-menu-search'), {
      key: 'Escape',
    });
    expect(screen.queryByTestId('filter-widget-value-chips-menu')).toBeNull();
    expect(document.activeElement).toBe(screen.getByTestId('filter-widget-value-chips-more'));
  });

  it('starts a reopened menu with an empty search', () => {
    setup({ members: manyValues(18) });
    openMenu();
    fireEvent.change(screen.getByTestId('filter-widget-value-chips-menu-search'), {
      target: { value: 'zzz' },
    });
    fireEvent.click(screen.getByTestId('filter-widget-value-chips-more'));
    openMenu();
    expect(screen.getByTestId('filter-widget-value-chips-menu-search')).toHaveValue('');
  });

  it('puts a value picked from the menu in the last visible slot (AC-10)', () => {
    setup({
      members: manyValues(12),
      selectedMembers: [{ key: 'Value 10', title: 'Value 10' }],
    });
    expect(chipKeys()).toEqual([
      'Value 01',
      'Value 02',
      'Value 03',
      'Value 04',
      'Value 05',
      'Value 06',
      'Value 10',
    ]);
  });

  it('gives rows valid DOM ids although values hold spaces (AC-22)', () => {
    setup({ members: manyValues(12) });
    const menu = openMenu();
    within(menu)
      .getAllByRole('option')
      .forEach((row) => expect(row.id).not.toMatch(/\s/));
  });
});

describe('ValueChips — tooltip (AC-12)', () => {
  let restore: () => void;
  let cut = false;

  beforeEach(() => {
    const scroll = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollWidth');
    const client = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientWidth');
    Object.defineProperty(HTMLElement.prototype, 'scrollWidth', {
      configurable: true,
      get() {
        return cut ? 400 : 100;
      },
    });
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
      configurable: true,
      get() {
        return cut ? 280 : 100;
      },
    });
    restore = () => {
      if (scroll) Object.defineProperty(HTMLElement.prototype, 'scrollWidth', scroll);
      if (client) Object.defineProperty(HTMLElement.prototype, 'clientWidth', client);
    };
  });

  afterEach(() => {
    restore();
    cut = false;
  });

  it('has no tooltip on a chip that is not cut', () => {
    setup();
    fireEvent.mouseEnter(screen.getByTestId('filter-widget-value-chip-Books'));
    expect(screen.queryByTestId('filter-widget-value-chip-tooltip')).toBeNull();
  });

  it('shows the full value on hover and on focus of a cut-off chip', () => {
    cut = true;
    setup();
    const chip = screen.getByTestId('filter-widget-value-chip-Books');
    fireEvent.mouseEnter(chip);
    expect(screen.getByTestId('filter-widget-value-chip-tooltip')).toHaveTextContent('Books');
    fireEvent.mouseLeave(chip);
    fireEvent.focus(chip);
    expect(screen.getByTestId('filter-widget-value-chip-tooltip')).toHaveTextContent('Books');
  });
});

describe('ValueChips — natural width', () => {
  it('lets the out-of-sight measure row carry the width of every chip, but not of the +N chip', () => {
    const { container } = setup();

    const measureRow = container.querySelector('[data-chip-id]')?.parentElement as HTMLElement;
    expect(measureRow).toHaveStyle({ position: 'relative', height: '0px', overflow: 'hidden' });
    expect(measureRow).toHaveStyle({ width: 'max-content', maxWidth: '100%' });

    // The +N chip is read for its own width, from outside the row's flow.
    const moreSlot = container.querySelector('[data-chip-more]')?.parentElement as HTMLElement;
    expect(moreSlot.parentElement).toBe(measureRow);
    expect(moreSlot).toHaveStyle({ position: 'absolute' });
  });

  it('shows every chip in a row sized to exactly them, though clientWidth rounds its width down', () => {
    // Eight 40.4px chips and their gaps are 351.2px: the row's box is that wide, its clientWidth 351.
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        disconnect() {}
      },
    );
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(351);
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: HTMLElement,
    ) {
      const isRoot = this.dataset.testid === 'filter-widget-value-chips';
      const width = isRoot ? 351.2 : this.dataset.chipMore !== undefined ? 30 : 40.4;
      return { width } as DOMRect;
    });
    try {
      setup({ members: members(...'ABCDEFGH'.split('')) });

      expect(chipKeys()).toHaveLength(8);
      expect(screen.queryByTestId('filter-widget-value-chips-more')).toBeNull();
    } finally {
      vi.unstubAllGlobals();
      vi.restoreAllMocks();
    }
  });
});
