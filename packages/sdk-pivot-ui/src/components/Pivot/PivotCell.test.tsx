import { TreeNodeMetadata } from '@sisense/sdk-pivot-query-client';
import { fireEvent, render, screen } from '@testing-library/react';

import { PivotTreeNode } from '../../data-handling';
import * as helpers from '../PivotCell/helpers';
import PivotCell, { PivotCellProps } from './PivotCell';

const TEXT_CONTENT: string = 'test content';

describe('PivotCell Component', () => {
  const defaultState = {
    cellPadding: 0,
    isDrilled: false,
    isSelected: false,
    sortIconShouldBeVisible: false,
    sortingPopup: null,
    merge: {},
    isEmbedImage: false,
    toolTipText: '',
  };

  const defaultProps: PivotCellProps = {
    isDataCell: true,
    treeNode: { value: TEXT_CONTENT },
    measure: () => {},
    rowIndex: 1,
    columnIndex: 1,
    fixedWidth: false,
    tdComponent: 'td',
    styleObj: {},
    onSortingSettingsChanged: (
      treeNode: PivotTreeNode | undefined,
      metadata: TreeNodeMetadata | undefined,
      cell: PivotCell,
    ) => {},
  };

  const pivotCell = <PivotCell {...defaultProps} />;
  const setStateSpy = vi.spyOn(PivotCell.prototype, 'setState');
  const getTooltip = vi.spyOn(helpers, 'getTooltip');

  beforeAll(() => {
    Object.defineProperty(HTMLElement.prototype, 'offsetWidth', { configurable: true, value: 100 });
  });

  // Re-spying returns the same spy since Vitest 4, so reset the spies' calls per test instead.
  beforeEach(() => {
    getTooltip.mockClear();
    setStateSpy.mockClear();
  });

  test('getTooltip should not be called', () => {
    const { rerender } = render(pivotCell);
    expect(getTooltip).not.toHaveBeenCalled();
    rerender(<PivotCell {...defaultProps} />);
    expect(getTooltip).not.toHaveBeenCalled();
  });

  test('getTooltip should be called twice but not change tooltip', () => {
    const { rerender } = render(pivotCell);
    const contentElement = screen.getByTestId('cell-content');
    Object.defineProperty(contentElement, 'offsetWidth', { configurable: true, value: 10 });

    rerender(<PivotCell {...defaultProps} isDataCell={false} />);
    expect(getTooltip).toHaveBeenCalledOnce();
    expect(setStateSpy).not.toHaveBeenCalledWith({
      ...defaultState,
      toolTipText: TEXT_CONTENT,
    });
  });

  test('getTooltip should be called twice and change tooltip to the text content', () => {
    const { rerender } = render(pivotCell);

    const contentElement = screen.getByTestId('cell-content');
    Object.defineProperty(contentElement, 'offsetWidth', { configurable: true, value: 500 });
    rerender(<PivotCell {...defaultProps} isDataCell={false} />);
    expect(getTooltip).toHaveBeenCalledTimes(2);
    expect(setStateSpy).toHaveBeenCalledWith({
      ...defaultState,
      toolTipText: TEXT_CONTENT,
    });
  });
});

describe('PivotCell HTML content', () => {
  const UNSAFE_HTML = '<b>bold</b><img src="x" onerror="alert(1)">';

  const htmlCellProps: PivotCellProps = {
    isDataCell: false,
    treeNode: { value: UNSAFE_HTML },
    measure: () => {},
    rowIndex: 1,
    columnIndex: 1,
    fixedWidth: false,
    tdComponent: 'td',
    styleObj: {},
    allowHtml: true,
    onSortingSettingsChanged: () => {},
  };

  const getRenderedImage = (container: HTMLElement) => container.querySelector('img');

  test('renders the HTML as is when sanitizing is off', () => {
    const { container } = render(<PivotCell {...htmlCellProps} sanitizeHtml={false} />);

    expect(getRenderedImage(container)?.getAttribute('onerror')).toBe('alert(1)');
  });

  test('sanitizes the HTML when sanitizing is on', () => {
    const { container } = render(<PivotCell {...htmlCellProps} sanitizeHtml />);

    expect(container.querySelector('b')?.textContent).toBe('bold');
    expect(getRenderedImage(container)?.hasAttribute('onerror')).toBe(false);
  });

  test('sanitizes a cell already on screen when sanitizing is turned on', () => {
    const { container, rerender } = render(<PivotCell {...htmlCellProps} sanitizeHtml={false} />);
    rerender(<PivotCell {...htmlCellProps} sanitizeHtml />);

    expect(getRenderedImage(container)?.hasAttribute('onerror')).toBe(false);
  });
});

describe('PivotCell hover', () => {
  const props: PivotCellProps = {
    isDataCell: true,
    treeNode: { value: TEXT_CONTENT },
    measure: () => {},
    rowIndex: 1,
    columnIndex: 1,
    fixedWidth: false,
    tdComponent: 'td',
    styleObj: {},
    onSortingSettingsChanged: () => {},
  };

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const hover = (cell: HTMLElement) => {
    fireEvent.mouseEnter(cell);
    vi.advanceTimersByTime(100);
    fireEvent.mouseLeave(cell);
  };

  test('reports every entry into a cell when only an enter handler is given', () => {
    const onCellEnter = vi.fn();
    const { container } = render(<PivotCell {...props} onCellEnter={onCellEnter} />);
    const cell = container.firstElementChild as HTMLElement;

    hover(cell);
    hover(cell);

    expect(onCellEnter).toHaveBeenCalledTimes(2);
  });

  test('reports a leave for every reported entry', () => {
    const onCellEnter = vi.fn();
    const onCellLeave = vi.fn();
    const { container } = render(
      <PivotCell {...props} onCellEnter={onCellEnter} onCellLeave={onCellLeave} />,
    );
    const cell = container.firstElementChild as HTMLElement;

    hover(cell);
    hover(cell);

    expect(onCellEnter).toHaveBeenCalledTimes(2);
    expect(onCellLeave).toHaveBeenCalledTimes(2);
  });
});
