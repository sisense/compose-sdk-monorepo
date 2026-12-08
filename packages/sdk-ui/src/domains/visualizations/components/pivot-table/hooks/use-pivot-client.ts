import { useMemo } from 'react';

import type { PivotQueryClient } from '@sisense/sdk-pivot-query-client';
import { PivotClient } from '@sisense/sdk-pivot-ui';

type UsePivotClientOptions = { pivotQueryClient: PivotQueryClient };

/**
 * Hook that creates a new pivot client.
 *
 * @param options - The pivot query client to wrap; a new query client creates a new pivot client.
 * @returns The pivot client, memoized per pivot query client.
 */
export function usePivotClient(options: UsePivotClientOptions): PivotClient {
  const { pivotQueryClient } = options;

  return useMemo(() => new PivotClient(pivotQueryClient), [pivotQueryClient]);
}
