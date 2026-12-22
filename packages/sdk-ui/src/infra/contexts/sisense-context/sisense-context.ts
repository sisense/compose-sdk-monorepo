import { createContext, useContext } from 'react';

import type { TrackingEventDetails } from '@sisense/sdk-tracking';

import type { SisenseContextProviderProps } from '../../..';
import type { LoadingIndicatorConfig } from '../../../types';
import { type ClientApplication } from '../../app/types';

/** Value of {@link SisenseContext}: the client application and its tracking and error settings. */
export type SisenseContextPayload = {
  /** Whether a Sisense context provider has set the context. */
  isInitialized: boolean;
  /** The client application, once it is created. */
  app?: ClientApplication;
  /** From `appConfig`, so loaders follow it while `app` is still being created. */
  loadingIndicatorConfig?: LoadingIndicatorConfig;
  /** Usage tracking settings. */
  tracking: {
    enabled: boolean;
    packageName: string;
    onTrackingEvent?: (payload: TrackingEventDetails) => void;
  };
  /** Error boundary settings. */
  errorBoundary: {
    showErrorBox: boolean;
    onError?: SisenseContextProviderProps['onError'];
  };
};

/** Context holding the Sisense client application and its settings. */
export const SisenseContext = createContext<SisenseContextPayload>({
  isInitialized: false,
  tracking: {
    enabled: true,
    packageName: 'sdk-ui',
  },
  errorBoundary: {
    showErrorBox: true,
  },
});

/**
 * Hook to get the Sisense context.
 *
 * @returns The Sisense context value.
 */
export const useSisenseContext = () => useContext(SisenseContext);
