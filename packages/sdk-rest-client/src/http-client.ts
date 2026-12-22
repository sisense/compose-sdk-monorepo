/// <reference lib="dom" />
import { normalizeUrl } from '@sisense/sdk-common';

import { isFusionAuthenticator } from './fusion-authenticator.js';
import { addQueryParamsToUrl, appendHeaders, validateUrl } from './helpers.js';
import type {
  HttpClientOptions,
  HttpErrorEvent,
  HttpErrorListener,
  HttpRequestContext,
} from './http-error-event.js';
import { getErrorInterceptor, getResponseInterceptor } from './interceptors.js';
import type { Authenticator } from './interfaces.js';
import { isSsoAuthenticator } from './sso-authenticator.js';
import { TranslatableError } from './translation/translatable-error.js';

/** Per-request options of `HttpClient`. */
export interface HttpClientRequestConfig {
  skipTrackingParam?: boolean;
  nonJSONBody?: boolean;
  returnBlob?: boolean;
  /**
   * Suppresses the `onError` notification hook for this request: `true` for every failure, or a
   * function that returns `true` for the failures to suppress. The error still throws.
   */
  skipErrorNotification?: boolean | ((event: HttpErrorEvent) => boolean);
}

/**
 * HTTP client for one Sisense instance. `login()` authenticates; a request does not start
 * authentication, but waits for one already in progress. Each request carries the
 * authenticator's headers, the custom headers and the `trc` tracking query parameter.
 *
 * A request URL outside the instance's origin throws before it is sent. A redirect that `fetch`
 * follows is not checked.
 */
export class HttpClient {
  readonly auth: Authenticator;

  readonly url: string;

  readonly env: string;

  readonly customHeaders: Record<string, string>;

  /** Holds the optional behavior configured for this client, such as the `onError` listener. */
  readonly options: HttpClientOptions;

  /**
   * Creates an `HttpClient`.
   * @param url - Base URL of the Sisense instance.
   * @param auth - Authenticator used to authenticate and sign requests.
   * @param env - Environment identifier sent as the `trc` tracking query param.
   * @param customHeaders - Extra headers appended to every request. Defaults to none.
   * @param options - Optional behavior for this client, such as the `onError` listener.
   */
  constructor(
    url: string,
    auth: Authenticator,
    env: string,
    customHeaders: Record<string, string> = {},
    options: HttpClientOptions = {},
  ) {
    this.url = normalizeUrl(url);
    this.auth = auth;
    this.env = env;
    this.customHeaders = customHeaders;
    this.options = options;
  }

  login() {
    return this.auth.authenticate();
  }

  async call<T>(
    url: string,
    config: RequestInit,
    requestConfig?: HttpClientRequestConfig,
  ): Promise<T | undefined> {
    const response = await this.send(url, config, requestConfig);
    if (
      response.status === 204 || // No content
      response.status === 304 // Not modified
    ) {
      return;
    }

    return (
      requestConfig?.returnBlob
        ? response.blob()
        : response.json().catch((e) => {
            // some of APIs in Sisense returns 200 with empty body - so it's not possible
            // to understand definitely is it empty or not until you will try to parse it
            if (!e?.message?.includes?.('Unexpected end of JSON input')) {
              throw e;
            }
          })
    ) as T;
  }

  /**
   * Returns the `onError` listener of one request, as its `skipErrorNotification` allows.
   *
   * @param skip - The `skipErrorNotification` of the request.
   * @returns The listener, or `undefined` when every failure is suppressed.
   */
  private getErrorListener(
    skip: HttpClientRequestConfig['skipErrorNotification'],
  ): HttpErrorListener | undefined {
    const { onError } = this.options;
    if (skip === true || !onError) return undefined;
    if (typeof skip !== 'function') return onError;
    return (event) => {
      if (!skip(event)) onError(event);
    };
  }

  /**
   * Sends one request with the authentication, the custom headers and the tracking param, and
   * passes the response through the interceptors.
   *
   * @param url - The full request URL.
   * @param config - The request.
   * @param requestConfig - How the request is sent.
   * @returns The response the interceptors let through.
   */
  private async send(
    url: string,
    config: RequestInit,
    requestConfig?: HttpClientRequestConfig,
  ): Promise<Response> {
    if (this.auth.isAuthenticating()) {
      await this.auth.authenticated();
    }

    config.headers = config.headers || {};

    if (isSsoAuthenticator(this.auth) || isFusionAuthenticator(this.auth)) {
      // allows cookies to be sent — required for SSO session cookies and for
      // FusionAuth so the Fusion session cookie is included alongside the
      // X-Xsrf-Token header (without it the server rejects the request with 401).
      config.credentials = 'include';
    }

    this.auth.applyHeaders(config.headers);
    appendHeaders(config.headers, this.customHeaders);

    const fetchUrl = requestConfig?.skipTrackingParam
      ? url
      : addQueryParamsToUrl(url, {
          trc: this.env,
        });

    validateUrl(fetchUrl, this.url);

    const context: HttpRequestContext = {
      url: fetchUrl,
      method: config.method ?? 'GET',
      onError: this.getErrorListener(requestConfig?.skipErrorNotification),
    };

    return fetch(fetchUrl, config)
      .then(getResponseInterceptor(this.auth, context))
      .catch(getErrorInterceptor(this.auth, context));
  }

  /**
   * Sends `data` as a JSON `POST` and returns the response body as a stream, to read a response
   * as it arrives. The request goes through the same authentication, headers and interceptors as
   * the others.
   *
   * Any status other than 2xx throws, 401 included, which SSO and Fusion authentication
   * otherwise let through while they authenticate again. The error carries the status
   * (`httpStatus`); for a failure the interceptors report, also the reason the server gave
   * (`serverMessage`) and `Retry-After` (`retryAfterMs`). A 401 that SSO or Fusion
   * authentication let through, or a 2xx without a body, carries only the status.
   *
   * @param endpoint - The endpoint, relative to the client's URL.
   * @param data - The request body, JSON-encoded.
   * @param options - Request options, which override the defaults (`headers` replaces them).
   * @param abortSignal - Aborts the request and the reading of its body.
   * @param config - How the request is sent.
   * @returns The response body.
   * @internal
   */
  async postStream(
    endpoint: string,
    data: unknown,
    options: RequestInit = {},
    abortSignal?: AbortSignal,
    config?: HttpClientRequestConfig,
  ): Promise<ReadableStream<Uint8Array>> {
    const response = await this.send(
      this.url + endpoint,
      {
        method: 'POST',
        body: JSON.stringify(data),
        headers: {
          Accept: 'application/json, text/plain, */*',
          'Content-Type': 'application/json;charset=UTF-8',
        },
        signal: abortSignal,
        ...options,
      },
      config,
    );
    // a 401 the authenticator let through, or a 2xx without a body (204)
    if (!response.ok || !response.body) {
      throw new TranslatableError(
        'errors.responseError',
        { status: response.status.toString(), context: 'onlyStatus' },
        { httpStatus: response.status },
      );
    }
    return response.body;
  }

  /**
   * Sends `data` as the request body, JSON-encoded unless `config.nonJSONBody` says otherwise.
   *
   * @param method - The HTTP method.
   * @param endpoint - The endpoint, relative to the client's URL.
   * @param data - The request body.
   * @param options - Request options, which override the defaults.
   * @param abortSignal - Aborts the request.
   * @param config - How the request is sent and its response read.
   * @returns The response body.
   */
  private sendWithBody<T>(
    method: 'POST' | 'PATCH' | 'PUT',
    endpoint: string,
    data: unknown,
    options: RequestInit,
    abortSignal?: AbortSignal,
    config?: HttpClientRequestConfig,
  ): Promise<T | undefined> {
    const request = {
      method,
      body: (config?.nonJSONBody ? data : JSON.stringify(data)) as BodyInit,
      headers: {
        Accept: 'application/json, text/plain, */*',
        'Content-Type': 'application/json;charset=UTF-8',
      },
      signal: abortSignal,
      ...options,
    };

    return this.call<T>(this.url + endpoint, request, config);
  }

  post<T = unknown>(
    endpoint: string,
    data: unknown,
    options: RequestInit = {},
    abortSignal?: AbortSignal,
    config?: HttpClientRequestConfig,
  ): Promise<T | undefined> {
    return this.sendWithBody<T>('POST', endpoint, data, options, abortSignal, config);
  }

  patch<T = unknown>(
    endpoint: string,
    data: unknown,
    options: RequestInit = {},
    abortSignal?: AbortSignal,
    config?: HttpClientRequestConfig,
  ): Promise<T | undefined> {
    return this.sendWithBody<T>('PATCH', endpoint, data, options, abortSignal, config);
  }

  put<T = unknown>(
    endpoint: string,
    data: unknown,
    options: RequestInit = {},
    abortSignal?: AbortSignal,
    config?: HttpClientRequestConfig,
  ): Promise<T | undefined> {
    return this.sendWithBody<T>('PUT', endpoint, data, options, abortSignal, config);
  }

  get<T = unknown>(
    endpoint: string,
    request: RequestInit = {},
    config?: HttpClientRequestConfig,
  ): Promise<T | undefined> {
    return this.call<T>(this.url + endpoint, { ...request, method: 'GET' }, config);
  }

  delete<T = void>(
    endpoint: string,
    request: RequestInit = {},
    config?: HttpClientRequestConfig,
  ): Promise<T | undefined> {
    return this.call<T>(this.url + endpoint, { ...request, method: 'DELETE' }, config);
  }
}
