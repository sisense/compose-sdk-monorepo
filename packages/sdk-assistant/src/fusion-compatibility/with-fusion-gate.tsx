import {
  Assistant as AssistantImpl,
  useBindDashboardByIdWithAssistant as useBindDashboardByIdWithAssistantImpl,
} from '@sisense/sdk-assistant-internal/assistant';
import type {
  AssistantProps,
  BindDashboardByIdWithAssistantOptions,
  BindDashboardByIdWithAssistantResult,
} from '@sisense/sdk-assistant-internal/assistant';
import type { DashboardByIdProps } from '@sisense/sdk-ui';

import { FusionUnavailableState } from './fusion-unavailable-state';
import { useFusionGate } from './use-fusion-gate';

/**
 * The implementation's `Assistant` behind the Fusion compatibility gate:
 *
 * - settings not loaded: nothing, so the chat never shows before the message;
 * - no AI access: the implementation, which handles it as it always has;
 * - Fusion too old: {@link FusionUnavailableState}; the implementation is not mounted, so no chat,
 *   history or AI request starts;
 * - otherwise (compatible, or the version is unknown): the implementation with the same props.
 *
 * @param props - Assistant properties.
 * @returns The Assistant, the unavailable state or nothing.
 */
export const AssistantWithFusionGate = (props: AssistantProps) => {
  const gate = useFusionGate();
  if (gate.kind === 'loading') return null;
  if (gate.kind === 'too-old') {
    const { minimum, current } = gate.compatibility;
    return <FusionUnavailableState minimum={minimum} current={current} onClose={props.onClose} />;
  }
  return <AssistantImpl {...props} />;
};

/**
 * The implementation's `useBindDashboardByIdWithAssistant` behind the Fusion compatibility gate.
 * It always calls the implementation, so the order of hooks never changes, and reports
 * `status: 'unavailable'` when Fusion is too old.
 *
 * @param dashboardByIdProps - The props for `DashboardById`.
 * @param assistantProps - Optional props of `Assistant`.
 * @param options - Optional events.
 * @returns The implementation's result, with `unavailable` when Fusion is too old.
 */
export const useBindDashboardByIdWithFusionGate = (
  dashboardByIdProps: DashboardByIdProps,
  assistantProps?: AssistantProps,
  options?: BindDashboardByIdWithAssistantOptions,
): BindDashboardByIdWithAssistantResult => {
  const result = useBindDashboardByIdWithAssistantImpl(dashboardByIdProps, assistantProps, options);
  const gate = useFusionGate();
  return gate.kind === 'too-old' ? { ...result, status: 'unavailable' } : result;
};
