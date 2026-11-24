/** @vitest-environment jsdom */
import { measureFactory } from '@sisense/sdk-data';
import { render, screen, waitFor } from '@testing-library/react';

import { MockedSisenseContextProvider, setupI18nMock } from '@/__test-helpers__';
import * as DM from '@/__test-helpers__/sample-ecommerce';
import { executeQueryMock } from '@/domains/query-execution/core/__mocks__/execute-query';
import type { QueryDescription } from '@/domains/query-execution/core/execute-query';
import { ColumnChart } from '@/domains/visualizations/components/column-chart';

setupI18nMock();

vi.mock('@/domains/query-execution/core/execute-query');
// Highcharts doesn't render in jsdom.
vi.mock('highcharts-react-official', () => ({ default: () => <div>Mock Chart</div> }));

const revenue = measureFactory.sum(DM.Commerce.Revenue);
const dataOptions = { category: [DM.Commerce.AgeRange], value: [revenue], breakBy: [] };
const queryResult = (query: QueryDescription) => ({
  columns: [
    { name: query.dimensions?.[0].name, type: 'string' },
    { name: query.measures?.[0].name, type: 'number' },
  ],
  rows: [[{ data: '0-18' }, { data: 1 }]],
});

/**
 * The terminal half of the readiness contract a chart type declares with
 * `abilities.signalsReady`: a state the chart draws ends in `onReady`, and a failure it does not
 * draw ends in the host's `onError` instead — never in neither.
 */
describe('RegularChart readiness is terminal', () => {
  const onError = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('reports a failed query as the host onError, and never as readiness', async () => {
    executeQueryMock.mockRejectedValueOnce(new Error('query failed'));
    const onReady = vi.fn();

    render(
      <MockedSisenseContextProvider errorBoundary={{ onError }} tracking={{ enabled: false }}>
        <ColumnChart dataSet={DM.DataSource} dataOptions={dataOptions} onReady={onReady} />
      </MockedSisenseContextProvider>,
    );

    /* The failure is re-thrown into the chart's own error boundary (`useSetError`), which hands it
       to the host's `onError` and shows the error box in place of the chart. Nothing is drawn, so
       no readiness follows it. */
    await waitFor(() => expect(onError).toHaveBeenCalledTimes(1));
    expect(onError.mock.calls[0][0].message).toBe('query failed');
    expect(onError.mock.calls[0][1].componentName).toBe('Chart');
    expect(screen.queryByText('Mock Chart')).toBeNull();
    expect(onReady).not.toHaveBeenCalled();
  });

  it('draws the chart, and reports no error, when the query answers', async () => {
    executeQueryMock.mockImplementationOnce((query: QueryDescription) =>
      Promise.resolve(queryResult(query)),
    );

    render(
      <MockedSisenseContextProvider errorBoundary={{ onError }} tracking={{ enabled: false }}>
        <ColumnChart dataSet={DM.DataSource} dataOptions={dataOptions} />
      </MockedSisenseContextProvider>,
    );

    expect(await screen.findByText('Mock Chart')).toBeInTheDocument();
    expect(onError).not.toHaveBeenCalled();
  });
});
