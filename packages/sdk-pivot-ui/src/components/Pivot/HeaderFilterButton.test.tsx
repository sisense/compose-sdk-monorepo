import { PanelType, UserType } from '@sisense/sdk-pivot-query-client';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import type { PivotTreeNode } from '../../data-handling';
import {
  getHeaderFilterJaqlIndex,
  HeaderFilterButton,
  type PivotHeaderFilterOptions,
} from './HeaderFilterButton';
import type { PivotCellProps } from './PivotCell';
import PivotCell from './PivotCell';

const rowsTitle: PivotTreeNode = {
  value: 'Region',
  jaqlIndex: 0,
  metadataType: PanelType.ROWS,
  userType: UserType.CORNER,
};

const columnsTitle: PivotTreeNode = {
  value: 'Gender',
  jaqlIndex: 2,
  metadataType: PanelType.COLUMNS,
  userType: UserType.CORNER,
};

const columnsMember: PivotTreeNode = {
  value: 'Female',
  jaqlIndex: 2,
  metadataType: PanelType.COLUMNS,
};

describe('getHeaderFilterJaqlIndex', () => {
  it('returns the field index of a Rows title and of a Columns member', () => {
    expect(getHeaderFilterJaqlIndex(rowsTitle)).toBe(0);
    expect(getHeaderFilterJaqlIndex(columnsMember)).toBe(2);
  });

  it.each<[string, PivotTreeNode | undefined]>([
    ['no node', undefined],
    ['a Rows member', { value: 'North', jaqlIndex: 0, metadataType: PanelType.ROWS }],
    ['a measure header', { value: 'Revenue', jaqlIndex: 3, metadataType: PanelType.MEASURES }],
    ['a Columns title in the corner', columnsTitle],
    ['a Columns subtotal', { ...columnsMember, userType: UserType.SUB_TOTAL }],
    ['a Columns grand total', { ...columnsMember, userType: UserType.GRAND_TOTAL }],
    ['a node without index', { ...rowsTitle, jaqlIndex: undefined }],
    ['a node of a panel without field', { ...columnsMember, jaqlIndex: Infinity }],
  ])('returns undefined for %s', (_, node) => {
    expect(getHeaderFilterJaqlIndex(node)).toBeUndefined();
  });
});

describe('PivotCell header filter button', () => {
  const baseProps: PivotCellProps = {
    isDataCell: false,
    measure: () => {},
    rowIndex: 0,
    columnIndex: 0,
    fixedWidth: false,
    tdComponent: 'div',
    styleObj: {},
    onSortingSettingsChanged: () => {},
  };

  const createHeaderFilter = (
    overrides: Partial<PivotHeaderFilterOptions> = {},
  ): PivotHeaderFilterOptions => ({
    getState: (jaqlIndex) => ({
      label: `Filter field ${jaqlIndex}`,
      isFiltered: false,
      isOpen: false,
    }),
    onOpen: vi.fn(),
    ...overrides,
  });

  it('draws no button without header filtering', () => {
    render(<PivotCell {...baseProps} treeNode={rowsTitle} />);
    expect(screen.queryByRole('button', { name: /Filter/ })).toBeNull();
  });

  it('draws no button on a data cell', () => {
    render(
      <PivotCell
        {...baseProps}
        isDataCell
        treeNode={rowsTitle}
        headerFilter={createHeaderFilter()}
      />,
    );
    expect(screen.queryByRole('button', { name: /Filter/ })).toBeNull();
  });

  it('draws no button when the host gives no state for the field', () => {
    render(
      <PivotCell
        {...baseProps}
        treeNode={rowsTitle}
        headerFilter={createHeaderFilter({ getState: () => null })}
      />,
    );
    expect(screen.queryByRole('button', { name: /Filter/ })).toBeNull();
  });

  it('draws a named button with its state on a Rows title', () => {
    render(
      <PivotCell
        {...baseProps}
        treeNode={rowsTitle}
        headerFilter={createHeaderFilter({
          getState: () => ({
            label: 'Filter Region',
            isFiltered: true,
            isOpen: true,
          }),
        })}
      />,
    );
    const button = screen.getByRole('button', { name: 'Filter Region' });
    expect(button.getAttribute('aria-haspopup')).toBe('dialog');
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(button.classList.contains('table-grid__header-filter-icon--active')).toBe(true);
  });

  it('opens the filter with the field index and the button, without a cell click', () => {
    const onOpen = vi.fn();
    const onCellClick = vi.fn();
    render(
      <PivotCell
        {...baseProps}
        treeNode={columnsMember}
        onCellClick={onCellClick}
        headerFilter={createHeaderFilter({ onOpen })}
      />,
    );
    const button = screen.getByRole('button', { name: 'Filter field 2' });
    fireEvent.mouseDown(button);
    fireEvent.click(button);

    expect(onOpen).toHaveBeenCalledWith(2, button);
    expect(onCellClick).not.toHaveBeenCalled();
  });

  it('is a native button, so the keyboard opens it', () => {
    render(<PivotCell {...baseProps} treeNode={rowsTitle} headerFilter={createHeaderFilter()} />);
    const button = screen.getByRole('button', { name: 'Filter field 0' });
    expect(button.tagName).toBe('BUTTON');
    expect(button.getAttribute('type')).toBe('button');
  });

  it('draws the Rows title button hidden until hover or focus, as a member, and a Tab stop', () => {
    const { container } = render(
      <PivotCell {...baseProps} treeNode={rowsTitle} headerFilter={createHeaderFilter()} />,
    );
    const button = screen.getByRole('button', { name: 'Filter field 0' });
    const cell = container.firstElementChild;

    expect(button.tabIndex).toBe(0);
    expect(button.classList.contains('table-grid__header-filter-icon--member')).toBe(false);
    expect(cell?.classList.contains('table-grid__cell--header-filter')).toBe(true);
    expect(cell?.classList.contains('table-grid__cell--header-filter-shown')).toBe(false);
  });

  it.each([
    ['filtered', { isFiltered: true, isOpen: false }],
    ['open', { isFiltered: false, isOpen: true }],
  ])("keeps a Rows title's button shown while its field is %s", (_, state) => {
    const { container } = render(
      <PivotCell
        {...baseProps}
        treeNode={rowsTitle}
        headerFilter={createHeaderFilter({
          getState: () => ({ label: 'Filter Category', ...state }),
        })}
      />,
    );

    expect(
      container.firstElementChild?.classList.contains('table-grid__cell--header-filter-shown'),
    ).toBe(true);
  });

  it("draws a Columns member's button as a member: on hover, and a Tab stop", () => {
    const { container } = render(
      <PivotCell {...baseProps} treeNode={columnsMember} headerFilter={createHeaderFilter()} />,
    );
    const button = screen.getByRole('button', { name: 'Filter field 2' });
    const cell = container.firstElementChild;

    expect(button.classList.contains('table-grid__header-filter-icon--member')).toBe(true);
    expect(cell?.classList.contains('table-grid__cell--header-filter-member')).toBe(true);
    expect(cell?.classList.contains('table-grid__cell--header-filter-shown')).toBe(false);
    expect(button.tabIndex).toBe(0);
  });

  it("keeps a filtered Columns member's button shown, filled", () => {
    const { container } = render(
      <PivotCell
        {...baseProps}
        treeNode={columnsMember}
        headerFilter={createHeaderFilter({
          getState: () => ({ label: 'Filter Gender, filtered', isFiltered: true, isOpen: false }),
        })}
      />,
    );
    const button = screen.getByRole('button', { name: 'Filter Gender, filtered' });

    expect(button.classList.contains('table-grid__header-filter-icon--active')).toBe(true);
    expect(
      container.firstElementChild?.classList.contains('table-grid__cell--header-filter-shown'),
    ).toBe(true);
  });

  it('puts the button after the label, in the cell content', () => {
    const { container } = render(
      <PivotCell {...baseProps} treeNode={columnsMember} headerFilter={createHeaderFilter()} />,
    );
    const label = screen.getByTestId('cell-content');
    const button = screen.getByRole('button', { name: 'Filter field 2' });

    expect(label.textContent).toBe('Female');
    expect(label.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(button.parentElement).toBe(container.querySelector('.table-grid__content'));
  });

  it("keeps the button's room in a copy of the cell that does not draw it", () => {
    const { container } = render(
      <PivotCell
        {...baseProps}
        treeNode={columnsMember}
        headerFilter={createHeaderFilter()}
        drawsHeaderFilterButton={false}
      />,
    );

    expect(screen.queryByRole('button')).toBeNull();
    expect(
      container.firstElementChild?.classList.contains('table-grid__cell--header-filter-member'),
    ).toBe(true);
  });

  it('takes its colors from the host as CSS variables', () => {
    render(
      <PivotCell
        {...baseProps}
        treeNode={rowsTitle}
        headerFilter={createHeaderFilter({
          colors: { icon: '#70747d', activeFill: '#ffcb05', activeStroke: '#5b6372' },
        })}
      />,
    );
    const { style } = screen.getByRole('button', { name: 'Filter field 0' });

    expect(style.getPropertyValue('--pivot-header-filter-color')).toBe('#70747d');
    expect(style.getPropertyValue('--pivot-header-filter-active-fill')).toBe('#ffcb05');
    expect(style.getPropertyValue('--pivot-header-filter-active-stroke')).toBe('#5b6372');
  });
});

describe('HeaderFilterButton keyboard', () => {
  const state = { label: 'Filter Gender', isFiltered: false, isOpen: false };

  /** One header row of a Columns level: Female, Male and Unspecified. */
  const renderLevel = (onOpen = vi.fn()) => {
    render(
      <table>
        <tbody>
          <tr>
            {[0, 1, 2].map((index) => (
              <td key={index}>
                <HeaderFilterButton jaqlIndex={2} state={state} onOpen={onOpen} isMember />
              </td>
            ))}
          </tr>
        </tbody>
      </table>,
    );
    const buttons = screen.getAllByRole('button', { name: 'Filter Gender' });
    return { buttons, onOpen, user: userEvent.setup() };
  };

  it("reaches each of the level's buttons with Tab", async () => {
    const { buttons, user } = renderLevel();

    for (const button of buttons) {
      await user.tab();
      expect(document.activeElement).toBe(button);
    }
  });

  it("opens the same field's editor from any member with Enter, anchored to that member", async () => {
    const { buttons, user, onOpen } = renderLevel();

    await user.tab();
    await user.keyboard('{Enter}');
    await user.tab();
    await user.keyboard('{Enter}');

    expect(onOpen).toHaveBeenNthCalledWith(1, 2, buttons[0]);
    expect(onOpen).toHaveBeenNthCalledWith(2, 2, buttons[1]);
  });
});
