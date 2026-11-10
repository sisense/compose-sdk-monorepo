/** @vitest-environment jsdom */
import { measureFactory } from '@sisense/sdk-data';
import { render, screen, waitFor } from '@testing-library/react';

import { setupI18nMock } from '@/__test-helpers__';
import * as DM from '@/__test-helpers__/sample-ecommerce';
import { executeQueryMock } from '@/domains/query-execution/core/__mocks__/execute-query';
import type { QueryDescription } from '@/domains/query-execution/core/execute-query';
import { ColumnChart } from '@/domains/visualizations/components/column-chart';
import { type ClientApplication } from '@/infra/app/types';
import { useSisenseContextMock } from '@/infra/contexts/sisense-context/__mocks__/sisense-context';
import type { SisenseContextPayload } from '@/infra/contexts/sisense-context/sisense-context';

setupI18nMock();

vi.mock('@/domains/query-execution/core/execute-query');
vi.mock('@/infra/contexts/sisense-context/sisense-context');
// Highcharts doesn't render in jsdom.
vi.mock('highcharts-react-official', () => ({ default: () => <div>Mock Chart</div> }));

const revenue = measureFactory.sum(DM.Commerce.Revenue);
const dataOptions = { category: [DM.Commerce.AgeRange], value: [revenue], breakBy: [] };
// Answers with the column names the chart queries for, which it prefixes and renames.
const queryResult = (query: QueryDescription) => ({
  columns: [
    { name: query.dimensions?.[0].name, type: 'string' },
    { name: query.measures?.[0].name, type: 'number' },
  ],
  rows: [[{ data: '0-18' }, { data: 1 }]],
});

describe('RegularChart loading indicator', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    const contextMock: SisenseContextPayload = {
      app: {
        httpClient: {},
        settings: { queryLimit: 20000, queryCacheConfig: { enabled: false } },
      } as ClientApplication,
      isInitialized: true,
      tracking: { enabled: false, packageName: 'sdk-ui' },
      errorBoundary: { showErrorBox: true },
    };
    useSisenseContextMock.mockReturnValue(contextMock);
  });

  it('shows the first-load skeleton, then the reload loader over the drawn chart', async () => {
    executeQueryMock.mockImplementationOnce((query: QueryDescription) =>
      Promise.resolve(queryResult(query)),
    );
    const { rerender } = render(<ColumnChart dataSet={DM.DataSource} dataOptions={dataOptions} />);

    expect(screen.getByTestId('csdk-loading-overlay')).toHaveAttribute('data-variant', 'columns');
    expect(await screen.findByText('Mock Chart')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByTestId('csdk-loading-overlay')).toBeNull());

    // The next query never settles, so the chart stays reloading.
    executeQueryMock.mockReturnValueOnce(new Promise(() => {}));
    rerender(<ColumnChart dataSet="Other ECommerce" dataOptions={dataOptions} />);

    // The default reload loader is the dots, which carry no skeleton variant.
    expect(await screen.findByTestId('csdk-loading-overlay')).not.toHaveAttribute('data-variant');
    expect(screen.getByText('Mock Chart')).toBeInTheDocument();
  });
});
