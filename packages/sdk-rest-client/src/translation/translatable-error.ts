import { AbstractTranslatableError } from '@sisense/sdk-common';

import { i18nextInstance } from './initialize-i18n.js';
import { PACKAGE_NAMESPACE } from './resources/index.js';

/**
 * What a failed HTTP response said, carried by the error `HttpClient` throws for it.
 *
 * @internal
 */
export type HttpResponseDetails = {
  /** The HTTP status of the response. */
  readonly httpStatus: number;
  /**
   * The reason the server gave in its JSON body (`error.message`, `message`, `error_description`
   * or a string `error`, the first one present), unchanged and not translated.
   */
  readonly serverMessage?: string;
  /** How long the server asked to wait before a retry (`Retry-After` in seconds), in milliseconds. */
  readonly retryAfterMs?: number;
};

/** Error whose message is translated from this package's i18n resources by translation key. */
export class TranslatableError extends AbstractTranslatableError<typeof PACKAGE_NAMESPACE> {
  /** The HTTP status of the failed response, when the error is about one. */
  readonly httpStatus?: number;

  /** The reason the server gave for the failed response, when it gave one. */
  readonly serverMessage?: string;

  /** How long the server asked to wait before a retry, in milliseconds. */
  readonly retryAfterMs?: number;

  constructor(
    translationKey: string,
    interpolationOptions?: Record<string, string>,
    response?: HttpResponseDetails,
  ) {
    super(
      PACKAGE_NAMESPACE,
      {
        key: translationKey,
        interpolationOptions: interpolationOptions,
      },
      i18nextInstance.t,
    );
    this.httpStatus = response?.httpStatus;
    this.serverMessage = response?.serverMessage;
    this.retryAfterMs = response?.retryAfterMs;
  }

  get status(): string {
    return this.interpolationOptions.status;
  }
}

/**
 * Tells whether an error is about a failed HTTP response of `HttpClient`, so its status can be
 * read. Checks the shape, not the class, so it holds across copies of the package.
 *
 * @param error - Any thrown value.
 * @returns Whether the error carries the status of a failed response.
 * @internal
 */
export function isHttpResponseError(error: unknown): error is Error & HttpResponseDetails {
  return error instanceof Error && 'httpStatus' in error && typeof error.httpStatus === 'number';
}
