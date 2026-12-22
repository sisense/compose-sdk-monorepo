import {
  type HttpClient,
  type HttpErrorEvent,
  isHttpResponseError,
} from '@sisense/sdk-rest-client';

import { asError, ENDED_WITHOUT_DATA_MESSAGE, PIVOT_QUERY_FAILED_MESSAGE } from './as-error.js';
import { MessageType } from './constants.js';
import type {
  JaqlRequest,
  PivotQueryMessage,
  PivotQueryMessageType,
  PivotQueryTransport,
} from './types.js';

/** The pivot query endpoint: an NDJSON stream of the query's events. */
export const PIVOT_QUERY_ENDPOINT = 'api/v1/pivot2/query';

/** Cancels a running query by the `queryGuid` the server named in `accepted`. */
export const PIVOT_CANCEL_ENDPOINT = 'api/v1/pivot2/cancel';

const STREAM_HEADERS = {
  Accept: 'application/x-ndjson',
  'Content-Type': 'application/json;charset=UTF-8',
};

/**
 * The events of the pivot service a pivot query consumes, the ones the data load service listens
 * to; any other type is skipped.
 */
const PIVOT_EVENT_TYPES: ReadonlySet<string> = new Set<string>(Object.values(MessageType));

export { ENDED_WITHOUT_DATA_MESSAGE };

/** The message of a 404 that may be a moment of a restarting service, not an old instance. */
export const ENDPOINT_NOT_FOUND_MESSAGE = 'The pivot data endpoint was not found.';

const UNREADABLE_EVENT_MESSAGE = 'The pivot service sent an unreadable event.';

/** How long a cancel waits for the server's `queryGuid` (the `accepted` event). */
const CANCEL_WAIT_FOR_ACCEPTED_MS = 10_000;

const DEFAULT_RETRY_DELAY_MS = 500;

/**
 * The longest NDJSON line the transport keeps, in characters: far above any pivot event (a whole
 * result is a few megabytes), so only a stream that never ends its line (a broken proxy) hits it.
 */
const MAX_LINE_CHARS = 64 * 1024 * 1024;

/** The longest server text the transport puts into an error message or a log line. */
const MAX_MESSAGE_CHARS = 500;

const truncate = (text: string): string =>
  text.length > MAX_MESSAGE_CHARS ? `${text.slice(0, MAX_MESSAGE_CHARS)}…` : text;
const MAX_RETRY_DELAY_MS = 5_000;

/** Statuses after which the query cannot have started, so it may run again. */
const RETRYABLE_STATUSES: ReadonlySet<number> = new Set([
  // the endpoint's route is gone for a moment while the service restarts
  404,
  // the gateway could not reach the service (not 504: the query may be running already)
  502, 503,
]);

/**
 * Options of {@link createHttpPivotQueryTransport}.
 *
 * @internal
 */
export type HttpPivotQueryTransportOptions = {
  /** The wait before the retry when the server names none, in milliseconds. */
  retryDelayMs?: number;
  /** The longest NDJSON line kept, in characters; for tests. */
  maxLineChars?: number;
};

type AttemptOutcome =
  | { readonly kind: 'done' }
  /** Nothing reached the pivot client yet, so the query can safely run again. */
  | {
      readonly kind: 'retry';
      readonly error: Error;
      readonly delayMs?: number;
      readonly notFound?: boolean;
    };

/** A failure that ends the query at once, without a retry. */
class AttemptFailedError extends Error {}

const isPivotEventType = (type: unknown): type is PivotQueryMessageType =>
  typeof type === 'string' && PIVOT_EVENT_TYPES.has(type);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * Reads one line of the stream.
 *
 * @param line - One NDJSON line.
 * @returns The event, or `undefined` when the line is not a JSON object.
 */
function parseEvent(line: string): Record<string, unknown> | undefined {
  try {
    const event: unknown = JSON.parse(line);
    return isRecord(event) ? event : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Tells whether an `error` event of the endpoint says the query may run again (the service was
 * stopping, or lost its queue).
 *
 * @param data - The event body.
 * @returns Whether the error is retryable.
 */
function isRetryableErrorEvent(data: unknown): boolean {
  return isRecord(data) && isRecord(data.error) && data.error.retryable === true;
}

/**
 * Returns the text of a retryable `error` event of the endpoint, whose `error` is an object (see
 * {@link isRetryableErrorEvent}).
 *
 * @param data - The event body.
 * @returns The text.
 */
function errorEventMessage(data: unknown): string {
  const error = isRecord(data) ? data.error : undefined;
  if (isRecord(error) && typeof error.message === 'string' && error.message) {
    return truncate(error.message);
  }
  return PIVOT_QUERY_FAILED_MESSAGE;
}

/**
 * Waits, or stops waiting when the signal aborts.
 *
 * @param ms - The wait in milliseconds.
 * @param signal - Stops the wait.
 * @returns A promise that resolves after the wait or on abort.
 */
function delay(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        resolve();
      },
      { once: true },
    );
  });
}

/**
 * Whether a failure of the first attempt would be retried, so it is not reported: only the
 * failure that ends the query is.
 *
 * @param event - The failure.
 * @returns Whether to keep it from the `onError` listener.
 */
const isRetriedFailure = (event: HttpErrorEvent): boolean =>
  event.kind === 'network' || (event.status !== undefined && RETRYABLE_STATUSES.has(event.status));

/**
 * Creates the transport that loads pivot queries over HTTP from the pivot service's query
 * endpoint, through the application's HTTP client, instead of over a WebSocket.
 *
 * One query is one streamed `POST api/v1/pivot2/query`:
 * - The events reach the pivot client in order; `accepted`, `ping` and unknown types are skipped.
 *   The server always ends with `finish`, after an `error` too.
 * - A failed connection, a 404, 502 or 503, a retryable `error` event, or a stream that ends
 *   without `finish` or `error` is tried once more, but only while no event has reached the pivot
 *   client: a second run would hand it the same events twice. A 404 on both attempts means the
 *   instance has no such endpoint; the query fails with that error (`httpStatus` 404).
 * - Cancel (`signal`) sends `POST api/v1/pivot2/cancel` with the server's `queryGuid` from
 *   `accepted`, because closing the connection does not reach the service through the gateways.
 *   A cancel before `accepted` waits for it, up to 10 seconds. An attempt that ends without
 *   `finish` or `error` after `accepted` is canceled the same way, so it does not run on.
 * - Only the failure that ends the query reaches the client's `onError` listener, and none of a
 *   canceled query or of its cancel, except a 401: an ended session concerns every request.
 *
 * @param httpClient - The HTTP client of the application, or a function that returns the one to
 *   use now: each query, its retry and its cancel go through the client it returns when the query
 *   starts, so the transport can outlive the HTTP clients of an application that is rebuilt.
 * @param options - How the transport retries.
 * @returns The transport.
 * @internal
 */
export function createHttpPivotQueryTransport(
  httpClient: HttpClient | (() => HttpClient),
  options: HttpPivotQueryTransportOptions = {},
): PivotQueryTransport {
  const { retryDelayMs = DEFAULT_RETRY_DELAY_MS, maxLineChars = MAX_LINE_CHARS } = options;
  const getHttpClient = typeof httpClient === 'function' ? httpClient : () => httpClient;

  const sendCancel = (client: HttpClient, queryGuid: string) => {
    client
      .post(PIVOT_CANCEL_ENDPOINT, { queryGuid }, { keepalive: true }, undefined, {
        // a failed cancel is not the user's concern, but an ended session is
        skipErrorNotification: (event) => event.kind !== 'unauthorized',
      })
      .catch((error: unknown) => {
        // The server's deadlines end the query anyway. A fixed text and the status only: a
        // server error text may carry user data
        console.warn(
          isHttpResponseError(error)
            ? `Failed to cancel the pivot query on the server (HTTP ${error.httpStatus})`
            : 'Failed to cancel the pivot query on the server',
        );
      });
  };

  /**
   * Runs one attempt of a query.
   *
   * @param client - The HTTP client of the query.
   * @param request - The query.
   * @param onMessage - Receives the events.
   * @param signal - Cancels the query.
   * @param previous - The outcome of the first attempt, for the second one.
   * @returns Whether the query is over or may run again.
   */
  async function attempt(
    client: HttpClient,
    request: JaqlRequest & { queryGuid: string },
    onMessage: (message: PivotQueryMessage) => void,
    signal: AbortSignal,
    previous: AttemptOutcome | undefined,
  ): Promise<AttemptOutcome> {
    if (signal.aborted) return { kind: 'done' };
    const connection = new AbortController();
    let serverQueryGuid: string | undefined;
    let cancelWaitTimer: ReturnType<typeof setTimeout> | undefined;
    let delivered = false;
    // the server ended this query (`finish`, or the `error` before it): nothing to cancel
    let endedByServer = false;
    let canceled = false;

    const cancelOnServer = () => {
      if (serverQueryGuid && !canceled) {
        canceled = true;
        sendCancel(client, serverQueryGuid);
      }
    };
    const onAbort = () => {
      if (serverQueryGuid) {
        cancelOnServer();
        connection.abort();
      } else {
        // keep reading until `accepted` names the query, but not forever
        cancelWaitTimer = setTimeout(() => connection.abort(), CANCEL_WAIT_FOR_ACCEPTED_MS);
      }
    };
    signal.addEventListener('abort', onAbort, { once: true });

    try {
      let body: ReadableStream<Uint8Array>;
      try {
        body = await client.postStream(
          PIVOT_QUERY_ENDPOINT,
          request,
          { headers: { ...STREAM_HEADERS } },
          connection.signal,
          {
            // only the failure that ends the query is reported, and none of a canceled one,
            // except an ended session, which is about every request and not this query
            skipErrorNotification: (event) =>
              event.kind !== 'unauthorized' &&
              (signal.aborted || (!previous && isRetriedFailure(event))),
          },
        );
      } catch (error) {
        if (signal.aborted) return { kind: 'done' };
        if (!isHttpResponseError(error)) {
          // the request did not reach the server, or its answer did not reach us
          return { kind: 'retry', error: asError(error) };
        }
        const { httpStatus } = error;
        if (httpStatus === 404) {
          // a 404 on both attempts says the instance has no such endpoint
          if (previous?.kind === 'retry' && previous.notFound) throw error;
          // after another failure the service may be restarting: not a sign of an old instance
          return previous
            ? { kind: 'retry', error: new Error(ENDPOINT_NOT_FOUND_MESSAGE) }
            : { kind: 'retry', error, notFound: true };
        }
        if (RETRYABLE_STATUSES.has(httpStatus)) {
          return { kind: 'retry', error, delayMs: error.retryAfterMs };
        }
        throw error;
      }

      const reader = body.getReader();
      const decoder = new TextDecoder();
      // The text after the last newline, in the pieces it came in: joined only once its line is
      // whole, so a line of many megabytes is not copied and searched again for every chunk
      let pending: string[] = [];
      let pendingChars = 0;
      let finished = false;
      let errored = false;
      let retryableError: string | undefined;
      let truncated = false;

      const handleEvent = (event: Record<string, unknown>) => {
        if (event.type === 'accepted') {
          if (typeof event.queryGuid === 'string') serverQueryGuid = event.queryGuid;
          if (signal.aborted && serverQueryGuid) {
            clearTimeout(cancelWaitTimer);
            cancelOnServer();
            connection.abort();
          }
          return;
        }
        const { type, data } = event;
        if (!isPivotEventType(type) || signal.aborted) return;
        if (retryableError !== undefined) {
          // after a retryable error only its `finish` is expected; it is not delivered
          if (type === MessageType.FINISH) {
            finished = true;
            endedByServer = true;
          }
          return;
        }
        if (type === MessageType.ERROR && !delivered && isRetryableErrorEvent(data)) {
          // e.g. the serving instance stops: nothing reached the pivot client, so run it again
          retryableError = errorEventMessage(data);
          endedByServer = true;
          return;
        }
        if (type === MessageType.ERROR) {
          errored = true;
          endedByServer = true;
        }
        if (type === MessageType.FINISH) {
          finished = true;
          endedByServer = true;
        }
        delivered = true;
        try {
          onMessage({ type, data });
        } catch (error) {
          // the pivot client's handlers run inside onMessage: their failure is not the stream's
          throw new AttemptFailedError(asError(error).message);
        }
      };

      const handleLine = (line: string) => {
        if (!line.trim() || finished) return;
        const event = parseEvent(line);
        if (!event) throw new AttemptFailedError(UNREADABLE_EVENT_MESSAGE);
        handleEvent(event);
      };

      try {
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          // A newline never falls inside a multi-byte character, and the decoder keeps a cut one
          // for the next chunk
          const text = decoder.decode(value, { stream: true });
          let start = 0;
          let newline = text.indexOf('\n');
          while (newline !== -1) {
            // a whole line can come in one chunk, with its newline: check it before joining
            if (pendingChars + newline - start > maxLineChars) {
              throw new AttemptFailedError(UNREADABLE_EVENT_MESSAGE);
            }
            handleLine(pending.join('') + text.slice(start, newline));
            pending = [];
            pendingChars = 0;
            start = newline + 1;
            newline = text.indexOf('\n', start);
          }
          if (start < text.length) {
            pending.push(text.slice(start));
            pendingChars += text.length - start;
            if (pendingChars > maxLineChars) throw new AttemptFailedError(UNREADABLE_EVENT_MESSAGE);
          }
          if (finished) break;
        }
        if (!finished) {
          const rest = pending.join('') + decoder.decode();
          if (rest.length > maxLineChars) throw new AttemptFailedError(UNREADABLE_EVENT_MESSAGE);
          const tail = rest.trim();
          if (tail) {
            // the last line has no newline: whole, or cut off by a proxy that closed early
            const event = parseEvent(tail);
            if (event) handleEvent(event);
            else truncated = true;
          }
        }
      } catch (error) {
        if (error instanceof AttemptFailedError) throw error;
        if (signal.aborted) return { kind: 'done' };
        // the connection broke mid-stream
        if (!delivered) return { kind: 'retry', error: asError(error) };
        throw new AttemptFailedError(ENDED_WITHOUT_DATA_MESSAGE);
      } finally {
        reader.cancel().catch(() => {
          // the stream is over either way
        });
      }

      if (signal.aborted) return { kind: 'done' };
      if (retryableError !== undefined) {
        return { kind: 'retry', error: new Error(retryableError) };
      }
      if (finished || errored) return { kind: 'done' };
      if (!delivered) {
        return {
          kind: 'retry',
          error: new Error(
            truncated ? 'The pivot stream was cut off.' : ENDED_WITHOUT_DATA_MESSAGE,
          ),
        };
      }
      throw new AttemptFailedError(ENDED_WITHOUT_DATA_MESSAGE);
    } finally {
      signal.removeEventListener('abort', onAbort);
      clearTimeout(cancelWaitTimer);
      // ended without `finish` or `error` after `accepted` (broken, cut off, unreadable, a handler
      // failure): the server would run it on, as closing the connection does not reach it
      if (!endedByServer && !signal.aborted) cancelOnServer();
    }
  }

  return {
    async runQuery(request, { onMessage, signal }) {
      try {
        const client = getHttpClient();
        let outcome = await attempt(client, request, onMessage, signal, undefined);
        if (outcome.kind === 'retry' && !signal.aborted) {
          // a fixed text and the status only: a server error text may carry user data
          const { error } = outcome;
          console.warn(
            isHttpResponseError(error)
              ? `Retrying the pivot query once (HTTP ${error.httpStatus})`
              : 'Retrying the pivot query once',
          );
          await delay(Math.min(outcome.delayMs ?? retryDelayMs, MAX_RETRY_DELAY_MS), signal);
          if (signal.aborted) return;
          outcome = await attempt(client, request, onMessage, signal, outcome);
        }
        if (outcome.kind === 'retry' && !signal.aborted) throw outcome.error;
      } catch (error) {
        // nothing to report for a query that was canceled meanwhile (e.g. a late 404)
        if (signal.aborted) return;
        throw error;
      }
    },
  };
}
