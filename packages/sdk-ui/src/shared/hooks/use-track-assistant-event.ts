import { useCallback, useLayoutEffect, useRef } from 'react';

import type { AssistantTrackingEventType, TrackingEventDetails } from '@sisense/sdk-tracking';
import { isAssistantTrackingEventType, SHARED_TRACKING_ACTIONS } from '@sisense/sdk-tracking';
import omit from 'lodash-es/omit';

import { useSisenseContext } from '@/infra/contexts/sisense-context/sisense-context';
import { executeTracking } from '@/shared/hooks/use-tracking';

/**
 * Sends one of the Assistant's own product events through Compose SDK tracking.
 *
 * The event is sent with the HTTP client of the current Sisense context, carries the context's
 * authentication type as `authType`, and is passed to the context's `onTrackingEvent` callback.
 * Fields in `details` override the defaults of the sent payload (such as `cat` and `eventType`),
 * except `action` and `authType`, which are always set by Compose SDK.
 *
 * @param action - Name of the event; it must start with `assistant`, or be one of the shared
 * actions named in `SHARED_TRACKING_ACTIONS`, such as `callTool`, which is one event shared with
 * MCP rather than an Assistant-only name. Other names are not sent.
 * @param details - Fields of the event.
 * @returns A promise that resolves at once, without waiting for the request; it never rejects.
 * @sisenseInternal
 */
export type TrackAssistantEvent = (
  action: AssistantTrackingEventType,
  details?: TrackingEventDetails,
) => Promise<void>;

/**
 * Returns a function that sends the Assistant's own product events through Compose SDK tracking.
 *
 * Call it once in a component under the Sisense context provider and hand the returned function to
 * code that runs outside React. The function keeps the same identity for the life of the component
 * and always uses the latest Sisense context: its HTTP client, tracking settings and
 * `onTrackingEvent` callback. Before an application is available it sends nothing. An event a child
 * sends from its layout effect in the commit that brings the application is not sent either, since
 * this component's layout effect, which picks up the new context, runs after the child's.
 *
 * Actions need no registration in Compose SDK as long as their name starts with `assistant`, or is
 * one of the shared actions named in `SHARED_TRACKING_ACTIONS`. A shared action, such as
 * `callTool`, is one event the Assistant sends from the browser and MCP sends from the server, so
 * it carries no `assistant` prefix; each one is a named exception, matched exactly.
 *
 * @returns A stable function that sends one event.
 * @sisenseInternal
 */
export const useTrackAssistantEvent = (): TrackAssistantEvent => {
  const { app, tracking } = useSisenseContext();
  const contextRef = useRef({ app, tracking });
  // A layout effect, not a passive one: child effects run before this component's, so with a
  // passive effect an event a child sends from its effect in the commit that brings a new context
  // would see the old one. Layout effects all run before any passive effect. (Writing the ref
  // during render is not allowed by the react-hooks/refs rule.)
  useLayoutEffect(() => {
    contextRef.current = { app, tracking };
  }, [app, tracking]);

  return useCallback((action, details = {}) => {
    const { app: currentApp, tracking: currentTracking } = contextRef.current;
    if (!currentApp) return Promise.resolve();

    try {
      // Inside the try block: the function is handed to untyped code, which may pass a non-string.
      if (!isAssistantTrackingEventType(action)) {
        console.warn(
          `Assistant tracking event "${action}" must start with "assistant" or be one of: ${SHARED_TRACKING_ACTIONS.join(
            ', ',
          )}`,
        );
        return Promise.resolve();
      }
      return executeTracking(
        action,
        { ...omit(details, 'action'), authType: currentApp.httpClient?.auth?.type },
        currentApp.httpClient,
        currentTracking.onTrackingEvent,
        !currentTracking.enabled,
      );
    } catch (error) {
      // Logs only the kind of error: a host callback may throw an object or a message that carries
      // credentials or user data.
      const reason = error instanceof Error ? `: ${error.name}` : '';
      // Names the action only when it is a string: converting another value can throw too.
      const name = typeof action === 'string' ? ` "${action}"` : '';
      console.error(`Unable to track Assistant event${name}${reason}`);
      return Promise.resolve();
    }
  }, []);
};
