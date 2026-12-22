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
 * Actions the Assistant sends that are shared with other tool consumers, so their names carry no
 * `assistant` prefix.
 *
 * `callTool` is one event sent for every tool call, by the Assistant from the browser and by MCP
 * from the server; it is deliberately not an Assistant-only name. Each entry is a named exception
 * to the prefix rule and is matched exactly.
 */
export const SHARED_TRACKING_ACTIONS = ['callTool'] as const;

/**
 * Type of an action the Assistant sends that is shared with other tool consumers.
 */
export type SharedTrackingAction = (typeof SHARED_TRACKING_ACTIONS)[number];

/**
 * Type of an action the Assistant sends for its own product events.
 *
 * Such actions need no entry in {@link eventRegistry}, so the Assistant can add events without a
 * release of this package. Their names start with `assistant`, except for the shared actions
 * listed in {@link SHARED_TRACKING_ACTIONS}, which are named exceptions.
 */
export type AssistantTrackingEventType = `assistant${string}` | SharedTrackingAction;

/**
 * Checks whether an action is one the Assistant may send without a registry entry.
 *
 * @param action - The action to check.
 * @returns `true` when the action name starts with `assistant`, or equals one of
 * {@link SHARED_TRACKING_ACTIONS} exactly.
 */
export const isAssistantTrackingEventType = (
  action: string,
): action is AssistantTrackingEventType =>
  action.startsWith('assistant') || SHARED_TRACKING_ACTIONS.some((shared) => shared === action);
