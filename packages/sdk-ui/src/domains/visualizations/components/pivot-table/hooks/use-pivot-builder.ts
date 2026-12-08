import { useEffect, useMemo } from 'react';

import type { PivotBuilder, PivotClient } from '@sisense/sdk-pivot-ui';

type UsePivotBuilderOptions = { pivotClient: PivotClient };

/**
 * Hook that creates a new pivot builder.
 *
 * @param options - The pivot client to create the builder from; a new client creates a new builder.
 * @returns The pivot builder. It is destroyed when replaced or on unmount.
 */
export function usePivotBuilder(options: UsePivotBuilderOptions): PivotBuilder {
  const { pivotClient } = options;

  const pivotBuilder = useMemo(() => pivotClient.preparePivotBuilder(), [pivotClient]);

  useEffect(() => {
    // Cleanup
    return () => {
      pivotBuilder.destroy();
    };
  }, [pivotBuilder]);

  return pivotBuilder;
}
