import { useCallback, useEffect, useRef } from 'react';

import { downloadBlobAsFile } from '@/domains/widgets/helpers/download-blob-as-file.js';

/** Format of a widget download, named in the console message of a failed one. */
export type FileDownloadFormat = 'csv' | 'xlsx';

/**
 * Starts a download: loads the file and downloads it under `filename`.
 *
 * @param filename - Name of the downloaded file, already normalized.
 * @param load - Loads the file; a synchronous throw is turned into a rejection by `async`.
 */
export type StartFileDownloadRun = (filename: string, load: () => Promise<Blob>) => void;

/**
 * Hook that runs widget file downloads imperatively, for the CSV and Excel file loaders.
 *
 * - Latest wins: a run that a later call has replaced neither downloads nor logs.
 * - Nothing downloads, and nothing is logged, once the component has unmounted.
 * - A failure of the current run is logged with `console.error`, naming the format and the file.
 *
 * @param format - Format of the downloaded file, for the console message.
 * @returns Function that starts a run.
 */
export function useFileDownloadRun(format: FileDownloadFormat): StartFileDownloadRun {
  const runIdRef = useRef(0);
  // Set in the effect (not only initially) so StrictMode's mount → unmount → mount ends mounted.
  const isMountedRef = useRef(false);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  return useCallback(
    (filename: string, load: () => Promise<Blob>) => {
      runIdRef.current += 1;
      const runId = runIdRef.current;
      const isCurrentRun = () => isMountedRef.current && runId === runIdRef.current;

      load()
        .then((blob) => {
          if (isCurrentRun()) {
            downloadBlobAsFile(blob, filename);
          }
        })
        .catch((error: unknown) => {
          if (isCurrentRun()) {
            console.error(
              `[widget download] Failed to download the ${format} file:`,
              filename,
              error,
            );
          }
        });
    },
    [format],
  );
}
