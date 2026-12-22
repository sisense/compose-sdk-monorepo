import { type ReactNode } from 'react';

import { createNotificationsCenter } from '@sisense/sdk-common';
import { PivotQueryClient } from '@sisense/sdk-pivot-query-client';
import { DimensionalQueryClient } from '@sisense/sdk-query-client';
import { BearerAuthenticator, HttpClient } from '@sisense/sdk-rest-client';
import { render } from '@testing-library/react';
import { http, HttpResponse } from 'msw';

import { mockUrl, server } from '@/__mocks__/msw';
import { defined } from '@/__test-helpers__/defined';
import * as DM from '@/__test-helpers__/sample-ecommerce';
import { executeQuery } from '@/domains/query-execution/core/execute-query';
import { createPivotQueryClient } from '@/infra/app/pivot-query-client';
import type { AppSettings } from '@/infra/app/settings/settings';
import { type ClientApplication } from '@/infra/app/types';
import { useHttpClient } from '@/shared/hooks/use-http-client';

import { RequestHeadersProvider } from './request-headers-provider';
import { SisenseContext, type SisenseContextPayload, useSisenseContext } from './sisense-context';

const PARENT_HEADERS = { 'x-sisense-sdk': 'csdk-sdk-ui', 'x-sisense-ai': 'parent' };

const createApp = (
  apiTelemetryEnabled?: boolean,
  auth = new BearerAuthenticator(mockUrl, 'token'),
): ClientApplication => {
  const httpClient = new HttpClient(mockUrl, auth, 'sdk-ui-test', PARENT_HEADERS, {
    onError: vi.fn(),
  });
  const pivotQueryClient = new PivotQueryClient(mockUrl, auth, true);
  return {
    httpClient,
    pivotQueryClient,
    queryClient: new DimensionalQueryClient(httpClient, pivotQueryClient),
    settings: {} as AppSettings,
    queryCache: { clear: vi.fn() },
    notifications: createNotificationsCenter(),
    apiTelemetryEnabled,
  };
};

/** An application that loads pivot data over HTTP through its HTTP client. */
const createHttpPivotApp = (auth?: BearerAuthenticator): ClientApplication => {
  const app = createApp(true, auth);
  const pivotQueryClient = createPivotQueryClient({
    transport: 'http',
    httpClient: app.httpClient,
    auth: app.httpClient.auth,
    webSocketUrl: mockUrl,
  });
  return {
    ...app,
    pivotQueryClient,
    pivotQueryTransport: 'http',
    queryClient: new DimensionalQueryClient(app.httpClient, pivotQueryClient),
  };
};

const createContext = (app?: ClientApplication): SisenseContextPayload => ({
  isInitialized: true,
  app,
  tracking: { enabled: false, packageName: 'sdk-ui' },
  errorBoundary: { showErrorBox: true },
});

type Captured = { context?: SisenseContextPayload; httpClient?: HttpClient };

const Probe = ({
  onRender,
}: {
  onRender: (context: SisenseContextPayload, httpClient: HttpClient | undefined) => void;
}) => {
  onRender(useSisenseContext(), useHttpClient());
  return null;
};

const capture =
  (into: Captured) => (context: SisenseContextPayload, httpClient: HttpClient | undefined) => {
    into.context = context;
    into.httpClient = httpClient;
  };

const appOf = (captured: Captured): ClientApplication =>
  defined(defined(captured.context, 'captured context').app, 'app in the captured context');
const httpClientOf = (captured: Captured): HttpClient =>
  defined(captured.httpClient, 'captured httpClient');

const renderUnder = (
  context: SisenseContextPayload,
  headers: Record<string, string> | undefined,
): {
  inside: Captured;
  outside: Captured;
  rerender: (headers: Record<string, string>, context?: SisenseContextPayload) => void;
} => {
  const inside: Captured = {};
  const outside: Captured = {};
  const tree = (c: SisenseContextPayload, h: Record<string, string> | undefined): ReactNode => (
    <SisenseContext.Provider value={c}>
      <Probe onRender={capture(outside)} />
      {h ? (
        <RequestHeadersProvider headers={h}>
          <Probe onRender={capture(inside)} />
        </RequestHeadersProvider>
      ) : null}
    </SisenseContext.Provider>
  );
  const { rerender } = render(<>{tree(context, headers)}</>);
  return { inside, outside, rerender: (h, c = context) => rerender(<>{tree(c, h)}</>) };
};

/** Captures the headers of every request to `path` the code under test sends. */
const captureRequests = (method: 'get' | 'post', path: string): Headers[] => {
  const captured: Headers[] = [];
  server.use(
    http[method](`*/${path}`, ({ request }) => {
      captured.push(request.headers);
      return HttpResponse.json(method === 'post' ? { headers: [], values: [] } : {});
    }),
  );
  return captured;
};

/** Reads the pivot query client the query client's task manager sends pivot queries to. */
const pivotClientOf = (queryClient: ClientApplication['queryClient']): PivotQueryClient =>
  (queryClient as unknown as { taskManager: { pivotQueryClient: PivotQueryClient } }).taskManager
    .pivotQueryClient;

const runQuery = (app: ClientApplication) =>
  executeQuery({ dataSource: DM.DataSource, dimensions: [DM.Commerce.AgeRange] }, app);

describe('RequestHeadersProvider', () => {
  const AI_HEADERS = { 'x-sisense-ai': 'true' };

  it('marks the data queries and useHttpClient calls of its subtree only', async () => {
    const parentContext = createContext(createApp(true));
    const { inside, outside } = renderUnder(parentContext, AI_HEADERS);
    const queries = captureRequests('post', 'api/datasources/:dataSource/jaql');
    const restCalls = captureRequests('get', 'api/v1/probe');

    await runQuery(appOf(inside));
    await httpClientOf(inside).get('api/v1/probe');
    await runQuery(appOf(outside));
    await httpClientOf(outside).get('api/v1/probe');

    expect(queries.map((h) => h.get('x-sisense-ai'))).toEqual(['true', 'parent']);
    expect(restCalls.map((h) => h.get('x-sisense-ai'))).toEqual(['true', 'parent']);
    // The parent's other headers and authentication stay on the marked requests.
    expect(queries[0].get('x-sisense-sdk')).toBe('csdk-sdk-ui');
    expect(queries[0].get('authorization')).toBe('Bearer token');
  });

  it('derives only the HTTP and query clients, keeping everything else of the parent', () => {
    const parentApp = createApp(true);
    const { inside } = renderUnder(createContext(parentApp), AI_HEADERS);
    const app = appOf(inside);

    expect(app).not.toBe(parentApp);
    expect(app.httpClient).not.toBe(parentApp.httpClient);
    expect(app.queryClient).not.toBe(parentApp.queryClient);
    expect(app.httpClient.url).toBe(parentApp.httpClient.url);
    expect(app.httpClient.auth).toBe(parentApp.httpClient.auth);
    expect(app.httpClient.env).toBe(parentApp.httpClient.env);
    expect(app.httpClient.options).toBe(parentApp.httpClient.options);
    expect(app.pivotQueryClient).toBe(parentApp.pivotQueryClient);
    // The derived query client routes pivot work to the parent's pivot client, instead of
    // opening a second pivot WebSocket client of its own.
    expect(pivotClientOf(app.queryClient)).toBe(parentApp.pivotQueryClient);
    expect(app.settings).toBe(parentApp.settings);
    expect(app.queryCache).toBe(parentApp.queryCache);
    expect(app.notifications).toBe(parentApp.notifications);
    expect(inside.httpClient).toBe(app.httpClient);
  });

  it('gives its subtree a pivot client of its own over HTTP, which sends the headers', async () => {
    const parentApp = createHttpPivotApp();
    const { inside, outside } = renderUnder(createContext(parentApp), AI_HEADERS);
    const pivotRequests: Headers[] = [];
    server.use(
      http.post('*/api/v1/pivot2/query', ({ request }) => {
        pivotRequests.push(request.headers);
        return new HttpResponse(
          '{"type":"accepted","queryGuid":"s","version":1}\n{"type":"finish","data":""}\n',
          { headers: { 'Content-Type': 'application/x-ndjson' } },
        );
      }),
    );
    const app = appOf(inside);

    expect(app.pivotQueryClient).not.toBe(parentApp.pivotQueryClient);
    expect(pivotClientOf(app.queryClient)).toBe(app.pivotQueryClient);
    expect(appOf(outside).pivotQueryClient).toBe(parentApp.pivotQueryClient);
    app.pivotQueryClient.socketBuilder.socket.send('pivot', { queryGuid: 'q1', metadata: [] });
    parentApp.pivotQueryClient.socketBuilder.socket.send('pivot', {
      queryGuid: 'q2',
      metadata: [],
    });

    await vi.waitFor(() => expect(pivotRequests).toHaveLength(2));
    expect(pivotRequests.map((h) => h.get('x-sisense-ai')).sort()).toEqual(['parent', 'true']);
    expect(pivotRequests[0].get('authorization')).toBe('Bearer token');
  });

  it('lets its headers win over parent headers and drops non x-sisense- keys', () => {
    const { inside } = renderUnder(createContext(createApp(true)), {
      'x-sisense-ai': 'true',
      authorization: 'Bearer evil',
      'content-type': 'text/plain',
    });

    expect(httpClientOf(inside).customHeaders).toEqual({
      'x-sisense-sdk': 'csdk-sdk-ui',
      'x-sisense-ai': 'true',
    });
  });

  it('overrides a parent header spelled in another case, instead of sending both spellings', () => {
    const { inside } = renderUnder(createContext(createApp(true)), { 'X-Sisense-AI': 'true' });

    // HTTP header names are case-insensitive: keeping the parent's 'x-sisense-ai' here would put
    // the same header on the request twice.
    expect(httpClientOf(inside).customHeaders).toEqual({
      'x-sisense-sdk': 'csdk-sdk-ui',
      'X-Sisense-AI': 'true',
    });
  });

  it.each([
    ['API telemetry is disabled', createApp(false), AI_HEADERS],
    ['API telemetry is unknown', createApp(undefined), AI_HEADERS],
    ['no header is allowed', createApp(true), { 'x-other': 'true' }],
  ])('passes the parent context through when %s', async (_, parentApp, headers) => {
    const parentContext = createContext(parentApp);
    const { inside } = renderUnder(parentContext, headers);
    const restCalls = captureRequests('get', 'api/v1/probe');

    expect(inside.context).toBe(parentContext);
    await httpClientOf(inside).get('api/v1/probe');
    expect(restCalls[0].get('x-sisense-ai')).toBe('parent');
  });

  it('renders the children with the parent context while the app is not ready', () => {
    const parentContext = createContext(undefined);
    const { inside } = renderUnder(parentContext, AI_HEADERS);

    expect(inside.context).toBe(parentContext);
    expect(inside.httpClient).toBeUndefined();
  });

  it('keeps the derived clients across re-renders with equal headers and re-creates them on change', () => {
    const { inside, rerender } = renderUnder(createContext(createApp(true)), {
      'x-sisense-ai': 'true',
      'x-sisense-b': '1',
    });
    const first = appOf(inside);

    // Equal header content in another key order: the same clients, so no request in flight is
    // orphaned and no cache of theirs is thrown away.
    rerender({ 'x-sisense-b': '1', 'x-sisense-ai': 'true' });
    expect(appOf(inside).httpClient).toBe(first.httpClient);
    expect(appOf(inside).queryClient).toBe(first.queryClient);

    rerender({ 'x-sisense-ai': 'false', 'x-sisense-b': '1' });
    expect(appOf(inside).httpClient).not.toBe(first.httpClient);
    expect(appOf(inside).queryClient).not.toBe(first.queryClient);
    expect(httpClientOf(inside).customHeaders['x-sisense-ai']).toBe('false');
  });

  it('passes a new parent context on once the app is ready, with telemetry disabled', () => {
    const parentContext = createContext(undefined);
    const { inside, rerender } = renderUnder(parentContext, AI_HEADERS);
    expect(inside.context).toBe(parentContext);

    // The app arrives after the parent has initialized; with telemetry off nothing is derived, so
    // the children have to be handed the new parent context itself rather than the one memoized
    // at mount, which still has no app.
    const readyApp = createApp(false);
    const readyContext = createContext(readyApp);
    rerender(AI_HEADERS, readyContext);

    expect(inside.context).toBe(readyContext);
    expect(appOf(inside)).toBe(readyApp);
  });

  it('keeps its pivot client over HTTP when the parent app of the same connection is replaced', async () => {
    const auth = new BearerAuthenticator(mockUrl, 'token');
    const { inside, rerender } = renderUnder(createContext(createHttpPivotApp(auth)), AI_HEADERS);
    const first = appOf(inside);
    const pivotRequests: string[] = [];
    server.use(
      http.post('*/api/v1/pivot2/query', ({ request }) => {
        pivotRequests.push(request.headers.get('x-sisense-ai') ?? '');
        return new HttpResponse('{"type":"finish","data":""}\n', {
          headers: { 'Content-Type': 'application/x-ndjson' },
        });
      }),
    );

    // a parent rebuilt for a new appConfig object keeps its connection (the authentication)
    rerender({ 'x-sisense-ai': 'second' }, createContext(createHttpPivotApp(auth)));
    const second = appOf(inside);

    expect(second.httpClient).not.toBe(first.httpClient);
    expect(second.pivotQueryClient).toBe(first.pivotQueryClient);
    second.pivotQueryClient.socketBuilder.socket.send('pivot', { queryGuid: 'q1', metadata: [] });
    await vi.waitFor(() => expect(pivotRequests).toEqual(['second']));

    // another connection gets another pivot client, as the parent does
    rerender({ 'x-sisense-ai': 'second' }, createContext(createHttpPivotApp()));
    expect(appOf(inside).pivotQueryClient).not.toBe(first.pivotQueryClient);
  });

  it('re-derives the clients when the parent app is replaced', () => {
    const { inside, rerender } = renderUnder(createContext(createApp(true)), AI_HEADERS);
    const first = appOf(inside);

    // A new parent app (a refreshed token, another URL) has to reach the subtree: keeping the
    // clients derived from the previous one would send its subtree's requests to the old client.
    const nextApp = createApp(true);
    rerender(AI_HEADERS, createContext(nextApp));

    expect(appOf(inside).httpClient).not.toBe(first.httpClient);
    expect(appOf(inside).httpClient.auth).toBe(nextApp.httpClient.auth);
    expect(appOf(inside).queryClient).not.toBe(first.queryClient);
    expect(httpClientOf(inside).customHeaders['x-sisense-ai']).toBe('true');
  });
});
