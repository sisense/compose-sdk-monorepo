import { useCallback, useRef } from 'react';

import type { ClientApplication } from '../../infra/app/types.js';

/**
 * Hook that generates a function for testing whether or not load
 *  should be performed for this render.
 *
 * @param params - The component or hook params object.
 * @param isParamsChanged - Have the params changed from previous invocation.
 * @returns Generated render checking function.
 */
export function useShouldLoad<T extends { enabled?: boolean }>(
  params: T,
  isParamsChanged: boolean,
) {
  const { enabled } = params;
  const postponed = useRef(false);
  return useCallback(
    (app: ClientApplication | undefined, force = false): app is ClientApplication => {
      const isPostponed = enabled === false || !app;
      const wasPostponed = postponed.current;
      postponed.current = isPostponed;
      return !isPostponed && (wasPostponed || isParamsChanged || force);
    },
    [enabled, isParamsChanged],
  );
}
