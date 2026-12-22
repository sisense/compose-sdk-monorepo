import { useEffect, useState } from 'react';

import type { DataService } from '@sisense/sdk-pivot-query-client';
import type { PivotBuilder, PivotClient } from '@sisense/sdk-pivot-ui';

type UsePivotDataServiceOptions = {
  pivotClient: PivotClient;
  pivotBuilder: PivotBuilder;
  shouldBeRecreated: boolean;
};

/**
 * Hook that recreates a new data service when new jaql request is needed to sent
 * and updates the pivot builder with the new data service.
 *
 * @param options - The pivot client that creates data services, the pivot builder to hand a new
 *   one to, and whether to replace the current data service on this render.
 * @returns The current data service. A replaced one is destroyed, as is the last on unmount.
 */
export function usePivotDataService(options: UsePivotDataServiceOptions): DataService {
  const { pivotClient, pivotBuilder, shouldBeRecreated } = options;

  /**
   * The data service, and the pivot builder to hand it to once it is committed: `null` for the
   * initial one when it is not a recreation, which the builder already has a data service of its
   * own for.
   */
  const [current, setCurrent] = useState<{
    dataService: DataService;
    handTo: PivotBuilder | null;
  }>(() => ({
    dataService: pivotClient.prepareDataService(),
    handTo: shouldBeRecreated ? pivotBuilder : null,
  }));

  // A data service is recreated on each render where `shouldBeRecreated` rises, adjusting state
  // while rendering; a flag that stays raised across renders recreates nothing more. Only the flag
  // is tracked: the client and builder come from memos, and a render restarted by this update
  // still sees the flag raised (`useHasChanged` moves on only after a commit), so tracking an input
  // that changed identity on every render would recreate on every restart without end.
  const [wasRecreationRequested, setWasRecreationRequested] = useState(shouldBeRecreated);
  if (wasRecreationRequested !== shouldBeRecreated) {
    setWasRecreationRequested(shouldBeRecreated);
    if (shouldBeRecreated) {
      setCurrent({ dataService: pivotClient.prepareDataService(), handTo: pivotBuilder });
    }
  }

  useEffect(() => {
    current.handTo?.updateDataService(current.dataService);
  }, [current]);

  const { dataService } = current;
  useEffect(() => {
    // Cleanup
    return () => {
      dataService.destroy();
    };
  }, [dataService]);

  return dataService;
}
