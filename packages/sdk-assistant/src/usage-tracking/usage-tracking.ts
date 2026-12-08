import type { FunctionComponent } from 'react';

import type { AssistantProps } from '@sisense/sdk-assistant-internal/assistant';
import { withHookTracking } from '@sisense/sdk-ui/internal';
import { withTracking } from '@sisense/sdk-ui/sisense-internal';

import { buildInfo } from '../build-info';

/**
 * The package name the facade reports in its usage events. It differs from the implementation's
 * own `sdk-assistant`, which Fusion keeps sending, so the Assistant embedded in an application is
 * counted apart from the one in Fusion.
 */
export const TRACKING_PACKAGE_NAME = 'sdk-assistant-embedded';

/**
 * Picks the Assistant props, the second argument of `useBindDashboardByIdWithAssistant`, so the
 * hook's event lists the props the application passes.
 *
 * @param args - The arguments the hook was called with.
 * @returns The Assistant props, or `undefined` when the argument is not an object.
 */
export const selectAssistantProps = (args: readonly unknown[]): object | undefined => {
  const assistantProps = args[1];
  return typeof assistantProps === 'object' && assistantProps !== null ? assistantProps : undefined;
};

/**
 * Sends one `sdkComponentInit` event per mount of the decorated `Assistant`, with the facade's
 * package name and version. Its tracking context suppresses the init event of the implementation's
 * own Assistant inside it, so a mount reports only the facade.
 */
export const withAssistantTracking: (
  component: FunctionComponent<AssistantProps>,
) => FunctionComponent<AssistantProps> = withTracking({
  componentName: 'Assistant',
  config: {
    packageName: TRACKING_PACKAGE_NAME,
    packageVersion: buildInfo.version,
  },
});

/**
 * Sends one `sdkHookInit` event per mount of the decorated `useBindDashboardByIdWithAssistant`,
 * with the facade's package name and version and the Assistant props in use as `attributesUsed`.
 */
export const withBindDashboardTracking = withHookTracking({
  hookName: 'useBindDashboardByIdWithAssistant',
  packageName: TRACKING_PACKAGE_NAME,
  packageVersion: buildInfo.version,
  selectOptions: selectAssistantProps,
});
