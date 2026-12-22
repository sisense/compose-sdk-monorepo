/** @vitest-environment jsdom */
import type { DataSource, Filter } from '@sisense/sdk-data';
import { filterFactory } from '@sisense/sdk-data';
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import * as DM from '@/__test-helpers__/sample-ecommerce';
import { useSisenseContextMock } from '@/infra/contexts/sisense-context/__mocks__/sisense-context.js';
import { TranslatableError } from '@/infra/translation/translatable-error.js';

import { useCsvQueryFileLoader } from './use-csv-query-file-loader.js';

const downloadBlobAsFile = vi.hoisted(() => vi.fn());

vi.mock('@/infra/contexts/sisense-context/sisense-context.js', () => ({
  useSisenseContext: useSisenseContextMock,
}));

vi.mock('@/domains/widgets/helpers/download-blob-as-file.js', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  downloadBlobAsFile,
}));

type Deferred<T> = {
  promise: Promise<T>;
  resolve: (value: T) => void;
  reject: (error: Error) => void;
};

function createDeferred<T>(): Deferred<T> {
  let resolve: (value: T) => void = () => {};
  let reject: (error: Error) => void = () => {};
  const promise = new Promise<T>((_resolve, _reject) => {
    resolve = _resolve;
    reject = _reject;
  });
  return { promise, resolve, reject };
}

const dataSource: DataSource = 'Sample ECommerce';
const csvBlob = new Blob(['a,b'], { type: 'text/csv' });

describe('useCsvQueryFileLoader', () => {
  let executeCsvQueryMock: ReturnType<typeof vi.fn>;
  let consoleErrorSpy: ReturnType<typeof vi.spyOn>;

  const mockContext = (isInitialized = true, withDefaultDataSource = true) => {
    useSisenseContextMock.mockReturnValue({
      app: {
        queryClient: { executeCsvQuery: executeCsvQueryMock },
        httpClient: {},
        defaultDataSource: withDefaultDataSource ? dataSource : undefined,
        settings: { translationConfig: { language: 'en-US' } },
      },
      isInitialized,
    });
  };

  beforeEach(() => {
    downloadBlobAsFile.mockClear();
    executeCsvQueryMock = vi.fn(() => ({ resultPromise: Promise.resolve(csvBlob) }));
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    mockContext();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('downloads the query result with the normalized filename', async () => {
    const { result } = renderHook(() => useCsvQueryFileLoader());

    act(() => {
      result.current.execute({ dimensions: [], measures: [], filename: 'My Report.csv' });
    });

    await waitFor(() => expect(downloadBlobAsFile).toHaveBeenCalledTimes(1));
    expect(downloadBlobAsFile).toHaveBeenCalledWith(csvBlob, 'MyReport.csv');
  });

  it('uses the default filename when none is given', async () => {
    const { result } = renderHook(() => useCsvQueryFileLoader());

    act(() => {
      result.current.execute({ dimensions: [], measures: [] });
    });

    await waitFor(() => expect(downloadBlobAsFile).toHaveBeenCalledWith(csvBlob, 'data.csv'));
  });

  it('downloads on the first retry after a failed download', async () => {
    executeCsvQueryMock
      .mockImplementationOnce(() => ({ resultPromise: Promise.reject(new Error('Network down')) }))
      .mockImplementation(() => ({ resultPromise: Promise.resolve(csvBlob) }));
    const { result } = renderHook(() => useCsvQueryFileLoader());

    act(() => {
      result.current.execute({ dimensions: [], measures: [], filename: 'My Report.csv' });
    });
    await waitFor(() => expect(executeCsvQueryMock).toHaveBeenCalledTimes(1));
    await act(async () => {
      await Promise.resolve();
    });

    act(() => {
      result.current.execute({ dimensions: [], measures: [], filename: 'My Report.csv' });
    });
    await waitFor(() => expect(executeCsvQueryMock).toHaveBeenCalledTimes(2));
    await act(async () => {
      await Promise.resolve();
    });

    await waitFor(() => expect(downloadBlobAsFile).toHaveBeenCalledTimes(1));
    expect(downloadBlobAsFile).toHaveBeenCalledWith(csvBlob, 'MyReport.csv');
  });

  it('logs a failed download with the format and filename and downloads nothing', async () => {
    const error = new Error('Server error');
    executeCsvQueryMock.mockImplementation(() => ({ resultPromise: Promise.reject(error) }));
    const { result } = renderHook(() => useCsvQueryFileLoader());

    act(() => {
      result.current.execute({ dimensions: [], measures: [], filename: 'My Report.csv' });
    });

    await waitFor(() => expect(consoleErrorSpy).toHaveBeenCalledTimes(1));
    expect(consoleErrorSpy).toHaveBeenCalledWith(
      expect.stringContaining('csv'),
      expect.stringContaining('MyReport.csv'),
      error,
    );
    expect(downloadBlobAsFile).not.toHaveBeenCalled();
  });

  it('logs the not-initialized error without running the query', async () => {
    mockContext(false);
    const { result } = renderHook(() => useCsvQueryFileLoader());

    act(() => {
      result.current.execute({ dimensions: [], measures: [] });
    });

    await waitFor(() => expect(consoleErrorSpy).toHaveBeenCalledTimes(1));
    const loggedError = consoleErrorSpy.mock.calls[0][2] as Error;
    expect(loggedError.message).toBe(
      new TranslatableError('errors.executeQueryNoSisenseContext').message,
    );
    expect(executeCsvQueryMock).not.toHaveBeenCalled();
    expect(downloadBlobAsFile).not.toHaveBeenCalled();
  });

  it('logs a missing data source instead of throwing', async () => {
    mockContext(true, false);
    const { result } = renderHook(() => useCsvQueryFileLoader());

    expect(() =>
      act(() => {
        result.current.execute({ dimensions: [], measures: [] });
      }),
    ).not.toThrow();

    await waitFor(() => expect(consoleErrorSpy).toHaveBeenCalledTimes(1));
    const loggedError = consoleErrorSpy.mock.calls[0][2] as Error;
    expect(loggedError.message).toBe(
      new TranslatableError('errors.executeQueryNoDataSource').message,
    );
    expect(downloadBlobAsFile).not.toHaveBeenCalled();
  });

  it('passes filters, filter relations, highlights, paging and onBeforeQuery to the query', async () => {
    const filterA: Filter = filterFactory.members(DM.Commerce.AgeRange, ['0-18']);
    const filterB: Filter = filterFactory.members(DM.Commerce.Gender, ['Male']);
    const highlight: Filter = filterFactory.members(DM.Commerce.Condition, ['New']);
    const onBeforeQuery = vi.fn((jaql: unknown) => jaql);
    const { result } = renderHook(() => useCsvQueryFileLoader());

    act(() => {
      result.current.execute({
        dimensions: [DM.Commerce.AgeRange],
        measures: [],
        filters: filterFactory.logic.or(filterA, filterB),
        highlights: [highlight],
        count: 10,
        offset: 5,
        ungroup: true,
        onBeforeQuery,
      });
    });

    await waitFor(() => expect(downloadBlobAsFile).toHaveBeenCalledTimes(1));
    expect(executeCsvQueryMock).toHaveBeenCalledWith(
      expect.objectContaining({
        dataSource,
        attributes: [DM.Commerce.AgeRange],
        filters: [filterA, filterB],
        filterRelations: expect.objectContaining({ operator: 'OR' }),
        highlights: [highlight],
        count: 10,
        offset: 5,
        ungroup: true,
      }),
      { onBeforeQuery },
    );
  });

  it('downloads only the latest of two overlapping runs and does not log the earlier failure', async () => {
    const first = createDeferred<Blob>();
    const second = createDeferred<Blob>();
    executeCsvQueryMock
      .mockImplementationOnce(() => ({ resultPromise: first.promise }))
      .mockImplementationOnce(() => ({ resultPromise: second.promise }));
    const { result } = renderHook(() => useCsvQueryFileLoader());

    act(() => {
      result.current.execute({ dimensions: [], measures: [], filename: 'First.csv' });
      result.current.execute({ dimensions: [], measures: [], filename: 'Second.csv' });
    });
    await waitFor(() => expect(executeCsvQueryMock).toHaveBeenCalledTimes(2));

    await act(async () => {
      first.reject(new Error('Superseded'));
      second.resolve(csvBlob);
      await Promise.resolve();
    });

    await waitFor(() => expect(downloadBlobAsFile).toHaveBeenCalledTimes(1));
    expect(downloadBlobAsFile).toHaveBeenCalledWith(csvBlob, 'Second.csv');
    expect(consoleErrorSpy).not.toHaveBeenCalled();
  });

  it('does not download an earlier run that resolves after the latest one', async () => {
    const first = createDeferred<Blob>();
    const second = createDeferred<Blob>();
    const firstBlob = new Blob(['first'], { type: 'text/csv' });
    executeCsvQueryMock
      .mockImplementationOnce(() => ({ resultPromise: first.promise }))
      .mockImplementationOnce(() => ({ resultPromise: second.promise }));
    const { result } = renderHook(() => useCsvQueryFileLoader());

    act(() => {
      result.current.execute({ dimensions: [], measures: [], filename: 'First.csv' });
      result.current.execute({ dimensions: [], measures: [], filename: 'Second.csv' });
    });
    await waitFor(() => expect(executeCsvQueryMock).toHaveBeenCalledTimes(2));

    await act(async () => {
      second.resolve(csvBlob);
      await second.promise;
    });
    await act(async () => {
      first.resolve(firstBlob);
      await first.promise;
    });

    await waitFor(() => expect(downloadBlobAsFile).toHaveBeenCalledTimes(1));
    expect(downloadBlobAsFile).toHaveBeenCalledWith(csvBlob, 'Second.csv');
    expect(consoleErrorSpy).not.toHaveBeenCalled();
  });

  it('neither downloads nor logs when the component unmounts before the query resolves', async () => {
    const pending = createDeferred<Blob>();
    executeCsvQueryMock.mockImplementation(() => ({ resultPromise: pending.promise }));
    const { result, unmount } = renderHook(() => useCsvQueryFileLoader());

    act(() => {
      result.current.execute({ dimensions: [], measures: [] });
    });
    await waitFor(() => expect(executeCsvQueryMock).toHaveBeenCalledTimes(1));
    unmount();

    await act(async () => {
      pending.resolve(csvBlob);
      await pending.promise;
    });

    expect(downloadBlobAsFile).not.toHaveBeenCalled();
    expect(consoleErrorSpy).not.toHaveBeenCalled();
  });

  it('downloads under StrictMode', async () => {
    const { result } = renderHook(() => useCsvQueryFileLoader(), { reactStrictMode: true });

    act(() => {
      result.current.execute({ dimensions: [], measures: [], filename: 'My Report.csv' });
    });

    await waitFor(() => expect(downloadBlobAsFile).toHaveBeenCalledWith(csvBlob, 'MyReport.csv'));
  });
});
