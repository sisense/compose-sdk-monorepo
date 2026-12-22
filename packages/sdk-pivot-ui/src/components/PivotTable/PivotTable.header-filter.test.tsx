import { createRef, type ReactElement } from 'react';

import {
  type Metadata,
  PanelType,
  type PivotTreeNode,
  treeNode,
  TreeService,
  UserType,
} from '@sisense/sdk-pivot-query-client';
import { act, render } from '@testing-library/react';

import type { PivotHeaderFilterOptions } from '../Pivot/HeaderFilterButton';
import type { PivotCellProps } from '../Pivot/PivotCell';
import { tableType } from './constants';
import { PivotTable } from './PivotTable';

// The inner tables would render the cells; the tests call the cell renderer directly.
vi.mock('./PivotInnerTable.js', async () => {
  const ReactModule = await import('react');
  class PivotInnerTable extends ReactModule.PureComponent {
    render() {
      return null;
    }
  }
  return { PivotInnerTable };
});

const REGION = 0;
const GENDER = 1;
const AGE = 2;
const REVENUE = 3;

const tableProps = {
  width: 400,
  height: 200,
  scrollBarsMargin: 9,
  onSortingSettingsChanged: () => {},
};

const headerFilter: PivotHeaderFilterOptions = {
  getState: (jaqlIndex) => ({ label: `Filter ${jaqlIndex}`, isFiltered: false, isOpen: false }),
  onOpen: () => {},
};

const revenue: PivotTreeNode = {
  value: 'Revenue',
  jaqlIndex: REVENUE,
  metadataType: PanelType.MEASURES,
};

const member = (value: string, jaqlIndex: number, children?: PivotTreeNode[]): PivotTreeNode => ({
  value,
  jaqlIndex,
  metadataType: PanelType.COLUMNS,
  children,
});

/** Rows: Region. Columns: Gender, with Revenue under each member: a 2-row header. */
const GENDER_COLUMNS = [member('Female', GENDER, [revenue]), member('Male', GENDER, [revenue])];

const createTrees = (columns = GENDER_COLUMNS, headerRows = 2) => ({
  columns: new TreeService(treeNode.wrapInRootNode(columns), false),
  corner: new TreeService(
    treeNode.wrapInRootNode([
      {
        value: 'Region',
        jaqlIndex: REGION,
        metadataType: PanelType.ROWS,
        userType: UserType.CORNER,
      } as PivotTreeNode,
    ]),
    false,
    headerRows,
  ),
});

const renderTable = (
  filter: PivotHeaderFilterOptions | undefined,
  trees = createTrees(),
  isFixedEnabled = true,
  isMeasured = true,
  width = tableProps.width,
) => {
  const ref = createRef<PivotTable>();
  const { container, unmount } = render(
    <PivotTable
      ref={ref}
      {...tableProps}
      width={width}
      isFixedEnabled={isFixedEnabled}
      headerFilter={filter}
    />,
  );
  act(() => {
    ref.current?.initialize(undefined, trees.columns, trees.corner, {
      cellsMetadata: new Map([['0-0', { rowIndex: 0, colIndex: 0 } as Metadata]]),
    });
  });
  if (isMeasured) {
    // the sizes the cells report once measured, which give the fixed tables their size
    act(() => ref.current?.onChange({ 0: 80, 1: 60, 2: 60 }, { 0: 24, 1: 24 }));
  }
  /** Renders the cell at a row and column of the whole table, as the table `renderedIn` draws it. */
  const cell = (rowIndex: number, colIndex: number, renderedIn: string, clone = true) =>
    ref.current?.cellRenderer({
      type: renderedIn,
      clone,
      rowIndex,
      colIndex,
      rowHeight: undefined,
      colWidth: undefined,
      borderWidth: 1,
    }) as ReactElement<PivotCellProps> | null;
  return { ref, cell, corner: trees.corner, container, unmount };
};

describe('PivotTable header filter', () => {
  it('keeps the corner as built: no extra row for the Columns titles', () => {
    const { ref, corner, cell } = renderTable(headerFilter);

    expect(ref.current?.state.cornerTreeService).toBe(corner);
    expect(cell(0, 0, tableType.CORNER)?.props.treeNode?.value).toBe('Region');
    expect(cell(0, 1, tableType.COLUMNS)?.props.treeNode?.value).toBe('Female');
  });

  it('gives the button to each Columns member and to the Rows title', () => {
    const { cell } = renderTable(headerFilter);

    for (const shown of [cell(0, 1, tableType.COLUMNS), cell(0, 2, tableType.COLUMNS)]) {
      expect(shown?.props.headerFilter).toBe(headerFilter);
      expect(shown?.props.drawsHeaderFilterButton).toBe(true);
    }
    expect(cell(0, 0, tableType.CORNER)?.props.drawsHeaderFilterButton).toBe(true);
  });

  it('draws each button once: not on the copies of a header under the fixed tables', () => {
    const { cell } = renderTable(headerFilter);

    // the scrolling table draws the whole header under the fixed tables
    expect(cell(0, 1, tableType.DATA, false)?.props.drawsHeaderFilterButton).toBe(false);
    // the columns and rows fixed tables each draw the corner under the corner table
    expect(cell(0, 0, tableType.COLUMNS)?.props.drawsHeaderFilterButton).toBe(false);
    expect(cell(0, 0, tableType.ROWS)?.props.drawsHeaderFilterButton).toBe(false);
  });

  it("keeps the button's room in the copy the column widths are measured on", () => {
    const { cell } = renderTable(headerFilter);

    // the scrolling table's copy sizes the column: it still gets the header filter, so the cell
    // keeps the button's room and the column is measured wide enough for label and button
    expect(cell(0, 1, tableType.DATA, false)?.props.headerFilter).toBe(headerFilter);
    expect(cell(0, 0, tableType.DATA, false)?.props.headerFilter).toBe(headerFilter);
  });

  it('draws the buttons on the scrolling table without fixed headers', () => {
    const { cell } = renderTable(headerFilter, createTrees(), false);

    expect(cell(0, 1, tableType.DATA, false)?.props.drawsHeaderFilterButton).toBe(true);
  });

  it('draws the buttons on the scrolling table while the fixed tables have no size', () => {
    // cells not measured yet, or measured while the table was hidden: the fixed tables collapse
    const { cell } = renderTable(headerFilter, createTrees(), true, false);

    expect(cell(0, 1, tableType.DATA, false)?.props.drawsHeaderFilterButton).toBe(true);
    expect(cell(0, 0, tableType.DATA, false)?.props.drawsHeaderFilterButton).toBe(true);
    expect(cell(0, 1, tableType.COLUMNS)?.props.drawsHeaderFilterButton).toBe(false);
    expect(cell(0, 0, tableType.CORNER)?.props.drawsHeaderFilterButton).toBe(false);
  });
});

describe('PivotTable header filter in a narrow table', () => {
  // the Rows column (80px) takes more than three quarters of a 100px table: the corner and rows
  // fixed tables are hidden, and the columns fixed table shows the corner
  const renderNarrow = () => renderTable(headerFilter, createTrees(), true, true, 100);

  it('hides the left fixed tables', () => {
    const { container } = renderNarrow();

    expect(container.querySelector('.multi-grid--no-fixed-left')).not.toBeNull();
  });

  it("draws the Rows title's button in the columns fixed table, the copy that is seen", () => {
    const { cell } = renderNarrow();

    expect(cell(0, 0, tableType.COLUMNS)?.props.drawsHeaderFilterButton).toBe(true);
    // no second button in the hidden copies, nor under the columns fixed table
    expect(cell(0, 0, tableType.CORNER)?.props.drawsHeaderFilterButton).toBe(false);
    expect(cell(0, 0, tableType.ROWS)?.props.drawsHeaderFilterButton).toBe(false);
    expect(cell(0, 0, tableType.DATA, false)?.props.drawsHeaderFilterButton).toBe(false);
  });

  it('keeps the Columns members drawing their buttons once, in the columns fixed table', () => {
    const { cell } = renderNarrow();

    expect(cell(0, 1, tableType.COLUMNS)?.props.drawsHeaderFilterButton).toBe(true);
    expect(cell(0, 1, tableType.DATA, false)?.props.drawsHeaderFilterButton).toBe(false);
  });

  it('keeps the corner table drawing the button in a wide table', () => {
    const { cell, container } = renderTable(headerFilter);

    expect(container.querySelector('.multi-grid--no-fixed-left')).toBeNull();
    expect(cell(0, 0, tableType.CORNER)?.props.drawsHeaderFilterButton).toBe(true);
    expect(cell(0, 0, tableType.COLUMNS)?.props.drawsHeaderFilterButton).toBe(false);
  });
});

describe('PivotTable shown after being hidden', () => {
  let observed: Array<{ callback: ResizeObserverCallback; disconnect: () => void }> = [];

  /** Reports a size of the scrolling view to the table's observer. */
  const resize = (width: number, height: number) =>
    act(() =>
      observed[0].callback(
        [{ contentRect: { width, height } } as ResizeObserverEntry],
        {} as ResizeObserver,
      ),
    );

  beforeEach(() => {
    observed = [];
    vi.stubGlobal(
      'ResizeObserver',
      class {
        disconnect = vi.fn();

        constructor(callback: ResizeObserverCallback) {
          observed.push({ callback, disconnect: this.disconnect });
        }

        observe() {}
      },
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('measures the cells again when the table is shown after being hidden', () => {
    const { ref } = renderTable(headerFilter);
    const notifyChange = vi.spyOn(ref.current!.state.tableSize, 'notifyChange');

    resize(400, 200); // shown from the start: the cells were measured
    expect(notifyChange).not.toHaveBeenCalled();

    resize(0, 0); // hidden
    resize(400, 200); // shown again
    expect(notifyChange).toHaveBeenCalledTimes(1);

    resize(500, 200); // a resize while shown is not a show
    expect(notifyChange).toHaveBeenCalledTimes(1);
  });

  it('measures the cells once a table drawn hidden is shown', () => {
    const { ref } = renderTable(headerFilter, createTrees(), true, false);
    const notifyChange = vi.spyOn(ref.current!.state.tableSize, 'notifyChange');

    resize(0, 0);
    resize(400, 200);

    expect(notifyChange).toHaveBeenCalledTimes(1);
  });

  it('stops watching when the table is removed', () => {
    const { unmount } = renderTable(headerFilter);

    unmount();

    expect(observed[0].disconnect).toHaveBeenCalled();
  });
});
