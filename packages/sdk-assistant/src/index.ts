import type { FunctionComponent } from 'react';

import type {
  AssistantProps,
  BindDashboardByIdWithAssistantOptions,
  BindDashboardByIdWithAssistantResult,
} from '@sisense/sdk-assistant-internal/assistant';
import type { DashboardByIdProps } from '@sisense/sdk-ui';

import {
  AssistantWithFusionGate,
  useBindDashboardByIdWithFusionGate,
} from './fusion-compatibility/with-fusion-gate';
import { withAssistantTracking, withBindDashboardTracking } from './usage-tracking/usage-tracking';

// Every public type is listed by name: a type the implementation package adds is not public
// until it is added here.
export type {
  // Component
  AssistantProps,
  AssistantConfig,
  ChartArtifactConfig,
  StarterPrompt,
  StarterPromptIcon,
  // Host capabilities
  HostCapabilities,
  DashboardHostCapabilities,
  WidgetHostCapabilities,
  AddWidgetResult,
  DashboardNavigationCapabilities,
  NavigationResult,
  OpenDashboardByIdTarget,
  OpenWidgetByIdTarget,
  PulseHostCapabilities,
  PulseChange,
  // Permissions
  AssistantPermissions,
  DashboardPermissions,
  // Context
  AssistantContextItem,
  AssistantContextKind,
  AssistantContextSuggestion,
  // Dashboard binding
  BindDashboardByIdWithAssistantOptions,
  BindDashboardByIdWithAssistantResult,
  AssistantAvailabilityStatus,
  WidgetAddedEvent,
  ActionRejectedEvent,
} from '@sisense/sdk-assistant-internal/assistant';

/**
 * AI Assistant: a chat panel in which users ask questions about their data in natural language,
 * get answers with charts, and work with the dashboard or widget on screen.
 *
 * Render it inside a `SisenseContextProvider`. What is on screen and what the Assistant may do
 * with it reach the Assistant only through its props (`capabilities`, `permissions` and
 * `contextItems`), and it follows them as they change, without being remounted.
 *
 * Render one `Assistant` per page: its state is shared by the whole page.
 *
 * The Assistant takes its look from the instance's Look and Feel: a Compose SDK `ThemeProvider`
 * on the host page does not reach inside it. An error while it renders is shown inside the
 * Assistant and does not reach the host's error boundaries.
 *
 * Each version of this package needs a minimum Sisense version (see the compatibility table in the
 * package README). On an older Sisense, the component shows that the AI Assistant is not available
 * instead of the chat.
 *
 * @example
 * ```tsx
 * import { SisenseContextProvider } from '@sisense/sdk-ui';
 * import { Assistant } from '@sisense/sdk-assistant';
 *
 * export const App = () => (
 *   <SisenseContextProvider url="https://your-instance.sisense.com" token="your-api-token">
 *     <Assistant />
 *   </SisenseContextProvider>
 * );
 * ```
 * @param props - Assistant properties.
 * @returns Assistant component.
 * @group Generative AI
 * @beta
 */
export const Assistant: FunctionComponent<AssistantProps> =
  // Usage tracking wraps the Fusion gate, so a mount on a Sisense that is too old is counted too.
  withAssistantTracking(AssistantWithFusionGate);

/**
 * Connects a `DashboardById` and an {@link Assistant}: the Assistant can read the dashboard on
 * screen, add widgets to it and follow its changes, within the current user's rights.
 *
 * Spread the returned `dashboardByIdProps` into `DashboardById` and `assistantProps` into
 * `Assistant`. You keep full control of the layout: a side panel, a drawer, a tab or a modal. When
 * the dashboard switches (a new `dashboardOid`), the Assistant follows it without being remounted.
 *
 * The Assistant is offered changes only when the user may make them: the user's view-only rights
 * on the dashboard are applied unless you pass `permissions` yourself.
 *
 * Must be called inside the `SisenseContextProvider` that `DashboardById` uses.
 *
 * `status` is also `unavailable` when the Sisense version is older than this package needs (see the
 * compatibility table in the package README). Mount the `Assistant` for `unavailable` too: it tells
 * the user why it is not available.
 *
 * @example
 * ```tsx
 * import { useState } from 'react';
 * import { DashboardById } from '@sisense/sdk-ui';
 * import { Assistant, useBindDashboardByIdWithAssistant } from '@sisense/sdk-assistant';
 *
 * export const AnalyticsPage = () => {
 *   const [isOpen, setIsOpen] = useState(true);
 *   const { dashboardByIdProps, assistantProps, status } = useBindDashboardByIdWithAssistant(
 *     { dashboardOid: 'your-dashboard-oid', config: { persist: true } },
 *     { onClose: () => setIsOpen(false) },
 *   );
 *
 *   return (
 *     <div className="split-view">
 *       <DashboardById {...dashboardByIdProps} />
 *       {status !== 'loading' && isOpen && <Assistant {...assistantProps} />}
 *     </div>
 *   );
 * };
 * ```
 * @param dashboardByIdProps - The props you would pass to `DashboardById`.
 * @param assistantProps - Optional props of `Assistant`. Explicit `permissions` win over the ones
 * derived from the user's rights. Other props pass through unchanged.
 * @param options - Optional events about the Assistant's actions on the dashboard.
 * @returns Props to spread into `DashboardById` and into `Assistant`, and whether the Assistant is
 * available to the user.
 * @group Generative AI
 * @beta
 */
export const useBindDashboardByIdWithAssistant: (
  dashboardByIdProps: DashboardByIdProps,
  assistantProps?: AssistantProps,
  options?: BindDashboardByIdWithAssistantOptions,
) => BindDashboardByIdWithAssistantResult = withBindDashboardTracking(
  useBindDashboardByIdWithFusionGate,
);
