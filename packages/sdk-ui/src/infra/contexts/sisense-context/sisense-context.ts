import { createContext, useContext } from 'react';

import type { TrackingEventDetails } from '@sisense/sdk-tracking';

import type { SisenseContextProviderProps } from '../../..';
import type { LoadingIndicatorConfig } from '../../../types';
import { type ClientApplication } from '../../app/types';

export type SisenseContextPayload = {
  isInitialized: boolean;
  app?: ClientApplication;
  /** From `appConfig`, so loaders follow it while `app` is still being created. */
  loadingIndicatorConfig?: LoadingIndicatorConfig;
  tracking: {
    enabled: boolean;
    packageName: string;
    onTrackingEvent?: (payload: TrackingEventDetails) => void;
  };
  errorBoundary: {
    showErrorBox: boolean;
    onError?: SisenseContextProviderProps['onError'];
  };
};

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

export const useSisenseContext = () => useContext(SisenseContext);
