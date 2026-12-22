import { useCallback } from 'react';

import { executeExcelQuery } from '@/domains/query-execution/core/execute-excel-query.js';
import type { ExecuteExcelQueryParams } from '@/domains/query-execution/types.js';
import { normalizeFileName } from '@/domains/widgets/helpers/download-blob-as-file.js';
import type { useCsvQueryFileLoader } from '@/domains/widgets/hooks/use-csv-query-file-loader.js';
import { useFileDownloadRun } from '@/domains/widgets/hooks/use-file-download-run.js';
import { useSisenseContext } from '@/infra/contexts/sisense-context/sisense-context.js';
import { TranslatableError } from '@/infra/translation/translatable-error.js';

const DEFAULT_EXCEL_FILENAME = 'data.xlsx';

/** Parameters of an Excel download: the export query and the downloaded file's name. */
export type ExcelExecuteParams = Omit<ExecuteExcelQueryParams, 'enabled' | 'exportRunId'>;

/** Result of {@link useExcelQueryFileLoader}. */
export type UseExcelQueryLoaderResult = {
  /** Triggers Excel export and browser file download with the given params. */
  execute: (params: ExcelExecuteParams) => void;
};

/**
 * Hook that runs an Excel JAQL export on demand and triggers a browser file download.
 * Each call runs {@link executeExcelQuery} at once (mirrors {@link useCsvQueryFileLoader}): only the
 * latest call downloads, nothing downloads after the component unmounts, and a failure is logged
 * to the console with nothing downloaded.
 *
 * @returns `execute` callback.
 */
export function useExcelQueryFileLoader(): UseExcelQueryLoaderResult {
  const { isInitialized, app } = useSisenseContext();
  const startRun = useFileDownloadRun('xlsx');

  const execute = useCallback(
    (params: ExcelExecuteParams) => {
      startRun(normalizeFileName(params.filename ?? DEFAULT_EXCEL_FILENAME), async () => {
        if (!isInitialized) {
          throw new TranslatableError('errors.executeQueryNoSisenseContext');
        }
        return executeExcelQuery(params, app);
      });
    },
    [app, isInitialized, startRun],
  );

  return { execute };
}
