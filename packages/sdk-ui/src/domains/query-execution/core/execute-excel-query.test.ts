import type { HttpClient } from '@sisense/sdk-rest-client';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { TranslatableError } from '../../../infra/translation/translatable-error.js';
import type { ExecuteExcelQueryParams } from '../types.js';
import { type ExcelExportAppSlice, executeExcelQuery } from './execute-excel-query.js';

const exportJaqlToXlsx = vi.hoisted(() => vi.fn());

vi.mock('@/infra/api/rest-api.js', () => ({
  RestApi: vi.fn().mockImplementation(function () {
    return { exportJaqlToXlsx };
  }),
}));

const xlsxBlob = new Blob(['x'], {
  type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
});

const params: ExecuteExcelQueryParams = {
  dimensions: [],
  measures: [],
  mergeRows: false,
  widgetType: 'column',
  widgetId: 'widget-1',
  widgetTitle: 'T',
};

const httpClient = {} as HttpClient;

const app: ExcelExportAppSlice = {
  httpClient,
  defaultDataSource: 'Sample ECommerce',
  settings: { translationConfig: { language: 'de-DE' } },
};

describe('executeExcelQuery', () => {
  beforeEach(() => {
    exportJaqlToXlsx.mockReset();
    exportJaqlToXlsx.mockResolvedValue(xlsxBlob);
  });

  it('resolves to the exported file', async () => {
    await expect(executeExcelQuery(params, app)).resolves.toBe(xlsxBlob);
    expect(exportJaqlToXlsx).toHaveBeenCalledWith(
      expect.objectContaining({
        widgetId: 'widget-1',
        widgetType: 'column',
        language: 'de-DE',
        mergeRows: false,
      }),
    );
  });

  it('sends mergeRows', async () => {
    await executeExcelQuery({ ...params, mergeRows: true }, app);
    expect(exportJaqlToXlsx).toHaveBeenCalledWith(expect.objectContaining({ mergeRows: true }));
  });

  it('falls back to en-US when the app sets no language', async () => {
    await executeExcelQuery(params, { ...app, settings: { translationConfig: {} } });
    expect(exportJaqlToXlsx).toHaveBeenCalledWith(expect.objectContaining({ language: 'en-US' }));
  });

  it('rejects without widgetType before checking anything else', async () => {
    await expect(
      executeExcelQuery({ ...params, widgetType: undefined, widgetId: undefined }, undefined),
    ).rejects.toThrow('Excel export requires widgetType (e.g. ChartWidget `chartType`).');
    expect(exportJaqlToXlsx).not.toHaveBeenCalled();
  });

  it('rejects without widgetId', async () => {
    await expect(executeExcelQuery({ ...params, widgetId: undefined }, undefined)).rejects.toThrow(
      'Excel export requires widgetId (e.g. ChartWidget `id` when rendered via `Widget` / dashboard).',
    );
  });

  it('rejects without an HTTP client', async () => {
    await expect(executeExcelQuery(params, { ...app, httpClient: undefined })).rejects.toThrow(
      new TranslatableError('errors.executeQueryNoSisenseContext').message,
    );
  });

  it('rejects without a data source', async () => {
    await expect(
      executeExcelQuery(params, { ...app, defaultDataSource: undefined }),
    ).rejects.toThrow(new TranslatableError('errors.executeQueryNoDataSource').message);
    expect(exportJaqlToXlsx).not.toHaveBeenCalled();
  });

  it('prefers the data source of the params over the default one', async () => {
    await expect(
      executeExcelQuery(
        { ...params, dataSource: 'Other' },
        { ...app, defaultDataSource: undefined },
      ),
    ).resolves.toBe(xlsxBlob);
  });

  it('rejects when the export returns an empty file', async () => {
    exportJaqlToXlsx.mockResolvedValue(new Blob([]));
    await expect(executeExcelQuery(params, app)).rejects.toThrow(
      'Excel export returned an empty file.',
    );
  });

  it('rejects with the export error', async () => {
    const error = new Error('Network down');
    exportJaqlToXlsx.mockRejectedValue(error);
    await expect(executeExcelQuery(params, app)).rejects.toBe(error);
  });
});
