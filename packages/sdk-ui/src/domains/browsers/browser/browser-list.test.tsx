import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { MockedSisenseContextProvider } from '@/__test-helpers__';
import { ThemeProvider } from '@/infra/contexts/theme-provider/theme-provider';

import {
  BROWSER_LIST_COLUMN_MAX_WIDTH,
  BROWSER_LIST_NAME_COLUMN_ID,
  BrowserList,
  type BrowserListProps,
  buildBrowserListTemplateColumns,
  clampBrowserListColumnWidth,
  DEFAULT_BROWSER_LIST_COLUMN_MIN_WIDTH,
  getNextBrowserListSort,
} from './browser-list';
import { BROWSER_SELECTION_INDICATOR_TEST_ID } from './browser-selection-control';

const columns: BrowserListProps['columns'] = [
  { id: 'owner', header: 'Owner', width: '120px' },
  { id: 'source', header: 'Data source' },
];

const items: BrowserListProps['items'] = [
  {
    id: 'a',
    title: 'Alpha',
    listCells: { owner: 'Ann', source: 'Sample ECommerce' },
    children: null,
  },
  { id: 'b', title: 'Beta', listCells: { owner: 'Bob' }, children: null },
  { id: 'c', title: 'Gamma', isDisabled: true, children: null },
];

const renderList = (overrides: Partial<BrowserListProps> = {}) => {
  const onToggle = vi.fn();
  const onToggleAll = vi.fn();
  render(
    <MockedSisenseContextProvider>
      <BrowserList
        items={items}
        columns={columns}
        selectedIds={new Set()}
        isSelectionCheckboxVisible
        onToggle={onToggle}
        selectAllState="none"
        onToggleAll={onToggleAll}
        {...overrides}
      />
    </MockedSisenseContextProvider>,
  );
  return { onToggle, onToggleAll };
};

const THEME = {
  typography: { primaryTextColor: '#5B6372', secondaryTextColor: '#5B6372' },
  widget: { header: { dividerLineColor: '#5B6372', titleTextColor: '#5B6372' } },
};

const listRow = (name: string): HTMLElement => {
  const row = screen.getByRole('checkbox', { name }).closest('[data-browser-item-id]');
  if (!(row instanceof HTMLElement)) throw new Error(`No list row named ${name}`);
  return row;
};

const hoverBackgroundOf = (row: HTMLElement): string | undefined => {
  const rowClasses = Array.from(row.classList);
  const rules = Array.from(document.styleSheets).flatMap((sheet) =>
    Array.from(sheet.cssRules).filter((rule): rule is CSSStyleRule => 'selectorText' in rule),
  );
  return rules
    .find(
      (rule) =>
        rule.selectorText.includes(':hover') &&
        rowClasses.some((cls) => rule.selectorText.includes(`.${cls}:hover`)),
    )
    ?.style.getPropertyValue('background-color');
};

describe('buildBrowserListTemplateColumns', () => {
  it('includes the checkbox track, the name track, and one track per column', () => {
    expect(buildBrowserListTemplateColumns(columns, true)).toBe(
      '16px minmax(0, 2fr) 120px minmax(0, 1fr)',
    );
  });

  it('omits the checkbox track when the checkbox is hidden', () => {
    expect(buildBrowserListTemplateColumns([], false)).toBe('minmax(0, 2fr)');
  });
});

describe('BrowserList', () => {
  const user = userEvent.setup();

  it('renders the name header, the column headers, and one row per item', () => {
    renderList();

    expect(screen.getByText('Name')).toBeInTheDocument();
    expect(screen.getByText('Owner')).toBeInTheDocument();
    expect(screen.getByText('Data source')).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
  });

  it('renders the title and the matching list cells, leaving missing cells empty', () => {
    renderList();

    expect(screen.getByText('Alpha')).toBeInTheDocument();
    expect(screen.getByText('Ann')).toBeInTheDocument();
    expect(screen.getByText('Sample ECommerce')).toBeInTheDocument();
    expect(screen.getByText('Bob')).toBeInTheDocument();

    const checkbox = screen.getByRole('checkbox', { name: 'Alpha' });
    expect(checkbox).not.toHaveTextContent('Ann');
    expect(checkbox).not.toHaveTextContent('Sample ECommerce');
    expect(screen.getByText('Owner').closest('[aria-hidden="true"]')).toBeNull();
    expect(screen.getByText('Name').closest('[aria-hidden="true"]')).toBeNull();
  });

  it('reflects selection through aria-checked', () => {
    renderList({ selectedIds: new Set(['b']) });

    expect(screen.getByRole('checkbox', { name: 'Alpha' })).toHaveAttribute(
      'aria-checked',
      'false',
    );
    expect(screen.getByRole('checkbox', { name: 'Beta' })).toHaveAttribute('aria-checked', 'true');
  });

  it('calls onToggle on click, Enter, and Space', async () => {
    const { onToggle } = renderList();
    const checkbox = screen.getByRole('checkbox', { name: 'Alpha' });

    await user.click(checkbox);
    await user.keyboard('{Enter}');
    await user.keyboard(' ');

    expect(onToggle).toHaveBeenCalledTimes(3);
    expect(onToggle).toHaveBeenCalledWith('a');
  });

  it('calls onToggle once on a click anywhere on the row', async () => {
    const { onToggle } = renderList();

    await user.click(screen.getByText('Ann'));

    expect(onToggle).toHaveBeenCalledTimes(1);
    expect(onToggle).toHaveBeenCalledWith('a');
  });

  it('toggles from the row itself and ignores clicks and keys from a control inside it', async () => {
    const { onToggle } = renderList({
      items: [
        {
          id: 'a',
          title: 'Alpha',
          listCells: { owner: <button type="button">Open</button> },
          children: null,
        },
      ],
      columns: [{ id: 'owner', header: 'Owner' }],
    });

    await user.click(screen.getByText('Alpha'));
    expect(onToggle).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Open' }));
    await user.keyboard('{Enter}');
    await user.keyboard(' ');
    expect(onToggle).toHaveBeenCalledTimes(1);

    screen.getByRole('checkbox', { name: 'Alpha' }).focus();
    await user.keyboard(' ');
    expect(onToggle).toHaveBeenCalledTimes(2);
  });

  it('does not toggle disabled rows', async () => {
    const { onToggle } = renderList();

    await user.click(screen.getByText('Gamma'));

    expect(onToggle).not.toHaveBeenCalled();
  });

  describe('row colours', () => {
    const renderThemedList = (selectedIds: ReadonlySet<string> = new Set()) =>
      render(
        <MockedSisenseContextProvider>
          <ThemeProvider theme={THEME}>
            <BrowserList
              items={items}
              columns={columns}
              selectedIds={selectedIds}
              isSelectionCheckboxVisible
              onToggle={vi.fn()}
              selectAllState="none"
              onToggleAll={vi.fn()}
            />
          </ThemeProvider>
        </MockedSisenseContextProvider>,
      );

    it('keeps the row text colour and a transparent background until hovered or selected', () => {
      renderThemedList();

      const row = listRow('Alpha');
      expect(row).toHaveStyle({ color: '#5B6372' });
      expect(getComputedStyle(row).backgroundColor).toBe('rgba(0, 0, 0, 0)');
    });

    it('hovers with a light tint of the text colour, never the dark divider colour', () => {
      renderThemedList();

      const hover = hoverBackgroundOf(listRow('Alpha'));
      expect(hover).toBe('rgba(91, 99, 114, 0.08)');
    });

    it('shows a selected row with a slightly stronger tint, and a stronger one on hover', () => {
      renderThemedList(new Set(['b']));

      const selected = listRow('Beta');
      expect(selected).toHaveStyle({ backgroundColor: 'rgba(91, 99, 114, 0.14)' });
      expect(hoverBackgroundOf(selected)).toBe('rgba(91, 99, 114, 0.2)');
    });

    it('separates the header and the rows with the light card divider colour', () => {
      renderThemedList();

      const divider = 'rgba(91, 99, 114, 0.25)';
      expect(listRow('Alpha')).toHaveStyle({ borderBottomColor: divider });
      const headerRow = screen.getByText('Name').parentElement?.parentElement;
      expect(headerRow).toHaveStyle({ borderBottomColor: divider });
    });
  });

  it('hides the checkbox indicators and Select all when isSelectionCheckboxVisible is false', () => {
    renderList({ isSelectionCheckboxVisible: false, selectedIds: new Set(['a']) });

    expect(screen.queryByTestId(BROWSER_SELECTION_INDICATOR_TEST_ID)).not.toBeInTheDocument();
    expect(screen.queryByRole('checkbox', { name: 'Select all on this page' })).toBeNull();
  });

  describe('select all', () => {
    it.each([
      ['none', 'false'],
      ['some', 'mixed'],
      ['all', 'true'],
    ] as const)('shows a %s-selected page as aria-checked %s', (selectAllState, ariaChecked) => {
      renderList({ selectAllState });

      expect(screen.getByRole('checkbox', { name: 'Select all on this page' })).toHaveAttribute(
        'aria-checked',
        ariaChecked,
      );
    });

    it('calls onToggleAll on click and keyboard', async () => {
      const { onToggleAll, onToggle } = renderList();
      const selectAll = screen.getByRole('checkbox', { name: 'Select all on this page' });

      await user.click(selectAll);
      await user.keyboard(' ');

      expect(onToggleAll).toHaveBeenCalledTimes(2);
      expect(onToggle).not.toHaveBeenCalled();
    });

    it('is disabled when every row on the page is disabled', () => {
      renderList({ items: [{ id: 'c', title: 'Gamma', isDisabled: true, children: null }] });

      expect(screen.getByRole('checkbox', { name: 'Select all on this page' })).toHaveAttribute(
        'aria-disabled',
        'true',
      );
    });
  });
  describe('sorting', () => {
    const sortableColumns: BrowserListProps['columns'] = [
      { id: 'owner', header: 'Owner', isSortable: true },
      { id: 'source', header: 'Data source' },
      { id: 'modified', header: 'Modified', isSortable: true, initialSortDirection: 'descending' },
    ];

    it('offers no sort buttons without onSortChange', () => {
      renderList({ columns: sortableColumns });

      expect(screen.queryByRole('button', { name: 'Name' })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Owner' })).not.toBeInTheDocument();
    });

    it('sorts by the name column and by sortable columns only', () => {
      const onSortChange = vi.fn();
      renderList({ columns: sortableColumns, onSortChange });

      expect(screen.getByRole('button', { name: 'Name' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Owner' })).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Data source' })).not.toBeInTheDocument();
    });

    it('starts a column in its initial direction', async () => {
      const onSortChange = vi.fn();
      renderList({ columns: sortableColumns, onSortChange });

      await user.click(screen.getByRole('button', { name: 'Name' }));
      await user.click(screen.getByRole('button', { name: 'Modified' }));

      expect(onSortChange).toHaveBeenNthCalledWith(1, {
        columnId: BROWSER_LIST_NAME_COLUMN_ID,
        direction: 'ascending',
      });
      expect(onSortChange).toHaveBeenNthCalledWith(2, {
        columnId: 'modified',
        direction: 'descending',
      });
    });

    it('turns the order round when the sorted column is picked again', async () => {
      const onSortChange = vi.fn();
      renderList({
        columns: sortableColumns,
        sort: { columnId: 'owner', direction: 'ascending' },
        onSortChange,
      });

      await user.click(screen.getByRole('button', { name: /^Owner/ }));

      expect(onSortChange).toHaveBeenCalledWith({ columnId: 'owner', direction: 'descending' });
    });

    it('tells assistive technology how the sorted column is sorted', () => {
      renderList({
        columns: sortableColumns,
        sort: { columnId: 'owner', direction: 'descending' },
        onSortChange: vi.fn(),
      });

      expect(screen.getByRole('button', { name: 'Owner sorted descending' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Name' })).toBeInTheDocument();
    });

    it('names a sort button by the column label when the header is only an icon', () => {
      renderList({
        columns: [
          { id: 'owner', header: <svg aria-hidden />, label: 'Owner', isSortable: true },
          { id: 'source', header: <svg aria-hidden />, label: 'Data source', isSortable: true },
        ],
        sort: { columnId: 'owner', direction: 'ascending' },
        onSortChange: vi.fn(),
      });

      expect(screen.getByRole('button', { name: 'Owner sorted ascending' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Data source' })).toBeInTheDocument();
    });

    it('keeps the visible header text in the sort button name when the label differs', () => {
      renderList({
        columns: [{ id: 'owner', header: 'Created by', label: 'Author', isSortable: true }],
        sort: { columnId: 'owner', direction: 'descending' },
        onSortChange: vi.fn(),
      });

      expect(
        screen.getByRole('button', { name: 'Created by sorted descending' }),
      ).toBeInTheDocument();
    });

    it('names a sort button by the label, or else the column id, when the header is blank', () => {
      renderList({
        columns: [
          { id: 'owner', header: ' ', label: 'Author', isSortable: true },
          { id: 'source', header: '', isSortable: true },
        ],
        onSortChange: vi.fn(),
      });

      expect(screen.getByRole('button', { name: 'Author' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'source' })).toBeInTheDocument();
    });

    it('does not pick a row when a header is clicked', async () => {
      const { onToggle } = renderList({ columns: sortableColumns, onSortChange: vi.fn() });

      await user.click(screen.getByRole('button', { name: 'Owner' }));

      expect(onToggle).not.toHaveBeenCalled();
    });

    it('works out the next sort', () => {
      expect(getNextBrowserListSort(undefined, 'a')).toEqual({
        columnId: 'a',
        direction: 'ascending',
      });
      expect(getNextBrowserListSort({ columnId: 'a', direction: 'descending' }, 'a')).toEqual({
        columnId: 'a',
        direction: 'ascending',
      });
      expect(
        getNextBrowserListSort({ columnId: 'a', direction: 'ascending' }, 'b', 'descending'),
      ).toEqual({ columnId: 'b', direction: 'descending' });
    });
  });

  describe('resizing', () => {
    it('offers no resize handles unless the columns are resizable', () => {
      renderList({ onColumnWidthChange: vi.fn() });

      expect(screen.queryByRole('separator')).not.toBeInTheDocument();
    });

    it('offers no resize handles when nothing takes the new width', () => {
      renderList({ isResizable: true });

      expect(screen.queryByRole('separator')).not.toBeInTheDocument();
    });

    it('names a handle on every column, the name column included', () => {
      renderList({ isResizable: true, onColumnWidthChange: vi.fn() });

      expect(screen.getByRole('separator', { name: 'Resize the Name column' })).toBeInTheDocument();
      expect(
        screen.getByRole('separator', { name: 'Resize the Owner column' }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole('separator', { name: 'Resize the Data source column' }),
      ).toBeInTheDocument();
    });

    it('resizes a column with the arrow keys, within its bounds', async () => {
      const onColumnWidthChange = vi.fn();
      renderList({
        columns: [{ id: 'owner', header: 'Owner', minWidth: 100 }],
        isResizable: true,
        columnWidths: { owner: 110 },
        onColumnWidthChange,
      });
      const handle = screen.getByRole('separator', { name: 'Resize the Owner column' });
      expect(handle).toHaveAttribute('aria-valuenow', '110');
      expect(handle).toHaveAttribute('aria-valuemin', '100');

      handle.focus();
      await user.keyboard('{ArrowRight}');
      await user.keyboard('{ArrowLeft}');

      expect(onColumnWidthChange).toHaveBeenNthCalledWith(1, 'owner', 126);
      expect(onColumnWidthChange).toHaveBeenNthCalledWith(2, 'owner', 100);
    });

    it('resizes a column by dragging its edge', () => {
      const onColumnWidthChange = vi.fn();
      renderList({ isResizable: true, columnWidths: { owner: 120 }, onColumnWidthChange });
      const handle = screen.getByRole('separator', { name: 'Resize the Owner column' });

      // jsdom's pointer events carry no coordinates; mouse events of the same names do.
      const pointer = (type: string, clientX: number) =>
        fireEvent(handle, new MouseEvent(type, { bubbles: true, clientX }));
      pointer('pointerdown', 200);
      pointer('pointermove', 250);
      pointer('pointerup', 250);
      pointer('pointermove', 400);

      expect(onColumnWidthChange).toHaveBeenCalledTimes(1);
      expect(onColumnWidthChange).toHaveBeenCalledWith('owner', 170);
    });

    it('gives resized columns their width in the grid template', () => {
      expect(
        buildBrowserListTemplateColumns(columns, true, {
          [BROWSER_LIST_NAME_COLUMN_ID]: 200,
          source: 150,
        }),
      ).toBe('16px 200px 120px 150px');
    });

    it('reads only the widths stored for a column, never an inherited property', () => {
      const ownColumns = [{ id: 'constructor', header: 'Constructor', width: '120px' }];

      expect(buildBrowserListTemplateColumns(ownColumns, false, {})).toBe('minmax(0, 2fr) 120px');

      const consoleError = vi.spyOn(console, 'error');
      renderList({
        columns: ownColumns,
        isResizable: true,
        columnWidths: {},
        onColumnWidthChange: vi.fn(),
      });
      expect(
        screen.getByRole('separator', { name: 'Resize the Constructor column' }),
      ).toHaveAttribute('aria-valuenow', String(DEFAULT_BROWSER_LIST_COLUMN_MIN_WIDTH));
      // A row without a cell for the column renders it empty, not an inherited function.
      expect(consoleError).not.toHaveBeenCalled();
      consoleError.mockRestore();
    });

    it('keeps a width between the smallest and the largest', () => {
      expect(clampBrowserListColumnWidth(10, 64)).toBe(64);
      expect(clampBrowserListColumnWidth(99.6, 64)).toBe(100);
      expect(clampBrowserListColumnWidth(5000, 64)).toBe(BROWSER_LIST_COLUMN_MAX_WIDTH);
    });
  });
});
