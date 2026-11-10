/** @vitest-environment jsdom */
import { EMPTY_PIVOT_QUERY_RESULT_DATA } from '@sisense/sdk-data';
import type { PivotBuilder } from '@sisense/sdk-pivot-ui';
import { type JaqlQueryPayload, type QueryExecutionConfig } from '@sisense/sdk-query-client';
import { act, render } from '@testing-library/react';

import { setupI18nMock } from '@/__test-helpers__';
import { executePivotQueryMock } from '@/domains/query-execution/core/__mocks__/execute-query';
import { type ClientApplication } from '@/infra/app/types';
import { useSisenseContextMock } from '@/infra/contexts/sisense-context/__mocks__/sisense-context';
import { SisenseContextPayload } from '@/infra/contexts/sisense-context/sisense-context';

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
    const { container, findByRole } = render(<PivotTable {...mockPivotTableProps} />);
    const pivotTable = await findByRole('region', { name: 'Pivot table' });
    expect(pivotTable).toBeTruthy();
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
});
