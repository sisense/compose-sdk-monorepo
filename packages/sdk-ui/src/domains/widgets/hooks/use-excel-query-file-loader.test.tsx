/** @vitest-environment jsdom */
import type { DataSource } from '@sisense/sdk-data';
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { ClientApplication } from '@/infra/app/types.js';
import { useSisenseContextMock } from '@/infra/contexts/sisense-context/__mocks__/sisense-context.js';
import { TranslatableError } from '@/infra/translation/translatable-error.js';

import { type ExcelExecuteParams, useExcelQueryFileLoader } from './use-excel-query-file-loader.js';

const downloadBlobAsFile = vi.hoisted(() => vi.fn());
const exportJaqlToXlsx = vi.hoisted(() => vi.fn());

vi.mock('@/infra/contexts/sisense-context/sisense-context.js', () => ({
  useSisenseContext: useSisenseContextMock,
}));

vi.mock('@/infra/api/rest-api.js', () => ({
  RestApi: vi.fn().mockImplementation(function () {
    return { exportJaqlToXlsx };
  }),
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
const xlsxBlob = new Blob(['x'], {
  type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
});

const baseParams: ExcelExecuteParams = {
  dimensions: [],
  measures: [],
  mergeRows: false,
  widgetType: 'column',
  widgetId: 'widget-1',
  widgetTitle: 'My Report',
  filename: 'My Report.xlsx',
};

describe('useExcelQueryFileLoader', () => {
  let consoleErrorSpy: ReturnType<typeof vi.spyOn>;

  const mockContext = (isInitialized = true, withDefaultDataSource = true) => {
    useSisenseContextMock.mockReturnValue({
      app: {
        httpClient: {},
        defaultDataSource: withDefaultDataSource ? dataSource : undefined,
        settings: { translationConfig: { language: 'en-US' } },
      } as ClientApplication,
      isInitialized,
    });
  };

  beforeEach(() => {
    downloadBlobAsFile.mockClear();
    exportJaqlToXlsx.mockReset();
    exportJaqlToXlsx.mockResolvedValue(xlsxBlob);
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    mockContext();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('downloads the exported file with the normalized filename', async () => {
    const { result } = renderHook(() => useExcelQueryFileLoader());

    act(() => {
      result.current.execute(baseParams);
    });

    await waitFor(() => expect(downloadBlobAsFile).toHaveBeenCalledTimes(1));
    expect(downloadBlobAsFile).toHaveBeenCalledWith(xlsxBlob, 'MyReport.xlsx');
  });

  it('uses the default filename when none is given', async () => {
    const { result } = renderHook(() => useExcelQueryFileLoader());

    act(() => {
      result.current.execute({ ...baseParams, filename: undefined });
    });

    await waitFor(() => expect(downloadBlobAsFile).toHaveBeenCalledWith(xlsxBlob, 'data.xlsx'));
  });

  it('downloads on the first retry after a failed download', async () => {
    exportJaqlToXlsx.mockRejectedValueOnce(new Error('Network down'));
    const { result } = renderHook(() => useExcelQueryFileLoader());

    act(() => {
      result.current.execute(baseParams);
    });
    await waitFor(() => expect(exportJaqlToXlsx).toHaveBeenCalledTimes(1));
    await act(async () => {
      await Promise.resolve();
    });

    act(() => {
      result.current.execute(baseParams);
    });
    await waitFor(() => expect(exportJaqlToXlsx).toHaveBeenCalledTimes(2));
    await act(async () => {
      await Promise.resolve();
    });

    await waitFor(() => expect(downloadBlobAsFile).toHaveBeenCalledTimes(1));
    expect(downloadBlobAsFile).toHaveBeenCalledWith(xlsxBlob, 'MyReport.xlsx');
  });

  it('downloads again on each click, switching between repeat rows and merge rows', async () => {
    const { result } = renderHook(() => useExcelQueryFileLoader());

    act(() => {
      result.current.execute({ ...baseParams, mergeRows: false });
    });
    await waitFor(() => expect(downloadBlobAsFile).toHaveBeenCalledTimes(1));

    act(() => {
      result.current.execute({ ...baseParams, mergeRows: true });
    });
    await waitFor(() => expect(downloadBlobAsFile).toHaveBeenCalledTimes(2));

    act(() => {
      result.current.execute({ ...baseParams, mergeRows: true });
    });
    await waitFor(() => expect(downloadBlobAsFile).toHaveBeenCalledTimes(3));

    expect(exportJaqlToXlsx.mock.calls.map(([payload]) => payload.mergeRows)).toEqual([
      false,
      true,
      true,
    ]);
  });

  it('logs a failed download with the format and filename and downloads nothing', async () => {
    const error = new Error('Server error');
    exportJaqlToXlsx.mockRejectedValue(error);
    const { result } = renderHook(() => useExcelQueryFileLoader());

    act(() => {
      result.current.execute(baseParams);
    });

    await waitFor(() => expect(consoleErrorSpy).toHaveBeenCalledTimes(1));
    expect(consoleErrorSpy).toHaveBeenCalledWith(
      expect.stringContaining('xlsx'),
      expect.stringContaining('MyReport.xlsx'),
      error,
    );
    expect(downloadBlobAsFile).not.toHaveBeenCalled();
  });

  it('logs an empty exported file as a failure', async () => {
    exportJaqlToXlsx.mockResolvedValue(new Blob([]));
    const { result } = renderHook(() => useExcelQueryFileLoader());

    act(() => {
      result.current.execute(baseParams);
    });

    await waitFor(() => expect(consoleErrorSpy).toHaveBeenCalledTimes(1));
    expect((consoleErrorSpy.mock.calls[0][2] as Error).message).toBe(
      'Excel export returned an empty file.',
    );
    expect(downloadBlobAsFile).not.toHaveBeenCalled();
  });

  it('reports the not-initialized error before checking the widget type', async () => {
    mockContext(false);
    const { result } = renderHook(() => useExcelQueryFileLoader());

    act(() => {
      result.current.execute({ ...baseParams, widgetType: undefined });
    });

    await waitFor(() => expect(consoleErrorSpy).toHaveBeenCalledTimes(1));
    expect((consoleErrorSpy.mock.calls[0][2] as Error).message).toBe(
      new TranslatableError('errors.executeQueryNoSisenseContext').message,
    );
    expect(exportJaqlToXlsx).not.toHaveBeenCalled();
  });

  it('logs a missing data source instead of throwing', async () => {
    mockContext(true, false);
    const { result } = renderHook(() => useExcelQueryFileLoader());

    act(() => {
      result.current.execute(baseParams);
    });

    await waitFor(() => expect(consoleErrorSpy).toHaveBeenCalledTimes(1));
    expect((consoleErrorSpy.mock.calls[0][2] as Error).message).toBe(
      new TranslatableError('errors.executeQueryNoDataSource').message,
    );
    expect(exportJaqlToXlsx).not.toHaveBeenCalled();
    expect(downloadBlobAsFile).not.toHaveBeenCalled();
  });

  it('sends mergeRows to the export payload', async () => {
    const { result } = renderHook(() => useExcelQueryFileLoader());

    act(() => {
      result.current.execute({ ...baseParams, mergeRows: true });
    });

    await waitFor(() => expect(exportJaqlToXlsx).toHaveBeenCalledTimes(1));
    expect(exportJaqlToXlsx).toHaveBeenCalledWith(
      expect.objectContaining({
        widgetId: 'widget-1',
        widgetType: 'column',
        language: 'en-US',
        mergeRows: true,
      }),
    );
  });

  it('downloads only the latest of two overlapping runs and does not log the earlier failure', async () => {
    const first = createDeferred<Blob>();
    const second = createDeferred<Blob>();
    exportJaqlToXlsx
      .mockImplementationOnce(() => first.promise)
      .mockImplementationOnce(() => second.promise);
    const { result } = renderHook(() => useExcelQueryFileLoader());

    act(() => {
      result.current.execute({ ...baseParams, filename: 'First.xlsx' });
      result.current.execute({ ...baseParams, filename: 'Second.xlsx' });
    });
    await waitFor(() => expect(exportJaqlToXlsx).toHaveBeenCalledTimes(2));

    await act(async () => {
      first.reject(new Error('Superseded'));
      second.resolve(xlsxBlob);
      await Promise.resolve();
    });

    await waitFor(() => expect(downloadBlobAsFile).toHaveBeenCalledTimes(1));
    expect(downloadBlobAsFile).toHaveBeenCalledWith(xlsxBlob, 'Second.xlsx');
    expect(consoleErrorSpy).not.toHaveBeenCalled();
  });

  it('does not download an earlier run that resolves after the latest one', async () => {
    const first = createDeferred<Blob>();
    const second = createDeferred<Blob>();
    const firstBlob = new Blob(['first']);
    exportJaqlToXlsx
      .mockImplementationOnce(() => first.promise)
      .mockImplementationOnce(() => second.promise);
    const { result } = renderHook(() => useExcelQueryFileLoader());

    act(() => {
      result.current.execute({ ...baseParams, filename: 'First.xlsx' });
      result.current.execute({ ...baseParams, filename: 'Second.xlsx' });
    });
    await waitFor(() => expect(exportJaqlToXlsx).toHaveBeenCalledTimes(2));

    await act(async () => {
      second.resolve(xlsxBlob);
      await second.promise;
    });
    await act(async () => {
      first.resolve(firstBlob);
      await first.promise;
    });

    await waitFor(() => expect(downloadBlobAsFile).toHaveBeenCalledTimes(1));
    expect(downloadBlobAsFile).toHaveBeenCalledWith(xlsxBlob, 'Second.xlsx');
    expect(consoleErrorSpy).not.toHaveBeenCalled();
  });

  it('neither downloads nor logs when the component unmounts before the export resolves', async () => {
    const pending = createDeferred<Blob>();
    exportJaqlToXlsx.mockImplementation(() => pending.promise);
    const { result, unmount } = renderHook(() => useExcelQueryFileLoader());

    act(() => {
      result.current.execute(baseParams);
    });
    await waitFor(() => expect(exportJaqlToXlsx).toHaveBeenCalledTimes(1));
    unmount();

    await act(async () => {
      pending.resolve(xlsxBlob);
      await pending.promise;
    });

    expect(downloadBlobAsFile).not.toHaveBeenCalled();
    expect(consoleErrorSpy).not.toHaveBeenCalled();
  });

  it('downloads under StrictMode', async () => {
    const { result } = renderHook(() => useExcelQueryFileLoader(), { reactStrictMode: true });

    act(() => {
      result.current.execute(baseParams);
    });

    await waitFor(() => expect(downloadBlobAsFile).toHaveBeenCalledWith(xlsxBlob, 'MyReport.xlsx'));
  });
});
