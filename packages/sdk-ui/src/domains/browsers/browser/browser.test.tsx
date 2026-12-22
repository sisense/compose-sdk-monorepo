import { useState } from 'react';

import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { MockedSisenseContextProvider } from '@/__test-helpers__';
import { ThemeProvider } from '@/infra/contexts/theme-provider/theme-provider';

import { Browser, BROWSER_ITEMS_AREA_TEST_ID } from './browser';
import { BrowserItem } from './browser-item';
import { BROWSER_SELECTION_INDICATOR_TEST_ID } from './browser-selection-control';
import type { BrowserProps } from './types';

const findGridContainer = (element: HTMLElement): HTMLElement => {
  const parent = element.parentElement;
  if (!parent) throw new Error('No grid container found');
  return getComputedStyle(parent).getPropertyValue('display') === 'grid'
    ? parent
    : findGridContainer(parent);
};

const renderBasicBrowser = (overrides: Partial<BrowserProps> = {}) =>
  render(
    <MockedSisenseContextProvider>
      <Browser
        title="Pick widgets"
        onConfirmItemsSelection={vi.fn()}
        onItemSelection={vi.fn()}
        onCancel={vi.fn()}
        {...overrides}
      >
        <BrowserItem id="sales" title="Sales overview">
          <div>Sales content</div>
        </BrowserItem>
        <BrowserItem id="costs" title="Costs breakdown">
          <div>Costs content</div>
        </BrowserItem>
        <BrowserItem id="traffic" title="Traffic" searchText="visits sessions">
          <div>Traffic content</div>
        </BrowserItem>
      </Browser>
    </MockedSisenseContextProvider>,
  );

const LIST_COLUMNS = [{ id: 'owner', header: 'Owner' }];

/** Items named `Item 1` … `Item <count>`, owned by `Owner <n>`. */
const numberedItems = (count: number) =>
  Array.from({ length: count }, (_, index) => {
    const n = index + 1;
    return (
      <BrowserItem key={n} id={`item-${n}`} title={`Item ${n}`} listCells={{ owner: `Owner ${n}` }}>
        <div>Content {n}</div>
      </BrowserItem>
    );
  });

const renderManyItems = (count: number, overrides: Partial<BrowserProps> = {}) =>
  render(
    <MockedSisenseContextProvider>
      <Browser
        title="Pick"
        listColumns={LIST_COLUMNS}
        onConfirmItemsSelection={vi.fn()}
        onCancel={vi.fn()}
        {...overrides}
      >
        {numberedItems(count)}
      </Browser>
    </MockedSisenseContextProvider>,
  );

const itemCheckboxes = () =>
  screen
    .getAllByRole('checkbox')
    .filter((checkbox) => checkbox.getAttribute('aria-label')?.startsWith('Item '));

describe('Browser', () => {
  const user = userEvent.setup();

  it('renders the title and all browser items', () => {
    renderBasicBrowser();

    expect(screen.getByRole('region', { name: 'Pick widgets' })).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Sales overview' })).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Costs breakdown' })).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Traffic' })).toBeInTheDocument();
  });

  it('renders the item footer inside the selectable card, and none when it renders nothing', () => {
    render(
      <MockedSisenseContextProvider>
        <Browser>
          <BrowserItem id="a" title="With footer" footer={<span>Footer details</span>}>
            <div>Content A</div>
          </BrowserItem>
          <BrowserItem id="b" title="Without footer" footer={null}>
            <div>Content B</div>
          </BrowserItem>
        </Browser>
      </MockedSisenseContextProvider>,
    );

    const withFooter = screen.getByRole('checkbox', { name: 'With footer' });
    const card = withFooter.closest('[data-browser-item-id]');
    if (!(card instanceof HTMLElement)) throw new Error('No card for With footer');
    expect(within(card).getByText('Footer details')).toBeInTheDocument();
    expect(within(card).getByText('Content A')).toBeInTheDocument();
    expect(within(withFooter).queryByText('Footer details')).toBeNull();

    const withoutFooter = screen
      .getByRole('checkbox', { name: 'Without footer' })
      .closest('[data-browser-item-id]');
    if (!(withoutFooter instanceof HTMLElement)) throw new Error('No card for Without footer');
    expect(within(withoutFooter).queryByText('Footer details')).toBeNull();
  });

  it('renders the item toolbar outside the selectable region', async () => {
    const onItemSelection = vi.fn();
    render(
      <MockedSisenseContextProvider>
        <Browser onItemSelection={onItemSelection}>
          <BrowserItem id="a" title="With toolbar" toolbar={<span>Toolbar text</span>}>
            <div>Content A</div>
          </BrowserItem>
        </Browser>
      </MockedSisenseContextProvider>,
    );

    await user.click(screen.getByText('Toolbar text'));
    expect(onItemSelection).not.toHaveBeenCalled();
  });

  it('toggles from anywhere on the card and ignores clicks and keys from a control inside it', async () => {
    const onItemSelection = vi.fn();
    render(
      <MockedSisenseContextProvider>
        <Browser onItemSelection={onItemSelection}>
          <BrowserItem id="a" title="With control">
            <button type="button">Inspect</button>
          </BrowserItem>
        </Browser>
      </MockedSisenseContextProvider>,
    );

    await user.click(screen.getByText('With control'));
    expect(onItemSelection).toHaveBeenCalledWith('a', true);

    const control = screen.getByRole('button', { name: 'Inspect' });
    await user.click(control);
    await user.keyboard('{Enter}');
    await user.keyboard(' ');
    expect(onItemSelection).toHaveBeenCalledTimes(1);

    screen.getByRole('checkbox', { name: 'With control' }).focus();
    await user.keyboard('{Enter}');
    expect(onItemSelection).toHaveBeenLastCalledWith('a', false);
  });

  it('toggles from read-only content inside the card but not from an editable region', async () => {
    const onItemSelection = vi.fn();
    render(
      <MockedSisenseContextProvider>
        <Browser onItemSelection={onItemSelection}>
          <BrowserItem id="a" title="Rich text">
            <div contentEditable={false}>Read-only text</div>
            <div contentEditable suppressContentEditableWarning>
              Editable text
            </div>
          </BrowserItem>
        </Browser>
      </MockedSisenseContextProvider>,
    );

    await user.click(screen.getByText('Editable text'));
    expect(onItemSelection).not.toHaveBeenCalled();

    await user.click(screen.getByText('Read-only text'));
    expect(onItemSelection).toHaveBeenCalledWith('a', true);
  });

  it('does not select a disabled item', async () => {
    const onItemSelection = vi.fn();
    render(
      <MockedSisenseContextProvider>
        <Browser onItemSelection={onItemSelection}>
          <BrowserItem id="a" title="Locked" isDisabled>
            <div>Locked content</div>
          </BrowserItem>
        </Browser>
      </MockedSisenseContextProvider>,
    );

    await user.click(screen.getByText('Locked content'));
    await user.click(screen.getByRole('checkbox', { name: 'Locked' }));
    expect(onItemSelection).not.toHaveBeenCalled();
    expect(screen.getByRole('checkbox', { name: 'Locked' })).toHaveAttribute(
      'aria-checked',
      'false',
    );
  });

  describe('search', () => {
    it('filters items by title', async () => {
      renderBasicBrowser();

      await user.type(screen.getByRole('searchbox', { name: 'Search' }), 'cost');

      expect(screen.queryByRole('checkbox', { name: 'Sales overview' })).not.toBeInTheDocument();
      expect(screen.getByRole('checkbox', { name: 'Costs breakdown' })).toBeInTheDocument();
      expect(screen.queryByRole('checkbox', { name: 'Traffic' })).not.toBeInTheDocument();
    });

    it('matches items via the searchText metadata', async () => {
      renderBasicBrowser();

      await user.type(screen.getByRole('searchbox', { name: 'Search' }), 'sessions');

      expect(screen.queryByRole('checkbox', { name: 'Sales overview' })).not.toBeInTheDocument();
      expect(screen.getByRole('checkbox', { name: 'Traffic' })).toBeInTheDocument();
    });

    it('empties the search with Escape and with its clear button', async () => {
      renderBasicBrowser();
      const search = screen.getByRole('searchbox', { name: 'Search' });

      await user.type(search, 'cost');
      await user.keyboard('{Escape}');
      expect(search).toHaveValue('');

      await user.type(search, 'cost');
      await user.click(screen.getByRole('button', { name: 'Clear search' }));
      expect(search).toHaveValue('');
      expect(search).toHaveFocus();
      expect(screen.getByRole('checkbox', { name: 'Sales overview' })).toBeInTheDocument();
    });

    it('follows a controlled search and reports what the user types', async () => {
      const onSearchQueryChange = vi.fn();
      renderBasicBrowser({ searchQuery: 'traffic', onSearchQueryChange });

      expect(screen.getByRole('searchbox', { name: 'Search' })).toHaveValue('traffic');
      expect(screen.queryByRole('checkbox', { name: 'Sales overview' })).not.toBeInTheDocument();

      await user.type(screen.getByRole('searchbox', { name: 'Search' }), 's');
      expect(onSearchQueryChange).toHaveBeenLastCalledWith('traffics');
    });

    it('is not shown when isSearchable is false', () => {
      renderBasicBrowser({ isSearchable: false });

      expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
    });

    it('takes the focus on "/" from the page and from inside the browser', async () => {
      renderBasicBrowser();
      const search = screen.getByRole('searchbox', { name: 'Search' });

      await user.keyboard('/');
      expect(search).toHaveFocus();
      expect(search).toHaveValue('');

      screen.getByRole('checkbox', { name: 'Traffic' }).focus();
      await user.keyboard('/');
      expect(search).toHaveFocus();
      expect(search).toHaveValue('');
    });

    it('leaves "/" to a field the user is typing in', async () => {
      render(
        <MockedSisenseContextProvider>
          <input aria-label="Notes" />
          <Browser>
            <BrowserItem id="sales" title="Sales overview">
              <div>Sales content</div>
            </BrowserItem>
          </Browser>
        </MockedSisenseContextProvider>,
      );
      const notes = screen.getByRole('textbox', { name: 'Notes' });

      await user.type(notes, 'a/b');

      expect(notes).toHaveValue('a/b');
      expect(notes).toHaveFocus();
    });

    it('takes "/" from a checkbox among the filters, where no text is typed', async () => {
      render(
        <MockedSisenseContextProvider>
          <Browser filters={<input type="checkbox" aria-label="Mine only" />}>
            <BrowserItem id="sales" title="Sales overview">
              <div>Sales content</div>
            </BrowserItem>
          </Browser>
        </MockedSisenseContextProvider>,
      );
      screen.getByRole('checkbox', { name: 'Mine only' }).focus();

      await user.keyboard('/');

      expect(screen.getByRole('searchbox', { name: 'Search' })).toHaveFocus();
    });

    it('leaves "/" to a text area', async () => {
      render(
        <MockedSisenseContextProvider>
          <Browser filters={<textarea aria-label="Notes" />}>
            <BrowserItem id="sales" title="Sales overview">
              <div>Sales content</div>
            </BrowserItem>
          </Browser>
        </MockedSisenseContextProvider>,
      );
      const notes = screen.getByRole('textbox', { name: 'Notes' });

      await user.type(notes, 'a/b');

      expect(notes).toHaveValue('a/b');
      expect(notes).toHaveFocus();
    });

    it('types "/" into the search itself', async () => {
      renderBasicBrowser();
      const search = screen.getByRole('searchbox', { name: 'Search' });

      await user.type(search, 'a/b');

      expect(search).toHaveValue('a/b');
    });

    it('does not take "/" from a part of the page outside the browser', async () => {
      render(
        <MockedSisenseContextProvider>
          <button type="button">Elsewhere</button>
          <Browser>
            <BrowserItem id="sales" title="Sales overview">
              <div>Sales content</div>
            </BrowserItem>
          </Browser>
        </MockedSisenseContextProvider>,
      );
      const elsewhere = screen.getByRole('button', { name: 'Elsewhere' });
      elsewhere.focus();

      await user.keyboard('/');

      expect(elsewhere).toHaveFocus();
    });
  });

  describe('empty state', () => {
    it('names the search that matched nothing and clears it', async () => {
      renderBasicBrowser();
      const search = screen.getByRole('searchbox', { name: 'Search' });

      await user.type(search, 'zzz');
      expect(screen.getByText('Nothing matches “zzz”')).toBeInTheDocument();

      const clearButtons = screen.getAllByRole('button', { name: 'Clear search' });
      await user.click(clearButtons[clearButtons.length - 1]);
      expect(search).toHaveValue('');
      expect(screen.getByRole('checkbox', { name: 'Traffic' })).toBeInTheDocument();
    });

    it('says there is nothing to show when the browser has no items', () => {
      render(
        <MockedSisenseContextProvider>
          <Browser onConfirmItemsSelection={vi.fn()}>{[]}</Browser>
        </MockedSisenseContextProvider>,
      );

      expect(screen.getByText('No items to show')).toBeInTheDocument();
      expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Select' })).toBeDisabled();
    });

    it('says what has nothing to show in the words it is given', () => {
      render(
        <MockedSisenseContextProvider>
          <Browser noItemsLabel="No widgets to show">{[]}</Browser>
        </MockedSisenseContextProvider>,
      );

      expect(screen.getByText('No widgets to show')).toBeInTheDocument();
      expect(screen.queryByText('No items to show')).not.toBeInTheDocument();
    });

    it('keeps naming the search that matched nothing when given its own words for no items', async () => {
      renderBasicBrowser({ noItemsLabel: 'No widgets to show' });

      await user.type(screen.getByRole('searchbox', { name: 'Search' }), 'zzz');

      expect(screen.getByText('Nothing matches “zzz”')).toBeInTheDocument();
      expect(screen.queryByText('No widgets to show')).not.toBeInTheDocument();
    });

    it("renders the caller's empty state with the search and a way to clear it", async () => {
      const renderEmptyState: BrowserProps['renderEmptyState'] = ({ searchQuery, clearSearch }) => (
        <div>
          <span>Custom empty for {searchQuery || 'no search'}</span>
          <button type="button" onClick={clearSearch}>
            Reset
          </button>
        </div>
      );
      renderBasicBrowser({ renderEmptyState });

      await user.type(screen.getByRole('searchbox', { name: 'Search' }), 'zzz');
      expect(screen.getByText('Custom empty for zzz')).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: 'Reset' }));
      expect(screen.getByRole('searchbox', { name: 'Search' })).toHaveValue('');
    });

    it("renders the caller's empty state in the list view too", () => {
      render(
        <MockedSisenseContextProvider>
          <Browser view="list" listColumns={LIST_COLUMNS} renderEmptyState={() => 'Nothing here'}>
            {[]}
          </Browser>
        </MockedSisenseContextProvider>,
      );

      expect(screen.getByText('Nothing here')).toBeInTheDocument();
      expect(screen.queryByText('Name')).not.toBeInTheDocument();
    });

    describe('with filters on', () => {
      const renderFiltered = (overrides: Partial<BrowserProps> = {}) => {
        const onClearFilters = vi.fn();
        render(
          <MockedSisenseContextProvider>
            <Browser hasActiveFilters onClearFilters={onClearFilters} {...overrides}>
              {[]}
            </Browser>
          </MockedSisenseContextProvider>,
        );
        return { onClearFilters };
      };

      it('says the filters exclude everything, and Clear filters clears them', async () => {
        const { onClearFilters } = renderFiltered();

        expect(screen.getByText('No items fit these filters')).toBeInTheDocument();
        expect(screen.queryByText('No items to show')).not.toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Clear filters' }));
        expect(onClearFilters).toHaveBeenCalledTimes(1);
        expect(screen.getByRole('searchbox', { name: 'Search' })).toHaveFocus();
      });

      it('offers no Clear filters when the caller cannot clear them', () => {
        renderFiltered({ onClearFilters: undefined });

        expect(screen.getByText('No items fit these filters')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Clear filters' })).not.toBeInTheDocument();
      });

      it('says it in the words it is given', () => {
        renderFiltered({ noFilterMatchesLabel: 'No widgets fit these filters' });

        expect(screen.getByText('No widgets fit these filters')).toBeInTheDocument();
      });

      it('names the search instead while one is typed', async () => {
        renderFiltered();

        await user.type(screen.getByRole('searchbox', { name: 'Search' }), 'zzz');

        expect(screen.getByText('Nothing matches “zzz”')).toBeInTheDocument();
        expect(screen.queryByText('No items fit these filters')).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Clear filters' })).not.toBeInTheDocument();
      });

      it("hands the filters' state to the caller's empty state", async () => {
        const { onClearFilters } = renderFiltered({
          renderEmptyState: ({ hasActiveFilters, clearFilters }) => (
            <button type="button" onClick={clearFilters}>
              {hasActiveFilters ? 'Filtered out' : 'Empty'}
            </button>
          ),
        });

        await user.click(screen.getByRole('button', { name: 'Filtered out' }));

        expect(onClearFilters).toHaveBeenCalledTimes(1);
      });
    });
  });

  describe('selection', () => {
    it('toggles selection and fires onItemSelection with the new state', async () => {
      const onItemSelection = vi.fn();
      renderBasicBrowser({ onItemSelection });

      const salesItem = screen.getByRole('checkbox', { name: 'Sales overview' });
      await user.click(salesItem);
      expect(onItemSelection).toHaveBeenLastCalledWith('sales', true);
      expect(salesItem).toHaveAttribute('aria-checked', 'true');

      await user.click(salesItem);
      expect(onItemSelection).toHaveBeenLastCalledWith('sales', false);
      expect(salesItem).toHaveAttribute('aria-checked', 'false');
    });

    it('supports keyboard toggling via Enter and Space', async () => {
      const onItemSelection = vi.fn();
      renderBasicBrowser({ onItemSelection });

      screen.getByRole('checkbox', { name: 'Sales overview' }).focus();

      await user.keyboard('{Enter}');
      expect(onItemSelection).toHaveBeenLastCalledWith('sales', true);

      await user.keyboard(' ');
      expect(onItemSelection).toHaveBeenLastCalledWith('sales', false);
    });

    it('names the checkbox of an untitled item in the grid and the list', async () => {
      render(
        <MockedSisenseContextProvider>
          <Browser listColumns={LIST_COLUMNS}>
            <BrowserItem id="untitled">
              <div>No title</div>
            </BrowserItem>
          </Browser>
        </MockedSisenseContextProvider>,
      );

      expect(screen.getByRole('checkbox', { name: 'Select item' })).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: 'List view' }));
      expect(screen.getByRole('checkbox', { name: 'Select item' })).toBeInTheDocument();
    });

    it('puts the checkbox indicator before the title, inside the card header', () => {
      renderBasicBrowser({ initiallySelectedIds: ['sales'] });

      const checkbox = screen.getByRole('checkbox', { name: 'Sales overview' });
      const title = screen.getByTitle('Sales overview');

      expect(within(checkbox).getByTestId(BROWSER_SELECTION_INDICATOR_TEST_ID)).toHaveAttribute(
        'data-checked',
        'checked',
      );
      expect(checkbox).not.toContainElement(title);
      expect(checkbox.parentElement).toBe(title.parentElement);
      expect(checkbox.compareDocumentPosition(title)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    });

    it('starts with initiallySelectedIds marked as selected', () => {
      renderBasicBrowser({ initiallySelectedIds: ['costs'] });

      expect(screen.getByRole('checkbox', { name: 'Costs breakdown' })).toHaveAttribute(
        'aria-checked',
        'true',
      );
      expect(screen.getByRole('checkbox', { name: 'Sales overview' })).toHaveAttribute(
        'aria-checked',
        'false',
      );
    });

    it('ignores initiallySelectedIds that are not present in children', () => {
      renderBasicBrowser({ initiallySelectedIds: ['unknown'] });

      expect(screen.getByRole('button', { name: 'Select' })).toBeDisabled();
      expect(screen.getByText('Nothing selected')).toBeInTheDocument();
    });

    it('supports controlled selection', async () => {
      const onSelectedIdsChange = vi.fn();
      renderBasicBrowser({ selectedIds: [], onSelectedIdsChange });

      await user.click(screen.getByRole('checkbox', { name: 'Sales overview' }));
      expect(onSelectedIdsChange).toHaveBeenCalledWith(['sales']);
    });

    it('hides the checkbox indicator when isSelectionCheckboxVisible is false', () => {
      renderBasicBrowser({ isSelectionCheckboxVisible: false, initiallySelectedIds: ['sales'] });

      expect(screen.queryByTestId(BROWSER_SELECTION_INDICATOR_TEST_ID)).not.toBeInTheDocument();
      expect(screen.getByRole('checkbox', { name: 'Sales overview' })).toHaveAttribute(
        'aria-checked',
        'true',
      );
    });

    it('keeps picks made before a search, and counts them, while the search hides them', async () => {
      const onConfirm = vi.fn();
      renderBasicBrowser({ onConfirmItemsSelection: onConfirm });

      await user.click(screen.getByRole('checkbox', { name: 'Sales overview' }));
      await user.type(screen.getByRole('searchbox', { name: 'Search' }), 'traffic');
      await user.click(screen.getByRole('checkbox', { name: 'Traffic' }));

      expect(screen.getByText('2 items selected')).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'Select' }));
      expect(onConfirm).toHaveBeenCalledWith(['sales', 'traffic']);
    });

    it('keeps picks of items the caller stops passing, as when its filters change', async () => {
      const onConfirm = vi.fn();
      const FilteredBrowser = () => {
        const [isFiltered, setIsFiltered] = useState(false);
        return (
          <MockedSisenseContextProvider>
            <button type="button" onClick={() => setIsFiltered(true)}>
              Apply filter
            </button>
            <Browser onConfirmItemsSelection={onConfirm}>
              {numberedItems(3).filter((_, index) => !isFiltered || index > 0)}
            </Browser>
          </MockedSisenseContextProvider>
        );
      };
      render(<FilteredBrowser />);

      await user.click(screen.getByRole('checkbox', { name: 'Item 1' }));
      await user.click(screen.getByRole('button', { name: 'Apply filter' }));
      expect(screen.queryByRole('checkbox', { name: 'Item 1' })).not.toBeInTheDocument();
      await user.click(screen.getByRole('checkbox', { name: 'Item 2' }));

      expect(screen.getByText('2 items selected')).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'Select' }));
      expect(onConfirm).toHaveBeenCalledWith(['item-1', 'item-2']);
    });
  });

  describe('grid layout', () => {
    it('lays cards out in columns with a 16:9 preview when no item size is given', () => {
      renderBasicBrowser();

      const grid = findGridContainer(screen.getByRole('checkbox', { name: 'Sales overview' }));
      // jsdom measures no width, so the grid keeps the two columns it starts with.
      expect(getComputedStyle(grid).getPropertyValue('grid-template-columns')).toBe(
        'repeat(2, minmax(0, 1fr))',
      );
      expect(getComputedStyle(grid).getPropertyValue('grid-auto-rows')).toBe('');
    });

    it.each([
      [{ itemSize: 'default' as const }, '320px', '340px'],
      [{ itemSize: 'compact' as const }, '240px', '255px'],
      [{ itemSize: 'large' as const }, '400px', '425px'],
      [{ itemMinWidth: 200, itemHeight: 150 }, '200px', '150px'],
      [
        { styleOptions: { itemMinWidth: 200, itemHeight: 150 }, itemSize: 'large' as const },
        '200px',
        '150px',
      ],
      [{ styleOptions: { itemMinWidth: 200 } }, '200px', '340px'],
      [{ itemHeight: 150 }, '320px', '150px'],
    ])('sizes grid tracks from %o', (sizing, expectedMinWidth, expectedHeight) => {
      renderBasicBrowser(sizing);

      const grid = findGridContainer(screen.getByRole('checkbox', { name: 'Sales overview' }));
      const style = getComputedStyle(grid);
      // Rows are a minimum so that a card whose details need more room grows its whole row.
      expect(style.getPropertyValue('grid-auto-rows')).toBe(
        `minmax(${expectedHeight}, max-content)`,
      );
      expect(style.getPropertyValue('grid-template-columns')).toContain(
        `min(${expectedMinWidth}, 100%), 1fr`,
      );
    });

    it('lets a card shrink below its minimum width when the browser is narrower', () => {
      renderBasicBrowser({ itemMinWidth: 200 });

      const grid = findGridContainer(screen.getByRole('checkbox', { name: 'Sales overview' }));
      expect(getComputedStyle(grid).getPropertyValue('grid-template-columns')).toContain(
        'minmax(min(200px, 100%), 1fr)',
      );
    });

    it('packs rows at the top instead of stretching them to fill the browser', () => {
      renderBasicBrowser({ styleOptions: { height: 900 } });

      const grid = findGridContainer(screen.getByRole('checkbox', { name: 'Sales overview' }));
      expect(getComputedStyle(grid).getPropertyValue('align-content')).toBe('start');
    });

    it.each([
      [{ itemSize: 'default' as const }, '425px'],
      [{ itemSize: 'compact' as const }, '319px'],
      [{ itemHeight: 100, itemMinWidth: 200 }, '125px'],
      [{ styleOptions: { itemMinWidth: 320, itemMaxHeight: 500 } }, '500px'],
      [{ styleOptions: { itemHeight: 200, itemMaxHeight: 120 } }, '200px'],
    ])('caps the card height from %o at %s', (sizing, expectedMaxHeight) => {
      renderBasicBrowser(sizing);

      const card = screen
        .getByRole('checkbox', { name: 'Sales overview' })
        .closest('[data-browser-item-id]');
      if (!(card instanceof HTMLElement)) throw new Error('No card for Sales overview');
      expect(getComputedStyle(card).getPropertyValue('max-height')).toBe(expectedMaxHeight);
    });
  });

  it('inherits typography colors from the surrounding theme', () => {
    render(
      <MockedSisenseContextProvider>
        <ThemeProvider theme={{ typography: { primaryTextColor: 'rgb(18, 52, 86)' } }}>
          <Browser title="Pick widgets" summary="3 widgets">
            <BrowserItem id="sales" title="Sales overview">
              <div>Sales content</div>
            </BrowserItem>
          </Browser>
        </ThemeProvider>
      </MockedSisenseContextProvider>,
    );

    expect(screen.getByText('3 widgets')).toHaveStyle({ color: 'rgb(18, 52, 86)' });
  });

  describe('footer', () => {
    it('is hidden when neither onConfirmItemsSelection nor onCancel is supplied', () => {
      renderBasicBrowser({ onConfirmItemsSelection: undefined, onCancel: undefined });

      expect(screen.queryByRole('button', { name: 'Select' })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Cancel' })).not.toBeInTheDocument();
      expect(screen.queryByText('Nothing selected')).not.toBeInTheDocument();
    });

    it('is shown when only onCancel is supplied, without a confirm button', () => {
      renderBasicBrowser({ onConfirmItemsSelection: undefined });

      expect(screen.getByText('Nothing selected')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Select' })).not.toBeInTheDocument();
    });

    it('counts the selection: nothing, one item, then several', async () => {
      renderBasicBrowser();

      expect(screen.getByText('Nothing selected')).toBeInTheDocument();

      await user.click(screen.getByRole('checkbox', { name: 'Sales overview' }));
      expect(screen.getByText('1 item selected')).toBeInTheDocument();

      await user.click(screen.getByRole('checkbox', { name: 'Traffic' }));
      expect(screen.getByText('2 items selected')).toBeInTheDocument();
    });

    it('writes the count in the secondary text colour while nothing is selected, then the primary', async () => {
      renderBasicBrowser();

      const nothing = screen.getByText('Nothing selected');
      expect(nothing).toHaveStyle({ color: 'rgb(112, 116, 125)' });
      expect(getComputedStyle(nothing).getPropertyValue('opacity')).toBe('');

      await user.click(screen.getByRole('checkbox', { name: 'Sales overview' }));
      expect(screen.getByText('1 item selected')).toHaveStyle({ color: 'rgb(91, 99, 114)' });
    });

    it("words the count with the caller's label", async () => {
      renderBasicBrowser({
        selectedCountLabel: (count) => `${count} ${count === 1 ? 'widget' : 'widgets'} selected`,
      });

      expect(screen.getByText('Nothing selected')).toBeInTheDocument();
      await user.click(screen.getByRole('checkbox', { name: 'Sales overview' }));
      expect(screen.getByText('1 widget selected')).toBeInTheDocument();
    });

    it('disables the confirm button until at least one item is selected', async () => {
      renderBasicBrowser();

      const confirm = screen.getByRole('button', { name: 'Select' });
      expect(confirm).toBeDisabled();

      await user.click(screen.getByRole('checkbox', { name: 'Traffic' }));
      expect(confirm).toBeEnabled();
    });

    it('invokes onConfirmItemsSelection with the selected ids in the order picked', async () => {
      const onConfirm = vi.fn();
      renderBasicBrowser({ onConfirmItemsSelection: onConfirm });

      await user.click(screen.getByRole('checkbox', { name: 'Traffic' }));
      await user.click(screen.getByRole('checkbox', { name: 'Sales overview' }));
      await user.click(screen.getByRole('button', { name: 'Select' }));

      expect(onConfirm).toHaveBeenCalledWith(['traffic', 'sales']);
    });

    it('invokes onCancel when the cancel button is clicked', async () => {
      const onCancel = vi.fn();
      renderBasicBrowser({ onCancel });

      await user.click(screen.getByRole('button', { name: 'Cancel' }));
      expect(onCancel).toHaveBeenCalledOnce();
    });

    it('omits the cancel button when no onCancel is provided', () => {
      renderBasicBrowser({ onCancel: undefined });
      expect(screen.queryByRole('button', { name: 'Cancel' })).not.toBeInTheDocument();
    });

    it('uses a string confirmButtonLabel as is', () => {
      renderBasicBrowser({ confirmButtonLabel: 'Add widgets' });

      expect(screen.getByRole('button', { name: 'Add widgets' })).toBeInTheDocument();
    });

    it('derives the confirm label from the selected count when given a function', async () => {
      renderBasicBrowser({ confirmButtonLabel: (count) => `Add ${count} widgets` });

      expect(screen.getByRole('button', { name: 'Add 0 widgets' })).toBeInTheDocument();

      await user.click(screen.getByRole('checkbox', { name: 'Sales overview' }));
      await user.click(screen.getByRole('checkbox', { name: 'Traffic' }));

      expect(screen.getByRole('button', { name: 'Add 2 widgets' })).toBeInTheDocument();
    });
  });

  describe('clear selection', () => {
    it('is shown only while something is selected', async () => {
      renderBasicBrowser();

      expect(screen.queryByRole('button', { name: 'Clear selection' })).not.toBeInTheDocument();
      await user.click(screen.getByRole('checkbox', { name: 'Sales overview' }));
      expect(screen.getByRole('button', { name: 'Clear selection' })).toBeInTheDocument();
    });

    it('removes every pick on every page and keeps the search, view and page', async () => {
      const onItemSelection = vi.fn();
      renderManyItems(30, { view: 'list', onItemSelection });

      await user.click(screen.getByRole('checkbox', { name: 'Item 1' }));
      await user.click(screen.getByRole('button', { name: 'Next' }));
      await user.click(screen.getByRole('checkbox', { name: 'Item 13' }));
      await user.click(screen.getByRole('checkbox', { name: 'Item 14' }));
      await user.type(screen.getByRole('searchbox', { name: 'Search' }), 'Item');
      expect(screen.getByText('3 items selected')).toBeInTheDocument();

      onItemSelection.mockClear();
      await user.click(screen.getByRole('button', { name: 'Clear selection' }));

      expect(screen.getByText('Nothing selected')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Clear selection' })).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Select' })).toBeDisabled();
      expect(onItemSelection.mock.calls).toEqual([
        ['item-1', false],
        ['item-13', false],
        ['item-14', false],
      ]);
      const search = screen.getByRole('searchbox', { name: 'Search' });
      expect(search).toHaveValue('Item');
      expect(search).toHaveFocus();
      expect(screen.getByText('Name')).toBeInTheDocument();
      expect(screen.getByText('13–24 of 30 items')).toBeInTheDocument();
    });

    it('keeps the page it was clicked on', async () => {
      renderManyItems(30);

      await user.click(screen.getByRole('button', { name: 'Next' }));
      await user.click(screen.getByRole('checkbox', { name: 'Item 13' }));
      await user.click(screen.getByRole('button', { name: 'Clear selection' }));

      expect(screen.getByText('13–24 of 30 items')).toBeInTheDocument();
    });

    it('hands focus to the browser when it has no search field', async () => {
      renderBasicBrowser({ isSearchable: false });

      await user.click(screen.getByRole('checkbox', { name: 'Sales overview' }));
      await user.click(screen.getByRole('button', { name: 'Clear selection' }));

      expect(screen.getByRole('region', { name: 'Pick widgets' })).toHaveFocus();
    });
  });

  describe('pager', () => {
    it('shows the first 12 items and the range out of all of them', () => {
      renderManyItems(30);

      expect(screen.getByText('1–12 of 30 items')).toBeInTheDocument();
      expect(itemCheckboxes()).toHaveLength(12);
      expect(screen.getByRole('checkbox', { name: 'Item 12' })).toBeInTheDocument();
      expect(screen.queryByRole('checkbox', { name: 'Item 13' })).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();
    });

    it('wraps both of its groups when the browser is too narrow for one line', () => {
      renderManyItems(30);

      const range = screen.getByText('1–12 of 30 items').parentElement;
      const navigation = screen.getByRole('button', { name: 'Previous' }).parentElement;
      [range, navigation].forEach((group) => {
        if (!group) throw new Error('No pager group');
        expect(getComputedStyle(group).getPropertyValue('flex-wrap')).toBe('wrap');
      });
    });

    it('moves between pages', async () => {
      renderManyItems(30);

      await user.click(screen.getByRole('button', { name: 'Next' }));
      expect(screen.getByText('13–24 of 30 items')).toBeInTheDocument();
      expect(screen.getByRole('checkbox', { name: 'Item 13' })).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: 'Next' }));
      expect(screen.getByText('25–30 of 30 items')).toBeInTheDocument();
      expect(itemCheckboxes()).toHaveLength(6);
      expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();

      await user.click(screen.getByRole('button', { name: 'Previous' }));
      expect(screen.getByText('13–24 of 30 items')).toBeInTheDocument();
    });

    it('offers 12, 24 and 48 rows per page and starts again from the first page', async () => {
      renderManyItems(30);
      const rowsPerPage = screen.getByRole('combobox', { name: 'Rows per page:' });

      expect(
        within(rowsPerPage)
          .getAllByRole('option')
          .map((option) => option.textContent),
      ).toEqual(['12', '24', '48']);
      expect(rowsPerPage).toHaveValue('12');

      await user.click(screen.getByRole('button', { name: 'Next' }));
      await user.selectOptions(rowsPerPage, '24');

      expect(screen.getByText('1–24 of 30 items')).toBeInTheDocument();
      expect(itemCheckboxes()).toHaveLength(24);
    });

    it("words the range with the caller's label", () => {
      renderManyItems(30, {
        pageRangeLabel: ({ from, to, total }) => `${from}–${to} of ${total} widgets`,
      });

      expect(screen.getByText('1–12 of 30 widgets')).toBeInTheDocument();
    });

    it('offers the page sizes the caller asks for', () => {
      renderManyItems(30, { pageSizeOptions: [5, 10] });

      expect(screen.getByText('1–5 of 30 items')).toBeInTheDocument();
      expect(itemCheckboxes()).toHaveLength(5);
    });

    it('falls back to the first page size when the picked one is no longer offered', async () => {
      const { rerender } = renderManyItems(30, { pageSizeOptions: [5, 10] });
      await user.selectOptions(screen.getByRole('combobox', { name: 'Rows per page:' }), '10');
      expect(itemCheckboxes()).toHaveLength(10);

      rerender(
        <MockedSisenseContextProvider>
          <Browser
            title="Pick"
            listColumns={LIST_COLUMNS}
            onConfirmItemsSelection={vi.fn()}
            onCancel={vi.fn()}
            pageSizeOptions={[5, 20]}
          >
            {numberedItems(30)}
          </Browser>
        </MockedSisenseContextProvider>,
      );

      expect(itemCheckboxes()).toHaveLength(5);
      expect(screen.getByRole('combobox', { name: 'Rows per page:' })).toHaveValue('5');
      expect(screen.getByText('1–5 of 30 items')).toBeInTheDocument();
    });

    it('keeps the page when the search changes the list, or gives the last page past its end', async () => {
      renderManyItems(30);
      const search = screen.getByRole('searchbox', { name: 'Search' });

      await user.click(screen.getByRole('button', { name: 'Page 3' }));
      await user.type(search, 'Item 2');
      // Item 2 and Item 20 to Item 29: one page, so the browser shows it.
      expect(screen.getByText('1–11 of 11 items')).toBeInTheDocument();

      await user.clear(search);
      await user.click(screen.getByRole('button', { name: 'Page 2' }));
      await user.type(search, 'Item');
      expect(screen.getByText('13–24 of 30 items')).toBeInTheDocument();
    });

    it('frames the current page number and lists gaps past seven pages', async () => {
      renderManyItems(120);

      expect(screen.getByRole('button', { name: 'Page 1' })).toHaveAttribute(
        'aria-current',
        'page',
      );
      expect(screen.getByRole('button', { name: 'Page 10' })).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Page 6' })).not.toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: 'Page 10' }));
      expect(screen.getByText('109–120 of 120 items')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Page 10' })).toHaveAttribute(
        'aria-current',
        'page',
      );
      expect(screen.getByRole('button', { name: 'Page 1' })).not.toHaveAttribute('aria-current');
    });

    it('shows no pager when nothing is left to show', async () => {
      renderManyItems(30);

      await user.type(screen.getByRole('searchbox', { name: 'Search' }), 'zzz');

      expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
    });

    it('says one item in the singular', () => {
      renderManyItems(1);

      expect(screen.getByText('1–1 of 1 item')).toBeInTheDocument();
    });

    it('keeps picks made on other pages', async () => {
      const onConfirm = vi.fn();
      renderManyItems(30, { onConfirmItemsSelection: onConfirm });

      await user.click(screen.getByRole('checkbox', { name: 'Item 2' }));
      await user.click(screen.getByRole('button', { name: 'Next' }));
      await user.click(screen.getByRole('checkbox', { name: 'Item 20' }));
      await user.click(screen.getByRole('button', { name: 'Previous' }));

      expect(screen.getByRole('checkbox', { name: 'Item 2' })).toHaveAttribute(
        'aria-checked',
        'true',
      );
      expect(screen.getByText('2 items selected')).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'Select' }));
      expect(onConfirm).toHaveBeenCalledWith(['item-2', 'item-20']);
    });
  });

  describe('scrolling', () => {
    it('scrolls only the items, between a toolbar and a pager that stay in place', () => {
      renderManyItems(30);

      const itemsArea = screen.getByTestId(BROWSER_ITEMS_AREA_TEST_ID);
      expect(getComputedStyle(itemsArea).getPropertyValue('overflow-y')).toBe('auto');
      expect(itemsArea).toContainElement(screen.getByRole('checkbox', { name: 'Item 1' }));
      expect(itemsArea).not.toContainElement(screen.getByRole('searchbox', { name: 'Search' }));
      expect(itemsArea).not.toContainElement(screen.getByRole('navigation'));
      expect(
        itemsArea.compareDocumentPosition(screen.getByRole('navigation')) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });

    it('keeps the items area at least 240px high and lets the body scroll when it cannot fit', () => {
      renderManyItems(30);

      const itemsArea = screen.getByTestId(BROWSER_ITEMS_AREA_TEST_ID);
      expect(getComputedStyle(itemsArea).getPropertyValue('min-height')).toBe('240px');
      const body = itemsArea.parentElement;
      if (!body) throw new Error('No browser body');
      expect(body).toContainElement(screen.getByRole('searchbox', { name: 'Search' }));
      expect(body).toContainElement(screen.getByRole('navigation'));
      expect(getComputedStyle(body).getPropertyValue('overflow-y')).toBe('auto');
      expect(getComputedStyle(body).getPropertyValue('min-height')).toBe('0');
    });

    it('puts the empty state in the items area', async () => {
      renderManyItems(30);

      await user.type(screen.getByRole('searchbox', { name: 'Search' }), 'zzz');

      expect(screen.getByTestId(BROWSER_ITEMS_AREA_TEST_ID)).toContainElement(
        screen.getByText('Nothing matches “zzz”'),
      );
    });
  });

  describe('select all', () => {
    const selectAll = () => screen.getByRole('checkbox', { name: 'Select all on this page' });

    it('selects only the items on the current page', async () => {
      const onConfirm = vi.fn();
      renderManyItems(30, { view: 'list', onConfirmItemsSelection: onConfirm });

      await user.click(screen.getByRole('button', { name: 'Next' }));
      await user.click(selectAll());

      expect(selectAll()).toHaveAttribute('aria-checked', 'true');
      expect(screen.getByText('12 items selected')).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'Select' }));
      expect(onConfirm).toHaveBeenCalledWith(
        Array.from({ length: 12 }, (_, i) => `item-${i + 13}`),
      );
    });

    it('shows a partial selection of the page, completes it, then clears the page only', async () => {
      renderManyItems(30, { view: 'list' });

      await user.click(screen.getByRole('button', { name: 'Next' }));
      await user.click(screen.getByRole('checkbox', { name: 'Item 13' }));
      await user.click(screen.getByRole('button', { name: 'Previous' }));
      await user.click(screen.getByRole('checkbox', { name: 'Item 1' }));
      expect(selectAll()).toHaveAttribute('aria-checked', 'mixed');

      await user.click(selectAll());
      expect(selectAll()).toHaveAttribute('aria-checked', 'true');
      expect(screen.getByText('13 items selected')).toBeInTheDocument();

      await user.click(selectAll());
      expect(selectAll()).toHaveAttribute('aria-checked', 'false');
      expect(screen.getByText('1 item selected')).toBeInTheDocument();
    });

    it('skips disabled items', async () => {
      const onConfirm = vi.fn();
      render(
        <MockedSisenseContextProvider>
          <Browser view="list" listColumns={LIST_COLUMNS} onConfirmItemsSelection={onConfirm}>
            <BrowserItem id="a" title="Open">
              <div />
            </BrowserItem>
            <BrowserItem id="b" title="Locked" isDisabled>
              <div />
            </BrowserItem>
          </Browser>
        </MockedSisenseContextProvider>,
      );

      await user.click(selectAll());
      expect(selectAll()).toHaveAttribute('aria-checked', 'true');
      await user.click(screen.getByRole('button', { name: 'Select' }));
      expect(onConfirm).toHaveBeenCalledWith(['a']);
    });

    it('is not offered when the selection checkboxes are hidden', () => {
      renderManyItems(3, { view: 'list', isSelectionCheckboxVisible: false });

      expect(
        screen.queryByRole('checkbox', { name: 'Select all on this page' }),
      ).not.toBeInTheDocument();
    });
  });

  describe('slots', () => {
    it('renders the sort slot in the controls row', () => {
      renderBasicBrowser({ sort: <button type="button">Sort by name</button> });

      expect(screen.getByRole('button', { name: 'Sort by name' })).toBeInTheDocument();
    });

    it('renders the filters slot beside the search', () => {
      renderBasicBrowser({ filters: <button type="button">Data source</button> });

      expect(screen.getByRole('button', { name: 'Data source' })).toBeInTheDocument();
    });

    it('renders the sort slot even when search is disabled and there are no filters', () => {
      renderBasicBrowser({ isSearchable: false, sort: <span>Sort slot</span> });

      expect(screen.getByText('Sort slot')).toBeInTheDocument();
    });

    it('renders the summary slot below the controls row', () => {
      renderBasicBrowser({ summary: <span>3 widgets</span> });

      const searchInput = screen.getByRole('searchbox', { name: 'Search' });
      const summary = screen.getByText('3 widgets');
      expect(
        searchInput.compareDocumentPosition(summary) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });
  });

  describe('view toggle', () => {
    const listColumns = [
      { id: 'owner', header: 'Owner', width: '120px' },
      { id: 'source', header: 'Data source' },
    ];

    const renderListBrowser = (overrides: Partial<BrowserProps> = {}) =>
      render(
        <MockedSisenseContextProvider>
          <Browser listColumns={listColumns} {...overrides}>
            <BrowserItem id="sales" title="Sales overview" listCells={{ owner: 'Ann' }}>
              <div>Sales content</div>
            </BrowserItem>
            <BrowserItem id="costs" title="Costs breakdown" listCells={{ owner: 'Bob' }}>
              <div>Costs content</div>
            </BrowserItem>
          </Browser>
        </MockedSisenseContextProvider>,
      );

    it('is hidden when no listColumns are provided', () => {
      renderBasicBrowser();

      expect(screen.queryByRole('group', { name: 'View' })).not.toBeInTheDocument();
    });

    it('starts in grid view and switches to list view when the list button is clicked', async () => {
      renderListBrowser();

      expect(screen.getByText('Sales content')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Grid view' })).toHaveAttribute(
        'aria-pressed',
        'true',
      );

      await user.click(screen.getByRole('button', { name: 'List view' }));

      expect(screen.queryByText('Sales content')).not.toBeInTheDocument();
      expect(screen.getByText('Ann')).toBeInTheDocument();
      expect(screen.getByText('Owner')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'List view' })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
    });

    it('fires onViewChange and respects the controlled view', async () => {
      const onViewChange = vi.fn();
      renderListBrowser({ view: 'grid', onViewChange });

      await user.click(screen.getByRole('button', { name: 'List view' }));

      expect(onViewChange).toHaveBeenCalledWith('list');
      expect(screen.getByText('Sales content')).toBeInTheDocument();
    });

    it('keeps the selection when the view changes', async () => {
      renderListBrowser();

      await user.click(screen.getByRole('checkbox', { name: 'Costs breakdown' }));
      await user.click(screen.getByRole('button', { name: 'List view' }));

      expect(screen.getByRole('checkbox', { name: 'Costs breakdown' })).toHaveAttribute(
        'aria-checked',
        'true',
      );
    });

    it('keeps search and selection working in list view', async () => {
      const onItemSelection = vi.fn();
      renderListBrowser({ view: 'list', onItemSelection });

      await user.type(screen.getByRole('searchbox', { name: 'Search' }), 'cost');
      expect(screen.queryByRole('checkbox', { name: 'Sales overview' })).not.toBeInTheDocument();

      await user.click(screen.getByText('Costs breakdown'));
      expect(onItemSelection).toHaveBeenLastCalledWith('costs', true);
      expect(screen.getByRole('checkbox', { name: 'Costs breakdown' })).toHaveAttribute(
        'aria-checked',
        'true',
      );
    });
  });
  describe('list sort and column widths', () => {
    const SortedBrowser = () => {
      const [sort, setSort] = useState<BrowserProps['listSort']>(undefined);
      return (
        <MockedSisenseContextProvider>
          <Browser
            view="list"
            listColumns={[{ id: 'owner', header: 'Owner', isSortable: true }]}
            listSort={sort}
            onListSortChange={setSort}
          >
            {numberedItems(3)}
          </Browser>
        </MockedSisenseContextProvider>
      );
    };

    it('hands the sort picked from a header to the caller and marks the column', async () => {
      render(<SortedBrowser />);

      await user.click(screen.getByRole('button', { name: 'Owner' }));
      expect(screen.getByRole('button', { name: 'Owner sorted ascending' })).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: 'Owner sorted ascending' }));
      expect(screen.getByRole('button', { name: 'Owner sorted descending' })).toBeInTheDocument();
    });

    it('keeps a resized column through a view change', async () => {
      renderManyItems(3, { isListColumnResizable: true });

      await user.click(screen.getByRole('button', { name: 'List view' }));
      const handle = screen.getByRole('separator', { name: 'Resize the Owner column' });
      const widthBeforeResize = Number(handle.getAttribute('aria-valuenow'));
      handle.focus();
      await user.keyboard('{ArrowRight}');
      const widthAfterResize = screen
        .getByRole('separator', { name: 'Resize the Owner column' })
        .getAttribute('aria-valuenow');
      expect(Number(widthAfterResize)).toBeGreaterThan(widthBeforeResize);

      await user.click(screen.getByRole('button', { name: 'Grid view' }));
      await user.click(screen.getByRole('button', { name: 'List view' }));

      expect(screen.getByRole('separator', { name: 'Resize the Owner column' })).toHaveAttribute(
        'aria-valuenow',
        widthAfterResize,
      );
    });
  });
});
