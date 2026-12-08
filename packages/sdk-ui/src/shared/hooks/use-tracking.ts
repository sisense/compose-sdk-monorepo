import { useCallback } from 'react';

import type { HttpClient } from '@sisense/sdk-rest-client';
import type {
  AssistantTrackingEventType,
  ErrorEventOptions,
  TrackingEventDetails,
  TrackingEventType,
} from '@sisense/sdk-tracking';
import {
  eventRegistry,
  isAssistantTrackingEventType,
  trackProductEvent,
} from '@sisense/sdk-tracking';

import { useSisenseContext } from '@/infra/contexts/sisense-context/sisense-context';

type EventConfig = { readonly internal: boolean; readonly external: boolean };

/** An Assistant action with no registry entry is sent to the server and to the host callback. */
const ASSISTANT_EVENT_CONFIG: EventConfig = { internal: true, external: true };

const isRegisteredEventType = (eventType: string): eventType is TrackingEventType =>
  Object.prototype.hasOwnProperty.call(eventRegistry, eventType);

const getEventConfig = (eventType: string): EventConfig | undefined => {
  if (isRegisteredEventType(eventType)) return eventRegistry[eventType];
  if (isAssistantTrackingEventType(eventType)) return ASSISTANT_EVENT_CONFIG;
  return undefined;
};

/**
 * Sends an event to the server and to the host's `onTrackingEvent` callback, as its registry entry
 * says. An Assistant action with no registry entry goes to both; any other unregistered action is
 * not sent.
 *
 * @param eventType - Name of the event.
 * @param eventPayload - Fields of the event.
 * @param httpClient - The client that sends the event.
 * @param onTrackingEvent - The host's tracking callback.
 * @param isDebugMode - Logs the payload instead of sending it, in development and test environments.
 * @returns A resolved promise.
 */
export const executeTracking = (
  eventType: TrackingEventType | AssistantTrackingEventType,
  eventPayload: TrackingEventDetails,
  httpClient: HttpClient,
  onTrackingEvent?: (payload: TrackingEventDetails) => void,
  isDebugMode?: boolean,
) => {
  const eventConfig = getEventConfig(eventType);

  if (!eventConfig) {
    console.warn(`Tracking event "${eventType}" is not registered and was not sent`);
    return Promise.resolve();
  }

  if (eventConfig.internal) {
    trackProductEvent(eventType, eventPayload, httpClient, isDebugMode);
  }

  if (eventConfig.external && !!onTrackingEvent) {
    onTrackingEvent({ action: eventType, ...eventPayload });
  }

  return Promise.resolve();
};

/**
 * Returns functions that send tracking events with the HTTP client, authentication type and
 * tracking settings of the current Sisense context.
 *
 * @returns `trackEvent` and `trackError`.
 */
export const useTracking = () => {
  const { tracking, app } = useSisenseContext();
  const authType = app?.httpClient?.auth?.type;
  const trackEvent = useCallback(
    (
      eventType: TrackingEventType,
      eventPayload: TrackingEventDetails = {},
      isDebugMode = false,
    ) => {
      if (!app) return Promise.resolve();

      return executeTracking(
        eventType,
        { ...eventPayload, authType },
        app.httpClient,
        tracking.onTrackingEvent,
        isDebugMode,
      );
    },
    [tracking, app, authType],
  );

  const trackError = useCallback(
    (options: ErrorEventOptions, isDebugMode = false) => {
      if (!app) return Promise.resolve();

      const { packageName, packageVersion, component, error } = options;
      let errorMessage = '';
      if (typeof error === 'string') {
        errorMessage = error;
      } else if (error instanceof Error) {
        errorMessage = error.message || error.toString();
      }

      const payload = {
        packageName,
        packageVersion,
        component,
        error: errorMessage,
      };
      return executeTracking(
        'sdkError',
        { ...payload, authType },
        app.httpClient,
        tracking.onTrackingEvent,
        isDebugMode,
      );
    },
    [tracking, app, authType],
  );

  return {
    trackEvent,
    trackError,
  };
};
