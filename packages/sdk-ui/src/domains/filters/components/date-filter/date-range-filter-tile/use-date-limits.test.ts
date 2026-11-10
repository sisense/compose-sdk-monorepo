import type { QueryResultData } from '@sisense/sdk-data';
import { act, renderHook, waitFor } from '@testing-library/react';

import { MockedSisenseContextProvider } from '@/__test-helpers__';
import * as DM from '@/__test-helpers__/sample-ecommerce';
import { executeQueryMock } from '@/domains/query-execution/core/__mocks__/execute-query';
import type { QueryDescription } from '@/domains/query-execution/core/execute-query';

import { useDateLimits } from './use-date-limits.js';

vi.mock('@/domains/query-execution/core/execute-query');

const asLimitsResult = (minDate: string, maxDate: string): QueryResultData => ({
  columns: [
    { name: 'min', type: 'date' },
    { name: 'max', type: 'date' },
  ],
  rows: [[{ data: minDate }, { data: maxDate }]],
});

describe('useDateLimits', () => {
  beforeEach(() => {
    executeQueryMock.mockReset();
  });

  it('ignores the answer of a query replaced before it arrived', async () => {
    let answerYears: ((data: QueryResultData) => void) | undefined;
    const yearsAnswer = new Promise<QueryResultData>((resolve) => {
      answerYears = resolve;
    });
    executeQueryMock.mockImplementation((query: QueryDescription) =>
      JSON.stringify(query.measures?.[0]?.jaql()).includes('"level":"years"')
        ? yearsAnswer
        : Promise.resolve(asLimitsResult('2010-01-01', '2010-12-01')),
    );
    const { result, rerender } = renderHook(
      ({ attribute }) => useDateLimits({ userLimits: {}, attribute }),
      {
        initialProps: { attribute: DM.Commerce.Date.Years },
        wrapper: MockedSisenseContextProvider,
      },
    );
    await waitFor(() => expect(executeQueryMock).toHaveBeenCalled());

    rerender({ attribute: DM.Commerce.Date.Months });
    await waitFor(() =>
      expect(result.current.dateLimits).toEqual({ minDate: '2010-01-01', maxDate: '2010-12-01' }),
    );

    await act(async () => {
      answerYears?.(asLimitsResult('2009-01-01', '2013-01-01'));
      await yearsAnswer;
    });
    expect(result.current.dateLimits).toEqual({ minDate: '2010-01-01', maxDate: '2010-12-01' });
  });

  it('queries nothing while disabled and loads once enabled', async () => {
    executeQueryMock.mockResolvedValue(asLimitsResult('2009-01-01', '2013-01-01'));
    const { result, rerender } = renderHook(
      ({ enabled }) =>
        useDateLimits({ userLimits: {}, attribute: DM.Commerce.Date.Years, enabled }),
      { initialProps: { enabled: false }, wrapper: MockedSisenseContextProvider },
    );
    expect(result.current).toEqual({ dateLimits: null, isInitialLoading: false });
    expect(executeQueryMock).not.toHaveBeenCalled();

    rerender({ enabled: true });
    expect(result.current.isInitialLoading).toBe(true);
    await waitFor(() =>
      expect(result.current).toEqual({
        dateLimits: { minDate: '2009-01-01', maxDate: '2013-01-01' },
        isInitialLoading: false,
      }),
    );
  });

  it('queries nothing when the user sets both limits', () => {
    const { result } = renderHook(
      () =>
        useDateLimits({
          userLimits: { minDate: '2010-01-01', maxDate: '2012-01-01' },
          attribute: DM.Commerce.Date.Years,
        }),
      { wrapper: MockedSisenseContextProvider },
    );

    expect(result.current).toEqual({
      dateLimits: { minDate: '2010-01-01', maxDate: '2012-01-01' },
      isInitialLoading: false,
    });
    expect(executeQueryMock).not.toHaveBeenCalled();
  });
});
