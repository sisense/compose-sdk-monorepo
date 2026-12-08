import { useEffect, useRef } from 'react';

import type { TrackingEventDetails } from '@sisense/sdk-tracking';
import { trackProductEvent } from '@sisense/sdk-tracking';

import { useTracking } from '@/shared/hooks/use-tracking';

import { useSisenseContext } from '../../../infra/contexts/sisense-context/sisense-context';
import type { ClientApplication } from '../../app/types';

interface HookEventDetails extends TrackingEventDetails {
  hookName: string;
}

const action = 'sdkHookInit';

/**
 * Tracks the hook event and sends it to the server.
 *
 * @param hookName - The name of the hook.
 * @param packageName - The name of the package.
 * @param app - The client application.
 * @param onFinally - The function to call after the tracking is done.
 * @internal
 */
export const trackHook = (
  hookName: string,
  packageName: string,
  app: ClientApplication,
  onFinally: () => void,
) => {
  if (!app) return;
  const payload: HookEventDetails = {
    packageName,
    packageVersion: __PACKAGE_VERSION__,
    hookName,
  };

  void trackProductEvent(action, payload, app.httpClient).finally(onFinally);
};

/**
 * Configuration of the hook tracking decorator.
 *
 * `packageName` and `packageVersion` are set together or not at all, so a package never reports
 * its own name with the version of `sdk-ui`. If either of them is empty, both fall back to their
 * defaults.
 *
 * @internal
 */
export type HookTrackingConfig = {
  /** Name of the hook, reported as `hookName`. */
  hookName: string;
  /**
   * Returns the hook's options object, picked from the arguments the hook was called with. Its keys
   * with truthy values are reported, comma-separated, as `attributesUsed`. Without it,
   * `attributesUsed` is not reported.
   */
  selectOptions?: (args: readonly unknown[]) => object | undefined;
} & (
  | {
      /**
       * Without a package name, `packageName` is the package name of the tracking settings in the
       * Sisense context, then `sdk-ui`.
       */
      packageName?: undefined;
      /** Without a package name, `packageVersion` is the version of `sdk-ui`. */
      packageVersion?: undefined;
    }
  | {
      /** Package reported as `packageName`. */
      packageName: string;
      /** Version of that package, reported as `packageVersion`. */
      packageVersion: string;
    }
);

/**
 * Lists, comma-separated, the keys of an options object whose values are truthy.
 *
 * @param options - The options object; without one, the result is an empty string.
 * @returns The keys in use.
 */
const toAttributesUsed = (options: object | undefined): string =>
  options
    ? Object.entries(options)
        .filter(([, value]) => !!value)
        .map(([key]) => key)
        .join(', ')
    : '';

/**
 * Sends one `sdkHookInit` event for the hook, on its first render under a Sisense context with an
 * application.
 *
 * @param config - The tracking configuration of the hook.
 * @param args - The arguments the hook was called with.
 */
function useTrackHook(config: HookTrackingConfig, args: readonly unknown[]) {
  const { hookName, packageName, packageVersion, selectOptions } = config;
  const { tracking, app } = useSisenseContext();
  const { trackEvent } = useTracking();

  const hasTrackedRef = useRef<boolean>(false);
  const attributesUsed = selectOptions ? toAttributesUsed(selectOptions(args)) : undefined;

  useEffect(() => {
    if (!tracking || !app) return;
    if (!hasTrackedRef.current) {
      // Mark as tracked synchronously, before the async call to avoid duplicate events in case of re-render or StrictMode
      hasTrackedRef.current = true;
      // The explicit package name and version are used only as a pair, so a package never reports
      // its own name with the version of `sdk-ui`.
      const hasExplicitPackage = !!packageName && !!packageVersion;
      const payload: HookEventDetails = {
        packageName: hasExplicitPackage ? packageName : tracking.packageName || 'sdk-ui',
        packageVersion: hasExplicitPackage ? packageVersion : __PACKAGE_VERSION__,
        hookName,
        ...(attributesUsed === undefined ? {} : { attributesUsed }),
      };
      void trackEvent(action, payload, !tracking.enabled);
    }
  }, [tracking, hookName, packageName, packageVersion, attributesUsed, trackEvent, app]);
}

/**
 * Adds tracking to a hook: the first render of the decorated hook under a Sisense context with an
 * application sends one `sdkHookInit` event.
 *
 * @param config - The name of the hook, or the full tracking configuration.
 * @returns A function that decorates a hook.
 * @internal
 */
export const withHookTracking =
  (config: string | HookTrackingConfig) =>
  <HookArgs extends unknown[], HookResult>(hook: (...args: HookArgs) => HookResult) =>
  (...args: HookArgs): HookResult => {
    useTrackHook(typeof config === 'string' ? { hookName: config } : config, args);
    return hook(...args);
  };
