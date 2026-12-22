import { useCallback } from 'react';

import { getFilterListAndRelationsJaql } from '@sisense/sdk-data';

import { executeCsvQuery } from '@/domains/query-execution/core/execute-query.js';
import type { ExecuteCsvQueryParams } from '@/domains/query-execution/types.js';
import { normalizeFileName } from '@/domains/widgets/helpers/download-blob-as-file.js';
import { useFileDownloadRun } from '@/domains/widgets/hooks/use-file-download-run.js';
import { useSisenseContext } from '@/infra/contexts/sisense-context/sisense-context.js';
import { TranslatableError } from '@/infra/translation/translatable-error.js';

const DEFAULT_CSV_FILENAME = 'data.csv';

/** Parameters of a CSV download: the query to run and the downloaded file's name. */
export type CsvExecuteParams = Omit<ExecuteCsvQueryParams, 'enabled'> & {
  /** Filename for the downloaded CSV file. Defaults to `data.csv`. */
  filename?: string;
};

/** Result of {@link useCsvQueryFileLoader}. */
export type UseCsvQueryLoaderResult = {
  /** Triggers CSV query execution and browser file download with the given params. */
  execute: (params: CsvExecuteParams) => void;
};

/**
 * Hook that executes a CSV query on demand and triggers a browser file download.
 * Call `execute` with query params to start the download; no params are needed at hook initialisation.
 *
 * Each call runs the query at once. Only the latest call downloads, and nothing downloads after the
 * component unmounts. A failure is logged to the console and nothing is downloaded.
 *
 * @returns `execute` callback.
 */
export function useCsvQueryFileLoader(): UseCsvQueryLoaderResult {
  const { isInitialized, app } = useSisenseContext();
  const startRun = useFileDownloadRun('csv');

  const execute = useCallback(
    (params: CsvExecuteParams) => {
      const { filename, dataSource, dimensions, measures, filters, highlights, count, offset } =
        params;
      startRun(normalizeFileName(filename ?? DEFAULT_CSV_FILENAME), async () => {
        if (!isInitialized || !app) {
          throw new TranslatableError('errors.executeQueryNoSisenseContext');
        }
        const { filters: filterList, relations: filterRelations } =
          getFilterListAndRelationsJaql(filters);
        return executeCsvQuery(
          {
            dataSource,
            dimensions,
            measures,
            ungroup: params.ungroup,
            filters: filterList,
            filterRelations,
            highlights,
            count,
            offset,
          },
          app,
          { onBeforeQuery: params.onBeforeQuery },
        );
      });
    },
    [app, isInitialized, startRun],
  );

  return { execute };
}
