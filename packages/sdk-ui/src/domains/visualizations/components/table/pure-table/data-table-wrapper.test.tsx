/** @vitest-environment jsdom */
import React from 'react';

import { act, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { TableDataOptionsInternal } from '@/domains/visualizations/core/chart-data-options/types';
import type { ClientApplication } from '@/infra/app/types';
import {
  SisenseContext,
  type SisenseContextPayload,
} from '@/infra/contexts/sisense-context/sisense-context';
import { getDefaultThemeSettings } from '@/infra/contexts/theme-provider/default-theme-settings';

import { DataTableWrapper } from './data-table-wrapper.js';
import { calcColumnWidths } from './helpers/calc-column-widths.js';
import styles from './styles/data-table-wrapper.module.scss';
import { DEFAULT_PADDING } from './styles/style-constants.js';
import type { TableCustomStyles } from './types.js';

type CapturedTableProps = {
  onColumnResizeEndCallback?: (newWidth: number, columnKey: string) => void;
  rowHeight?: number;
  rowHeightGetter?: (rowIndex: number) => number;
  headerHeight?: number;
  rowClassNameGetter?: (rowIndex: number) => string;
};

const updateRowHeights = vi.fn();

type FdtCapture = {
  tableProps: CapturedTableProps | undefined;
  columns: Array<Record<string, unknown>>;
};

const fdtCapture: FdtCapture = {
  tableProps: undefined,
  columns: [],
};

const resetFdtCapture = () => {
  fdtCapture.columns.length = 0;
  fdtCapture.tableProps = undefined;
};

// jsdom performs no layout, so the real helper reports a bogus scrollbar width. Pin it to 0 so
// the expected 'auto' column width stays a plain (tableWidth - padding) / columnCount.
vi.mock('@/shared/utils/get-scrollbar-width', () => ({
  getScrollbarWidth: () => 0,
}));

vi.mock('fixed-data-table-2', () => ({
  Cell: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  Column: (props: Record<string, unknown>) => {
    fdtCapture.columns.push(props);
    return null;
  },
  // fixed-data-table's Table is a class component exposing an imperative API through its ref.
  Table: React.forwardRef(function Table(
    { children, ...props }: { children?: React.ReactNode } & Record<string, unknown>,
    ref: React.ForwardedRef<unknown>,
  ) {
    fdtCapture.tableProps = props;
    React.useImperativeHandle(ref, () => ({ getApi: () => ({ updateRowHeights }) }));
    return <div data-testid="fdt-table">{children}</div>;
  }),
}));

const themeSettings = getDefaultThemeSettings();

const dataTable = {
  columns: [
    { name: 'AgeRange', type: 'string', index: 0, direction: 0 },
    { name: 'Cost', type: 'number', index: 1, direction: 0 },
  ],
  rows: [
    [{ displayValue: '0-18' }, { displayValue: '1000' }],
    [{ displayValue: '19-28' }, { displayValue: '19.123' }],
  ],
};

const dataOptions: TableDataOptionsInternal = {
  columns: [
    { column: { name: 'AgeRange', type: 'string' } },
    { column: { name: 'Cost', type: 'number' } },
  ],
};

describe('DataTableWrapper column resize', () => {
  beforeEach(() => {
    resetFdtCapture();
  });

  it('passes controlled column widths to Column when widths are supplied', () => {
    render(
      <DataTableWrapper
        dataTable={dataTable}
        dataOptions={dataOptions}
        height={400}
        width={600}
        themeSettings={themeSettings}
        onSortUpdate={vi.fn()}
        customStyles={{
          columns: {
            resizable: true,
            widths: [180, 220],
          },
        }}
      />,
    );

    expect(fdtCapture.columns[0]?.width).toBe(180);
    expect(fdtCapture.columns[1]?.width).toBe(220);
  });

  it('enables column resize by default without an explicit resizable flag', () => {
    render(
      <DataTableWrapper
        dataTable={dataTable}
        dataOptions={dataOptions}
        height={400}
        width={600}
        themeSettings={themeSettings}
        onSortUpdate={vi.fn()}
      />,
    );

    expect(fdtCapture.columns[0]?.isResizable).toBe(true);
    expect(fdtCapture.columns[0]?.minWidth).toBe(120);
    expect(fdtCapture.columns[0]?.maxWidth).toBe(350);
    expect(fdtCapture.tableProps?.onColumnResizeEndCallback).toBeTypeOf('function');
    expect(screen.getByTestId('data-table-wrapper')).toHaveStyle({
      '--csdk-table-column-resizer-color': themeSettings.general.brandColor,
    });
  });

  it('passes custom minWidth and maxWidth to Column', () => {
    render(
      <DataTableWrapper
        dataTable={dataTable}
        dataOptions={dataOptions}
        height={400}
        width={600}
        themeSettings={themeSettings}
        onSortUpdate={vi.fn()}
        customStyles={{
          columns: {
            minWidth: 80,
            maxWidth: 500,
          },
        }}
      />,
    );

    expect(fdtCapture.columns[0]?.minWidth).toBe(80);
    expect(fdtCapture.columns[0]?.maxWidth).toBe(500);
  });

  it('disables column resize when resizable is false', () => {
    render(
      <DataTableWrapper
        dataTable={dataTable}
        dataOptions={dataOptions}
        height={400}
        width={600}
        themeSettings={themeSettings}
        onSortUpdate={vi.fn()}
        customStyles={{
          columns: {
            resizable: false,
          },
        }}
      />,
    );

    expect(fdtCapture.columns[0]?.isResizable).toBe(false);
    expect(fdtCapture.tableProps?.onColumnResizeEndCallback).toBeUndefined();
  });

  it('wires resize callback and emits the full widths array on resize end', () => {
    const onColumnsResize = vi.fn();

    render(
      <DataTableWrapper
        dataTable={dataTable}
        dataOptions={dataOptions}
        height={400}
        width={600}
        themeSettings={themeSettings}
        onSortUpdate={vi.fn()}
        customStyles={{
          columns: {
            resizable: true,
            onColumnsResize,
          },
        }}
      />,
    );

    expect(fdtCapture.tableProps?.onColumnResizeEndCallback).toBeTypeOf('function');
    expect(fdtCapture.columns[0]?.isResizable).toBe(true);
    expect(fdtCapture.columns[0]?.minWidth).toBe(120);
    expect(fdtCapture.columns[0]?.maxWidth).toBe(350);

    const onColumnResizeEndCallback = fdtCapture.tableProps?.onColumnResizeEndCallback;
    if (!onColumnResizeEndCallback) {
      throw new Error('expected onColumnResizeEndCallback to be defined');
    }

    // Column '0' is the resized column ('AgeRange'); column '1' ('Cost') is expected to keep
    // its originally-computed width, matching what DataTableWrapper passes to calcColumnWidths.
    const [, expectedCostWidth] = calcColumnWidths(
      dataTable,
      true,
      [{ isHtml: false }, { isHtml: false }],
      {
        fontFamily: themeSettings.typography?.fontFamily,
      },
    );

    act(() => {
      onColumnResizeEndCallback(200, '0');
    });

    expect(onColumnsResize).toHaveBeenCalledWith([200, expectedCostWidth]);
  });
});

describe('DataTableWrapper resized widths', () => {
  beforeEach(() => {
    resetFdtCapture();
  });

  const renderTable = (table: typeof dataTable) => (
    <DataTableWrapper
      dataTable={table}
      dataOptions={dataOptions}
      height={400}
      width={600}
      themeSettings={themeSettings}
      onSortUpdate={vi.fn()}
      customStyles={{ columns: { resizable: true } }}
    />
  );

  const lastRenderedColumnWidths = () =>
    fdtCapture.columns.slice(-dataTable.columns.length).map((column) => column.width);

  it('keeps a resized width across new rows and drops it when the columns change', () => {
    const { rerender } = render(renderTable(dataTable));
    const [computedAgeWidth] = lastRenderedColumnWidths();

    act(() => {
      fdtCapture.tableProps?.onColumnResizeEndCallback?.(200, '0');
    });
    expect(lastRenderedColumnWidths()[0]).toBe(200);

    // Paging: same columns, other rows.
    rerender(renderTable({ ...dataTable, rows: [dataTable.rows[1]] }));
    expect(lastRenderedColumnWidths()[0]).toBe(200);

    // A different column schema resets the resized widths.
    const renamed = {
      ...dataTable,
      columns: [{ ...dataTable.columns[0], name: 'Age' }, dataTable.columns[1]],
    };
    rerender(renderTable(renamed));
    expect(lastRenderedColumnWidths()[0]).not.toBe(200);
    expect(computedAgeWidth).not.toBe(200);
  });
});

describe("DataTableWrapper 'auto' column width", () => {
  const TABLE_WIDTH = 600;
  // DataTableWrapper lays 'auto' columns out over the table width minus its horizontal padding
  // (DEFAULT_PADDING on each side) and the scrollbar width (mocked to 0 above).
  const expectedAutoWidth = (TABLE_WIDTH - DEFAULT_PADDING * 2) / dataTable.columns.length;

  const renderAutoWidthTable = (columns: TableCustomStyles['columns'] = {}) =>
    render(
      <DataTableWrapper
        dataTable={dataTable}
        dataOptions={dataOptions}
        height={400}
        width={TABLE_WIDTH}
        themeSettings={themeSettings}
        onSortUpdate={vi.fn()}
        customStyles={{ columns: { width: 'auto', ...columns } }}
      />,
    );

  beforeEach(() => {
    resetFdtCapture();
  });

  it('spreads columns evenly over the available table width', () => {
    renderAutoWidthTable();

    expect(fdtCapture.columns[0]?.width).toBe(expectedAutoWidth);
    expect(fdtCapture.columns[1]?.width).toBe(expectedAutoWidth);
  });

  it('takes precedence over per-column widths coming from data options', () => {
    render(
      <DataTableWrapper
        dataTable={dataTable}
        dataOptions={{
          columns: [
            { column: { name: 'AgeRange', type: 'string' }, width: 300 },
            { column: { name: 'Cost', type: 'number' }, width: 250 },
          ],
        }}
        height={400}
        width={TABLE_WIDTH}
        themeSettings={themeSettings}
        onSortUpdate={vi.fn()}
        customStyles={{ columns: { width: 'auto' } }}
      />,
    );

    expect(fdtCapture.columns[0]?.width).toBe(expectedAutoWidth);
    expect(fdtCapture.columns[1]?.width).toBe(expectedAutoWidth);
  });

  it('takes precedence over controlled (persisted) column widths', () => {
    renderAutoWidthTable({ widths: [180, 220] });

    expect(fdtCapture.columns[0]?.width).toBe(expectedAutoWidth);
    expect(fdtCapture.columns[1]?.width).toBe(expectedAutoWidth);
  });

  it('disables column resizing even when resizable is explicitly true', () => {
    const onColumnsResize = vi.fn();
    renderAutoWidthTable({ resizable: true, onColumnsResize });

    expect(fdtCapture.columns[0]?.isResizable).toBe(false);
    expect(fdtCapture.columns[1]?.isResizable).toBe(false);
    expect(fdtCapture.tableProps?.onColumnResizeEndCallback).toBeUndefined();
    expect(onColumnsResize).not.toHaveBeenCalled();
  });

  it("keeps resizing enabled for the default 'content' width mode", () => {
    render(
      <DataTableWrapper
        dataTable={dataTable}
        dataOptions={dataOptions}
        height={400}
        width={TABLE_WIDTH}
        themeSettings={themeSettings}
        onSortUpdate={vi.fn()}
        customStyles={{ columns: { width: 'content' } }}
      />,
    );

    expect(fdtCapture.columns[0]?.isResizable).toBe(true);
    expect(fdtCapture.tableProps?.onColumnResizeEndCallback).toBeTypeOf('function');
  });
});

describe('DataTableWrapper word wrap', () => {
  const TABLE_WIDTH = 600;
  // 'auto' columns are (600 - 2 * 8) / 2 = 292px wide. The canvas mock measures one pixel per
  // character, so a data cell fits 292 - 36 - 2 = 254 characters per line, and a header cell (with
  // its field type icon) 292 - 36 - 29 - 2 = 225.
  const longValue = 'x'.repeat(600); // 3 lines
  const longTitle = 'y'.repeat(500); // 3 lines
  const threeLinesHeight = 3 * 18 + 2 * 4;

  const wrapDataTable = {
    columns: dataTable.columns,
    rows: [
      [{ displayValue: longValue }, { displayValue: '1000' }],
      [{ displayValue: 'short' }, { displayValue: '19.123' }],
    ],
  };
  const wrapDataOptions: TableDataOptionsInternal = {
    columns: [
      { column: { name: 'AgeRange', type: 'string' }, name: longTitle },
      { column: { name: 'Cost', type: 'number' } },
    ],
  };

  const wrapTable = (
    customStyles: TableCustomStyles,
    {
      onLayoutChange,
      width = TABLE_WIDTH,
      dataOptions = wrapDataOptions,
    }: {
      onLayoutChange?: (layout: unknown) => void;
      width?: number;
      dataOptions?: TableDataOptionsInternal;
    } = {},
  ) => (
    <DataTableWrapper
      dataTable={wrapDataTable}
      dataOptions={dataOptions}
      height={400}
      width={width}
      themeSettings={themeSettings}
      onSortUpdate={vi.fn()}
      customStyles={{ columns: { width: 'auto' }, ...customStyles }}
      onLayoutChange={onLayoutChange}
    />
  );

  const renderWrapTable = (
    customStyles: TableCustomStyles,
    onLayoutChange?: (layout: unknown) => void,
  ) => render(wrapTable(customStyles, { onLayoutChange }));

  beforeEach(() => {
    resetFdtCapture();
    updateRowHeights.mockClear();
  });

  it('keeps fixed row and header heights when word wrap is off', () => {
    const onLayoutChange = vi.fn();
    renderWrapTable({}, onLayoutChange);

    expect(fdtCapture.tableProps?.rowHeight).toBe(26);
    expect(fdtCapture.tableProps?.rowHeightGetter).toBeUndefined();
    expect(fdtCapture.tableProps?.headerHeight).toBe(26);
    expect(onLayoutChange).toHaveBeenLastCalledWith({ headerHeight: 26, rowHeights: undefined });
  });

  it('grows each row to fit its wrapped values', () => {
    const onLayoutChange = vi.fn();
    renderWrapTable({ rows: { wordWrap: true } }, onLayoutChange);

    const rowHeightGetter = fdtCapture.tableProps?.rowHeightGetter;
    expect(rowHeightGetter?.(0)).toBe(threeLinesHeight);
    expect(rowHeightGetter?.(1)).toBe(26);
    expect(fdtCapture.tableProps?.headerHeight).toBe(26);
    expect(onLayoutChange).toHaveBeenLastCalledWith({
      headerHeight: 26,
      rowHeights: [threeLinesHeight, 26],
    });
  });

  it('makes the table re-read every row height once they are measured', () => {
    renderWrapTable({ rows: { wordWrap: true } });

    expect(updateRowHeights).toHaveBeenCalledWith(0);
  });

  it('makes the table re-read every row height after a column width change', () => {
    const { rerender } = render(wrapTable({ rows: { wordWrap: true } }));
    updateRowHeights.mockClear();

    // 'auto' columns shrink to (400 - 2 * 8) / 2 = 192px, leaving 192 - 36 - 2 = 154 characters
    // per line, so the long value now takes 4 lines.
    rerender(wrapTable({ rows: { wordWrap: true } }, { width: 400 }));

    expect(fdtCapture.tableProps?.rowHeightGetter?.(0)).toBe(4 * 18 + 2 * 4);
    expect(updateRowHeights).toHaveBeenCalledWith(0);
  });

  it('makes the table re-read every row height when rows stop wrapping', () => {
    const { rerender } = render(wrapTable({ rows: { wordWrap: true } }));
    updateRowHeights.mockClear();

    rerender(wrapTable({}));

    expect(fdtCapture.tableProps?.rowHeightGetter).toBeUndefined();
    expect(updateRowHeights).toHaveBeenCalledWith(0);
  });

  it('keeps an HTML title on one line when the application allows HTML', () => {
    const htmlContext: SisenseContextPayload = {
      isInitialized: true,
      app: {
        settings: { chartConfig: { tabular: { htmlContent: { enabled: true } } } },
      } as ClientApplication,
      tracking: { enabled: false, packageName: 'sdk-ui' },
      errorBoundary: { showErrorBox: true },
    };
    const htmlTitleDataOptions: TableDataOptionsInternal = {
      columns: [
        { column: { name: 'AgeRange', type: 'string' }, name: `<b>${longTitle}</b>` },
        { column: { name: 'Cost', type: 'number' } },
      ],
    };

    render(
      <SisenseContext.Provider value={htmlContext}>
        {wrapTable({ header: { wordWrap: true } }, { dataOptions: htmlTitleDataOptions })}
      </SisenseContext.Provider>,
    );

    expect(fdtCapture.tableProps?.headerHeight).toBe(26);
  });

  it('grows the header to fit the tallest wrapped title', () => {
    renderWrapTable({ header: { wordWrap: true } });

    expect(fdtCapture.tableProps?.headerHeight).toBe(threeLinesHeight);
    expect(fdtCapture.tableProps?.rowHeightGetter).toBeUndefined();
  });

  it('never shrinks rows below a custom row height', () => {
    renderWrapTable({ rows: { wordWrap: true }, rowHeight: 40 });

    expect(fdtCapture.tableProps?.rowHeightGetter?.(1)).toBe(40);
  });

  it('keeps HTML values on one line', () => {
    render(
      <DataTableWrapper
        dataTable={wrapDataTable}
        dataOptions={{
          columns: [
            { column: { name: 'AgeRange', type: 'string' }, isHtml: true },
            { column: { name: 'Cost', type: 'number' } },
          ],
        }}
        height={400}
        width={TABLE_WIDTH}
        themeSettings={themeSettings}
        onSortUpdate={vi.fn()}
        customStyles={{ columns: { width: 'auto' }, rows: { wordWrap: true } }}
      />,
    );

    expect(fdtCapture.tableProps?.rowHeightGetter?.(0)).toBe(26);
  });

  describe('rendered cells', () => {
    type CellRenderer = (props: { rowIndex: number }) => React.ReactElement;

    // The fixed-data-table mock never renders cells, so render a captured column's cell directly.
    const renderCell = (colIndex: number, rowIndex: number) => {
      const cell = fdtCapture.columns[colIndex]?.cell as CellRenderer | undefined;
      if (!cell) {
        throw new Error(`expected column ${colIndex} to have a cell renderer`);
      }
      return render(cell({ rowIndex }));
    };

    // `long` is past the 55-character tooltip threshold, so an unwrapped cell gets a tooltip.
    const longValueTable = {
      columns: dataTable.columns,
      rows: [[{ displayValue: 'long '.repeat(20) }, { displayValue: '1' }]],
    };

    const renderLongValueTable = (customStyles: TableCustomStyles, isHtml?: boolean) =>
      render(
        <DataTableWrapper
          dataTable={longValueTable}
          dataOptions={{
            columns: [
              { column: { name: 'AgeRange', type: 'string' }, isHtml },
              { column: { name: 'Cost', type: 'number' } },
            ],
          }}
          height={400}
          width={TABLE_WIDTH}
          themeSettings={themeSettings}
          onSortUpdate={vi.fn()}
          customStyles={customStyles}
        />,
      );

    it('wraps a long value without a tooltip when rows wrap', () => {
      renderLongValueTable({ rows: { wordWrap: true } });
      const { container } = renderCell(0, 0);

      expect(container.querySelector('[class*="tableCellContentWrapped"]')).not.toBeNull();
      expect(container.querySelector('[aria-label]')).toBeNull();
    });

    it('cuts a long value off with a tooltip when rows do not wrap', () => {
      renderLongValueTable({});
      const { container } = renderCell(0, 0);

      expect(container.querySelector('[class*="tableCellContentWrapped"]')).toBeNull();
      expect(container.querySelector('[aria-label]')?.getAttribute('aria-label')).toBe(
        'long '.repeat(20),
      );
    });

    it('never wraps an HTML value', () => {
      renderLongValueTable({ rows: { wordWrap: true } }, true);
      const { container } = renderCell(0, 0);

      expect(container.querySelector('[class*="tableCellContentWrapped"]')).toBeNull();
    });
  });
});

describe('DataTableWrapper borders', () => {
  beforeEach(() => {
    resetFdtCapture();
  });

  const renderWithBorders = (borders?: TableCustomStyles['borders']) =>
    render(
      <DataTableWrapper
        dataTable={dataTable}
        dataOptions={dataOptions}
        width={600}
        height={400}
        customStyles={{ borders }}
        themeSettings={themeSettings}
        onSortUpdate={vi.fn()}
      />,
    );

  const modifierClasses = [styles.noOuterBorders, styles.noRowBorders, styles.noColumnBorders];

  it('keeps every border by default', () => {
    renderWithBorders();

    const wrapper = screen.getByTestId('data-table-wrapper');
    modifierClasses.forEach((className) => expect(wrapper).not.toHaveClass(className));
  });

  it.each([
    { borders: { outer: false }, expected: [styles.noOuterBorders] },
    { borders: { rows: false }, expected: [styles.noRowBorders] },
    { borders: { columns: false }, expected: [styles.noColumnBorders] },
    {
      borders: { outer: false, rows: false, columns: false },
      expected: [styles.noOuterBorders, styles.noRowBorders, styles.noColumnBorders],
    },
    { borders: { outer: true, rows: true, columns: true }, expected: [] },
  ])('adds modifier classes $expected for borders $borders', ({ borders, expected }) => {
    renderWithBorders(borders);

    const wrapper = screen.getByTestId('data-table-wrapper');
    expect(modifierClasses.filter((className) => wrapper.classList.contains(className))).toEqual(
      expected,
    );
  });

  it('marks only the last column', () => {
    renderWithBorders();

    // The mocked Column captures every render, so check the latest render's columns only.
    const lastRenderColumns = fdtCapture.columns.slice(-dataTable.columns.length);
    expect(lastRenderColumns.map((column) => column.cellClassName)).toEqual([
      undefined,
      styles.lastColumn,
    ]);
  });

  it('marks only the last row', () => {
    renderWithBorders();

    const getRowClassName = fdtCapture.tableProps?.rowClassNameGetter;
    expect(getRowClassName?.(0)).toBe('');
    expect(getRowClassName?.(dataTable.rows.length - 1)).toBe(styles.lastRow);
  });
});
