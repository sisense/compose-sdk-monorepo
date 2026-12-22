import { useEffect, useState } from 'react';

import type { I18NextInstance } from '@sisense/sdk-common';

import { initializeI18n } from './initialize-i18n';

/**
 * Initializes i18next for the `sdkUi` namespace and returns the instance once it is ready.
 *
 * @returns The initialized i18next instance, or `null` while initializing.
 */
export function useInitializedI18n(): I18NextInstance | null {
  const [i18n, setI18n] = useState<I18NextInstance | null>(null);
  useEffect(() => {
    void initializeI18n().initPromise.then((initializedI18n) => setI18n(initializedI18n));
  }, []);
  return i18n;
}
