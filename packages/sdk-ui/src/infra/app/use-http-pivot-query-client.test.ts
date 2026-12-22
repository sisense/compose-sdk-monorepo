import { BearerAuthenticator, type HttpClient } from '@sisense/sdk-rest-client';
import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { useHttpPivotQueryClient } from './use-http-pivot-query-client';

const URL = 'https://sisense.example/';

const fakeHttpClient = () =>
  ({
    url: URL,
    postStream: vi.fn(() => Promise.reject(new Error('not under test'))),
    post: vi.fn(() => Promise.resolve()),
  } as unknown as HttpClient & { postStream: ReturnType<typeof vi.fn> });

const sendPivotQuery = (result: ReturnType<typeof useHttpPivotQueryClient>) =>
  result.pivotQueryClient?.socketBuilder.socket.send('pivot', { queryGuid: 'q1', metadata: [] });

describe('useHttpPivotQueryClient', () => {
  it('keeps one client while the transport, the URL and the authentication stay', () => {
    const auth = new BearerAuthenticator(URL, 't');
    const { result, rerender } = renderHook((props) => useHttpPivotQueryClient(props), {
      initialProps: { transport: 'http' as const, url: URL, auth },
    });
    const first = result.current.pivotQueryClient;

    rerender({ transport: 'http', url: URL, auth });

    expect(first).toBeDefined();
    expect(result.current.pivotQueryClient).toBe(first);

    rerender({ transport: 'http', url: URL, auth: new BearerAuthenticator(URL, 't') });

    expect(result.current.pivotQueryClient).toBeDefined();
    expect(result.current.pivotQueryClient).not.toBe(first);
  });

  it('makes no client unless pivot data loads over HTTP on a connection', () => {
    const auth = new BearerAuthenticator(URL, 't');
    const websocket = renderHook(() =>
      useHttpPivotQueryClient({ transport: 'websocket', url: URL, auth }),
    );
    const unset = renderHook(() =>
      useHttpPivotQueryClient({ transport: undefined, url: URL, auth }),
    );
    const notConnected = renderHook(() =>
      useHttpPivotQueryClient({ transport: 'http', url: undefined, auth: undefined }),
    );

    expect(websocket.result.current.pivotQueryClient).toBeUndefined();
    expect(unset.result.current.pivotQueryClient).toBeUndefined();
    expect(notConnected.result.current.pivotQueryClient).toBeUndefined();
  });

  it('sends each query through the HTTP client set last', async () => {
    const auth = new BearerAuthenticator(URL, 't');
    const { result } = renderHook(() =>
      useHttpPivotQueryClient({ transport: 'http', url: URL, auth }),
    );
    const first = fakeHttpClient();
    const second = fakeHttpClient();

    result.current.setHttpClient(first);
    sendPivotQuery(result.current);
    await vi.waitFor(() => expect(first.postStream).toHaveBeenCalledTimes(1));

    result.current.setHttpClient(second);
    sendPivotQuery(result.current);
    await vi.waitFor(() => expect(second.postStream).toHaveBeenCalledTimes(1));
    expect(first.postStream).toHaveBeenCalledTimes(1);
  });

  it('fails a query sent before any HTTP client was set', async () => {
    const auth = new BearerAuthenticator(URL, 't');
    const { result } = renderHook(() =>
      useHttpPivotQueryClient({ transport: 'http', url: URL, auth }),
    );
    const errors: unknown[] = [];
    const socket = result.current.pivotQueryClient?.socketBuilder.socket;
    socket?.onMessage('error', 'q1', (_type, data) => errors.push(data));

    sendPivotQuery(result.current);

    await vi.waitFor(() =>
      expect(errors).toEqual([
        { error: new Error('The pivot query has no HTTP client to go through.') },
      ]),
    );
  });
});
