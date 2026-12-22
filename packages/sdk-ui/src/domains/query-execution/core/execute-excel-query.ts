import type { DataSource } from '@sisense/sdk-data';
import type { HttpClient } from '@sisense/sdk-rest-client';

import { RestApi } from '@/infra/api/rest-api.js';

import { TranslatableError } from '../../../infra/translation/translatable-error.js';
import { buildJaqlForExcelExport } from '../hooks/use-execute-excel-query/excel-export/build-jaql-excel-export.js';
import {
  buildXlsxExportPayload,
  type XlsxExportRequestPayload,
} from '../hooks/use-execute-excel-query/excel-export/build-xlsx-export-payload.js';
import type { ExecuteExcelQueryParams } from '../types.js';

/** The part of the client application an Excel export needs. */
export type ExcelExportAppSlice = {
  httpClient?: HttpClient;
  defaultDataSource?: DataSource;
  settings: { translationConfig: { language?: string } };
};

function buildExcelExportPayloadFromParams(
  params: ExecuteExcelQueryParams,
  resolvedLanguage: string,
  widgetType: string,
  widgetId: string,
  dataSource: DataSource,
): XlsxExportRequestPayload {
  const { dimensions, measures, filters } = params;
  const jaql = buildJaqlForExcelExport(
    { dimensions, measures, filters },
    {
      widgetOid: widgetId,
      widgetTitle: params.widgetTitle ?? '',
      dataSource,
      mergeRows: params.mergeRows,
    },
  );
  return buildXlsxExportPayload(
    {
      widgetId,
      widgetType,
      language: resolvedLanguage,
    },
    jaql,
    params.mergeRows,
  );
}

/**
 * Runs a JAQL XLSX export and returns the exported file.
 *
 * Rejects, in this order, when `widgetType` or `widgetId` is missing, when the app has no HTTP
 * client, when there is no data source (neither in `params` nor the app default), and when the
 * export returns an empty file. The language falls back to `en-US` when the app sets none.
 *
 * @param params - Parameters of the export query; `enabled` and `exportRunId` are ignored.
 * @param app - The client application, or the part of it the export needs.
 * @returns A promise that resolves to the XLSX file.
 */
export async function executeExcelQuery(
  params: ExecuteExcelQueryParams,
  app: ExcelExportAppSlice | undefined,
): Promise<Blob> {
  const widgetType = params.widgetType;
  if (!widgetType) {
    throw new Error('Excel export requires widgetType (e.g. ChartWidget `chartType`).');
  }
  const widgetId = params.widgetId;
  if (!widgetId) {
    throw new Error(
      'Excel export requires widgetId (e.g. ChartWidget `id` when rendered via `Widget` / dashboard).',
    );
  }
  const httpClient = app?.httpClient;
  if (!httpClient) {
    throw new TranslatableError('errors.executeQueryNoSisenseContext');
  }
  const dataSource = params.dataSource ?? app?.defaultDataSource;
  if (!dataSource) {
    throw new TranslatableError('errors.executeQueryNoDataSource');
  }
  const resolvedLanguage = app?.settings.translationConfig.language ?? 'en-US';
  const payload = buildExcelExportPayloadFromParams(
    params,
    resolvedLanguage,
    widgetType,
    widgetId,
    dataSource,
  );
  const blob = await new RestApi(httpClient).exportJaqlToXlsx(payload);
  if (!blob || blob.size === 0) {
    throw new Error('Excel export returned an empty file.');
  }
  return blob;
}
