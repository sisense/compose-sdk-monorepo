import { useCallback, useEffect, useState } from 'react';

import type { DataSourceInfo } from '@sisense/sdk-data';

import { useSisenseContext } from '@/infra/contexts/sisense-context/sisense-context';

/** The data sources the user may query: shared with them to read or to edit. */
const DATA_SOURCES_ENDPOINT = 'api/datasources?sharedWith=r,w';

/** A data source as `api/datasources` lists it — once per server it is on. */
export interface DataSourceRecord {
  title?: string;
  fullname?: string;
  live?: boolean;
}

/**
 * The data sources a user can build a formula on, one per title, sorted by it. A title on several
 * servers reads as Live only when it is Live on all of them, as the Formulas page reads it.
 *
 * @param records - The data sources as the instance lists them.
 * @returns One data source per title.
 */
export function toDataSources(records: DataSourceRecord[]): DataSourceInfo[] {
  const byTitle = new Map<string, DataSourceInfo>();
  for (const { title, fullname, live = false } of records) {
    if (!title) continue;
    const known = byTitle.get(title);
    byTitle.set(title, {
      title,
      type: (known ? known.type === 'live' : true) && live ? 'live' : 'elasticube',
      // A title on several servers is named by its title alone.
      ...(!known && fullname ? { fullname } : {}),
    });
  }
  return [...byTitle.values()].sort((a, b) =>
    a.title.localeCompare(b.title, undefined, { sensitivity: 'base' }),
  );
}

/**
 * What a failed load logs: a fixed message, and the HTTP status when the error has one. Nothing of
 * the error's own text or object, which can carry the request's headers or a piece of the response.
 *
 * @param reason - What the request rejected with.
 * @returns The line to log.
 */
function failedLoadMessage(reason: unknown): string {
  const status =
    typeof reason === 'object' && reason !== null && 'status' in reason ? reason.status : undefined;
  const known =
    typeof status === 'number' || (typeof status === 'string' && /^\d{3}$/.test(status));
  return known
    ? `Could not load the data sources (HTTP ${String(status)})`
    : 'Could not load the data sources';
}

/** What {@link useDataSources} returns. */
export interface DataSourcesState {
  dataSources: DataSourceInfo[];
  isLoading: boolean;
  isError: boolean;
  /** Asks the instance again, after a failure. */
  retry: () => void;
}

/**
 * The data sources of the connected instance that the user can build a formula on.
 *
 * @param enabled - Whether to load them; off when the host passes its own list.
 * @returns The list, whether it is loading or failed, and `retry`.
 */
export function useDataSources(enabled: boolean): DataSourcesState {
  const { app, isInitialized } = useSisenseContext();
  const [attempt, setAttempt] = useState(0);
  // The instance's answer, and which request it answers: a retry, or another app, waits for its own.
  const [answer, setAnswer] = useState<{
    app: typeof app;
    attempt: number;
    dataSources: DataSourceInfo[];
    isError: boolean;
  } | null>(null);

  useEffect(() => {
    if (!enabled || !app) return;
    let cancelled = false;
    app.httpClient
      .get<DataSourceRecord[]>(DATA_SOURCES_ENDPOINT, undefined, { skipTrackingParam: true })
      .then((records) => {
        if (!cancelled) {
          setAnswer({ app, attempt, dataSources: toDataSources(records ?? []), isError: false });
        }
      })
      .catch((reason: unknown) => {
        console.error(failedLoadMessage(reason));
        if (!cancelled) setAnswer({ app, attempt, dataSources: [], isError: true });
      });
    return () => {
      cancelled = true;
    };
  }, [app, enabled, attempt]);

  const retry = useCallback(() => setAttempt((count) => count + 1), []);
  if (!enabled) return { dataSources: [], isLoading: false, isError: false, retry };
  // A provider is still making its app, which then asks; with no provider there is nothing to ask.
  // shortcut: a provider that failed to make its app but renders on, as it does when the host
  // passes onError, reads here as loading for good, with no Try again; tell it apart once the
  // context carries the provider's error.
  if (!app) return { dataSources: [], isLoading: isInitialized, isError: !isInitialized, retry };
  const current = answer?.app === app && answer.attempt === attempt ? answer : null;
  return {
    dataSources: current?.dataSources ?? [],
    isLoading: !current,
    isError: current?.isError ?? false,
    retry,
  };
}
