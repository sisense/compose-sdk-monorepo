/** @vitest-environment jsdom */
// Characterization of the props `PivotTableWidget` passes to its body (`PivotTable`). Written
// against the host before the body-prop mapping was extracted, so it pins today's behaviour.
import { render } from '@testing-library/react';
import type { Mock } from 'vitest';

import { setupI18nMock } from '@/__test-helpers__';
import * as DM from '@/__test-helpers__/sample-ecommerce';
import { PivotTable } from '@/domains/visualizations/components/pivot-table';
import type { ClientApplication } from '@/infra/app/types';
import { useSisenseContextMock } from '@/infra/contexts/sisense-context/__mocks__/sisense-context';
import type { SisenseContextPayload } from '@/infra/contexts/sisense-context/sisense-context';

import { PivotTableWidget } from './pivot-table-widget';
import type { PivotTableWidgetProps } from './types';

setupI18nMock();

vi.mock('@/infra/contexts/sisense-context/sisense-context');
vi.mock('@/domains/visualizations/components/pivot-table', () => ({
  PivotTable: vi.fn(() => null),
}));

const drilledDataOptions = { rows: [DM.Commerce.AgeRange], values: [] };
const drilldownFilters = [{ name: 'drilldown filter' }];
const drilldownContextMenu = vi.fn();
let mockDrilldown = false;

vi.mock('./use-with-pivot-table-widget-drilldown', () => ({
  useWithPivotTableWidgetDrilldown: ({ propsToExtend }: { propsToExtend: object }) => ({
    propsWithDrilldown: mockDrilldown
      ? {
          ...propsToExtend,
          dataOptions: drilledDataOptions,
          filters: drilldownFilters,
          onDataPointContextMenu: drilldownContextMenu,
        }
      : propsToExtend,
    breadcrumbs: null,
  }),
}));

const pivotTableMock = PivotTable as unknown as Mock;

const lastBodyProps = (): Record<string, unknown> => {
  const calls = pivotTableMock.mock.calls;
  return calls[calls.length - 1]?.[0] as Record<string, unknown>;
};

const contextMock = (): SisenseContextPayload => ({
  app: {
    defaultDataSource: DM.DataSource,
    settings: { trackingConfig: { enabled: false } },
  } as unknown as ClientApplication,
  tracking: { packageName: 'test', enabled: false },
  isInitialized: true,
  errorBoundary: { showErrorBox: true },
});

const dataOptions = { rows: [DM.Commerce.Gender], values: [] };

describe('PivotTableWidget body props (characterization)', () => {
  beforeEach(() => {
    pivotTableMock.mockClear();
    mockDrilldown = false;
    useSisenseContextMock.mockReturnValue(contextMock());
  });

  it('passes exactly the body fields, with the host state', () => {
    const handlers = {
      onDataPointClick: vi.fn(),
      onDataPointContextMenu: vi.fn(),
      onDataCellFormat: vi.fn(),
      onHeaderCellFormat: vi.fn(),
    };
    const filters = [{ name: 'filter' }] as unknown as PivotTableWidgetProps['filters'];
    const highlights = [{ name: 'highlight' }] as unknown as PivotTableWidgetProps['highlights'];

    render(
      <PivotTableWidget
        dataOptions={dataOptions}
        filters={filters}
        highlights={highlights}
        title="Pivot"
        description="Pivot description"
        styleOptions={{ width: 400, height: 300, rowsPerPage: 10 }}
        {...handlers}
      />,
    );

    expect(lastBodyProps()).toEqual({
      // The app's default data source, since the widget sets none.
      dataSet: DM.DataSource,
      dataOptions,
      // Width and height are the container's, not the body's.
      styleOptions: { rowsPerPage: 10 },
      filters,
      highlights,
      refreshCounter: 0,
      onHeightChange: undefined,
      ...handlers,
    });
    // The handlers reach the body unwrapped.
    expect(lastBodyProps().onDataPointClick).toBe(handlers.onDataPointClick);
  });

  it('passes the widget data source as the data set when the widget has one', () => {
    render(<PivotTableWidget dataOptions={dataOptions} dataSource="Other" />);

    expect(lastBodyProps().dataSet).toBe('Other');
  });

  it('passes the drilled-down data options, filters and context menu', () => {
    mockDrilldown = true;
    render(<PivotTableWidget dataOptions={dataOptions} onDataPointContextMenu={vi.fn()} />);

    expect(lastBodyProps()).toMatchObject({
      dataOptions: drilledDataOptions,
      filters: drilldownFilters,
      onDataPointContextMenu: drilldownContextMenu,
    });
  });

  it('gives an auto-height pivot an onHeightChange handler', () => {
    render(<PivotTableWidget dataOptions={dataOptions} styleOptions={{ isAutoHeight: true }} />);

    expect(lastBodyProps().onHeightChange).toEqual(expect.any(Function));
  });

  it('keeps every body prop value across a re-render with the same props', () => {
    const styleOptions = { rowsPerPage: 10 };
    const { rerender } = render(
      <PivotTableWidget dataOptions={dataOptions} styleOptions={styleOptions} />,
    );
    const first = lastBodyProps();

    rerender(<PivotTableWidget dataOptions={dataOptions} styleOptions={styleOptions} />);

    expect(pivotTableMock.mock.calls.length).toBeGreaterThan(1);
    const second = lastBodyProps();
    expect(second).not.toBe(first);
    Object.keys(first).forEach((key) => expect(second[key]).toBe(first[key]));
  });
});
