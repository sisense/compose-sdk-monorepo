import * as DM from '@/__test-helpers__/sample-ecommerce';

import {
  neutralPivotBodyHostState,
  type PivotBodyHostState,
  toPivotBodyProps,
  withoutPivotContainerSize,
} from './pivot-body-props';
import type { PivotTableWidgetProps } from './types';

const widgetProps: PivotTableWidgetProps = {
  dataSource: DM.DataSource,
  dataOptions: { rows: [DM.Commerce.Gender], values: [] },
  title: 'Pivot',
  description: 'Pivot description',
  filters: [],
  highlights: [],
  styleOptions: { width: 400, height: 300, rowsPerPage: 10 },
  onDataPointClick: vi.fn(),
  onDataPointContextMenu: vi.fn(),
  onDataCellFormat: vi.fn(),
  onHeaderCellFormat: vi.fn(),
  htmlSanitizer: vi.fn((html: string) => html),
  widgetFilters: [],
  allowHeaderFilters: true,
  onFiltersChange: vi.fn(),
  lockedFilters: [],
  pivotScripts: { transforms: [], globalStyles: { color: 'red' } },
  onPivotCellClick: vi.fn(),
  onPivotCellEnter: vi.fn(),
  onPivotCellLeave: vi.fn(),
};

const hostState: PivotBodyHostState = {
  dataSource: 'Resolved',
  styleOptions: { rowsPerPage: 25 },
  refreshCounter: 2,
  onHeightChange: vi.fn(),
  onDataPointClick: vi.fn(),
  onDataPointContextMenu: vi.fn(),
  onReady: vi.fn(),
};

describe('withoutPivotContainerSize', () => {
  it('drops width and height and keeps the rest', () => {
    expect(withoutPivotContainerSize({ width: 1, height: 2, rowsPerPage: 10 })).toEqual({
      rowsPerPage: 10,
    });
  });
});

describe('toPivotBodyProps', () => {
  it('passes exactly the body fields', () => {
    expect(toPivotBodyProps(widgetProps, hostState)).toEqual({
      dataSet: 'Resolved',
      dataOptions: widgetProps.dataOptions,
      styleOptions: { rowsPerPage: 25 },
      filters: widgetProps.filters,
      highlights: widgetProps.highlights,
      refreshCounter: 2,
      onHeightChange: hostState.onHeightChange,
      onDataPointClick: hostState.onDataPointClick,
      onDataPointContextMenu: hostState.onDataPointContextMenu,
      onReady: hostState.onReady,
      onDataCellFormat: widgetProps.onDataCellFormat,
      onHeaderCellFormat: widgetProps.onHeaderCellFormat,
      htmlSanitizer: widgetProps.htmlSanitizer,
      widgetFilters: widgetProps.widgetFilters,
      allowHeaderFilters: true,
      onFiltersChange: widgetProps.onFiltersChange,
      lockedFilters: widgetProps.lockedFilters,
      pivotScripts: widgetProps.pivotScripts,
      onPivotCellClick: widgetProps.onPivotCellClick,
      onPivotCellEnter: widgetProps.onPivotCellEnter,
      onPivotCellLeave: widgetProps.onPivotCellLeave,
    });
  });

  it('leaves out the widget-only props', () => {
    const bodyProps = toPivotBodyProps(widgetProps, hostState);

    expect(bodyProps).not.toHaveProperty('title');
    expect(bodyProps).not.toHaveProperty('description');
    expect(bodyProps).not.toHaveProperty('dataSource');
  });
});

describe('neutralPivotBodyHostState', () => {
  it('has no refresh, no auto height, the widget data source and no container size', () => {
    expect(neutralPivotBodyHostState(widgetProps)).toEqual({
      dataSource: DM.DataSource,
      styleOptions: { rowsPerPage: 10 },
      refreshCounter: 0,
      onHeightChange: undefined,
      onDataPointClick: expect.any(Function),
      onDataPointContextMenu: expect.any(Function),
      onReady: undefined,
    });
  });

  it('gives body props that call no interaction handler of the widget props', () => {
    const bodyProps = toPivotBodyProps(widgetProps, neutralPivotBodyHostState(widgetProps));
    const call = (handler: unknown) => (handler as (...a: unknown[]) => unknown)({}, {});

    expect(call(bodyProps.onDataPointClick)).toBeUndefined();
    expect(call(bodyProps.onDataPointContextMenu)).toBeUndefined();
    expect(bodyProps.onHeightChange).toBeUndefined();
    expect(widgetProps.onDataPointClick).not.toHaveBeenCalled();
    expect(widgetProps.onDataPointContextMenu).not.toHaveBeenCalled();
    // The cell formatters are display data and stay the widget's.
    expect(bodyProps.onDataCellFormat).toBe(widgetProps.onDataCellFormat);
    expect(bodyProps.onHeaderCellFormat).toBe(widgetProps.onHeaderCellFormat);
  });

  it('gives body props for the widget', () => {
    expect(toPivotBodyProps(widgetProps, neutralPivotBodyHostState(widgetProps))).toMatchObject({
      dataSet: DM.DataSource,
      dataOptions: widgetProps.dataOptions,
      refreshCounter: 0,
      onHeightChange: undefined,
    });
  });
});
