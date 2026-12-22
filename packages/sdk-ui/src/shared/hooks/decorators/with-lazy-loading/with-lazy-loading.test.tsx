import { act, useEffect } from 'react';

import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import { renderHook as originalRenderHook, waitFor } from '@testing-library/react';

import type { SliceableRestApiHook } from './types.js';
import { withLazyLoading } from './with-lazy-loading.js';

const allAvailableNumbers = [1, 2, 3, 4, 5, 6];

const getNumbersFromApi = vi.fn(
  (slice: { count: number; offset: number }, multiplier: number): Promise<number[]> =>
    Promise.resolve(
      allAvailableNumbers
        .slice(slice.offset, slice.offset + slice.count)
        .map((n) => n * (multiplier || 1)),
    ),
);

/**
 * Decorated `renderHook` from '@testing-library/react'
 * with a `QueryClientProvider` wrapper to be able to run `useQuery` hook inside.
 */
const renderHook: typeof originalRenderHook = (hook, options) => {
  const Wrapper = options?.wrapper || (({ children }) => <>{children}</>);
  return originalRenderHook(hook, {
    ...options,
    wrapper: ({ children }) => (
      <QueryClientProvider client={new QueryClient()}>
        <Wrapper>{children}</Wrapper>
      </QueryClientProvider>
    ),
  });
};

/**
 * A mock API that returns a slice of the available numbers.
 * The slice is defined by the `count` and `offset` parameters.
 * The `multiplier` parameter is used to multiply each number in the slice.
 */
const useGetNumbersFromApi: SliceableRestApiHook<
  { multiplier?: number; count: number; offset: number },
  'numbers',
  number[]
> = (params) => {
  const { count, offset, multiplier = 1 } = params;

  const queryState = useQuery({
    queryKey: ['numbers', count, offset, multiplier],
    queryFn: () => getNumbersFromApi({ count, offset }, multiplier),
  });
  switch (queryState.status) {
    case 'success':
      return {
        numbers: queryState.data,
        isLoading: false,
        isError: false,
        isSuccess: true,
        error: undefined,
        status: 'success',
      };
    case 'loading':
      return {
        numbers: queryState.data,
        isLoading: true,
        isError: false,
        isSuccess: false,
        error: undefined,
        status: 'loading',
      };
    case 'error':
      return {
        numbers: undefined,
        isLoading: false,
        isError: true,
        isSuccess: false,
        error: queryState.error as Error,
        status: 'error',
      };
  }
};

describe('withLazyLoading', () => {
  /** Lazy loading hook to test. */
  const useLazyGetNumbersFromApi = withLazyLoading({
    initialCount: 3,
    chunkSize: 2,
    dataKey: 'numbers',
  })(useGetNumbersFromApi);

  beforeEach(() => {
    getNumbersFromApi.mockClear();
  });

  it('should return initial data', async () => {
    const { result } = renderHook(() => useLazyGetNumbersFromApi({}));
    await waitFor(() => {
      expect(result.current.numbers).toEqual([1, 2, 3]);
      expect(getNumbersFromApi).toHaveBeenCalledOnce();
    });
  });

  it('should load more data', async () => {
    const { result } = renderHook(() => useLazyGetNumbersFromApi({}));
    await waitFor(() => {
      expect(result.current.numbers).toEqual([1, 2, 3]);
    });
    act(() => {
      result.current.loadMore();
    });
    await waitFor(() => {
      expect(result.current.numbers).toEqual([1, 2, 3, 4, 5]);
    });
    act(() => {
      result.current.loadMore();
    });
    await waitFor(() => {
      expect(result.current.numbers).toEqual([1, 2, 3, 4, 5, 6]);
    });
    // still the same as all available numbers are loaded
    await waitFor(() => {
      expect(result.current.numbers).toEqual([1, 2, 3, 4, 5, 6]);
    });
  });

  it('should recalculate data when multiplier changes', async () => {
    const { result, rerender } = renderHook(
      ({ multiplier }) => useLazyGetNumbersFromApi({ multiplier }),
      { initialProps: { multiplier: 1 } },
    );
    await waitFor(() => {
      expect(result.current.numbers).toEqual([1, 2, 3]);
    });
    act(() => {
      result.current.loadMore();
    });
    await waitFor(() => {
      expect(result.current.numbers).toEqual([1, 2, 3, 4, 5]);
    });
    // switch to multiplier 2
    rerender({ multiplier: 2 });
    await waitFor(() => {
      expect(result.current.numbers).toEqual([2, 4, 6]);
    });
    act(() => {
      result.current.loadMore();
    });
    await waitFor(() => {
      expect(result.current.numbers).toEqual([2, 4, 6, 8, 10]);
    });
    // switch back to multiplier 1
    rerender({ multiplier: 1 });
    await waitFor(() => {
      expect(result.current.numbers).toEqual([1, 2, 3]);
    });
    act(() => {
      result.current.loadMore();
    });
    await waitFor(() => {
      expect(result.current.numbers).toEqual([1, 2, 3, 4, 5]);
    });
  });
  it('commits the same sequence of requested slices and data through load-more and params changes', async () => {
    const commits: string[] = [];
    const useRecordedNumbers: typeof useGetNumbersFromApi = (params) => {
      const state = useGetNumbersFromApi(params);
      useEffect(() => {
        commits.push(`request ${params.offset}+${params.count} ${state.status}`);
      });
      return state;
    };
    const useLazyRecordedNumbers = withLazyLoading({
      initialCount: 3,
      chunkSize: 2,
      dataKey: 'numbers',
    })(useRecordedNumbers);
    const useRecorded = (params: { multiplier: number }) => {
      const result = useLazyRecordedNumbers(params);
      useEffect(() => {
        commits.push(`result ${result.status} [${(result.numbers ?? []).join(',')}]`);
      });
      return result;
    };

    const { result, rerender } = renderHook(({ multiplier }) => useRecorded({ multiplier }), {
      initialProps: { multiplier: 1 },
    });
    await waitFor(() => expect(result.current.numbers).toEqual([1, 2, 3]));
    act(() => result.current.loadMore());
    await waitFor(() => expect(result.current.numbers).toEqual([1, 2, 3, 4, 5]));
    rerender({ multiplier: 2 });
    await waitFor(() => expect(result.current.numbers).toEqual([2, 4, 6]));
    act(() => result.current.loadMore());
    await waitFor(() => expect(result.current.numbers).toEqual([2, 4, 6, 8, 10]));
    // back to cached data
    rerender({ multiplier: 1 });
    await waitFor(() => expect(result.current.numbers).toEqual([1, 2, 3]));
    act(() => result.current.loadMore());
    await waitFor(() => expect(result.current.numbers).toEqual([1, 2, 3, 4, 5]));
    act(() => result.current.loadMore());
    await waitFor(() => expect(result.current.numbers).toEqual([1, 2, 3, 4, 5, 6]));

    expect(commits).toEqual([
      'request 0+3 loading',
      'result loading []',
      'request 0+3 loading',
      'result loading []',
      'request 0+3 success',
      'result success [1,2,3]',
      'request 3+2 loading',
      'result loading [1,2,3]',
      'request 3+2 success',
      'result success [1,2,3,4,5]',
      // multiplier 2: the slice is reset to the initial one
      'request 0+3 loading',
      'result loading []',
      'request 0+3 loading',
      'result loading []',
      'request 0+3 success',
      'result success [2,4,6]',
      'request 3+2 loading',
      'result loading [2,4,6]',
      'request 3+2 success',
      'result success [2,4,6,8,10]',
      // multiplier 1 again: the previous data is kept until the cached data is accumulated
      'request 0+3 success',
      'result success [2,4,6,8,10]',
      'request 0+3 success',
      'result success [1,2,3]',
      // a cached chunk is accumulated in the same render, so the last committed slice stays requested
      'request 0+3 success',
      'result success [1,2,3,4,5]',
      'request 5+2 loading',
      'result loading [1,2,3,4,5]',
      'request 5+2 success',
      'result success [1,2,3,4,5,6]',
    ]);
    expect(getNumbersFromApi.mock.calls).toEqual([
      [{ count: 3, offset: 0 }, 1],
      [{ count: 2, offset: 3 }, 1],
      [{ count: 3, offset: 0 }, 2],
      [{ count: 2, offset: 3 }, 2],
      // stale cached query refetched in the background when observed again
      [{ count: 3, offset: 0 }, 1],
      [{ count: 2, offset: 5 }, 1],
    ]);
  });
});
