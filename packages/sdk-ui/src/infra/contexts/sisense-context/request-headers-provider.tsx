import { type ReactNode, useLayoutEffect, useMemo } from 'react';

import type { PivotQueryClient } from '@sisense/sdk-pivot-query-client';
import { DimensionalQueryClient } from '@sisense/sdk-query-client';
import { HttpClient } from '@sisense/sdk-rest-client';

import { pickApiTelemetryHeaders, withOverridingHeaders } from '../../app/helpers';
import { withPivotQueryHttpClient } from '../../app/pivot-query-client';
import { type ClientApplication } from '../../app/types';
import { useHttpPivotQueryClient } from '../../app/use-http-pivot-query-client';
import { SisenseContext, type SisenseContextPayload, useSisenseContext } from './sisense-context';

/**
 * Props of {@link RequestHeadersProvider}.
 *
 * @sisenseInternal
 */
export type RequestHeadersProviderProps = {
  /**
   * Headers added to every request made under the provider. Only keys starting with
   * `x-sisense-` are kept, whatever their case; a key here wins over a header of the same name
   * set above, compared case-insensitively the way HTTP header names are.
   */
  headers: Record<string, string>;
  /** Components whose requests carry the headers. */
  children?: ReactNode;
};

/**
 * Serializes headers into a key that is equal for equal content, whatever the key order.
 *
 * @param headers - Headers to serialize.
 * @returns A stable string key.
 */
const toHeadersKey = (headers: Record<string, string>): string =>
  JSON.stringify(Object.entries(headers).sort(([a], [b]) => a.localeCompare(b)));

/**
 * Derives a client application whose HTTP and query clients, and its pivot query client over HTTP,
 * send the given headers on top of the parent's. Everything else is the parent's.
 *
 * @param app - Parent client application.
 * @param headers - Headers to add; they win over the parent's custom headers, matching the name
 *   case-insensitively, the way HTTP header names compare.
 * @param httpPivotQueryClient - Over HTTP, the pivot client the provider keeps across derived
 *   applications.
 * @returns The derived client application.
 */
const withRequestHeaders = (
  app: ClientApplication,
  headers: Record<string, string>,
  httpPivotQueryClient: PivotQueryClient | undefined,
): ClientApplication => {
  const parentHttpClient = app.httpClient;
  // HTTP header names are case-insensitive, so a parent header the caller overrides under a
  // different spelling has to go: kept, both spellings would travel on the same request.
  const httpClient = new HttpClient(
    parentHttpClient.url,
    parentHttpClient.auth,
    parentHttpClient.env,
    withOverridingHeaders(parentHttpClient.customHeaders ?? {}, headers),
    parentHttpClient.options,
  );
  // over HTTP, pivot data loads through the HTTP client too, so it gets the headers as well
  const pivotQueryClient =
    app.pivotQueryTransport === 'http' && httpPivotQueryClient
      ? httpPivotQueryClient
      : withPivotQueryHttpClient(app, httpClient);
  return {
    ...app,
    httpClient,
    pivotQueryClient,
    queryClient: new DimensionalQueryClient(httpClient, pivotQueryClient),
  };
};

/**
 * Adds headers to every HTTP request made by the Compose SDK components and hooks under it:
 * data queries and REST calls, including the ones made through `useHttpClient`.
 *
 * It follows the rules of `appConfig.apiTelemetryHeaders`: the headers are sent only when the
 * Sisense instance has API Telemetry enabled, and only keys starting with `x-sisense-` are kept.
 * Otherwise, or before the Sisense context is ready, the children get the parent context unchanged.
 *
 * It reuses the parent's connection: no new login and no new settings load.
 *
 * Mount it directly under `SisenseContextProvider` and above every other Compose SDK provider
 * your subtree uses. Only code that reads the Sisense context below this provider, at the moment
 * it sends a request, is marked. A provider mounted above it captures the HTTP client it sees at
 * its own mount point and keeps using that one, so everything it fetches stays unmarked, however
 * deep under this provider the component asking for the data sits.
 *
 * Known limitations:
 * - Pivot table data loaded over a WebSocket does not carry the headers; loaded over HTTP
 *   (`pivotQueryTransport: 'http'`), it does.
 * - A query answered from the client query cache sends no request.
 * - The SDK's shared TanStack query cache is keyed without the HTTP client, so a key used both
 *   above and below this provider is shared: a request served from the cache is not counted,
 *   and a refetch triggered below this provider is counted even for a component above it.
 * - The subtree gets its own query client, whose calculated-dimension cache starts empty, so
 *   those lookups are made again under the provider. A cost, not a difference in results.
 * - A `SisenseContextProvider` nested under it opens its own connection, without the headers.
 *
 * @example
 * ```tsx
 * <SisenseContextProvider {...sisenseContextProps}>
 *   <RequestHeadersProvider headers={{ 'x-sisense-ai': 'true' }}>
 *     <OtherProviders>
 *       <Chart {...chartProps} />
 *     </OtherProviders>
 *   </RequestHeadersProvider>
 * </SisenseContextProvider>
 * ```
 * @param props - The headers and the children.
 * @returns The children under a Sisense context whose requests carry the headers.
 * @sisenseInternal
 */
export const RequestHeadersProvider = (props: RequestHeadersProviderProps) => {
  const { headers, children } = props;
  const parentContext = useSisenseContext();
  const { app } = parentContext;
  const headersKey = toHeadersKey(pickApiTelemetryHeaders(headers));
  // Over HTTP, one pivot client for as long as the parent keeps its own: a pivot table does not
  // reload for a new client. It sends through the HTTP client of the derived application.
  const { pivotQueryClient: httpPivotQueryClient, setHttpClient } = useHttpPivotQueryClient({
    transport: app?.pivotQueryTransport,
    url: app?.httpClient.url,
    // a new parent connection (a new authentication) gets a new client, as the parent does
    auth: app?.httpClient.auth,
  });

  const derivedApp = useMemo(() => {
    const allowedHeaders: Record<string, string> = Object.fromEntries(
      JSON.parse(headersKey) as [string, string][],
    );
    if (!app?.apiTelemetryEnabled || Object.keys(allowedHeaders).length === 0) {
      return undefined;
    }
    return withRequestHeaders(app, allowedHeaders, httpPivotQueryClient);
  }, [app, headersKey, httpPivotQueryClient]);
  useLayoutEffect(() => {
    // never cleared: an application captured earlier may still send a pivot query through it
    if (derivedApp) setHttpClient(derivedApp.httpClient);
  }, [derivedApp, setHttpClient]);

  const value = useMemo<SisenseContextPayload>(
    () => (derivedApp ? { ...parentContext, app: derivedApp } : parentContext),
    [parentContext, derivedApp],
  );

  return <SisenseContext.Provider value={value}>{children}</SisenseContext.Provider>;
};
