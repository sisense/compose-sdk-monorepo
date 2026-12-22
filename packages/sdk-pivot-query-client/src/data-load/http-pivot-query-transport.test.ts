import { BearerAuthenticator, HttpClient } from '@sisense/sdk-rest-client';
import { afterEach, beforeEach, describe, expect, it, type Mock, vi } from 'vitest';

import { MessageType } from './constants.js';
import {
  createHttpPivotQueryTransport,
  ENDED_WITHOUT_DATA_MESSAGE,
  ENDPOINT_NOT_FOUND_MESSAGE,
  PIVOT_CANCEL_ENDPOINT,
  PIVOT_QUERY_ENDPOINT,
} from './http-pivot-query-transport.js';
import type { PivotQueryMessage } from './types.js';

const BASE_URL = 'https://sisense.example/tenant-1/';
const REQUEST = { queryGuid: 'client-guid', metadata: [] };

/** A streamed NDJSON response whose chunks the test pushes. */
function streamResponse(init: { status?: number; headers?: Record<string, string> } = {}) {
  let controller!: ReadableStreamDefaultController<Uint8Array>;
  let canceled = false;
  const body = new ReadableStream<Uint8Array>({
    start(c) {
      controller = c;
    },
    cancel() {
      canceled = true;
    },
  });
  const encoder = new TextEncoder();
  return {
    response: new Response(body, {
      status: init.status ?? 200,
      headers: { 'content-type': 'application/x-ndjson', ...init.headers },
    }),
    push: (...events: unknown[]) =>
      controller.enqueue(
        encoder.encode(events.map((event) => `${JSON.stringify(event)}\n`).join('')),
      ),
    pushRaw: (text: string) => controller.enqueue(encoder.encode(text)),
    pushBytes: (bytes: Uint8Array) => controller.enqueue(bytes),
    close: () => controller.close(),
    fail: (error: Error) => controller.error(error),
    isCanceled: () => canceled,
  };
}

function jsonResponse(status: number, body: unknown, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', ...headers },
  });
}

function fullStream(events: unknown[]) {
  const stream = streamResponse();
  stream.push(...events);
  stream.close();
  return stream.response;
}

/** As fetch does: once the request is aborted, reading its body rejects. */
function abortable(response: Response, signal?: AbortSignal | null): Response {
  if (!signal || !response.body) return response;
  const reader = response.body.getReader();
  const aborted = new Promise<never>((_, reject) => {
    const fail = () => reject(new DOMException('The operation was aborted.', 'AbortError'));
    if (signal.aborted) fail();
    else signal.addEventListener('abort', fail, { once: true });
  });
  aborted.catch(() => {});
  const body = new ReadableStream<Uint8Array>({
    async pull(controller) {
      const { value, done } = await Promise.race([reader.read(), aborted]);
      if (done) controller.close();
      else controller.enqueue(value);
    },
    cancel(reason) {
      return reader.cancel(reason);
    },
  });
  return new Response(body, { status: response.status, headers: response.headers });
}

const accepted = (queryGuid = 'server-guid') => ({ type: 'accepted', queryGuid, version: 1 });
const finish = { type: 'finish', data: '' };
const restarting = { type: 'error', data: { error: { message: 'restarting', retryable: true } } };

type Reply = Response | Error | (() => Response | Promise<Response>);

let fetchMock: Mock<(input: RequestInfo | URL, init?: RequestInit) => Promise<Response>>;

function setup(replies: Reply[]) {
  // the script is the caller's: read it in order without changing it
  const script = replies[Symbol.iterator]();
  fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    if (String(input).includes(PIVOT_CANCEL_ENDPOINT)) return jsonResponse(202, {});
    const next = script.next().value;
    if (!next) throw new Error('unexpected fetch');
    if (next instanceof Error) throw next;
    const response = typeof next === 'function' ? await next() : next;
    return abortable(response, init?.signal);
  });
  vi.stubGlobal('fetch', fetchMock);
  const onError = vi.fn();
  const httpClient = new HttpClient(
    BASE_URL,
    new BearerAuthenticator(BASE_URL, 'token-1'),
    'test',
    {},
    { onError },
  );
  const transport = createHttpPivotQueryTransport(httpClient, { retryDelayMs: 1 });
  const messages: PivotQueryMessage[] = [];
  const controller = new AbortController();
  const run = (onMessage: (message: PivotQueryMessage) => void = (m) => messages.push(m)) =>
    transport.runQuery(REQUEST, { onMessage, signal: controller.signal });
  const queryCalls = () =>
    fetchMock.mock.calls.filter(([url]) => String(url).includes(PIVOT_QUERY_ENDPOINT));
  const cancelCalls = () =>
    fetchMock.mock.calls.filter(([url]) => String(url).includes(PIVOT_CANCEL_ENDPOINT));
  const canceledGuids = () => cancelCalls().map(([, init]) => JSON.parse(String(init?.body)));
  return { onError, messages, controller, run, queryCalls, cancelCalls, canceledGuids };
}

const tick = () => new Promise((resolve) => setTimeout(resolve, 5));

describe('createHttpPivotQueryTransport', () => {
  beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('posts the query through the HTTP client and relays the pivot events', async () => {
    const t = setup([
      fullStream([
        accepted(),
        { type: 'ping' },
        { type: 'headers', data: { h: 1 } },
        { type: 'data', data: { d: 2 } },
        { type: 'someFutureEvent', data: {} },
        finish,
      ]),
    ]);
    await t.run();

    const [[url, init]] = t.queryCalls();
    // the route literally, so a typo in the constant fails here
    expect(url).toBe(`${BASE_URL}api/v1/pivot2/query?trc=test`);
    expect(init?.method).toBe('POST');
    expect(JSON.parse(String(init?.body))).toEqual(REQUEST);
    expect(init?.headers).toEqual({
      Accept: 'application/x-ndjson',
      'Content-Type': 'application/json;charset=UTF-8',
      Authorization: 'Bearer token-1',
    });
    expect(t.messages).toEqual([
      { type: 'headers', data: { h: 1 } },
      { type: 'data', data: { d: 2 } },
      finish,
    ]);
    expect(t.onError).not.toHaveBeenCalled();
  });

  it('relays every event type the pivot data load service listens to, in order', async () => {
    const events = Object.values(MessageType).map((type, index) => ({ type, data: { index } }));
    const ordered = [...events.filter((e) => e.type !== 'finish'), finish];
    const t = setup([fullStream([accepted(), ...ordered])]);
    await t.run();
    expect(t.messages).toEqual(ordered);
  });

  it('stops reading at finish and releases the response, even if the server keeps it open', async () => {
    const stream = streamResponse();
    const t = setup([stream.response]);
    const done = t.run();
    stream.push(accepted(), { type: 'headers', data: {} }, finish);
    await done;
    expect(t.messages.map((m) => m.type)).toEqual(['headers', 'finish']);
    await vi.waitFor(() => expect(stream.isCanceled()).toBe(true));
  });

  it('relays many lines of one chunk and a line spread over many chunks', async () => {
    const stream = streamResponse();
    const t = setup([stream.response]);
    const done = t.run();
    const wide = { type: 'data', data: { cells: 'Київ'.repeat(5000) } };
    stream.pushRaw(`${JSON.stringify(accepted())}\n{"type":"headers","data":{}}\n`);
    const text = `${JSON.stringify(wide)}\n${JSON.stringify(finish)}\n`;
    for (let i = 0; i < text.length; i += 1000) stream.pushRaw(text.slice(i, i + 1000));
    stream.close();
    await done;
    expect(t.messages).toEqual([{ type: 'headers', data: {} }, wide, finish]);
  });

  it('relays events split across chunks and lines split mid-way', async () => {
    const stream = streamResponse();
    const t = setup([stream.response]);
    const done = t.run();
    const text = [accepted(), { type: 'headers', data: { a: 'x'.repeat(50) } }, finish]
      .map((event) => `${JSON.stringify(event)}\n`)
      .join('');
    for (let i = 0; i < text.length; i += 7) stream.pushRaw(text.slice(i, i + 7));
    stream.close();
    await done;
    expect(t.messages.map((m) => m.type)).toEqual(['headers', 'finish']);
  });

  it('relays multi-byte text split across chunks unchanged', async () => {
    const stream = streamResponse();
    const t = setup([stream.response]);
    const done = t.run();
    const bytes = new TextEncoder().encode(
      [accepted(), { type: 'headers', data: { member: 'Київ 東京 €' } }, finish]
        .map((event) => `${JSON.stringify(event)}\n`)
        .join(''),
    );
    // one byte per chunk: every multi-byte character is cut
    for (const byte of bytes) stream.pushBytes(new Uint8Array([byte]));
    stream.close();
    await done;
    expect(t.messages[0]).toEqual({ type: 'headers', data: { member: 'Київ 東京 €' } });
  });

  it('retries a connection that breaks after accepted, before any event, and cancels the first query', async () => {
    const stream = streamResponse();
    const t = setup([stream.response, fullStream([accepted('g2'), finish])]);
    const done = t.run();
    stream.push(accepted('g-broken'));
    await tick();
    stream.fail(new TypeError('network error'));
    await done;
    expect(t.queryCalls()).toHaveLength(2);
    expect(t.messages).toEqual([finish]);
    expect(t.canceledGuids()).toEqual([{ queryGuid: 'g-broken' }]);
  });

  it('relays an error and the finish after it, without retrying or canceling', async () => {
    const error = { type: 'error', data: { error: { message: 'bad jaql' } } };
    const t = setup([fullStream([accepted(), error, finish])]);
    await t.run();
    expect(t.messages).toEqual([error, finish]);
    expect(t.queryCalls()).toHaveLength(1);
    expect(t.cancelCalls()).toHaveLength(0);
  });

  it('retries once when the stream ends without finish or error before any event', async () => {
    const t = setup([
      fullStream([accepted('g-first')]),
      fullStream([accepted('g2'), { type: 'headers', data: {} }, finish]),
    ]);
    await t.run();
    expect(t.queryCalls()).toHaveLength(2);
    expect(t.messages.map((m) => m.type)).toEqual(['headers', 'finish']);
    // the first query is canceled on the server before the retry
    expect(t.canceledGuids()).toEqual([{ queryGuid: 'g-first' }]);
  });

  it('retries once when the connection fails, then gives up and reports it once', async () => {
    const t = setup([new TypeError('Failed to fetch'), new TypeError('Failed to fetch')]);
    await expect(t.run()).rejects.toThrow(/Network error/);
    expect(t.queryCalls()).toHaveLength(2);
    expect(t.messages).toEqual([]);
    expect(t.onError).toHaveBeenCalledTimes(1);
    expect(t.onError.mock.calls[0][0]).toMatchObject({ kind: 'network' });
  });

  it('does not retry once events reached the pivot client: a rerun would repeat them', async () => {
    const stream = streamResponse();
    const t = setup([stream.response]);
    const done = t.run();
    stream.push(accepted(), { type: 'headers', data: {} });
    stream.close();
    await expect(done).rejects.toThrow(ENDED_WITHOUT_DATA_MESSAGE);
    expect(t.queryCalls()).toHaveLength(1);
    expect(t.messages.map((m) => m.type)).toEqual(['headers']);
  });

  it('does not retry a stream that broke after events', async () => {
    const stream = streamResponse();
    const t = setup([stream.response]);
    const done = t.run();
    stream.push(accepted(), { type: 'headers', data: {} });
    await tick();
    stream.fail(new TypeError('network error'));
    await expect(done).rejects.toThrow(ENDED_WITHOUT_DATA_MESSAGE);
    expect(t.queryCalls()).toHaveLength(1);
  });

  it('retries a retryable error before any event, without relaying it', async () => {
    const t = setup([
      fullStream([accepted(), restarting, finish]),
      fullStream([accepted('g2'), { type: 'headers', data: {} }, finish]),
    ]);
    await t.run();
    expect(t.queryCalls()).toHaveLength(2);
    expect(t.messages.map((m) => m.type)).toEqual(['headers', 'finish']);
  });

  it('fails with the retryable error when the retry fails the same way', async () => {
    const failing = () => fullStream([accepted(), restarting, finish]);
    const t = setup([failing, failing]);
    await expect(t.run()).rejects.toThrow('restarting');
    expect(t.messages).toEqual([]);
  });

  it('relays a retryable error that comes after events, and does not retry', async () => {
    const t = setup([fullStream([accepted(), { type: 'headers', data: {} }, restarting, finish])]);
    await t.run();
    expect(t.messages.map((m) => m.type)).toEqual(['headers', 'error', 'finish']);
    expect(t.queryCalls()).toHaveLength(1);
  });

  it('ignores pivot events between a retryable error and its finish', async () => {
    const t = setup([
      fullStream([accepted(), restarting, { type: 'headers', data: { n: 1 } }, finish]),
      fullStream([accepted('g2'), { type: 'headers', data: { n: 2 } }, finish]),
    ]);
    await t.run();
    expect(t.messages).toEqual([{ type: 'headers', data: { n: 2 } }, finish]);
  });

  it('retries a 503 after Retry-After, without reporting the first failure', async () => {
    vi.useFakeTimers();
    const t = setup([
      jsonResponse(503, { error: { message: 'busy' } }, { 'retry-after': '2' }),
      fullStream([accepted(), finish]),
    ]);
    const done = t.run();
    await vi.advanceTimersByTimeAsync(1999);
    expect(t.queryCalls()).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(1);
    await done;
    expect(t.queryCalls()).toHaveLength(2);
    expect(t.onError).not.toHaveBeenCalled();
    expect(console.warn).toHaveBeenCalledWith('Retrying the pivot query once (HTTP 503)');
  });

  it('caps Retry-After at 5 s', async () => {
    vi.useFakeTimers();
    const t = setup([
      jsonResponse(503, { error: { message: 'busy' } }, { 'retry-after': '60' }),
      fullStream([accepted(), finish]),
    ]);
    const done = t.run();
    await vi.advanceTimersByTimeAsync(4999);
    expect(t.queryCalls()).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(1);
    await done;
    expect(t.queryCalls()).toHaveLength(2);
  });

  it('retries a 502 (the gateway did not reach the service), not a 504', async () => {
    const t502 = setup([
      new Response('Bad Gateway', { status: 502 }),
      fullStream([accepted(), finish]),
    ]);
    await t502.run();
    expect(t502.queryCalls()).toHaveLength(2);

    const t504 = setup([new Response('Gateway Timeout', { status: 504 })]);
    await expect(t504.run()).rejects.toMatchObject({ httpStatus: 504 });
    expect(t504.queryCalls()).toHaveLength(1);
    expect(t504.onError).toHaveBeenCalledTimes(1);
  });

  it('fails with the 404 after a 404 twice: the instance has no such endpoint', async () => {
    const t = setup([jsonResponse(404, 'api not found'), jsonResponse(404, 'api not found')]);
    await expect(t.run()).rejects.toMatchObject({ httpStatus: 404 });
    expect(t.queryCalls()).toHaveLength(2);
    // only the failure that ended the query is reported
    expect(t.onError).toHaveBeenCalledTimes(1);
    expect(t.onError.mock.calls[0][0]).toMatchObject({ kind: 'client', status: 404 });
  });

  it('runs normally when a 404 was a moment', async () => {
    const t = setup([jsonResponse(404, 'api not found'), fullStream([accepted(), finish])]);
    await t.run();
    expect(t.messages).toEqual([finish]);
    expect(t.onError).not.toHaveBeenCalled();
  });

  it('does not take a 404 after a 503 for a missing endpoint (the service may be restarting)', async () => {
    const t = setup([
      jsonResponse(503, { error: { message: 'restarting' } }, { 'retry-after': '0' }),
      jsonResponse(404, 'api not found'),
    ]);
    const error: unknown = await t.run().catch((thrown: unknown) => thrown);
    expect(error).toBeInstanceOf(Error);
    expect(error).toMatchObject({ message: ENDPOINT_NOT_FOUND_MESSAGE });
    expect(error).not.toHaveProperty('httpStatus');
  });

  it('fails on a 403 with its status and the reason of the server, without retrying', async () => {
    const t = setup([
      jsonResponse(403, { error: 'forbidden', error_description: 'endpoint not permitted' }),
    ]);
    await expect(t.run()).rejects.toMatchObject({
      httpStatus: 403,
      serverMessage: 'endpoint not permitted',
    });
    expect(t.queryCalls()).toHaveLength(1);
    expect(t.onError).toHaveBeenCalledTimes(1);
    expect(t.onError.mock.calls[0][0]).toMatchObject({ kind: 'forbidden', status: 403 });
  });

  it('fails on a 401 without retrying', async () => {
    const t = setup([new Response(null, { status: 401 })]);
    await expect(t.run()).rejects.toMatchObject({ httpStatus: 401 });
    expect(t.queryCalls()).toHaveLength(1);
    expect(t.onError.mock.calls[0][0]).toMatchObject({ kind: 'unauthorized' });
  });

  it('fails on a 400 with the reason of the server, without retrying', async () => {
    const t = setup([jsonResponse(400, { error: { message: 'widget property is mandatory' } })]);
    await expect(t.run()).rejects.toMatchObject({
      httpStatus: 400,
      serverMessage: 'widget property is mandatory',
    });
    expect(t.queryCalls()).toHaveLength(1);
  });

  it('reports nothing for a query canceled before its 404 came', async () => {
    let release!: (response: Response) => void;
    const pending = () =>
      new Promise<Response>((resolve) => {
        release = resolve;
      });
    // the first 404 is retried; the cancel comes while the second (the last) is pending
    const t = setup([jsonResponse(404, 'api not found'), pending]);
    const done = t.run();
    await vi.waitFor(() => expect(t.queryCalls()).toHaveLength(2));
    t.controller.abort();
    release(jsonResponse(404, 'api not found'));
    await expect(done).resolves.toBeUndefined();
    expect(t.onError).not.toHaveBeenCalled();
  });

  it('reports an ended session even for a canceled query', async () => {
    let release!: (response: Response) => void;
    const pending = () =>
      new Promise<Response>((resolve) => {
        release = resolve;
      });
    const t = setup([pending]);
    const done = t.run();
    await vi.waitFor(() => expect(t.queryCalls()).toHaveLength(1));
    t.controller.abort();
    release(new Response(null, { status: 401 }));
    await expect(done).resolves.toBeUndefined();
    expect(t.onError).toHaveBeenCalledTimes(1);
    expect(t.onError.mock.calls[0][0]).toMatchObject({ kind: 'unauthorized' });
  });

  it('reports an ended session on the cancel request', async () => {
    const stream = streamResponse();
    const t = setup([stream.response]);
    fetchMock.mockImplementation(async (input, init) => {
      if (String(input).includes(PIVOT_CANCEL_ENDPOINT)) return new Response(null, { status: 401 });
      return abortable(stream.response, init?.signal);
    });
    const done = t.run();
    stream.push(accepted('server-guid'));
    await tick();
    t.controller.abort();
    await done;
    await vi.waitFor(() => expect(t.onError).toHaveBeenCalledTimes(1));
    expect(t.onError.mock.calls[0][0]).toMatchObject({ kind: 'unauthorized' });
  });

  it('cancels through POST cancel with the server queryGuid, and delivers nothing after', async () => {
    const stream = streamResponse();
    const t = setup([stream.response]);
    const done = t.run();
    stream.push(accepted('server-guid'), { type: 'headers', data: {} });
    await tick();
    t.controller.abort();
    stream.push({ type: 'data', data: {} });
    await done;

    expect(t.cancelCalls()).toHaveLength(1);
    const [[url, init]] = t.cancelCalls();
    expect(url).toBe(`${BASE_URL}api/v1/pivot2/cancel?trc=test`);
    expect(init?.method).toBe('POST');
    expect(JSON.parse(String(init?.body))).toEqual({ queryGuid: 'server-guid' });
    expect(init?.keepalive).toBe(true);
    expect(t.messages.map((m) => m.type)).toEqual(['headers']);
  });

  it('does not report a failed cancel', async () => {
    const stream = streamResponse();
    const t = setup([stream.response]);
    fetchMock.mockImplementation(async (input, init) => {
      if (String(input).includes(PIVOT_CANCEL_ENDPOINT)) return jsonResponse(500, {});
      return abortable(stream.response, init?.signal);
    });
    const done = t.run();
    stream.push(accepted('server-guid'));
    await tick();
    t.controller.abort();
    await done;
    await vi.waitFor(() => expect(console.warn).toHaveBeenCalled());
    expect(t.cancelCalls()).toHaveLength(1);
    expect(t.onError).not.toHaveBeenCalled();
    // a fixed text and the status only, no server text
    expect(vi.mocked(console.warn).mock.calls).toEqual([
      ['Failed to cancel the pivot query on the server (HTTP 500)'],
    ]);
  });

  it('logs only a fixed text for a cancel that fails without a response', async () => {
    const stream = streamResponse();
    const t = setup([stream.response]);
    fetchMock.mockImplementation(async (input, init) => {
      if (String(input).includes(PIVOT_CANCEL_ENDPOINT)) throw new TypeError('Failed to fetch');
      return abortable(stream.response, init?.signal);
    });
    const done = t.run();
    stream.push(accepted('server-guid'));
    await tick();
    t.controller.abort();
    await done;
    const cancelWarnings = () =>
      vi
        .mocked(console.warn)
        .mock.calls.filter(([text]) => String(text).startsWith('Failed to cancel'));
    await vi.waitFor(() => expect(cancelWarnings()).toHaveLength(1));
    expect(cancelWarnings()).toEqual([['Failed to cancel the pivot query on the server']]);
  });

  it('waits for accepted to cancel a query canceled before it', async () => {
    const stream = streamResponse();
    const t = setup([stream.response]);
    const done = t.run();
    await tick();
    t.controller.abort();
    expect(t.cancelCalls()).toHaveLength(0);
    stream.push(accepted('late-guid'), { type: 'headers', data: {} });
    await done;
    expect(t.canceledGuids()).toEqual([{ queryGuid: 'late-guid' }]);
    expect(t.messages).toEqual([]);
  });

  it('gives up waiting for accepted 10 s after a cancel, and drops the request', async () => {
    vi.useFakeTimers();
    const stream = streamResponse();
    const t = setup([stream.response]);
    const done = t.run();
    await vi.advanceTimersByTimeAsync(1);
    t.controller.abort();
    await vi.advanceTimersByTimeAsync(9998);
    let settled = false;
    void done.then(() => {
      settled = true;
    });
    await vi.advanceTimersByTimeAsync(0);
    expect(settled).toBe(false);
    await vi.advanceTimersByTimeAsync(2);
    await done;
    expect(t.cancelCalls()).toHaveLength(0);
    expect(t.messages).toEqual([]);
  });

  it('fails on an unreadable line, and cancels the query on the server', async () => {
    const stream = streamResponse();
    const t = setup([stream.response]);
    const done = t.run();
    stream.push(accepted('g-bad'));
    stream.pushRaw('not json\n');
    await expect(done).rejects.toThrow('The pivot service sent an unreadable event.');
    expect(t.queryCalls()).toHaveLength(1);
    expect(t.canceledGuids()).toEqual([{ queryGuid: 'g-bad' }]);
  });

  it('treats a JSON line that is not an object as unreadable', async () => {
    const stream = streamResponse();
    const t = setup([stream.response]);
    const done = t.run();
    stream.push(accepted());
    stream.pushRaw('null\n');
    await expect(done).rejects.toThrow('The pivot service sent an unreadable event.');
    expect(t.queryCalls()).toHaveLength(1);
  });

  it('relays a last event that has no trailing newline', async () => {
    const stream = streamResponse();
    const t = setup([stream.response]);
    const done = t.run();
    stream.pushRaw(`${JSON.stringify(accepted())}\n${JSON.stringify(finish)}`);
    stream.close();
    await done;
    expect(t.messages).toEqual([finish]);
    expect(t.queryCalls()).toHaveLength(1);
  });

  it('retries a stream cut off mid-line before any event, and cancels the cut-off query', async () => {
    const stream = streamResponse();
    const t = setup([stream.response, fullStream([accepted('g2'), finish])]);
    const done = t.run();
    stream.pushRaw(`${JSON.stringify(accepted('g-cut'))}\n{"type":"head`);
    stream.close();
    await done;
    expect(t.queryCalls()).toHaveLength(2);
    expect(t.messages).toEqual([finish]);
    expect(t.canceledGuids()).toEqual([{ queryGuid: 'g-cut' }]);
  });

  it('keeps a handler failure apart from a stream failure, and cancels the query', async () => {
    const t = setup([fullStream([accepted('g-h'), { type: 'headers', data: {} }, finish])]);
    await expect(
      t.run(() => {
        throw new Error('handler bug');
      }),
    ).rejects.toThrow('handler bug');
    expect(t.queryCalls()).toHaveLength(1);
    expect(t.canceledGuids()).toEqual([{ queryGuid: 'g-h' }]);
  });

  it('keeps a handler failure on a last line without newline apart from a cut-off line', async () => {
    const stream = streamResponse();
    const t = setup([stream.response]);
    const done = t.run(() => {
      throw new Error('handler bug on the last line');
    });
    // a whole last line with no newline: relayed, and the handler's failure is its own
    stream.pushRaw(
      `${JSON.stringify(accepted('g-last'))}\n${JSON.stringify({ type: 'headers', data: {} })}`,
    );
    stream.close();
    await expect(done).rejects.toThrow('handler bug on the last line');
    // not taken for a cut-off line, which would run the query again
    expect(t.queryCalls()).toHaveLength(1);
  });

  it('sends each query, and its retry, through the HTTP client a getter returns when it starts', async () => {
    const t = setup([
      jsonResponse(503, {}, { 'retry-after': '0' }),
      fullStream([accepted(), finish]),
      fullStream([accepted(), finish]),
    ]);
    const clientFor = (name: string) =>
      new HttpClient(BASE_URL, new BearerAuthenticator(BASE_URL, 'token-1'), 'test', {
        'x-client': name,
      });
    let current = clientFor('first');
    const transport = createHttpPivotQueryTransport(() => current, { retryDelayMs: 1 });
    const run = () =>
      transport.runQuery(REQUEST, { onMessage: () => {}, signal: new AbortController().signal });

    const first = run();
    // replaced while the first query waits for its retry: the retry keeps the first client
    current = clientFor('second');
    await first;
    await run();

    const clients = t
      .queryCalls()
      .map(([, init]) => (init?.headers as Record<string, string>)['x-client']);
    expect(clients).toEqual(['first', 'first', 'second']);
  });

  it('gives up on a line that never ends, without retrying, and cancels the query', async () => {
    const stream = streamResponse();
    const t = setup([stream.response]);
    const httpClient = new HttpClient(
      BASE_URL,
      new BearerAuthenticator(BASE_URL, 'token-1'),
      'test',
    );
    const transport = createHttpPivotQueryTransport(httpClient, {
      retryDelayMs: 1,
      maxLineChars: 100,
    });
    const done = transport.runQuery(REQUEST, {
      onMessage: () => {},
      signal: new AbortController().signal,
    });
    stream.push(accepted('g-long'));
    for (let i = 0; i < 5; i += 1) stream.pushRaw('x'.repeat(30));
    await expect(done).rejects.toThrow('The pivot service sent an unreadable event.');
    expect(t.queryCalls()).toHaveLength(1);
    await vi.waitFor(() => expect(t.canceledGuids()).toEqual([{ queryGuid: 'g-long' }]));
  });

  const runWithLineCap = (pushLines: (stream: ReturnType<typeof streamResponse>) => void) => {
    const stream = streamResponse();
    const t = setup([stream.response]);
    const transport = createHttpPivotQueryTransport(
      new HttpClient(BASE_URL, new BearerAuthenticator(BASE_URL, 'token-1'), 'test'),
      { retryDelayMs: 1, maxLineChars: 100 },
    );
    const messages: string[] = [];
    const done = transport.runQuery(REQUEST, {
      onMessage: (message) => messages.push(message.type),
      signal: new AbortController().signal,
    });
    stream.push(accepted('g-cap'));
    pushLines(stream);
    return { t, done, messages };
  };

  // valid events, so only the length check can refuse them
  const longEvent = JSON.stringify({ type: 'headers', data: 'a'.repeat(100) });

  it('gives up on an over-long line that comes whole with its newline', async () => {
    const { t, done, messages } = runWithLineCap((stream) => stream.pushRaw(`${longEvent}\n`));
    await expect(done).rejects.toThrow('The pivot service sent an unreadable event.');
    expect(messages).toEqual([]);
    expect(t.queryCalls()).toHaveLength(1);
  });

  it('gives up when the chunk with the newline takes a pending line over the limit', async () => {
    const { done, messages } = runWithLineCap((stream) => {
      // each part is under the limit, the line is not
      stream.pushRaw(longEvent.slice(0, 90));
      stream.pushRaw(`${longEvent.slice(90)}\n`);
    });
    await expect(done).rejects.toThrow('The pivot service sent an unreadable event.');
    expect(messages).toEqual([]);
  });

  it("gives up on a last line that the decoder's final flush takes over the limit", async () => {
    const { done } = runWithLineCap((stream) => {
      stream.pushRaw('x'.repeat(100));
      // the first byte of a two-byte character: the final flush turns it into one more character
      stream.pushBytes(new Uint8Array([0xc3]));
      stream.close();
    });
    await expect(done).rejects.toThrow('The pivot service sent an unreadable event.');
  });

  it('keeps a line exactly as long as the limit', async () => {
    const line = JSON.stringify({ type: 'headers', data: 'a'.repeat(72) });
    expect(line).toHaveLength(100);
    const { done, messages } = runWithLineCap((stream) => {
      stream.pushRaw(`${line}\n`);
      stream.push(finish);
      stream.close();
    });
    await done;
    expect(messages).toEqual(['headers', 'finish']);
  });

  it('cuts a long server error text before it goes into the error, and logs none of it', async () => {
    const long = 'y'.repeat(2_000);
    const failing = () =>
      fullStream([
        accepted(),
        { type: 'error', data: { error: { message: long, retryable: true } } },
        finish,
      ]);
    const t = setup([failing, failing]);
    const error: unknown = await t.run().catch((thrown: unknown) => thrown);
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message.length).toBeLessThan(600);
    expect(vi.mocked(console.warn).mock.calls).toEqual([['Retrying the pivot query once']]);
  });

  it('does not send anything for an already canceled query', async () => {
    const t = setup([]);
    t.controller.abort();
    await t.run();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
