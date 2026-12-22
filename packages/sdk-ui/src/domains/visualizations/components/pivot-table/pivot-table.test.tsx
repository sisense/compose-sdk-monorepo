/** @vitest-environment jsdom */
import { EMPTY_PIVOT_QUERY_RESULT_DATA, filterFactory } from '@sisense/sdk-data';
import {
  EVENT_FIRST_PAGE_RENDERED,
  type PivotBuilder,
  type PivotHeaderFilterOptions,
} from '@sisense/sdk-pivot-ui';
import { type JaqlQueryPayload, type QueryExecutionConfig } from '@sisense/sdk-query-client';
import { act, render, waitFor } from '@testing-library/react';

import { setupI18nMock } from '@/__test-helpers__';
import * as DM from '@/__test-helpers__/sample-ecommerce';
import { executePivotQueryMock } from '@/domains/query-execution/core/__mocks__/execute-query';
import { type ClientApplication } from '@/infra/app/types';
import { useSisenseContextMock } from '@/infra/contexts/sisense-context/__mocks__/sisense-context';
import type { SisenseContextPayload } from '@/infra/contexts/sisense-context/sisense-context';
import type { PivotTableProps } from '@/props';

import { mockPivotTableProps } from './__mocks__/mocks';
import { PivotBuilderMock } from './__mocks__/pivot-builder-mock';
import { usePivotBuilderMock, usePivotClientMock } from './__mocks__/pivot-hooks';
import { createMockPivotQueryClient } from './__mocks__/pivot-query-client-mock';
import { usePivotBuilder } from './hooks/use-pivot-builder';
import { usePivotClient } from './hooks/use-pivot-client';
import { PivotTable } from './pivot-table';

setupI18nMock();

vi.mock('@/domains/query-execution/core/execute-query');
vi.mock('@/infra/contexts/sisense-context/sisense-context');
vi.mock('./hooks/use-pivot-client');
vi.mock('./hooks/use-pivot-builder');

describe('PivotTable', () => {
  beforeEach(() => {
    const mockPivotQueryClient = createMockPivotQueryClient();

    const contextMock: SisenseContextPayload = {
      app: {
        pivotQueryClient: mockPivotQueryClient,
        settings: {
          trackingConfig: { enabled: false },
          loadingIndicatorConfig: { enabled: true, delay: 0 },
        },
      } as ClientApplication,
      isInitialized: true,
      tracking: {
        enabled: false,
        packageName: '',
      },
      errorBoundary: {
        showErrorBox: true,
      },
    };
    useSisenseContextMock.mockReturnValue(contextMock);

    // Mock the pivot hooks to return mock instances
    vi.mocked(usePivotClient).mockImplementation(usePivotClientMock);
    vi.mocked(usePivotBuilder).mockImplementation(usePivotBuilderMock);
  });
  it('should render empty pivot table', async () => {
    executePivotQueryMock.mockResolvedValue(EMPTY_PIVOT_QUERY_RESULT_DATA);
    const { container, findByRole, findByTestId } = render(<PivotTable {...mockPivotTableProps} />);
    const pivotTable = await findByRole('region', { name: 'Pivot table' });
    expect(pivotTable).toBeTruthy();
    // The mocked pivot draws its body on a timer; without this wait the snapshot races it.
    await findByTestId('mock-pivot-element');
    expect(container).toMatchSnapshot();
  });

  it('should handle error', async () => {
    const spy = vi.spyOn(console, 'error');
    spy.mockImplementation(() => {});

    const mockError = new Error('Test error');
    executePivotQueryMock.mockRejectedValue(mockError);
    const { findByLabelText } = render(<PivotTable {...mockPivotTableProps} />);

    expect(await findByLabelText('error-box')).toBeInTheDocument();

    spy.mockRestore();
  });

  it('shows the first-load skeleton, then the reload loader once a query has finished', async () => {
    // The pivot reads its jaql from the query, then runs it through its own builder.
    executePivotQueryMock.mockImplementation(
      (query: { dataSource: unknown }, _app: unknown, config?: QueryExecutionConfig) => {
        config?.onBeforeQuery?.({ datasource: query.dataSource } as unknown as JaqlQueryPayload);
        return Promise.resolve(EMPTY_PIVOT_QUERY_RESULT_DATA);
      },
    );
    // One builder across renders, whose queries start when the jaql changes and end only when
    // the test says so.
    const pivotBuilder = new PivotBuilderMock();
    pivotBuilder.updateJaql = () => pivotBuilder.emit('queryStart');
    vi.mocked(usePivotBuilder).mockImplementation(() => pivotBuilder as unknown as PivotBuilder);
    const { findByTestId, queryByTestId, rerender } = render(
      <PivotTable {...mockPivotTableProps} />,
    );

    expect(await findByTestId('csdk-loading-overlay')).toHaveAttribute('data-variant', 'pivot');
    act(() => pivotBuilder.emit('queryEnd', { cellsMetadata: [] }));
    expect(queryByTestId('csdk-loading-overlay')).toBeNull();

    rerender(<PivotTable {...mockPivotTableProps} dataSet="Other ECommerce" />);

    // The default reload loader is the dots, which carry no skeleton variant.
    expect(await findByTestId('csdk-loading-overlay')).not.toHaveAttribute('data-variant');
  });

  it('passes its onReady to the pivot, which calls it once the first page is drawn', async () => {
    executePivotQueryMock.mockImplementation(
      (query: { dataSource: unknown }, _app: unknown, config?: QueryExecutionConfig) => {
        config?.onBeforeQuery?.({ datasource: query.dataSource } as unknown as JaqlQueryPayload);
        return Promise.resolve(EMPTY_PIVOT_QUERY_RESULT_DATA);
      },
    );
    const pivotBuilder = new PivotBuilderMock();
    const updateJaql = vi.spyOn(pivotBuilder, 'updateJaql');
    vi.mocked(usePivotBuilder).mockImplementation(() => pivotBuilder as unknown as PivotBuilder);
    const onReady = vi.fn();
    render(<PivotTable {...mockPivotTableProps} onReady={onReady} />);
    await waitFor(() => expect(updateJaql).toHaveBeenCalledTimes(1));
    expect(onReady).not.toHaveBeenCalled();

    act(() => pivotBuilder.emit(EVENT_FIRST_PAGE_RENDERED));

    expect(onReady).toHaveBeenCalledTimes(1);
  });

  it('reloads the data and stays on screen when the refresh counter goes up', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    executePivotQueryMock.mockImplementation(
      (query: { dataSource: unknown }, _app: unknown, config?: QueryExecutionConfig) => {
        config?.onBeforeQuery?.({ datasource: query.dataSource } as unknown as JaqlQueryPayload);
        return Promise.resolve(EMPTY_PIVOT_QUERY_RESULT_DATA);
      },
    );
    // One builder across renders, so its calls can be counted.
    const pivotBuilder = new PivotBuilderMock();
    const updateJaql = vi.spyOn(pivotBuilder, 'updateJaql');
    vi.mocked(usePivotBuilder).mockImplementation(() => pivotBuilder as unknown as PivotBuilder);
    const { findByTestId, queryByLabelText, rerender } = render(
      <PivotTable {...mockPivotTableProps} />,
    );

    await waitFor(() => expect(updateJaql).toHaveBeenCalledTimes(1));
    expect(await findByTestId('mock-pivot-element')).toBeInTheDocument();

    // The refresh button of the widget header raises the counter from its initial 0.
    rerender(<PivotTable {...mockPivotTableProps} refreshCounter={1} />);

    await waitFor(() => expect(updateJaql).toHaveBeenCalledTimes(2));
    expect(queryByLabelText('error-box')).toBeNull();
    // The region wrapper renders even without a pivot body, so check the body itself.
    expect(await findByTestId('mock-pivot-element')).toBeInTheDocument();
    // React reports a change in the order of hooks through `console.error`. Other errors can
    // land there too, such as jsdom failing to load the no-results image, so match only that one.
    const hookOrderErrors = consoleError.mock.calls.filter(([message]) =>
      String(message).includes('change in the order of Hooks'),
    );
    expect(hookOrderErrors).toEqual([]);

    consoleError.mockRestore();
  });

  it("gives the host's HTML sanitizer to the pivot", async () => {
    executePivotQueryMock.mockResolvedValue(EMPTY_PIVOT_QUERY_RESULT_DATA);
    const pivotBuilder = new PivotBuilderMock();
    const renderSpy = vi.spyOn(pivotBuilder, 'render');
    vi.mocked(usePivotBuilder).mockImplementation(() => pivotBuilder as unknown as PivotBuilder);
    const htmlSanitizer = (html: string) => html;

    render(<PivotTable {...mockPivotTableProps} htmlSanitizer={htmlSanitizer} />);

    await waitFor(() =>
      expect(renderSpy).toHaveBeenLastCalledWith(expect.objectContaining({ htmlSanitizer })),
    );
  });

  describe('header filtering (AC-19)', () => {
    const widgetFilters = [filterFactory.members(DM.Commerce.Gender, ['Female'])];

    const renderWithBuilderSpy = (props: Partial<PivotTableProps>) => {
      executePivotQueryMock.mockResolvedValue(EMPTY_PIVOT_QUERY_RESULT_DATA);
      const pivotBuilder = new PivotBuilderMock();
      const renderSpy = vi.spyOn(pivotBuilder, 'render');
      vi.mocked(usePivotBuilder).mockImplementation(() => pivotBuilder as unknown as PivotBuilder);
      const view = render(
        <PivotTable {...mockPivotTableProps} widgetFilters={widgetFilters} {...props} />,
      );
      return { ...view, renderSpy };
    };

    it('draws no filter button when not allowed', async () => {
      const { renderSpy } = renderWithBuilderSpy({
        allowHeaderFilters: false,
        onFiltersChange: vi.fn(),
      });

      await waitFor(() => expect(renderSpy).toHaveBeenCalled());
      expect(renderSpy).toHaveBeenLastCalledWith(
        expect.objectContaining({ headerFilter: undefined }),
      );
    });

    it('draws the filter buttons, a filtered field marked as such, and no strip when allowed', async () => {
      const { renderSpy, queryByText } = renderWithBuilderSpy({
        allowHeaderFilters: true,
        onFiltersChange: vi.fn(),
      });

      await waitFor(() =>
        expect(renderSpy).toHaveBeenLastCalledWith(
          expect.objectContaining({ headerFilter: expect.any(Object) }),
        ),
      );
      const [{ headerFilter }] = renderSpy.mock.lastCall as unknown as [
        { headerFilter: PivotHeaderFilterOptions },
      ];
      const states = Array.from({ length: 10 }, (_, jaqlIndex) => headerFilter.getState(jaqlIndex));
      expect(states).toContainEqual(
        expect.objectContaining({ isFiltered: true, label: 'Filter Gender, filtered' }),
      );
      expect(queryByText(/Filtered:/)).toBeNull();
    });
  });
});
