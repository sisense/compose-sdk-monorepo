import { useMemo } from 'react';

import type { PivotQueryClient } from '@sisense/sdk-pivot-query-client';
import type { Authenticator, HttpClient } from '@sisense/sdk-rest-client';

import type { SisenseContextProviderProps } from '@/props';

import { createHttpPivotQueryClient } from './pivot-query-client';

/** What {@link useHttpPivotQueryClient} needs. */
type UseHttpPivotQueryClientParams = {
  /** How pivot data loads; the hook makes a client only for `'http'`. */
  readonly transport: SisenseContextProviderProps['pivotQueryTransport'];
  /** The instance URL, as the HTTP clients of the applications have it. */
  readonly url: string | undefined;
  /** The authentication of the applications. */
  readonly auth: Authenticator | undefined;
};

/** What {@link useHttpPivotQueryClient} returns. */
type UseHttpPivotQueryClientResult = {
  /**
   * The pivot query client over HTTP, or `undefined` when pivot data does not load over HTTP or
   * nothing is connected yet.
   */
  readonly pivotQueryClient: PivotQueryClient | undefined;
  /**
   * Sets the HTTP client the queries go through. The provider calls it with the HTTP client of the
   * application it renders, in a layout effect. A query takes the HTTP client after the layout
   * effects of its commit: queries start in effects, and the pivot client runs each one in a
   * microtask.
   */
  readonly setHttpClient: (httpClient: HttpClient) => void;
};

/**
 * Keeps one pivot query client over HTTP for a provider while the provider builds new
 * applications, for example for a new `appConfig` object or new server settings. A pivot table
 * loads its data only when its query changes, so a new pivot query client for the same query would
 * leave it without data.
 *
 * Each query goes through the HTTP client the provider set last, so it carries the headers and the
 * error notifications of the application rendered now.
 *
 * @param params - The transport, the URL and the authentication.
 * @returns The pivot query client and the setter of the HTTP client its queries go through.
 */
export function useHttpPivotQueryClient(
  params: UseHttpPivotQueryClientParams,
): UseHttpPivotQueryClientResult {
  const { transport, url, auth } = params;

  return useMemo(() => {
    let latestHttpClient: HttpClient | undefined;
    const setHttpClient = (httpClient: HttpClient) => {
      latestHttpClient = httpClient;
    };
    if (transport !== 'http' || url === undefined || !auth) {
      return { pivotQueryClient: undefined, setHttpClient };
    }
    const pivotQueryClient = createHttpPivotQueryClient({
      url,
      auth,
      getHttpClient: () => {
        if (!latestHttpClient) throw new Error('The pivot query has no HTTP client to go through.');
        return latestHttpClient;
      },
    });
    return { pivotQueryClient, setHttpClient };
  }, [transport, url, auth]);
}
