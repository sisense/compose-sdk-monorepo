/** @vitest-environment jsdom */
// Characterization of the props `PivotTableWidget` passes to its body (`PivotTable`). Written
// against the host before the body-prop mapping was extracted, so it pins today's behaviour, and
// kept agnostic of where the host takes the body from: the body module is mocked both as the
// barrel the host used to import and as the module the pivot definition imports, so the same
// assertions hold before and after the host started rendering its definition's body.
import type { ReactElement, ReactNode } from 'react';

import { render } from '@testing-library/react';

import { setupI18nMock } from '@/__test-helpers__';
import * as DM from '@/__test-helpers__/sample-ecommerce';
import { pivotDefinition } from '@/domains/widgets/built-in-widgets/pivot/definition';
import {
  eraseWidgetDefinition,
  type InternalWidgetDefinitions,
  WidgetDefinitionRegistryProvider,
} from '@/domains/widgets/widget-definitions';
import type { ClientApplication } from '@/infra/app/types';
import { useSisenseContextMock } from '@/infra/contexts/sisense-context/__mocks__/sisense-context';
import type { SisenseContextPayload } from '@/infra/contexts/sisense-context/sisense-context';

import { PivotTableWidget } from './pivot-table-widget';
import type { PivotTableWidgetProps } from './types';

setupI18nMock();

const { pivotTableMock } = vi.hoisted(() => ({
  pivotTableMock: vi.fn((_props: Record<string, unknown>) => null),
}));

vi.mock('@/infra/contexts/sisense-context/sisense-context');
vi.mock('@/domains/visualizations/components/pivot-table', () => ({
  PivotTable: pivotTableMock,
}));
vi.mock('@/domains/visualizations/components/pivot-table/pivot-table', () => ({
  PivotTable: pivotTableMock,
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

// Only the pivot definition, so the test pulls in no other widget body.
const internalDefinitions: InternalWidgetDefinitions = new Map([
  ['pivot', eraseWidgetDefinition(pivotDefinition)],
]);

const RegistryWrapper = ({ children }: { children: ReactNode }) => (
  <WidgetDefinitionRegistryProvider internalDefinitions={internalDefinitions}>
    {children}
  </WidgetDefinitionRegistryProvider>
);

const renderWidget = (ui: ReactElement) => render(ui, { wrapper: RegistryWrapper });

const lastBodyProps = (): Record<string, unknown> => {
  const calls = pivotTableMock.mock.calls;
  return calls[calls.length - 1]?.[0];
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
    // The body mock is shared across cases, and `toHaveBeenCalledWith` matches any recorded
    // call, so a stale call from an earlier case could satisfy a later assertion.
    vi.clearAllMocks();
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

    renderWidget(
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

  it('passes the header filter props to the body', () => {
    const widgetFilters = [
      { name: 'own filter' },
    ] as unknown as PivotTableWidgetProps['widgetFilters'];
    const onFiltersChange = vi.fn();

    renderWidget(
      <PivotTableWidget
        dataOptions={dataOptions}
        widgetFilters={widgetFilters}
        allowHeaderFilters
        onFiltersChange={onFiltersChange}
        lockedFilters={widgetFilters}
      />,
    );

    expect(lastBodyProps()).toMatchObject({ widgetFilters, allowHeaderFilters: true });
    expect(lastBodyProps().onFiltersChange).toBe(onFiltersChange);
    expect(lastBodyProps().lockedFilters).toBe(widgetFilters);
  });

  it('passes no header filter props when the host sets none', () => {
    renderWidget(<PivotTableWidget dataOptions={dataOptions} />);

    expect(lastBodyProps().widgetFilters).toBeUndefined();
    expect(lastBodyProps().allowHeaderFilters).toBeUndefined();
    expect(lastBodyProps().onFiltersChange).toBeUndefined();
    expect(lastBodyProps().lockedFilters).toBeUndefined();
  });

  it('passes the widget data source as the data set when the widget has one', () => {
    renderWidget(<PivotTableWidget dataOptions={dataOptions} dataSource="Other" />);

    expect(lastBodyProps().dataSet).toBe('Other');
  });

  it('passes the drilled-down data options, filters and context menu', () => {
    mockDrilldown = true;
    renderWidget(<PivotTableWidget dataOptions={dataOptions} onDataPointContextMenu={vi.fn()} />);

    expect(lastBodyProps()).toMatchObject({
      dataOptions: drilledDataOptions,
      filters: drilldownFilters,
      onDataPointContextMenu: drilldownContextMenu,
    });
  });

  it('passes the widget onReady to the body unwrapped', () => {
    const onReady = vi.fn();
    renderWidget(<PivotTableWidget dataOptions={dataOptions} onReady={onReady} />);

    expect(lastBodyProps().onReady).toBe(onReady);
  });

  it('gives an auto-height pivot an onHeightChange handler', () => {
    renderWidget(
      <PivotTableWidget dataOptions={dataOptions} styleOptions={{ isAutoHeight: true }} />,
    );

    expect(lastBodyProps().onHeightChange).toEqual(expect.any(Function));
  });

  it('keeps every body prop value across a re-render with the same props', () => {
    const styleOptions = { rowsPerPage: 10 };
    const { rerender } = renderWidget(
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
