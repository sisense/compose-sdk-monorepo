/**
 * Registry of all tracking events.
 *
 * This registry contains tracking events and their configurations.
 * Each configuration specifies whether the event should be sent to the server (`internal`)
 * and whether a custom tracking callback should be invoked (`external`).
 *
 * @internal
 */
export const eventRegistry = {
  sdkComponentInit: { internal: true, external: true },
  sdkHookInit: { internal: true, external: true },
  sdkError: { internal: true, external: false },
  sdkCliExec: { internal: true, external: false },
  sdkAngularServiceMethodExecuted: { internal: true, external: true },
  sdkWidgetInit: { internal: true, external: true },
  copyDashboardNarrative: { internal: true, external: true },
};

/**
 * Type representing each tracking action from the event registry.
 * Ensures new events are registered and configured correctly.
 */
export type TrackingEventType = keyof typeof eventRegistry;

/**
 * Type of an action the Assistant sends for its own product events.
 *
 * Such actions need no entry in {@link eventRegistry}, so the Assistant can add events without a
 * release of this package.
 */
export type AssistantTrackingEventType = `assistant${string}`;

/**
 * Checks whether an action is one the Assistant may send without a registry entry.
 *
 * @param action - The action to check.
 * @returns `true` when the action name starts with `assistant`.
 */
export const isAssistantTrackingEventType = (
  action: string,
): action is AssistantTrackingEventType => action.startsWith('assistant');
