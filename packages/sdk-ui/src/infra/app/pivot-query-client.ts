import { createHttpPivotQueryTransport, PivotQueryClient } from '@sisense/sdk-pivot-query-client';
import type { Authenticator, HttpClient } from '@sisense/sdk-rest-client';

import type { SisenseContextProviderProps } from '@/props';

import type { ClientApplication } from './types';

/**
 * Warns about a `pivotQueryTransport` that is neither `'websocket'` nor `'http'`: a JavaScript or
 * template caller can pass anything, and pivot tables then load over a WebSocket.
 *
 * @param transport - The `pivotQueryTransport` the caller passed.
 */
export function warnOnUnknownPivotQueryTransport(transport: unknown): void {
  if (transport !== undefined && transport !== 'websocket' && transport !== 'http') {
    // the value itself stays out of the log: a misplaced one could be a credential
    console.warn(
      "Unknown pivotQueryTransport: expected 'websocket' or 'http'. " +
        'Pivot tables load their data over a WebSocket.',
    );
  }
}

/** What {@link createPivotQueryClient} needs. */
type PivotQueryClientParams = {
  /** How pivot data loads: over HTTP through `httpClient`, or over a WebSocket. */
  readonly transport: SisenseContextProviderProps['pivotQueryTransport'];
  /** The HTTP client of the application. */
  readonly httpClient: HttpClient;
  /** The authentication of the application. */
  readonly auth: Authenticator;
  /** The URL the WebSocket connects to: the instance URL without the tenant. */
  readonly webSocketUrl: string;
};

/**
 * Creates the pivot query client of an application.
 *
 * @param params - The transport, the HTTP client, the authentication and the WebSocket URL.
 * @returns The pivot query client.
 */
export function createPivotQueryClient(params: PivotQueryClientParams): PivotQueryClient {
  const { transport, httpClient, auth, webSocketUrl } = params;
  warnOnUnknownPivotQueryTransport(transport);
  // Over HTTP the requests go where the other requests go, tenant included
  return transport === 'http'
    ? createHttpPivotQueryClient({ url: httpClient.url, auth, getHttpClient: () => httpClient })
    : new PivotQueryClient(webSocketUrl, auth);
}

/** What {@link createHttpPivotQueryClient} needs. */
type HttpPivotQueryClientParams = {
  /** The instance URL, as the HTTP clients have it. */
  readonly url: string;
  /** The authentication of the HTTP clients. */
  readonly auth: Authenticator;
  /** Returns the HTTP client a query is sent through, when it starts. */
  readonly getHttpClient: () => HttpClient;
};

/**
 * Creates a pivot query client that loads pivot data over HTTP, sending each query through the
 * HTTP client `getHttpClient` returns when the query starts.
 *
 * @param params - The URL, the authentication and the HTTP client getter.
 * @returns The pivot query client.
 */
export function createHttpPivotQueryClient(params: HttpPivotQueryClientParams): PivotQueryClient {
  const { url, auth, getHttpClient } = params;
  return new PivotQueryClient(url, auth, {
    transport: createHttpPivotQueryTransport(getHttpClient),
  });
}

/**
 * Returns the pivot query client of an application derived from another one with a new HTTP
 * client: a new one over HTTP, which must send its requests through the new HTTP client, or the
 * parent's one with its WebSocket.
 *
 * @param app - The parent application.
 * @param httpClient - The HTTP client of the derived application.
 * @returns The pivot query client of the derived application.
 */
export function withPivotQueryHttpClient(
  app: Pick<ClientApplication, 'pivotQueryClient' | 'pivotQueryTransport'>,
  httpClient: HttpClient,
): PivotQueryClient {
  return app.pivotQueryTransport === 'http'
    ? createPivotQueryClient({
        transport: 'http',
        httpClient,
        auth: httpClient.auth,
        webSocketUrl: httpClient.url,
      })
    : app.pivotQueryClient;
}
