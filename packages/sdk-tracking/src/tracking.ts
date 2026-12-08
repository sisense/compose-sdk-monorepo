import type { HttpClient } from '@sisense/sdk-rest-client';

import type { AssistantTrackingEventType, TrackingEventType } from './registry.js';

const TRACKING_CATEGORY = 'composesdk';

/**
 * Fields of a tracking event.
 */
export type TrackingEventDetails = Record<string, number | string | boolean | null | undefined>;

/**
 * Sends a product event to the Sisense usage endpoint.
 *
 * Fields in `details` override the default `cat`, `eventType` and `direct` fields of the payload.
 *
 * @param action - Name of the event.
 * @param details - Fields of the event.
 * @param httpClient - The client that sends the event.
 * @param isDebugMode - In development and test environments, logs the payload instead of sending it.
 * @returns A promise that resolves when the request ends; it never rejects.
 */
export const trackProductEvent = (
  action: TrackingEventType | AssistantTrackingEventType,
  details: TrackingEventDetails,
  httpClient: HttpClient,
  isDebugMode = false,
) => {
  const payload = {
    action,
    cat: TRACKING_CATEGORY,
    eventType: 'product',
    direct: true,
    ...details,
  };
  if (isDebugMode && (process.env.NODE_ENV === 'development' || process.env.NODE_ENV === 'test')) {
    console.debug('DEBUG: event payload to send', payload);
    return Promise.resolve();
  }

  // Logs only the kind of error: its object can carry request headers and credentials, and its
  // message can quote response content.
  const logFailure = (e: unknown) => {
    const reason = e instanceof Error ? `: ${e.name}` : '';
    console.error(`unable to log action=${action}, category=${String(payload.cat)}${reason}`);
  };

  try {
    return httpClient
      .post<undefined>('api/activities/', [payload], {
        cache: 'no-store', // don't cache these requests, let them hit the server directly
        redirect: 'error', // catch server redirects in the networking tab as potential mistakes
        referrerPolicy: 'same-origin', // capture the same-origin URL from which this method was called
        priority: 'low', // Tracking requests can be low priority
      })
      .catch(logFailure);
  } catch (e) {
    logFailure(e);
    return Promise.resolve();
  }
};

/**
 * Options of an `sdkError` event.
 */
export type ErrorEventOptions = {
  packageName: 'sdk-ui' | 'sdk-cli';
  packageVersion: string;
  component: string;
  error: string | Error;
};

/**
 * Sends an `sdkError` event.
 *
 * @param options - The package, component and error to report.
 * @param httpClient - The client that sends the event.
 * @returns A promise that resolves when the request ends.
 */
const trackError = (options: ErrorEventOptions, httpClient: HttpClient) => {
  const { packageName, packageVersion, component, error } = options;
  let errorMessage = '';
  if (typeof error === 'string') {
    errorMessage = error;
  } else if (error instanceof Error) {
    errorMessage = error.message || error.toString();
  }

  return trackProductEvent(
    'sdkError',
    {
      packageName,
      packageVersion,
      component,
      error: errorMessage,
    },
    httpClient,
  );
};

/**
 * Sends an `sdkError` event for the `sdk-ui` package.
 *
 * @param options - The component and error to report.
 * @param httpClient - The client that sends the event.
 * @returns A promise that resolves when the request ends.
 */
export const trackUiError = (
  options: Omit<ErrorEventOptions, 'packageName'>,
  httpClient: HttpClient,
) => trackError({ ...options, packageName: 'sdk-ui' }, httpClient);

/**
 * Sends an `sdkError` event for the `sdk-cli` package.
 *
 * @param options - The command and error to report.
 * @param httpClient - The client that sends the event.
 * @returns A promise that resolves when the request ends.
 */
export const trackCliError = (
  options: Omit<ErrorEventOptions, 'packageName'>,
  httpClient: HttpClient,
) => trackError({ ...options, packageName: 'sdk-cli' }, httpClient);

declare global {
  interface RequestInit {
    priority?: 'high' | 'low' | 'auto';
  }
}
