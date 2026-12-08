import type { HttpClient } from '@sisense/sdk-rest-client';
import type { TrackingEventDetails } from '@sisense/sdk-tracking';
import { trackProductEvent } from '@sisense/sdk-tracking';

import { PKG_VERSION } from './package-version.js';

interface ExecutionEventDetails extends TrackingEventDetails {
  packageVersion: string;
  commandName: string;
  argumentsPassed: string;
}

/**
 * Reports a CLI command run to usage tracking. Only the names of the options that have a truthy
 * value are sent, never their values. The request is not awaited.
 *
 * @typeParam T - The parsed command options.
 * @param httpClient - The logged-in HTTP client used to send the event.
 * @param commandName - The command that was run.
 * @param args - The parsed command options.
 */
export const trackExecution = <T extends {}>(
  httpClient: HttpClient,
  commandName: string,
  args: T,
) => {
  const payload: ExecutionEventDetails = {
    packageVersion: PKG_VERSION,
    commandName,
    argumentsPassed: Object.entries(args)
      .filter(([, v]) => !!v)
      .map(([k]) => k)
      .join(', '),
  };

  trackProductEvent('sdkCliExec', payload, httpClient);
};
